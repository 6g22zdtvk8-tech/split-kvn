#!/bin/sh
# Several connections: keep traffic off a dead main server (B29).
#
# The "vpn" fallback group only moves on when opening a connection fails. A TCP-based
# server that is down refuses at once, but WireGuard/AmneziaWG have no such refusal:
# a dead endpoint takes the connection and nothing comes back. So once a minute (cron)
# the main server is tested through sing-box itself (Clash API delay test); after two
# failures in a row the live main switch (vpn-main) goes to the fastest server that
# answers, and back to the main server once it answers twice in a row. Only the running
# sing-box is switched — multi.json keeps the owner's choice of the main server.
# State lives in RAM; the drive is not written.

export PATH="/opt/bin:/opt/sbin:/usr/bin:/usr/sbin:/bin:/sbin"

VPN_MANAGER_HOME="${VPN_MANAGER_HOME:-/opt/etc/vpn-manager}"
MULTI_FILE="$VPN_MANAGER_HOME/multi.json"
CLASH_API="http://127.0.0.1:9090"
STATE="/tmp/vpn-manager/multi-health"
LOCK="/tmp/multi-health.lock"
URL="https%3A%2F%2Fwww.gstatic.com%2Fgenerate_204"
FAILS_TO_SWITCH=2
OKS_TO_RETURN=2

log() { logger -t multi-health "$*" 2>/dev/null; return 0; }

# sing-box memory: a line in the log when it nears the soft limit (S99: 45 % of RAM below
# ~768 MB, a third above — keep both formulas the same),
# at most once an hour — the first sign before the kernel would kill it
_sb=$(pidof sing-box 2>/dev/null | awk '{print $1}')
if [ -n "$_sb" ]; then
    _rss=$(awk '/^VmRSS:/ {print $2}' /proc/$_sb/status 2>/dev/null)
    _lim=$(awk '/^MemTotal:/ {printf "%d", ($2 < 768 * 1024 ? $2 * 0.45 : $2 / 3)}' /proc/meminfo 2>/dev/null)
    _mark=/tmp/vpn-manager-mem-warned
    if [ -n "$_rss" ] && [ -n "$_lim" ] && [ "$_rss" -gt $((_lim * 9 / 10)) ] && \
       { [ ! -f "$_mark" ] || [ $(( $(date +%s) - $(date -r "$_mark" +%s 2>/dev/null || echo 0) )) -gt 3600 ]; }; then
        logger -t vpn-manager "sing-box uses $((_rss / 1024)) MB of RAM (soft limit $((_lim / 1024)) MB)"
        touch "$_mark"
    fi
fi

_api="http://127.0.0.1:9090"

# B65: a set of servers "by priority" is a selector vp-gN = [#1, #2, #3…]; the first one that
# answers carries the traffic. sing-box has no group for that: urltest goes by speed, and its
# "fallback" group has no check of its own (it learns of a dead server from connections that
# hang there, one by one). So the order is kept here, once a minute, through the Clash API —
# no restart, nothing written to the drive:
#   the current server answers and is #1   one request, nothing else happens
#   the current server is dead             the first living one in the order, at once. Dead
#                                          means three tries in a row failed: one lost check
#                                          must not move the traffic
#   a higher one is back                   return to it after PRIO_OKS good checks in a row,
#                                          so a server that comes and goes does not drag the
#                                          traffic back and forth
# prio_set returns 0 when the set has a living server, 1 when all of them are dead, 2 when
# sing-box gave no clear answer (then nothing changes in this run).
PRIO_OKS=3
PRIO_DIR=/tmp/vpn-manager/prio
_turl="url=https%3A%2F%2Fwww.gstatic.com%2Fgenerate_204"

