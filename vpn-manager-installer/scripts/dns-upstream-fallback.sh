#!/bin/sh
# =============================================================================
# DNS upstream fallback: plain UDP/TCP :53 → DoT via stubby (127.0.0.1:5453)
#
# dnsmasq listens on :5354 by default, settings "dnsmasq_port" (client DNS + ipset; 5353 is mDNS). Upstream is either:
#   plain  — 8.8.8.8 / 1.1.1.1 / 8.8.4.4 (port 53), and the gateway when it serves DNS
#   dot    — stubby DoT stub on 127.0.0.1:5453 (when outbound :53 is blocked)
#
# Does NOT use ndnproxy :53 — keeps system DNS independent (see auto-install-guide).
# =============================================================================

export PATH="/opt/bin:/opt/sbin:/opt/usr/bin:/bin:/sbin:/usr/bin:/usr/sbin:$PATH"

VPN_MANAGER_HOME="${VPN_MANAGER_HOME:-/opt/etc/vpn-manager}"
DNS_UPSTREAM_CONF="/opt/etc/dnsmasq.d/00-upstream-dns.conf"
MODE_FILE="$VPN_MANAGER_HOME/dns-upstream-mode"
STUBBY_CONF="$VPN_MANAGER_HOME/stubby.yml"
STUBBY_PORT=5453
STUBBY_INIT="/opt/etc/init.d/S55dns-dot-stub"
DNSMASQ_INIT="/opt/etc/init.d/S56dnsmasq"

log_info() { printf '[dns-upstream] %s\n' "$1"; }
log_ok()   { printf '[dns-upstream] OK: %s\n' "$1"; }
log_warn() { printf '[dns-upstream] WARN: %s\n' "$1"; }

# The port from settings wins; the one in our own config only when settings say nothing
# (it used to be the other way round, so moving the port in settings changed nothing).
get_dnsmasq_port() {
    local port=""
    if command -v jq >/dev/null 2>&1 && [ -f "$VPN_MANAGER_HOME/settings.json" ]; then
        port=$(jq -r '.dnsmasq_port // empty' "$VPN_MANAGER_HOME/settings.json" 2>/dev/null)
    fi
    if [ -z "$port" ] && [ -f "$DNS_UPSTREAM_CONF" ]; then
        port=$(grep '^port=' "$DNS_UPSTREAM_CONF" 2>/dev/null | head -1 | cut -d= -f2)
    fi
    case "$port" in ''|*[!0-9]*) port=5354 ;; esac
    echo "$port"
}

get_default_gateway() {
    local gateway
    gateway=$(ip route 2>/dev/null | grep 'default via' | awk '{print $3}' | head -1)
    if [ -n "$gateway" ] && echo "$gateway" | grep -qE '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$'; then
        echo "$gateway"
    fi
}

ensure_dig() {
    command -v dig >/dev/null 2>&1 && return 0
    opkg update >/dev/null 2>&1 || true
    opkg install bind-dig >/dev/null 2>&1 || true
    command -v dig >/dev/null 2>&1
}

# dig exits with 0 for NXDOMAIN and SERVFAIL too, so its exit code says nothing about the
# answer (B62). Working DNS = NOERROR with an A record for a name that surely has one.
# Prints OK or the reason: SERVFAIL, NXDOMAIN, REFUSED, NO_A, TIMEOUT
# Usage: dns_answer <name> <seconds> <dig arguments: server, port, +tls>
dns_answer() {
    local name=$1 t=$2 out st
    shift 2
    out=$(dig -4 "$@" "$name" A +tries=1 +time="$t" +noall +comments +answer 2>/dev/null)
    st=$(printf '%s\n' "$out" | sed -n 's/.*status: \([A-Z]*\).*/\1/p' | head -1)
    if [ -z "$st" ]; then
        echo TIMEOUT
    elif [ "$st" != NOERROR ]; then
        echo "$st"
    elif printf '%s\n' "$out" | awk '$3 == "IN" && $4 == "A" && $5 ~ /^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$/ && $5 !~ /^(0|127)\./ {f=1} END {exit !f}'; then
        echo OK
    else
        echo NO_A
    fi
}

