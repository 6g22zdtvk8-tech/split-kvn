#!/bin/sh
# Several VPN connections at once (multi mode): one main server plus hot reserve.
#   GET  /api/multi.cgi            → state with live per-server status
#   POST /api/multi.cgi/mode       {"mode":"multi"|"single"}
#   POST /api/multi.cgi/start      VPN on again after "Turn VPN off": the same group, main and strategy
#   POST /api/multi.cgi/members    {"members":[ids],"subscriptions":[ids],"primary":"id"?}
#   POST /api/multi.cgi/primary    {"id":"id"}           (no sing-box restart)
#   POST /api/multi.cgi/check      re-check every server now
#   POST /api/multi.cgi/check-one  {"id":"id"} re-check one server now
#   POST /api/multi.cgi/strategy   {"strategy":"primary"|"fastest"} (B42; restarts sing-box)
#   POST /api/multi.cgi/tolerance  {"ms": 50–1000}       (restarts sing-box)
#   POST /api/multi.cgi/interval   {"minutes": 1|2|5|10|15|30|60} how often servers are checked (B67)
#   POST /api/multi.cgi/notices    clear the notices about vanished servers (B28)

export PATH="/opt/bin:/opt/sbin:/bin:/sbin:/usr/bin:/usr/sbin"
SCRIPT_DIR="$(dirname "$0")"
. "$SCRIPT_DIR/common.sh"

if ! validate_session; then
    json_error "Authorization required" 401
    exit 0
fi

ACTION=$(echo "$PATH_INFO" | sed 's/^\///' | cut -d'/' -f1)


respond_state() {
    json_success "$(multi_status_json)"
}