# State of one server by a test through sing-box: 1 answers, 0 does not, ? unknown. Only a
# real verdict of sing-box counts as "does not answer": no reply, an empty or broken one, an
# unknown tag say nothing about the server (sing-box is starting, busy or restarted), and
# traffic must not leave a living server because of them. $1 — tag, $2 — time to answer, ms
srv_state() {
    local r code
    r=$(curl -s -m $(($2 / 1000 + 4)) -w '\n%{http_code}' "$_api/proxies/$1/delay?$_turl&timeout=$2" 2>/dev/null)
    code=$(printf '%s\n' "$r" | tail -n 1)
    r=$(printf '%s\n' "$r" | sed '$d')
    # (jq before 1.7 calls an empty input a success)
    [ -n "$r" ] || code=""
    case "$code" in
        200)     printf '%s' "$r" | jq -e '(.delay | type) == "number" and .delay > 0' >/dev/null 2>&1 && { echo 1; return; } ;;
        503|504) printf '%s' "$r" | jq -e '(.message | type) == "string"' >/dev/null 2>&1 && { echo 0; return; } ;;
    esac
    echo '?'
}

# The same with several tries: answers once — 1; every try said "no" — 0; else unknown
srv_state_tries() {
    local i=1 s all=0
    while :; do
        s=$(srv_state "$1" "$2")
        [ "$s" = 1 ] && { echo 1; return; }
        [ "$s" = 0 ] || all='?'
        [ $i -ge "$3" ] && break
        i=$((i + 1)); sleep 3
    done
    echo "$all"
}

# The living servers of a group, one per line (all are tested at once). Returns 1 when
# sing-box gave no usable answer; an empty list with 0 means "none of them answers"
grp_alive() {
    local r
    r=$(curl -s -m 15 -w '\n%{http_code}' "$_api/group/$1/delay?$_turl&timeout=8000" 2>/dev/null)
    [ "$(printf '%s\n' "$r" | tail -n 1)" = 200 ] || return 1
    r=$(printf '%s\n' "$r" | sed '$d')
    [ -n "$r" ] && printf '%s' "$r" | jq -e 'type == "object"' >/dev/null 2>&1 || return 1
    printf '%s' "$r" | jq -r 'to_entries[] | select((.value | type) == "number" and .value > 0) | .key' 2>/dev/null
}

# Switch a selector; success only when sing-box confirms it (204)
sel_put() {
    [ "$(curl -s -m 5 -o /dev/null -w '%{http_code}' -X PUT -H 'Content-Type: application/json' -d "{\"name\":\"$2\"}" "$_api/proxies/$1" 2>/dev/null)" = 204 ]
}

prio_switch() {
    if sel_put "$1" "$2"; then
        logger -t vpn-manager "B65: $1 → $2 ($3)"
    else
        logger -t vpn-manager "B65: $1 → $2 refused by sing-box, left as it was"
        return 1
    fi
}

prio_set() {
    local set="$1" st="$PRIO_DIR/$1" info now first s="" up m n old to=""
    info=$(curl -s -m 5 "$_api/proxies/$set")
    now=$(printf '%s' "$info" | jq -r '.now // empty' 2>/dev/null)
    first=$(printf '%s' "$info" | jq -r '.all[0] // empty' 2>/dev/null)
    [ -n "$now" ] && [ -n "$first" ] || return 2
    # several sets may stand on the same server: it is tried once per run
    case "$_tried" in
        *" $now:1 "*) s=1 ;;
        *" $now:0 "*) s=0 ;;
        *" $now:? "*) s='?' ;;
        *) s=$(srv_state_tries "$now" 8000 3); _tried="$_tried$now:$s " ;;
    esac
    [ "$s" = "?" ] && return 2
    if [ "$s" = 1 ] && [ "$now" = "$first" ]; then
        rm -f "$st"
        return 0
    fi
    # the living ones; no usable answer — everything stays as it is until the next run
    if ! up=$(grp_alive "$set"); then
        [ "$s" = 1 ] && return 0
        return 2
    fi
    if [ "$s" = 0 ] && [ -z "$up" ]; then
        # all dead: a serious verdict, asked twice
        sleep 3
        up=$(grp_alive "$set") || return 2
        [ -n "$up" ] || { rm -f "$st"; return 1; }
    fi
    # in the order of the set
    up=$(printf '%s' "$info" | jq -r --arg up "$up" '($up | split("\n")) as $u | .all[] | select(. as $m | $u | index($m))' 2>/dev/null)
    if [ "$s" = 0 ]; then
        for m in $up; do to="$m"; break; done
        [ -n "$to" ] || return 2
        [ "$to" = "$now" ] || prio_switch "$set" "$to" "$now does not answer"
        rm -f "$st"
        return 0
    fi
    # good checks in a row of every server above the current one: "<tag> <count>" per line
    old=$(cat "$st" 2>/dev/null)
    : > "$st"
    for m in $up; do
        printf '%s' "$info" | jq -e --arg m "$m" --arg n "$now" '(.all | index($m)) < (.all | index($n))' >/dev/null 2>&1 || break
        n=$(printf '%s\n' "$old" | awk -v m="$m" '$1 == m { print $2 + 0; exit }')
        n=$((${n:-0} + 1))
        echo "$m $n" >> "$st"
        [ -z "$to" ] && [ "$n" -ge "$PRIO_OKS" ] && to="$m"
    done
    # a refused switch keeps the counts: the next run tries again
    [ -n "$to" ] && prio_switch "$set" "$to" "answers again, above $now in the order" && rm -f "$st"
    return 0
}

