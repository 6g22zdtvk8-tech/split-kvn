#!/bin/sh
# =============================================================================
# Tailscale on this router (B61) — the work is done by scripts/tailscale.sh
# GET  /tailscale.cgi            → state
# POST /tailscale.cgi/install | adopt | remove | login | cancel | logout
# POST /tailscale.cgi/exit       {"enabled": true|false}
# POST /tailscale.cgi/policy     {"policy": "direct|split|vpnprimary|fullvpn"}
# =============================================================================

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
. "$SCRIPT_DIR/common.sh"

if ! validate_session; then
    json_error "Authorization required" 401
    exit 0
fi

TS="$VPN_MANAGER_HOME/scripts/tailscale.sh"
[ -x "$TS" ] || { json_error "errors.tsMissing" 500; exit 0; }

ACTION=$(echo "$PATH_INFO" | sed 's/^\///' | cut -d'/' -f1)

send_status() {
    local s; s=$("$TS" status 2>/dev/null)
    [ -n "$s" ] && json_success "$s" || json_error "errors.tsStatus" 500
}

if [ "$REQUEST_METHOD" != "POST" ]; then
    case "$ACTION" in
        ''|status) send_status ;;
        *) json_error "Method not supported" 405 ;;
    esac
    exit 0
fi

BODY=$(read_post_data)

case "$ACTION" in
    install|adopt|remove|login)
        # Long: runs on its own, the panel follows it through the state
        # (removal does not wait for a login that nobody finished)
        ONGOING=""; [ "$ACTION" = remove ] && ONGOING=login
        if "$TS" busy $ONGOING; then
            json_error "errors.tsBusy" 409
            exit 0
        fi
        rm -f /tmp/vpn-manager/tailscale-job
        ( "$TS" "$ACTION" >/dev/null 2>&1 </dev/null & ) >/dev/null 2>&1
        log_action "TAILSCALE" "$ACTION"
        # Answer once it has begun, so the next poll already shows it
        for i in 1 2 3; do [ -f /tmp/vpn-manager/tailscale-job ] && break; sleep 1; done
        json_success "{\"started\":true}"
        ;;
    cancel)
        "$TS" cancel >/dev/null 2>&1
        json_success
        ;;
    logout)
        log_action "TAILSCALE" "logout"
        "$TS" logout >/dev/null 2>&1
        json_success
        ;;
    exit)
        case "$(echo "$BODY" | jq -r '.enabled' 2>/dev/null)" in
            true) V=on ;; false) V=off ;;
            *) json_error "Invalid value" 400; exit 0 ;;
        esac
        if "$TS" exit $V >/dev/null 2>&1; then
            log_action "TAILSCALE" "exit node $V"
            send_status
        else
            json_error "errors.tsExit" 500
        fi
        ;;
    policy)
        P=$(json_get_value "$BODY" policy)
        case "$P" in direct|split|vpnprimary|fullvpn) ;; *) json_error "Invalid policy" 400; exit 0 ;; esac
        if "$TS" policy "$P" >/dev/null 2>&1; then
            log_action "TAILSCALE" "policy $P"
            send_status
        else
            json_error "errors.tsPolicy" 500
        fi
        ;;
    *) json_error "Unknown action" 404 ;;
esac