# One server, two names: a single lost packet or a single bad name is not a dead server
# Usage: server_state <seconds> <dig arguments>; prints OK or the reason of the first name
server_state() {
    local t=$1 first; shift
    first=$(dns_answer google.com "$t" "$@")
    if [ "$first" = OK ] || [ "$(dns_answer ya.ru "$t" "$@")" = OK ]; then echo OK; else echo "$first"; fi
}

PUBLIC_DNS="8.8.8.8 1.1.1.1 8.8.4.4"

# Every public upstream of the config counts: one server failing at the provider is not
# "port 53 closed". Checking 8.8.8.8 alone flipped the mode (and restarted DNS) every 15
# minutes while 8.8.8.8 alone was flaky, and sites stalled.
test_plain_dns() {
    ensure_dig || return 1
    local s
    for s in $PUBLIC_DNS; do
        [ "$(server_state 2 "@$s")" = OK ] && return 0
    done
    return 1
}

test_dot_dns() {
    ensure_dig || return 1
    [ "$(server_state 5 @8.8.8.8 +tls)" = OK ] || [ "$(server_state 5 @1.1.1.1 +tls)" = OK ]
}

test_dnsmasq_local() {
    ensure_dig || return 1
    [ "$(server_state 4 @127.0.0.1 -p "$1")" = OK ]
}

test_stubby_local() {
    ensure_dig || return 1
    [ "$(server_state 4 @127.0.0.1 -p "$STUBBY_PORT")" = OK ]
}

# The gateway to put into the config, or nothing. Many providers' gateways do not serve DNS.
# One already in the config goes after two bad checks in a row, a new one comes in after
# four good ones (an hour): a gateway that answers every other time must not restart
# dnsmasq every 15 minutes. With no plain config yet the answer of this moment decides.
# Usage: usable_gateway <gateway>
GATEWAY_STATE=/tmp/vpn-manager/dns-gateway     # "<address> <good|bad> <times in a row>"
usable_gateway() {
    local gw=$1 now=bad a="" v="" n=0 listed=no
    [ -n "$gw" ] || return 0
    [ "$(server_state 2 "@$gw")" = OK ] && now=good
    [ -f "$GATEWAY_STATE" ] && read -r a v n < "$GATEWAY_STATE"
    case "$n" in ''|*[!0-9]*) n=0 ;; esac
    if [ "$a" = "$gw" ] && [ "$v" = "$now" ]; then
        # no writing once the answer is settled
        [ $n -lt 4 ] && { n=$((n + 1)); echo "$gw $now $n" > "$GATEWAY_STATE"; }
    else
        n=1; mkdir -p "${GATEWAY_STATE%/*}"; echo "$gw $now 1" > "$GATEWAY_STATE"
    fi
    if ! grep -q '^# upstream-mode: plain' "$DNS_UPSTREAM_CONF" 2>/dev/null; then
        [ $now = good ] && echo "$gw"
        return 0
    fi
    grep -qx "server=$gw" "$DNS_UPSTREAM_CONF" && listed=yes
    if [ $listed = yes ]; then
        { [ $now = good ] || [ $n -lt 2 ]; } && echo "$gw"
    else
        [ $now = good ] && [ $n -ge 4 ] && echo "$gw"
    fi
    return 0
}

write_plain_upstream() {
    local port="$1"
    local gateway="$2"
    local out="$3"

    cat > "$out" << EOF
# dnsmasq configuration for VPN Manager
# Generated by dns-upstream-fallback.sh
# upstream-mode: plain

# Listen on port $port (clients redirected from :53 via iptables)
port=$port

no-resolv

# Upstream DNS — UDP/TCP port 53
EOF

    if [ -n "$gateway" ]; then
        cat >> "$out" << EOF
# Primary — default gateway
server=$gateway

EOF
    fi

    cat >> "$out" << 'EOF'
server=8.8.8.8
server=1.1.1.1
server=8.8.4.4
EOF
}

write_dot_upstream() {
    local port="$1"

    cat > "$2" << EOF
# dnsmasq configuration for VPN Manager
# Generated by dns-upstream-fallback.sh
# upstream-mode: dot

# Listen on port $port (clients redirected from :53 via iptables)
port=$port

no-resolv

# DoT stub (stubby) — used when outbound port 53 is blocked on WAN
server=127.0.0.1#$STUBBY_PORT
EOF
}