case "$REQUEST_METHOD" in
    GET)
        respond_state
        ;;
    POST)
        BODY=$(read_post_data)
        [ -n "$BODY" ] || BODY='{}'
        printf '%s' "$BODY" | jq -e 'type == "object"' >/dev/null 2>&1 || { json_error "Invalid JSON" 400; exit 0; }
        # Self-heal on the owner's action (not on the panel's 20-second GET poll: a
        # subscription refresh briefly has the old server file gone before it maps the
        # group to the new one, and a poll then would drop the server for good). Servers
        # deleted earlier leave multi.json here; no sing-box restart from this alone.
        # "start" looks at the missing ones itself: the owner is told about them
        [ "$ACTION" = start ] || multi_prune_missing >/dev/null 2>&1
        STATE=$(multi_state)

        case "$ACTION" in
            mode)
                MODE=$(printf '%s' "$BODY" | jq -r '.mode // empty')
                case "$MODE" in
                    multi)
                        # Nothing ticked yet: start from the server that runs now
                        if [ "$(multi_effective "$STATE" | jq '.ids | length')" -eq 0 ]; then
                            ACTIVE=$(get_active_config)
                            [ -n "$ACTIVE" ] && [ -f "$VPN_CONFIGS_DIR/$ACTIVE.json" ] || { json_error "multi.errors.empty" 400; exit 0; }
                            STATE=$(printf '%s' "$STATE" | jq -c --arg a "$ACTIVE" '.members = [$a] | .primary = $a')
                        fi
                        multi_save "$(printf '%s' "$STATE" | jq -c '.mode = "multi"')" || { json_error "Cannot save" 500; exit 0; }
                        if ! apply_multi_config; then
                            multi_save "$STATE"
                            json_error "$(singbox_reject_error multi.errors.apply)" 500; exit 0
                        fi
                        multi_restart_vpn || { json_error "multi.errors.start" 500; exit 0; }
                        log_action "MULTI" "Mode: several connections"
                        ;;
                    single)
                        multi_save "$(printf '%s' "$STATE" | jq -c '.mode = "single"')" || { json_error "Cannot save" 500; exit 0; }
                        # Back to one server: the main one keeps running
                        ACTIVE=$(printf '%s' "$STATE" | jq -r '.primary // empty')
                        [ -n "$ACTIVE" ] && [ -f "$VPN_CONFIGS_DIR/$ACTIVE.json" ] || ACTIVE=$(get_active_config)
                        if [ -n "$ACTIVE" ] && [ -f "$VPN_CONFIGS_DIR/$ACTIVE.json" ]; then
                            apply_shadowsocks_config "$VPN_CONFIGS_DIR/$ACTIVE.json" \
                                || { multi_save "$STATE"; json_error "$(singbox_reject_error multi.errors.apply)" 500; exit 0; }
                            set_active_config "$ACTIVE"
                            # a switch to one server turns the VPN on, like Play on it (B77)
                            vpn_owner_on
                            multi_restart_vpn || { json_error "multi.errors.start" 500; exit 0; }
                        fi
                        log_action "MULTI" "Mode: one connection ($ACTIVE)"
                        ;;
                    *)
                        json_error "Unknown mode" 400; exit 0
                        ;;
                esac
                respond_state
                ;;

            start)
                # Nothing of the owner's choice changes here (B75): the button used to start one
                # server like Play does, and the mode silently became "one server"
                multi_is_on || { json_error "multi.errors.notMulti" 409; exit 0; }
                if [ "$(multi_effective "$STATE" | jq '.ids | length')" -eq 0 ]; then
                    json_error "multi.errors.startEmpty" 400; exit 0
                fi
                GONE=$(printf '%s' "$STATE" | jq --argjson ok "$(multi_existing_ids)" '[.members[] | select(. as $m | $ok | index($m) | not)] | unique | length')
                # servers sing-box refuses are left out, a missing main one is replaced with a notice
                apply_multi_config || { json_error "$(singbox_reject_error multi.errors.apply)" 500; exit 0; }
                vpn_owner_on
                multi_restart_vpn || { json_error "multi.errors.start" 500; exit 0; }
                multi_prune_missing >/dev/null 2>&1
                vpn_is_off || log_action "VPN_STARTED" "Several connections, servers missing: ${GONE:-0}"
                json_success "$(multi_status_json | jq -c --argjson n "${GONE:-0}" '. + {start_missing: $n}')"
                ;;

            members)
                NEW=$(printf '%s' "$STATE" | jq -c --argjson b "$BODY" '
                    .members = ([$b.members[]? | strings]) | .subscriptions = ([$b.subscriptions[]? | strings])
                    | (if ($b.primary | type) == "string" and $b.primary != "" then .primary = $b.primary else . end)')
                # A server that no longer exists (deleted, or gone with its subscription) is
                # dropped from the request and named in the log — a page opened before the
                # deletion must not block saving (WireGuard/AmneziaWG take part as endpoints)
                CAT_IDS=$(multi_existing_ids)
                GONE=$(printf '%s' "$NEW" | jq -r --argjson ok "${CAT_IDS:-[]}" '
                    [.members[] | select(. as $m | $ok | index($m) | not)]
                    + (if .primary != "" and (.primary as $p | $ok | index($p) | not) then [.primary] else [] end)
                    | unique | join(" ")')
                # ...except while a subscription refresh is replacing server files: a server
                # may be moving to a new id right now; answer as before (the panel says
                # "refresh the page") instead of dropping it silently
                if [ -n "$GONE" ] && multi_refresh_running; then
                    json_error "multi.errors.notFound" 400; exit 0
                fi
                if [ -n "$GONE" ]; then
                    NEW=$(printf '%s' "$NEW" | jq -c --argjson ok "${CAT_IDS:-[]}" '
                        .members = [.members[] | select(. as $m | $ok | index($m))]
                        | if .primary != "" and (.primary as $p | $ok | index($p) | not) then .primary = (.members[0] // "") else . end')
                    log_action "MULTI" "Request named servers that no longer exist, left out: $GONE"
                fi
                EFF=$(multi_effective "$NEW")
                [ "$(printf '%s' "$EFF" | jq '.ids | length')" -gt 0 ] || { json_error "multi.errors.empty" 400; exit 0; }
                # Ticked one by one beyond the limit: refuse. A big subscription is cut
                # to the limit instead, and the panel says how many were left out.
                [ "$(printf '%s' "$NEW" | jq '.members | unique | length')" -le "$MULTI_LIMIT" ] || { json_error "multi.errors.limit" 400; exit 0; }
                multi_save "$NEW" || { json_error "Cannot save" 500; exit 0; }
                if [ "$(printf '%s' "$NEW" | jq -r '.mode')" = "multi" ]; then
                    apply_multi_config || { multi_save "$STATE"; json_error "$(singbox_reject_error multi.errors.apply)" 500; exit 0; }
                    multi_restart_vpn || { json_error "multi.errors.start" 500; exit 0; }
                fi
                respond_state
                ;;

            primary)
                ID=$(printf '%s' "$BODY" | jq -r '.id // empty')
                multi_effective "$STATE" | jq -e --arg id "$ID" '.ids | index($id)' >/dev/null 2>&1 \
                    || { json_error "multi.errors.notFound" 400; exit 0; }
                # sing-box runs without it (B67): it cannot lead
                singbox_skipped_ids | grep -qxF "$ID" && { json_error "multi.errors.skipped" 400; exit 0; }
                multi_save "$(printf '%s' "$STATE" | jq -c --arg id "$ID" '.primary = $id')" || { json_error "Cannot save" 500; exit 0; }
                set_active_config "$ID"
                multi_is_on && multi_set_primary_live "$ID"
                log_action "MULTI" "Main server: $ID"
                respond_state
                ;;

            tolerance)
                # {"ms": N} — "fastest" switches only when another server is faster by N ms
                # (50–1000, step 50); the domains' "several servers" too. A sing-box restart
                N=$(printf '%s' "$BODY" | jq -r '.ms // empty | if type == "number" then floor else empty end')
                case "$N" in ''|*[!0-9]*) json_error "Invalid value" 400; exit 0 ;; esac
                [ "$N" -ge 50 ] && [ "$N" -le 1000 ] && [ $((N % 50)) -eq 0 ] || { json_error "Invalid value" 400; exit 0; }
                tmp="$SETTINGS_FILE.tmp.$$"
                jq --argjson n "$N" '.multi_tolerance = $n' "$SETTINGS_FILE" > "$tmp" && [ -s "$tmp" ] && mv "$tmp" "$SETTINGS_FILE" \
                    || { rm -f "$tmp"; json_error "Cannot save" 500; exit 0; }
                MULTI_TOLERANCE=$N
                log_action "MULTI" "Switch threshold: $N ms"
                if [ "$(printf '%s' "$STATE" | jq -r '.mode')" = "multi" ]; then
                    ( apply_multi_config && singbox_config_ok && multi_restart_vpn ) </dev/null >/dev/null 2>&1 &
                fi
                respond_state
                ;;

            interval)
                # {"minutes": N} — how often sing-box checks the servers (B67): the shared group
                # and the domains' sets. Rarer checks save mobile traffic. A sing-box restart
                N=$(printf '%s' "$BODY" | jq -r '.minutes // empty | if type == "number" then tostring else empty end')
                case "$N" in 1|2|5|10|15|30|60) ;; *) json_error "Invalid value" 400; exit 0 ;; esac
                tmp="$SETTINGS_FILE.tmp.$$"
                # cat, not mv: keeps the file's owner and mode (settings.json is private)
                jq --argjson n "$N" '.multi_interval = $n' "$SETTINGS_FILE" > "$tmp" && [ -s "$tmp" ] && cat "$tmp" > "$SETTINGS_FILE" \
                    || { rm -f "$tmp"; json_error "Cannot save" 500; exit 0; }
                rm -f "$tmp"
                MULTI_INTERVAL=$N
                log_action "MULTI" "Servers are checked every $N min"
                (
                    if multi_is_on; then
                        apply_multi_config && [ "$CFG_CHANGED" = 1 ] && multi_restart_vpn
                    else
                        # one server: only the domains' sets have a check
                        apply_via_rules && [ "$CFG_CHANGED" = 1 ] && check_singbox_running && singbox_restart
                    fi
                ) </dev/null >/dev/null 2>&1 &
                respond_state
                ;;

            limit)
                # {"limit": N} — how many servers the group may run (8–128); not shown in the
                # panel, the counter's hidden menu sets it
                N=$(printf '%s' "$BODY" | jq -r '.limit // empty | if type == "number" then floor else empty end')
                case "$N" in ''|*[!0-9]*) json_error "Invalid limit" 400; exit 0 ;; esac
                [ "$N" -ge 8 ] && [ "$N" -le 128 ] || { json_error "multi.errors.limitRange" 400; exit 0; }
                tmp="$SETTINGS_FILE.tmp.$$"
                jq --argjson n "$N" '.multi_limit = $n' "$SETTINGS_FILE" > "$tmp" && [ -s "$tmp" ] && mv "$tmp" "$SETTINGS_FILE" \
                    || { rm -f "$tmp"; json_error "Cannot save" 500; exit 0; }
                MULTI_LIMIT=$N
                log_action "MULTI" "Server limit: $N"
                # more room: the servers of ticked subscriptions that did not fit join now
                if [ "$(printf '%s' "$STATE" | jq -r '.mode')" = "multi" ]; then
                    ( apply_multi_config && singbox_config_ok && multi_restart_vpn ) </dev/null >/dev/null 2>&1 &
                fi
                respond_state
                ;;

            strategy)
                # B42: "primary" — the main server leads; "fastest" — the fastest server
                # by sing-box's own check leads (needs a restart, 2–3 s)
                STRATEGY=$(printf '%s' "$BODY" | jq -r '.strategy // empty')
                case "$STRATEGY" in primary|fastest) ;; *) json_error "Unknown strategy" 400; exit 0 ;; esac
                if [ "$(printf '%s' "$STATE" | jq -r '.strategy')" != "$STRATEGY" ]; then
                    multi_save "$(printf '%s' "$STATE" | jq -c --arg s "$STRATEGY" '.strategy = $s')" || { json_error "Cannot save" 500; exit 0; }
                    if multi_is_on; then
                        apply_multi_config || { multi_save "$STATE"; json_error "$(singbox_reject_error multi.errors.apply)" 500; exit 0; }
                        multi_restart_vpn || { json_error "multi.errors.start" 500; exit 0; }
                    fi
                    log_action "MULTI" "Strategy: $STRATEGY"
                fi
                respond_state
                ;;

            notices)
                rm -f "$SERVER_NOTICES"
                respond_state
                ;;

            check)
                # Re-test the whole group now and remember who did not answer
                multi_check_all
                respond_state
                ;;

            check-one)
                ID=$(printf '%s' "$BODY" | jq -r '.id // empty')
                # a server of the group, or one "only for chosen domains"
                { multi_effective "$STATE" | jq -e --arg id "$ID" '.ids | index($id)' >/dev/null 2>&1 \
                  || dedicated_ids | jq -e --arg id "$ID" 'index($id)' >/dev/null 2>&1 \
                  || domain_servers_json | jq -e --arg id "$ID" 'has($id)' >/dev/null 2>&1; } \
                    || { json_error "multi.errors.notFound" 400; exit 0; }
                multi_check_one "$ID"
                respond_state
                ;;

            *)
                json_error "Unknown action" 400
                ;;
        esac
        ;;
    *)
        json_error "Method not allowed" 405
        ;;
esac
