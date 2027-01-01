#!/bin/sh
# B44: local changes on top of the domain/subnet lists.
#
# Lists keep their format (cloud files from split-kvn-lists, local vpn-*.txt and
# direct-*.txt); everything new lives in list-overrides.json, so an older Split-KVN
# simply ignores it. An entry switched off acts as if it were not in the list:
#   - cloud lists are downloaded into remote-lists/orig/ (and remote-lists/direct/orig/);
#     the usual remote-lists/*.txt everyone reads are those copies minus the "off" entries;
#   - a local entry that is off is kept in its file as "#off: <entry>" — a comment for
#     every reader, the panel turns it back on.
# One set of changes per router (both modes).
#
#   remote            rebuild remote-lists/*.txt (and direct/*.txt) from orig/ minus "off"
#   local             comment out / back in the local entries per "off"
#   set on|off <e>... switch entries, then rebuild (no apply)
#   apply             remote + local, then apply to dnsmasq / ipset / sing-box (slow part)
#   via <id|=|-> <e>... the entries go through server <id>; "=": the owner sends them the common
#                     way (kept in "kept_main", so they never inherit); "-": forget them (deleted)
#   inherit <dir>     new entries of the lists downloaded to <dir> take the connection of
#                     their group (B68); called before the files replace orig/
#   list              the "off" entries, one per line

export PATH="/opt/bin:/opt/sbin:/usr/bin:/usr/sbin:/bin:/sbin"

H="${VPN_MANAGER_HOME:-/opt/etc/vpn-manager}"
OV="$H/list-overrides.json"
R="$H/remote-lists"
FILES="tcp_udp_domains.txt udp_domains.txt tcp_udp_subnets.txt udp_subnets.txt"
LOCAL_FILES="vpn-domains.txt vpn-domains-udp.txt vpn-subnets.txt vpn-subnets-udp.txt direct-domains.txt direct-domains-udp.txt direct-subnets.txt direct-subnets-udp.txt"

log() { logger -t list-overrides "$*" 2>/dev/null; [ -t 1 ] && echo "$*"; return 0; }

# The panel and this script both rewrite the list files: one at a time (a lock older
# than a minute is from a run that died). "files_lock" waits up to ~10 s.
FILES_LOCK=/tmp/list-files.lock
files_lock() {
    local i=0
    while ! mkdir "$FILES_LOCK" 2>/dev/null; do
        [ $i -ge 50 ] && { [ -n "$(find "$FILES_LOCK" -maxdepth 0 -mmin +1 2>/dev/null)" ] && rmdir "$FILES_LOCK"; i=0; }
        i=$((i + 1))
        usleep 200000 2>/dev/null || sleep 1
    done
}
files_unlock() { rmdir "$FILES_LOCK" 2>/dev/null; return 0; }

# list-overrides.json itself: one writer at a time (the panel's requests run in parallel)
OV_LOCK=/tmp/list-overrides.lock
ov_lock() {
    local i=0
    while ! mkdir "$OV_LOCK" 2>/dev/null; do
        [ $i -ge 50 ] && { [ -n "$(find "$OV_LOCK" -maxdepth 0 -mmin +1 2>/dev/null)" ] && rmdir "$OV_LOCK"; i=0; }
        i=$((i + 1))
        usleep 200000 2>/dev/null || sleep 1
    done
}
ov_unlock() { rmdir "$OV_LOCK" 2>/dev/null; return 0; }

off_list() {
    [ -s "$OV" ] || return 0
    jq -r '(.off // [])[] | strings' "$OV" 2>/dev/null
}

# orig copy → filtered file (entries in "off" dropped; comments and order kept)
filter_file() {
    local src="$1" dst="$2" offf="$3"
    [ -f "$src" ] || return 0
    if [ -s "$offf" ]; then
        awk -v OFF="$offf" 'BEGIN { while ((getline l < OFF) > 0) off[l] = 1 }
             { e = $0; gsub(/[ \t\r]/, "", e); sub(/^\*\./, "", e); sub(/^\*/, "", e)
               if (e != "" && substr(e, 1, 1) != "#" && (e in off)) next; print }' "$src" > "$dst.tmp.$$"
    else
        cat "$src" > "$dst.tmp.$$"
    fi
    mv "$dst.tmp.$$" "$dst"
}

