#!/bin/sh
# Which servers do not answer, since when and why (B68).
#
# sing-box knows less than the panel wants to say. A failed check leaves a server with no
# history at all, the same as "not checked yet". And the "fastest" group checks its servers
# only while something goes through it: with a main server the measurements of the others
# stay as they were half an hour after the start. So the verdicts are kept here:
#   tick              once a minute from multi-health.sh: takes what sing-box has measured and
#                     tests the servers nobody has tested for a while
#   report <id>=<ok|down>...   the results of a check from the panel; a dead one is probed
#   report -b ...     the same, the probes go to the background
# The state is in RAM (a router reboot forgets it, and the panel says so):
#   {"<id>": {k: "ok"|"down", t: <last verdict>, since, from: ""|"boot"|"new", reason, run}}
# Times are seconds of the uptime, the clock of a router jumps after a boot. "from": the
# server has not answered once since the state exists — "boot": that began with the router,
# "new": later (a new server, or this script has just been installed).
#
# Traffic. A test of a living server costs about 16 KB, so it is made only when nobody has
# tested it for LONG minutes (while the panel is open — SHORT) and never more often than the
# owner allows (settings.json multi_interval; one of the routers lives on mobile data). A dead
# one is tried every SHORT minutes for an hour, to see it come back, then as seldom as the
# living: one that connects but lets nothing through costs a TLS handshake every time.
# When the router itself was without internet and it is back, the ones that "died" of that are
# tested at once, not in half an hour: one test each, at least 5 minutes after the last one.
# While it is away only a TCP connection a minute asks for it, a few hundred bytes.
# The probe (why it is dead) is a handshake at most, up to 10 KB, made only when a server
# dies and when the owner checks it by hand.

export PATH="/opt/bin:/opt/sbin:/usr/bin:/usr/sbin:/bin:/sbin"

VPN_MANAGER_HOME="${VPN_MANAGER_HOME:-/opt/etc/vpn-manager}"
CONFIGS="$VPN_MANAGER_HOME/configs"
API="http://127.0.0.1:9090"
DIR=/tmp/vpn-manager
STATE="$DIR/server-state.json"
LOCK="$DIR/server-state.lock"
TICK="$DIR/server-state.tick"
SEEN="$DIR/panel-open"          # touched by the panel while the page with the servers is open
LONG=30
SHORT=5
PARALLEL=4
URL="https%3A%2F%2Fwww.gstatic.com%2Fgenerate_204"

up() { cut -d. -f1 /proc/uptime; }

# a job for every line of stdin, PARALLEL at once: each <command> <line>
each() {
    local n=0 x
    while read -r x; do
        "$1" "$x" </dev/null &
        n=$((n + 1))
        [ $((n % PARALLEL)) -eq 0 ] && wait
    done
    wait
}

# ---- why a server does not answer ---------------------------------------------------
# Straight to the server over the internet connection of the router (bound to its interface):
# never through the VPN, which would only tell about another server. Protocols over UDP
# answer nobody without the key, there is nothing to ask them.

# host → an address; the resolver of the router may itself depend on the VPN, so a public one first
probe_addr() {
    local a s
    case "$1" in *:*|*[!0-9.]*) ;; *) echo "$1"; return ;; esac
    case "$1" in *:*) echo "[$1]"; return ;; esac
    for s in 77.88.8.8 127.0.0.1; do
        a=$(nslookup "$1" "$s" 2>/dev/null | awk '/^Name:/ { on = 1; next } on && /^Address/ { sub(/^Address[^:]*:[ \t]*/, ""); print $1 }')    # "Address 1: 192.0.2.1 its.name"
        case "$a" in *.*) printf '%s\n' "$a" | grep -m1 '^[0-9.]*$'; return ;; esac
        [ -n "$a" ] && { echo "[$(printf '%s\n' "$a" | head -1)]"; return; }
    done
}

