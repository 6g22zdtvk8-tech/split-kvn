#!/bin/sh
# =============================================================================
# Tailscale on the router, run by the panel (B61)
#
# Userspace mode: no TUN interface and no firewall rules of Tailscale's own. The
# daemon runs under its own group, and that group is how the router tells its traffic
# from everything else (iptables "owner" match) — the program's name or path can
# change with a package update, the group is set by us at every start and checked
# every minute.
#
# What the group is allowed to do (chains KVN_TS):
#   - on the router itself: the panel (only while it has a password), SSH, DNS. The
#     rest of loopback is closed: tailscaled passes a connection from the tailnet to
#     127.0.0.1, where the firmware and sing-box listen without any password;
#   - the home network: nothing except Tailscale's own UDP;
#   - Tailscale's control servers: always through the VPN, some providers freeze them;
#   - the internet, for devices that chose this router as their exit node: by the
#     Split-KVN policy picked in the panel.
#
# Usage: tailscale.sh install|adopt|remove|login|cancel|logout|exit on|off|
#                     policy <p>|start|stop|restart|rules|rules-ok|rules-drop|check|status|cron-line
# =============================================================================

export PATH="/opt/bin:/opt/sbin:/usr/bin:/usr/sbin:/bin:/sbin"
[ -f /opt/etc/ssl/certs/ca-certificates.crt ] && export SSL_CERT_FILE=/opt/etc/ssl/certs/ca-certificates.crt

VPN_MANAGER_HOME="${VPN_MANAGER_HOME:-/opt/etc/vpn-manager}"
CONF="$VPN_MANAGER_HOME/tailscale.json"
SETTINGS_FILE="$VPN_MANAGER_HOME/settings.json"
AUTH_DB="$VPN_MANAGER_HOME/auth.db"
INIT=/opt/etc/init.d/S06tailscaled
INIT_ORIG="$VPN_MANAGER_HOME/tailscaled.init.orig"
INIT_MARK="managed by Split-KVN"
BIN=/opt/bin/tailscaled
CLI=/opt/bin/tailscale
STATE_FILE=/opt/var/tailscaled.state
STATE_DIR=/opt/var/lib/tailscale
CRONTAB=/opt/var/spool/cron/crontabs/root
RUN=/tmp/vpn-manager
JOB="$RUN/tailscale-job"          # "<operation> <running|error> <error key>"
SIG="$RUN/tailscale-rules"        # what the rules were built for, and what came out
FAILS="$RUN/tailscale-fails"
LOGIN_PID="$RUN/tailscale-login.pid"
GID=900
TS_PORT=41641
TUN_FWMARK=0x100
CHAIN=KVN_TS
# Tailscale's control plane and login servers (its published range)
CONTROL_NET=192.200.0.0/24
MIN_DISK_KB=102400
MIN_RAM_KB=92160

mkdir -p "$RUN" 2>/dev/null

log() { logger -t tailscale-kvn "$*" 2>/dev/null; return 0; }

# run_t <seconds> <command...>: the firmware and Entware have no "timeout" by default
run_t() {
    local s=$1 p w rc; shift
    "$@" & p=$!
    ( sleep "$s"; kill $p ) >/dev/null 2>&1 & w=$!
    wait $p; rc=$?
    kill $w 2>/dev/null
    return $rc
}

_W=""
if iptables -w 5 -L OUTPUT -n >/dev/null 2>&1; then _W="-w 5"
elif iptables -w -L OUTPUT -n >/dev/null 2>&1; then _W="-w"; fi
ipt() { iptables $_W "$@"; }
ip6t() { ip6tables $_W "$@"; }
# With the lock wait: a busy lock must not read as "no IPv6 here"
have6() { command -v ip6tables >/dev/null 2>&1 && ip6t -L OUTPUT -n >/dev/null 2>&1; }
# IPv6 to the internet on a router that cannot filter it: there the group cannot be held
ipv6_unguarded() { ! have6 && awk '$4 == "00" && $6 != "lo" {f=1} END {exit !f}' /proc/net/if_inet6 2>/dev/null; }