# The way of the entries of a set: via-<set> = [vp-<set>, vpn]. $1 — its selector, $2 — alive
# or dead. None of the servers answers → the shared group; back after several good checks
# (the same flapping). "Never" and "equal" have one way only, nothing to switch
prio_via() {
    local info own now shared n=0 want
    info=$(curl -s -m 5 "$_api/proxies/$1")
    own=$(printf '%s' "$info" | jq -r '.all[0] // empty' 2>/dev/null)
    now=$(printf '%s' "$info" | jq -r '.now // empty' 2>/dev/null)
    shared=$(printf '%s' "$info" | jq -r '.all[1] // empty' 2>/dev/null)
    [ -n "$shared" ] && [ -n "$now" ] || return 0
    want="$shared"
    if [ "$2" = alive ]; then
        want="$own"
        if [ "$now" != "$own" ]; then
            n=$(cat "$PRIO_DIR/$1" 2>/dev/null); n=$((${n:-0} + 1))
            [ "$n" -ge "$PRIO_OKS" ] || { echo "$n" > "$PRIO_DIR/$1"; return 0; }
        fi
    fi
    [ "$want" = "$now" ] || prio_switch "$1" "$want" "the servers of the set: $2" || return 0
    rm -f "$PRIO_DIR/$1"
}

# One run at a time for the priority sets: with dead servers a check can outlast its minute,
# and two runs side by side would count the same good check twice. The lock covers only this
# part (the checks below can take minutes when many servers are dead, and would hold up the
# next run). It holds the pid of its run: a lock is thrown away only when that run is gone
_plock=/tmp/multi-health.prio.lock
plock_dead() {
    local p
    p=$(cat "$_plock/pid" 2>/dev/null)
    # no pid: its run is just being started, or was killed at that very moment
    [ -n "$p" ] || { [ -n "$(find "$_plock" -maxdepth 0 -mmin +1 2>/dev/null)" ]; return; }
    kill -0 "$p" 2>/dev/null || return 0
    # the number may have gone to another program since
    [ -r "/proc/$p/cmdline" ] && ! grep -q multi-health "/proc/$p/cmdline" 2>/dev/null
}
_tried=" "
# B67: how often sing-box itself checks the "fastest" groups, minutes. With a rare check a
# dead server would stay chosen until the next one (up to an hour). So the server that
# carries the traffic is still tried here every minute, and only when it is dead the whole
# group is checked at once: sing-box then takes the fastest of the living ones
_iv=$(jq -r '.multi_interval // 1' "$VPN_MANAGER_HOME/settings.json" 2>/dev/null)
case "$_iv" in 1|2|5|10|15|30|60) ;; *) _iv=1 ;; esac

# The state of the server a group has chosen, tried once per run however many sets use it
# (the priority sets, which share the list of the tried ones, are seen to before this)
grp_now_state() {
    local n s
    n=$(curl -s -m 5 "$_api/proxies/$1" 2>/dev/null | jq -r '.now // empty' 2>/dev/null)
    [ -n "$n" ] || { _gs='?'; return; }
    case "$_tried" in
        *" $n:1 "*) _gs=1 ;;
        *" $n:0 "*) _gs=0 ;;
        *" $n:? "*) _gs='?' ;;
        # one try is enough: a "no" only leads to the check of the whole group
        *) _gs=$(srv_state "$n" 6000); _tried="$_tried$n:$_gs " ;;
    esac
}