# $1 — url, the rest — curl options. Prints "<connected> <tls done>", 1 or 0
probe_curl() {
    local u="$1"; shift
    curl -s -I -k -o /dev/null --noproxy '*' ${WAN:+--interface "$WAN"} --connect-timeout 5 -m 8 \
        -w '%{time_connect} %{time_appconnect}' "$@" "$u" 2>/dev/null | awk '{ print ($1 > 0), ($2 > 0) }'
}

# asked once for all the probes of a run (they start side by side, the first one asks);
# only a TCP connection, no TLS: a few hundred bytes
internet_ok() {
    local x i=0
    if mkdir "$W/inet" 2>/dev/null; then
        for x in http://77.88.8.8:443/ http://1.1.1.1:443/; do
            case "$(probe_curl "$x")" in 1*) echo 1 > "$W/inet/ok"; return 0 ;; esac
        done
        echo 0 > "$W/inet/ok"
        return 1
    fi
    while [ ! -s "$W/inet/ok" ] && [ $i -lt 20 ]; do i=$((i + 1)); sleep 1; done
    [ "$(cat "$W/inet/ok" 2>/dev/null)" != 0 ]
}

# $1 — id. The answer goes to a file: probes run side by side
probe() {
    local f="$CONFIGS/$1.json" p host port sec sni a r t0 why=""
    [ -f "$f" ] || return 0
    p=$(jq -r '[(.protocol // "shadowsocks"), (.server // "-"), (.server_port // 0 | tostring), (if (.security // "") == "" then "-" else .security end), (if (.sni // "") == "" then "-" else .sni end)] | @tsv' "$f" 2>/dev/null)
    IFS="$(printf '\t')" read -r p host port sec sni <<X
$p
X
    case "$p" in
        wireguard|hysteria2|tuic) ;;
        *)
            a=$(probe_addr "$host")
            if [ -z "$a" ]; then
                why=dns
            else
                [ "$sni" = "-" ] && sni="$host"
                t0=$(up)
                if [ "$p" = trojan ] || [ "$sec" = tls ] || [ "$sec" = reality ]; then
                    r=$(probe_curl "https://$sni:$port/" --connect-to "::$a:$port")
                else
                    r=$(probe_curl "http://$a:$port/" -m 6)" -"
                    r="${r%% *} 1"
                fi
                case "$r" in
                    "1 1") why=traffic ;;
                    "1 0") why=tls ;;
                    # refused comes back at once, silence takes the whole time
                    *) [ $(($(up) - t0)) -lt 4 ] && why=refused || why=timeout ;;
                esac
            fi ;;
    esac
    # all of this also happens when the router itself has no internet
    case "$why" in ""|dns|timeout|refused) internet_ok || why=noinet ;; esac
    echo "$1 $why" > "$W/why.$1"
}