conf() { jq -r --arg d "$2" '.'"$1"' // $d' "$CONF" 2>/dev/null || echo "$2"; }
conf_set() {    # conf_set <jq expression> [jq args...]
    local expr="$1" tmp="$CONF.tmp.$$"; shift
    [ -s "$CONF" ] || echo '{}' > "$CONF"
    if jq "$@" "$expr" "$CONF" > "$tmp" 2>/dev/null && [ -s "$tmp" ]; then mv "$tmp" "$CONF"; chmod 600 "$CONF"; else rm -f "$tmp"; return 1; fi
}
managed() { [ "$(conf managed false)" = true ]; }
installed() { [ -x "$BIN" ] && [ -x "$CLI" ]; }
init_ours() { grep -q "$INIT_MARK" "$INIT" 2>/dev/null; }
dnsmasq_port() { local p; p=$(jq -r '.dnsmasq_port // 5354' "$SETTINGS_FILE" 2>/dev/null); case "$p" in ''|*[!0-9]*) p=5354 ;; esac; echo "$p"; }
web_port() { local p; p=$(jq -r '.web_port // 8001' "$SETTINGS_FILE" 2>/dev/null); case "$p" in ''|*[!0-9]*) p=8001 ;; esac; echo "$p"; }
panel_password_set() { grep -q '"auth_mode"[[:space:]]*:[[:space:]]*"password"' "$AUTH_DB" 2>/dev/null; }
ssh_ports() {
    local p; p=$(sed -n 's/^PORT=["'\'']*\([0-9][0-9]*\).*/\1/p' /opt/etc/config/dropbear.conf 2>/dev/null | head -1)
    echo "22 ${p:-222}" | tr ' ' '\n' | sort -un | tr '\n' ' '
}
pid_of() { pidof tailscaled 2>/dev/null | awk '{print $1}'; }
# Effective group of the running daemon: sockets carry it, the rules match it
running_gid() { local p; p=$(pid_of); [ -n "$p" ] && awk '/^Gid:/ {print $3}' "/proc/$p/status" 2>/dev/null; }

owner_supported() {
    local ok=1
    ipt -t mangle -N KVN_TS_TEST 2>/dev/null
    ipt -t mangle -A KVN_TS_TEST -m owner --gid-owner $GID -j RETURN 2>/dev/null && ok=0
    ipt -t mangle -F KVN_TS_TEST 2>/dev/null; ipt -t mangle -X KVN_TS_TEST 2>/dev/null
    return $ok
}

# --- Rules --------------------------------------------------------------------

mark_chain() {    # the Split-KVN chain of the chosen policy; empty = straight to the internet
    case "$(conf policy split)" in
        direct) ;;
        vpnprimary) echo SING_BOX_MARK_VPNP ;;
        fullvpn) echo SING_BOX_MARK_FULL ;;
        *) echo SING_BOX_MARK ;;
    esac
}

# The chain to use right now: none while the VPN is stopped (its chains are gone and
# the home devices go straight to the internet too)
live_mark_chain() {
    local c; [ "$(conf exit false)" = true ] || return 0
    c=$(mark_chain); [ -n "$c" ] && ipt -t mangle -S "$c" >/dev/null 2>&1 && echo "$c"
}

# What the rules have to be, read in one go. The rules are built from this reading and
# signed with it: should the VPN, the password or the settings change meanwhile, the next
# comparison sees the difference (signing with a fresh reading certified wrong rules)
rules_read() {
    w_exit=$(conf exit false); w_policy=$(conf policy split); w_chain=$(live_mark_chain)
    w_pw=no; panel_password_set && w_pw=yes
    w_web=$(web_port); w_ssh=$(ssh_ports); w_dns=$(dnsmasq_port)
    WANTED="exit=$w_exit chain=$w_chain policy=$w_policy pw=$w_pw web=$w_web ssh=$w_ssh dns=$w_dns"
}