# First run after the update: the files downloaded so far become the orig copies
seed_orig() {
    local dir="$1" f
    mkdir -p "$dir/orig"
    for f in $FILES; do
        [ -f "$dir/orig/$f" ] || { [ -f "$dir/$f" ] && cp "$dir/$f" "$dir/orig/$f"; }
    done
}

cmd_remote() {
    local offf="/tmp/list-overrides.off.$$" dir f
    off_list > "$offf"
    for dir in "$R" "$R/direct"; do
        [ -d "$dir" ] || continue
        seed_orig "$dir"
        for f in $FILES; do
            filter_file "$dir/orig/$f" "$dir/$f" "$offf"
        done
    done
    rm -f "$offf"
}

cmd_local() {
    local offf="/tmp/list-overrides.off.$$" f
    off_list > "$offf"
    files_lock
    for f in $LOCAL_FILES; do
        [ -f "$H/$f" ] || continue
        # "off" holds entries without a "*." prefix (as the table shows them); the line keeps it
        awk -v OFF="$offf" 'function bare(x) { sub(/^\*\./, "", x); sub(/^\*/, "", x); return x }
             BEGIN { while ((getline l < OFF) > 0) off[l] = 1 }
             /^#off: / { e = substr($0, 7); gsub(/[ \t\r]/, "", e); if (bare(e) in off) print; else print e; next }
             { e = $0; gsub(/[ \t\r]/, "", e)
               if (e != "" && substr(e, 1, 1) != "#" && (bare(e) in off)) print "#off: " e; else print }' \
            "$H/$f" > "$H/$f.tmp.$$" && cat "$H/$f.tmp.$$" > "$H/$f"
        rm -f "$H/$f.tmp.$$"
    done
    files_unlock
    rm -f "$offf"
}

cmd_set() {
    local mode="$1" tmp="$OV.tmp.$$" list
    shift
    [ "$mode" = "on" ] || [ "$mode" = "off" ] || { echo "set on|off <entry>..."; return 1; }
    list=$(printf '%s\n' "$@" | tr -d ' \t\r' | grep -v '^$' | jq -R . | jq -cs .)
    ov_lock
    [ -s "$OV" ] && jq -e 'type == "object"' "$OV" >/dev/null 2>&1 || echo '{"off":[]}' > "$OV"
    if [ "$mode" = "off" ]; then
        jq --argjson l "$list" '.off = ((.off // []) + $l | unique)' "$OV" > "$tmp"
    else
        jq --argjson l "$list" '.off = ((.off // []) - $l)' "$OV" > "$tmp"
    fi
    [ -s "$tmp" ] && mv "$tmp" "$OV" || { rm -f "$tmp"; ov_unlock; return 1; }
    ov_unlock
    cmd_remote
    cmd_local
}