# ---- the state ----------------------------------------------------------------------
# merge "<id> ok|down" lines of $1 into the state; prints the ids that have just died
merge() {
    local i=0 now=$(up) out
    while ! mkdir "$LOCK" 2>/dev/null; do
        i=$((i + 1)); [ $i -gt 100 ] && { rmdir "$LOCK" 2>/dev/null; i=0; }
        usleep 100000 2>/dev/null || sleep 1
    done
    [ -s "$STATE" ] && jq -e 'type == "object"' "$STATE" >/dev/null 2>&1 || echo '{}' > "$STATE"
    out=$(jq -r --rawfile v "$1" --argjson now "$now" '
        . as $s | $v | split("\n") | map(select(. != "") | split(" ")) | .[] | select(.[1] == "down" and ($s[.[0]].k // "") != "down") | .[0]' "$STATE")
    jq -c --rawfile v "$1" --argjson now "$now" --argjson run "${RUN:-0}" --arg ids "$(ls "$CONFIGS" 2>/dev/null)" '
        ($ids | split("\n") | map(rtrimstr(".json"))) as $have
        | reduce ($v | split("\n") | map(select(. != "") | split(" ")) | .[]) as [$i, $k] (.;
            .[$i] as $o
            | .[$i] = (if $k == "ok" then {k: "ok", t: $now, run: $run}
                       elif $o.k == "down" then $o + {t: $now, run: $run}
                       else {k: "down", t: $now, since: $now, run: $run,
                             from: (if $o then "" elif $now < 900 then "boot" else "new" end)} end))
        # servers that were deleted
        | with_entries(select(.key as $x | $have | index($x)))' "$STATE" > "$STATE.new" 2>/dev/null \
        && [ -s "$STATE.new" ] && mv "$STATE.new" "$STATE" || rm -f "$STATE.new"
    rmdir "$LOCK" 2>/dev/null
    [ -n "$out" ] && printf '%s\n' "$out"
    return 0
}

# the reasons found by the probes
merge_why() {
    local i=0
    cat "$W"/why.* > "$W/whys" 2>/dev/null || return 0
    while ! mkdir "$LOCK" 2>/dev/null; do
        i=$((i + 1)); [ $i -gt 100 ] && { rmdir "$LOCK" 2>/dev/null; i=0; }
        usleep 100000 2>/dev/null || sleep 1
    done
    jq -c --rawfile v "$W/whys" 'reduce ($v | split("\n") | map(select(. != "") | split(" ")) | .[]) as [$i, $r] (.;
            if .[$i].k == "down" then .[$i].reason = ($r // "") else . end)' "$STATE" > "$STATE.new" 2>/dev/null \
        && [ -s "$STATE.new" ] && mv "$STATE.new" "$STATE" || rm -f "$STATE.new"
    rmdir "$LOCK" 2>/dev/null
    return 0
}

wan_dev() { WAN=$(ip -4 route show default 2>/dev/null | grep -v singbox | sed -n 's/.* dev \([^ ]*\).*/\1/p' | head -1); }

probe_all() {
    wan_dev
    each probe
    merge_why
}

# one server through sing-box: $1 — "<id> <tag> <what it was before>"; the verdict goes to a
# file. No clear answer of sing-box (busy, restarting) — no verdict. One lost check is not yet
# a dead server: a living one is asked again after a pause
try() {
    local id tag was r
    read -r id tag was <<X
$1
X
    r=$(curl -s -m 12 "$API/proxies/$tag/delay?url=$URL&timeout=8000" 2>/dev/null)
    case "$was:$r" in down:*|*'"delay"'*) ;; *) sleep 8; r=$(curl -s -m 12 "$API/proxies/$tag/delay?url=$URL&timeout=8000" 2>/dev/null) ;; esac
    case "$r" in
        *'"delay"'*)   echo "$id ok" > "$W/v.$id" ;;
        *'"message"'*) case "$r" in *"not found"*|*"Not Found"*) ;; *) echo "$id down" > "$W/v.$id" ;; esac ;;
    esac
}

W="$DIR/server-state.$$"
mkdir -p "$W" || exit 1
trap 'rm -rf "$W"' EXIT

case "$1" in
report)
    shift
    [ "$1" = "-b" ] && { bg=1; shift; } || bg=""
    for x in "$@"; do echo "${x%=*} ${x##*=}"; done | grep -E '^[^ ]+ (ok|down)$' > "$W/v"
    [ -s "$W/v" ] || exit 0
    RUN=$(pidof sing-box | cut -d' ' -f1)
    merge "$W/v" >/dev/null
    grep ' down$' "$W/v" | cut -d' ' -f1 > "$W/dead"
    [ -s "$W/dead" ] || exit 0
    if [ -n "$bg" ]; then
        # (the work folder goes with the background part)
        trap - EXIT
        ( probe_all < "$W/dead"; rm -rf "$W" ) </dev/null >/dev/null 2>&1 &
    else
        probe_all < "$W/dead"
    fi
    ;;