# One builder at a time, and never in the middle of S98's chain swap: the same lock
RULES_LOCKDIR=/tmp/singbox-rules.lock.d
rules_lock() {
    local i=0
    while ! mkdir "$RULES_LOCKDIR" 2>/dev/null; do
        # older than a minute: left by a run that died
        [ -n "$(find "$RULES_LOCKDIR" -prune -mmin +1 2>/dev/null)" ] && { rm -rf "$RULES_LOCKDIR"; continue; }
        i=$((i + 1)); [ $i -ge 40 ] && return 1
        sleep 1
    done
}
rules_unlock() { rm -rf "$RULES_LOCKDIR"; }

rules_dump() {
    ipt -t mangle -S $CHAIN 2>/dev/null; ipt -t nat -S $CHAIN 2>/dev/null; ipt -S $CHAIN 2>/dev/null
    have6 && ip6t -S $CHAIN 2>/dev/null
    return 0
}

# The last packets of a connection (FIN, RST) leave after its socket is gone, and the
# "owner" match no longer sees them: without this they went out past the VPN and the far
# end of the tunnel kept the connection open. Only connections marked by our chain match
tail_rule() { ipt -t mangle "$1" OUTPUT -p tcp -m connmark --mark $TUN_FWMARK -j MARK --set-xmark $TUN_FWMARK/0xffffffff 2>/dev/null; }

jump_ok() { "$1" -t "$2" -C OUTPUT -m owner --gid-owner $GID -j $CHAIN 2>/dev/null; }

rules_same() {
    [ -s "$SIG" ] || return 1
    jump_ok ipt mangle && jump_ok ipt nat && jump_ok ipt filter || return 1
    if have6; then jump_ok ip6t filter || return 1; elif ipv6_unguarded; then return 1; fi
    tail_rule -C || return 1
    # Looked at directly as well, whatever the signature says
    if [ -n "$w_chain" ]; then
        ipt -t mangle -S $CHAIN 2>/dev/null | grep -q -- " -j $w_chain\$" || return 1
    fi
    [ "$(cat "$SIG")" = "$(echo "$WANTED"; rules_dump)" ]
}
rules_ok() { rules_read; rules_same; }

# Each table is replaced in one step (iptables-restore), so there is no moment when the
# group's traffic meets half a set of rules
rules_apply() {
    rules_ok && return 0
    rules_lock || { log "rules are busy for too long, left for the next check"; return 1; }
    local i rc=1
    # The state may move while the rules are being built (a firmware reload, VPN stop)
    for i in 1 2 3; do
        rules_ok && { rc=0; break; }
        rules_build || break
    done
    [ $rc = 0 ] || { rules_ok && rc=0; }
    rules_unlock
    return $rc
}