# sing-box checks a group once when it starts. A server that missed that check (no internet
# yet at boot, a slow handshake) would stay "not checked" until the next one. So with a rare
# check all groups are checked twice more in the first minutes of a new sing-box; a try
# without a single answer (still no internet) does not count
if [ "$_iv" -gt 1 ] && [ -n "$_sb" ]; then
    _sf=/tmp/vpn-manager/health-start
    read -r _sp _sn 2>/dev/null < "$_sf" || _sp=""
    [ "$_sp" = "$_sb" ] || _sn=0
    if [ "${_sn:-0}" -lt 2 ]; then
        _any=""
        # counted before the work: with dead servers it can outlast its minute, and the next
        # run must not do the same once more
        mkdir -p /tmp/vpn-manager
        echo "$_sb $((_sn + 1))" > "$_sf"
        for _g in $(curl -s -m 5 "$_api/proxies" 2>/dev/null | jq -r '.proxies | keys[] | select(. == "vpn-auto" or startswith("vg-") or startswith("vge-"))' 2>/dev/null); do
            [ -n "$(grp_alive "$_g")" ] && _any=1
        done
        [ -n "$_any" ] || echo "$_sb $_sn" > "$_sf"
    fi
fi

_prios=$(curl -s -m 5 "$_api/proxies" 2>/dev/null | jq -r '.proxies | keys[] | select(startswith("vp-"))' 2>/dev/null)
if [ -n "$_prios" ]; then
    mkdir -p "$PRIO_DIR"
    [ -d "$_plock" ] && plock_dead && rm -rf "$_plock"
    if mkdir "$_plock" 2>/dev/null; then
        echo $$ > "$_plock/pid"
        trap 'rm -rf "$_plock"' EXIT
        for _p in $_prios; do
            prio_set "$_p"
            case $? in
                0) prio_via "via-${_p#vp-}" alive ;;
                1) prio_via "via-${_p#vp-}" dead ;;
            esac    # 2 — unknown: nothing changes
        done
        rm -rf "$_plock"
        trap - EXIT
    fi
fi

# B44: entries sent through a chosen server or dedicated group (selectors via-* = [own way, vpn]): the
# server does not answer → the selector goes to the group's way; it answers again → back
for _sel in $(curl -s -m 5 "$_api/proxies" 2>/dev/null | jq -r '.proxies | keys[] | select(startswith("via-"))' 2>/dev/null); do
    # its own way first (x-<id> or a dedicated group vg-gN), the shared group last
    _info=$(curl -s -m 5 "$_api/proxies/$_sel")
    _x=$(printf '%s' "$_info" | jq -r '.all[0] // empty' 2>/dev/null)
    _now=$(printf '%s' "$_info" | jq -r '.now // empty' 2>/dev/null)
    _all=$(printf '%s' "$_info" | jq -r '.all[-1] // empty' 2>/dev/null)
    [ -n "$_x" ] && [ -n "$_now" ] || continue
    # a set by priority was seen to above; x-none is the closed way, there is nothing to check
    case "$_x" in vp-*|x-none) continue ;; esac
    # a dedicated group is fine while any of its servers answers (the group check also
    # tells urltest which one); a single server must answer itself
    case "$_x" in
        vg-*)
            # sing-box answers a group check with {} while its own minute check of that group runs —
            # that is "busy", not "dead": ask again, then server by server (a false "dead" sent the
            # domains to the shared group for a minute several times an hour, 27.10)
            _ok='?'
            if [ "$_iv" -gt 1 ]; then
                grp_now_state "$_x"
                [ "$_gs" = 1 ] && _ok=1
            fi
            [ "$_ok" = 1 ] || for _try in 1 2; do
                [ -n "$(grp_alive "$_x")" ] && { _ok=1; break; }
                sleep 3
            done
            if [ "$_ok" != 1 ]; then
                _ms=$(curl -s -m 5 "$_api/proxies/$_x" 2>/dev/null | jq -r '.all[]?' 2>/dev/null)
                [ -n "$_ms" ] && _ok=0
                for _m in $_ms; do
                    case "$(srv_state "$_m" 6000)" in
                        1) _ok=1; break ;;
                        0) ;;
                        *) _ok='?' ;;
                    esac
                done
            fi ;;
        *)  _ok=$(srv_state_tries "$_x" 8000 2)
            # "equal": the dead server is the one the race has chosen, let it choose again
            case "$_x" in vge-*) [ "$_ok" = 0 ] && [ "$_iv" -gt 1 ] && grp_alive "$_x" >/dev/null ;; esac ;;
    esac
    case "$_ok" in
        1) _want="$_x" ;;
        0) _want="$_all" ;;
        *) continue ;;    # no word from sing-box: nothing changes in this run
    esac
    if [ -n "$_want" ] && [ "$_want" != "$_now" ]; then
        sel_put "$_sel" "$_want" && logger -t vpn-manager "B44: $_sel → $_want"
    fi