tick)
    # one run at a time: with many dead servers it can outlast its minute
    if [ -f "$TICK" ] && kill -0 "$(cat "$TICK" 2>/dev/null)" 2>/dev/null && grep -q server-state "/proc/$(cat "$TICK")/cmdline" 2>/dev/null; then exit 0; fi
    echo $$ > "$TICK"
    trap 'rm -rf "$W"; rm -f "$TICK"' EXIT
    RUN=$(pidof sing-box | cut -d' ' -f1)
    [ -n "$RUN" ] || exit 0
    age=$(( $(date +%s) - $(stat -c %Y "/proc/$RUN" 2>/dev/null || date +%s) ))
    # sing-box checks its groups when it starts; give it a minute
    [ "$age" -ge 60 ] || [ "$age" -lt 0 ] || exit 0
    iv=$(jq -r '.multi_interval // 1' "$VPN_MANAGER_HOME/settings.json" 2>/dev/null)
    case "$iv" in 1|2|5|10|15|30|60) ;; *) iv=1 ;; esac
    long=$LONG
    [ -n "$(find "$SEEN" -mmin -2 2>/dev/null)" ] && long=$SHORT
    [ "$long" -ge "$iv" ] || long=$iv
    short=$SHORT; [ "$short" -ge "$iv" ] || short=$iv
    [ -s "$STATE" ] || echo '{}' > "$STATE"
    back=false
    if jq -e 'any(.[]; .k == "down" and .reason == "noinet")' "$STATE" >/dev/null 2>&1; then
        wan_dev
        internet_ok && back=true
        rm -rf "$W/inet"
    fi
    # what sing-box has measured since the last run, and who has to be tested here.
    # History there is always a success (a failure deletes it), so:
    #   measured lately                   → answers, unless it was found dead after that (B71:
    #                                       a check of a whole group leaves the old good
    #                                       result of a server that hangs)
    #   answered in this run of sing-box
    #   and has no history now            → a check of sing-box failed: tested here once more
    #   nobody tested it for too long     → tested here
    curl -s -m 5 "$API/proxies" 2>/dev/null | jq -r --slurpfile s "$STATE" --argjson now "$(up)" --argjson wall "$(date +%s)" \
        --argjson run "$RUN" --argjson back "$back" --argjson long $((long * 60 - 20)) --argjson short $((short * 60 - 20)) '
        .proxies // {} | to_entries[] | select(.key | startswith("m-") or (startswith("x-") and . != "x-none"))
        | .key as $tag | ($tag[2:]) as $id | ($s[0][$id] // null) as $o
        | ((.value.history // []) | .[-1] // null) as $h
        | (if $h and ($h.delay // 0) > 0 then ($wall - ($h.time | .[:19] + "Z" | fromdateiso8601)) else null end) as $age
        | ($now - ($o.t // -999999)) as $seen
        | if $age != null and ($age < $long or $age < 0) and ($o.k != "down" or $age <= $seen + 2) then (if $o.k == "ok" and $seen < 240 then empty else "v \($id) ok" end)
          elif $o == null or ($o.k == "ok" and $age == null) or ($back and $o.k == "down" and $o.reason == "noinet" and $seen >= 280) or $seen >= (if $o.k == "down" and $now - $o.since < 3600 then $short else $long end) then "t \($id) \($tag) \($o.k // "new")"
          else empty end' > "$W/plan" 2>/dev/null
    grep '^v ' "$W/plan" | cut -d' ' -f2- > "$W/v"
    grep '^t ' "$W/plan" | cut -d' ' -f2- | each try
    cat "$W"/v.* >> "$W/v" 2>/dev/null
    [ -s "$W/v" ] || exit 0
    merge "$W/v" > "$W/dead"
    # dead with the internet back: now there is another reason to find
    if [ "$back" = true ]; then
        grep ' down$' "$W/v" | cut -d' ' -f1 | while read -r x; do
            jq -e --arg i "$x" '.[$i].reason == "noinet"' "$STATE" >/dev/null 2>&1 && echo "$x"
        done >> "$W/dead"
    fi
    [ -s "$W/dead" ] && probe_all < "$W/dead"
    ;;
*)
    echo "Usage: $0 {tick|report [-b] <id>=<ok|down>...}"; exit 1 ;;
esac
exit 0