rules_build() {
    local f="$RUN/tailscale-restore.$$" web=$w_web dns=$w_dns c=$w_chain p i ok=0
    ipv6_unguarded && { log "IPv6 is on and cannot be filtered here"; rm -f "$SIG"; return 1; }
    {
        echo "*mangle"; echo ":$CHAIN - [0:0]"
        echo "-A $CHAIN -o lo -j RETURN"
        # Tailscale's own packets between devices never go into the VPN
        echo "-A $CHAIN -p udp -m udp --sport $TS_PORT -j RETURN"
        echo "-A $CHAIN -d $CONTROL_NET -p tcp -j MARK --set-xmark $TUN_FWMARK/0xffffffff"
        # (no RETURN: the policy chains leave a marked packet alone or mark it the same way)
        [ -n "$c" ] && echo "-A $CHAIN ! -d $CONTROL_NET -j $c"
        # remember the connection, see tail_rule
        echo "-A $CHAIN -p tcp -m mark --mark $TUN_FWMARK -j CONNMARK --set-xmark $TUN_FWMARK/0xffffffff"
        echo "COMMIT"
        echo "*nat"; echo ":$CHAIN - [0:0]"
        # Names asked by exit-node devices fill the lists, like those of the home devices
        if [ "$w_exit" = true ] && [ "$w_policy" != direct ]; then
            echo "-A $CHAIN -p udp -m udp --dport 53 -j REDIRECT --to-ports $dns"
            echo "-A $CHAIN -p tcp -m tcp --dport 53 -j REDIRECT --to-ports $dns"
        fi
        echo "COMMIT"
        echo "*filter"; echo ":$CHAIN - [0:0]"
        for p in 53 $dns; do
            echo "-A $CHAIN -o lo -p udp -m udp --dport $p -j RETURN"
            echo "-A $CHAIN -o lo -p tcp -m tcp --dport $p -j RETURN"
        done
        [ $w_pw = yes ] && echo "-A $CHAIN -o lo -p tcp -m tcp --dport $web -j RETURN"
        for p in $w_ssh; do echo "-A $CHAIN -o lo -p tcp -m tcp --dport $p -j RETURN"; done
        echo "-A $CHAIN -p udp -m udp --sport $TS_PORT -j RETURN"
        echo "-A $CHAIN -o lo -p tcp -j REJECT --reject-with tcp-reset"
        echo "-A $CHAIN -o lo -j REJECT"
        for p in 10.0.0.0/8 172.16.0.0/12 192.168.0.0/16 169.254.0.0/16; do
            echo "-A $CHAIN -d $p -j REJECT"
        done
        echo "COMMIT"
    } > "$f"
    # 1.4.21 restore does not wait for the lock: retry for a moment
    for i in 1 2 3 4 5; do
        iptables-restore --noflush < "$f" 2>/dev/null && { ok=1; break; }
        usleep 300000 2>/dev/null || sleep 1
    done
    rm -f "$f"
    if have6; then
        ip6t -N $CHAIN 2>/dev/null
        # The sing-box rules and lists are kept for IPv4 here: IPv6 is refused at once
        # and every device falls back to IPv4
        if ! ip6t -C $CHAIN -j REJECT 2>/dev/null && ! ip6t -C $CHAIN -j DROP 2>/dev/null; then
            ip6t -A $CHAIN -j REJECT 2>/dev/null || ip6t -A $CHAIN -j DROP 2>/dev/null || ok=0
        fi
        jump_ok ip6t filter || ip6t -I OUTPUT 1 -m owner --gid-owner $GID -j $CHAIN 2>/dev/null || ok=0
    fi
    [ $ok = 1 ] || { rm -f "$SIG"; return 1; }
    tail_rule -C || tail_rule -A || ok=0
    jump_ok ipt mangle || ipt -t mangle -A OUTPUT -m owner --gid-owner $GID -j $CHAIN 2>/dev/null || ok=0
    jump_ok ipt nat || ipt -t nat -I OUTPUT 1 -m owner --gid-owner $GID -j $CHAIN 2>/dev/null || ok=0
    jump_ok ipt filter || ipt -I OUTPUT 1 -m owner --gid-owner $GID -j $CHAIN 2>/dev/null || ok=0
    [ $ok = 1 ] || { rm -f "$SIG"; return 1; }
    { echo "$WANTED"; rules_dump; } > "$SIG"
    return 0
}

rules_drop() {
    local t
    rm -f "$SIG"
    while tail_rule -D; do :; done
    for t in mangle nat filter; do
        while ipt -t $t -D OUTPUT -m owner --gid-owner $GID -j $CHAIN 2>/dev/null; do :; done
        ipt -t $t -F $CHAIN 2>/dev/null; ipt -t $t -X $CHAIN 2>/dev/null
    done
    if have6; then
        while ip6t -D OUTPUT -m owner --gid-owner $GID -j $CHAIN 2>/dev/null; do :; done
        ip6t -F $CHAIN 2>/dev/null; ip6t -X $CHAIN 2>/dev/null
    fi
    return 0
}

# --- Service ------------------------------------------------------------------

write_init() {
    if [ -f "$INIT" ] && ! init_ours && [ ! -f "$INIT_ORIG" ]; then cp -p "$INIT" "$INIT_ORIG"; fi
    cat > "$INIT" <<'EOI'
#!/bin/sh
# Tailscale, managed by Split-KVN (panel: VPN server -> Tailscale).
# The package's own script starts it in TUN mode with its own firewall rules.
S=/opt/etc/vpn-manager/scripts/tailscale.sh
[ -x "$S" ] || exit 0
case "$1" in
    start|stop|restart) exec "$S" "$1" ;;
    check|status) pidof tailscaled >/dev/null && echo "tailscaled: alive" || echo "tailscaled: dead" ;;
    *) echo "Usage: $0 {start|stop|restart|check}" ;;
