#!/bin/sh
# Common functions for VPN Manager CGI scripts
# Integration with sing-box

# PATH for CGI environment (lighttpd doesn't set PATH)
export PATH="/opt/bin:/opt/sbin:/bin:/sbin:/usr/bin:/usr/sbin"

# ============================================
# Directories
# ============================================
VPN_MANAGER_HOME="${VPN_MANAGER_HOME:-/opt/etc/vpn-manager}"
VPN_CONFIGS_DIR="$VPN_MANAGER_HOME/configs"
VPN_LOG_DIR="/opt/var/log/vpn-manager"
SESSION_DIR="/opt/etc/vpn-manager/sessions"  # on the flash: sessions survive a reboot
SESSION_TTL=2592000  # a session lives 30 days from its last use

# ============================================
# sing-box files
# ============================================
SINGBOX_CONFIG="/opt/etc/sing-box/config.json"
SINGBOX_INIT="/opt/etc/init.d/S99sing-box"
SINGBOX_RULES_INIT="/opt/etc/init.d/S98singbox-rules"

# Domain files
VPN_DOMAINS_TCPUDP="$VPN_MANAGER_HOME/vpn-domains.txt"
VPN_DOMAINS_UDPONLY="$VPN_MANAGER_HOME/vpn-domains-udp.txt"
DOMAINS_FILE="$VPN_DOMAINS_TCPUDP"
VPN_SUBNETS_TCPUDP="$VPN_MANAGER_HOME/vpn-subnets.txt"
VPN_SUBNETS_UDPONLY="$VPN_MANAGER_HOME/vpn-subnets-udp.txt"

# Remote lists (FEAT-011: auto-update from cloud)
REMOTE_LISTS_DIR="$VPN_MANAGER_HOME/remote-lists"
REMOTE_DOMAINS_TCPUDP="$REMOTE_LISTS_DIR/tcp_udp_domains.txt"
REMOTE_DOMAINS_UDPONLY="$REMOTE_LISTS_DIR/udp_domains.txt"
REMOTE_SUBNETS_TCPUDP="$REMOTE_LISTS_DIR/tcp_udp_subnets.txt"
REMOTE_SUBNETS_UDPONLY="$REMOTE_LISTS_DIR/udp_subnets.txt"
SETTINGS_FILE="$VPN_MANAGER_HOME/settings.json"

# The engine has the AmneziaWG padding fix (sing-box-extended #158): 2.7.3 or later,
# or our former own build "-skvn".
# sing-box-extended 2.7.3 or later (the author's engine; not our former "-skvn" build,
# which is 2.7.2 inside). Knows AmneziaWG 3.1: random_trailers, disable_cookies.
engine_at_least_273() {
    local v e
    v=$(/opt/bin/sing-box version 2>/dev/null | head -1)
    e=$(echo "$v" | sed -n 's/.*extended-\([0-9][0-9]*\)\.\([0-9][0-9]*\)\.\([0-9][0-9]*\).*/\1 \2 \3/p')
    [ -n "$e" ] || return 1
    case "$v" in *-skvn*) return 1 ;; esac
    set -- $e
    [ "$1" -gt 2 ] && return 0
    [ "$1" -eq 2 ] && [ "$2" -gt 7 ] && return 0
    [ "$1" -eq 2 ] && [ "$2" -eq 7 ] && [ "$3" -ge 3 ] && return 0
    return 1
}

engine_padding_fixed() {
    local v e
    v=$(/opt/bin/sing-box version 2>/dev/null | head -1)
    case "$v" in *-skvn*) return 0 ;; esac
    e=$(echo "$v" | sed -n 's/.*extended-\([0-9][0-9]*\)\.\([0-9][0-9]*\)\.\([0-9][0-9]*\).*/\1 \2 \3/p')
    [ -n "$e" ] || return 1
    set -- $e
    [ "$1" -gt 2 ] && return 0
    [ "$1" -eq 2 ] && [ "$2" -gt 7 ] && return 0
    [ "$1" -eq 2 ] && [ "$2" -eq 7 ] && [ "$3" -ge 3 ] && return 0
    return 1
}

# dnsmasq's port (settings "dnsmasq_port"). 5354 by default: 5353 is the mDNS port the
# firmware's avahi-daemon holds as well (both bound it, DNS of the whole home broke).
dnsmasq_port() {
    local p
    p=$(jq -r '.dnsmasq_port // 5354' "$SETTINGS_FILE" 2>/dev/null)
    case "$p" in ''|*[!0-9]*) p=5354 ;; esac
    echo "$p"
}

# dnsmasq configs
DNSMASQ_VPN_DOMAINS="/opt/etc/dnsmasq.d/vpn-domains.conf"
DNSMASQ_VPN_DOMAINS_UDP="/opt/etc/dnsmasq.d/vpn-domains-udp.conf"

# ============================================
# VPN Manager files
# ============================================
AUTH_DB="$VPN_MANAGER_HOME/auth.db"
ACTIVE_CONFIG="$VPN_MANAGER_HOME/active-config"
DEVICE_ROUTING="$VPN_MANAGER_HOME/device-routing.json"
AUTOSTART_FLAG="$VPN_MANAGER_HOME/autostart-enabled"

# B77: the VPN turned off by the owner stays off until the owner turns it on. One file says so,
# on the drive (it has to outlive a reboot). S99sing-box and S98singbox-rules start nothing
# while it is there, so every background start is stopped in one place. Only the owner's own
# "off" makes it: no stop of ours (restart, update, crash, restore) may, or the VPN would stay
# down for somebody who never turned it off. Written once per press
VPN_OFF_FLAG="$VPN_MANAGER_HOME/vpn-off"
vpn_is_off() { [ -f "$VPN_OFF_FLAG" ]; }
# Every "off" has a mark of its own. Turning on takes seconds (the config is built first), and
# "off" may be pressed meanwhile: the later word wins. So a request remembers the mark it began
# with and removes only that one; 1 — a newer "off" is there, the VPN stays off
vpn_off_mark() {
    local m=""
    [ -f "$VPN_OFF_FLAG" ] || { echo none; return; }
    read -r m < "$VPN_OFF_FLAG" 2>/dev/null
    echo "off $m"
}
VPN_OFF_SEEN=$(vpn_off_mark)
vpn_owner_off() { echo "$(date +%s) $$" > "$VPN_OFF_FLAG"; }
vpn_owner_on() {
    [ -f "$VPN_OFF_FLAG" ] || return 0
    [ "$(vpn_off_mark)" = "$VPN_OFF_SEEN" ] || return 1
    rm -f "$VPN_OFF_FLAG"
}

# ============================================
# Router network auto-detection
# ============================================

# Get router IP address (busybox-compatible)
get_router_ip() {
    local ip=""
    
    # Try br0 (LAN bridge on Keenetic)
    ip=$(ip -4 addr show br0 2>/dev/null | awk '/inet / {print $2}' | cut -d'/' -f1 | head -1)
    
    # Fallback: eth0
    [ -z "$ip" ] && ip=$(ip -4 addr show eth0 2>/dev/null | awk '/inet / {print $2}' | cut -d'/' -f1 | head -1)
    
    # Fallback: from route
    [ -z "$ip" ] && ip=$(ip -4 route get 1 2>/dev/null | awk '/src/ {for(i=1;i<=NF;i++) if($i=="src") print $(i+1)}' | head -1)
    
    # Fallback: first private IP
    if [ -z "$ip" ]; then
        ip=$(ip -4 addr 2>/dev/null | awk '/inet / {print $2}' | cut -d'/' -f1 | grep -E '^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)' | head -1)
    fi
    
    echo "${ip:-192.168.1.1}"
}

# Get local network in CIDR format
get_local_network_cidr() {
    local router_ip=$(get_router_ip)
    # Replace last octet with 0/24
    echo "$router_ip" | sed 's/\.[0-9]*$/.0\/24/'
}

# Get network prefix (first 3 octets)
get_network_prefix() {
    local router_ip=$(get_router_ip)
    echo "$router_ip" | sed 's/\.[0-9]*$//'
}

# ============================================
# Router HWID (persistent device identity for subscription auth)
# ============================================
ROUTER_HWID_FILE="$VPN_MANAGER_HOME/router-hwid"

get_router_hwid() {
    if [ -f "$ROUTER_HWID_FILE" ] && [ -s "$ROUTER_HWID_FILE" ]; then
        cat "$ROUTER_HWID_FILE"
        return 0
    fi
    # Generate a new random 16-char hex HWID and persist it
    local hwid
    hwid=$(cat /dev/urandom 2>/dev/null | tr -dc 'a-f0-9' | head -c 16)
    # Fallback if /dev/urandom unavailable
    if [ -z "$hwid" ]; then
        hwid=$(date +%s%N 2>/dev/null | md5sum 2>/dev/null | head -c 16)
    fi
    [ -z "$hwid" ] && hwid="vpnmanager000001"
    mkdir -p "$(dirname "$ROUTER_HWID_FILE")"
    echo "$hwid" > "$ROUTER_HWID_FILE"
    echo "$hwid"
}

# ============================================
# Auto-update lists support (FEAT-011)
# ============================================

# Check if auto-update lists is enabled
is_auto_update_enabled() {
    if [ -f "$SETTINGS_FILE" ]; then
        local enabled=$(jq 'if .auto_update_lists == null then true else .auto_update_lists end' "$SETTINGS_FILE" 2>/dev/null)
        [ "$enabled" = "true" ]
    else
        return 0  # By default enabled
    fi
}

# Get merged content from local and remote files (used for VPN client rules)
# Parameters: $1 = local_file, $2 = remote_file
get_merged_content() {
    local local_file="$1"
    local remote_file="$2"
    
    {
        [ -f "$local_file" ] && cat "$local_file"
        if is_auto_update_enabled && [ -f "$remote_file" ]; then
            cat "$remote_file"
        fi
    } 2>/dev/null | grep -v '^#' | grep -v '^$' | tr -d ' \t\r' | sort -u
}

# Create required directories
# Only when missing: chmod on every request rewrites the directory's inode (ctime) —
# with the panel polling every 5 s that was ~5 MB/hour of flash writes (27.09)
if [ ! -d "$SESSION_DIR" ]; then
    mkdir -p "$SESSION_DIR" 2>/dev/null
    chmod 700 "$SESSION_DIR" 2>/dev/null
fi

# Sessions used to live in RAM (/tmp/vpn-manager-sessions) and died with every reboot.
# Carry the live ones over once, so the update itself logs nobody out.
if [ -d /tmp/vpn-manager-sessions ]; then
    mv /tmp/vpn-manager-sessions/* "$SESSION_DIR"/ 2>/dev/null
    rmdir /tmp/vpn-manager-sessions 2>/dev/null
fi

# ============================================
# HTTP responses
# ============================================

json_response() {
    echo "Content-Type: application/json"
    echo "Cache-Control: no-cache"
    echo ""
    echo "$1"
}

json_error() {
    local code="${2:-400}"
    echo "Status: $code"
    echo "Content-Type: application/json"
    echo ""
    echo "{\"success\":false,\"error\":\"$1\"}"
}

json_success() {
    echo "Content-Type: application/json"
    echo ""
    if [ -n "$1" ]; then
        echo "{\"success\":true,\"data\":$1}"
    else
        echo "{\"success\":true}"
    fi
}

# ============================================
# JSON handling (without jq - via sed/awk)
# ============================================

# Get value by key from JSON string
json_get_value() {
    local json="$1"
    local key="$2"
    # Use jq for correct parsing (including multiline strings)
    local result=$(echo "$json" | jq -r ".$key // empty" 2>/dev/null)
    if [ -n "$result" ]; then
        echo "$result"
    else
        # Fallback to sed for simple cases
        echo "$json" | sed -n "s/.*\"$key\"[[:space:]]*:[[:space:]]*\"\([^\"]*\)\".*/\1/p" | head -1
    fi
}

# Get boolean value (returns "true" or "false" as string)
json_get_bool() {
    local json="$1"
    local key="$2"
    # jq -r for boolean returns "true" or "false" as string
    local result=$(echo "$json" | jq -r ".$key" 2>/dev/null)
    case "$result" in
        true|false)
            echo "$result"
            ;;
        *)
            # Fallback to sed for boolean without quotes
            echo "$json" | sed -n "s/.*\"$key\"[[:space:]]*:[[:space:]]*\(true\|false\).*/\1/p" | head -1
            ;;
    esac
}

# Get numeric value
json_get_number() {
    local json="$1"
    local key="$2"
    echo "$json" | sed -n "s/.*\"$key\"[[:space:]]*:[[:space:]]*\([0-9]*\).*/\1/p" | head -1
}

# ============================================
# Reading POST/PUT data
# ============================================

read_post_data() {
    # Works for POST, PUT and other methods with request body
    if [ -n "$CONTENT_LENGTH" ] && [ "$CONTENT_LENGTH" -gt 0 ]; then
        # Use dd for reliable byte-count reading (head -c may have issues in some environments)
        dd bs=1 count="$CONTENT_LENGTH" 2>/dev/null
    fi
}

# URL decoding
urldecode() {
    local data="$1"
    printf '%b' "${data//\%/\\x}"
}

# ============================================
# Sessions
# ============================================

generate_session_id() {
    head -c 32 /dev/urandom 2>/dev/null | md5sum | cut -d' ' -f1
}

get_session_id() {
    local cookies="$HTTP_COOKIE"
    local id=$(echo "$cookies" | sed -n 's/.*vpn_session=\([^;]*\).*/\1/p')
    # Only a name generate_session_id could have made (32 hex digits): anything else
    # ("../..", a path) would point outside SESSION_DIR and must not count as a session
    case "$id" in
        *[!0-9a-f]*) return 0 ;;
    esac
    [ ${#id} -eq 32 ] && echo "$id"
}

validate_session() {
    # Router's own scripts call the API scripts directly as a process (see
    # subscription-update.sh), never over HTTP: lighttpd always sets REMOTE_ADDR and
    # cannot pass this variable, so a network client cannot pose as one of them.
    # Not "trust 127.0.0.1": VPN-server users reach the router's loopback through sing-box.
    if [ -n "$VPN_MANAGER_INTERNAL" ] && [ -z "$REMOTE_ADDR" ]; then
        return 0
    fi

    # Cross-site request guard: the panel sends this header with every API call. A page
    # on another site cannot add a custom header without a CORS preflight, which lighttpd
    # never approves — so it can't drive the API through a LAN browser, password or not.
    if [ "$HTTP_X_REQUESTED_WITH" != "vpn-manager" ]; then
        return 1
    fi

    # If authorization is disabled - always allow access
    if [ -f "$AUTH_DB" ]; then
        local auth_mode=$(grep -o '"auth_mode"[[:space:]]*:[[:space:]]*"[^"]*"' "$AUTH_DB" 2>/dev/null | sed 's/.*"\([^"]*\)"$/\1/')
        if [ "$auth_mode" = "disabled" ]; then
            return 0
        fi
    fi
    
    local session_id=$(get_session_id)
    if [ -z "$session_id" ]; then
        return 1
    fi
    
    local session_file="$SESSION_DIR/$session_id"
    if [ ! -f "$session_file" ]; then
        return 1
    fi
    
    # A session lives SESSION_TTL from its last use: the file's modification time,
    # refreshed at most once an hour, so the flash sees one tiny write per hour of use.
    # touch -c never re-creates a file that a logout has just removed.
    local seen=$(date -r "$session_file" +%s 2>/dev/null)
    local now=$(date +%s)
    case "$seen" in
        ''|*[!0-9]*) return 1 ;;
    esac

    if [ $((now - seen)) -gt "$SESSION_TTL" ]; then
        rm -f "$session_file"
        return 1
    fi

    if [ $((now - seen)) -gt 3600 ]; then
        touch -c "$session_file" 2>/dev/null
    fi

    return 0
}

create_session() {
    local username="$1"
    local session_id=$(generate_session_id)
    local session_file="$SESSION_DIR/$session_id"
    local now=$(date +%s)

    # Drop sessions nobody has used for longer than the lifetime (by last use)
    local f seen
    for f in "$SESSION_DIR"/*; do
        [ -f "$f" ] || continue
        seen=$(date -r "$f" +%s 2>/dev/null)
        case "$seen" in
            ''|*[!0-9]*) continue ;;
        esac
        [ $((now - seen)) -gt "$SESSION_TTL" ] && rm -f "$f"
    done

    echo "$now" > "$session_file"
    echo "$username" >> "$session_file"
    chmod 600 "$session_file"

    echo "$session_id"
}

# Session cookie. Max-Age keeps it across browser restarts (a cookie without it is
# dropped when the browser closes); the lifetime matches SESSION_TTL. Lax is enough:
# cross-site requests are already refused by the X-Requested-With check above.
session_cookie_header() {
    echo "Set-Cookie: vpn_session=$1; Path=/; Max-Age=$SESSION_TTL; HttpOnly; SameSite=Lax"
}

destroy_session() {
    local session_id=$(get_session_id)
    if [ -n "$session_id" ]; then
        rm -f "$SESSION_DIR/$session_id"
    fi
}

# ============================================
# Password hashing (using sha256sum)
# ============================================

hash_password() {
    local password="$1"
    local salt=$(head -c 16 /dev/urandom 2>/dev/null | md5sum | cut -c1-16)
    local hash=$(echo -n "${salt}${password}" | sha256sum | cut -d' ' -f1)
    echo "${salt}:${hash}"
}

verify_password() {
    local password="$1"
    local stored_hash="$2"
    
    local salt=$(echo "$stored_hash" | cut -d: -f1)
    local expected=$(echo "$stored_hash" | cut -d: -f2)
    local computed=$(echo -n "${salt}${password}" | sha256sum | cut -d' ' -f1)
    
    [ "$expected" = "$computed" ]
}

# URL decoding
urldecode() {
    local data="$1"
    printf '%b' "${data//+/ }" | sed 's/%\([0-9A-Fa-f][0-9A-Fa-f]\)/\\x\1/g' | xargs -0 printf '%b'
}

# ============================================
# Validation
# ============================================

validate_ip() {
    local ip="$1"
    echo "$ip" | grep -qE '^([0-9]{1,3}\.){3}[0-9]{1,3}$'
}

validate_port() {
    local port="$1"
    [ "$port" -ge 1 ] && [ "$port" -le 65535 ] 2>/dev/null
}

validate_domain() {
    local domain="$1"
    echo "$domain" | grep -qE '^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$'
}

# ============================================
# Logging — всё через syslog-ng
# ============================================

# Универсальная функция логирования
# Использование: vpn_log "INFO" "message" "tag"
vpn_log() {
    local level="${1:-INFO}"
    local message="$2"
    local tag="${3:-vpn-manager}"
    
    # Приоритет для syslog
    local priority="user.info"
    case "$level" in
        ERROR|error) priority="user.err" ;;
        WARN|warn)   priority="user.warning" ;;
        DEBUG|debug) priority="user.debug" ;;
    esac
    
    # Отправляем в syslog (syslog-ng подхватит)
    logger -t "$tag" -p "$priority" "$message"
}

# Алиасы для удобства
log_info()  { vpn_log "INFO"  "$1" "${2:-vpn-manager}"; }
log_warn()  { vpn_log "WARN"  "$1" "${2:-vpn-manager}"; }
log_error() { vpn_log "ERROR" "$1" "${2:-vpn-manager}"; }

# Обратная совместимость: log_action -> vpn_log
log_action() {
    local action="$1"
    local details="$2"
    local ip="${REMOTE_ADDR:-unknown}"
    
    vpn_log "INFO" "[$ip] $action: $details" "vpn-manager"
}

# ============================================
# VPN configuration management
# ============================================

get_active_config() {
    if [ -f "$ACTIVE_CONFIG" ]; then
        cat "$ACTIVE_CONFIG"
    fi
}

set_active_config() {
    local config_id="$1"
    echo "$config_id" > "$ACTIVE_CONFIG"
}

list_configs() {
    local result="["
    local first=1
    
    for f in "$VPN_CONFIGS_DIR"/*.json; do
        [ -f "$f" ] || continue
        if [ $first -eq 0 ]; then
            result="$result,"
        fi
        result="$result$(cat "$f")"
        first=0
    done
    
    result="$result]"
    echo "$result"
}

# ============================================
# Several connections (multi mode)
# ============================================
# One server leads (the user's choice), the others stand by. In sing-box:
#   vpn       fallback: every new connection tries vpn-main, then vpn-auto, then
#             each server in turn; a failure sets a server aside for 1 s only
#             (it was 3 minutes), so the main server keeps carrying the home
#   vpn-main  selector: the main server; switched through the Clash API, no restart
#   vpn-auto  urltest: the fastest of the ticked servers, re-checked every MULTI_INTERVAL
#   m-<id>    one outbound per ticked server
# Strategy "fastest" (B42): no main server — vpn starts with vpn-auto, so traffic always
# goes through the fastest server by the last check; on a failure the next ones in turn.
# Everything else (lists, device policies, DNS, the VPN server) keeps pointing at "vpn".
MULTI_FILE="$VPN_MANAGER_HOME/multi.json"
# How many servers the group runs: 64 (32 until 3.1.11 — the owner: a group of servers per
# service soon needs more), or settings.json "multi_limit" (8–128; set by the hidden menu
# on the counter). Every server costs router memory and a check every minute
MULTI_LIMIT=$(jq -r '(.multi_limit // 64) | if type == "number" then (if . < 8 then 8 elif . > 128 then 128 else floor end) else 64 end' "$SETTINGS_FILE" 2>/dev/null)
case "$MULTI_LIMIT" in ''|*[!0-9]*) MULTI_LIMIT=64 ;; esac
# "fastest" and the domains' "several servers": switch only when another server is faster
# by this many ms (settings.json "multi_tolerance", 50–1000 step 50, set in the panel)
MULTI_TOLERANCE=$(jq -r '(.multi_tolerance // 150) | if type == "number" then (if . < 50 then 50 elif . > 1000 then 1000 else (. / 50 | floor) * 50 end) else 150 end' "$SETTINGS_FILE" 2>/dev/null)
case "$MULTI_TOLERANCE" in ''|*[!0-9]*) MULTI_TOLERANCE=150 ;; esac
# B67: how often sing-box checks the servers of every "fastest" group, minutes
# (settings.json "multi_interval"). One check costs about 16 KB per server, which adds up
# on a mobile connection. Anything but the listed values means the default, 1
MULTI_INTERVAL=$(jq -r '(.multi_interval // 1) as $m | if [1, 2, 5, 10, 15, 30, 60] | index($m) then $m else 1 end' "$SETTINGS_FILE" 2>/dev/null)
case "$MULTI_INTERVAL" in ''|*[!0-9]*) MULTI_INTERVAL=1 ;; esac
# A group nobody used for idle_timeout stops checking. sing-box refuses an interval longer
# than it, and with the two close together a quiet hour would end the checks: 30 minutes as
# before, twice the interval when that is more
multi_idle_timeout() {
    if [ "$MULTI_INTERVAL" -gt 15 ]; then echo "$((MULTI_INTERVAL * 2))m"; else echo 30m; fi
}
CLASH_API="http://127.0.0.1:9090"

multi_state() {
    if [ -s "$MULTI_FILE" ] && jq -e 'type == "object"' "$MULTI_FILE" >/dev/null 2>&1; then
        jq -c '{mode: (.mode // "single"), members: (.members // []), subscriptions: (.subscriptions // []), primary: (.primary // ""),
                 strategy: (if .strategy == "fastest" then "fastest" else "primary" end)}' "$MULTI_FILE"
    else
        echo '{"mode":"single","members":[],"subscriptions":[],"primary":"","strategy":"primary"}'
    fi
}

multi_is_on() {
    [ "$(multi_state | jq -r '.mode')" = "multi" ]
}

# --- B28: servers that vanish from a subscription ------------------------------
# A server the provider stops listing keeps its file with "missing_since" and is
# removed only after MISSING_GRACE seconds (seen missing by two fetches at least).
MISSING_GRACE="${MISSING_GRACE:-86400}"
SERVER_NOTICES="$VPN_MANAGER_HOME/server-notices.json"

# Remember an event for the panel: server_notice_add <kind> <text-json-object>
# kinds: removed (a group/active server left its subscription), primary (main server
# changed), empty (nothing left to run, switched to another server). Last 20 kept.
server_notice_add() {
    local cur='[]' tmp="$SERVER_NOTICES.tmp"
    [ -s "$SERVER_NOTICES" ] && jq -e 'type == "array"' "$SERVER_NOTICES" >/dev/null 2>&1 && cur=$(cat "$SERVER_NOTICES")
    printf '%s' "$cur" | jq -c --arg k "$1" --argjson d "$2" --argjson t "$(date +%s)" \
        '(. + [{kind: $k, time: $t} + $d]) | .[-20:]' > "$tmp" 2>/dev/null && [ -s "$tmp" ] && mv "$tmp" "$SERVER_NOTICES" || rm -f "$tmp"
}

# Before a vanished server's file is deleted: a notice if it mattered (in the group or active)
server_notice_removed() {
    local f="$1" sub="$2" id
    id=$(basename "$f" .json)
    if multi_state | jq -e --arg i "$id" '.members | index($i)' >/dev/null 2>&1 || [ "$(get_active_config)" = "$id" ]; then
        server_notice_add removed "$(jq -c --arg s "$sub" '{id: .id, name: (.name // .id), subscription_id: $s}' "$f" 2>/dev/null || echo '{}')"
    fi
    log_action "SUBSCRIPTION_MISSING" "Server $id ($(jq -r '.name // ""' "$f" 2>/dev/null)) missing for over $MISSING_GRACE s, removed"
}

# Does this server carry traffic? A throwaway sing-box with only this server on a
# spare local port — the running VPN is not touched. Returns 0 when it answers.
probe_server() {
    local f="$VPN_CONFIGS_DIR/$1.json" out cfg="/tmp/probe-$$.json" pid ok=1
    [ -f "$f" ] || return 1
    out=$(generate_outbound_json "$f" probe) || return 1
    jq -n --argjson o "$out" '{log: {level: "error"}, dns: {servers: [{type: "udp", tag: "d", server: "77.88.8.8"}]},
        route: {default_domain_resolver: "d", final: "probe"},
        inbounds: [{type: "socks", tag: "s", listen: "127.0.0.1", listen_port: 2098}]}
        + (if $o.type == "wireguard" then {endpoints: [$o], outbounds: [{type: "direct", tag: "direct"}]}
           else {outbounds: [$o, {type: "direct", tag: "direct"}]} end)' > "$cfg" 2>/dev/null || { rm -f "$cfg"; return 1; }
    sing-box run -c "$cfg" >/dev/null 2>&1 &
    pid=$!
    sleep 2
    # WireGuard/AmneziaWG: the first request waits for the handshake; an AmneziaWG 3.0
    # handshake (junk packets, timing ranges) did not always fit in 10 s
    local wait=10
    [ "$(printf '%s' "$out" | jq -r '.type' 2>/dev/null)" = "wireguard" ] && wait=20
    curl -s -m "$wait" -o /dev/null -w '%{http_code}' --socks5-hostname 127.0.0.1:2098 https://www.gstatic.com/generate_204 2>/dev/null | grep -q '^204$' && ok=0
    kill "$pid" 2>/dev/null; wait "$pid" 2>/dev/null
    rm -f "$cfg"
    return $ok
}

# Nothing left to run: the first server that really answers, from subscription $1
# first, then from the others; servers marked missing last. Prints its id.
find_working_server() {
    local pref="$1" f id tries=0 list
    list=$(for f in "$VPN_CONFIGS_DIR"/*.json; do [ -f "$f" ] && jq -c '{id, s: (.subscription_id // ""), m: has("missing_since"), p: (.protocol // "")}' "$f" 2>/dev/null; done \
        | jq -rs --arg p "$pref" 'sort_by([.m, (if .s == $p then 0 else 1 end)]) | .[].id')
    for id in $list; do
        tries=$((tries + 1))
        [ $tries -le 20 ] || break
        if probe_server "$id"; then
            log_action "FIND_SERVER" "Server $id answers (tried $tries)"
            echo "$id"
            return 0
        fi
    done
    log_action "FIND_SERVER" "No server answered ($tries tried)"
    return 1
}

multi_save() {
    local tmp="$MULTI_FILE.tmp"
    printf '%s' "$1" | jq -c '.' > "$tmp" 2>/dev/null && [ -s "$tmp" ] && mv "$tmp" "$MULTI_FILE" || { rm -f "$tmp"; return 1; }
}

# Drop servers whose config file is gone from multi.json (members, primary). A deleted
# connection used to stay in "members": the panel sent it back on every apply and got
# "one of the servers is gone", with no way to untick it (it is not listed). Works on the
# raw file so every other setting stays; writes only when something was dropped.
# Prints the dropped ids (space-separated), nothing when the file was clean.
# Existence is the config FILE (id = file name), not the parsed catalog: one unreadable
# config would empty the catalog and wipe the whole selection.
multi_existing_ids() {
    local f out=''
    for f in "$VPN_CONFIGS_DIR"/*.json; do
        [ -f "$f" ] || continue
        f=${f##*/}; out="$out${out:+,}\"${f%.json}\""
    done
    echo "[$out]"
}