write_stubby_config() {
    mkdir -p "$VPN_MANAGER_HOME" /opt/var/lib/stubby
    cat > "$STUBBY_CONF" << 'EOF'
# DoT stub for dnsmasq upstream (VPN Manager)
resolution_type: GETDNS_RESOLUTION_STUB
# Round-robin makes stubby renegotiate TLS with a different upstream on nearly
# every query; on this hardware the handshake regularly outran the client
# timeout and roughly a third of answers came back empty. Sticking to one
# upstream keeps the connection alive and still fails over when it breaks.
round_robin_upstreams: 0
idle_timeout: 60000
appdata_dir: "/opt/var/lib/stubby"
tls_authentication: GETDNS_AUTHENTICATION_REQUIRED
# Without an explicit bundle every upstream fails verification with
# "self-signed certificate in certificate chain": the firmware ships individual
# certs in /etc/ssl/certs but no concatenated bundle, so getdns finds no trust
# anchors. The bundle comes from the ca-bundle package, which we already install.
tls_ca_file: "/opt/etc/ssl/certs/ca-certificates.crt"
listen_addresses:
  - 127.0.0.1@5453
dns_transport_list:
  - GETDNS_TRANSPORT_TLS
upstream_recursive_servers:
  - address_data: 8.8.8.8
    tls_auth_name: "dns.google"
  - address_data: 8.8.4.4
    tls_auth_name: "dns.google"
  - address_data: 1.1.1.1
    tls_auth_name: "cloudflare-dns.com"
  - address_data: 1.0.0.1
    tls_auth_name: "cloudflare-dns.com"
EOF
}

install_stubby() {
    # Require the Entware build, not the firmware one: Keenetic ships stubby 0.4.0
    # in /usr/sbin, which rejects tls_ca_file and so cannot do strict TLS auth at
    # all (every upstream fails with "self-signed certificate in certificate chain").
    # ca-certificates supplies the hashed trust store the verification needs.
    [ -x /opt/sbin/stubby ] && return 0
    log_info "Installing stubby (DoT stub) from Entware..."
    opkg update >/dev/null 2>&1 || true
    opkg install stubby ca-certificates >/dev/null 2>&1 || return 1
    [ -x /opt/sbin/stubby ]
}

start_stubby() {
    stop_stubby
    if [ -x "$STUBBY_INIT" ]; then
        "$STUBBY_INIT" start 2>&1
    else
        stubby -C "$STUBBY_CONF" -g >/dev/null 2>&1 &
    fi
    sleep 2
    test_stubby_local
}

stop_stubby() {
    # dns-dot-domains.sh points individual VPN-list domains at the stub even while
    # the general upstream stays plain, so the stub is still in use here. Without
    # this guard the 15-minute plain-mode run would kill it and break every one of
    # those domains until the next 10-minute sync restarted it.
    if [ -f "/opt/etc/dnsmasq.d/vpn-domains-dot.conf" ]; then
        return 0
    fi

    if [ -x "$STUBBY_INIT" ]; then
        "$STUBBY_INIT" stop >/dev/null 2>&1 || true
    else
        killall stubby 2>/dev/null || true
    fi
}

# The stub is needed whatever the general mode: dns-dot-domains.sh sends the
# VPN-list domains to it even while the general upstream stays plain, because
# some providers leave port 53 open and forge the answers for exactly those names
# (seen 02.10.2026: NXDOMAIN for www.youtube.com from every server, a real answer
# only now and then). Before 2.15.78 the stub was installed only when port 53 was
# blocked, so on such a provider the protection never switched on.
ensure_stub() {
    test_stubby_local && return 0
    if [ ! -x /opt/sbin/stubby ]; then
        # one install attempt a day: opkg rewrites its package lists on the drive
        local mark=/tmp/vpn-manager/stubby-install-tried
        if [ -f "$mark" ] && [ $(( $(date +%s) - $(date -r "$mark" +%s 2>/dev/null || echo 0) )) -lt 86400 ]; then
            return 1
        fi
        mkdir -p /tmp/vpn-manager
        touch "$mark"
        install_stubby || { log_warn "stubby could not be installed"; return 1; }
    fi
    [ -f "$STUBBY_CONF" ] || write_stubby_config
    start_stubby || { log_warn "stubby does not answer on 127.0.0.1:$STUBBY_PORT"; return 1; }
    log_ok "DoT stub running for the VPN-list domains"
}