esac
EOI
    chmod 755 "$INIT"
}

svc_stop() {
    local i
    killall tailscaled 2>/dev/null
    for i in 1 2 3 4 5 6 7 8 9 10; do [ -z "$(pid_of)" ] && return 0; sleep 1; done
    killall -9 tailscaled 2>/dev/null; sleep 1
    [ -z "$(pid_of)" ]
}

svc_start() {
    local i
    managed || return 1
    installed || return 1
    # Without the rules the daemon would reach the firmware's passwordless local ports
    if ! rules_apply; then log "rules could not be set, Tailscale not started"; return 1; fi
    if [ -n "$(pid_of)" ]; then
        [ "$(running_gid)" = "$GID" ] && return 0
        svc_stop
    fi
    # The group comes from the file (setgid), so every start has to make sure of it:
    # a package update writes the file anew
    chown 0:$GID "$BIN" && chmod 2755 "$BIN"
    mkdir -p "$STATE_DIR" /opt/var/run/tailscale
    # No UPnP/NAT-PMP: Tailscale must not open ports on the provider's side by itself
    TS_DISABLE_PORTMAPPER=1 TS_NO_LOGS_NO_SUPPORT=true nohup "$BIN" --tun=userspace-networking \
        --no-logs-no-support --port=$TS_PORT --state="$STATE_FILE" --statedir="$STATE_DIR" >/dev/null 2>&1 </dev/null &
    for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
        sleep 1
        case "$(backend)" in ''|NoState) ;; *) break ;; esac
    done
    if [ "$(running_gid)" != "$GID" ]; then
        log "tailscaled runs without its group (gid $(running_gid)), stopped"
        svc_stop; return 1
    fi
    return 0
}

# State of the daemon as JSON; nothing when it does not answer. --peers=false: the panel
# needs this router only
api_status() { run_t 5 "$CLI" status --json --peers=false 2>/dev/null; }

backend() { api_status | jq -r '.BackendState // empty' 2>/dev/null; }

cron_line() {
    [ -f "$CRONTAB" ] || return 0
    local tmp="$CRONTAB.ts.$$"
    grep -v "scripts/tailscale.sh" "$CRONTAB" > "$tmp"
    managed && echo "* * * * * $VPN_MANAGER_HOME/scripts/tailscale.sh check >/dev/null 2>&1" >> "$tmp"
    if cmp -s "$tmp" "$CRONTAB"; then rm -f "$tmp"; return 0; fi
    cat "$tmp" > "$CRONTAB"; rm -f "$tmp"; chmod 600 "$CRONTAB"
    [ "$1" = quiet ] || /opt/etc/init.d/S10cron restart >/dev/null 2>&1
    return 0
}

job() { echo "$1 $2 $3" > "$JOB"; }
job_done() { rm -f "$JOB"; }
fail() { job "$OP" error "$1"; log "$OP failed: $1"; exit 1; }

# One operation at a time. The lock names its owner: one that was killed, or cut off by
# a reboot, holds nobody up
OPLOCK="$RUN/tailscale.lock.d"
op_busy() {
    [ -d "$OPLOCK" ] || return 1
    local p; p=$(cat "$OPLOCK/pid" 2>/dev/null)
    if [ -n "$p" ]; then
        grep -q tailscale.sh "/proc/$p/cmdline" 2>/dev/null && return 0
    else
        [ -z "$(find "$OPLOCK" -prune -mmin +1 2>/dev/null)" ] && return 0
    fi
    rm -rf "$OPLOCK"
    return 1
}
op_lock() {
    op_busy && return 1
    mkdir "$OPLOCK" 2>/dev/null || return 1
    echo "$OP" > "$OPLOCK/op"; echo $$ > "$OPLOCK/pid"
    trap 'rm -rf "$OPLOCK"' EXIT
    trap 'exit 1' INT TERM
}
# For short operations: wait out another short one, but not a login or an install
op_lock_wait() {
    local i
    for i in 1 2 3 4 5 6 7 8; do op_lock && return 0; sleep 1; done
    return 1
}