# A subscription refresh in progress (its server files are being replaced): one marker per
# refresh, named by its pid, in RAM; a dead pid (crash, reboot) does not count.
MULTI_REFRESH_DIR=/tmp/vpn-manager/sub-refresh
multi_refresh_mark() {
    mkdir -p "$MULTI_REFRESH_DIR" && : > "$MULTI_REFRESH_DIR/$$"
    trap 'rm -f "$MULTI_REFRESH_DIR/$$"' EXIT
}
multi_refresh_unmark() { rm -f "$MULTI_REFRESH_DIR/$$"; }
multi_refresh_running() {
    local f
    for f in "$MULTI_REFRESH_DIR"/*; do
        [ -f "$f" ] || continue
        kill -0 "${f##*/}" 2>/dev/null && return 0
        rm -f "$f"
    done
    return 1
}

multi_prune_missing() {
    [ -s "$MULTI_FILE" ] && jq -e 'type == "object"' "$MULTI_FILE" >/dev/null 2>&1 || return 0
    # a server file may be missing only for a moment: the refresh maps the group itself
    multi_refresh_running && return 0
    local ids=$(multi_existing_ids)
    local gone=$(jq -r --argjson ok "${ids:-[]}" '
        [(.members // [])[] | strings | select(. as $m | $ok | index($m) | not)]
        + (if (.primary // "") != "" and ((.primary) as $p | $ok | index($p) | not) then [.primary] else [] end)
        | unique | join(" ")' "$MULTI_FILE" 2>/dev/null)
    [ -n "$gone" ] || return 0
    local new=$(jq -c --argjson ok "${ids:-[]}" '
        .members = [(.members // [])[] | select(type == "string" and (. as $m | $ok | index($m)))]
        | if (.primary // "") != "" and ((.primary) as $p | $ok | index($p) | not)
          then .primary = (.members[0] // "") else . end' "$MULTI_FILE" 2>/dev/null)
    [ -n "$new" ] && multi_save "$new" || return 0
    log_action "MULTI" "Dropped servers that no longer exist: $gone"
    echo "$gone"
}

# Configs that may take part: every config file as {id, name, protocol, subscription_id} plus
# what the panel names its kind by (security, transport); no keys, no addresses
multi_catalog() {
    local files=$(ls "$VPN_CONFIGS_DIR"/*.json 2>/dev/null)
    [ -n "$files" ] || { echo '[]'; return; }
    # shellcheck disable=SC2086
    jq -c -s '[.[] | {id: (.id // ""), name: (.name // .id // ""), protocol: (.protocol // "shadowsocks"),
                      security: (.security // ""), transport_type: (.transport_type // ""),
                      subscription_id: (.subscription_id // ""), missing_since: (.missing_since // null)} | select(.id != "")]' $files 2>/dev/null || echo '[]'
}

# The servers sing-box runs: ticked servers first, then the servers of ticked
# subscriptions; no duplicates, at most MULTI_LIMIT. WireGuard/AmneziaWG take part as
# endpoints (sing-box groups accept endpoint tags like outbound tags).
# Servers of a B44 dedicated group in use are left out (they serve only their entries),
# unless that would leave the group with none.
# Prints {ids: [...], truncated: N, dedicated: [...]}
multi_effective() {
    local state="${1:-$(multi_state)}"
    local ded=$(dedicated_ids)
    multi_catalog | jq -c --argjson st "$state" --argjson limit "$MULTI_LIMIT" --argjson ded "${ded:-[]}" '
        . as $cat
        | $cat as $ok
        | ($ok | map(.id)) as $okids
        | ([$st.members[] | select(. as $m | $okids | index($m))]
           + [$ok[] | select(.subscription_id as $s | $s != "" and ($st.subscriptions | index($s))) | .id])
        | reduce .[] as $i ([]; if index($i) then . else . + [$i] end)
        | (map(select(. as $i | $ded | index($i) | not))) as $shared
        | (if ($shared | length) > 0 then $shared else . end)
        | {ids: .[:$limit], truncated: ((length - $limit) | if . > 0 then . else 0 end), dedicated: $ded}'
}

# One server of a group or a set as sing-box takes it: group_server_json <id> <tag>
# A dead server must fail fast, so the fallback moves on: without connect_timeout a
# dropped connection waits for the system TCP timeout (15 s+) — tested on the router.
# 3 s: a live VPN server answers the TCP handshake well within it
# WireGuard/AmneziaWG: the first connection waits for the handshake (junk
# packets + handshake, ~5 s on a fresh start) — 3 s would fail it and send the
# main server to the fallback blacklist for 3 minutes
# Making one takes the router 0.2–0.3 s, and when sing-box refuses a server the config is
# built twice (B67): the ready ones are kept in RAM until the end of the rebuild
group_server_json() {
    local c="$CFG_DIR/build/$2" out
    [ -n "$CFG_TXN" ] && [ -s "$c" ] && { cat "$c"; return; }
    out=$(generate_outbound_json "$VPN_CONFIGS_DIR/$1.json" "$2")
    [ -n "$out" ] || return 1
    out=$(printf '%s' "$out" | jq -c 'if .type == "wireguard" then . + {connect_timeout: "10s"} else . + {connect_timeout: "3s"} end' 2>/dev/null)
    [ -n "$out" ] || return 1
    [ -n "$CFG_TXN" ] && printf '%s' "$out" > "$c"
    printf '%s' "$out"
}

# Build the multi-mode outbounds and write them into the sing-box config.
# Does not restart sing-box. Keeps multi.json and active-config in step.
apply_multi_config() { singbox_txn _apply_multi_config; }
_apply_multi_config() {
    local state=$(multi_state)
    local ids=$(multi_effective "$state" | jq -r '.ids[]')
    [ -n "$ids" ] || { log_action "MULTI" "No servers to run"; return 1; }

    # Servers sing-box refuses are left out; they stay ticked (B67)
    local skip=$(singbox_skipped_ids)
    local items="[" tags="[" run_ids="" id out first=1
    for id in $ids; do
        [ -n "$skip" ] && printf '%s\n' "$skip" | grep -qxF "$id" && continue
        out=$(group_server_json "$id" "m-$id")
        [ -n "$out" ] || { singbox_skip_add "$id" "incomplete server data"; continue; }
        [ $first -eq 1 ] || { items="$items,"; tags="$tags,"; }
        items="$items$out"
        tags="$tags\"m-$id\""
        run_ids="$run_ids$id
"
        first=0
    done
    items="$items]"; tags="$tags]"
    if [ $first -eq 1 ]; then
        log_action "MULTI" "Could not build any server"
        # all of them were refused before: the panel gets the reason of the first one
        [ -n "$skip" ] && CFG_ERR=$(singbox_skipped_json | jq -r --arg i "$(printf '%s\n' "$ids" | head -1)" '.[$i] // empty')
        return 1
    fi

    local primary=$(printf '%s' "$state" | jq -r '.primary') run_primary px_now
    run_primary="$primary"
    if ! printf '%s' "$run_ids" | grep -qxF "$primary"; then
        # The main server is gone: the fastest live server of the group by sing-box's
        # last check takes over (B28), the first one when none has been measured
        px_now=$(curl -s -m 3 "$CLASH_API/proxies" 2>/dev/null)
        run_primary=$(printf '%s' "$run_ids" | jq -R . | jq -rs --argjson px "$(printf '%s' "$px_now" | jq -c '.proxies // {}' 2>/dev/null || echo '{}')" '
            map({id: ., d: (($px["m-" + .].history // []) | if length > 0 then .[-1].delay else 0 end)})
            | (map(select(.d > 0)) | sort_by(.d) | .[0].id) // .[0].id' 2>/dev/null)
        [ -n "$run_primary" ] && [ "$run_primary" != "null" ] || run_primary=$(printf '%s' "$run_ids" | head -1)
        if printf '%s\n' "$ids" | grep -qxF "$primary"; then
            # Only left out because sing-box refuses it (B67): another one leads for now, the
            # choice of the owner stays and works again once the server is fine
            :
        else
            # "fastest" (B42) has no main server to announce
            if [ -n "$primary" ] && [ "$(printf '%s' "$state" | jq -r '.strategy')" != "fastest" ]; then
                MULTI_AFTER_GONE="$primary"
            fi
            primary="$run_primary"
        fi
    fi

    # Order for the last-resort tail: fastest by the last check first (when sing-box
    # has measured them), unmeasured at the end
    local px=$(curl -s -m 3 "$CLASH_API/proxies" 2>/dev/null)
    printf '%s' "$px" | jq -e '.proxies' >/dev/null 2>&1 || px='{"proxies":{}}'
    local tail_tags=$(jq -c -n --argjson tags "$tags" --argjson px "$px" '
        $tags | map({t: ., d: (($px.proxies[.].history // []) | if length > 0 then .[-1].delay else 0 end)})
        | map(. + {k: (if .d > 0 then .d else 999999 end)}) | sort_by(.k) | map(.t)')

    local strategy=$(printf '%s' "$state" | jq -r '.strategy')
    items=$(jq -c -n --argjson items "$items" --argjson tags "$tags" --argjson tail "$tail_tags" --arg main "m-$run_primary" --argjson tol "$MULTI_TOLERANCE" \
            --arg strategy "$strategy" --arg iv "${MULTI_INTERVAL}m" --arg idle "$(multi_idle_timeout)" '
        $items + [
          {type: "selector", tag: "vpn-main", outbounds: $tags, default: $main},
          {type: "urltest",  tag: "vpn-auto", outbounds: $tags,
           url: "https://www.gstatic.com/generate_204", interval: $iv, tolerance: $tol, idle_timeout: $idle},
          # Every new connection tries the main server first ("fastest": the fastest one);
          # only a connection that fails there goes on to the next — one by one, for that
          # connection alone. A server that failed used to sit out for 3 minutes: with a whole
          # home behind it some connection always failed (a site that does not answer, a
          # server that refuses one site), so the main server was nearly always set aside
          # and traffic jumped between servers (owner, 26.10). 1 s is the shortest sing-box
          # takes (0 means its default, a minute). A dead main server is caught by
          # multi-health.sh (checked every minute), which moves vpn-main on
          {type: "fallback", tag: "vpn", blacklist_timeout: "1s",
           outbounds: ((if $strategy == "fastest" then ["vpn-auto"] else ["vpn-main", "vpn-auto"] end) + $tail)}
        ]') || return 1

    apply_singbox_vpn_items "vpn" "$items" || return 1
    # Written down only when sing-box has accepted the config (multi_after_apply)
    MULTI_AFTER_PRIMARY="$primary"
    MULTI_AFTER_RUN="$run_primary"
    MULTI_AFTER_COUNT=$(printf '%s' "$run_ids" | wc -l | tr -d ' ')
    return 0
}

# The config with this group is in place: multi.json, active-config and the notices follow
multi_after_apply() {
    [ -n "$MULTI_AFTER_RUN" ] || return 0
    if [ -n "$MULTI_AFTER_GONE" ]; then
        server_notice_add primary "$(jq -c -n --arg o "$MULTI_AFTER_GONE" --arg n "$MULTI_AFTER_RUN" \
            --arg nn "$(jq -r '.name // ""' "$VPN_CONFIGS_DIR/$MULTI_AFTER_RUN.json" 2>/dev/null)" '{old: $o, id: $n, name: $nn}')"
        log_action "MULTI" "Main server $MULTI_AFTER_GONE is gone, main is now $MULTI_AFTER_RUN"
    fi
    multi_save "$(multi_state | jq -c --arg p "$MULTI_AFTER_PRIMARY" '.primary = $p')"
    set_active_config "$MULTI_AFTER_RUN"
    log_action "MULTI" "Applied $MULTI_AFTER_COUNT servers, main: $MULTI_AFTER_RUN"
    MULTI_AFTER_RUN=""; MULTI_AFTER_GONE=""
}

# Switch the main server of a running sing-box without a restart (Clash API),
# and write it into the config so the next restart starts from it too
multi_set_primary_live() {
    local id="$1"
    curl -s -m 5 -X PUT -H 'Content-Type: application/json' \
        -d "{\"name\":\"m-$id\"}" "$CLASH_API/proxies/vpn-main" >/dev/null 2>&1
    singbox_txn _multi_default_main "m-$id"
}

# (a server the group does not run stays out: sing-box refuses such a default)
_multi_default_main() {
    local tmp=$(mktemp)
    if jq -e --arg d "$1" 'if [.outbounds[] | select(.tag == "vpn-main") | .outbounds[]] | index($d)
            then (.outbounds[] | select(.tag == "vpn-main") | .default) = $d else empty end' "$SINGBOX_CONFIG" > "$tmp" 2>/dev/null \
       && [ -s "$tmp" ]; then
        mv "$tmp" "$SINGBOX_CONFIG"; chmod 644 "$SINGBOX_CONFIG"
    else
        rm -f "$tmp"
        return 1
    fi
}

# sing-box starts after the rules, in the background: with many of them to build (the VPN was
# off) that takes longer than our own steps, and "did not start" was said too early (B77)
vpn_wait_up() {
    local i=0
    while [ $i -lt 20 ]; do
        vpn_is_off && return 0    # turned off meanwhile: not a failure
        check_ss_running && return 0
        sleep 1; i=$((i + 1))
    done
    return 1
}

# Restart sing-box on the freshly written config and put the firewall rules back,
# the same sequence the Play button runs
multi_restart_vpn() {
    vpn_is_off && return 0    # saved, works after "Turn VPN on" (B77)
    singbox_restart
    sleep 1
    SKIP_WARMUP=1 "$SINGBOX_RULES_INIT" start 0 >/dev/null 2>&1
    vpn_wait_up || return 1
    # A fresh install that starts with several connections has never downloaded the
    # shared lists (single-server activation in vpn.cgi does it): fetch them once, in
    # the background and outside sing-box's own scripts — lists-update restarts it (B40)
    local rl="$VPN_MANAGER_HOME/remote-lists"
    if [ ! -d "$rl" ] || [ -z "$(ls -A "$rl" 2>/dev/null)" ]; then
        ( sleep 2; /opt/etc/vpn-manager/scripts/lists-update.sh force >/dev/null 2>&1; \
          "$SINGBOX_RULES_INIT" warmup >/dev/null 2>&1 ) </dev/null >/dev/null 2>&1 &
    fi
    return 0
}

# Ticked servers of one subscription, with what identifies them: taken before a
# refresh so the group can follow a server that comes back under a new id.
# Prints [{id, name, server, server_port}]
multi_members_of_subscription() {
    local sub="$1" id f out="["
    for id in $(multi_state | jq -r '.members[]'); do
        f="$VPN_CONFIGS_DIR/$id.json"
        [ -f "$f" ] || continue
        [ "$(jq -r '.subscription_id // empty' "$f" 2>/dev/null)" = "$sub" ] || continue
        [ "$out" = "[" ] || out="$out,"
        out="$out$(jq -c '{id, name, server, server_port}' "$f")"
    done
    echo "$out]"
}

# After a refresh: a ticked server whose file is gone is replaced by the server of the
# same subscription with the same name, address and port (then the same name alone).
multi_follow_members() {
    local sub="$1" before="$2"
    [ -n "$before" ] && [ "$before" != "[]" ] || return 0
    local state=$(multi_state) changed=0 n i old id name srv port new f
    n=$(printf '%s' "$before" | jq 'length')
    i=0
    while [ $i -lt $n ]; do
        old=$(printf '%s' "$before" | jq -c ".[$i]")
        id=$(printf '%s' "$old" | jq -r '.id')
        i=$((i + 1))
        [ -f "$VPN_CONFIGS_DIR/$id.json" ] && continue
        name=$(printf '%s' "$old" | jq -r '.name'); srv=$(printf '%s' "$old" | jq -r '.server'); port=$(printf '%s' "$old" | jq -r '.server_port')
        new=""
        for f in "$VPN_CONFIGS_DIR"/*.json; do
            [ -f "$f" ] || continue
            jq -e --arg s "$sub" --arg n "$name" --arg a "$srv" --arg p "$port" \
                '.subscription_id == $s and .name == $n and .server == $a and (.server_port | tostring) == $p' "$f" >/dev/null 2>&1 \
                && { new=$(basename "$f" .json); break; }
        done
        if [ -z "$new" ]; then
            for f in "$VPN_CONFIGS_DIR"/*.json; do
                [ -f "$f" ] || continue
                jq -e --arg s "$sub" --arg n "$name" '.subscription_id == $s and .name == $n and (has("missing_since") | not)' "$f" >/dev/null 2>&1 \
                    && { new=$(basename "$f" .json); break; }
            done
        fi
        if [ -z "$new" ]; then
            # Really gone (B28): out of the group, no stand-in. The main server keeps its
            # id here — apply_multi_config sees it missing and picks the new main.
            state=$(printf '%s' "$state" | jq -c --arg o "$id" '.members -= [$o]')
            changed=1
            continue
        fi
        state=$(printf '%s' "$state" | jq -c --arg o "$id" --arg n "$new" \
            '.members |= map(if . == $o then $n else . end) | (if .primary == $o then .primary = $n else . end)')
        log_action "MULTI" "Server $id came back as $new after the refresh, kept in the group"
        changed=1
    done
    [ $changed -eq 1 ] && multi_save "$state"
    return 0
}

# The same for the table (B44): servers of one subscription that entries go through or
# that are kept "only for chosen domains" — taken before a refresh. [{id, name, server, server_port}]
overrides_servers_of_subscription() {
    local sub="$1" id f out="["
    [ -s "$LIST_OVERRIDES" ] || { echo '[]'; return; }
    for id in $(jq -r '[(.via // {})[] | strings | select(startswith("g:") | not) | ltrimstr("p:") | split(",")[]]
                       + [(.groups // {})[][]?] + [(.reserved // [])[]] | map(strings) | unique | .[]' "$LIST_OVERRIDES" 2>/dev/null); do
        f="$VPN_CONFIGS_DIR/$id.json"
        [ -f "$f" ] || continue
        [ "$(jq -r '.subscription_id // empty' "$f" 2>/dev/null)" = "$sub" ] || continue
        [ "$out" = "[" ] || out="$out,"
        out="$out$(jq -c '{id, name, server, server_port}' "$f")"
    done
    echo "$out]"
}

# After a refresh: a server the table uses that came back under a new id (same name, address
# and port; then the same name alone) is renamed everywhere in list-overrides.json — FOLK hands
# out new ids on every refresh and the entries silently lost a server (owner, 27.10)
overrides_follow_servers() {
    local sub="$1" before="$2"
    [ -n "$before" ] && [ "$before" != "[]" ] && [ -s "$LIST_OVERRIDES" ] || return 0
    local map='{}' n i old id name srv port new f
    n=$(printf '%s' "$before" | jq 'length'); i=0
    while [ $i -lt $n ]; do
        old=$(printf '%s' "$before" | jq -c ".[$i]"); i=$((i + 1))
        id=$(printf '%s' "$old" | jq -r '.id')
        [ -f "$VPN_CONFIGS_DIR/$id.json" ] && continue
        name=$(printf '%s' "$old" | jq -r '.name'); srv=$(printf '%s' "$old" | jq -r '.server'); port=$(printf '%s' "$old" | jq -r '.server_port')
        new=""
        for f in "$VPN_CONFIGS_DIR"/*.json; do
            [ -f "$f" ] || continue
            jq -e --arg s "$sub" --arg n "$name" --arg a "$srv" --arg p "$port" \
                '.subscription_id == $s and .name == $n and .server == $a and (.server_port | tostring) == $p' "$f" >/dev/null 2>&1 \
                && { new=$(basename "$f" .json); break; }
        done
        if [ -z "$new" ]; then
            for f in "$VPN_CONFIGS_DIR"/*.json; do
                [ -f "$f" ] || continue
                jq -e --arg s "$sub" --arg n "$name" '.subscription_id == $s and .name == $n and (has("missing_since") | not)' "$f" >/dev/null 2>&1 \
                    && { new=$(basename "$f" .json); break; }
            done
        fi
        [ -n "$new" ] && map=$(printf '%s' "$map" | jq -c --arg o "$id" --arg n "$new" '. + {($o): $n}')
    done
    [ "$map" = '{}' ] && return 0
    local tmp="$LIST_OVERRIDES.tmp.$$"
    "$VPN_MANAGER_HOME/scripts/list-overrides.sh" ovlock 2>/dev/null
    jq --argjson m "$map" '
        def ren: if $m[.] then $m[.] else . end;
        # "p:a,b" is an order of priority (B65): the new id takes the place of the old one
        def renp: (ltrimstr("p:") | split(",") | map(ren) | reduce .[] as $i ([]; if index($i) then . else . + [$i] end))
                  | if length > 1 then "p:" + join(",") else join(",") end;
        (if .via then .via |= map_values(if startswith("g:") then . elif startswith("p:") then renp
                                         else (split(",") | map(ren) | unique | join(",")) end) else . end)
        | (if .groups then .groups |= map_values(map(ren)) else . end)
        | (if .reserved then .reserved |= (map(ren) | unique) else . end)' "$LIST_OVERRIDES" > "$tmp" \
        && [ -s "$tmp" ] && mv "$tmp" "$LIST_OVERRIDES" || rm -f "$tmp"
    "$VPN_MANAGER_HOME/scripts/list-overrides.sh" ovunlock 2>/dev/null
    log_action "LIST_TABLE" "Servers came back under new ids after the refresh: $(printf '%s' "$map" | jq -r 'to_entries | map(.key + " → " + .value) | join(", ")')"
    return 0
}

# After servers came or went (subscription refresh, a deleted config or subscription):
# rebuild the group only if the set sing-box runs is no longer the ticked set
multi_resync() {
    # A server that sing-box refused has changed or left (B67): try the config again
    local stale=$(singbox_skipped_stale)
    if ! multi_is_on; then
        [ -n "$stale" ] || return 0
        log_action "SERVER_SKIPPED" "Trying again: $(echo $stale)"
        apply_via_rules || return 1
        [ "$CFG_CHANGED" = 1 ] && check_singbox_running && singbox_restart
        return 0
    fi
    local want=$(multi_effective | jq -c '.ids | sort')
    # WireGuard/AmneziaWG members live in .endpoints, the rest in .outbounds — missing the
    # endpoints made every subscription refresh "change" the set and restart sing-box (B29)
    local have=$(jq -c '[(.outbounds[]?, .endpoints[]?) | .tag // "" | select(startswith("m-")) | ltrimstr("m-")] | sort' "$SINGBOX_CONFIG" 2>/dev/null)
    if [ "$want" = "[]" ] && [ "$have" != "[]" ]; then
        # The whole group is gone (B28): the first server that answers, preferring the
        # subscription the group came from, becomes the group
        # (their files are deleted by now; the removal notices still name the subscription)
        # Nothing answered within the last hour: do not test up to 20 servers again on
        # every refresh of every subscription
        jq -e --argjson now "$(date +%s)" '[.[] | select(.kind == "empty" and .id == "" and .time > $now - 3600)] | length > 0' \
            "$SERVER_NOTICES" >/dev/null 2>&1 && return 1
        local was_sub=$(jq -r '[.[] | select(.kind == "removed")] | .[-1].subscription_id // empty' "$SERVER_NOTICES" 2>/dev/null)
        local rescue=$(find_working_server "$was_sub")
        if [ -z "$rescue" ]; then
            server_notice_add empty '{"id":"","name":""}'
            log_action "MULTI" "Group is empty and no server answered; sing-box left as it was"
            return 1
        fi
        multi_save "$(multi_state | jq -c --arg r "$rescue" '.members = [$r] | .primary = $r')"
        server_notice_add empty "$(jq -c '{id: .id, name: (.name // .id)}' "$VPN_CONFIGS_DIR/$rescue.json")"
        log_action "MULTI" "Group is empty, switched to $rescue"
        want="[\"$rescue\"]"
    fi
    # The skipped ones are missing from sing-box on purpose, that is not a change
    local skip=$(singbox_skipped_ids | jq -R . | jq -cs .)
    want=$(printf '%s' "$want" | jq -c --argjson s "${skip:-[]}" '. - $s')
    [ "$want" = "$have" ] && [ -z "$stale" ] && return 0
    log_action "MULTI" "Server set changed, rebuilding the group"
    apply_multi_config || return 1
    # the same config again (a changed server is still refused): nothing to restart for
    [ "$CFG_CHANGED" = 1 ] || return 0
    multi_restart_vpn
}

# Live view for the panel: per server status and last delay from the Clash API
# Results of our own checks of the group, in RAM: sing-box forgets a server whose check
# failed (no history → the panel said "not checked"), so we keep who did not answer and why.
# {"m-<id>": {ok, delay, error, time}}
MULTI_CHECKS="/tmp/vpn-manager/multi-check.json"

# Several checks run at once (B65), so read + write goes under a lock: without it two checks
# that end together read the same file and the second one drops the result of the first.
# A result of a check that started earlier does not replace a newer one ("check all" that
# waited for a dead server against a single check pressed later).
# "_rev" grows with every write: the panel tells by it which of two answers is the newer.
# It starts from the clock, so it keeps growing after a reboot has cleared the file
multi_checks_merge() {
    mkdir -p /tmp/vpn-manager
    local cur='{}' i=0 lock="$MULTI_CHECKS.lock" tmp="$MULTI_CHECKS.tmp.$$"
    while ! mkdir "$lock" 2>/dev/null; do
        i=$((i + 1))
        # the work under the lock takes milliseconds: 10 s means its owner was killed
        [ $i -gt 100 ] && { rmdir "$lock" 2>/dev/null; i=0; }
        usleep 100000 2>/dev/null || sleep 1
    done
    [ -s "$MULTI_CHECKS" ] && jq -e 'type == "object"' "$MULTI_CHECKS" >/dev/null 2>&1 && cur=$(cat "$MULTI_CHECKS")
    printf '%s' "$cur" | jq -c --argjson add "$1" --argjson now "$(date +%s)" '
        reduce ($add | to_entries[]) as $e (.; if ((.[$e.key].time // 0) <= $e.value.time) then .[$e.key] = $e.value else . end)
        | ._rev = ([(._rev // 0) + 1, $now * 1000] | max)' > "$tmp" 2>/dev/null \
        && [ -s "$tmp" ] && mv "$tmp" "$MULTI_CHECKS" || rm -f "$tmp"
    rmdir "$lock" 2>/dev/null
    return 0
}

# Check one server of the group now through sing-box itself; records the result
multi_check_one() {
    local id="$1" r t=$(date +%s) k="m-$1"
    # a server "only for chosen domains" runs as x-<id> (apply_via_rules)
    jq -e --arg k "$k" '[((.outbounds // []) + (.endpoints // []))[].tag] | index($k)' "$SINGBOX_CONFIG" >/dev/null 2>&1 || k="x-$id"
    r=$(curl -s -m 20 "$CLASH_API/proxies/$k/delay?url=https%3A%2F%2Fwww.gstatic.com%2Fgenerate_204&timeout=15000" 2>/dev/null)
    multi_checks_merge "$(printf '%s' "$r" | jq -c --arg k "$k" --argjson t "$t" '
        if (.delay // 0) > 0 then {($k): {ok: true, delay: .delay, time: $t}}
        else {($k): {ok: false, error: (if (.message // "") == "Timeout" then "timeout" else "failed" end), time: $t}} end' 2>/dev/null \
        || printf '{"%s":{"ok":false,"error":"failed","time":%s}}' "$k" "$t")"
    # B68: a dead one is asked why right away, the answer goes back with this request
    case "$r" in
        *'"delay"'*)   server_state report "$id=ok" ;;
        *'"message"'*) server_state report "$id=down" ;;
    esac
}

# Who does not answer, since when and why (scripts/server-state.sh keeps it in RAM)
SERVER_STATE=/tmp/vpn-manager/server-state.json
server_state() { [ -x "$VPN_MANAGER_HOME/scripts/server-state.sh" ] && "$VPN_MANAGER_HOME/scripts/server-state.sh" "$@" >/dev/null 2>&1; return 0; }

# Check the whole group: sing-box returns only the servers that answered. The servers that
# serve only chosen sites are not in the group: one by one, a few at the same time
multi_check_all() {
    local r t=$(date +%s) ids x n=0 hung w="/tmp/multi-check.$$"
    mkdir -p "$w"
    (
        for x in $(jq -r '((.outbounds // []) + (.endpoints // []))[].tag // empty | select(startswith("x-") and . != "x-none")' "$SINGBOX_CONFIG" 2>/dev/null); do
            curl -s -m 12 "$CLASH_API/proxies/$x/delay?url=https%3A%2F%2Fwww.gstatic.com%2Fgenerate_204&timeout=8000" > "$w/$x" 2>/dev/null &
            n=$((n + 1)); [ $((n % 6)) -eq 0 ] && wait
        done
        wait
    ) &
    r=$(curl -s -m 25 "$CLASH_API/group/vpn-auto/delay?url=https%3A%2F%2Fwww.gstatic.com%2Fgenerate_204&timeout=8000" 2>/dev/null)
    wait
    ids='[]'
    if printf '%s' "$r" | jq -e 'type == "object" and length > 0' >/dev/null 2>&1; then
        ids=$(multi_effective | jq -c --arg s "$(singbox_skipped_ids)" '($s | split("\n")) as $s | [.ids[] | select(. as $i | $s | index($i) | not) | "m-" + .]')
        # B71: a server that hangs outlasts the check of the group, and sing-box keeps its old
        # good result: the panel would show it as working and the traffic could stay on it.
        # A test of that server alone makes sing-box forget the result
        hung=$(curl -s -m 5 "$CLASH_API/proxies" 2>/dev/null | jq -r --argjson ids "$ids" --argjson ok "$r" '
            .proxies as $p | $ids[] | select(($ok[.] // 0) == 0 and ((($p[.].history // []) | .[-1].delay // 0) > 0))' 2>/dev/null)
        n=0
        for x in $hung; do
            curl -s -m 10 "$CLASH_API/proxies/$x/delay?url=https%3A%2F%2Fwww.gstatic.com%2Fgenerate_204&timeout=6000" > "$w/$x" 2>/dev/null &
            n=$((n + 1)); [ $((n % 6)) -eq 0 ] && wait
        done
        wait
    else
        r='{}'
    fi
    # what the single checks answered: {delay} or {message}; anything else is no answer at all
    x=$(for x in "$w"/*-*; do [ -s "$x" ] && jq -c --arg k "${x##*/}" 'select(type == "object") | {key: $k, value: (.delay // 0)}' "$x" 2>/dev/null; done | jq -cs 'from_entries')
    rm -rf "$w"
    [ -n "$x" ] || x='{}'
    r=$(printf '%s' "$r" | jq -c --argjson ids "$ids" --argjson x "$x" --argjson t "$t" '
        (. + $x) as $ok | [($ids + ($x | keys) | unique)[] | {key: ., value: (if ($ok[.] // 0) > 0 then {ok: true, delay: $ok[.], time: $t}
                                              else {ok: false, error: "timeout", time: $t} end)}] | from_entries')
    [ "$r" = "{}" ] && return 0
    multi_checks_merge "$r"
    # shellcheck disable=SC2046
    server_state report -b $(printf '%s' "$r" | jq -r 'to_entries[] | .key[2:] + "=" + (if .value.ok then "ok" else "down" end)')
}

multi_status_json() {
    local state=$(multi_state)
    local eff=$(multi_effective "$state")
    local proxies=$(curl -s -m 5 "$CLASH_API/proxies" 2>/dev/null)
    printf '%s' "$proxies" | jq -e '.proxies' >/dev/null 2>&1 || proxies='{"proxies":{}}'
    local running=false off=false
    check_ss_running && running=true
    vpn_is_off && off=true
    local notices='[]'
    [ -s "$SERVER_NOTICES" ] && jq -e 'type == "array"' "$SERVER_NOTICES" >/dev/null 2>&1 && notices=$(jq -c '.[-5:]' "$SERVER_NOTICES")
    local checks='{}'
    [ -s "$MULTI_CHECKS" ] && jq -e 'type == "object"' "$MULTI_CHECKS" >/dev/null 2>&1 && checks=$(cat "$MULTI_CHECKS")
    local dserv='{}'
    dserv=$(domain_servers_json); [ -n "$dserv" ] || dserv='{}'
    local skipped=$(singbox_skipped_json); [ -n "$skipped" ] || skipped='{}'
    # the panel is open: the servers are looked at more often (server-state.sh)
    mkdir -p /tmp/vpn-manager; : > /tmp/vpn-manager/panel-open
    local sst='{}'
    [ -s "$SERVER_STATE" ] && jq -e 'type == "object"' "$SERVER_STATE" >/dev/null 2>&1 && sst=$(cat "$SERVER_STATE")
    multi_catalog | jq -c --argjson sst "$sst" --argjson up "$(cut -d. -f1 /proc/uptime)" --argjson st "$state" --argjson eff "$eff" --argjson px "$proxies" --argjson notices "$notices" \
        --argjson limit "$MULTI_LIMIT" --argjson running "$running" --argjson off "$off" --argjson tols "$(tolerance_for_sites)" --argjson chk "$checks" --argjson now "$(date +%s)" \
        --argjson dserv "$dserv" --argjson tol "$MULTI_TOLERANCE" --argjson iv "$MULTI_INTERVAL" --argjson skipped "$skipped" '
        (map({key: .id, value: .}) | from_entries) as $cat
        | $px.proxies as $p
        | ($p["vpn-main"].now // ("m-" + $st.primary)) as $main
        | ($p["vpn-auto"].now // "") as $auto
        # the fallback says which group carries new connections: vpn-main, or
        # vpn-auto while the main server sits out after a failure
        | ($st.strategy == "fastest") as $fastest
        # (the fallback "now" is only the way of the last connection: one connection that a
        # server refused would flip the panel to "moving traffic" — the main group carries
        # the home since a failure sets it aside for 1 s only)
        | (if $fastest then "vpn-auto" else "vpn-main" end) as $fb
        | ($fb != "vpn-main" and ($fastest | not)) as $main_out
        | (if $fb == "vpn-auto" then $auto elif $fb == "vpn-main" then $main else $fb end) as $carrier
        | def last_delay($t): ($p[$t].history // []) | if length > 0 then .[-1].delay else null end;
          def alive($t): ($p[$t].alive // null);
          # B68: since when it has not answered (seconds), whether that is since the start of
          # the router or since we first saw it, and why. A server that has just answered
          # sing-box is alive whatever was written down before
          def dead($id; $d): ($sst[$id] // null) as $s | if $s.k == "down" and ($d == null or $d == 0)
              then {down_for: ([$up - $s.since, 0] | max), down_from: $s.from, reason: ($s.reason // "")} else {} end;
        {mode: $st.mode, strategy: $st.strategy, checks_rev: ($chk._rev // 0), limit: $limit, tolerance: $tol, tolerance_sites: $tols, interval: $iv, skipped: $skipped, primary: $st.primary, members: $st.members, notices: $notices,
           last_check: ([$eff.ids[] | ($p["m-" + .].history // []) | .[-1].time? // empty] | max),
           subscriptions: $st.subscriptions, truncated: $eff.truncated, running: $running, off: $off,
           effective: [$eff.ids[] | . as $id | ("m-" + $id) as $t | last_delay($t) as $d
             | ($cat[$id] // {id: $id, name: $id, protocol: "", subscription_id: ""})
             # our own last check, if newer than sing-box history says: a failed check
             # leaves sing-box with no history at all ("not checked" before)
             | ($chk[$t] // null) as $c
             # (it counts for 15 minutes, or until sing-box has had time for its next check)
             | ($c != null and ($now - ($c.time // 0)) < ([900, ($iv + 5) * 60] | max)) as $cfresh
             | (if $cfresh and $c.ok == false and ($d == null or $d == 0) then $c.error else null end) as $err
             | dead($id; $d) as $dead
             | (if $d == null and $dead.down_for == null and $cfresh and $c.ok == true then $c.delay else $d end) as $d
             | . + {check_error: $err, skipped: ($skipped[$id] // null)} + $dead
             + {delay: (if $d == null or $d == 0 then null else $d end),
                # the fallback leaves the main server for a minute after a failed connection
                # (sing-box blacklist) and tries it again by itself; while the main server
                # answers its own check it is not shown as down, only as "moving back"
                status: (if $skipped[$id] then "skipped"
                         elif $err != null or $d == 0 or alive($t) == false or $dead.down_for != null then "down"
                         elif $t == $main and $main_out then "returning"
                         elif $t == $main and ($fastest | not) then "primary"
                         elif $d == null then "unknown" else "reserve" end),
                main: ($t == $main and ($fastest | not)),
                carrying: ($st.mode == "multi" and $t == $carrier)}],
           # which domains of the table go through each server (owner, 27.10: shown in the list)
           domain_servers: $dserv,
           # servers "only for chosen domains" (x-<id>): their last check, for the panel
           reserved_checks: ([$p | to_entries[] | select(.key | startswith("x-"))
               | (.key | ltrimstr("x-")) as $x | {key: $x, value: (((.value.history // []) | if length > 0 then .[-1].delay else null end) as $d
                   | ($chk[.key] // null) as $c
                   | dead($x; $d) as $dead
                   | (if $d != null and $d > 0 then $d elif $dead.down_for == null and $c != null and $c.ok == true then $c.delay else null end) as $d
                   | {delay: $d, check_error: (if $d == null and $c != null and $c.ok == false then $c.error else null end)}
                     + $dead | . + {status: (if .check_error != null or .down_for != null then "down" elif .delay == null then "unknown" else "reserve" end)})}] | from_entries)}
        | if .mode != "multi" then .effective = [] else . end'
}

# ============================================
# sing-box integration
# ============================================

# Check: sing-box is installed
is_singbox_installed() {
    [ -f "$SINGBOX_CONFIG" ] && [ -x "$SINGBOX_INIT" ]
}

# Check if sing-box is running
check_singbox_running() {
    pgrep -f "sing-box run" >/dev/null 2>&1
}

get_singbox_pid() {
    pgrep -f "sing-box run" 2>/dev/null | head -1
}

# B67: the browser fingerprints sing-box knows (tried one by one on 1.14.6-extended-2.7.4).
# Links carry other names too ("hellochrome_auto" from Xray), and with one of those sing-box
# does not start at all, so anything it does not know becomes chrome. Empty stays empty
normalize_fingerprint() {
    case "$1" in
        ''|chrome|chrome_psk|chrome_psk_shuffle|chrome_padding_psk_shuffle|chrome_pq|chrome_pq_psk) echo "$1" ;;
        firefox|edge|safari|360|qq|ios|android|random|randomized) echo "$1" ;;
        *) echo chrome ;;
    esac
}

# The Shadowsocks outbound. Called by generate_outbound_json only: config_data, tag, server and
# server_port are its variables
ss_outbound_json() {
    # B74: with a plugin everything goes through jq, its settings may hold any character
    case "$config_data" in *'"plugin"'*)
        if printf '%s' "$config_data" | jq -e '(.plugin // "") != ""' >/dev/null 2>&1; then
            printf '%s' "$config_data" | jq -c --arg tag "$tag" '
                {type: "shadowsocks", tag: $tag, server: .server, server_port: (.server_port | tonumber),
                 method: (if (.method // "") == "" then "chacha20-ietf-poly1305" else .method end),
                 password: .password, plugin: .plugin, plugin_opts: (.plugin_opts // "")}
                + (if .udp_over_tcp == true then {udp_over_tcp: {enabled: true, version: 2}} else {} end)'
            return
        fi ;;
    esac
    local password=$(json_get_value "$config_data" "password")
    local method=$(json_get_value "$config_data" "method")
    local udp_over_tcp=$(json_get_bool "$config_data" "udp_over_tcp")
    [ -z "$method" ] && method="chacha20-ietf-poly1305"
    # jq gave it unescaped, the line below is put together as text
    case "$password" in *[\"\\]*) password=$(json_escape "$password") ;; esac
    # udp_over_tcp: default false, unless explicitly set to true
    if [ "$udp_over_tcp" = "true" ]; then
        echo "{\"type\":\"shadowsocks\",\"tag\":\"$tag\",\"server\":\"$server\",\"server_port\":$server_port,\"method\":\"$method\",\"password\":\"$password\",\"udp_over_tcp\":{\"enabled\":true,\"version\":2}}"
    else
        echo "{\"type\":\"shadowsocks\",\"tag\":\"$tag\",\"server\":\"$server\",\"server_port\":$server_port,\"method\":\"$method\",\"password\":\"$password\"}"
    fi
}

# Generate outbound JSON for different protocols
generate_outbound_json() {
    local config_file="$1"
    local tag="$2"
    
    [ -z "$tag" ] && tag="proxy"
    
    local config_data=$(cat "$config_file")
    local protocol=$(json_get_value "$config_data" "protocol")
    local server=$(json_get_value "$config_data" "server")
    local server_port=$(json_get_number "$config_data" "server_port")
    
    [ -z "$protocol" ] && protocol="shadowsocks"
    
    case "$protocol" in
        shadowsocks)
            ss_outbound_json
            ;;
        vless)
            local uuid=$(json_get_value "$config_data" "uuid")
            local flow=$(json_get_value "$config_data" "flow")
            local transport_type=$(json_get_value "$config_data" "transport_type")
            local transport_path=$(json_get_value "$config_data" "transport_path")
            local transport_host=$(json_get_value "$config_data" "transport_host")
            local transport_mode=$(json_get_value "$config_data" "transport_mode")
            local security=$(json_get_value "$config_data" "security")
            local sni=$(json_get_value "$config_data" "sni")
            # here too, not only on import: servers saved earlier have the name as it came
            local fp=$(normalize_fingerprint "$(json_get_value "$config_data" "fingerprint")")
            local pbk=$(json_get_value "$config_data" "public_key")
            local sid=$(json_get_value "$config_data" "short_id")
            # B51: the panel form used to save the keys as reality_public_key / reality_short_id
            [ -n "$pbk" ] || pbk=$(json_get_value "$config_data" "reality_public_key")
            [ -n "$sid" ] || sid=$(json_get_value "$config_data" "reality_short_id")
            local alpn=$(json_get_value "$config_data" "alpn")
            # B50: Reality servers on newer Xray want the X25519MLKEM768 key share kept in the
            # ClientHello (sing-box extended: tls.reality.support_x25519mlkem768). Per server and
            # off unless set: older Reality servers may refuse it. "== true", not "//" — "//"
            # would read an explicit false as missing
            local mlkem=""
            [ "$(printf '%s' "$config_data" | jq -r '.support_x25519mlkem768 == true' 2>/dev/null)" = "true" ] \
                && mlkem=",\"support_x25519mlkem768\":true"

            [ -z "$fp" ] && fp="chrome"
            
            # ALPN: for XHTTP h2 is required, add if not specified
            if [ "$transport_type" = "xhttp" ] && [ -z "$alpn" ]; then
                alpn="h2"
            fi
            
            # TLS config with ALPN support
            local tls_json=""
            local alpn_json=""
            if [ -n "$alpn" ]; then
                # Convert "h3,h2,http/1.1" to ["h3","h2","http/1.1"]
                alpn_json=",\"alpn\":[\"$(echo "$alpn" | sed 's/,/","/g')\"]"
            fi
            
            if [ "$security" = "reality" ]; then
                tls_json=",\"tls\":{\"enabled\":true,\"server_name\":\"$sni\"$alpn_json,\"reality\":{\"enabled\":true,\"public_key\":\"$pbk\",\"short_id\":\"$sid\"$mlkem},\"utls\":{\"enabled\":true,\"fingerprint\":\"$fp\"}}"
            elif [ "$security" = "tls" ]; then
                tls_json=",\"tls\":{\"enabled\":true,\"server_name\":\"$sni\"$alpn_json,\"utls\":{\"enabled\":true,\"fingerprint\":\"$fp\"}}"
            fi
            
            # Vision (xtls-rprx-vision) runs only over a plain TCP stream with TLS/REALITY:
            # over gRPC/WS/xhttp sing-box refuses every connection ("Vision requires either
            # TLS/Reality or Encryption", "not a valid supported TLS connection: GunConn") —
            # Xray-style clients drop the flow there, so do we (seen: VLESS+gRPC links that
            # carry flow=xtls-rprx-vision)
            case "$transport_type" in ""|tcp|raw) ;; *) flow="" ;; esac
            # VLESS encryption (Xray "mlkem768x25519plus…"): sing-box-extended takes it as is
            local encryption=$(json_get_value "$config_data" "encryption")
            local flow_json=""
            [ -n "$flow" ] && flow_json=",\"flow\":\"$flow\""
            [ -n "$encryption" ] && [ "$encryption" != "none" ] && flow_json="$flow_json,\"encryption\":\"$encryption\""
            
            # Transport (WebSocket, XHTTP, gRPC)
            local transport_json=""
            if [ "$transport_type" = "ws" ]; then
                transport_json=",\"transport\":{\"type\":\"ws\""
                [ -n "$transport_path" ] && transport_json="$transport_json,\"path\":\"$transport_path\""
                if [ -n "$transport_host" ]; then
                    transport_json="$transport_json,\"headers\":{\"Host\":\"$transport_host\"}"
                fi
                transport_json="$transport_json}"
            elif [ "$transport_type" = "xhttp" ]; then
                # XHTTP transport for sing-box Extended
                # mode from URL or auto (sing-box will determine optimal mode)
                [ -z "$transport_mode" ] && transport_mode="auto"
                transport_json=",\"transport\":{\"type\":\"xhttp\",\"mode\":\"$transport_mode\""
                [ -n "$transport_path" ] && transport_json="$transport_json,\"path\":\"$transport_path\""
                # host added only if specified in URL
                [ -n "$transport_host" ] && transport_json="$transport_json,\"host\":\"$transport_host\""
                # sing-box-extended 2.x refuses xhttp without padding; 100-1000 is Xray's default
                transport_json="$transport_json,\"x_padding_bytes\":\"100-1000\"}"
            elif [ "$transport_type" = "grpc" ]; then
                transport_json=",\"transport\":{\"type\":\"grpc\""
                [ -n "$transport_path" ] && transport_json="$transport_json,\"service_name\":\"$transport_path\""
                transport_json="$transport_json}"
            fi
            
            echo "{\"type\":\"vless\",\"tag\":\"$tag\",\"server\":\"$server\",\"server_port\":$server_port,\"uuid\":\"$uuid\"$flow_json$tls_json$transport_json}"
            ;;
        vmess)
            local uuid=$(json_get_value "$config_data" "uuid")
            local alter_id=$(json_get_number "$config_data" "alter_id")
            local security=$(json_get_value "$config_data" "vmess_security")
            local sni=$(json_get_value "$config_data" "sni")
            local transport_type=$(json_get_value "$config_data" "transport_type")
            local transport_path=$(json_get_value "$config_data" "transport_path")
            local transport_host=$(json_get_value "$config_data" "transport_host")
            
            [ -z "$alter_id" ] && alter_id=0
            [ -z "$security" ] && security="auto"
            
            local tls_json=""
            [ -n "$sni" ] && tls_json=",\"tls\":{\"enabled\":true,\"server_name\":\"$sni\"}"
            
            # WebSocket transport
            local transport_json=""
            if [ "$transport_type" = "ws" ]; then
                transport_json=",\"transport\":{\"type\":\"ws\""
                [ -n "$transport_path" ] && transport_json="$transport_json,\"path\":\"$transport_path\""
                if [ -n "$transport_host" ]; then
                    transport_json="$transport_json,\"headers\":{\"Host\":\"$transport_host\"}"
                fi
                transport_json="$transport_json}"
            fi
            
            echo "{\"type\":\"vmess\",\"tag\":\"$tag\",\"server\":\"$server\",\"server_port\":$server_port,\"uuid\":\"$uuid\",\"alter_id\":$alter_id,\"security\":\"$security\"$tls_json$transport_json}"
            ;;
        trojan)
            local password=$(json_get_value "$config_data" "password")
            local sni=$(json_get_value "$config_data" "sni")
            local transport_type=$(json_get_value "$config_data" "transport_type")
            local transport_path=$(json_get_value "$config_data" "transport_path")
            local transport_host=$(json_get_value "$config_data" "transport_host")
            
            local tls_json=",\"tls\":{\"enabled\":true"
            [ -n "$sni" ] && tls_json="$tls_json,\"server_name\":\"$sni\""
            tls_json="$tls_json}"
            
            # WebSocket transport
            local transport_json=""
            if [ "$transport_type" = "ws" ]; then
                transport_json=",\"transport\":{\"type\":\"ws\""
                [ -n "$transport_path" ] && transport_json="$transport_json,\"path\":\"$transport_path\""
                if [ -n "$transport_host" ]; then
                    transport_json="$transport_json,\"headers\":{\"Host\":\"$transport_host\"}"
                fi
                transport_json="$transport_json}"
            fi
            
            echo "{\"type\":\"trojan\",\"tag\":\"$tag\",\"server\":\"$server\",\"server_port\":$server_port,\"password\":\"$password\"$tls_json$transport_json}"
            ;;
        hysteria2)
            # QUIC over UDP; TLS is always on, ALPN defaults to h3 in sing-box
            jq -c --arg tag "$tag" '
                {type: "hysteria2", tag: $tag, server: .server, server_port: (.server_port | tonumber), password: .password,
                 tls: ({enabled: true}
                       + (if (.sni // "") != "" then {server_name: .sni} else {} end)
                       + (if .skip_verify == true then {insecure: true} else {} end)
                       + (if (.alpn // "") != "" then {alpn: (.alpn | split(","))} else {} end))}
                + (if (.obfs // "") != "" then {obfs: {type: .obfs, password: (.obfs_password // "")}} else {} end)' "$config_file" 2>/dev/null
            ;;
        wireguard|amneziawg)
            # sing-box 1.13+: WireGuard is an endpoint, not an outbound (apply_singbox_outbound
            # puts it into .endpoints). sing-box-extended 2.x has no "reserved" on a peer (WARP only).
            # AmneziaWG — WireGuard with obfuscation, sing-box-extended "amnezia" object
            # (examples/amnezia/client.json). Any AWG version: Jc/Jmin/Jmax, S1-S4 numbers,
            # H1-H4 a number or a "from-to" range (kept as strings), I1-I5 signature packets.
            # Zero means "off" and is left out, as sing-box does itself.
            # sing-box-extended 2.7.3+ (and our former "-skvn" build) carries the wireguard-go
            # fix: there the padding is used in full; an older engine still gets the cap below
            local padfix=false awg31=false
            engine_padding_fixed && padfix=true
            # AWG 3.1 switches only on an engine that knows them: an older one rejects the config
            engine_at_least_273 && awg31=true
            jq -c --arg tag "$tag" --argjson padfix "$padfix" --argjson awg31 "$awg31" '
                def num: if type == "string" then tonumber else . end;
                {type: "wireguard", tag: $tag,
                 address: ((.local_address // "") | split(",") | map(select(length > 0))),
                 private_key: .private_key, mtu: ((.mtu // 1280) | num),
                 peers: [{address: .server, port: (.server_port | num), public_key: .peer_public_key,
                          allowed_ips: ["0.0.0.0/0", "::/0"]}
                         + (if ((.pre_shared_key // .preshared_key // "") != "") then {pre_shared_key: (.pre_shared_key // .preshared_key)} else {} end)
                         # a range ("25-35", AWG 3.0) → its lower end: sing-box takes one number
                         + (((.persistent_keepalive // 0) | tostring | split("-")[0] | if . == "" then 0 else tonumber end) as $ka
                            | if $ka > 0 then {persistent_keepalive_interval: $ka} else {} end)],
                 amnezia: ([(["jc","jmin","jmax","s1","s2","s3","s4"][] as $k | {key: $k, value: (.[$k] // 0 | num)} | select(.value != 0)),
                            (["h1","h2","h3","h4"][] as $k | {key: $k, value: (.[$k] // "" | tostring)} | select(.value != "" and .value != "0")),
                            (["i1","i2","i3","i4","i5","header_protection_key"][] as $k | {key: $k, value: (.[$k] // "")} | select(.value != "")),
                            # AWG 3.0 ranges: a number or "from-to", sing-box takes both as text
                            (["content_padding_addition","rekey_after_time","rekey_timeout","reject_after_time",
                              "keepalive_timeout","max_handshake_attempts"][] as $k | {key: $k, value: (.[$k] // "" | tostring)} | select(.value != "" and .value != "0")),
                            # AWG 3.1: random trailers after packets, cookies off (on/off switches)
                            (["random_trailers","disable_cookies"][] as $k
                             | if $awg31 and (.[$k] == true or .[$k] == "true") then {key: $k, value: true} else empty end)]
                           | from_entries)}
                # sing-box-extended up to 2.7.2 (wireguard-go v0.0.6-extended-1.6.1): packets that come
                # straight from the TUN get a buffer with room for only 16 bytes of padding, so a
                # larger ContentPaddingAddition overruns it and sing-box panics (send.go:879,
                # "slice bounds out of range … capacity 128"; test router 29.09). Until the fork
                # is fixed the upper bound is capped at 16 — the padding is our own random
                # addition, the server does not check its size. Not on 2.7.3+ (fixed upstream).
                | if (.amnezia.content_padding_addition // "") != "" and ($padfix | not) then
                    .amnezia.content_padding_addition |= (split("-") | map(tonumber) as $r
                      | ([$r[-1], 16] | min) as $hi | ([$r[0], $hi] | min) as $lo
                      | if $lo == $hi then ($hi | tostring) else "\($lo)-\($hi)" end)
                  else . end
                | if (.amnezia | length) == 0 then del(.amnezia) else . end' "$config_file" 2>/dev/null
            ;;
        hysteria2)
            local password=$(json_get_value "$config_data" "password")
            local sni=$(json_get_value "$config_data" "sni")
            local up_mbps=$(json_get_number "$config_data" "up_mbps")
            local down_mbps=$(json_get_number "$config_data" "down_mbps")
            
            local tls_json=",\"tls\":{\"enabled\":true"
            [ -n "$sni" ] && tls_json="$tls_json,\"server_name\":\"$sni\""
            tls_json="$tls_json,\"insecure\":false}"
            
            local bandwidth_json=""
            [ -n "$up_mbps" ] && [ -n "$down_mbps" ] && bandwidth_json=",\"up_mbps\":$up_mbps,\"down_mbps\":$down_mbps"
            
            echo "{\"type\":\"hysteria2\",\"tag\":\"$tag\",\"server\":\"$server\",\"server_port\":$server_port,\"password\":\"$password\"$bandwidth_json$tls_json}"
            ;;
        *)
            # Fallback to shadowsocks
            ss_outbound_json
            ;;
    esac
}

# sing-box 1.14 (sing-box-extended 2.x) refuses several shapes that 1.12 still took.
# The filter rewrites them in place and changes nothing in a config already in the
# new shape, so it is safe to run on every apply:
# - DNS servers "udp://host:port" / "tls://host" → {type, server, server_port};
#   a detour to "direct" is dropped (1.14 refuses a detour to an empty direct outbound)
# - DNS rules keyed by "outbound" are gone: route.default_domain_resolver does that job
# - inbound "sniff" moved to a route rule with action "sniff"
# - the WireGuard outbound became an endpoint
# - an xhttp transport needs x_padding_bytes
SINGBOX_114_JQ='
def conv_server:
  # no regex: the router jq is built without oniguruma
  if has("address") then
    (.address | split("://")) as $pp
    | (($pp[1] // $pp[0]) | split("/")[0]) as $hp
    | (if ($hp | startswith("["))
       then ($hp | split("]")) as $b | {h: ($b[0] | ltrimstr("[")), port: (($b[1] // "") | ltrimstr(":"))}
       else ($hp | split(":")) as $c | {h: $c[0], port: ($c[1] // "")} end) as $m
    | {type: (if ($pp | length) > 1 then $pp[0] else "udp" end), tag: .tag, server: $m.h}
      + (if $m.port != "" then {server_port: ($m.port | tonumber)} else {} end)
      + (if (.detour // "direct") != "direct" then {detour: .detour} else {} end)
  else . end;
def wg_endpoint:
  {type: "wireguard", tag: .tag,
   address: (.local_address // []), private_key: .private_key, mtu: (.mtu // 1280),
   peers: [{address: .server, port: .server_port, public_key: .peer_public_key,
            allowed_ips: ["0.0.0.0/0", "::/0"]}
           + (if .pre_shared_key then {pre_shared_key: .pre_shared_key} else {} end)]}
  + (if .amnezia then {amnezia: .amnezia} else {} end);
(if .dns.servers then .dns.servers = [.dns.servers[] | conv_server] else . end)
| (if .dns.rules then .dns.rules = [.dns.rules[] | select(has("outbound") | not)] else . end)
| ([.inbounds[]? | select(.sniff == true) | .tag]) as $sniffed
| .inbounds = [.inbounds[]? | del(.sniff, .sniff_override_destination, .domain_strategy)]
| (if ($sniffed | length) > 0 and ([.route.rules[]? | select(.action == "sniff")] | length) == 0
   then .route.rules = [{inbound: $sniffed, action: "sniff"}] + (.route.rules // [])
   else . end)
| ([.outbounds[]? | select(.type == "wireguard") | wg_endpoint]) as $wg
| .outbounds = [.outbounds[]? | select(.type != "wireguard")]
| (if ($wg | length) > 0
   then .endpoints = ([.endpoints[]? | select(.tag as $t | [$wg[].tag] | index($t) | not)] + $wg)
   else . end)
| .outbounds = [.outbounds[] | if .transport.type == "xhttp" and (.transport | has("x_padding_bytes") | not)
                               then .transport.x_padding_bytes = "100-1000" else . end]
'

# Bring $SINGBOX_CONFIG (or $1) to the sing-box 1.14 shape; logs only when it changed
migrate_singbox_config_114() {
    local cfg="${1:-$SINGBOX_CONFIG}" tmp
    [ -s "$cfg" ] || return 0
    tmp=$(mktemp)
    if jq "$SINGBOX_114_JQ" "$cfg" > "$tmp" 2>/dev/null && [ -s "$tmp" ] && jq empty "$tmp" 2>/dev/null; then
        if [ "$(jq -S -c . "$cfg" 2>/dev/null)" != "$(jq -S -c . "$tmp")" ]; then
            mv "$tmp" "$cfg"
            chmod 644 "$cfg"
            log_action "SINGBOX_CONFIG" "Config brought to the sing-box 1.14 format"
        fi
    fi
    rm -f "$tmp"
    return 0
}

# Base sing-box config template (used if config is empty/corrupted)
get_singbox_base_config() {
    cat << 'BASECONFIG'
{
  "log": {"level": "warn", "timestamp": true},
  "dns": {
    "servers": [
      {"type": "udp", "tag": "local", "server": "127.0.0.1", "server_port": 5354}
    ],
    "final": "local",
    "strategy": "ipv4_only"
  },
  "inbounds": [
    {"type": "tun", "tag": "tun-in", "interface_name": "singbox0", "address": ["172.19.0.1/30"], "mtu": 1400, "auto_route": false, "stack": "gvisor"},
    {"type": "vless", "tag": "ss-server-in", "listen": "::", "listen_port": 8388, "users": [], "transport": {"type": "ws", "path": "/vless-ws"}},
    {"type": "socks", "tag": "health-check-in", "listen": "127.0.0.1", "listen_port": 2080}
  ],
  "outbounds": [
    {"type": "direct", "tag": "direct"}
  ],
  "route": {
    "rules": [
      {"inbound": ["ss-server-in", "health-check-in"], "action": "sniff"}
    ],
    "final": "direct",
    "auto_detect_interface": true
  }
}
BASECONFIG
}

# Check and restore sing-box config if corrupted
ensure_valid_singbox_config() {
    # If file doesn't exist or is empty - create from template
    if [ ! -f "$SINGBOX_CONFIG" ] || [ ! -s "$SINGBOX_CONFIG" ]; then
        log_action "SINGBOX_CONFIG" "Config missing or empty, creating from template"
        mkdir -p "$(dirname "$SINGBOX_CONFIG")"
        get_singbox_base_config > "$SINGBOX_CONFIG"
        chmod 644 "$SINGBOX_CONFIG"
        return 0
    fi
    
    # Check that it's valid JSON
    if ! jq empty "$SINGBOX_CONFIG" 2>/dev/null; then
        log_action "SINGBOX_CONFIG" "Config is invalid JSON, recreating from template"
        # Backup corrupted file
        cp "$SINGBOX_CONFIG" "${SINGBOX_CONFIG}.broken.$(date +%Y%m%d%H%M%S)" 2>/dev/null || true
        get_singbox_base_config > "$SINGBOX_CONFIG"
        chmod 644 "$SINGBOX_CONFIG"
        return 0
    fi
    
    # Migrate: add health-check-in SOCKS5 inbound if missing (legacy installs)
    # Used by subscription update fallback (item 2) and failover daemon (item 8)
    if ! jq -e '.inbounds[] | select(.tag == "health-check-in")' "$SINGBOX_CONFIG" >/dev/null 2>&1; then
        local tmp_mig=$(mktemp)
        jq '.inbounds += [{"type":"socks","tag":"health-check-in","listen":"127.0.0.1","listen_port":2080}]' \
            "$SINGBOX_CONFIG" > "$tmp_mig" 2>/dev/null
        if [ -s "$tmp_mig" ] && jq empty "$tmp_mig" 2>/dev/null; then
            mv "$tmp_mig" "$SINGBOX_CONFIG"
            chmod 644 "$SINGBOX_CONFIG"
            log_action "SINGBOX_CONFIG" "Added missing health-check-in SOCKS5 inbound"
        else
            rm -f "$tmp_mig"
        fi
    fi
    
    # Migrate (B16): VPN-server clients keep the destination they asked for. With
    # sniff_override_destination sing-box swapped it for the sniffed name — apps that
    # disguise their traffic with someone else's name (Telegram) were sent to that
    # site, hung there, and the hanging connections used up sing-box's descriptors.
    # Sniffing stays, so the rules matching by name still work.
    if jq -e '.inbounds[] | select(.tag == "ss-server-in" and .sniff_override_destination == true)' "$SINGBOX_CONFIG" >/dev/null 2>&1; then
        local tmp_b16=$(mktemp)
        jq '(.inbounds[] | select(.tag == "ss-server-in") | .sniff_override_destination) = false' \
            "$SINGBOX_CONFIG" > "$tmp_b16" 2>/dev/null
        if [ -s "$tmp_b16" ] && jq empty "$tmp_b16" 2>/dev/null; then
            mv "$tmp_b16" "$SINGBOX_CONFIG"
            chmod 644 "$SINGBOX_CONFIG"
            log_action "SINGBOX_CONFIG" "VPN server: destination override off (B16)"
        else
            rm -f "$tmp_b16"
        fi
    fi

    migrate_singbox_config_114

    return 0
}

# Apply outbound in sing-box config
apply_singbox_outbound() { singbox_txn _apply_singbox_outbound "$@"; }
_apply_singbox_outbound() {
    local config_file="$1"
    local tag="$2"
    # whose server the tag is, for the message when sing-box refuses it
    CFG_VPN_ID=$(basename "$config_file" .json)
    
    if [ ! -f "$config_file" ]; then
        log_action "SINGBOX_CONFIG" "VPN config file not found: $config_file"
        return 1
    fi
    
    [ -z "$tag" ] && tag="proxy"
    
    # Make sure sing-box config is valid (create from template if needed)
    ensure_valid_singbox_config
    
    # Generate outbound JSON
    local outbound_json=$(generate_outbound_json "$config_file" "$tag")
    
    if [ -z "$outbound_json" ]; then
        log_action "SINGBOX_CONFIG" "Failed to generate outbound JSON"
        return 1
    fi

    apply_singbox_vpn_items "$tag" "[$outbound_json]"
}

# Put the VPN side into the sing-box config: $2 is a JSON array of outbounds/endpoints,
# one of them tagged $1 — everything routes to that tag. One server (single mode) is a
# one-item array; several servers (multi mode) come with their group outbounds.
# Whatever an earlier apply left (the old server, the m-* members, the groups) goes first.
apply_singbox_vpn_items() {
    local tag="$1"
    local items_json="$2"

    ensure_valid_singbox_config

    # Update sing-box config
    if command -v jq >/dev/null 2>&1; then
        local tmp_config="/tmp/singbox_config_tmp.json"
        
        # Generate routing rules for VPN clients (ss-server-in) by their segment policy
        # (without it every server switch reset them to Direct primary)
        local vpnclient_policy=$(jq -r '.policies.vpn_server // "split"' "$VPN_MANAGER_HOME/routing_policies.json" 2>/dev/null)
        local vpnclient_rules=$(generate_vpnclient_route_rules "$tag" "${vpnclient_policy:-split}")
        local policy_rules=$(device_policy_rules_json "$tag" 2>/dev/null); [ -n "$policy_rules" ] || policy_rules='[]'
        local policy_inbounds=$(device_policy_inbounds_json 2>/dev/null); [ -n "$policy_inbounds" ] || policy_inbounds='[]'
        
        # Remove old outbound with same tag, add new one, set final.
        #
        # DNS:
        # - For resolving VPN outbound endpoint domain (tag) use bootstrap via local dnsmasq
        #   (udp://127.0.0.1:<dnsmasq port>, detour=direct). DoT (tls://8.8.8.8:853) is often blocked by
        #   ISP/routers and leaves VPN dead with "lookup ... dial tcp 8.8.8.8:853: i/o timeout".
        #   Local dnsmasq uses plain UDP upstream and doesn't loop through TUN at bootstrap time.
        # - For other requests use local dnsmasq on udp://127.0.0.1:<dnsmasq port> (not router IP!) to preserve ipset logic.
        #
        # Route rules:
        # - Add rules for ss-server-in (VPN clients) so they route by same rules as LAN clients
        # - Domains from vpn-domains.txt -> via VPN
        # - Subnets from vpn-subnets.txt -> via VPN
        # - Other ss-server-in traffic -> direct
        #
        # sing-box 1.14 removed dns.rules "outbound→bootstrap"; route.default_domain_resolver replaces it.
        # Without route.default_domain_resolver sing-box falls back to DoT (8.8.8.8:853) for
        # resolving the VPN server hostname → "lookup ... dial tcp 8.8.8.8:853: i/o timeout".
        # Log level: warn normally (info logs every connection and wears the drive out),
        # info only while verbose mode is on
        jq --argjson items "$items_json" --arg tag "$tag" --argjson vpnclient_rules "$vpnclient_rules" --argjson dport "$(dnsmasq_port)" \
           --argjson policy_rules "$policy_rules" --argjson policy_inbounds "$policy_inbounds" \
           --arg loglevel "$(singbox_log_level)" \
           '
           # direct-lan-* (B8): exactly the outbounds the new rules name
           ([$vpnclient_rules[]? | .outbound? // empty | select(type == "string" and startswith("direct-lan-"))] | unique
            | map({type: "direct", tag: ., bind_interface: ltrimstr("direct-lan-")})) as $lan_outbounds
           # WireGuard is an endpoint in sing-box 1.13+, everything else an outbound.
           # Ours: the VPN tag, the multi-mode groups and their m-* members
           | def ours: (.tag // "") as $t | $t == $tag or $t == "vpn-main" or $t == "vpn-auto" or ($t | startswith("m-"));
           .endpoints = ([(.endpoints // [])[] | select(ours | not)]
                           + [$items[] | select(.type == "wireguard")])
           | (if (.endpoints | length) == 0 then del(.endpoints) else . end)
           | .outbounds = ([.outbounds[] | select((ours | not) and .tag != "direct" and ((.tag // "") | startswith("direct-lan-") | not))]
                         + [$items[] | select(.type != "wireguard")]
                         + [{"type":"direct","tag":"direct"}] + $lan_outbounds)
           | .log = ((.log // {}) + {"level": $loglevel, "timestamp": true})
           | .route.final = $tag
           | .route.default_domain_resolver = "bootstrap"
           # B36: one SOCKS inbound per policy, for the device policies of the firmware
           | .inbounds = ([(.inbounds // [])[] | select((.tag // "") | startswith("policy-") | not)] + $policy_inbounds)
           | .route.rules = (
               # Remove old rules for ss-server-in, health-check-in, the policy inbounds and ip_is_private, then re-add
               [(.route.rules // [])[] | select(.inbound != ["ss-server-in"] and .inbound != ["ss-server-in","ss-server-reality-in"] and .inbound != ["ss-server-in","ss-server-reality-in","ss-server-tls-in","ss-server-xhttp-in"] and .inbound != ["health-check-in"] and .ip_is_private != true
                   and ((.inbound // [""])[0] | tostring | startswith("policy-") | not))]
               + $policy_rules
               + (if $vpnclient_rules != [] then $vpnclient_rules else [] end)
               # Always force health-check-in through the active VPN outbound,
               # so the failover daemon can verify the actual tunnel health (not the ISP path).
               + [{"inbound": ["health-check-in"], "outbound": $tag}]
               + [{"ip_is_private": true, "outbound": "direct"}]
             )
           | .dns = (
               .dns // {}
               # sing-box 1.14 server format. The VPN server name itself resolves
               # through route.default_domain_resolver (bootstrap), set above
               | .servers = [
                   {"type":"udp","tag":"bootstrap","server":"127.0.0.1","server_port":$dport},
                   {"type":"udp","tag":"local","server":"127.0.0.1","server_port":$dport},
                   {"type":"tls","tag":"remote","server":"8.8.8.8","detour":$tag}
                 ]
               | .rules = []
               | .final = "local"
               | .strategy = "ipv4_only"
             )
           ' \
           "$SINGBOX_CONFIG" > "$tmp_config"
        
        # Check that result is not empty and is valid JSON
        if [ -s "$tmp_config" ] && jq empty "$tmp_config" 2>/dev/null; then
            mv "$tmp_config" "$SINGBOX_CONFIG"
            chmod 644 "$SINGBOX_CONFIG"
            apply_via_rules
            log_action "SINGBOX_CONFIG" "Applied outbound: $tag (with DNS detour and rules, local DNS: udp://127.0.0.1:$(dnsmasq_port))"
        else
            rm -f "$tmp_config"
            log_action "SINGBOX_CONFIG" "ERROR: jq returned empty or invalid result, config not modified"
            return 1
        fi
    else
        log_action "SINGBOX_CONFIG" "jq not available, cannot update config"
        return 1
    fi
    
    return 0
}

# ============================================
# Parse VPN URL (SS, VLESS, VMess, Trojan, Hysteria2)
# ============================================

# Base64 decoding (URL-safe and regular)
base64_decode() {
    local input="$1"
    # Add padding if needed
    local padding=$((4 - ${#input} % 4))
    [ $padding -lt 4 ] && input="${input}$(printf '=%.0s' $(seq 1 $padding))"
    # Replace URL-safe characters
    input=$(echo "$input" | tr '_-' '/+')
    echo "$input" | base64 -d 2>/dev/null
}

# URL decode
url_decode() {
    local encoded="$1"
    printf '%b' "${encoded//%/\\x}"
}

# B74: percent-decoding that leaves a backslash and a lone "%" as they are
# (url_decode would take "\n" or "\;" of the plugin settings for an escape)
url_decode_strict() {
    printf '%b' "$(printf '%s' "$1" | sed 's/\\/\\\\/g; s/%\([0-9A-Fa-f][0-9A-Fa-f]\)/\\x\1/g')"
}

# A string as it goes between the quotes of JSON
json_escape() {
    local q=$(printf '%s' "$1" | jq -Rs .)
    q="${q#\"}"
    printf '%s' "${q%\"}"
}

# B74: the plugin of a Shadowsocks server, $1 — its name, $2 — its settings ("host=..;path=..",
# ";", "=" and "\" inside a value are escaped with "\"). Sets SS_PLUGIN and SS_PLUGIN_OPTS as
# sing-box takes them, or SS_PLUGIN_ERR, a key of the panel. What sing-box would refuse at the
# start (tried on 1.14.6-extended-2.7.4) is refused here, before it is saved
ss_plugin_check() {
    SS_PLUGIN="$1"; SS_PLUGIN_OPTS="$2"; SS_PLUGIN_ERR=""
    local seg bad=""
    case "$SS_PLUGIN" in
        ''|none) SS_PLUGIN=""; SS_PLUGIN_OPTS=""; return 0 ;;
        v2ray-plugin|obfs-local) ;;
        simple-obfs) SS_PLUGIN=obfs-local ;;
        *) SS_PLUGIN_ERR="errors.ssPluginUnsupported|$(printf '%s' "$SS_PLUGIN" | tr -cd 'A-Za-z0-9._-' | cut -c1-32)"; return 1 ;;
    esac
    if [ "$(printf '%s' "$SS_PLUGIN_OPTS" | tr -d '\000-\037\177' | wc -c)" -ne "$(printf '%s' "$SS_PLUGIN_OPTS" | wc -c)" ]; then
        SS_PLUGIN_ERR="errors.ssPluginOptions|$SS_PLUGIN"
        return 1
    fi
    # for sing-box any "tls=" switches TLS on, "tls=false" too
    SS_PLUGIN_OPTS=$(printf ';%s' "$SS_PLUGIN_OPTS" | sed 's/;tls=\(false\|0\);/;/; s/;tls=\(false\|0\)$//; s/^;//')
    [ -n "$SS_PLUGIN_OPTS" ] || return 0
    # escaped characters cannot split anything: out of the way of the checks. One ";" at the end is fine
    bad=$(printf '%s' "$SS_PLUGIN_OPTS" | sed 's/\\./_/g; s/;$//' | tr ';' '\n' | while IFS= read -r seg || [ -n "$seg" ]; do
        case "$seg" in ''|=*|*\\) echo "$seg;"; continue ;; esac
        case "$SS_PLUGIN:$seg" in
            v2ray-plugin:mode=websocket) ;;
            v2ray-plugin:mode|v2ray-plugin:mode=*) echo "$seg" ;;
            v2ray-plugin:mux=*[!0-9]*|v2ray-plugin:mux=) echo "$seg" ;;
            # a certificate lies in a file of another device
            v2ray-plugin:cert=*|v2ray-plugin:certRaw=*) echo "${seg%%=*}" ;;
            v2ray-plugin:path=*%*) printf '%s' "$seg" | sed 's/%[0-9A-Fa-f][0-9A-Fa-f]//g' | grep -q '%' && echo "$seg" ;;
            obfs-local:obfs=http|obfs-local:obfs=tls) ;;
            obfs-local:obfs|obfs-local:obfs=*) echo "$seg" ;;
        esac
    done | head -1)
    [ -z "$bad" ] && return 0
    SS_PLUGIN_ERR="errors.ssPluginOptions|$(printf '%s' "$bad" | tr -cd 'A-Za-z0-9._=;%/-' | cut -c1-40)"
    return 1
}

# B74: a JSON list of servers from a subscription that is not a list of links: the plugins are
# checked, a server whose plugin does not work here is left out, as such a link is
ss_plugin_filter() {
    local all=$(cat) i
    case "$all" in *'"plugin"'*) ;; *) printf '%s\n' "$all"; return ;; esac
    for i in $(printf '%s' "$all" | jq -r 'to_entries[] | select(.value.plugin != null) | .key' 2>/dev/null); do
        if ss_plugin_check "$(printf '%s' "$all" | jq -r ".[$i].plugin")" "$(printf '%s' "$all" | jq -r ".[$i].plugin_opts // \"\"")"; then
            all=$(printf '%s' "$all" | jq -c --argjson i "$i" --arg p "$SS_PLUGIN" --arg o "$SS_PLUGIN_OPTS" \
                'if $p == "" then del(.[$i].plugin, .[$i].plugin_opts, .[$i].udp_over_tcp) else .[$i].plugin = $p | .[$i].plugin_opts = $o end')
        else
            all=$(printf '%s' "$all" | jq -c --argjson i "$i" '.[$i] = null')
        fi
    done
    printf '%s' "$all" | jq -c 'map(select(. != null))'
}

# Parse Shadowsocks URL (SIP002): ss://userinfo@server:port/?plugin=name%3Bsettings#name, where
# userinfo is base64(method:password) or method:password with percent-encoding;
# and the old form ss://base64(method:password@server:port)#name
parse_ss_url() {
    local url="$1"
    local data="${url#ss://}"
    local name="" query="" plugin="" uot=""
    
    # Extract name (after #)
    if echo "$data" | grep -q '#'; then
        name=$(echo "$data" | sed 's/.*#//')
        name=$(url_decode "$name")
        data=$(echo "$data" | sed 's/#.*//')
    fi
    
    # Parameters after ?: only the plugin matters (B74)
    case "$data" in
        *\?*) query=$(printf '%s' "${data#*\?}" | tr '&' '\n'); data="${data%%\?*}" ;;
    esac
    plugin=$(printf '%s\n' "$query" | sed -n 's/^[Pp][Ll][Uu][Gg][Ii][Nn]=//p' | head -1)
    plugin=$(url_decode_strict "$plugin")
    case "$plugin" in
        *\;*) ss_plugin_check "${plugin%%;*}" "${plugin#*;}" ;;
        *) ss_plugin_check "$plugin" "" ;;
    esac || { echo "{\"error\":\"$SS_PLUGIN_ERR\"}"; return; }
    # the settings of the plugin written in another way (Shadowrocket): not without them
    if printf '%s\n' "$query" | grep -qi '^[a-z0-9-]*-plugin='; then
        echo "{\"error\":\"errors.ssPluginOptions|$(printf '%s\n' "$query" | sed -n 's/^\([A-Za-z0-9-]*-plugin=\).*/\1/p' | head -1)\"}"
        return
    fi
    
    local server="" port="" method="" password="" hostport=""
    
    # Format 1: userinfo@server:port
    if echo "$data" | grep -q '@'; then
        local userinfo=$(printf '%s' "$data" | sed 's/@[^@]*$//')
        hostport=$(printf '%s' "$data" | sed 's/.*@//; s|/.*||')
        
        case "$userinfo" in
            *:*) ;;
            *) userinfo=$(url_decode_strict "$userinfo") ;;
        esac
        case "$userinfo" in
            *:*)
                # as plain text; a base64 never has ":"
                method=$(url_decode_strict "${userinfo%%:*}")
                password=$(url_decode_strict "${userinfo#*:}")
                ;;
            *)
                local decoded=$(base64_decode "$userinfo")
                if [ -n "$decoded" ]; then
                    method=$(echo "$decoded" | cut -d: -f1)
                    password=$(echo "$decoded" | cut -d: -f2-)
                fi
                ;;
        esac
    else
        # Format 2: base64(method:password@server:port)
        local decoded=$(base64_decode "$data")
        if [ -n "$decoded" ]; then
            method=$(echo "$decoded" | cut -d: -f1)
            local rest=$(echo "$decoded" | cut -d: -f2-)
            password=$(echo "$rest" | sed 's/@[^@]*$//')
            hostport=$(echo "$rest" | sed 's/.*@//; s|/.*||')
        fi
    fi
    case "$hostport" in
        \[*\]:*) server="${hostport%%\]*}"; server="${server#\[}"; port="${hostport##*\]:}" ;;
        *) server="${hostport%%:*}"; port="${hostport##*:}" ;;
    esac
    case "$port" in ''|*[!0-9]*) return ;; esac
    
    [ -z "$name" ] && name="$server:$port"
    
    # UDP goes through v2ray-plugin only inside TCP. With simple-obfs it goes past the plugin
    # straight to the server, and an ordinary server does not know UDP inside TCP (an extension
    # of sing-box). uot=1 / uot=0 is our own mark of a link whose owner chose otherwise
    [ "$SS_PLUGIN" = v2ray-plugin ] && uot=1
    case "$(printf '%s\n' "$query" | sed -n 's/^uot=//p' | head -1)" in 1) uot=1 ;; 0) uot="" ;; esac
    
    if [ -n "$server" ] && [ -n "$password" ]; then
        jq -c -n --arg name "$name" --arg server "$server" --arg port "$port" --arg method "$method" --arg password "$password" \
            --arg plugin "$SS_PLUGIN" --arg opts "$SS_PLUGIN_OPTS" --arg uot "$uot" \
            '{protocol: "shadowsocks", name: $name, server: $server, server_port: ($port | tonumber), method: $method, password: $password}
             + (if $plugin != "" then {plugin: $plugin, plugin_opts: $opts} + (if $uot == "1" then {udp_over_tcp: true} else {} end) else {} end)'
    fi
}

# Parse VLESS URL: vless://uuid@server:port?params#name
# Length of a JSON array; always a number, 0 for empty or broken input
# (a bare "jq length || echo 0" yields "" on empty input and let a refresh wipe a list)
json_len() {
    local n=$(printf '%s' "$1" | jq 'if type == "array" then length else 0 end' 2>/dev/null)
    case "$n" in ''|*[!0-9]*) n=0 ;; esac
    echo "$n"
}

parse_vless_url() {
    local url="$1"
    local data="${url#vless://}"
    local name=""
    
    if echo "$data" | grep -q '#'; then
        name=$(echo "$data" | sed 's/.*#//')
        name=$(url_decode "$name")
        data=$(echo "$data" | sed 's/#.*//')
    fi
    
    local uuid=$(echo "$data" | sed 's/@.*//')
    local rest=$(echo "$data" | sed 's/.*@//')
    # Remove path from hostport (format server:port/path?params or server:port?params)
    local hostport=$(echo "$rest" | sed 's/[?/].*//')
    local params=$(echo "$rest" | grep '?' | sed 's/.*?//')
    
    local server=$(echo "$hostport" | sed 's/:.*//')
    local port=$(echo "$hostport" | sed 's/.*://')
    
    # Parse parameters
    local transport="" security="" sni="" fp="" pbk="" sid="" flow="" spx="" encryption="" alpn=""
    local transport_path="" transport_host="" transport_mode="" mlkem=""

    for param in $(echo "$params" | tr '&' ' '); do
        local key=$(echo "$param" | cut -d= -f1)
        local value=$(echo "$param" | cut -d= -f2-)
        value=$(url_decode "$value")
        
        case "$key" in
            type) transport="$value" ;;
            security) security="$value" ;;
            sni|serverName) sni="$value" ;;
            fp|fingerprint) fp=$(normalize_fingerprint "$value") ;;
            pbk) pbk="$value" ;;
            sid) sid="$value" ;;
            flow) flow="$value" ;;
            spx) spx="$value" ;;
            encryption) encryption="$value" ;;
            path) transport_path="$value" ;;
            # gRPC links carry the service name as serviceName (path stays empty); without
            # it sing-box knocks on the wrong gRPC service and the server drops the stream
            serviceName) [ -z "$transport_path" ] && transport_path="$value" ;;
            host) transport_host="$value" ;;
            authority) [ -z "$transport_host" ] && transport_host="$value" ;;
            mode) transport_mode="$value" ;;
            alpn) alpn="$value" ;;
            # B50: this panel's own parameter (not a VLESS standard), true/false or 1/0;
            # anything else makes the link invalid rather than silently on or off
            support_x25519mlkem768)
                case "$value" in
                    true|1) mlkem=true ;;
                    false|0) mlkem=false ;;
                    *) return 1 ;;
                esac ;;
        esac
    done

    [ -z "$name" ] && name="$server:$port"
    [ -z "$fp" ] && fp="chrome"
    [ -z "$transport" ] && transport="tcp"
    
    # Build transport JSON - always include transport_type for validation
    local transport_json=",\"transport_type\":\"$transport\""
    if [ "$transport" = "ws" ] || [ "$transport" = "xhttp" ] || [ "$transport" = "grpc" ]; then
        transport_json="$transport_json,\"transport_path\":\"$transport_path\",\"transport_host\":\"$transport_host\""
    fi
    if [ "$transport" = "xhttp" ] && [ -n "$transport_mode" ]; then
        transport_json="$transport_json,\"transport_mode\":\"$transport_mode\""
    fi
    
    # ALPN for TLS
    local alpn_json=""
    [ -n "$alpn" ] && alpn_json=",\"alpn\":\"$alpn\""
    # no parameter in the link — no field (the old behaviour); present — kept as true or false
    [ -n "$mlkem" ] && alpn_json="$alpn_json,\"support_x25519mlkem768\":$mlkem"

    if [ -n "$server" ] && [ -n "$port" ] && [ -n "$uuid" ]; then
        local enc_json=""
        [ -n "$encryption" ] && [ "$encryption" != "none" ] && enc_json=",\"encryption\":\"$encryption\""
        echo "{\"protocol\":\"vless\",\"name\":\"$name\",\"server\":\"$server\",\"server_port\":$port,\"uuid\":\"$uuid\"$enc_json,\"flow\":\"$flow\",\"security\":\"$security\",\"sni\":\"$sni\",\"fingerprint\":\"$fp\",\"public_key\":\"$pbk\",\"short_id\":\"$sid\"$alpn_json$transport_json}"
    fi
}

# Parse Trojan URL: trojan://password@server:port?params#name
parse_trojan_url() {
    local url="$1"
    local data="${url#trojan://}"
    local name=""
    
    if echo "$data" | grep -q '#'; then
        name=$(echo "$data" | sed 's/.*#//')
        name=$(url_decode "$name")
        data=$(echo "$data" | sed 's/#.*//')
    fi
    
    local password=$(echo "$data" | sed 's/@.*//')
    password=$(url_decode "$password")
    local rest=$(echo "$data" | sed 's/.*@//')
    local hostport=$(echo "$rest" | sed 's/?.*//')
    local params=$(echo "$rest" | grep '?' | sed 's/.*?//')
    
    local server=$(echo "$hostport" | sed 's/:.*//')
    local port=$(echo "$hostport" | sed 's/.*://')
    
    local sni=""
    local transport_type=""
    local transport_path=""
    local transport_host=""
    
    for param in $(echo "$params" | tr '&' ' '); do
        local key=$(echo "$param" | cut -d= -f1)
        local value=$(echo "$param" | cut -d= -f2-)
        value=$(url_decode "$value")
        case "$key" in
            sni|serverName) sni="$value" ;;
            type) transport_type="$value" ;;
            path) transport_path="$value" ;;
            host) transport_host="$value" ;;
        esac
    done
    
    [ -z "$name" ] && name="$server:$port"
    
    # Build transport JSON if WebSocket
    local transport_json=""
    if [ "$transport_type" = "ws" ]; then
        transport_json=",\"transport_type\":\"ws\",\"transport_path\":\"$transport_path\",\"transport_host\":\"$transport_host\""
    fi
    
    if [ -n "$server" ] && [ -n "$port" ] && [ -n "$password" ]; then
        echo "{\"protocol\":\"trojan\",\"name\":\"$name\",\"server\":\"$server\",\"server_port\":$port,\"password\":\"$password\",\"sni\":\"$sni\"$transport_json}"
    fi
}

# Parse Hysteria2 URL: hysteria2://auth@server:port/?sni=..&insecure=1&obfs=salamander&obfs-password=..#name
# (hy2:// is the same). Port hopping (mport) and client-only extras (fm, pinSHA256) are not carried over.
parse_hysteria2_url() {
    local url="$1"
    local data="${url#*://}"
    local name=""

    if echo "$data" | grep -q '#'; then
        name=$(url_decode "$(echo "$data" | sed 's/.*#//')")
        data=$(echo "$data" | sed 's/#.*//')
    fi

    local password=""
    if echo "$data" | grep -q '@'; then
        password=$(url_decode "$(echo "$data" | sed 's/@[^@]*$//')")
        data=$(echo "$data" | sed 's/.*@//')
    fi
    local hostport=$(echo "$data" | sed 's/[/?].*//')
    local params=$(echo "$data" | grep '?' | sed 's/[^?]*?//')

    local server port
    case "$hostport" in
        \[*) server=$(echo "$hostport" | sed 's/^\[\([^]]*\)\].*/\1/'); port=$(echo "$hostport" | sed -n 's/^\[[^]]*\]:\([0-9]*\).*/\1/p') ;;
        *) server=$(echo "$hostport" | sed 's/:.*//'); port=$(echo "$hostport" | sed -n 's/^[^:]*:\([0-9]*\).*/\1/p') ;;
    esac
    [ -z "$port" ] && port=443

    local sni="" insecure="" obfs="" obfs_password="" alpn=""
    for param in $(echo "$params" | tr '&' ' '); do
        local key=$(echo "$param" | cut -d= -f1)
        local value=$(url_decode "$(echo "$param" | cut -d= -f2-)")
        case "$key" in
            sni|peer) sni="$value" ;;
            insecure|allowInsecure) insecure="$value" ;;
            obfs) obfs="$value" ;;
            obfs-password|obfs_password) obfs_password="$value" ;;
            alpn) alpn="$value" ;;
            auth) [ -z "$password" ] && password="$value" ;;
        esac
    done
    case "$insecure" in 1|true) insecure=true ;; *) insecure=false ;; esac
    [ "$obfs" = "none" ] && obfs=""

    [ -z "$name" ] && name="$server:$port"

    if [ -n "$server" ] && [ -n "$password" ]; then
        jq -c -n --arg name "$name" --arg server "$server" --argjson port "$port" --arg password "$password" \
            --arg sni "$sni" --argjson insecure "$insecure" --arg obfs "$obfs" --arg obfs_password "$obfs_password" --arg alpn "$alpn" \
            '{protocol: "hysteria2", name: $name, server: $server, server_port: $port, password: $password, sni: $sni}
             + (if $insecure then {skip_verify: true} else {} end)
             + (if $obfs != "" then {obfs: $obfs, obfs_password: $obfs_password} else {} end)
             + (if $alpn != "" then {alpn: $alpn} else {} end)'
    fi
}

# Parse WireGuard/AmneziaWG .conf file
parse_wireguard_conf() {
    local conf_data="$1"
    local name="${2:-}"

    # key<TAB>value per line, section-qualified for the peer ("peer.endpoint"), keys lowercased.
    # Only the first [Peer] counts; Address may be repeated or comma-separated.
    local kv
    kv=$(printf '%s\n' "$conf_data" | tr -d '\r' | awk '
        /^[[:space:]]*[#;]/ || /^[[:space:]]*$/ { next }
        /^[[:space:]]*\[/ { sec = tolower($0); gsub(/[][[:space:]]/, "", sec); if (sec == "peer") npeer++; next }
        index($0, "=") {
            k = substr($0, 1, index($0, "=") - 1); v = substr($0, index($0, "=") + 1)
            gsub(/^[[:space:]]+|[[:space:]]+$/, "", k); gsub(/^[[:space:]]+|[[:space:]]+$/, "", v)
            k = tolower(k)
            if (sec == "peer") {
                if (npeer != 1) next
                if (k == "endpoint") {
                    # host:port, [v6]:port
                    if (substr(v, 1, 1) == "[") { h = substr(v, 2, index(v, "]") - 2); p = substr(v, index(v, "]") + 2) }
                    else { n = split(v, a, ":"); p = a[n]; h = substr(v, 1, length(v) - length(p) - 1) }
                    print "peer.host\t" h; print "peer.port\t" p
                } else print "peer." k "\t" v
            } else if (k == "address") {
                n = split(v, a, ",")
                for (i = 1; i <= n; i++) {
                    x = a[i]; gsub(/^[[:space:]]+|[[:space:]]+$/, "", x)
                    if (x == "") continue
                    if (index(x, "/") == 0) x = x (index(x, ":") ? "/128" : "/32")
                    print "address\t" x
                }
            } else print k "\t" v
        }')
    [ -n "$kv" ] || { echo "null"; return; }

    # AmneziaWG: Jc/Jmin/Jmax, S1-S4 (numbers), H1-H4 (number or "from-to" range),
    # I1-I5 (signature packets, kept verbatim); AWG 3.0: HeaderProtectionKey and the
    # ContentPaddingAddition / Rekey* / RejectAfterTime / KeepaliveTimeout /
    # MaxHandshakeAttempts ranges (kept as text). Any of them makes it AmneziaWG.
    printf '%s\n' "$kv" | jq -R -s -c --arg name "$name" '
        [split("\n")[] | select(length > 0) | index("\t") as $i | {key: .[:$i], value: .[$i + 1:]}] as $kv
        | def get($k): ([$kv[] | select(.key == $k) | .value] | first) // "";
          def all($k): [$kv[] | select(.key == $k) | .value];
        [get("peer.host"), get("peer.port")] as $hp
        | all("address") as $addr
        | ([["jc","jmin","jmax","s1","s2","s3","s4"][] as $k | get($k) | select(. != "") | {key: $k, value: tonumber}]
           + [["h1","h2","h3","h4","i1","i2","i3","i4","i5"][] as $k | get($k) | select(. != "") | {key: $k, value: .}]
           + [[["headerprotectionkey","header_protection_key"],["contentpaddingaddition","content_padding_addition"],
               ["rekeyaftertime","rekey_after_time"],["rekeytimeout","rekey_timeout"],["rejectaftertime","reject_after_time"],
               ["keepalivetimeout","keepalive_timeout"],["maxhandshakeattempts","max_handshake_attempts"]][] as $p
              | get($p[0]) | select(. != "") | {key: $p[1], value: .}]
           # AWG 3.1: RandomTrailers / DisableCookies = on (also true, yes, 1)
           + [[["randomtrailers","random_trailers"],["disablecookies","disable_cookies"]][] as $b
              | get($b[0]) | ascii_downcase | select(. == "on" or . == "true" or . == "yes" or . == "1") | {key: $b[1], value: true}]
          | from_entries) as $awg
        | if $hp[0] == "" or $hp[1] == "" or get("privatekey") == "" or get("peer.publickey") == "" then null
          else
            (($awg | length) > 0) as $amnezia
            | {protocol: (if $amnezia then "amneziawg" else "wireguard" end),
               name: (if $name != "" then $name else ((if $amnezia then "AmneziaWG " else "WireGuard " end) + $hp[0]) end),
               server: $hp[0], server_port: ($hp[1] | tonumber),
               private_key: get("privatekey"), peer_public_key: get("peer.publickey"),
               local_address: ($addr | join(",")),
               mtu: ((get("mtu") | select(. != "") | tonumber) // 1280)}
            + (if get("dns") != "" then {dns: get("dns")} else {} end)
            + (if get("peer.allowedips") != "" then {allowed_ips: get("peer.allowedips")} else {} end)
            + (if get("peer.presharedkey") != "" then {pre_shared_key: get("peer.presharedkey")} else {} end)
            # AWG 3.0 may give a range ("25-35"): kept as text, a plain number as a number
            + (if get("peer.persistentkeepalive") != "" then {persistent_keepalive: (get("peer.persistentkeepalive")
                 | if contains("-") then . else tonumber end)} else {} end)
            + $awg
          end' 2>/dev/null || echo "null"
}

# Main URL parsing function
parse_vpn_url() {
    local url="$1"
    
    # First check WireGuard .conf format (multiline)
    if echo "$url" | grep -q '\[Interface\]'; then
        parse_wireguard_conf "$url"
        return
    fi
    
    case "$url" in
        ss://*)
            parse_ss_url "$url"
            ;;
        vless://*)
            parse_vless_url "$url"
            ;;
        trojan://*)
            parse_trojan_url "$url"
            ;;
        hysteria2://*|hy2://*)
            parse_hysteria2_url "$url"
            ;;
        vmess://*)
            # VMess is usually base64 encoded JSON
            local data="${url#vmess://}"
            local decoded=$(base64_decode "$data")
            if [ -n "$decoded" ]; then
                # Extract fields from JSON (port and aid can be strings in VMess JSON)
                local server=$(json_get_value "$decoded" "add")
                local port=$(json_get_value "$decoded" "port")
                local uuid=$(json_get_value "$decoded" "id")
                local name=$(json_get_value "$decoded" "ps")
                local aid=$(json_get_value "$decoded" "aid")
                local security=$(json_get_value "$decoded" "scy")
                local sni=$(json_get_value "$decoded" "sni")
                local tls=$(json_get_value "$decoded" "tls")
                local net=$(json_get_value "$decoded" "net")
                local ws_path=$(json_get_value "$decoded" "path")
                local ws_host=$(json_get_value "$decoded" "host")
                
                [ -z "$name" ] && name="$server:$port"
                [ -z "$aid" ] && aid=0
                [ -z "$security" ] && security="auto"
                
                # Build transport JSON for WebSocket
                local transport_json=""
                if [ "$net" = "ws" ]; then
                    transport_json=",\"transport_type\":\"ws\",\"transport_path\":\"$ws_path\",\"transport_host\":\"$ws_host\""
                fi
                
                # Build TLS JSON
                local tls_json=""
                if [ "$tls" = "tls" ] && [ -n "$sni" ]; then
                    tls_json=",\"sni\":\"$sni\""
                fi
                
                if [ -n "$server" ] && [ -n "$port" ] && [ -n "$uuid" ]; then
                    echo "{\"protocol\":\"vmess\",\"name\":\"$name\",\"server\":\"$server\",\"server_port\":$port,\"uuid\":\"$uuid\",\"alter_id\":$aid,\"security\":\"$security\"$tls_json$transport_json}"
                fi
            fi
            ;;
        *)
            echo "null"
            ;;
    esac
}

# ============================================
# Export: turn a stored config back into a shareable link
# ============================================

# Percent-encode the characters that would break a URI fragment or query value.
uri_escape() {
    printf '%s' "$1" | sed -e 's|%|%25|g' -e 's|/|%2F|g' -e 's|:|%3A|g' \
        -e 's|?|%3F|g' -e 's|#|%23|g' -e 's|&|%26|g' -e 's|=|%3D|g' -e 's| |%20|g'
}

# Read one key from a config file; empty string when absent or JSON null.
cfg_get() {
    jq -r --arg k "$2" '(.[$k] // "") | tostring' "$1" 2>/dev/null
}

# Append "key=value" to the query string held in $_q, skipping empty values.
_q_add() {
    [ -z "$2" ] && return 0
    [ "$2" = "null" ] && return 0
    _q="${_q}${_q:+&}$1=$2"
}

# Build a client link for a stored config. Prints nothing for protocols that
# have no URI form (WireGuard/AmneziaWG) — those are exported as .conf files
# instead, see config_to_conf().
config_to_link() {
    local f="$1"
    [ -f "$f" ] || return 1

    local proto name server port label
    proto=$(cfg_get "$f" protocol)
    name=$(cfg_get "$f" name)
    [ -n "$name" ] || name=$(cfg_get "$f" remarks)
    [ -n "$name" ] || name=$(cfg_get "$f" id)
    server=$(cfg_get "$f" server)
    port=$(cfg_get "$f" server_port)
    label=$(uri_escape "$name")

    case "$proto" in
        shadowsocks)
            local userinfo
            userinfo=$(printf '%s:%s' "$(cfg_get "$f" method)" "$(cfg_get "$f" password)" \
                | base64 2>/dev/null | tr -d '\n')
            [ -n "$userinfo" ] || return 1
            case "$server" in *:*) server="[$server]" ;; esac
            # B74: the plugin with its settings, percent-encoded as one value
            local plugin=$(jq -r 'if (.plugin // "") == "" then empty else
                "/?plugin=" + ((.plugin + (if (.plugin_opts // "") == "" then "" else ";" + .plugin_opts end)) | @uri)
                + (if (.udp_over_tcp == true) == (.plugin == "v2ray-plugin") then ""
                   elif .udp_over_tcp == true then "&uot=1" else "&uot=0" end) end' "$f" 2>/dev/null)
            printf 'ss://%s@%s:%s%s#%s\n' "$userinfo" "$server" "$port" "$plugin" "$label"
            ;;
        vless|trojan)
            local _q="" cred sec pbk sid path
            if [ "$proto" = "vless" ]; then
                cred=$(cfg_get "$f" uuid)
            else
                cred=$(cfg_get "$f" password)
            fi
            [ -n "$cred" ] || return 1
            _q_add type "$(cfg_get "$f" transport_type)"
            _q_add mode "$(cfg_get "$f" transport_mode)"
            path=$(cfg_get "$f" transport_path)
            [ -n "$path" ] && _q_add path "$(uri_escape "$path")"
            _q_add host "$(cfg_get "$f" transport_host)"
            sec=$(cfg_get "$f" security)
            [ -n "$sec" ] || sec=$(cfg_get "$f" tls)
            _q_add security "$sec"
            _q_add sni "$(cfg_get "$f" sni)"
            _q_add fp "$(cfg_get "$f" fingerprint)"
            # B51: public_key / short_id first — the router uses them; the old form's
            # reality_* spelling only when they are empty (a stale copy must not win)
            pbk=$(cfg_get "$f" public_key)
            [ -n "$pbk" ] || pbk=$(cfg_get "$f" reality_public_key)
            _q_add pbk "$pbk"
            sid=$(cfg_get "$f" short_id)
            [ -n "$sid" ] || sid=$(cfg_get "$f" reality_short_id)
            _q_add sid "$sid"
            # B50: kept as set — true, false or not at all (cfg_get's "//" would lose a false);
            # only for Reality — a TLS server keeps no stray flag in its link
            [ "$proto" = vless ] && [ "$sec" = reality ] && \
                _q_add support_x25519mlkem768 "$(jq -r 'if has("support_x25519mlkem768") then (.support_x25519mlkem768 == true | tostring) else "" end' "$f" 2>/dev/null)"
            _q_add flow "$(cfg_get "$f" flow)"
            _q_add encryption "$(cfg_get "$f" encryption)"
            _q_add alpn "$(cfg_get "$f" alpn)"
            printf '%s://%s@%s:%s?%s#%s\n' "$proto" "$cred" "$server" "$port" "$_q" "$label"
            ;;
        hysteria2)
            local _q="" cred
            cred=$(cfg_get "$f" password)
            [ -n "$cred" ] || return 1
            _q_add sni "$(cfg_get "$f" sni)"
            [ "$(cfg_get "$f" skip_verify)" = "true" ] && _q_add insecure 1
            _q_add obfs "$(cfg_get "$f" obfs)"
            _q_add obfs-password "$(uri_escape "$(cfg_get "$f" obfs_password)")"
            _q_add alpn "$(cfg_get "$f" alpn)"
            case "$server" in *:*) server="[$server]" ;; esac
            printf 'hysteria2://%s@%s:%s/%s#%s\n' "$(uri_escape "$cred" | sed 's|@|%40|g')" "$server" "$port" "${_q:+?$_q}" "$label"
            ;;
        vmess)
            # VMess carries its parameters as base64-encoded JSON, not a query string.
            local payload
            payload=$(jq -c -n \
                --arg v "2" \
                --arg ps "$name" \
                --arg add "$server" \
                --arg port "$port" \
                --arg id "$(cfg_get "$f" uuid)" \
                --arg aid "$(cfg_get "$f" alter_id)" \
                --arg scy "$(cfg_get "$f" security)" \
                --arg net "$(cfg_get "$f" transport_type)" \
                --arg host "$(cfg_get "$f" transport_host)" \
                --arg path "$(cfg_get "$f" transport_path)" \
                --arg tls "$(cfg_get "$f" tls)" \
                --arg sni "$(cfg_get "$f" sni)" \
                '{v:$v,ps:$ps,add:$add,port:$port,id:$id,aid:(($aid|length>0)|if . then $aid else "0" end),scy:(($scy|length>0)|if . then $scy else "auto" end),net:(($net|length>0)|if . then $net else "tcp" end),host:$host,path:$path,tls:$tls,sni:$sni}' 2>/dev/null)
            [ -n "$payload" ] || return 1
            printf 'vmess://%s\n' "$(printf '%s' "$payload" | base64 2>/dev/null | tr -d '\n')"
            ;;
        *)
            return 1
            ;;
    esac
}

# Rebuild a WireGuard/AmneziaWG .conf for configs that were imported as files.
config_to_conf() {
    local f="$1"
    [ -f "$f" ] || return 1

    local proto
    proto=$(cfg_get "$f" protocol)
    case "$proto" in
        wireguard|amneziawg) ;;
        *) return 1 ;;
    esac

    local addr dns mtu psk k
    addr=$(cfg_get "$f" local_address)
    [ -n "$addr" ] || addr=$(cfg_get "$f" address)
    dns=$(cfg_get "$f" dns)
    mtu=$(cfg_get "$f" mtu)
    psk=$(cfg_get "$f" pre_shared_key)
    [ -n "$psk" ] || psk=$(cfg_get "$f" preshared_key)

    echo "[Interface]"
    echo "PrivateKey = $(cfg_get "$f" private_key)"
    [ -n "$addr" ] && echo "Address = $addr"
    [ -n "$dns" ] && echo "DNS = $dns"
    [ -n "$mtu" ] && echo "MTU = $mtu"
    # AmneziaWG obfuscation parameters (any AWG version), absent on plain WireGuard.
    local v ka allowed srv
    for k in Jc Jmin Jmax S1 S2 S3 S4 H1 H2 H3 H4 I1 I2 I3 I4 I5; do
        v=$(cfg_get "$f" "$(echo "$k" | tr 'A-Z' 'a-z')")
        [ -n "$v" ] && [ "$v" != "0" ] && echo "$k = $v"
    done
    for k in HeaderProtectionKey:header_protection_key ContentPaddingAddition:content_padding_addition \
             RekeyAfterTime:rekey_after_time RekeyTimeout:rekey_timeout RejectAfterTime:reject_after_time \
             KeepaliveTimeout:keepalive_timeout MaxHandshakeAttempts:max_handshake_attempts; do
        v=$(cfg_get "$f" "${k#*:}")
        [ -n "$v" ] && [ "$v" != "0" ] && echo "${k%%:*} = $v"
    done
    for k in RandomTrailers:random_trailers DisableCookies:disable_cookies; do
        [ "$(cfg_get "$f" "${k#*:}")" = "true" ] && echo "${k%%:*} = on"
    done
    echo
    echo "[Peer]"
    echo "PublicKey = $(cfg_get "$f" peer_public_key)"
    [ -n "$psk" ] && echo "PresharedKey = $psk"
    allowed=$(cfg_get "$f" allowed_ips)
    echo "AllowedIPs = ${allowed:-0.0.0.0/0, ::/0}"
    srv=$(cfg_get "$f" server)
    case "$srv" in *:*) srv="[$srv]" ;; esac
    echo "Endpoint = $srv:$(cfg_get "$f" server_port)"
    ka=$(cfg_get "$f" persistent_keepalive)
    [ -n "$ka" ] && [ "$ka" != "0" ] && echo "PersistentKeepalive = $ka"
}

# ============================================
# Rule-set for VPN clients (ss-server-in)
# ============================================

# Generate JSON array of domain_suffix from vpn-domains.txt (merged with remote)
# --- List sets (B1) -----------------------------------------------------------
# "world" = the original lists, "russia" = direct-*.txt (+ remote-lists/direct/).
# Prints "<local file> <remote file>" of set $1 and list $2 (dom|dom_udp|sub|sub_udp)
list_set_files() {
    case "$1:$2" in
        russia:dom)     echo "$VPN_MANAGER_HOME/direct-domains.txt $REMOTE_LISTS_DIR/direct/tcp_udp_domains.txt" ;;
        russia:dom_udp) echo "$VPN_MANAGER_HOME/direct-domains-udp.txt $REMOTE_LISTS_DIR/direct/udp_domains.txt" ;;
        russia:sub)     echo "$VPN_MANAGER_HOME/direct-subnets.txt $REMOTE_LISTS_DIR/direct/tcp_udp_subnets.txt" ;;
        russia:sub_udp) echo "$VPN_MANAGER_HOME/direct-subnets-udp.txt $REMOTE_LISTS_DIR/direct/udp_subnets.txt" ;;
        *:dom)          echo "$VPN_DOMAINS_TCPUDP $REMOTE_DOMAINS_TCPUDP" ;;
        *:dom_udp)      echo "$VPN_DOMAINS_UDPONLY $REMOTE_DOMAINS_UDPONLY" ;;
        *:sub)          echo "$VPN_SUBNETS_TCPUDP $REMOTE_SUBNETS_TCPUDP" ;;
        *:sub_udp)      echo "$VPN_SUBNETS_UDPONLY $REMOTE_SUBNETS_UDPONLY" ;;
    esac
}

# Which set a split mode uses: "split" (Direct primary) sends its set via VPN,
# "vpnprimary" sends its set direct. settings.json list_binding, defaults world / russia.
list_binding() {
    local v=$(jq -r --arg m "$1" '.list_binding[$m] // empty' "$SETTINGS_FILE" 2>/dev/null)
    case "$v" in
        world|russia) echo "$v" ;;
        *) if [ "$1" = "vpnprimary" ]; then echo russia; else echo world; fi ;;
    esac
}

# JSON array for sing-box rules: domain suffixes (dom*) or CIDRs (sub*) of set $1, list $2
list_set_json() {
    local files=$(list_set_files "$1" "$2")
    local merged_content=$(get_merged_content "${files% *}" "${files#* }")
    [ -z "$merged_content" ] && echo "[]" && return
    case "$2" in
        dom*) echo "$merged_content" | sed 's/^\*\.//; s/^\*//' | grep -v '^$' ;;
        *)    echo "$merged_content" | grep -E '^[0-9a-fA-F.:]+/[0-9]+$' ;;
    esac | awk 'BEGIN { printf "[" } NR>1 { printf "," } { printf "\"%s\"", $0 } END { printf "]" }'
}

# World-set shortcuts, kept for existing callers
generate_domain_suffixes_json()     { list_set_json world dom; }
generate_ip_cidrs_json()            { list_set_json world sub; }
generate_domain_suffixes_udp_json() { list_set_json world dom_udp; }
generate_ip_cidrs_udp_json()        { list_set_json world sub_udp; }

# --- Access of VPN-server clients to the panel and the home network (B8) --------
# settings.json vpn_lan_access: off (default) / panel / lan. sing-box dials for the
# ss-server-in clients itself, and its plain "direct" outbound follows
# auto_detect_interface to the internet port: requests to home addresses went to the
# ISP and timed out. Each home bridge gets a direct outbound bound to it; the rules go
# first, before the rules of the VPN-server segment policy, and take private
# addresses only, so internet traffic still follows the segment policy.
# What the owner chose in the panel
vpn_lan_access_setting() {
    local v=$(jq -r '.vpn_lan_access // empty' "$SETTINGS_FILE" 2>/dev/null)
    case "$v" in
        panel|lan) echo "$v" ;;
        *) echo off ;;
    esac
}

# The panel has a password only in "password" mode ("first_login" still has the default one)
panel_password_set() {
    [ -f "$AUTH_DB" ] && grep -q '"auth_mode"[[:space:]]*:[[:space:]]*"password"' "$AUTH_DB" 2>/dev/null
}

# What the rules actually give. The password is checked here, when the rules are built,
# not only when the setting is saved: a password recovery, a reinstall or a restored
# backup can leave the setting on with no password. Without a password access stays on
# only when the owner dropped it after the panel's warning ("disabled" mode + the mark);
# "first_login" never counts.
vpn_lan_access() {
    local v=$(vpn_lan_access_setting)
    if [ "$v" = off ] || panel_password_set; then
        echo "$v"
        return
    fi
    if grep -q '"auth_mode"[[:space:]]*:[[:space:]]*"disabled"' "$AUTH_DB" 2>/dev/null && \
       [ "$(jq -r '.vpn_lan_access_no_password // false' "$SETTINGS_FILE" 2>/dev/null)" = true ]; then
        echo "$v"
    else
        echo off
    fi
}

# The "no password, risk accepted" mark: set when the owner drops the password after
# the warning, cleared by a new password, a new choice of access or a recovery
vpn_lan_no_password_mark() {
    [ -f "$SETTINGS_FILE" ] || return 0
    local tmp="$SETTINGS_FILE.tmp.$$" expr='del(.vpn_lan_access_no_password)'
    [ "$1" = set ] && expr='.vpn_lan_access_no_password = true'
    # cat, not mv: keeps the file's owner and mode (settings.json is private)
    if jq "$expr" "$SETTINGS_FILE" > "$tmp" 2>/dev/null && [ -s "$tmp" ]; then
        cat "$tmp" > "$SETTINGS_FILE"
    fi
    rm -f "$tmp"
}

# A change of the panel login (or of the panel port) can change the access the rules
# give: rebuild them. sing-box checks the result first (on failure the previous config
# stays), and is restarted only when the config really changed — a restart drops
# every tunnel of the router.
vpn_lan_rebuild() {
    [ "$(vpn_lan_access_setting)" = off ] && return 0
    local prev="/tmp/vpn-lan-rebuild.prev.$$"
    cp "$SINGBOX_CONFIG" "$prev" 2>/dev/null || return 1
    if update_vpnclient_rules && singbox_config_ok; then
        if ! cmp -s "$prev" "$SINGBOX_CONFIG"; then
            check_singbox_running && singbox_restart
        fi
    elif [ "$(vpn_lan_access)" = off ] && vpn_lan_strip "$prev" > "$prev.off" 2>/dev/null && [ -s "$prev.off" ]; then
        # Access is being taken away (a password recovery, say): never fall back to the
        # old allow rules — the previous config without the B8 rules instead
        cat "$prev.off" > "$SINGBOX_CONFIG"
        cmp -s "$prev" "$SINGBOX_CONFIG" || { check_singbox_running && singbox_restart; }
        log_action "VPN_LAN_ACCESS" "Rebuild failed, B8 rules removed from the previous sing-box config"
    else
        cat "$prev" > "$SINGBOX_CONFIG"
        log_action "VPN_LAN_ACCESS" "Rebuild failed, previous sing-box config kept"
    fi
    rm -f "$prev" "$prev.off"
}

# A sing-box config with every B8 rule and outbound removed — the same as with access
# off (install-singbox.sh does the same on a reinstall). B8 rejects are by address
# (ip_cidr); the QUIC reject of the VPN server is not B8 and stays
vpn_lan_strip() {
    jq -e '.route.rules = [(.route.rules // [])[] | select((((.outbound // "") | startswith("direct-lan-")) or ((.inbound == ["ss-server-in"] or .inbound == ["ss-server-in","ss-server-reality-in"] or .inbound == ["ss-server-in","ss-server-reality-in","ss-server-tls-in","ss-server-xhttp-in"]) and .action == "reject" and has("ip_cidr"))) | not)]
           | .outbounds = [(.outbounds // [])[] | select((.tag // "") | startswith("direct-lan-") | not)]' "$1"
}

# --- B67: a config sing-box refuses never replaces a working one ----------------
# One server with a broken key is enough for sing-box not to start, and then nobody has the
# VPN. So every builder of the config (apply_multi_config, apply_singbox_outbound,
# apply_via_rules, update_vpnclient_rules, the users of the VPN server) works on a copy in
# RAM through singbox_txn. The copy takes the place of config.json only after sing-box has
# accepted it; servers it refuses are left out and named in SKIPPED_SERVERS. S99sing-box
# runs singbox_config_gate before every start, for whatever else writes the file.
#
# A check is a full start-up of the engine without the network: 0.6 s and about 60 MB for a
# moment on a Hero 5G. The accepted file is remembered by its checksum, so the same config
# is checked once, not at every step on its way.
CFG_DIR=/tmp/vpn-manager
CFG_OK_MARK="$CFG_DIR/config.ok"
CFG_GOOD="$CFG_DIR/config.good.gz"
CFG_LOCK="$CFG_DIR/config.lock"
# {"<id>": {reason, hash, engine, time}} — on the drive, so the panel still knows after a
# reboot; written only when a server joins or leaves it
SKIPPED_SERVERS="$VPN_MANAGER_HOME/skipped-servers.json"
# Servers one rebuild may throw out: every one costs a check
CFG_MAX_BAD=40
CFG_TXN=""; CFG_ERR=""; CFG_CHANGED=0; CFG_VPN_ID=""
MULTI_AFTER_RUN=""; MULTI_AFTER_GONE=""

# What the verdict of a check depends on besides the config
singbox_engine_stamp() {
    local b=/opt/bin/sing-box
    echo "$(ls -l "$b" 2>/dev/null | awk '{print $5}')-$(date -r "$b" +%s 2>/dev/null)"
}
# (S99sing-box makes the same line itself: keep both the same)
singbox_config_mark() {
    echo "$(md5sum < "$1" 2>/dev/null | cut -d' ' -f1) $(singbox_engine_stamp)"
}

# sing-box's own check of a config file; passes where sing-box is not installed.
# The reason of a refusal is left in CFG_ERR
singbox_config_ok() {
    local f="${1:-$SINGBOX_CONFIG}" mark
    command -v sing-box >/dev/null 2>&1 || return 0
    mark=$(singbox_config_mark "$f")
    [ "$(cat "$CFG_OK_MARK" 2>/dev/null)" = "$mark" ] && return 0
    singbox_check_raw "$f" || return 1
    # a packed copy of the last accepted config, in RAM: what to go back to
    mkdir -p "$CFG_DIR"
    gzip -c "$f" > "$CFG_GOOD.new" 2>/dev/null && chmod 600 "$CFG_GOOD.new" && mv "$CFG_GOOD.new" "$CFG_GOOD" || rm -f "$CFG_GOOD.new"
    echo "$mark" > "$CFG_OK_MARK"
    return 0
}

singbox_check_raw() {
    local out rc
    out=$(sing-box check -c "$1" 2>&1); rc=$?
    # killed (no memory left): that says nothing about the config, one more try
    [ $rc -ge 128 ] && { sleep 2; out=$(sing-box check -c "$1" 2>&1); rc=$?; }
    [ $rc -eq 0 ] && { CFG_ERR=""; return 0; }
    # the last line without the colours and "FATAL[0000] "
    CFG_ERR=$(printf '%s\n' "$out" | tail -n 1 | tr -d '\033\r' | sed 's/\[[0-9;]*m//g; s/^[A-Z]*\[[0-9]*\] *//' | cut -c1-300)
    [ $rc -ge 128 ] && CFG_ERR="the check was killed, not enough memory"
    [ -n "$CFG_ERR" ] || CFG_ERR="sing-box check failed ($rc)"
    return 1
}

# One builder at a time: each takes a copy of the file and puts the whole of it back.
# The lock holds the pid of the real process ($$ is the parent's in a background part)
singbox_txn_lock() {
    local i=0 p
    mkdir -p "$CFG_DIR"
    while ! mkdir "$CFG_LOCK" 2>/dev/null; do
        p=$(cat "$CFG_LOCK/pid" 2>/dev/null)
        i=$((i + 1))
        # its owner is gone; or never got to write the pid (10 s); or hangs (5 minutes)
        if { [ -n "$p" ] && ! kill -0 "$p" 2>/dev/null; } || { [ -z "$p" ] && [ $i -gt 20 ]; } || [ $i -gt 600 ]; then
            rm -rf "$CFG_LOCK"; i=0
            continue
        fi
        usleep 500000 2>/dev/null || sleep 1
    done
    p=$(exec sh -c 'echo $PPID')
    echo "$p" > "$CFG_LOCK/pid"
}

# singbox_txn <builder> [args]: run a builder of the config on a copy and put the result in
# place if sing-box accepts it. Returns 1 with config.json untouched otherwise (the reason is
# in CFG_ERR). CFG_CHANGED tells whether the file changed. A builder called by another one is
# simply a part of it.
singbox_txn() {
    if [ -n "$CFG_TXN" ]; then "$@"; return $?; fi
    local _real="$SINGBOX_CONFIG" _work _rc=1
    CFG_ERR=""; CFG_CHANGED=0; CFG_VPN_ID=""; MULTI_AFTER_RUN=""; MULTI_AFTER_GONE=""
    singbox_txn_lock
    _work="$CFG_DIR/config.work.json"
    rm -f "$_work"
    if [ -f "$_real" ] && ! cp "$_real" "$_work" 2>/dev/null; then
        CFG_ERR="no room in /tmp"
        rm -rf "$CFG_LOCK"
        return 1
    fi
    CFG_TXN=1
    rm -rf "$CFG_DIR/build"; mkdir -p "$CFG_DIR/build"
    SINGBOX_CONFIG="$_work"
    singbox_txn_build "$@" && _rc=0
    SINGBOX_CONFIG="$_real"
    CFG_TXN=""
    if [ $_rc -eq 0 ] && ! cmp -s "$_work" "$_real"; then
        # next to the real file and then renamed: a power cut leaves the old one or the new one
        if cat "$_work" > "$_real.new" 2>/dev/null && cmp -s "$_work" "$_real.new"; then
            chmod 644 "$_real.new"
            mv "$_real.new" "$_real" && CFG_CHANGED=1
        else
            rm -f "$_real.new"; CFG_ERR="no room on the drive"; _rc=1
        fi
    fi
    if [ $_rc -eq 0 ]; then
        multi_after_apply
        singbox_skipped_prune
    else
        log_error "New sing-box config not used, the previous one stays: ${CFG_ERR:-could not be built}" sing-box
    fi
    rm -rf "$_work" "$CFG_DIR/build" "$CFG_LOCK"
    return $_rc
}

singbox_txn_build() {
    local full=0
    # builders that make every server connection anew from the server files
    case "$1" in _apply_multi_config|_apply_singbox_outbound) full=1 ;; esac
    # A skipped server has changed since: the group gets it back with this rebuild
    [ $full -eq 0 ] && [ -n "$(singbox_skipped_stale)" ] && singbox_build_servers
    "$@" || return 1
    singbox_config_ok "$SINGBOX_CONFIG" && return 0
    # The file may come from an older release, with a server written in a way that is put
    # right today: all servers from their files, before anybody is blamed
    if [ $full -eq 0 ]; then
        singbox_build_servers && "$@" && singbox_config_ok "$SINGBOX_CONFIG" && return 0
    fi
    singbox_find_bad || return 1
    [ $full -eq 0 ] && { singbox_build_servers || return 1; }
    "$@" && singbox_config_ok "$SINGBOX_CONFIG"
}

# The server connections of the current mode, from the server files
singbox_build_servers() {
    local a
    if multi_is_on; then _apply_multi_config; return $?; fi
    a=$(get_active_config)
    [ -n "$a" ] && [ -f "$VPN_CONFIGS_DIR/$a.json" ] || return 0
    _apply_singbox_outbound "$VPN_CONFIGS_DIR/$a.json" vpn
}

# Which servers does sing-box refuse? It names only the first one ("initialize outbound[3]:
# …"), so: a small config with nothing but the servers, checked again without the named one
# until it passes. Every bad server goes to the skipped ones with the reason. Returns 1 when
# no server is to blame, or when the only server of the one-server mode is
singbox_find_bad() {
    local t="$CFG_DIR/config.probe.json" n=0 why kind idx tag id
    why="$CFG_ERR"
    jq '{log: {level: "error"},
         dns: {servers: [(.dns.servers // [])[] | select(has("detour") | not)]},
         endpoints: (.endpoints // []),
         outbounds: ([(.outbounds // [])[] | select((.tag // "") as $t | .server != null and ($t == "vpn" or ($t | startswith("m-")) or ($t | startswith("x-"))))]
                     + [{type: "direct", tag: "direct"}]),
         route: ({final: "direct"} + (if .route.default_domain_resolver then {default_domain_resolver: .route.default_domain_resolver} else {} end))}' \
        "$SINGBOX_CONFIG" > "$t" 2>/dev/null || { rm -f "$t"; return 1; }
    while ! singbox_check_raw "$t"; do
        # "outbound[3]" from the start-up, "outbounds[3].server_port" from the reading
        kind=$(printf '%s' "$CFG_ERR" | sed -n 's/.*\(outbound\|endpoint\)s\{0,1\}\[\([0-9][0-9]*\)\].*/\1s/p')
        idx=$(printf '%s' "$CFG_ERR" | sed -n 's/.*\(outbound\|endpoint\)s\{0,1\}\[\([0-9][0-9]*\)\].*/\2/p')
        [ -n "$kind" ] && [ -n "$idx" ] || { rm -f "$t"; return 1; }
        tag=$(jq -r --arg k "$kind" --argjson i "$idx" '.[$k][$i].tag // empty' "$t" 2>/dev/null)
        case "$tag" in
            m-*) id="${tag#m-}" ;;
            x-*) id="${tag#x-}" ;;
            vpn) id="${CFG_VPN_ID:-$(get_active_config)}" ;;
            *) rm -f "$t"; return 1 ;;
        esac
        why=$(printf '%s' "$CFG_ERR" | sed 's/^.*\(outbound\|endpoint\)s\{0,1\}\[[0-9]*\][:.] *//')
        singbox_skip_add "$id" "$why"
        n=$((n + 1))
        if [ "$tag" = vpn ] || [ $n -ge $CFG_MAX_BAD ]; then CFG_ERR="$why"; rm -f "$t"; return 1; fi
        jq --arg k "$kind" --argjson i "$idx" 'del(.[$k][$i])' "$t" > "$t.new" 2>/dev/null && [ -s "$t.new" ] && mv "$t.new" "$t" \
            || { rm -f "$t" "$t.new"; return 1; }
    done
    rm -f "$t"
    CFG_ERR="$why"
    [ $n -gt 0 ]
}

# The error for the panel after a refused config: "errors.serverRejected|<reason>", or the
# given key when the reason is not known. No quotes or backslashes: json_error does not escape
singbox_reject_error() {
    [ -n "$CFG_ERR" ] || { echo "$1"; return; }
    echo "errors.serverRejected|$(printf '%s' "$CFG_ERR" | tr -d '"\\' | tr '\n\t' '  ')"
}

# A skipped server is tried again when what sing-box gets from it changes, or sing-box itself
singbox_skip_hash() {
    generate_outbound_json "$VPN_CONFIGS_DIR/$1.json" h 2>/dev/null | md5sum | cut -d' ' -f1
}

singbox_skip_add() {
    local cur='{}' tmp="$SKIPPED_SERVERS.tmp"
    CFG_ERR="$2"
    [ -s "$SKIPPED_SERVERS" ] && jq -e 'type == "object"' "$SKIPPED_SERVERS" >/dev/null 2>&1 && cur=$(cat "$SKIPPED_SERVERS")
    printf '%s' "$cur" | jq -c --arg i "$1" --arg r "$2" --arg h "$(singbox_skip_hash "$1")" --arg e "$(singbox_engine_stamp)" --argjson t "$(date +%s)" \
        '.[$i] = {reason: $r, hash: $h, engine: $e, time: $t}' > "$tmp" 2>/dev/null && [ -s "$tmp" ] && mv "$tmp" "$SKIPPED_SERVERS" || rm -f "$tmp"
    log_action "SERVER_SKIPPED" "sing-box does not accept server $1 ($(jq -r '.name // ""' "$VPN_CONFIGS_DIR/$1.json" 2>/dev/null)): $2"
}

# Ids of the skipped servers, one per line: "valid" — nothing about them has changed,
# "stale" — changed or deleted. Costs nothing while the list is empty
singbox_skipped_list() {
    [ -s "$SKIPPED_SERVERS" ] || return 0
    local eng=$(singbox_engine_stamp) id h e st
    jq -r 'to_entries[] | .key + " " + .value.hash + " " + .value.engine' "$SKIPPED_SERVERS" 2>/dev/null | while read -r id h e; do
        st=stale
        [ -f "$VPN_CONFIGS_DIR/$id.json" ] && [ "$e" = "$eng" ] && [ "$h" = "$(singbox_skip_hash "$id")" ] && st=valid
        [ "$st" = "$1" ] && echo "$id"
    done
    return 0
}
singbox_skipped_ids() { singbox_skipped_list valid; }
singbox_skipped_stale() { singbox_skipped_list stale; }

# {"<id>": "<reason>"} for the panel
singbox_skipped_json() {
    [ -s "$SKIPPED_SERVERS" ] || { echo '{}'; return; }
    singbox_skipped_ids | jq -R . | jq -cs --slurpfile s "$SKIPPED_SERVERS" 'map({key: ., value: $s[0][.].reason}) | from_entries' 2>/dev/null || echo '{}'
}

# After a config was accepted: the ones that changed or left are off the list
singbox_skipped_prune() {
    local gone tmp="$SKIPPED_SERVERS.tmp"
    gone=$(singbox_skipped_stale)
    [ -n "$gone" ] || return 0
    jq -c --arg g "$gone" '($g | split("\n")) as $g | with_entries(select(.key as $k | $g | index($k) | not))' "$SKIPPED_SERVERS" > "$tmp" 2>/dev/null \
        && [ -s "$tmp" ] && mv "$tmp" "$SKIPPED_SERVERS" || rm -f "$tmp"
    [ "$(cat "$SKIPPED_SERVERS" 2>/dev/null)" = "{}" ] && rm -f "$SKIPPED_SERVERS"
    return 0
}

# Before sing-box is started on config.json (S99sing-box). 0 — accepted, as it is or after
# leaving out bad servers; 1 — refused, the last accepted config is back in its place;
# 2 — refused and there is nothing to go back to. Never starts or stops anything itself
singbox_config_gate() {
    local prev="$CFG_DIR/config.back.json" why
    singbox_config_ok && return 0
    why="$CFG_ERR"
    singbox_txn true && return 0
    log_error "sing-box does not accept config.json: ${CFG_ERR:-$why}" sing-box
    [ -s "$CFG_GOOD" ] && gzip -dc "$CFG_GOOD" > "$prev" 2>/dev/null && [ -s "$prev" ] && singbox_check_raw "$prev" || { rm -f "$prev"; return 2; }
    cat "$prev" > "$SINGBOX_CONFIG.new" && chmod 644 "$SINGBOX_CONFIG.new" && mv "$SINGBOX_CONFIG.new" "$SINGBOX_CONFIG"
    rm -f "$prev"
    log_error "The last accepted sing-box config is put back" sing-box
    return 1
}

# Port lighttpd serves the panel on
panel_port() {
    local p=$(grep -oE 'server\.port[[:space:]]*=[[:space:]]*[0-9]+' /opt/etc/lighttpd/conf.d/00-vpn-manager-base.conf 2>/dev/null | grep -oE '[0-9]+$' | head -1)
    echo "${p:-8001}"
}

# Home segments from the segments cache, one per line: "bridge network/prefix router_ip".
# The cache keeps the router address with the prefix (192.168.1.1/24): the network is
# computed here. The format is checked in awk, not jq: the router's jq is built without
# regular expressions (test/match fail there).
vpn_lan_segments() {
    jq -r '.segments[]? | "\(.bridge // "") \(.subnet // "")"' "$VPN_MANAGER_HOME/segments_cache.json" 2>/dev/null |
    awk 'NF == 2 && $1 ~ /^[a-z0-9]+$/ && $2 ~ /^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+\/[0-9]+$/ {
        split($2, a, "/"); split(a[1], o, ".")
        bits = a[2] + 0
        if (bits < 8 || bits > 32) next
        ip = ((o[1] * 256 + o[2]) * 256 + o[3]) * 256 + o[4]
        size = 2 ^ (32 - bits)
        net = ip - (ip % size)
        printf "%s %d.%d.%d.%d/%d %s\n", $1, int(net / 16777216) % 256, int(net / 65536) % 256, int(net / 256) % 256, net % 256, bits, a[1]
    }'
}

# Rules for ss-server-in, placed before its policy rules (none while access is off:
# the config is then exactly as before B8):
#   both  - the panel: its name, its spare address and the router's own addresses on the
#           panel port go to 127.0.0.1 through a loopback-bound outbound. The router
#           cannot reach its own address through a bridge (a socket bound to br0 gets no
#           answer from it, checked 14.09); lighttpd lets 127.x in (99-vpn-manager.conf)
#   panel - the rest of the home segments and the router's loopback are refused at once
#   lan   - the home segments go to their bridges; the router's loopback is refused.
#           The router's other ports stay unreachable over the VPN, as before B8 (the
#           owner's decision: B8 does not open or close them)
# Other private addresses (a modem behind the internet port) keep following the policy.
# The outbounds these rules name (direct-lan-lo, direct-lan-<bridge>) are derived from
# the rules by the two rebuilds, so the two can never disagree.
# The name (home.arpa, RFC 8375, the zone for home networks) reaches the router with
# clients that pass the site name on (Shadowrocket; over plain HTTP sing-box also reads
# it from the request). The spare address is public, so every client sends it into the
# tunnel; only its panel port is taken, and for VPN-server clients only. Many VPN
# clients send private addresses to the phone's own network instead of the tunnel.
# Home devices get the same name from dnsmasq (update_panel_name_dns).
VPN_PANEL_NAME="panel.home.arpa"
VPN_PANEL_IP="1.1.1.1"
vpn_lan_rules_json() {
    local mode=$(vpn_lan_access) port=$(panel_port)
    if [ "$mode" = off ]; then
        echo '[]'
        return
    fi
    local segs=$(vpn_lan_segments)
    local to_panel='"action":"route","outbound":"direct-lan-lo","override_address":"127.0.0.1"'
    {
        printf '{"inbound":["ss-server-in","ss-server-reality-in","ss-server-tls-in","ss-server-xhttp-in"],"domain":["%s"],"port":[%s],%s}\n' "$VPN_PANEL_NAME" "$port" "$to_panel"
        printf '{"inbound":["ss-server-in","ss-server-reality-in","ss-server-tls-in","ss-server-xhttp-in"],"ip_cidr":["%s/32"],"port":[%s],%s}\n' "$VPN_PANEL_IP" "$port" "$to_panel"
        # The router's own addresses, panel port
        echo "$segs" | awk 'NF {print $3 "/32"}' |
            jq -R -s -c --argjson port "$port" 'split("\n") | map(select(length > 0))
                | if length > 0 then {inbound: ["ss-server-in","ss-server-reality-in","ss-server-tls-in","ss-server-xhttp-in"], ip_cidr: ., port: [$port], action: "route", outbound: "direct-lan-lo", override_address: "127.0.0.1"} else empty end'
        if [ "$mode" = lan ]; then
            echo "$segs" | while read -r br net ip; do
                [ -n "$br" ] || continue
                printf '{"inbound":["ss-server-in","ss-server-reality-in","ss-server-tls-in","ss-server-xhttp-in"],"ip_cidr":["%s"],"outbound":"direct-lan-%s"}\n' "$net" "$br"
            done
        fi
        if [ "$mode" = panel ]; then
            echo "$segs" | awk 'NF {print $2}' |
                jq -R -s -c 'split("\n") | map(select(length > 0)) + ["127.0.0.0/8"] | {inbound: ["ss-server-in","ss-server-reality-in","ss-server-tls-in","ss-server-xhttp-in"], ip_cidr: ., action: "reject"}'
        else
            echo '{"inbound":["ss-server-in","ss-server-reality-in","ss-server-tls-in","ss-server-xhttp-in"],"ip_cidr":["127.0.0.0/8"],"action":"reject"}'
        fi
    } | jq -s -c '.'
}

# The panel name for home devices (B8; does not depend on the VPN access setting):
# dnsmasq answers with the router's address in the segment the query came from.
# The file is rewritten, and dnsmasq restarted, only when it changed.
PANEL_NAME_CONF="${PANEL_NAME_CONF:-/opt/etc/dnsmasq.d/panel-name.conf}"
update_panel_name_dns() {
    local segs=$(vpn_lan_segments)
    # Segments not known yet: leave the file as it is
    [ -n "$segs" ] || return 0
    # A leading dot: dnsmasq skips such files in conf-dir, should it restart meanwhile
    local tmp="$(dirname "$PANEL_NAME_CONF")/.$(basename "$PANEL_NAME_CONF").tmp.$$"
    mkdir -p "$(dirname "$PANEL_NAME_CONF")" 2>/dev/null
    if ! {
        echo "# VPN Manager (B8): $VPN_PANEL_NAME -> the router, in the segment of the asking device"
        echo "localise-queries"
        echo "$segs" | awk -v n="$VPN_PANEL_NAME" 'NF {print "interface-name=" n "," $1 "/4"}'
    } > "$tmp" 2>/dev/null; then
        rm -f "$tmp"
        return 1
    fi
    if cmp -s "$tmp" "$PANEL_NAME_CONF"; then
        rm -f "$tmp"
        return 0
    fi
    mv "$tmp" "$PANEL_NAME_CONF" && dnsmasq_restart
}

# Generate routing rules for VPN clients (ss-server-in)
# These rules duplicate iptables/ipset logic for local clients
# Supports 4 lists: vpn-domains.txt, vpn-domains-udp.txt, vpn-subnets.txt, vpn-subnets-udp.txt
# Parameters:
#   $1 - vpn_tag (outbound name for VPN, default "vpn")
#   $2 - policy (direct/split/fullvpn, default "split")
generate_policy_route_rules() {
    local vpn_tag="$1"
    local policy="$2"
    local inbound="${3:-ss-server-in}"
    # VPN-server clients come in over WebSocket, Reality, TLS and xhttp (B37)
    local inb_list="\"$inbound\""
    [ "$inbound" = "ss-server-in" ] && inb_list='"ss-server-in","ss-server-reality-in","ss-server-tls-in","ss-server-xhttp-in"'
    [ -z "$vpn_tag" ] && vpn_tag="vpn"
    [ -z "$policy" ] && policy="split"
    
    local rules="["
    local has_rules=0
    
    case "$policy" in
        direct)
            # All traffic of the inbound -> direct (VPN not used)
            rules="$rules
  {
    \"inbound\": [$inb_list],
    \"network\": [\"tcp\", \"udp\"],
    \"outbound\": \"direct\"
  }"
            has_rules=1
            ;;
        fullvpn)
            # All traffic of the inbound -> VPN
            rules="$rules
  {
    \"inbound\": [$inb_list],
    \"network\": [\"tcp\", \"udp\"],
    \"outbound\": \"$vpn_tag\"
  }"
            has_rules=1
            ;;
        split|vpnprimary|*)
            # Direct primary (split): only the lists of its set go via VPN.
            # VPN primary: the same set still goes via VPN first (a specific site there
            # wins over a whole zone in the direct set), then the direct set goes
            # direct, then everything else via VPN.
            local via_set=$(list_binding split)

            # TCP+UDP lists (all traffic via VPN)
            local domain_suffixes=$(list_set_json "$via_set" dom)
            local ip_cidrs=$(list_set_json "$via_set" sub)

            # UDP-only lists (only UDP via VPN)
            local domain_suffixes_udp=$(list_set_json "$via_set" dom_udp)
            local ip_cidrs_udp=$(list_set_json "$via_set" sub_udp)

            # Rule 1: TCP+UDP domains -> VPN
            if [ "$domain_suffixes" != "[]" ]; then
                [ $has_rules -eq 1 ] && rules="$rules,"
                rules="$rules
  {
    \"inbound\": [$inb_list],
    \"domain_suffix\": $domain_suffixes,
    \"outbound\": \"$vpn_tag\"
  }"
                has_rules=1
            fi
            
            # Rule 2: TCP+UDP subnets -> VPN
            if [ "$ip_cidrs" != "[]" ]; then
                [ $has_rules -eq 1 ] && rules="$rules,"
                rules="$rules
  {
    \"inbound\": [$inb_list],
    \"ip_cidr\": $ip_cidrs,
    \"outbound\": \"$vpn_tag\"
  }"
                has_rules=1
            fi
            
            # Rule 3: UDP-only domains -> VPN (UDP only)
            if [ "$domain_suffixes_udp" != "[]" ]; then
                [ $has_rules -eq 1 ] && rules="$rules,"
                rules="$rules
  {
    \"inbound\": [$inb_list],
    \"network\": [\"udp\"],
    \"domain_suffix\": $domain_suffixes_udp,
    \"outbound\": \"$vpn_tag\"
  }"
                has_rules=1
            fi
            
            # Rule 4: UDP-only subnets -> VPN (UDP only)
            if [ "$ip_cidrs_udp" != "[]" ]; then
                [ $has_rules -eq 1 ] && rules="$rules,"
                rules="$rules
  {
    \"inbound\": [$inb_list],
    \"network\": [\"udp\"],
    \"ip_cidr\": $ip_cidrs_udp,
    \"outbound\": \"$vpn_tag\"
  }"
                has_rules=1
            fi
            
            # Default for the rest: direct in Direct primary, VPN in VPN primary
            local rest_out="direct"
            if [ "$policy" = "vpnprimary" ]; then
                rest_out="$vpn_tag"
                local direct_set=$(list_binding vpnprimary)
                local d_dom=$(list_set_json "$direct_set" dom)
                local d_sub=$(list_set_json "$direct_set" sub)
                local d_dom_udp=$(list_set_json "$direct_set" dom_udp)
                local d_sub_udp=$(list_set_json "$direct_set" sub_udp)
                # Direct set -> direct; its UDP-only lists only for UDP (their TCP stays in VPN)
                local key list net
                for spec in "domain_suffix:$d_dom:" "ip_cidr:$d_sub:" "domain_suffix:$d_dom_udp:udp" "ip_cidr:$d_sub_udp:udp"; do
                    key=${spec%%:*}
                    net=${spec##*:}
                    list=${spec#*:}
                    list=${list%:*}
                    [ "$list" = "[]" ] && continue
                    [ $has_rules -eq 1 ] && rules="$rules,"
                    if [ -n "$net" ]; then
                        rules="$rules
  {
    \"inbound\": [$inb_list],
    \"network\": [\"udp\"],
    \"$key\": $list,
    \"outbound\": \"direct\"
  }"
                    else
                        rules="$rules
  {
    \"inbound\": [$inb_list],
    \"$key\": $list,
    \"outbound\": \"direct\"
  }"
                    fi
                    has_rules=1
                done
            fi

            # Rule 5: Everything else (always added for both split modes)
            [ $has_rules -eq 1 ] && rules="$rules,"
            rules="$rules
  {
    \"inbound\": [$inb_list],
    \"network\": [\"tcp\", \"udp\"],
    \"outbound\": \"$rest_out\"
  }"
            has_rules=1
            ;;
    esac
    
    rules="$rules
]"
    echo "$rules"
}

# =============================================================================
# B36: device policies. One local SOCKS inbound per routing policy; the firmware's
# "Proxy" connections point at them and its access policies bind devices by MAC,
# over cable and Wi-Fi alike (see scripts/keenetic-policies.sh).
# =============================================================================
DEVICE_POLICIES="fullvpn vpnprimary split direct"

# {"fullvpn":21081,...} — settings.json device_policy_ports over the defaults
device_policy_ports_json() {
    jq -c '{fullvpn: 21081, vpnprimary: 21082, split: 21083, direct: 21084} + (.device_policy_ports // {})' \
        "$SETTINGS_FILE" 2>/dev/null || echo '{"fullvpn":21081,"vpnprimary":21082,"split":21083,"direct":21084}'
}

device_policy_inbounds_json() {
    device_policy_ports_json | jq -c '[to_entries[] | {type: "socks", tag: ("policy-" + .key + "-in"),
        listen: "127.0.0.1", listen_port: .value}]'
}

# Route rules for the policy inbounds: sniff (the firmware hands over addresses, the
# site name comes from the connection itself), home addresses direct, then the same
# rules the segments of that policy get
device_policy_rules_json() {
    local vpn_tag="${1:-vpn}" p rules tags
    tags=$(for p in $DEVICE_POLICIES; do printf '"policy-%s-in",' "$p"; done)
    tags="[${tags%,}]"
    rules="[{\"inbound\": $tags, \"action\": \"sniff\"}, {\"inbound\": $tags, \"ip_is_private\": true, \"outbound\": \"direct\"}]"
    for p in $DEVICE_POLICIES; do
        rules=$(printf '%s' "$rules" | jq -c --argjson r "$(generate_policy_route_rules "$vpn_tag" "$p" "policy-$p-in")" '. + $r') || return 1
    done
    echo "$rules"
}

# VPN-server clients (ss-server-in) route by the vpn_server policy; the B8 rules for
# their access to the home network go first.
generate_vpnclient_route_rules() {
    local rules=$(generate_policy_route_rules "$1" "$2" ss-server-in)

    # QUIC from VPN-server clients is refused (Denis, 28.10). Inside the tunnel (VLESS over
    # WS/TLS/xhttp is TCP) it rides as UDP over TCP: a lost packet stalls both, and YouTube
    # crawled at ~2.5 Mbit/s on a phone while the router had ~100. Apps fall back to HTTPS
    # over TCP at once. By the sniffed protocol, not by port: WhatsApp calls also use UDP
    # 443 and are not QUIC. apply_via_rules lifts it above the per-entry rules.
    # settings.json "vpnserver_block_quic": false lets QUIC through again
    local quic='[{"inbound":["ss-server-in","ss-server-reality-in","ss-server-tls-in","ss-server-xhttp-in"],"protocol":"quic","action":"reject"}]'
    jq -e '.vpnserver_block_quic == false' "$SETTINGS_FILE" >/dev/null 2>&1 && quic='[]'

    # VPN-server clients send a name, not an address (VLESS carries the domain). sing-box
    # matches ip_cidr only against an address, so without a resolve step the subnet lists
    # never matched them. Home devices are not affected: they come with an address. Resolve
    # keeps the sniffed name, so the domain rules still match. Goes after the QUIC reject
    # (no lookup for a refused connection); apply_via_rules lifts it with that reject.
    # settings.json "vpnserver_resolve": false turns it off
    local resolve='[{"inbound":["ss-server-in","ss-server-reality-in","ss-server-tls-in","ss-server-xhttp-in"],"action":"resolve"}]'
    jq -e '.vpnserver_resolve == false' "$SETTINGS_FILE" >/dev/null 2>&1 && resolve='[]'

    # B8 rules go first: they take private addresses only, the policy keeps the rest.
    # If they cannot be built the policy rules go out alone, as before.
    local merged=$(printf '%s' "$rules" | jq -c --argjson lan "$(vpn_lan_rules_json)" --argjson quic "$quic" --argjson resolve "$resolve" '$lan + $quic + $resolve + .' 2>/dev/null)
    if [ -n "$merged" ]; then
        echo "$merged"
    else
        echo "$rules"
    fi
}

# Update dnsmasq with domains for ipset
update_dnsmasq_domains() {
    local domains_file="$1"
    [ -z "$domains_file" ] && domains_file="$DOMAINS_FILE"
    
    if [ ! -f "$domains_file" ]; then
        return 1
    fi
    
    mkdir -p "$(dirname "$DNSMASQ_VPN_DOMAINS")"
    
    # Convert domains to dnsmasq ipset format
    > "$DNSMASQ_VPN_DOMAINS"
    
    while IFS= read -r line; do
        # Remove comments and whitespace
        line=$(echo "$line" | sed 's/#.*//' | tr -d '[:space:]')
        [ -z "$line" ] && continue
        
        # Remove wildcard prefix if exists (dnsmasq matches subdomains itself)
        line=$(echo "$line" | sed 's/^\*\.//')
        line=$(echo "$line" | sed 's/^\*//')
        
        [ -n "$line" ] && echo "ipset=/$line/vpn_domains" >> "$DNSMASQ_VPN_DOMAINS"
    done < "$domains_file"
    
    return 0
}

# Update VPN client routing rules in sing-box config
# Called when vpn-domains.txt, vpn-subnets.txt or VPN server policy changes
# Parameters:
#   $1 - policy (optional, if not specified - read from routing_policies.json)
# =============================================================================
# B44 stage 2: an entry of the VPN lists through a chosen server
# =============================================================================
# list-overrides.json "via": {"<domain or subnet>": "<config id>" | "g:<group name>"},
# "groups": {"<name>": [<config id>…]} — dedicated groups (stage 3). Per chosen server:
#   x-<id>   its own connection (built from the config file, like any server); a server
#            the shared group runs is used as its m-<id> instead
#   via-<id> selector [x-<id>, vpn]: multi-health.sh checks x-<id> every minute and
#            switches it to the group's way (main / fastest) while the server is down,
#            back to the server when it answers again — through the Clash API, no restart.
#            (A fallback group reacts only after a connection hangs for its full timeout.)
#   vg-gN    a dedicated group: urltest of its servers (only those, never the shared
#            group's); via-gN = selector [vg-gN, vpn], the same check moves it to the
#            shared group only while none of its servers answers. Its servers leave the
#            shared group (multi_effective), so it never switches to them
#   vp-gN    several servers by priority (B65), via "p:<id1>,<id2>,…" in the owner's order:
#            selector [#1, #2, …] in the place of vg-gN, multi-health.sh keeps it on the
#            first server that answers. The prefix keeps it apart from "<id1>,<id2>" (the
#            fastest, ids sorted); two orders of the same servers are two sets
# Rules "entry → via-<id>" come right after the sniff rules, for every inbound that sends
# list traffic to the VPN: home devices (tun-in, so it gets a sniff too), the VPN server
# and the device policies except Direct. Rebuilt from scratch on every call, removed
# completely when nothing is chosen.
LIST_OVERRIDES="$VPN_MANAGER_HOME/list-overrides.json"

# Config id → the entries of the table that go through it: one server, several ("a,b") or a
# named group of 3.1.0–3.1.2; switched-off entries left out. {"<id>": ["youtube.com", …]}
domain_servers_json() {
    [ -s "$LIST_OVERRIDES" ] || { echo '{}'; return; }
    jq -c '([(.off // [])[] | strings | ltrimstr("*.") | ltrimstr("*")]) as $off
        | (.groups // {}) as $g
        | [(.via // {}) | to_entries[] | select(.value | type == "string" and . != "")
           | select(.key | ltrimstr("*.") | ltrimstr("*") | . as $k | $off | index($k) | not)
           | .key as $e
           | (if (.value | startswith("g:")) then ($g[.value | ltrimstr("g:")] // []) else (.value | ltrimstr("p:") | split(",")) end)[]
           | {id: ., e: $e}]
        | group_by(.id) | map({key: .[0].id, value: (map(.e) | unique)}) | from_entries' "$LIST_OVERRIDES" 2>/dev/null || echo '{}'
}

# true — some entry goes through a set of servers that is compared by speed ("the fastest of",
# "equal") and has no switch threshold of its own: the common threshold works for it
tolerance_for_sites() {
    jq -e '([(.off // [])[] | strings | ltrimstr("*.") | ltrimstr("*")]) as $off
        | . as $ov | [(.via // {}) | to_entries[] | select(.value | type == "string" and . != "")
           | (.key | ltrimstr("*.") | ltrimstr("*")) as $k | select($off | index($k) | not)
           | .value as $s | select(($ov.tolerance // {})[$s] == null)
           | (if ($s | startswith("g:")) then (($ov.groups // {})[$s | ltrimstr("g:")] // []) else ($s | split(",")) end | length) as $n
           | select((($ov.mode // {})[$k] // ($ov.mode // {})[.key]) == "equal" or ($n > 1 and ($s | startswith("p:") | not)))]
        | length > 0' "$LIST_OVERRIDES" >/dev/null 2>&1 && echo true || echo false
}

# Servers kept out of the shared group (JSON array of config ids): the ones whose role is
# "only for chosen domains" ("reserved", set on the servers tab), and the servers of the
# named dedicated groups of 3.1.0–3.1.2 some entry still goes through
dedicated_ids() {
    [ -s "$LIST_OVERRIDES" ] || { echo '[]'; return; }
    jq -c '([(.off // [])[] | strings | ltrimstr("*.") | ltrimstr("*")]) as $off
        | ((.via // {}) | with_entries(select(.key | ltrimstr("*.") | ltrimstr("*") | . as $k | $off | index($k) | not))
           | [.[] | strings | select(startswith("g:")) | ltrimstr("g:")] | unique) as $used
        | ([(.reserved // [])[] | strings]
           + [(.groups // {}) | to_entries[] | select(.key as $k | $used | index($k)) | (.value // [])[] | strings]) | unique' \
        "$LIST_OVERRIDES" 2>/dev/null || echo '[]'
}

apply_via_rules() { singbox_txn _apply_via_rules; }
_apply_via_rules() {
    [ -f "$SINGBOX_CONFIG" ] || return 1
    local ov='{}'
    [ -s "$LIST_OVERRIDES" ] && ov=$(jq -c '([(.off // [])[] | strings | ltrimstr("*.") | ltrimstr("*")]) as $off
                                            | ((.via // {}) | with_entries(select((.value | type) == "string" and .value != ""
                                                       and (.key | ltrimstr("*.") | ltrimstr("*") | . as $k | $off | index($k) | not)))) as $via
                                            # "id1,id2,…": the fastest of these servers — an unnamed group "~id1,id2"
                                            # "p:id1,id2,…": these servers by priority (B65) — "~p:id1,id2"
                                            | def isset: startswith("p:") or (contains(",") and (startswith("g:") | not));
                                              ([$via[] | select(isset)] | unique) as $sets
                                            | {via: ($via | map_values(if isset then "g:~" + . else . end)),
                                               groups: (((.groups // {}) | with_entries(select((.value | type) == "array")))
                                                        + (reduce $sets[] as $x ({}; . + {("~" + $x): ($x | ltrimstr("p:") | split(","))}))),
                                               off: [(.off // [])[] | strings],
                                               reserved: [(.reserved // [])[] | strings],
                                               mode: ((.mode // {}) | with_entries(select(.value == "strict" or .value == "equal"))),
                                               tolerance: ((.tolerance // {}) | with_entries(select(.value | type == "number")))}' "$LIST_OVERRIDES" 2>/dev/null)
    [ -n "$ov" ] || ov='{}'
    # dedicated groups in use get a short tag by name order: g1, g2…
    local gmap
    gmap=$(printf '%s' "$ov" | jq -c '((.via // {}) | [.[] | select(startswith("g:")) | ltrimstr("g:")] | unique) as $used
        | [(.groups // {}) | keys[] | select(. as $k | $used | index($k))] | to_entries | map({key: .value, value: ("g" + ((.key + 1) | tostring))}) | from_entries')
    [ -n "$gmap" ] || gmap='{}'
    # servers needed: chosen directly, or members of a dedicated group in use. A server the
    # shared group already runs (m-<id>) is used as it is: the same WireGuard key twice in
    # one config would fight over the tunnel
    local have items="[]" id out
    have=$(jq -c '[((.outbounds // []) + (.endpoints // []))[].tag // empty | select(startswith("m-")) | ltrimstr("m-")]' "$SINGBOX_CONFIG" 2>/dev/null)
    [ -n "$have" ] || have='[]'
    # one-server mode: the active server runs as "vpn"
    local single=""
    if ! multi_is_on && [ -s "$ACTIVE_CONFIG" ]; then
        single=$(cat "$ACTIVE_CONFIG" 2>/dev/null)
        jq -e '[((.outbounds // []) + (.endpoints // []))[].tag] | index("vpn")' "$SINGBOX_CONFIG" >/dev/null 2>&1 || single=""
    fi
    # servers "only for chosen domains" are always built: their connection is kept ready
    # and the panel can check them. One that sing-box refuses is left out as if its file were
    # gone: the set goes on with the others, and a strict one with none left stays closed (B67)
    local skip=$(singbox_skipped_ids)
    for id in $(printf '%s' "$ov" | jq -r --argjson gm "$gmap" '([(.via // {})[] | select(startswith("g:") | not)]
                + [(.groups // {}) | to_entries[] | select(.key as $k | $gm | has($k)) | .value[]]
                + (.reserved // [])) | unique | .[]'); do
        printf '%s' "$have" | jq -e --arg i "$id" 'index($i)' >/dev/null 2>&1 && continue
        [ "$id" = "$single" ] && continue
        [ -f "$VPN_CONFIGS_DIR/$id.json" ] || continue
        [ -n "$skip" ] && printf '%s\n' "$skip" | grep -qxF "$id" && continue
        out=$(group_server_json "$id" "x-$id")
        [ -n "$out" ] || { singbox_skip_add "$id" "incomplete server data"; continue; }
        items=$(printf '%s' "$items" | jq -c --argjson o "$out" '. + [$o]')
    done
    local tmp="/tmp/singbox_via.$$.json"
    jq --argjson ov "$ov" --argjson gm "$gmap" --argjson items "$items" --argjson have "$have" --arg single "$single" --argjson tol "$MULTI_TOLERANCE" \
       --arg iv "${MULTI_INTERVAL}m" --arg idle "$(multi_idle_timeout)" '
        def isvia: (.tag // "") | (startswith("x-") or startswith("via-") or startswith("vg-") or startswith("vge-") or startswith("vp-"));
        # the router jq has no regex: a subnet is digits, dots and a slash, or has a colon
        def isnet: contains(":") or (explode | all(. == 46 or . == 47 or (. >= 48 and . <= 57)));
        def bare: ltrimstr("*.") | ltrimstr("*");
        # config id → its outbound tag: m-<id> from the shared group, or our own x-<id>
        ((reduce $have[] as $h ({}; . + {($h): ("m-" + $h)}))
         + (if $single != "" then {($single): "vpn"} else {} end)
         + (reduce $items[] as $o ({}; . + {($o.tag | ltrimstr("x-")): $o.tag}))) as $tagof
        | ($ov.off // [] | map(bare)) as $off
        | (.route.final // "vpn") as $group
        # dedicated groups: their built members (a group left with none is dropped)
        | ([($ov.groups // {}) | to_entries[] | select(.key as $k | $gm | has($k))
            | {name: .key, tag: $gm[.key], members: [.value[] | select(. as $m | $tagof | has($m))],
               prio: (.key | startswith("~p:"))} | select(.members | length > 0)]) as $groups
        # the outbound an entry goes to: via-<id> (one server) or via-<g> (dedicated group);
        # an entry switched off is not in the lists, so it has no way of its own either
        # the shared server for an entry with its own connection (column «Общий сервер»):
        #   fallback (default) — via-<t>   selector [own, vpn], multi-health.sh moves it to vpn
        #                                  while own does not answer
        #   strict             — via-s-<t> selector [own]: only the chosen servers, never vpn (B45)
        #   equal              — via-e-<t> selector [vge-<t>]: urltest of the chosen servers and
        #                                  vpn together, the fastest wins (B46)
        | ([$groups[].tag]) as $gtags
        | ([$groups[] | select(.prio) | .tag]) as $ptags
        | ([($ov.via // {}) | to_entries[] | select(.key | bare | . as $k | $off | index($k) | not)
            | (($ov.mode // {})[.key | bare] // ($ov.mode // {})[.key] // "fallback") as $m
            | (if $m == "strict" then "via-s-" elif $m == "equal" then "via-e-" else "via-" end) as $pre
            | (if (.value | startswith("g:")) then (.value | ltrimstr("g:")) as $n | ([$groups[] | select(.name == $n) | .tag] | first)
               elif (.value as $v | $tagof | has($v)) then .value
               else null end) as $t
            | (if $t then {entry: (.key | bare), out: ($pre + $t)}
               # none of the chosen servers exists any more. "Never the shared server" keeps its
               # word: the entry stays closed (owner, 30.12), whatever the choice was — one server,
               # the fastest of several, by priority, a named group. Otherwise it goes automatically
               elif $m == "strict" then {entry: (.key | bare), out: "via-s-none"}
               else empty end)]
           | group_by(.out) | map({out: .[0].out, list: (map(.entry) | unique)})) as $per
        | ([$per[].out]) as $outs
        # the switch threshold of a set (B47): set in the panel per choice, else the common one
        | (reduce $groups[] as $g ({}; . + {($g.tag): ($g.name | if startswith("~") then ltrimstr("~") else "g:" + . end)})) as $gkey
        | def tolof($t): (($ov.tolerance // {})[$gkey[$t] // $t] // $tol);
          def tpart: if startswith("via-s-") then ltrimstr("via-s-") elif startswith("via-e-") then ltrimstr("via-e-") else ltrimstr("via-") end;
          def own($t): if ($ptags | index($t)) then "vp-" + $t elif ($gtags | index($t)) then "vg-" + $t else $tagof[$t] end;
          ([$outs[] | select(startswith("via-e-") | not) | tpart | select(. as $t | ($gtags - $ptags) | index($t))] | unique) as $vgused
        | ([(.inbounds // [])[].tag] | map(select(. == "tun-in" or startswith("ss-server-") or (startswith("policy-") and . != "policy-direct-in")))) as $ins
        | .endpoints = ([(.endpoints // [])[] | select(isvia | not)] + [$items[] | select(.type == "wireguard")])
        | (if (.endpoints | length) == 0 then del(.endpoints) else . end)
        | .outbounds = ([(.outbounds // [])[] | select(isvia | not)]
                        + [$items[] | select(.type != "wireguard")]
                        # a dedicated group: the fastest of its servers
                        + [$groups[] | select(.tag as $t | $vgused | index($t)) | {type: "urltest", tag: ("vg-" + .tag), outbounds: [.members[] | $tagof[.]],
                            url: "https://www.gstatic.com/generate_204", interval: $iv, tolerance: tolof(.tag), idle_timeout: $idle}]
                        # by priority: the order of the owner, #1 first. In "equal" mode it is
                        # one runner of the race: the server whose turn it is
                        + [$groups[] | select(.prio) | {type: "selector", tag: ("vp-" + .tag), outbounds: [.members[] | $tagof[.]], default: $tagof[.members[0]]}]
                        # nothing listens there: connections are refused at once
                        + (if ($outs | index("via-s-none")) then [{type: "socks", tag: "x-none", server: "127.0.0.1", server_port: 9}] else [] end)
                        # "equal": the chosen servers and the main way in one race
                        + [$outs[] | select(startswith("via-e-")) | tpart as $t
                           | {type: "urltest", tag: ("vge-" + $t),
                              outbounds: ((if ($ptags | index($t)) then ["vp-" + $t] elif ($gtags | index($t)) then [$groups[] | select(.tag == $t) | .members[] | $tagof[.]] else [$tagof[$t]] end) + [$group] | unique),
                              url: "https://www.gstatic.com/generate_204", interval: $iv, tolerance: tolof($t), idle_timeout: $idle}]
                        # the entry way. fallback: own first, multi-health.sh switches it to the
                        # shared group while own does not answer; strict: own only; equal: the race
                        + [$outs[] | tpart as $t
                           | if . == "via-s-none" then {type: "selector", tag: ., outbounds: ["x-none"], default: "x-none"}
                             elif startswith("via-s-") then {type: "selector", tag: ., outbounds: [own($t)], default: own($t)}
                             elif startswith("via-e-") then {type: "selector", tag: ., outbounds: ["vge-" + $t], default: ("vge-" + $t)}
                             else {type: "selector", tag: ., outbounds: (if own($t) == $group then [$group] else [own($t), $group] end), default: own($t)} end])
        | .route.rules = (
            [(.route.rules // [])[] | select(((.outbound // "") | startswith("via-") | not) and (.inbound != ["tun-in"] or .action != "sniff"))] as $all
            # the QUIC reject of the VPN server must come before the per-entry rules, or QUIC to a
            # domain with its own connection (YouTube) would slip past it
            | [$all[] | select((.action == "reject" and .protocol == "quic")
                               or (.action == "resolve" and ((.inbound // []) | index("ss-server-in"))))] as $quicr
            | [$all[] | select(((.action == "reject" and .protocol == "quic")
                                or (.action == "resolve" and ((.inbound // []) | index("ss-server-in")))) | not)] as $rest
            # after the last sniff of an inbound the rules cover: the device policies sniff
            # further down than home devices and the VPN server
            | ([$rest | to_entries[] | select(.value.action == "sniff" and ((.value.inbound // []) | any(. as $i | $ins | index($i)))) | .key] | max) as $last
            | (if $last == null then ($rest | map(.action == "sniff") | index(false) // ($rest | length)) else $last + 1 end) as $cut
            | (if ($per | length) > 0 then [{inbound: ["tun-in"], action: "sniff"}] else [] end)
              + $rest[:$cut]
              + $quicr
              + [$per[] | .out as $o
                  | ([.list[] | select(isnet | not)]) as $doms
                  | ([.list[] | select(isnet)]) as $nets
                  | (if ($doms | length) > 0 then {inbound: $ins, domain_suffix: $doms, outbound: $o} else empty end),
                    (if ($nets | length) > 0 then {inbound: $ins, ip_cidr: $nets, outbound: $o} else empty end)]
              + $rest[$cut:]
          )
    ' "$SINGBOX_CONFIG" > "$tmp" 2>/dev/null
    if [ -s "$tmp" ] && jq empty "$tmp" 2>/dev/null; then
        cat "$tmp" > "$SINGBOX_CONFIG"
        rm -f "$tmp"
        return 0
    fi
    rm -f "$tmp"
    log_action "VIA_RULES" "ERROR: could not build the per-entry connections"
    return 1
}

update_vpnclient_rules() { singbox_txn _update_vpnclient_rules "$@"; }
_update_vpnclient_rules() {
    if [ ! -f "$SINGBOX_CONFIG" ]; then
        log_action "VPNCLIENT_RULES" "sing-box config not found, skipping"
        return 1
    fi
    
    # Get current active VPN tag
    local vpn_tag="vpn"
    if [ -f "$ACTIVE_CONFIG" ]; then
        local active_id=$(cat "$ACTIVE_CONFIG")
        if [ -n "$active_id" ] && [ -f "$VPN_CONFIGS_DIR/${active_id}.json" ]; then
            vpn_tag="vpn"
        fi
    fi
    
    # Get VPN server policy
    local policy="$1"
    if [ -z "$policy" ]; then
        local routing_policies_file="$VPN_MANAGER_HOME/routing_policies.json"
        if [ -f "$routing_policies_file" ]; then
            policy=$(jq -r '.policies["vpn_server"] // "split"' "$routing_policies_file" 2>/dev/null)
        fi
        [ -z "$policy" ] && policy="split"
    fi
    
    log_action "VPNCLIENT_RULES" "Updating with policy: $policy"
    
    # Generate new rules based on policy
    local vpnclient_rules=$(generate_vpnclient_route_rules "$vpn_tag" "$policy")
    local policy_rules=$(device_policy_rules_json "$vpn_tag" 2>/dev/null); [ -n "$policy_rules" ] || policy_rules='[]'
    local policy_inbounds=$(device_policy_inbounds_json 2>/dev/null); [ -n "$policy_inbounds" ] || policy_inbounds='[]'
    
    if ! command -v jq >/dev/null 2>&1; then
        log_action "VPNCLIENT_RULES" "jq not available"
        return 1
    fi
    
    local tmp_config="/tmp/singbox_vpnclient_update.json"
    
    # Update route.rules and the direct-lan-* outbounds they use (B8), preserving the rest
    jq --argjson vpnclient_rules "$vpnclient_rules" \
       --argjson policy_rules "$policy_rules" --argjson policy_inbounds "$policy_inbounds" \
       '
       # direct-lan-* (B8): exactly the outbounds the new rules name
       ([$vpnclient_rules[]? | .outbound? // empty | select(type == "string" and startswith("direct-lan-"))] | unique
        | map({type: "direct", tag: ., bind_interface: ltrimstr("direct-lan-")})) as $lan_outbounds
       | .outbounds = ([(.outbounds // [])[] | select((.tag // "") | startswith("direct-lan-") | not)] + $lan_outbounds)
       | .inbounds = ([(.inbounds // [])[] | select((.tag // "") | startswith("policy-") | not)] + $policy_inbounds)
       | .route.rules = (
           # Remove old rules for ss-server-in, the policy inbounds and ip_is_private, then re-add.
           # health-check-in keeps its place: it is not one of these
           [(.route.rules // [])[] | select(.inbound != ["ss-server-in"] and .inbound != ["ss-server-in","ss-server-reality-in"] and .inbound != ["ss-server-in","ss-server-reality-in","ss-server-tls-in","ss-server-xhttp-in"] and .ip_is_private != true
               and ((.inbound // [""])[0] | tostring | startswith("policy-") | not))]
           + $policy_rules
           + (if $vpnclient_rules != [] then $vpnclient_rules else [] end)
           + [{"ip_is_private": true, "outbound": "direct"}]
         )
       ' \
       "$SINGBOX_CONFIG" > "$tmp_config"
    
    if [ -s "$tmp_config" ] && jq empty "$tmp_config" 2>/dev/null; then
        mv "$tmp_config" "$SINGBOX_CONFIG"
        chmod 644 "$SINGBOX_CONFIG"
        apply_via_rules
        log_action "VPNCLIENT_RULES" "Updated route rules for ss-server-in"
        # The home panel name follows the segments as well (B8)
        update_panel_name_dns
        return 0
    else
        rm -f "$tmp_config"
        log_action "VPNCLIENT_RULES" "ERROR: Failed to update route rules"
        return 1
    fi
}

# Restart sing-box
# ============================================
# sing-box log level (verbose mode)
# ============================================

SINGBOX_VERBOSE_FLAG="/tmp/singbox-verbose-until"

# Unix time until which verbose logging is on, or 0 (flag is in RAM: a reboot ends it)
verbose_log_until() {
    local until=$(cat "$SINGBOX_VERBOSE_FLAG" 2>/dev/null)
    case "$until" in
        ''|*[!0-9]*) echo 0; return ;;
    esac
    if [ "$until" -gt "$(date +%s)" ]; then echo "$until"; else echo 0; fi
}

# "info" (every connection) while verbose mode is on, otherwise "warn"
singbox_log_level() {
    if [ "$(verbose_log_until)" -gt 0 ]; then echo info; else echo warn; fi
}

# Put a log level into the sing-box config; restarts sing-box if it runs and the
# level actually changed.
singbox_set_log_level() {
    local level="$1"
    [ -f "$SINGBOX_CONFIG" ] || return 1
    [ "$(jq -r '.log.level // empty' "$SINGBOX_CONFIG" 2>/dev/null)" = "$level" ] && return 0
    singbox_txn _singbox_put_log_level "$level" || return 1
    log_action "SINGBOX_LOG_LEVEL" "sing-box log level: $level"
    check_singbox_running && singbox_restart
    return 0
}

_singbox_put_log_level() {
    local level="$1" tmp="/tmp/singbox_config_loglevel.json"
    if jq --arg l "$level" '.log = ((.log // {}) + {level: $l, timestamp: true})' "$SINGBOX_CONFIG" > "$tmp" 2>/dev/null \
        && [ -s "$tmp" ] && jq empty "$tmp" 2>/dev/null; then
        mv "$tmp" "$SINGBOX_CONFIG"
        chmod 644 "$SINGBOX_CONFIG"
    else
        rm -f "$tmp"
        return 1
    fi
}

singbox_restart() {
    # B77: turned off by the owner: the config is saved and waits, that is not a failure
    vpn_is_off && return 0
    # Remove stop flag (for wrapper with auto-restart)
    rm -f /opt/var/run/sing-box.stopped
    if [ -x "$SINGBOX_INIT" ]; then
        "$SINGBOX_INIT" restart >/dev/null 2>&1
        return $?
    fi
    return 1
}

# Restart iptables rules for sing-box
singbox_rules_restart() {
    if [ -x "$SINGBOX_RULES_INIT" ]; then
        "$SINGBOX_RULES_INIT" restart >/dev/null 2>&1
        return $?
    fi
    return 1
}

# Restart dnsmasq
dnsmasq_restart() {
    if [ -x /opt/etc/init.d/S56dnsmasq ]; then
        /opt/etc/init.d/S56dnsmasq restart >/dev/null 2>&1
    elif [ -x /opt/etc/init.d/S55dnsmasq ]; then
        /opt/etc/init.d/S55dnsmasq restart >/dev/null 2>&1
    fi
    return $?
}

# "Russia" list set (B1) is kept by its own script; a quiet no-op if it is not installed
DIRECT_LISTS_SCRIPT="$VPN_MANAGER_HOME/scripts/direct-lists.sh"
direct_lists() {
    [ -x "$DIRECT_LISTS_SCRIPT" ] || return 0
    "$DIRECT_LISTS_SCRIPT" "$@" >/dev/null 2>&1
}

# Get VPN status
get_vpn_status() {
    if check_singbox_running; then
        echo "running"
    else
        echo "stopped"
    fi
}

# Apply config in sing-box
apply_shadowsocks_config() {
    local config_file="$1"
    
    if [ ! -f "$config_file" ]; then
        return 1
    fi
    
    apply_singbox_outbound "$config_file" "vpn"
    return $?
}

# Domain validation
validate_domain() {
    local line="$1"
    
    # Empty string - OK
    [ -z "$line" ] && return 0
    
    # Comment - OK
    case "$line" in
        \#*) return 0 ;;
    esac
    
    # Wildcard domain: *domain.com or *.domain.com
    if echo "$line" | grep -qE '^\*\.?[a-zA-Z0-9]([a-zA-Z0-9.-]*[a-zA-Z0-9])?$'; then
        return 0
    fi
    
    # Regular domain: domain.com
    if echo "$line" | grep -qE '^[a-zA-Z0-9]([a-zA-Z0-9.-]*[a-zA-Z0-9])?$'; then
        return 0
    fi
    
    return 1
}

# ============================================
# Check VPN status
# ============================================

check_ss_running() {
    check_singbox_running
}

get_ss_pid() {
    get_singbox_pid
}

# Simple server availability check (ping)
check_server_ping() {
    local server="$1"
    local timeout="${2:-3}"
    
    ping -c 1 -W "$timeout" "$server" >/dev/null 2>&1
}

# ============================================
# FEAT-009: Active server migration when subscription updates
# ============================================

# Resolve hostname to IP
resolve_to_ip() {
    local host="$1"
    case "$host" in
        [0-9]*.[0-9]*.[0-9]*.[0-9]*) echo "$host"; return ;;
    esac
    nslookup "$host" 2>/dev/null | grep -A1 'Name:' | grep 'Address' | head -1 | awk '{print $NF}' 2>/dev/null
}

# Calculate IP distance (by matching octets, lower = closer)
ip_distance() {
    local ip1="$1"
    local ip2="$2"
    [ -z "$ip1" ] || [ -z "$ip2" ] && echo 999 && return
    
    local a1=$(echo "$ip1" | cut -d. -f1)
    local a2=$(echo "$ip2" | cut -d. -f1)
    local b1=$(echo "$ip1" | cut -d. -f2)
    local b2=$(echo "$ip2" | cut -d. -f2)
    local c1=$(echo "$ip1" | cut -d. -f3)
    local c2=$(echo "$ip2" | cut -d. -f3)
    
    [ "$a1" != "$a2" ] && echo 3 && return
    [ "$b1" != "$b2" ] && echo 2 && return
    [ "$c1" != "$c2" ] && echo 1 && return
    echo 0
}

# Test VPN server connectivity via sing-box outbound mechanism
test_server_connectivity() {
    local server_file="$1"
    local server=$(jq -r '.server' "$server_file" 2>/dev/null)
    local port=$(jq -r '.server_port' "$server_file" 2>/dev/null)
    
    [ -z "$server" ] || [ -z "$port" ] && return 1
    
    local test_hosts="8.8.8.8 4.2.2.2 1.1.1.1"
    for host in $test_hosts; do
        if curl -s --connect-timeout 5 --max-time 8 \
            --proxy "socks5h://127.0.0.1:9090" \
            "http://$host" >/dev/null 2>&1; then
            return 0
        fi
    done
    return 1
}

# Find similar server in subscription
# Priority: 1) name match, 2) server:port match, 3) nearest by IP with connectivity check, 4) first server
# Returns found server ID or empty string
find_similar_server() {
    local old_name="$1"
    local old_server="$2"
    local old_port="$3"
    local subscription_id="$4"
    
    local found_by_address=""
    local first_id=""
    local all_ids=""
    local all_servers=""
    
    for f in "$VPN_CONFIGS_DIR"/*.json; do
        [ -f "$f" ] || continue
        
        local sub_id=$(jq -r '.subscription_id // empty' "$f" 2>/dev/null)
        [ "$sub_id" != "$subscription_id" ] && continue
        
        local id=$(jq -r '.id' "$f" 2>/dev/null)
        local name=$(jq -r '.name' "$f" 2>/dev/null)
        local server=$(jq -r '.server' "$f" 2>/dev/null)
        local port=$(jq -r '.server_port' "$f" 2>/dev/null)
        
        [ -z "$first_id" ] && first_id="$id"
        all_ids="$all_ids $id"
        all_servers="$all_servers $id:$server"
        
        # Priority 1: exact name match
        if [ "$name" = "$old_name" ]; then
            log_action "FIND_SIMILAR" "Found by name: $id ($name)"
            echo "$id"
            return 0
        fi
        
        # Priority 2: server:port match
        if [ "$server" = "$old_server" ] && [ "$port" = "$old_port" ]; then
            found_by_address="$id"
        fi
    done
    
    if [ -n "$found_by_address" ]; then
        log_action "FIND_SIMILAR" "Found by address: $found_by_address ($old_server:$old_port)"
        echo "$found_by_address"
        return 0
    fi
    
    # Priority 3: nearest by IP address
    local old_ip=$(resolve_to_ip "$old_server")
    if [ -n "$old_ip" ]; then
        local best_id=""
        local best_dist=999
        
        for entry in $all_servers; do
            local eid=$(echo "$entry" | cut -d: -f1)
            local eserver=$(echo "$entry" | cut -d: -f2-)
            local eip=$(resolve_to_ip "$eserver")
            [ -z "$eip" ] && continue
            
            local dist=$(ip_distance "$old_ip" "$eip")
            if [ "$dist" -lt "$best_dist" ]; then
                best_dist="$dist"
                best_id="$eid"
            fi
        done
        
        if [ -n "$best_id" ] && [ "$best_dist" -lt 999 ]; then
            log_action "FIND_SIMILAR" "Found nearest by IP (distance=$best_dist): $best_id"
            echo "$best_id"
            return 0
        fi
    fi
    
    # Priority 4: first server as fallback
    if [ -n "$first_id" ]; then
        log_action "FIND_SIMILAR" "Using first server as fallback: $first_id"
        echo "$first_id"
    else
        log_action "FIND_SIMILAR" "No servers found in subscription $subscription_id"
        echo ""
    fi
}

# Check VPN connectivity through the active outbound
# Tests several URLs via sing-box tools fetch; returns 0 if at least one succeeds
check_vpn_connectivity() {
    local outbound="${1:-vpn}"
    local test_urls="https://www.gstatic.com/generate_204 https://ya.ru https://2ip.ru"
    
    for url in $test_urls; do
        if sing-box tools fetch -c "$SINGBOX_CONFIG" -o "$outbound" "$url" >/dev/null 2>&1; then
            log_action "VPN_CHECK" "Connectivity OK via $outbound ($url)"
            return 0
        fi
    done
    
    log_action "VPN_CHECK" "Connectivity FAILED via $outbound (all test URLs unreachable)"
    return 1
}

# Get all servers in a subscription, ranked by similarity to the old active server
# Returns space-separated list of server IDs (best match first)
get_subscription_servers_ranked() {
    local old_name="$1"
    local old_server="$2"
    local old_port="$3"
    local subscription_id="$4"
    
    local by_name=""
    local by_address=""
    local by_ip_ranked=""
    local rest=""
    
    local old_ip=$(resolve_to_ip "$old_server")
    
    # Collect all servers with metadata
    local all_entries=""
    for f in "$VPN_CONFIGS_DIR"/*.json; do
        [ -f "$f" ] || continue
        
        local sub_id=$(jq -r '.subscription_id // empty' "$f" 2>/dev/null)
        [ "$sub_id" != "$subscription_id" ] && continue
        
        local id=$(jq -r '.id' "$f" 2>/dev/null)
        local name=$(jq -r '.name' "$f" 2>/dev/null)
        local server=$(jq -r '.server' "$f" 2>/dev/null)
        local port=$(jq -r '.server_port' "$f" 2>/dev/null)
        
        if [ "$name" = "$old_name" ]; then
            by_name="$id"
        elif [ "$server" = "$old_server" ] && [ "$port" = "$old_port" ]; then
            by_address="$by_address $id"
        else
            # Calculate IP distance for remaining servers
            if [ -n "$old_ip" ]; then
                local eip=$(resolve_to_ip "$server")
                if [ -n "$eip" ]; then
                    local dist=$(ip_distance "$old_ip" "$eip")
                    by_ip_ranked="$by_ip_ranked $dist:$id"
                else
                    rest="$rest $id"
                fi
            else
                rest="$rest $id"
            fi
        fi
    done
    
    # Sort IP-distance entries (ascending)
    local ip_sorted=""
    if [ -n "$by_ip_ranked" ]; then
        ip_sorted=$(echo "$by_ip_ranked" | tr ' ' '\n' | grep ':' | sort -t: -k1 -n | cut -d: -f2 | tr '\n' ' ')
    fi
    
    # Build final ranked list: name match -> address match -> IP distance -> rest
    local result=""
    [ -n "$by_name" ] && result="$by_name"
    [ -n "$by_address" ] && result="$result $by_address"
    [ -n "$ip_sorted" ] && result="$result $ip_sorted"
    [ -n "$rest" ] && result="$result $rest"
    
    echo "$result" | sed 's/^ *//;s/ *$//'
}

# Config of the same subscription that connects exactly like the given config JSON.
# A refresh recreates every config with a new id, name and timestamps even when the
# server is unchanged; switching to such a twin needs no sing-box restart.
# Usage: find_same_server_config '<old config json>'  → prints the new config id
find_same_server_config() {
    local want f
    want=$(echo "$1" | jq -cS 'del(.id, .name, .created_at, .updated_at)' 2>/dev/null)
    [ -n "$want" ] && [ "$want" != "null" ] || return 1
    for f in "$VPN_CONFIGS_DIR"/*.json; do
        [ -f "$f" ] || continue
        if [ "$(jq -cS 'del(.id, .name, .created_at, .updated_at)' "$f" 2>/dev/null)" = "$want" ]; then
            basename "$f" .json
            return 0
        fi
    done
    return 1
}

# Migrate active config with connectivity check
# Tries servers in ranked order, returns ID of the working server (or empty)
# Outputs result to stdout; caller should capture it
migrate_with_check() {
    local old_name="$1"
    local old_server="$2"
    local old_port="$3"
    local subscription_id="$4"
    
    local ranked=$(get_subscription_servers_ranked "$old_name" "$old_server" "$old_port" "$subscription_id")
    
    if [ -z "$ranked" ]; then
        log_action "MIGRATION" "No candidate servers found in subscription $subscription_id"
        echo ""
        return 1
    fi
    
    local tried=0
    local last_id=""
    
    for candidate_id in $ranked; do
        tried=$((tried + 1))
        last_id="$candidate_id"
        local candidate_file="$VPN_CONFIGS_DIR/${candidate_id}.json"
        
        if [ ! -f "$candidate_file" ]; then
            log_action "MIGRATION" "Config file missing for $candidate_id, skipping"
            continue
        fi
        
        local candidate_name=$(jq -r '.name // "unknown"' "$candidate_file" 2>/dev/null)
        log_action "MIGRATION" "Trying server $tried: $candidate_id ($candidate_name)"
        
        set_active_config "$candidate_id"
        
        if ! apply_singbox_outbound "$candidate_file" "vpn"; then
            log_action "MIGRATION" "Failed to apply config for $candidate_id, skipping"
            continue
        fi
        
        singbox_restart
        sleep 3
        
        if check_vpn_connectivity "vpn"; then
            log_action "MIGRATION" "Server $candidate_id ($candidate_name) is working (tried $tried)"
            echo "$candidate_id"
            return 0
        fi
        
        log_action "MIGRATION" "Server $candidate_id ($candidate_name) connectivity check failed"
    done
    
    # All failed — keep the last one tried (better than nothing)
    log_action "MIGRATION" "WARNING: All $tried servers failed connectivity check, keeping $last_id"
    echo "$last_id"
    return 1
}