# B44 stage 2: "via" — the routing itself is built by common.sh apply_via_rules
cmd_via() {
    local id="$1" tmp="$OV.tmp.$$" list
    shift
    list=$(printf '%s\n' "$@" | tr -d ' \t\r' | grep -v '^$' | jq -R . | jq -cs .)
    ov_lock
    [ -s "$OV" ] && jq -e 'type == "object"' "$OV" >/dev/null 2>&1 || echo '{"off":[]}' > "$OV"
    jq --argjson l "$list" --arg id "$id" '
        .via = (if $id == "-" or $id == "=" then ((.via // {}) | with_entries(select(.key as $k | $l | index($k) | not)))
                else ((.via // {}) + ($l | map({key: ., value: $id}) | from_entries)) end)
        | .kept_main = (((.kept_main // []) - $l) + (if $id == "=" then $l else [] end) | unique)
        | if .kept_main == [] then del(.kept_main) else . end' "$OV" > "$tmp"
    [ -s "$tmp" ] && mv "$tmp" "$OV" || { rm -f "$tmp"; ov_unlock; return 1; }
    ov_unlock
}

# The entries of downloaded files as "<entry> <file kind>|<group>": the same reading of the group
# headings as emit() in listtable.cgi, and the AI groups as ltAiSub() in app.js. A group of
# the panel is a group here: "Anthropic Claude" of the domains and of the subnets is one
list_groups() {
    local f="$1" proto="$2"
    [ -f "$f" ] || return 0
    awk -v P="$proto" '
        function key(g,   l) {
            l = tolower(g)
            if (l ~ /anthropic|claude/) return "ai:claude"
            if (l ~ /openai|chatgpt/) return "ai:openai"
            if (l ~ /nano ?banana/) return "ai:nano"
            if (l ~ /(^|[^a-z])ai([^a-z]|$)|gemini/) return "ai:other"
            return "g:" g
        }
        { gsub(/\r/, "") }
        /^#[ ]*[-=][-=][-=][-=][-=][-=][-=][-=][-=][-=]+[ ]*$/ { expect = 1; next }
        /^#[ ]*===/ { g = $0; sub(/^#[ ]*=+[ ]*/, "", g); sub(/[ ]*=+[ #]*$/, "", g); expect = 0; next }
        expect && /^#/ { g = $0; sub(/^#[ ]*/, "", g); expect = 0; next }
        /^#/ || /^[ \t]*$/ { next }
        { e = $0; gsub(/[ \t]/, "", e); sub(/^\*\./, "", e); sub(/^\*/, "", e); if (e != "") print e "\t" P "\t" (g == "" ? "" : key(g)) }' "$f"
}

# B68: an entry that a list update brings for the first time goes the way of its group at
# once: a new address of Claude must not use the main server where the owner has forbidden it.
# The way of a group is the choice (servers + what the main one does) of more than half of its
# used entries, among the ones that were in the list before. No such majority, or the
# majority goes the common way — the new entry goes the common way, as always.
# Left alone: whatever was in the lists before (so nothing changes with the first update after
# the installation), entries that vanished from a list and came back (remote-lists/gone.txt: a
# connection of their own is still in "via", the others go the common way as they did), entries with a connection already, own entries, entries the owner sent
# the common way by hand (kept_main) and entries without a group.
# A renamed group is counted by the entries that stand in it now, its name means nothing. A
# file that did not download is taken from orig/, so it brings nothing new
cmd_inherit() {
    local new="$1" t="/tmp/list-inherit.$$" f p src
    [ -d "$new" ] || return 0
    seed_orig "$R"
    [ -s "$R/orig/tcp_udp_domains.txt" ] || return 0      # nothing to compare with
    mkdir -p "$t"
    for f in $FILES; do
        case "$f" in tcp_udp_*) p=a ;; *) p=u ;; esac
        list_groups "$R/orig/$f" "$p" >> "$t/old"
        src="$new/$f"; [ -s "$src" ] || src="$R/orig/$f"
        list_groups "$src" "$p" >> "$t/now"
    done
    # remembered whether or not there are choices now: they can be made while it is away.
    # Written only when something new has vanished; the last 3000 are enough
    awk -F '\t' -v NOW="$t/now" -v GONE="$R/gone.txt" 'BEGIN { while ((getline < NOW) > 0) s[$1] = 1; while ((getline < GONE) > 0) s[$1] = 1 }
        !($1 in s) { s[$1] = 1; print $1 }' "$t/old" > "$t/gone"
    if [ -s "$t/gone" ]; then
        { cat "$R/gone.txt" 2>/dev/null; cat "$t/gone"; } | tail -n 3000 > "$t/gone.all"
        cp "$t/gone.all" "$R/gone.txt.new" && mv "$R/gone.txt.new" "$R/gone.txt"
    fi
    [ -s "$OV" ] && jq -e '(.via // {}) | length > 0' "$OV" >/dev/null 2>&1 || { rm -rf "$t"; return 0; }
    {
        off_list
        for f in vpn-domains.txt vpn-domains-udp.txt vpn-subnets.txt vpn-subnets-udp.txt; do
            [ -f "$H/$f" ] && sed 's/^#off: //; /^#/d; s/[[:space:]]//g; s/^\*\.//; s/^\*//; /^$/d; s/$/\town/' "$H/$f"
        done
        jq -r '(.kept_main // [])[] | strings | . + "\town"' "$OV" 2>/dev/null
        [ -f "$R/gone.txt" ] && sed 's/$/\town/' "$R/gone.txt"
    } > "$t/marks"
    jq -r '(.mode // {}) as $m | (.via // {}) | to_entries[] | select((.value | type) == "string" and .value != "")
           | [.key, .value, (if $m[.key] == "strict" or $m[.key] == "equal" then $m[.key] else "fallback" end)] | @tsv' "$OV" > "$t/via" 2>/dev/null
    awk -F '\t' -v OLD="$t/old" -v MARKS="$t/marks" -v VIA="$t/via" '
        BEGIN {
            while ((getline < OLD) > 0) old[$1] = 1
            while ((getline < MARKS) > 0) { if ($2 == "own") own[$1] = 1; else off[$1] = 1 }
            while ((getline < VIA) > 0) way[$1] = $2 "\t" $3
        }
        $3 == "" || (($1, $2) in seen) { next }
        { seen[$1, $2] = 1 }
        !($1 in old) { if (!($1 in way) && !($1 in own)) { n++; e[n] = $1; g[n] = $3 } next }
        !($1 in off) { total[$3]++; c = ++count[$3, way[$1]]; if (c > best[$3]) { best[$3] = c; pick[$3] = way[$1] } }
        END { for (i = 1; i <= n; i++) if (pick[g[i]] != "" && best[g[i]] * 2 > total[g[i]]) print e[i] "\t" pick[g[i]] }' "$t/now" > "$t/add"
    if [ -s "$t/add" ]; then
        ov_lock
        jq --rawfile add "$t/add" '
            ($add | split("\n") | map(select(. != "") | split("\t"))) as $a
            | .via = ((.via // {}) as $v | $v + ($a | map(select(.[0] as $k | $v | has($k) | not) | {key: .[0], value: .[1]}) | from_entries))
            | .mode = ((.mode // {}) + ($a | map(select(.[2] != "fallback") | {key: .[0], value: .[2]}) | from_entries))
            | if .mode == {} then del(.mode) else . end' "$OV" > "$OV.tmp.$$" 2>/dev/null \
            && [ -s "$OV.tmp.$$" ] && mv "$OV.tmp.$$" "$OV" \
            && log "new entries that take the connection of their group: $(cut -f1 "$t/add" | sort -u | tr '\n' ' ')" || rm -f "$OV.tmp.$$"
        ov_unlock
    fi
    rm -rf "$t"
    return 0
}

# dnsmasq/ipset/sing-box pick up the rebuilt files (what a lists update does, without
# the download). sing-box restarts only when its own rules really changed.
cmd_apply() {
    cmd_remote
    cmd_local
    local lu="$H/scripts/lists-update.sh"
    [ -x "$lu" ] && "$lu" reapply >/dev/null 2>&1
    log "applied: $(off_list | grep -c .) entries off"
}

case "$1" in
    lock)   files_lock ;;
    unlock) files_unlock ;;
    ovlock)   ov_lock ;;
    ovunlock) ov_unlock ;;
    remote) cmd_remote ;;
    local)  cmd_local ;;
    set)    shift; cmd_set "$@" ;;
    via)    shift; cmd_via "$@" ;;
    inherit) cmd_inherit "$2" ;;
    apply)  cmd_apply ;;
    list)   off_list ;;
    *) echo "Usage: $0 {remote|local|set on|off <entry>...|via <id|=|-> <entry>...|inherit <dir>|apply|list}"; exit 1 ;;
esac