set_prefs() {
    run_t 20 "$CLI" set --accept-dns=false --accept-routes=false --advertise-routes= --auto-update=false \
        --advertise-exit-node="$(conf exit false)" >/dev/null 2>&1
}
# Does the daemon offer exactly what the panel shows: the exit when it is on, else nothing
prefs_ok() {
    local want=0; [ "$(conf exit false)" = true ] && want=2
    run_t 5 "$CLI" debug prefs 2>/dev/null | jq -e --argjson n $want \
        '((.AdvertiseRoutes // []) as $r | ($r | length) == $n and ($r | all(. == "0.0.0.0/0" or . == "::/0"))) and .CorpDNS == false and .RouteAll == false' >/dev/null 2>&1
}

default_hostname() {
    local n; n=$(hostname 2>/dev/null | tr 'A-Z_ ' 'a-z--' | tr -cd 'a-z0-9-' | sed 's/^-*//; s/-*$//' | cut -c1-40)
    echo "${n:-split-kvn-router}"
}

# An install or a take-over that did not work out leaves things as they were: the owner's
# own Tailscale runs again the old way (it may be the only way in to a remote router)
install_failed() {
    svc_stop
    conf_set '.managed = false'
    cron_line
    rules_drop
    if [ "$(jq -r 'if .had_package == false then "no" else "yes" end' "$CONF" 2>/dev/null)" = yes ]; then
        chown 0:0 "$BIN"; chmod 755 "$BIN"
        [ -f "$INIT_ORIG" ] && mv "$INIT_ORIG" "$INIT"
        init_ours || "$INIT" start >/dev/null 2>&1 </dev/null
        rm -f "$CONF"
    else
        # ours, and not startable without the panel behind it
        rm -f "$INIT" "$INIT_ORIG"
        installed || rm -f "$CONF"
    fi
    fail "$1"
}

do_install() {
    local free ram
    job install running
    owner_supported || fail errors.tsNoOwner
    ipv6_unguarded && fail errors.tsNoOwner
    ram=$(awk '/^MemAvailable/ {print $2}' /proc/meminfo)
    [ -n "$ram" ] && [ "$ram" -lt $MIN_RAM_KB ] && fail errors.tsNoRam
    # Whose package it is gets written down before anything is installed, and only once: an
    # install cut off halfway must not be taken for the owner's own Tailscale later
    conf_set 'if has("had_package") then . else .had_package = $h end' --argjson h "$(installed && echo true || echo false)" || fail errors.tsInstall
    if ! installed; then
        free=$(df -k /opt | awk 'END {print $(NF-2)}')
        case "$free" in ''|*[!0-9]*) ;; *) [ "$free" -lt $MIN_DISK_KB ] && install_failed errors.tsNoSpace ;; esac
        opkg update >/dev/null 2>&1
        [ -n "$(opkg list tailscale 2>/dev/null)" ] || install_failed errors.tsNoPackage
        if ! opkg install tailscale > "$RUN/tailscale-opkg.log" 2>&1 || ! installed; then
            log "opkg: $(tail -2 "$RUN/tailscale-opkg.log" | tr '\n' ' ')"
            install_failed errors.tsInstall
        fi
    fi
    svc_stop || install_failed errors.tsStart
    conf_set '.managed = true | .exit = false | .policy = (.policy // "split") | del(.exit_off_reason)' || install_failed errors.tsInstall
    write_init
    svc_start || install_failed errors.tsStart
    cron_line
    [ "$(backend)" = NeedsLogin ] || set_prefs || log "settings not applied yet, the minute check repeats it"
    log "Tailscale is now run by Split-KVN (was here before: $(jq -r .had_package "$CONF"))"
    job_done
}