restart_dnsmasq() {
    [ -x "$DNSMASQ_INIT" ] && "$DNSMASQ_INIT" restart >/dev/null 2>&1 || true
}

# Domains that are always asked from chosen DNS servers (panel: Domains → "DNS via
# Google"). Some providers' resolvers answer NXDOMAIN for live domains (lknpd.nalog.ru,
# 21.10.2026) and dnsmasq caches whichever upstream answers first. Empty by default.
# Own file, so the upstream detection above never has to rewrite it.
PINNED_LIST="$VPN_MANAGER_HOME/dns-pinned-domains.txt"
PINNED_CONF="/opt/etc/dnsmasq.d/01-dns-pinned.conf"

pinned_servers() {
    local s
    s=$(jq -r '(.dns_pinned_servers // ["8.8.8.8","4.2.2.2"])[]' "$VPN_MANAGER_HOME/settings.json" 2>/dev/null)
    [ -n "$s" ] || s="8.8.8.8
4.2.2.2"
    printf '%s\n' "$s" | grep -E '^[0-9]{1,3}(\.[0-9]{1,3}){3}$'
}

# Write the pinned-DNS config; restart dnsmasq only when it changed. "--no-restart" skips it.
apply_pinned() {
    local tmp="$PINNED_CONF.tmp.$$" d srv servers
    servers=$(pinned_servers)
    {
        echo "# Generated by dns-upstream-fallback.sh from $PINNED_LIST — do not edit"
        if [ -f "$PINNED_LIST" ]; then
            sed 's/\r$//; s/#.*//; s/[[:space:]]//g' "$PINNED_LIST" | grep -E '^[A-Za-z0-9.-]+\.[A-Za-z0-9-]+$' | sort -u |
            while read -r d; do
                for srv in $servers; do echo "server=/$d/$srv"; done
            done
        fi
    } > "$tmp"
    if [ -f "$PINNED_CONF" ] && cmp -s "$tmp" "$PINNED_CONF"; then
        rm -f "$tmp"
        return 0
    fi
    mv "$tmp" "$PINNED_CONF"
    log_ok "pinned DNS: $(grep -c '^server=' "$PINNED_CONF") rule(s)"
    [ "$1" = "--no-restart" ] || restart_dnsmasq
    return 0
}

# Puts a new config in place whole or not at all: on a full drive a half-written file would
# leave dnsmasq without its port and servers, and the home without DNS.
# Usage: install_upstream <new file>
install_upstream() {
    local next="${DNS_UPSTREAM_CONF%/*}/.upstream.$$"
    if cp "$1" "$next" 2>/dev/null && cmp -s "$1" "$next" && grep -q '^server=' "$next" && mv "$next" "$DNS_UPSTREAM_CONF"; then
        rm -f "$1"
        return 0
    fi
    rm -f "$1" "$next"
    log_warn "cannot write $DNS_UPSTREAM_CONF (is the drive full?), the old one stays"
    return 1
}

# The settings of a config without comments (the panel changes the port line only)
conf_body() { grep -vE '^[[:space:]]*(#|$)' "$1" 2>/dev/null; }

# Writes the plain config and restarts dnsmasq only when the list really changes
apply_plain_mode() {
    local port="$1"
    local gateway="$2"
    local do_restart="$3"
    # compared in RAM: this runs every 15 minutes and must not write to the drive
    local tmp="/tmp/vpn-manager/upstream.$$"

    mkdir -p /tmp/vpn-manager
    write_plain_upstream "$port" "$gateway" "$tmp"
    if [ "$(cat "$MODE_FILE" 2>/dev/null)" = plain ] && grep -q '^server=' "$tmp" && [ "$(conf_body "$tmp")" = "$(conf_body "$DNS_UPSTREAM_CONF")" ]; then
        rm -f "$tmp"
        return 2
    fi
    install_upstream "$tmp" || return 1
    echo "plain" > "$MODE_FILE"
    stop_stubby
    log_ok "upstream: plain (gateway=${gateway:-none}, $PUBLIC_DNS)"

    if [ "$do_restart" = "1" ]; then
        restart_dnsmasq
        sleep 2
    fi
    return 0
}