done

jq -e '.mode == "multi"' "$MULTI_FILE" >/dev/null 2>&1 || exit 0
# "fastest" (B42): no main server to watch, sing-box picks the server itself. When it does
# that rarely (B67), a chosen server that died is caught here
if jq -e '.strategy == "fastest"' "$MULTI_FILE" >/dev/null 2>&1; then
    if [ "$_iv" -gt 1 ]; then
        grp_now_state vpn-auto
        [ "$_gs" = 0 ] && grp_alive vpn-auto >/dev/null && log "The fastest server does not answer, all servers checked again"
    fi
    exit 0
fi
mkdir -p /tmp/vpn-manager
[ -f "$LOCK" ] && [ $(( $(date +%s) - $(date -r "$LOCK" +%s 2>/dev/null || echo 0) )) -lt 120 ] && exit 0
touch "$LOCK"
trap 'rm -f "$LOCK"' EXIT

main="m-$(jq -r '.primary // ""' "$MULTI_FILE")"
[ "$main" != "m-" ] || exit 0
now=$(curl -s -m 3 "$CLASH_API/proxies/vpn-main" | jq -r '.now // empty' 2>/dev/null)
[ -n "$now" ] || exit 0   # sing-box not running or no group

alive() { curl -s -m 8 "$CLASH_API/proxies/$1/delay?url=$URL&timeout=6000" | jq -e '(.delay // 0) > 0' >/dev/null 2>&1; }

# fastest server that answers now, other than $1. sing-box answers {} while its own
# minute check of the group is running, so ask twice; then take the group's own pick
best_other() {
    local r="" i
    for i in 1 2; do
        r=$(curl -s -m 20 "$CLASH_API/group/vpn-auto/delay?url=$URL&timeout=6000" 2>/dev/null \
            | jq -r --arg x "$1" 'to_entries | map(select(.key != $x and (.value | type) == "number" and .value > 0)) | sort_by(.value) | .[0].key // empty' 2>/dev/null)
        [ -n "$r" ] && break
        sleep 3
    done
    [ -n "$r" ] || r=$(curl -s -m 3 "$CLASH_API/proxies/vpn-auto" | jq -r --arg x "$1" '.now // empty | select(. != $x)' 2>/dev/null)
    echo "$r"
}

fails=0; oks=0
[ -f "$STATE" ] && read -r fails oks < "$STATE"
case "$fails$oks" in *[!0-9]*|'') fails=0; oks=0 ;; esac

switch_to() {
    curl -s -m 5 -X PUT -H 'Content-Type: application/json' -d "{\"name\":\"$1\"}" "$CLASH_API/proxies/vpn-main" >/dev/null 2>&1
}

if alive "$main"; then
    fails=0
    if [ "$now" != "$main" ]; then
        oks=$((oks + 1))
        if [ "$oks" -ge "$OKS_TO_RETURN" ]; then
            switch_to "$main"
            log "Main server $main answers again, traffic back to it (was on $now)"
            oks=0
        fi
    fi
else
    oks=0
    fails=$((fails + 1))
    if [ "$fails" -ge "$FAILS_TO_SWITCH" ]; then
        # Already on a stand-in that still answers: nothing to do
        if [ "$now" != "$main" ] && alive "$now"; then
            :
        else
            to=$(best_other "$main")
            if [ -n "$to" ] && [ "$to" != "$now" ]; then
                switch_to "$to"
                log "Main server $main does not answer, traffic moved to $to"
            elif [ -z "$to" ]; then
                log "Main server $main does not answer and no other server answers"
            fi
        fi
    fi
fi
echo "$fails $oks" > "$STATE"