do_remove() {
    job remove running
    local had i
    had=$(jq -r 'if .had_package == false then "false" else "true" end' "$CONF" 2>/dev/null)
    [ -n "$(pid_of)" ] && run_t 20 "$CLI" logout >/dev/null 2>&1
    # off the list first, or cron would start it again
    conf_set '.managed = false | .exit = false'
    cron_line
    svc_stop || fail errors.tsRemove      # the rules stay while the daemon lives
    rules_drop
    if [ "$had" = false ]; then
        rm -f "$INIT" "$INIT_ORIG" "$STATE_FILE"; rm -rf "$STATE_DIR"
        for i in 1 2 3; do
            opkg remove tailscale >/dev/null 2>&1
            installed || break
            sleep 5      # opkg is busy with something else
        done
        installed && fail errors.tsRemove
    else
        # It was here before the panel took it over: leave the package, as it was
        chown 0:0 "$BIN"; chmod 755 "$BIN"
        if [ -f "$INIT_ORIG" ]; then mv "$INIT_ORIG" "$INIT"; else rm -f "$INIT"; fi
    fi
    rm -f "$CONF" "$FAILS"
    log "Tailscale removed (package kept: $had)"
    job_done
}

login_stop() {
    local p; p=$(cat "$LOGIN_PID" 2>/dev/null)
    rm -f "$LOGIN_PID"
    case "$p" in ''|*[!0-9]*) return 0 ;; esac
    grep -q tailscale "/proc/$p/cmdline" 2>/dev/null && kill "$p" 2>/dev/null
    return 0
}

# Runs until the owner opens the link, 15 minutes at most; the link itself is read from
# the daemon's status
do_login() {
    job login running
    svc_start || fail errors.tsStart
    login_stop
    conf_set '.hostname = (.hostname // $h)' --arg h "$(default_hostname)"
    "$CLI" up --reset --accept-dns=false --accept-routes=false --netfilter-mode=off \
        --advertise-exit-node="$(conf exit false)" --hostname="$(conf hostname split-kvn-router)" --timeout=900s >/dev/null 2>&1 </dev/null &
    echo $! > "$LOGIN_PID"
    wait $!
    local rc=$?
    # cancelled: the file is gone, and that is not an error
    [ -f "$LOGIN_PID" ] || { job_done; return 0; }
    rm -f "$LOGIN_PID"
    [ $rc = 0 ] || fail errors.tsLogin
    "$CLI" set --auto-update=false >/dev/null 2>&1
    log "logged in to Tailscale"
    job_done
}

# exit on: rules first, offered to the tailnet only when they are in place
do_exit() {
    if [ "$1" = on ]; then
        conf_set '.exit = true | del(.exit_off_reason)' || return 1
        if rules_apply && [ "$(running_gid)" = "$GID" ] && run_t 20 "$CLI" set --advertise-exit-node=true >/dev/null 2>&1; then
            log "exit node on"; return 0
        fi
        conf_set '.exit = false'; rules_apply
        return 1
    fi
    # off: first stop offering it, the rules follow. If the daemon does not answer, the
    # setting is kept off and the minute check repeats it
    conf_set '.exit = false'
    run_t 20 "$CLI" set --advertise-exit-node=false >/dev/null 2>&1; local rc=$?
    rules_apply
    log "exit node off"
    return $rc
}

# Every minute: the group, the rules and the init script are what they should be. If the
# rules do not hold twice in a row, the exit is switched off and the panel says so —
# otherwise the devices' traffic would silently bypass the VPN lists
do_check() {
    managed || return 0
    # A login may wait for its owner for 15 minutes: the checks go on meanwhile
    op_busy && [ "$(cat "$OPLOCK/op" 2>/dev/null)" != login ] && return 0
    init_ours || { write_init; log "init script was replaced (package update?), put back"; }
    if [ -z "$(pid_of)" ] || [ "$(running_gid)" != "$GID" ]; then
        log "tailscaled is down or lost its group (pid $(pid_of), gid $(running_gid)), restarting"
        svc_start
    fi
    if rules_apply && [ "$(running_gid)" = "$GID" ]; then
        rm -f "$FAILS"
        # What is offered to the tailnet follows the panel, whatever went wrong earlier
        if [ "$(backend)" = Running ] && ! prefs_ok; then
            log "the daemon's settings differ from the panel's, applied again"
            set_prefs
        fi
        return 0
    fi
    local n; n=$(cat "$FAILS" 2>/dev/null); case "$n" in ''|*[!0-9]*) n=0 ;; esac
    n=$((n + 1)); echo $n > "$FAILS"
    log "check failed ($n)"
    [ $n -ge 2 ] || return 0
    if [ "$(conf exit false)" = true ]; then
        do_exit off
        conf_set '.exit_off_reason = "rules"'
    fi
    # No protection of the local ports: better no Tailscale than an open one
    rules_ok || { svc_stop; log "rules cannot be restored, Tailscale stopped"; }
}