apply_dot_mode() {
    local port="$1"
    local do_restart="$2"

    install_stubby || {
        log_warn "stubby not available, cannot enable DoT fallback"
        return 1
    }

    write_stubby_config
    start_stubby || {
        log_warn "stubby failed to start or respond on 127.0.0.1:$STUBBY_PORT"
        return 1
    }

    mkdir -p /tmp/vpn-manager
    write_dot_upstream "$port" "/tmp/vpn-manager/upstream.$$"
    install_upstream "/tmp/vpn-manager/upstream.$$" || return 1
    echo "dot" > "$MODE_FILE"
    log_ok "upstream: DoT via stubby (127.0.0.1:$STUBBY_PORT → tls://8.8.8.8 / 1.1.1.1)"

    if [ "$do_restart" = "1" ]; then
        restart_dnsmasq
        sleep 2
    fi

    if test_dnsmasq_local "$port"; then
        log_ok "dnsmasq responds on 127.0.0.1:$port"
        return 0
    fi

    log_warn "dnsmasq still not responding on 127.0.0.1:$port after DoT switch"
    return 1
}

# Detect best upstream and apply. Switches plain↔dot when WAN conditions change.
apply_dns_upstream() {
    local do_restart=1
    local quiet=0

    while [ $# -gt 0 ]; do
        case "$1" in
            --no-restart) do_restart=0 ;;
            --quiet) quiet=1 ;;
        esac
        shift
    done

    local port gateway current_mode
    port=$(get_dnsmasq_port)
    gateway=$(get_default_gateway)
    current_mode=""
    [ -f "$MODE_FILE" ] && current_mode=$(cat "$MODE_FILE" 2>/dev/null)

    # A second look before leaving plain: a moment without internet is not a closed port 53
    if test_plain_dns || { [ "$current_mode" = plain ] && sleep 5 && test_plain_dns; }; then
        apply_plain_mode "$port" "$(usable_gateway "$gateway")" "$do_restart"
        case $? in
            2) [ "$quiet" = "0" ] && log_ok "upstream unchanged: plain"; return 0 ;;
            *) return $? ;;
        esac
    fi

    if test_dot_dns; then
        if [ "$current_mode" = "dot" ] && grep -qx "port=$port" "$DNS_UPSTREAM_CONF" 2>/dev/null && test_dnsmasq_local "$port"; then
            [ "$quiet" = "0" ] && log_ok "upstream unchanged: dot (dnsmasq OK)"
            return 0
        fi
        [ "$quiet" = "0" ] && log_info "outbound DNS port 53 blocked — switching to DoT (stubby)"
        apply_dot_mode "$port" "$do_restart"
        return $?
    fi

    log_warn "no working DNS upstream (plain :53 and DoT both failed)"
    return 1
}

cmd_status() {
    local port mode
    port=$(get_dnsmasq_port)
    mode="unknown"
    [ -f "$MODE_FILE" ] && mode=$(cat "$MODE_FILE" 2>/dev/null)

    echo "mode: $mode"
    echo "dnsmasq_port: $port"
    echo "plain_dns: $(test_plain_dns && echo OK || echo FAIL)"
    local s gw; gw=$(get_default_gateway)
    for s in $PUBLIC_DNS; do echo "  $s: $(server_state 2 "@$s")"; done
    [ -n "$gw" ] && echo "gateway_dns: $(server_state 2 "@$gw") ($gw)"
    echo "dot_dns: $(test_dot_dns && echo OK || echo FAIL)"
    echo "dnsmasq_local: $(test_dnsmasq_local "$port" && echo OK || echo FAIL)"
    echo "stubby_local: $(test_stubby_local && echo OK || echo FAIL)"
    if [ -f "$DNS_UPSTREAM_CONF" ]; then
        echo "upstream_servers:"
        grep '^server=' "$DNS_UPSTREAM_CONF" 2>/dev/null
    fi
}

case "${1:-apply}" in
    apply)
        shift
        apply_dns_upstream "$@"
        ;;
    status)  cmd_status ;;
    stub)    ensure_dig; ensure_stub ;;
    pinned)  shift; apply_pinned "$@" ;;
    test)
        test_plain_dns && echo "plain: OK" || echo "plain: FAIL"
        test_dot_dns && echo "dot: OK" || echo "dot: FAIL"
        ;;
    *)
        echo "Usage: $0 {apply|status|test|stub} [--no-restart] [--quiet]"
        exit 1
        ;;
esac