do_status() {
    local st job_op="" job_state="" job_err="" run=false pw=false
    installed && [ -n "$(pid_of)" ] && run=true
    panel_password_set && pw=true
    [ -f "$JOB" ] && read -r job_op job_state job_err < "$JOB"
    # a job left "running" by a reboot or a kill is not running
    if [ "$job_state" = running ] && ! op_busy; then job_op=""; job_state=""; rm -f "$JOB"; fi
    st=$(api_status); [ -n "$st" ] || st='{}'
    [ -s "$CONF" ] || echo '{}' > "$RUN/tailscale-noconf"
    local cfile="$CONF"; [ -s "$CONF" ] || cfile="$RUN/tailscale-noconf"
    printf '%s' "$st" | jq -c --slurpfile c "$cfile" --argjson inst "$(installed && echo true || echo false)" \
        --argjson run $run --argjson pw $pw --argjson web "$(web_port)" --arg ssh "$(ssh_ports)" \
        --arg op "$job_op" --arg js "$job_state" --arg je "$job_err" '
        ($c[0] // {}) as $c | (.Self // {}) as $s |
        # a package of ours from an install that was cut off counts as not installed yet
        { installed: ($inst and (($c.managed // false) or $c.had_package != false)), managed: ($c.managed // false), own: ($c.had_package != false), running: $run,
          state: (.BackendState // ""), auth_url: (.AuthURL // ""),
          name: (($s.DNSName // "") | split(".")[0] // ""), dns_name: (($s.DNSName // "") | rtrimstr(".")),
          ip: ([($s.TailscaleIPs // [])[] | select(contains(":") | not)][0] // ""),
          key_expiry: ($s.KeyExpiry // ""), online: ($s.Online // false),
          exit: ($c.exit // false), policy: ($c.policy // "split"), exit_off_reason: ($c.exit_off_reason // ""),
          exit_approved: ((($s.AllowedIPs // []) | index("0.0.0.0/0")) != null),
          password: $pw, web_port: $web, ssh_ports: ($ssh | rtrimstr(" ")),
          job: $op, job_state: $js, job_error: $je }'
}

OP="$1"
case "$1" in
    install|adopt) op_lock || exit 2; do_install ;;
    remove)  login_stop; op_lock_wait || { job remove error errors.tsBusy; exit 2; }; do_remove ;;
    login)   op_lock || exit 2; do_login ;;
    busy)    op_busy && [ "$(cat "$OPLOCK/op" 2>/dev/null)" != "${2:-}" ] ;;
    cancel)  login_stop ;;
    logout)  login_stop; op_lock_wait || exit 2; do_exit off; run_t 20 "$CLI" logout >/dev/null 2>&1 ;;
    exit)    managed || exit 1; op_lock_wait || exit 2; do_exit "$2" ;;
    policy)
        case "$2" in direct|split|vpnprimary|fullvpn) ;; *) exit 1 ;; esac
        managed || exit 1; op_lock_wait || exit 2
        conf_set '.policy = $p' --arg p "$2" && rules_apply ;;
    start)   svc_start ;;
    stop)    svc_stop ;;
    restart) svc_stop; svc_start ;;
    rules)   managed || exit 0; rules_apply ;;
    rules-ok) managed || exit 0; rules_ok ;;
    rules-drop) rules_drop ;;
    cron-line) cron_line quiet ;;
    check)   do_check ;;
    status)  do_status ;;
    *) echo "Usage: $0 {install|adopt|remove|login|cancel|logout|exit on|off|policy <p>|start|stop|restart|rules|rules-ok|rules-drop|check|status}"; exit 1 ;;
esac
