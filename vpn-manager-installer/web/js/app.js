/**
 * Split-KVN — Frontend Application
 * Version: 1.0.0
 */

(function() {
    'use strict';

    // ============================================
    // Configuration
    // ============================================
    const CONFIG = {
        API_BASE: '/api',
        STATUS_INTERVAL: 60000,     // 60 seconds
        // AmneziaWG disabled — H4 header corruption bug in amneziawg-go
        // See: docs/amneziawg-research.md
        // Tested: 1.5.2, 1.5.3, custom build with v0.2.14-beta-awg-1.5-1
        // All versions have same H4 corruption issue
        AMNEZIAWG_ENABLED: true,
        DEFAULT_LANGUAGE: 'en'
    };

    // Every API call carries X-Requested-With: the router rejects API requests without
    // it, so a page on another site can't drive the panel through a browser on the LAN.
    const nativeFetch = window.fetch.bind(window);
    window.fetch = (input, init = {}) => {
        const url = typeof input === 'string' ? input : input.url;
        if (url.startsWith(CONFIG.API_BASE + '/') || url.startsWith(location.origin + CONFIG.API_BASE + '/')) {
            init = { ...init, headers: { ...(init.headers || {}), 'X-Requested-With': 'vpn-manager' } };
        }
        return nativeFetch(input, init);
    };

    // ============================================
    // Internationalization (i18n)
    // ============================================
    const TRANSLATIONS = {
        en: {
            // Header
            'app.title': 'Split-KVN',
            'header.autostart': 'Autostart',
            'header.language': 'Language',
            'header.vpnActive': 'VPN active',
            'header.vpnStopped': 'VPN stopped',
            'deviceId.copied': 'Device ID copied to clipboard',
            'time.h': 'h',
            'time.min': 'min',
            'time.s': 's',
            'time.d': 'd',
            'time.ago': 'ago',
            
            // Tabs
            'tab.vpn': 'VPN Configs',
            'tab.domains': 'Domains and subnets',
            'tab.subnets': 'IP Subnets',
            'tab.server': 'VPN Server',
            
            // Subtabs
            'subtab.tcpudp': 'TCP + UDP',
            'subtab.udponly': 'UDP-only',
            'subtab.domainsTcpUdp': 'Domains',
            'subtab.domainsUdp': 'Domains UDP',
            'subtab.subnetsTcpUdp': 'Subnets',
            'subtab.subnetsUdp': 'Subnets UDP',
            'subtab.dnsPinned': 'DNS via Google',
            'subtab.listTable': "Table",
            'lt.search': "Find a site or a group",
            'lt.all': "All",
            'lt.cloud': "From the ready-made list",
            'lt.mine': "Mine",
            'lt.offOnly': "Not used",
            'lt.ownOnly': "With chosen servers",
            'lt.filters': "Filters",
            'lt.chipsHint': "Several can be on at once.",
            'lt.onlyDomains': "Domains",
            'lt.onlySubnets': "Subnets",
            'lt.order': "Order",
            'lt.sortName': "Order: by name, A → Z",
            'lt.sortNameBack': "Order: by name, Z → A",
            'lt.sortWay': "Order: by what it goes through, A → Z",
            'lt.sortWayBack': "Order: by what it goes through, Z → A",
            'lt.view': "View",
            'lt.viewGroups': "By groups",
            'lt.viewList': "One list",
            'lt.found': "{what}. Found: {n} of {all}.",
            'lt.foundReset': "Show all",
            'lt.emptyAll': "No entry matches all of it at once: {what}.",
            'lt.inGroup': "group: {name}",
            'lt.selHidden': "{n} more selected, but the search or the filters hide them now. The buttons will not change them.",
            'lt.selectAll': "Select everything found",
            'lt.colWay': "Goes through",
            'lt.colUse': "Use",
            'lt.used': "used",
            'lt.notUsed': "not used",
            'lt.changeVia': "Change connection",
            'lt.change': "Change",
            'lt.range': "address range",
            'lt.udpOnly': "UDP only",
            'lt.offWorld': "the site goes direct, without VPN",
            'lt.offRussia': "the site goes through VPN",
            'lt.addedByMe': "added by me",
            'lt.alsoMine': "in the ready-made list and added by me",
            'lt.lead_main': "Here you can send separate sites through servers you choose. For example, AI through Estonia. The other sites of the list go through the main server.",
            'lt.lead_fast': "Here you can send separate sites through servers you choose. For example, AI through Estonia. The other sites of the list go through the fastest server.",
            'lt.lead_one': "Here you can send separate sites through servers you choose. For example, AI through Estonia. The other sites of the list go through the server that is on.",
            'lt.wayHelpHtml': "<p>The servers a site is opened through.</p><p>“Estonia, then Latvia +5” means: Estonia first. It does not answer — Latvia, then 5 more servers in turn.</p><p>Tap the name of the server to see them all and to change it.</p>",
            'help.ok': "Got it",
            'help.what': "What is this?",
            'way.main': "main server",
            'way.fast': "the fastest server",
            'way.one': "the server that is on",
            'way.through': "Through: ",
            'way.like': "like the whole group",
            'way.then': "{a}, then {b}",
            'way.thenShort': "{a}, then {b} +{n}",
            'way.thenMore': "{a}, then {b} and {n} more",
            'way.fastestOf': "the fastest of {n} servers",
            'way.strict': "if they do not answer, the site does not open",
            'way.strictOne': "if it does not answer, the site does not open",
            'way.equal_main': "on equal terms with the main server",
            'way.equal_fast': "on equal terms with the other active servers",
            'way.equal_one': "on equal terms with the server that is on",
            'way.mixed_one': "differently: {n} way",
            'way.mixed_few': "differently: {n} ways",
            'way.mixed_other': "differently: {n} ways",
            'way.except_one': "except {n} entry, it goes another way",
            'way.except_few': "except {n} entries, they go another way",
            'way.except_other': "except {n} entries, they go another way",
            'way.newMain_main': "new sites will go through the main server",
            'way.newMain_fast': "new sites will go through the fastest server",
            'way.newMain_one': "new sites will go through the server that is on",
            'lt.barDead': "If they do not answer:",
            'lt.barDeadOne': "If it does not answer:",
            'lt.barEqual': "Besides:",
            'lt.bar_strict': "the site does not open",
            'lt.bar_fallback_main': "through the main server",
            'lt.bar_fallback_fast': "through the fastest server",
            'lt.bar_fallback_one': "through the server that is on",
            'lt.bar_equal_main': "the main server is used on equal terms, when it is faster",
            'lt.bar_equal_fast': "the other active servers take part on equal terms",
            'lt.bar_equal_one': "the server that is on takes part on equal terms",
            'lt.barMixed_one': "They go differently, {n} way:",
            'lt.barMixed_few': "They go differently, {n} ways:",
            'lt.barMixed_other': "They go differently, {n} ways:",
            'lt.barOther': "and {n} more",
            'lists.modeSplitPlain': "Everything direct, the list through VPN",
            'lists.modeVpnPrimaryPlain': "Everything through VPN, the list direct",
            'lists.modeSplitName': "Direct primary",
            'lists.modeVpnPrimaryName': "VPN primary",
            'more': "Show {n} more",
            'dur.less': "less than a minute",
            'dur.min_one': "{n} minute",
            'dur.min_few': "{n} minutes",
            'dur.min_other': "{n} minutes",
            'dur.hour_one': "{n} hour",
            'dur.hour_few': "{n} hours",
            'dur.hour_other': "{n} hours",
            'dur.day_one': "{n} day",
            'dur.day_few': "{n} days",
            'dur.day_other': "{n} days",
            'st.ok': "answers, {ms} ms",
            'st.down': "does not answer",
            'st.downFor': "has not answered for {time}",
            'st.downBoot': "has not answered since the router started ({time})",
            'st.unknown': "not checked yet",
            'st.skipped': "skipped",
            'lt.n_one': "{n} entry",
            'lt.n_few': "{n} entries",
            'lt.n_other': "{n} entries",
            'dlg.title': "Connection",
            'dlg.how': "How to open {name}",
            'dlg.main_main': "Through the main server",
            'dlg.main_fast': "Through the fastest server",
            'dlg.main_one': "Through the server that is on",
            'dlg.mainHint': "Like the other sites of the list.",
            'dlg.now': "Now it is {name}.",
            'dlg.own': "Through chosen servers",
            'dlg.ownHint': "One or several, only for these sites.",
            'dlg.picked': "Servers chosen: {n}",
            'dlg.noneHint': "Tick one or several servers below.",
            'dlg.oneHint': "The sites go through this server only.",
            'dlg.add': "Add servers",
            'dlg.search': "Search",
            'dlg.role_main': "The main server for these sites",
            'dlg.role_fast': "The other active servers for these sites",
            'dlg.role_one': "The server that is on, for these sites",
            'dlg.fallback_main': "Used only when none of the chosen ones answers. The usual choice.",
            'dlg.fallback_fast': "The fastest of them is used only when none of the chosen ones answers. The usual choice.",
            'dlg.fallback_one': "Used only when none of the chosen ones answers. The usual choice.",
            'dlg.strict': "If none of the chosen ones answers, the site does not open. For banks and accounts tied to a country.",
            'dlg.equalPrio_main': "The main server is compared with the chosen one whose turn it is. The site goes through the faster of the two. Its address may change.",
            'dlg.equalPrio_fast': "The fastest of them is compared with the chosen one whose turn it is. The site goes through the faster of the two. Its address may change.",
            'dlg.equalPrio_one': "It is compared with the chosen one whose turn it is. The site goes through the faster of the two. Its address may change.",
            'dlg.equal_main': "The main server and the chosen ones are compared. The site goes through the fastest. Its address may change.",
            'dlg.equal_fast': "They are compared with the chosen ones. The site goes through the fastest of all. Its address may change.",
            'dlg.equal_one': "It is compared with the chosen ones. The site goes through the fastest. Its address may change.",
            'lt.collapseAll': "Collapse all groups",
            'lt.expandAll': "Expand all groups",
            'dlg.differ': "They go differently now:",
            'dlg.keepServers': "Leave the servers as they are",
            'dlg.keepServersHint': "Every entry keeps its own, only the role of the main one changes.",
            'dlg.keepRole': "Leave as it is",
            'dlg.keepRoleHint': "It is different now, every entry keeps its own.",
            'dlg.lift_main': "The ban on the main server will be lifted: {n}. These sites will be able to go through it.",
            'dlg.lift_fast': "The ban on the other active servers will be lifted: {n}. These sites will be able to go through them.",
            'dlg.lift_one': "The ban on the server that is on will be lifted: {n}. These sites will be able to go through it.",
            'home.askSingleTitle': "Switch to one server?",
            'home.askMultiTitle': "Switch to several servers?",
            'home.askSingle': "Only {name} will work.",
            'home.askSingleAny': "Only one server will work.",
            'home.askSingleMore': "The others will not replace it when it fails. Your choice of servers is kept. Sites with servers of their own go through them as before.",
            'home.askMulti': "The servers you ticked will work: {n}. When one fails, another replaces it.",
            'home.askMultiFirst': "At first {name} will work. Then tick the others on the page “All servers”.",
            'home.askRestart': "The VPN restarts: 2–3 seconds without connection.",
            'home.askTurnsOn': "The VPN is off now. It will turn on with this server.",
            'home.askStaysOff': "The VPN is off now and stays off. The choice will work when you turn it on.",
            'home.askYes': "Switch",
            'tab.short.vpn': "VPN",
            'tab.short.sites': "Sites",
            'tab.short.devices': "Devices",
            'tab.short.server': "VPN server",
            'st.downNew': "has not answered once, tried for {time}",
            'why.dns': "The address of the server is not found.",
            'why.refused': "The server does not accept the connection.",
            'why.timeout': "The server is silent.",
            'why.tls': "It answers, but a secure connection cannot be made. Often this means the server is blocked.",
            'why.traffic': "It connects, but lets no traffic through. Often this means the subscription has ended or the server is blocked.",
            'why.noinet': "It looks like the router has no internet.",
            'why.skipped': "Its settings do not fit, the VPN works without this server.",
            'size.b': "B",
            'size.kb': "KB",
            'size.mb': "MB",
            'size.gb': "GB",
            'size.tb': "TB",
            'home.modeText': "Several servers work, one replaces another when it fails.",
            'home.toSingle': "Switch to one server",
            'home.active': "Active connections",
            'home.all': "All servers",
            'home.vpnOn': "VPN works",
            'home.vpnOff': "VPN is off",
            'home.vpnOffText': "The internet works directly, without VPN.",
            'home.stopText': "Turns off all servers and the rules for sites. The internet will work directly.",
            'home.startText': "Turns on the servers and the rules for sites.",
            'home.work': "Working: {n} of {all}",
            'home.notYet': "not checked yet: {n}",
            'home.mainIs': "Main: {name}",
            'home.nowVia': "Now through: {name}",
            'home.replaced': "The main server {main} does not answer, {name} replaces it",
            'home.system': "State of the router",
            'home.nets': "Home networks",
            'home.systemSum': "load {cpu} · memory {mem} · drive {disk}",
            'home.which': "Which server to use:",
            'home.sort': "Show",
            'home.sortAdd': "in the order of adding",
            'home.sortSpeed': "by speed",
            'home.sortName': "by name",
            'home.sortCountry': "by country",
            'home.check': "Check",
            'home.remove': "Remove",
            'home.keep': "Keep",
            'home.checkAll': "Check all",
            'home.checkingAll': "Checking all…",
            'home.okTitle': "Working: {n}",
            'home.idleTitle': "Chosen servers: {n}",
            'home.downTitle': "Not working: {n}",
            'home.freshTitle': "Not checked yet: {n}",
            'home.addTitle': "Will be added after “Apply”: {n}",
            'home.removeTitle': "Will be removed after “Apply”: {n}",
            'home.fold': "Collapse",
            'home.unfold': "Show",
            'home.before': "Before the check: {state}.",
            'home.allLead': "Tick the servers for the everyday work of the VPN. They will appear in “Active connections”. Servers marked “For sites” work for the sites you chose without a tick as well.",
            'home.import': "Add a subscription or a link",
            'home.add': "Enter a server by hand",
            'home.export': "Export servers and subscriptions",
            'home.subRefresh': "Update the list of servers",
            'home.subRefreshShort': "Update",
            'home.edit': "Edit",
            'sitesPop.title': "Sites that go through “{name}”",
            'sitesPop.count': "{n} in all. Tap a group to see its sites.",
            'sitesPop.show': "Show the sites that go through {name}",
            'sitesPop.forN': "For sites: {n}",
            'sitesPop.mine': "My own",
            'sitesPop.gone': "Not in the list now",
            'sitesPop.whole': "the whole group, {n}",
            'sitesPop.part': "entries: {n} of {all}",
            'sitesPop.reserve': "reserve here: number {i} of {n}",
            'sitesPop.first': "first here, {n} in the set",
            'sitesPop.fast': "the fastest of {n} is used",
            'sitesPop.mixed': "first for some, reserve for others",
            'sitesPop.goto': "Open in the table",
            'sitesPop.loading': "Loading…",
            'sitesPop.noGroups': "The groups could not be read, here is the plain list.",
            'home.noNetDevices_one': "{n} device with a “SplitKVN …” policy has no internet.",
            'home.noNetDevices_other': "{n} devices with a “SplitKVN …” policy have no internet.",
            'home.noNetSome': "Devices with a “SplitKVN …” policy have no internet.",
            'home.willNoNet_one': "{n} device with a “SplitKVN …” policy will have no internet.",
            'home.willNoNet_other': "{n} devices with a “SplitKVN …” policy will have no internet.",
            'home.willNoNetSome': "Devices with a “SplitKVN …” policy will have no internet.",
            'info.startCancelled': "The VPN was turned off while it was starting. It stays off.",
            'multi.tolBeforeSites': "For sites with servers of their own: switch to another one when it is faster by",
            'why.skippedSays': "The reason: {reason}.",
            'why.skippedBack': "It comes back by itself once the settings are fixed.",
            'dlg.others': "Other servers",
            'lt.reset': "Reset to default",
            'lt.resetConfirm': "Reset {n}? They will be in use and go like the other sites of the list. Your own servers for them will be forgotten.",
            'lt.shift': "Shift+click selects a range.",
            'home.subOn': "on: {n} of {all}",
            'home.standalone': "Separate servers",
            'home.deleteServer': "Delete the server",
            'role.label': "Role of the server",
            'lt.offN': "not used: {n}",
            'lt.selectGroup': "Select: {name}",
            'lt.addPlaceholder': "one or several: example.com site.org 203.0.113.0/24",
            'lt.protoAll': "TCP and UDP",
            'lt.protoUdp': "UDP only",
            'lt.add': "+ Add",
            'lt.addOpen': "+ Add a site",
            'lt.addLabel': "A new entry of your own:",
            'lt.notePlaceholder': 'Comment: why this rule (optional)',
            'lt.noteAdd': "+ comment",
            'lt.noteEdit': 'Comment — why this rule was added (empty — remove):',
            'lt.noteHint': 'Click to change the comment',
            'lt.addDo': 'Add',
            'lt.addCancel': 'Cancel',
            'lt.enable': "Use",
            'lt.disable': "Don't use",
            'lt.deleteOwn': "Delete my entries",
            'lt.clearSel': "Deselect",
            'lt.cloudInactive': "Automatic updates of the lists are off: the ready-made entries are shown, but the router does not use them.",
            'lt.colEntry': "Site or address",
            'lt.selected': "Selected: {name}",
            'lt.applying': "Applying…",
            'lt.applied': "Applied",
            'lt.loading': "Loading…",
            'lt.empty': "Nothing found",
            'lt.udp': "UDP",
            'lt.noGroup': "Without a group",
            'lt.ownGroup': "My entries",
            'lt.entries': "{n} entries",
            'lt.deleteConfirm': "Delete your entries ({n})? Sites that are also in the ready-made list stay there.",
            'lt.added': "Added: {v}",
            'lt.addExists': 'already there: {v}',
            'lt.addInvalid': 'not a domain or subnet: {v}',
            'listtable.errors.invalid': "Not a domain or a subnet",
            'listtable.errors.exists': "Already in your list",
            'listtable.errors.empty': "Nothing selected",
            'lt.mode_fallback': "Backup",
            'lt.mode_strict': "Don't use",
            'lt.mode_equal': "Equal with the chosen",
            'lt.tolLabel': 'Switch to another server of this set when it is faster by',
            'lt.tolCommon': 'as everywhere ({ms} ms)',
            'lt.viaGoneClosed': "the servers are gone, the site does not open",
            'lt.wayFastest': 'Fastest',
            'lt.wayPrio': "In order",
            'lt.wayFastestHint': "The sites go through the fastest of the chosen servers.",
            'lt.wayPrioHint': "The sites go through the first server. If it stops answering, through the next one, within a minute or two. It answers again: back in about three minutes.",
            'lt.flagTitle': 'Country, by the flag in the name',
            'lt.flagAll': 'All countries',
            'lt.flagNone': 'No flag',
            'lt.flagEU': 'European Union',
            'lt.moveUp': 'Higher',
            'lt.moveDown': 'Lower',
            'lt.aiSection': 'Artificial intelligence',
            'lt.restSection': 'Other groups',
            'lt.ai.claude': "Claude",
            'lt.ai.openai': "ChatGPT",
            'lt.ai.nano': "Nano Banana",
            'lt.ai.other': 'Other AI',
            'server.noTls': 'no TLS',
            'lt.viaSomeGone': "({n} gone from the subscription)",
            'role.auto': 'automatic ⇄',
            'role.reserved': 'only for chosen domains ⇄',
            'role.title': "Main: traffic goes through it. Backup: replaces the main one. For sites: only the sites you chose go through it.",
            'role.setReserved': "The server now works only for the sites you chose. The VPN restarts, the connection blinks for a couple of seconds",
            'role.setAuto': "The server is in the common work again. The VPN restarts, the connection blinks for a couple of seconds",
            'role.setReservedOff': "Saved: the server is only for the sites you chose. The VPN stays off",
            'role.setAutoOff': "Saved: the server is in the common work again. The VPN stays off",
            'role.sep': "Only for the sites you chose",
            'role.sepHint': "Choose sites",
            'role.domainsN': "sites: {n}",
            'role.unassign': "Stop using the server for its sites",
            'role.unassignConfirm': "Take this server away from its sites ({n})?\n\n{list}\n\nThey will go through the other servers chosen for them, or like the rest of the list.",
            'role.unassigned': "Sites that no longer use the server: {n}",
            'role.autoShort': 'Automatic',
            'role.reservedShort': "For sites",
            'role.mainFirst': 'This is the main server: first make another server main',
            'role.mainLater': "The server is back in the common work; it can be made the main one in a few seconds",
            'lt.viaGone': "the servers are gone, goes the common way",
            'lt.groupsTitle': 'Dedicated groups',
            'lt.groupsDesc': 'Entries sent to a dedicated group go through the fastest of its servers; while none of them answers — the way of the shared group. While some entry uses the group, its servers leave the shared group, so it never switches to them (unless the shared group would be left with no server at all).',
            'lt.groupsAdd': '+ New group',
            'lt.groupName': 'Group name',
            'lt.groupDelete': 'Delete',
            'lt.groupOutside': 'Outside the shared group',
            'lt.groupInside': 'Now in the shared group (will leave it)',
            'lt.groupInMark': 'leaves the shared group',
            'lt.groupsSaved': 'Groups saved',
            'lt.groupsNeedName': 'Each group needs a name',
            'lt.groupsNeedServer': 'Each group needs at least one server',
            'lt.groupsDup': 'Two groups with the same name',
            'listtable.errors.groupName': 'Group name: 1–32 characters, no quotes',
            'listtable.errors.server': 'No such server',
            'dnspin.desc': "Addresses of these sites are always asked from the DNS servers below, not from the provider. Helps when a provider's DNS says a working site does not exist. Routing (VPN or direct) does not change.",
            'dnspin.server1': 'DNS server 1',
            'dnspin.server2': 'DNS server 2',
            'dnspin.saved': 'Saved: {n} domain(s) use their own DNS',
            'dnspin.errors.servers': 'Enter one or two DNS servers',
            'dnspin.errors.server': 'A DNS server must be an IPv4 address, e.g. 8.8.8.8',
            'dnspin.errors.domain': 'Not a domain: {d}',
            'lists.tabTitle': 'Domains and subnets',
            'lists.modeSplitWhatBoth': 'these sites and addresses go through VPN',
            'lists.modeVpnPrimaryWhatBoth': 'these sites and addresses go direct',
            'lists.bothListsHintBoth': 'If the same site or address is in both lists, it always goes through VPN.',
            
            // VPN Tab
            'vpn.title': 'VPN Configurations',
            'vpn.status.running': 'Running',
            'vpn.status.stopped': 'Stopped',
            'vpn.status.notConfigured': 'Not configured',
            'vpn.addConfig': 'Add Configuration',
            'vpn.addSubscription': 'Add Subscription',
            'vpn.noConfigs': 'No VPN configurations',
            'vpn.addFirst': 'Add your first VPN configuration to get started',
            'vpn.activate': 'Activate',
            'vpn.deactivate': 'Deactivate',
            'vpn.edit': 'Edit',
            'vpn.delete': 'Delete',
            'vpn.active': 'Active',
            'vpn.routingPolicy': 'Routing policy',
            'vpn.stop': "Turn VPN off",
            'vpn.start': "Turn VPN on",
            'vpn.start.title': 'Start VPN with last active configuration',
            'vpn.stop.title': "Turn the VPN off completely",
            'vpn.checkIp': "Show my IP address",
            'vpn.checkIp.title': 'Check current IP address',
            'vpn.import': 'Import',
            'vpn.import.title': 'Import from URL',
            'vpn.export': 'Export',
            'vpn.export.title': 'Export subscriptions and configurations',
            'exportConfigs.title': 'Export configurations',
            'exportConfigs.description': 'Pick what to export. A subscription is exported as its own link — the servers inside it are restored from that link, so they are not listed separately.',
            'exportConfigs.selectAll': 'Select all',
            'exportConfigs.subscriptions': 'Subscriptions',
            'exportConfigs.kindSubscription': 'subscription',
            'exportConfigs.standalone': 'Separate configurations',
            'exportConfigs.servers': '{n} server(s)',
            'exportConfigs.asFile': 'file',
            'exportConfigs.build': 'Export',
            'exportConfigs.back': 'Back',
            'exportConfigs.copyAll': 'Copy all',
            'exportConfigs.linksLabel': 'Links',
            'exportConfigs.filesLabel': 'Available as files',
            'exportConfigs.filesHint': 'These protocols have no link form, so they are exported as .conf files.',
            'exportConfigs.download': 'Download',
            'exportConfigs.copied': 'Copied to clipboard',
            'exportConfigs.copyFailed': 'Could not copy — select the text and copy it manually',
            'exportConfigs.selectAtLeastOne': 'Pick at least one item',
            'exportConfigs.nothing': 'Nothing to export',
            'exportConfigs.noLinks': 'The picked items have no link form — see the files below.',
            'vpn.add': 'Add',
            'vpn.servers': 'VPN Servers',
            'vpn.activeConfig': 'Active configuration',
            'vpn.uptime': 'Uptime',
            'vpn.server': 'Server',
            'vpn.configsCount': 'Configurations',
            'vpn.domainsCount': 'Domains',
            'vpn.upload': 'UPLOAD',
            'vpn.download': 'DOWNLOAD',
            'vpn.connections': 'CONNECTIONS',
            'vpn.autostart': 'Autostart on boot',
            
            // Routing policies
            'routing.direct': 'All traffic direct, VPN not used',
            'routing.split': 'Everything direct, the list set goes through VPN',
            'routing.vpnprimary': 'Everything through VPN, the list set goes direct',
            'routing.fullvpn': 'Full VPN (all traffic)',
            'routing.disabled': 'VPN disabled for this segment',
            'routing.policyLabel': 'Routing mode',
            'routing.policy.direct': 'Direct',
            'routing.policy.split': 'Direct primary',
            'routing.policy.vpnprimary': 'VPN primary',
            'routing.policy.fullvpn': 'Full VPN',
            'routing.policy.fullvpnShort': 'VPN',
            
            // Segments
            'segments.title': 'Network Segments',
            'segments.refresh': 'Refresh',
            'segments.name': 'Segment',
            'segments.network': 'Network',
            'segments.policy': 'Policy',
            'segments.devices': 'devices',
            
            // Domains
            'domains.title': 'Domain Routing',
            'domains.description': 'Domains routed through VPN',
            'domains.tcpudp.title': 'TCP+UDP Domains',
            'domains.udponly.title': 'UDP-only Domains',
            'domains.placeholder': 'Enter domains, one per line',
            'domains.save': 'Save',
            'domains.saved': 'Domain list saved',
            'domains.hint': 'Enter domain names without http://, one per line. Example: youtube.com',
            
            // Subnets
            'subnets.title': 'IP Subnet Routing',
            'subnets.description': 'IP subnets routed through VPN',
            'subnets.tcpudp.title': 'TCP+UDP Subnets',
            'subnets.udponly.title': 'UDP-only Subnets',
            'subnets.placeholder': 'Enter subnets in CIDR format, one per line',
            'subnets.save': 'Save',
            'subnets.saved': 'Subnet list saved',
            'subnets.hint': 'Enter subnets in CIDR format. Example: 8.8.8.0/24',
            
            // Auto-update lists
            'autoupdate.title': 'Auto-update Lists',
            'autoupdate.checkbox': 'Automatic domain and subnet list supplementation',
            'autoupdate.source': 'Source',
            'autoupdate.interval': 'Update interval',
            'autoupdate.lastUpdate': 'Last update',
            'autoupdate.never': 'Never',
            'autoupdate.updateNow': 'Update now',
            'autoupdate.hours3': 'Every 3 hours',
            'autoupdate.hours6': 'Every 6 hours',
            'autoupdate.hours12': 'Every 12 hours',
            'autoupdate.hours24': 'Every 24 hours',
            'autoupdate.schedule3': 'Schedule: 00:00, 03:00, 06:00, 09:00, 12:00, 15:00, 18:00, 21:00',
            'autoupdate.schedule6': 'Schedule: 00:00, 06:00, 12:00, 18:00',
            'autoupdate.schedule12': 'Schedule: 00:00, 12:00',
            'autoupdate.schedule24': 'Schedule: 04:00 (once a day)',
            'autoupdate.enabled': 'Auto-update enabled',
            'autoupdate.disabled': 'Auto-update disabled',
            'autoupdate.updating': 'Updating...',
            'autoupdate.success': 'Lists updated successfully',
            'autoupdate.viewFiles': 'View downloaded lists',
            'autoupdate.transferToLocal': 'Transfer to local lists',
            'autoupdate.transferToLocalTitle': 'Copy currently downloaded remote lists into your local lists and disable auto-update',
            
            // Server export/import users
            'server.export': 'Export',
            'server.exportTitle': 'Export VPN server users to a JSON file',
            'server.import': 'Import',
            'server.importTitle': 'Import VPN server users from a JSON file',
            'exportUsers.title': 'Export VPN server users',
            'exportUsers.description': 'Pick the users to export. The downloaded JSON file contains user names and UUIDs. You can re-import it later (e.g. after reinstalling VPN Manager) to restore client connectivity without changing client configs.',
            'exportUsers.selectAll': 'Select all',
            'exportUsers.download': 'Download',
            'exportUsers.downloadStarted': 'Download started',
            'exportUsers.selectAtLeastOne': 'Select at least one user',
            'exportUsers.noUsers': 'No users to export',
            'importUsers.title': 'Import VPN server users',
            'importUsers.description': 'Upload a JSON file previously produced by Export. Existing users with matching names follow the conflict policy below.',
            'importUsers.fileLabel': 'JSON file with users',
            'importUsers.modeLabel': 'If a user with the same name already exists:',
            'importUsers.modeSkip': 'Skip (keep existing)',
            'importUsers.modeOverwrite': 'Overwrite UUID',
            'importUsers.import': 'Import',
            'importUsers.previewTitle': 'File contains {n} user(s):',
            'importUsers.invalidFile': 'Not a valid VPN Manager users export file',
            'importUsers.pickFile': 'Pick a file first',
            'importUsers.summary': 'Added: {added}, overwritten: {overwritten}, skipped: {skipped}, invalid: {invalid}',
            
            // IPSet viewer
            'ipset.viewBtn': 'IPSet',
            'ipset.viewTitle': 'View kernel ipsets and warm-up domains',
            'ipset.title': 'IPSet contents',
            'ipset.groupDomains': 'Domains (filled by dnsmasq)',
            'ipset.groupSubnets': 'Subnets (filled from your subnet lists)',
            'ipset.description': 'Live snapshot of the kernel-level ipsets that drive VPN routing. Domain ipsets are filled by dnsmasq as queries come in; subnet ipsets are loaded from your subnet lists.',
            'ipset.warmupBtn': 'Warm-up domains',
            'ipset.warmupStarting': 'Starting warm-up…',
            'ipset.warmupRunning': 'Warm-up in progress…',
            'ipset.warmupFinished': 'Warm-up finished',
            'ipset.warmupStarted': 'Warm-up started in background',
            'ipset.notLoaded': '(ipset not created)',
            'ipset.truncated': 'truncated, showing first {n} entries',
            'ipset.downloadBtn': 'Download snapshot',
            'ipset.downloadTitle': 'Download a full text snapshot of all ipsets (no truncation)',
            'ipset.downloadStarted': 'Snapshot download started',
            
            // Transfer remote → local modal
            'transferToLocal.title': 'Transfer remote lists to local',
            'transferToLocal.description': 'Copy the currently downloaded remote lists of both sets (ruunblockdomains and ruservices) into your local lists. After transfer, automatic updates will be turned off — your local lists become the only source.',
            'transferToLocal.scopeLabel': 'Scope',
            'transferToLocal.scopeAll': 'all lists (domains and subnets, TCP+UDP and UDP-only)',
            'transferToLocal.scopeDomains': 'domains (TCP+UDP and UDP-only)',
            'transferToLocal.scopeSubnets': 'subnets (TCP+UDP and UDP-only)',
            'transferToLocal.modeReplace': 'Replace local lists with remote',
            'transferToLocal.modeAppend': 'Append remote to existing local lists',
            'transferToLocal.warning': 'A backup of the previous local file is kept in /opt/etc/vpn-manager/backups (last 5).',
            'transferToLocal.confirm': 'Transfer',
            'transferToLocal.success': 'Transferred {n} entries from {f} files; auto-update disabled',
            
            // Failover (auto-switch VPN configs)
            'failover.label': 'Auto-switch server on failure',
            'failover.modeOff': 'Off',
            'failover.modeSubscription': 'Within current subscription',
            'failover.modeAll': 'Across all configs',
            'failover.interval': 'Check interval',
            'failover.lastCheck': 'Last check',
            'failover.checkNow': 'Check now',
            'failover.checkNowTitle': 'Trigger health check immediately',
            'failover.recentSwitches': 'Recent switches',
            'failover.statusOk': 'OK',
            'failover.statusFailed': 'FAILED',
            'failover.noActive': 'no active config',
            'failover.toastOk': 'VPN tunnel is healthy',
            'failover.toastFailed': 'VPN tunnel is unreachable',
            'failover.toastNoActive': 'No active VPN config to check',
            'failover.toastDone': 'Health check completed',
            'failover.toastError': 'Health check request failed: ',
            'failover.checking': 'Checking…',
            
            // Multi-connection mode (several servers at once, multi.cgi)
            'multi.modeSingle': 'One connection',
            'multi.modeSingleWhat': 'one server at a time',
            'multi.modeMulti': 'Several connections',
            'multi.modeMultiWhat': 'several servers, switching on failure',
            'multi.switchedMulti': 'Several-connections mode is on',
            'multi.switchedMultiOff': 'Several servers chosen. The VPN stays off',
            'multi.switchedSingle': 'One-connection mode is on',
            'multi.tileTitle': 'Active connections',
            'multi.counter': "servers: {n} of {limit}",
            'multi.checkNow': 'Check now',
            'multi.checkNowTitle': "Check all servers now (up to 25 s)",
            'multi.checking': "Checking…",
            'multi.lastCheck': 'Last check',
            'multi.never': 'not yet',
            'multi.empty': "No servers chosen. Tick them on the page",
            'notices.removed': 'Server “{name}” has been missing from its subscription for over a day and was removed.',
            'notices.primary': 'The main server is gone; “{name}” is the main server now.',
            'notices.empty': 'All servers of the group left their subscriptions. Switched to “{name}”, which answers.',
            'notices.emptyNone': 'All servers left their subscriptions and no other server answered. Check your subscriptions.',
            'notices.ok': 'Got it',
            'notices.missing': 'not in subscription since {time}',
            'notices.missingTitle': 'The provider no longer lists this server. It keeps working and is removed if it does not come back within a day.',
            'multi.statusMain': "Main",
            'multi.statusReserve': "Backup",
            'multi.strategyPrimary': 'Main server',
            'multi.strategyFastest': 'Fastest',
            'multi.tolBefore': 'Switch to another server when it is faster by',
            'multi.tolAfter': 'ms',
            'multi.tolSetOff': 'Switch threshold: {ms} ms. Saved, the VPN stays off',
            'multi.tolSet': 'Switch threshold: {ms} ms. sing-box restarts — the internet blinks for a couple of seconds',
            'multi.strategyPrimaryHint': "Traffic goes through the main server. If it does not answer, a backup one replaces it.",
            'multi.ivBefore': 'Check the servers',
            'multi.every1': 'every minute',
            'multi.everyN': 'every {n} minutes',
            'multi.every60': 'every hour',
            'multi.ivHint': "Rarer checks save mobile traffic: one check is about 16 KB per server. Servers nothing goes through now are checked less often, once in half an hour.",
            'multi.ivSetOff': 'Servers will be checked {every}. Saved, the VPN stays off',
            'multi.ivSet': 'Servers are checked {every}. sing-box restarts — the internet blinks for a couple of seconds',
            'multi.appliedSkipped': 'Applied. Servers left out because sing-box does not accept them: {n}',
            'multi.errors.skipped': 'sing-box does not accept this server, it cannot be the main one',
            'multi.strategyFastestHint': 'Traffic goes through the fastest server: the router measures all of them {every} and switches only when another one is clearly faster.',
            'multi.strategySet': 'Mode changed',
            'multi.strategySetOff': 'Mode changed. The VPN stays off',
            'multi.statusReturning': 'Moving traffic back…',
            'multi.checkOne': 'Check this server now',
            'multi.queued': 'In the queue',
            'multi.carrying': "In use now",
            'multi.carryingTitle': 'Traffic goes through this server now',
            'multi.makePrimary': 'Make main server',
            'multi.isPrimary': 'Main server',
            'multi.remove': 'Remove from selection',
            'multi.undoRemove': 'Keep this server',
            'multi.pendingAdd': 'will be added',
            'multi.pendingRemove': 'will be removed',
            'multi.ms': 'ms',
            'multi.truncated': '{n} servers of the ticked subscriptions did not fit into the limit of {limit} and are not used',
            'multi.subFit': '{fit} of {n} fit',
            'multi.subFitTitle': 'Only part of this subscription fits into the limit of {limit} servers',
            'multi.countryHint': 'Servers of one country work best together: sites see the same location when the server changes.',
            'multi.selectSub': 'Tick all servers of this subscription',
            'multi.selectServer': 'Use this server',
            'multi.wgDisabled': 'WireGuard and AmneziaWG cannot be combined with other servers. Use them in one-connection mode.',
            'multi.limitReached': 'Limit reached: up to {limit} servers',
            'multi.subTooBig': 'Subscription “{name}” has {n} servers, only {free} more fit (limit {limit}). Tick the servers you need one by one.',
            'multi.pending': 'Selected {n} of {limit} · not applied yet',
            'multi.pendingEmpty': 'Nothing selected · tick at least one server',
            'multi.applyNote': 'VPN restarts: 2–3 s without connection',
            'multi.applyNoteOff': 'The VPN is off and stays off. The choice will work when you turn it on',
            'multi.apply': 'Apply',
            'multi.applying': 'Applying…',
            'multi.reset': 'Cancel',
            'multi.applied': 'Selection applied',
            'multi.appliedOff': 'Selection saved. The VPN stays off',
            'multi.primarySet': 'Main server changed',
            'multi.checkDone': 'Check completed',
            'multi.loadError': 'Could not load the several-connections state: ',
            'multi.errors.limit': 'Too many servers selected: the limit is exceeded',
            'multi.errors.empty': 'Select at least one server',
            'multi.errors.wireguard': 'WireGuard and AmneziaWG cannot be used in several-connections mode',
            'multi.errors.notFound': 'A selected server no longer exists. Refresh the page.',
            'multi.errors.apply': 'Could not build the configuration for the selected servers',
            'multi.errors.start': 'The configuration was applied, but the VPN did not start',
            'multi.errors.startEmpty': 'The VPN was not turned on: none of the chosen servers exists any more. Choose servers in “All servers”.',
            'multi.errors.notMulti': 'The mode was changed on another device. Refresh the page.',
            'multi.startMissing': 'The VPN is on. Chosen servers that no longer exist: {n}, it works without them.',
            'multi.startSkipped': 'The VPN is on. Servers whose settings do not fit: {n}, it works without them.',
            
            // Remote lists modal
            'remoteLists.title': 'Downloaded Domain and Subnet Lists',
            'remoteLists.tcpudpDomains': 'TCP+UDP Domains',
            'remoteLists.udpDomains': 'UDP Domains',
            'remoteLists.tcpudpSubnets': 'TCP+UDP Subnets',
            'remoteLists.udpSubnets': 'UDP Subnets',
            
            // VPN Server
            'server.title': 'VPN Server',
            'server.status': 'Status',
            'server.running': 'Running',
            'server.stopped': 'Stopped',
            'server.start': 'Start',
            'server.stop': 'Stop',
            'server.restart': 'Restart',
            'server.port': 'Port',
            'server.method': 'Method',
            'server.serverKey': 'Server Key',
            'server.protocol': 'Protocol',
            'server.users': 'Users',
            'server.addUser': 'Add User',
            'server.noUsers': 'No users configured',
            'server.username': 'Username',
            'server.password': 'Password',
            'server.showQR': 'Show QR',
            'server.copyLink': 'Copy Link',
            'server.deleteUser': 'Delete User',
            
            // IPv6
            'ipv6.title': 'IPv6 Settings',
            'ipv6.enabled': 'IPv6 Enabled',
            'ipv6.disabled': 'IPv6 Disabled',
            'ipv6.enable': 'Enable IPv6',
            'ipv6.disable': 'Disable IPv6',
            'ipv6.pending': 'Pending...',
            
            // Modals
            'modal.close': 'Close',
            'modal.save': 'Save',
            'modal.cancel': 'Cancel',
            'modal.confirm': 'Confirm',
            'modal.delete': 'Delete',
            
            // Config modal
            'configModal.titleAdd': 'Add VPN Configuration',
            'configModal.titleEdit': 'Edit server',
            'configModal.name': 'Name',
            'configModal.namePlaceholder': 'My VPN server',
            'configModal.server': 'Server address',
            'configModal.serverPlaceholder': 'example.com or 1.2.3.4',
            'configModal.port': 'Port',
            'configModal.protocol': 'Protocol',
            'configModal.importLink': 'Or paste a link',
            'configModal.importPlaceholder': 'ss://, vless://, vmess://, trojan://, hysteria2://, wg://',
            'configModal.required': '*',
            
            // Config modal - IPv6
            'configModal.ipv6Enable': 'Enable IPv6',
            'configModal.ipv6Hint': 'Enables IPv6 on router when this configuration is activated. Disabled by default — not all VPN servers support IPv6.',
            'configModal.ipv6Warning': '⚠️ Change will apply within 1 minute after saving',
            
            // Config modal - Shadowsocks
            'configModal.password': 'Password',
            'configModal.passwordPlaceholder': 'Shadowsocks password',
            'configModal.encryptionMethod': 'Encryption method',
            'configModal.ssPlugin': 'Disguise of the connection',
            'configModal.ssPluginNone': 'None, plain Shadowsocks',
            'configModal.ssPluginV2ray': 'As a website (v2ray-plugin)',
            'configModal.ssPluginObfs': 'As web traffic (simple-obfs)',
            'configModal.ssPluginHint': 'Must be the same as on the server. A link fills this in by itself.',
            'configModal.ssPluginHost': 'Name of the website to look like',
            'configModal.ssPluginPath': 'Path on the website',
            'configModal.ssPluginTls': 'Secure website (HTTPS)',
            'configModal.ssPluginExtra': 'Other settings of the disguise',
            'configModal.ssPluginExtraHint': 'As the owner of the server gave them, separated by “;”. Usually nothing to change here.',
            'configModal.ssPluginUdpHint': 'Keep it on with this disguise: calls, games and some video do not work without it.',
            'configModal.ssObfsUdpHint': 'With this disguise usually off: calls and games go to the server directly, not disguised. Turn it on only if the owner of the server says it can do this.',
            'configModal.udpOverTcp': 'UDP over TCP',
            'configModal.udpOverTcpHint': 'Enable if server does not support native UDP. Disable for better VoIP performance (WhatsApp calls on PC).',
            'configModal.showPassword': 'Show password',
            
            // Config modal - VLESS
            'configModal.vlessInfo': 'sing-box Extended: Supports TCP, WebSocket, gRPC, XHTTP transports.',
            'configModal.flow': 'Flow',
            'configModal.flowNone': 'None',
            'configModal.flowVision': 'xtls-rprx-vision (recommended)',
            'configModal.security': 'Security',
            'configModal.fingerprint': 'Browser fingerprint (uTLS)',
            'configModal.mlkem': 'New Reality (X25519MLKEM768)',
            'configModal.mlkemHint': 'For servers on a newer Xray that fail with "reality verification failed" while other apps connect. Use with the chrome fingerprint: in this sing-box build "firefox" is Firefox 120 and lacks this key share. Older servers may stop working with it — turn it on only where needed.',
            
            // Config modal - VMess
            'configModal.encryption': 'Encryption',
            
            // Config modal - Trojan
            'configModal.trojanPasswordPlaceholder': 'Trojan password',
            'configModal.hy2PasswordPlaceholder': 'Hysteria2 password',
            'configModal.hy2ObfsPassword': 'Obfuscation password (salamander)',
            'configModal.hy2ObfsPlaceholder': 'Leave empty if not used',
            'configModal.skipCertVerify': 'Skip certificate verification',
            
            // Config modal - WireGuard
            'configModal.privateKey': 'Private Key',
            'configModal.peerPublicKey': 'Peer Public Key',
            'configModal.localAddress': 'Local address',
            'configModal.localAddressHint': 'Client IP address in WireGuard network',
            'configModal.presharedKey': 'Pre-shared Key',
            'configModal.optional': 'Optional',
            'configModal.showKey': 'Show key',
            
            // Subscription modal
            'subModal.titleAdd': 'Add Subscription',
            'subModal.titleEdit': 'Edit Subscription',
            'subModal.name': 'Subscription name',
            'subModal.url': 'Subscription URL',
            'subModal.update': 'Update subscription',
            
            // Logs
            'logs.title': 'Logs',
            'logs.singbox': 'sing-box',
            'logs.boot': 'Boot',
            'logs.autoinstall': 'Auto-Install',
            'logs.installer': 'Installer',
            'logs.vpnmanager': 'Split-KVN',
            'logs.refresh': 'Refresh',
            'logs.download': 'Download',
            'logs.clear': 'Clear',
            
            // Auth
            'auth.title': 'Authorization',
            'auth.password': 'Password',
            'auth.login': 'Login',
            'auth.logout': 'Logout',
            'auth.changePassword': 'Change password',
            'auth.newPassword': 'New password',
            'auth.confirmPassword': 'Confirm password',
            'auth.setPassword': 'Set Password',
            'auth.wrongPassword': 'Wrong password',
            'auth.passwordChanged': 'Password changed successfully',
            'auth.firstLogin': 'First login. Please set a password.',
            
            // Common / Actions
            'actions.copy': 'Copy',
            'actions.retry': 'Retry',
            'common.settings': 'Settings',
            'vpn.status': 'VPN Status',
            'common.loading': 'Loading...',
            'common.error': 'Error',
            'common.success': 'Success',
            'common.warning': 'Warning',
            'common.info': 'Info',
            'common.yes': 'Yes',
            'common.no': 'No',
            'common.on': 'On',
            'common.off': 'Off',
            'common.enabled': 'Enabled',
            'common.disabled': 'Disabled',
            'common.apply': 'Apply',
            'common.reset': 'Reset',
            'common.refresh': 'Refresh',
            'common.actions': 'Actions',
            'time.h': 'h',
            'time.min': 'min',
            
            // Errors
            'error.network': 'Network error',
            'error.server': 'Server error',
            'error.auth': 'Authentication required',
            'error.unknown': 'Unknown error',
            
            // Auth additional
            'auth.username': 'Username',
            'auth.forgotPassword': 'Forgot password?',
            'auth.recoveryTitle': 'Access Recovery',
            'auth.recoverySubtitle': 'Enter recovery code',
            'auth.recoveryCode': 'Recovery code',
            'auth.recoveryHint': 'The code you saved when setting your password',
            'auth.recover': 'Recover access',
            'auth.backToLogin': '← Back to login',
            'auth.changePasswordTitle': 'Change Password',
            'auth.changePasswordSubtitle': 'Required on first login',
            'auth.passwordMinLength': 'Minimum 8 characters',
            'auth.setupTitle': 'Access Setup',
            'auth.setupSubtitle': 'Choose authorization mode',
            'auth.localOnlyInfo': 'Split-KVN is accessible only from the local network of the router. Internet access is not possible.',
            'auth.noPassword': 'No password',
            'auth.noPasswordDesc': 'Quick access without authorization',
            'auth.setPasswordDesc': 'Protection against unauthorized access',
            
            // Onboarding
            'onboarding.tip': '💡 Tip',
            'onboarding.setPasswordHint': 'You can set a password to protect Split-KVN',
            'onboarding.gotIt': 'Got it',
            
            // VPN additional
            'vpn.loadingConfigs': 'Loading configurations...',
            'vpn.autostartTooltip': 'Automatically start VPN on router boot',
            
            // Domains additional
            'domains.editorHint': 'One domain per line. Subdomains are included automatically.',
            'domains.udponly.hint': 'One domain per line. TCP traffic to these domains will NOT go through VPN.',
            'domains.tcpudp.placeholder': '# TCP+UDP domains - all traffic through VPN\n# One domain per line:\nyoutube.com\nnetflix.com\nopenai.com',
            'domains.udponly.placeholder': '# UDP-only domains - only UDP through VPN\n# TCP to these domains goes directly\ndiscord.com\ntwitch.tv\nzoom.us',
            
            // Subnets additional
            'subnets.editorHint': 'Format: CIDR (e.g., 157.240.0.0/16). One address per line.',
            'subnets.udponly.hint': 'Format: CIDR. TCP traffic to these subnets will NOT go through VPN.',
            'subnets.tcpudp.placeholder': '# IP subnets for TCP+UDP routing\n# CIDR format:\n157.240.0.0/16\n31.13.0.0/16',
            'subnets.udponly.placeholder': '# IP subnets for UDP-only routing\n# TCP to these addresses goes directly\n# Example for Telegram:\n# 91.108.4.0/22',
            
            // Common additional
            'common.upload': 'Upload',
            'common.download': 'Download',
            'common.uploadFile': 'Upload from file',
            'common.downloadFile': 'Download to file',
            
            // Server additional
            'server.description': 'VPN Server allows external connections to the router. Client traffic is routed by the same rules as local devices. To connect from the internet, you need to open port. For advanced port forwarding, use the router web interface.',
            'server.credentials': 'Connection Credentials',
            'server.usernameHint': 'Latin letters, digits, - and _',
            'server.userType': 'Connection type',
            'server.userTypeWs': 'Standard (WebSocket)',
            'server.userTypeReality': 'Reality',
            'server.userTypeTls': 'TLS (WebSocket)',
            'server.userTypeXhttp': 'TLS (xhttp)',
            'server.userTypeHint': 'TLS and Reality are encrypted: Happ and other Xray clients accept only those. Each type has its own port: TLS (WebSocket) 8444, TLS (xhttp) 8445, Reality 8443, standard 8388.',
            'server.port': 'Server Port',
            'server.portLabel': 'VPN Server Port',
            'server.portHint': "Valid values: 1024-65535. After a change, users of that type lose the connection: their links and QR codes change and must be sent again. The router's port forward moves by itself.",
            'server.portLabelWs': 'Standard (WebSocket)',
            'server.portLabelTls': 'TLS (WebSocket)',
            'server.portLabelXhttp': 'TLS (xhttp)',
            'server.portLabelReality': 'Reality',
            'server.portChangeWarningType': 'Change the {type} port to {port}?\n\nUsers of this type lose the connection: their links and QR codes change and must be sent again.',
            'server.portChangeWarning': 'All connected VPN clients will lose connection. They will need to reconfigure with new port {port}. Continue?',
            
            // Settings
            'settings.auth': 'Authorization',
            'settings.authHint': 'Split-KVN is only accessible from the local network of the router.',
            'settings.authDisabled': 'Authorization is disabled. Any user on the local network has access.',
            'settings.enablePassword': 'Enable password',
            'settings.disablePassword': 'Disable password',
            'settings.currentPassword': 'Current password',
            'settings.webInterface': 'Web Interface',
            'settings.webPort': 'Split-KVN Port',
            'settings.changePort': 'Change',
            'settings.restarting': 'Restarting...',
            'settings.portHint': 'Valid values: 1024-65535. After changing port, you will need to navigate to the new address.',
            'settings.updates': 'Updates',
            'settings.autoUpdate': 'Install updates automatically',
            'settings.updateInstalled': 'Installed:',
            'settings.updateAvailable': 'Available:',
            'settings.updateCheck': 'Check',
            'settings.updateNow': 'Update now',
            'settings.updateSource': 'Update source',
            'settings.updateSourceHint': 'Address of the published release manifest. Empty means updates are switched off entirely.',
            'settings.updateHeld': 'This release is waiting to be cleared for rollout. "Update now" installs it anyway.',
            'settings.updateRunning': 'Updating, usually under a minute. The panel may reload briefly.',
            'settings.updating': 'Updating…',
            'settings.updateNone': 'No newer release published.',
            'settings.updateNoSource': 'Update source is not set.',
            'settings.confirmUpdateNow': 'Install the available release now? A backup is taken first and rolled back if it fails.',
            'updateFail.unreachable': 'Could not reach the update source.',
            'updateFail.badManifest': 'The update source answered with something unreadable.',
            'updateFail.noSource': 'Update source is not set.',
            'updateFail.download': 'The release archive could not be downloaded.',
            'updateFail.checksum': 'Checksum did not match — the archive was refused.',
            'updateFail.archive': 'The archive is not a valid installer — nothing was changed.',
            'updateFail.backup': 'Backup failed, so the update was not started.',
            'updateFail.install': 'Installation failed and was rolled back.',
            'updateFail.selfCheck': 'The router did not pass its check after the update and was rolled back.',
            'updateFail.noSha': 'sha256sum is missing on the router, unverified code is refused.',
            'updateFail.tooBig': 'The archive is larger than expected and was refused.',
            'settings.updateCheckedAt': 'Checked: {time}',
            'settings.systemInfo': 'System Information',
            'settings.version': 'Version:',
            'settings.singboxVersion': 'sing-box engine:',
            'settings.uptime': 'System uptime:',
            'settings.memory': 'Memory:',
            'settings.disk': 'Disk /opt:',
            'settings.portChangeTitle': '⚠️ Web Interface Port Change',
            'settings.portChangeMessage': 'After saving, Split-KVN will be available at the new address:',
            'settings.portChangeNote': 'This page will stop working. You will need to navigate to the new address.',
            'settings.saveAndRedirect': 'Save and redirect',
            'settings.portChangeSuccess': '✅ Port changed',
            'settings.portChangeNowAvailable': 'Split-KVN is now available at:',
            'settings.autoRedirect': 'Auto-redirect in',
            'settings.seconds': 'sec',
            'settings.redirectNow': 'Redirect now',
            'settings.remoteLists': 'Remote Lists Source',
            'settings.listsSourceUrl': 'Base URL for remote lists',
            'settings.save': 'Save',
            'settings.resetToDefault': 'Reset',
            'settings.listsSourceWarning': '⚠️ Warning: The remote source must contain 4 text files with exact names: tcp_udp_domains.txt, udp_domains.txt, tcp_udp_subnets.txt, udp_subnets.txt. If remote lists are unavailable, routing will use local lists only (empty by default).',
            'settings.confirmResetListsSource': 'Reset remote lists source URL to default?',
            'devpolicy.title': 'Device policies',
            'devpolicy.intro': 'Here our routing modes become available in the router\'s own control panel. There you can give any device — a phone, a laptop, a TV — its own policy, no matter how and where it is connected.',
            'tab.devpolicy': 'Device policies',
            'devpolicy.d.fullvpn': 'Everything through the VPN. No VPN — no internet.',
            'devpolicy.d.vpnprimary': 'Russian sites direct, the rest through the VPN.',
            'devpolicy.d.split': 'Sites from the VPN list through the VPN, the rest direct.',
            'devpolicy.d.direct': 'Everything direct, the VPN is not used.',
            'devpolicy.h1': '1. Policies in the router',
            'devpolicy.h2': '2. How to put a device on a policy',
            'devpolicy.s1': 'Step 1. Open the client list in the router control panel',
            'devpolicy.s1link': 'Open the client list →',
            'devpolicy.s1hint': '(new tab). You need the router administrator login and password.',
            'devpolicy.s2': 'Step 2. Click the device',
            'devpolicy.s2hint': 'The device must be in "Registered clients". If it is not there, register it first (it may be listed under the unregistered ones).',
            'devpolicy.s3': 'Step 3. Choose a "SplitKVN …" access policy',
            'devpolicy.s3hint': 'The change is saved at once.',
            'devpolicy.s4': 'Step 4. Cable and Wi-Fi are two devices for the router',
            'devpolicy.s4a': 'Anything that can connect both ways — a laptop, a computer, a TV, a TV box — has one address for cable and another for Wi-Fi: give the policy to both, even if right now it is connected only one way.',
            'devpolicy.s4b': 'iPhone, iPad, Mac and Android use a different "private" address in each Wi-Fi network by default. Turn it off for the home network, or the router will not recognise the device: iPhone/iPad — Settings → Wi-Fi → (i) next to the network → Private Wi-Fi Address → Off; Mac — System Settings → Wi-Fi → Details → Private Wi-Fi address → Off; Android — Wi-Fi → network → Privacy → Use device MAC.',
            'devpolicy.s5': 'How to check',
            'devpolicy.s5a': 'On the device open 2ip.ru and any foreign "what is my IP" site. With "VPN primary" 2ip.ru shows your home address and the foreign site shows the VPN address.',
            'devpolicy.hint': 'Put a single device on a routing policy, whatever segment, cable or Wi-Fi it uses.',
            'devpolicy.needTitle': 'The router firmware needs the "Proxy client" component.',
            'devpolicy.needText': 'Without it the router cannot do these policies.',
            'devpolicy.need1': 'Open {link}.',
            'devpolicy.need1Link': 'the router control panel → General settings',
            'devpolicy.need2': '"Component options" → tick "Proxy client" → "Install update".',
            'devpolicy.need3': 'The router restarts (about 5 minutes without internet). Then come back and press "Create in the router".',
            'devpolicy.whereTitle': 'Where this is in the router control panel:',
            'devpolicy.linkConnections': 'Proxy connections',
            'devpolicy.linkConnectionsPath': 'Internet → Other connections → Proxy',
            'devpolicy.linkPolicies': 'Access policies',
            'devpolicy.linkPoliciesPath': 'Internet → Connection priorities → Internet access policies',
            'devpolicy.linkDevices': 'Assign a device',
            'devpolicy.linkDevicesPath': 'Device list → device → Internet access policy → "SplitKVN …"',
            'devpolicy.inRouter': '✓ in the router ({name})',
            'devpolicy.notInRouter': 'not in the router',
            'devpolicy.wrongPort': 'the router uses port {port} — the connection points elsewhere',
            'devpolicy.portWillChange': 'port changed: in the router {old} → will be {new}',
            'devpolicy.port': 'port {port}',
            'devpolicy.edit': '✎ change',
            'devpolicy.newPort': 'New port:',
            'devpolicy.cancel': 'cancel',
            'devpolicy.portsWarning': '<strong>⚠️ Danger zone.</strong> Change the port only if you know why. If you don\'t know what this is, you most likely don\'t need it.',
            'devpolicy.btnCreate': 'Create in the router',
            'devpolicy.btnUpToDate': 'Up to date',
            'devpolicy.btnUpToDateHint': 'Everything matches — nothing to do',
            'devpolicy.btnSave': 'Save and update',
            'devpolicy.btnFix': 'Fix in the router',
            'devpolicy.btnDelete': 'Remove from the router',
            'devpolicy.btnDeleteNone': 'Nothing to remove',
            'devpolicy.deleteConfirm': 'Remove "{name}" from the router? Devices on this policy go back to normal routing.',
            'devpolicy.done': 'Done',
            'devpolicy.removed': 'Removed from the router',
            'devpolicy.p.fullvpn': 'VPN only',
            'devpolicy.p.vpnprimary': 'VPN primary',
            'devpolicy.p.split': 'Direct primary',
            'devpolicy.p.direct': 'Direct',
            'settings.dangerZone': '⚠️ Danger Zone',
            'settings.dangerZoneDescription': 'Advanced settings that can break DNS and VPN functionality. Only change if you know what you\'re doing.',
            'settings.dnsmasqPort': 'Internal dnsmasq Port',
            'settings.dnsmasqPortWarning': '🔴 CRITICAL: This port is used internally for DNS routing. Changing it requires full system restart (dnsmasq, iptables, sing-box). Incorrect configuration may break all DNS resolution. Default value is 5354. Only change if you have port conflict.',
            'settings.confirmChangeDnsmasqPort': 'CRITICAL: Changing dnsmasq port to {port} will restart all VPN services. DNS may be temporarily unavailable. Current default is {default}. Are you absolutely sure?',
            'backup.title': 'Backup & Restore',
            'backup.hint': 'One file with configurations, subscriptions, the active server, VPN server users, your lists, segment policies and settings. The panel password is not included.',
            'backup.download': 'Download backup',
            'backup.downloadStarted': 'Backup download started',
            'backup.restoreLabel': 'Restore from file',
            'backup.restoreHwid': 'Also restore the router ID (HWID)',
            'backup.restoreHwidHint': 'Turn on when moving to another router, so HWID-protected subscriptions keep working. Leave off when restoring on the same router.',
            'backup.restore': 'Restore',
            'backup.warning': 'The file contains subscription links and server keys: keep it like a password. Restoring replaces all current configurations and briefly interrupts the VPN; the current state is saved on the router first.',
            'backup.chooseFile': 'Choose a backup file first',
            'backup.confirmRestore': 'Replace all configurations, subscriptions, VPN server users, lists and settings with the contents of this file? The VPN will be interrupted for a few seconds. The current state is saved on the router first.',
            'backup.restored': 'Restored: {configs} configurations, {subscriptions} subscriptions, {users} VPN server users. Reloading...',
            'backup.restoreFailed': 'Restore failed',
            'backup.empty': 'the file is empty',
            'backup.tooLarge': 'the file is too large',
            'backup.notArchive': 'not a backup archive',
            'backup.badEntry': 'the archive contains unexpected files',
            'backup.notManagerBackup': 'not a VPN Manager backup',
            'backup.badJson': 'the backup contains damaged data',
            'backup.snapshotFailed': 'could not save the current state, nothing was changed',
            'backup.internal': 'internal error',
            'backup.downloadFailed': 'Backup download failed',
            'settings.logTitle': 'Log',
            'settings.logHint': 'The log is kept in the router\'s RAM to spare the USB drive, and starts empty after a reboot. Warnings and errors are copied to the drive once a day.',
            'settings.verboseOn': 'Detailed log for 1 hour',
            'settings.verboseOff': 'Turn detailed log off',
            'settings.verboseActiveUntil': 'Detailed log is on until {time}: every connection is recorded.',
            'settings.verboseInactive': 'Normal log: warnings and errors only.',
            'settings.verboseConfirm': 'Switching the log level restarts sing-box: the VPN pauses for a few seconds. Continue?',
            'settings.verboseEnabled': 'Detailed log is on for 1 hour',
            'settings.verboseDisabled': 'Detailed log is off',
            'logs.download': 'Download',
            'logs.downloadHint': 'Download the whole log as a text file',
            'logs.downloadFailed': 'Log download failed',
            'backup.unauthorized': 'the session has expired, log in again',
            'Authorization required': 'the session has expired, log in again',
            'backup.activeMissing': 'The active server from the backup was not found in it, so no server is active now. Pick one on the VPN tab.',
            
            // Confirm
            'confirm.areYouSure': 'Are you sure?',
            
            // Logs additional
            'logs.install': 'Install',
            'logs.copyLog': 'Copy log',
            'logs.copy': 'Copy',
            'logs.selectLog': 'Select a log to view...',
            
            // Import
            'import.title': 'Import Configuration',
            'import.file': 'File (.conf)',
            'import.subscription': 'Subscription',
            'import.tabLink': 'URL / subscription',
            'import.linkLabel': 'Server link or subscription link',
            'import.linkHint': 'A server link (Shadowsocks, VLESS, VMess, Trojan, Hysteria2) adds one server; an https:// link adds a subscription.',
            'import.configUrl': 'Configuration URL',
            'import.supportedProtocols': 'Supported: Shadowsocks, VLESS, VMess, Trojan, Hysteria2',
            'import.subscriptionUrl': 'Subscription URL',
            'import.subscriptionName': 'Subscription Name',
            'import.subscriptionNameHint': 'Optional. If not specified, it will be detected automatically.',
            'import.supportedFormats': 'Supported subscription formats',
            'import.supportedServerProtocols': 'Supported server protocols',
            'import.autoUpdate': 'Auto-update',
            'import.serversFound': 'Servers found',
            'import.configName': 'Configuration Name',
            'import.wgConfigFile': 'WireGuard configuration file',
            'import.selectOrDrag': 'Select file or drag here',
            'import.pasteContent': 'Or paste file content',
            'import.preview': 'Preview:',
            'import.validate': 'Validate',
            'import.addSubscription': 'Add subscription',
            'import.label.protocol': 'Protocol',
            'import.label.name': 'Name',
            'import.label.server': 'Server',
            'import.label.port': 'Port',
            'import.label.method': 'Method',
            'import.label.plugin': 'Disguise',
            'import.label.security': 'Security',
            'import.label.address': 'Address',
            
            // QR
            'qr.title': 'QR Code',
            
            // Remote lists additional
            'remoteLists.updated': 'Updated',
            
            // Recovery
            'recovery.saveCode': '⚠️ Save your recovery code!',
            'recovery.screenshot': '📱 Take a screenshot or save the code to a messenger/notes.',
            'recovery.needForPassword': 'You will need this code if you forget your password.',
            'recovery.lostWarning': '⚠️ If you lose the code and forget your password, you will need to reset Split-KVN settings via SSH.',
            'recovery.iSavedCode': 'I saved the code',
            
            // Routing tile
            'routing.refreshSegments': "Refresh the home networks",
            'routing.showAllSegments': "Show all home networks",
            'routing.hideSegments': 'Hide segments',
            
            // IPv6 toggle
            'ipv6.toggle': 'Enable/disable IPv6',
            
            // VPN Server tab
            'server.attention': 'Attention',
            'server.dontAddToVpn': 'Don\'t add {method} to VPN.',
            'server.ddnsInfo': 'Links will remain working when IP changes.',
            'server.important': 'Important',
            'server.dontAddIpServices': 'Don\'t add to VPN:',
            'server.transport': 'Transport',
            'server.server': 'Server',
            'server.notDefined': 'not_defined',
            'server.passwordFormat': 'To connect, use full password in format:',
            'server.serverKeyUserKey': 'SERVER_KEY:USER_KEY',
            'server.dataNotFound': 'Data not found',
            'server.rename': 'Rename',
            'server.renameUser': 'Rename User',
            'server.newUsername': 'New Username',
            'server.confirmDeleteText': 'Are you sure you want to delete user',
            'server.regenerateKey': 'Generate new {type}',
            'server.deleteUser': 'Delete user',
            'server.password': 'Password:',
            'server.link': 'Link:',
            'server.copyPassword': 'Copy password',
            'server.copyLink': 'Copy link',
            'server.showQr': 'Show QR code',
            'server.recommendDdns': 'It\'s recommended to use DDNS link — it will remain working when IP address changes.',
            'server.disabled': 'VPN server is disabled',
            'server.noUsers': 'No users — connection not possible. Add a user to activate VPN server.',
            
            // VPN check dialog
            'vpnCheck.title': 'VPN Check',
            'vpnCheck.active': 'VPN active',
            'vpnCheck.inactive': 'VPN inactive',
            'vpnCheck.currentIp': 'Current IP',
            'vpnCheck.vpnServer': 'VPN server',
            'vpnCheck.notConfigured': 'not configured',
            'vpnCheck.status': 'Status',
            
            // Segments
            'segments.vpnClients': 'VPN clients',
            'segments.port': 'port',
            
            // Dialog buttons
            'dialog.cancel': 'Cancel',
            'dialog.ok': 'OK',
            
            // Subscription dialogs
            'subscription.editWarningTitle': 'Edit server from subscription',
            'subscription.editWarningMessage': 'This server is from a subscription. Your changes may be overwritten when subscription updates. Edit only if you know what you are doing.',
            'subscription.deleteWarningTitle': 'Delete server from subscription',
            'subscription.deleteWarningMessage': 'This server is from subscription "{name}". It may reappear on next subscription update. Delete?',
            'subscription.subscription': 'Subscription',
            'subscription.updated': 'Updated',
            'subscription.autoEvery': 'Auto: every',
            'subscription.hours': 'h',
            'subscription.days': 'd',
            'subscription.expired': 'Expired',
            'subscription.expiresIn': 'Expires in',
            'subscription.trafficUsed': 'Traffic used',
            'subscription.downloaded': 'Downloaded',
            'subscription.updateInterval': 'Recommended update interval',
            
            // Config modal
            'configModal.addTitle': 'Add VPN server',
            'configModal.saving': 'Saving...',
            
            // Messages
            'messages.vpnActivated': 'VPN activated successfully',
            'messages.intervalChanged': 'Interval changed',
            
            // IPv6
            'ipv6.on': 'IPv6: ON',
            'ipv6.off': 'IPv6: OFF',
            'ipv6.disabled': 'IPv6 disabled',
            'ipv6.enabled': 'IPv6 enabled (VPN may work unstable)',
            'ipv6.confirmDisable': 'Disable IPv6?\n\nThis is recommended for stable VPN operation.',
            'ipv6.confirmEnable': '⚠️ Enable IPv6?\n\nWARNING: With IPv6 enabled, VPN may not work properly!\nSome traffic may bypass VPN.\n\nContinue?',
            
            // Port 8388
            'port8388.open': 'Port 8388: open',
            'port8388.openBtn': 'Open port 8388',
            'port8388.confirmClose': 'Port 8388 is already open.\n\nClose port? VPN server will become inaccessible from the internet.',
            'port8388.confirmOpen': 'Open port 8388 for VPN server?\n\nThis will allow connections to router as VPN server from internet.',
            
            // Stop VPN dialog
            'stopVpn.title': "Turn VPN off?",
            'stopVpn.message': "All servers and the rules for sites will be turned off. The internet will work directly, without VPN.",
            
            // Import
            'import.enterUrl': 'Enter configuration URL',
            'import.pasteConfig': 'Paste configuration file content',
            'import.awgNotSupported': '⚠️ AmneziaWG is temporarily not supported due to a bug in sing-box-extended. Use regular WireGuard or other protocols.',
            'import.parseError': 'Failed to parse URL',
            'import.parsingError': 'Parsing error',
            
            // Confirm dialog
            'confirm.close': 'Close',
            
            // Subscription management
            'subscription.enterUrl': 'Enter subscription URL',
            'subscription.loading': 'Loading...',
            'subscription.noServersFound': 'No servers with supported protocols found',
            'subscription.andMore': '... and {count} more servers',
            'subscription.addedToast': 'Subscription added ({count} servers)',
            'subscription.updatedToast': 'Subscription updated ({count} servers)',
            'subscription.deleteTitle': 'Delete subscription',
            'subscription.rename': 'Rename',
            'subscription.renamePrompt': 'New name for the subscription:',
            'subscription.renamed': 'Subscription renamed',
            'subscription.deleteMessage': 'Delete subscription "{name}" and all its servers?',
            
            // Config delete
            'config.deleteTitle': 'Delete configuration',
            'config.deleteMessage': 'Delete configuration "{name}"?',
            
            // Domain/subnet lists
            'lists.saving': 'Saving...',
            'lists.savingAndApplying': 'Saving and applying changes...',
            'lists.savedSuccess': 'Saved successfully',
            'lists.domainsSaved': '{type} domains list saved',
            'lists.subnetsSaved': '{type} subnets list saved',
            'lists.invalidLinesSkipped': '{n} invalid line(s) will be skipped during routing',
            'lists.loadedFrom': 'Loaded from {file}',
            'lists.fileLoaded': 'File "{file}" loaded',
            'lists.fileDownloaded': 'File "{file}" downloaded',
            'lists.replaceConfirm': 'Replace current list? (Cancel — append to end)',
            'lists.empty': '(empty)',
            'lists.leadDomains': 'Here are the domain lists for the Direct primary and VPN primary modes. The mode of each network is set on the main page, in the <a href="#routing-tile" class="list-segments-link" data-goto-segments>“Home networks”</a> section.',
            'lists.leadBoth': 'Here are the domain and subnet lists for the Direct primary and VPN primary modes. The mode of each network is set on the main page, in the <a href="#routing-tile" class="list-segments-link" data-goto-segments>“Home networks”</a> section.',
            'lists.leadSubnets': 'Here are the subnet lists for the Direct primary and VPN primary modes. The mode of each network is set on the main page, in the <a href="#routing-tile" class="list-segments-link" data-goto-segments>“Home networks”</a> section.',
            'lists.modeSplit': 'Direct primary',
            'lists.modeSplitWhat': 'these sites go through VPN',
            'lists.modeSplitWhatSubnets': 'these addresses go through VPN',
            'lists.modeVpnPrimary': 'VPN primary',
            'lists.modeVpnPrimaryWhat': 'these sites go direct',
            'lists.modeVpnPrimaryWhatSubnets': 'these addresses go direct',
            'lists.ruleSplit': 'In this mode everything goes <strong>direct</strong>, and the sites from this list go <strong class="list-mode-hl">through VPN</strong>.',
            'lists.ruleSplitSubnets': 'In this mode everything goes <strong>direct</strong>, and the addresses from this list go <strong class="list-mode-hl">through VPN</strong>.',
            'lists.ruleVpnPrimary': 'In this mode everything goes <strong>through VPN</strong>, and the sites from this list go <strong class="list-mode-hl">direct</strong>.',
            'lists.ruleVpnPrimarySubnets': 'In this mode everything goes <strong>through VPN</strong>, and the addresses from this list go <strong class="list-mode-hl">direct</strong>.',
            'lists.inModeNow': 'In this mode now',
            'lists.noSegmentsInMode': 'No network is in this mode now — the list is not used. The mode of a network is set on the main page, in the <a href="#routing-tile" class="list-segments-link" data-goto-segments>“Home networks”</a> section.',
            'lists.whichList': 'Which list to use',
            'lists.otherModeHint': '{mode} uses {list}',
            'lists.bothListsHint': 'If the same site is in both lists, it always goes through VPN.',
            'lists.bothListsHintSubnets': 'If the same address is in both lists, it always goes through VPN.',
            'lists.overlapWarning': '{items} are in the other list too — VPN wins for them.',
            'lists.overlapWarningOne': '{items} is in the other list too — VPN wins for it.',
            'lists.overlapWarningSubnetOne': '{items} is in the other list too — VPN wins for it.',
            'lists.overlapMore': 'and {n} more',
            'lists.descSplitTcpUdp': 'All traffic to these sites goes through VPN.',
            'lists.descSplitTcpUdpSubnets': 'All traffic to these addresses goes through VPN.',
            'lists.descSplitUdpOnly': 'Only UDP to these sites goes through VPN, TCP goes direct.',
            'lists.descSplitUdpOnlySubnets': 'Only UDP to these addresses goes through VPN, TCP goes direct.',
            'lists.descVpnPrimaryTcpUdp': 'All traffic to these sites goes direct, bypassing VPN.',
            'lists.descVpnPrimaryTcpUdpSubnets': 'All traffic to these addresses goes direct, bypassing VPN.',
            'lists.descVpnPrimaryUdpOnly': 'Only UDP to these sites goes direct, TCP goes through VPN.',
            'lists.descVpnPrimaryUdpOnlySubnets': 'Only UDP to these addresses goes direct, TCP goes through VPN.',
            'lists.swapLists': 'Swap the lists',
            'lists.swapConfirm': 'Swap the lists? Then {toVpnPrimary} will be used for VPN primary, and {toSplit} for Direct primary.',
            'lists.unsavedSwitchConfirm': 'The lists have unsaved changes. Switch and discard them?',
            
            // Port change
            'port.changeConfirm': 'Change port to {port}?\n\nAfter change Split-KVN will be available at:\n{url}',
            'port.changed': 'Port changed to {port}. Go to address: {url}',
            
            // Autostart
            'autostart.enabled': 'Autostart enabled',
            'autostart.disabled': 'Autostart disabled',
            
            // Password validation
            'password.mismatch': 'Passwords do not match',
            'password.tooShort': 'Password must be at least 8 characters',
            'password.enterRecovery': 'Enter recovery code',
            
            // Port reserved
            'port.reserved': 'Port {port} is reserved by system',
            
            // VPN Server messages
            'server.started': 'VPN server started',
            'server.stopped': 'VPN server stopped',
            'server.restarted': 'VPN server restarted',
            'server.userAdded': 'User "{name}" added',
            'server.userDeleted': 'User "{name}" deleted',
            'server.userRenamed': 'User "{old}" renamed to "{new}"',
            'server.confirmDelete': 'Delete user "{name}"?',
            'server.enterNewName': 'New name for "{name}":',
            'server.confirmRegenerate': 'Generate new credentials for "{name}"? Old ones will stop working.',
            'server.credentialsUpdated': 'Credentials for "{name}" updated',
            'server.notConfigured': 'VPN server is not configured. Reinstall Split-KVN for automatic setup.',
            'server.tabUsers': 'Users and ports',
            'ts.description': 'The router joins your Tailscale network. From a phone or a laptop you can open the panel and go online through your home, with no ports open to the internet.',
            'ts.notInstalled': 'Not installed',
            'ts.installInfo': 'You need a Tailscale account. The download is about 19 MB and takes about 50 MB on the drive.',
            'ts.install': 'Install Tailscale',
            'ts.installing': 'Installing…',
            'ts.installingInfo': 'Usually takes a minute or two. You can leave this page, the installation goes on.',
            'ts.removing': 'Removing…',
            'ts.foreign': 'Tailscale is already on this router',
            'ts.foreignInfo': 'It was not installed by the panel. The panel can take it over: the login stays, and it will run in the mode that works together with Split-KVN. Your own settings of it (home network access, DNS, exit node, launch options such as a proxy) will be reset.',
            'ts.adopt': 'Let the panel run it',
            'ts.loggedOut': 'Not logged in',
            'ts.loggedOutInfo': 'Get a login link and open it on any device.',
            'ts.login': 'Log in',
            'ts.waitLink': 'Getting a login link…',
            'ts.waitLinkInfo': 'Takes up to half a minute. The VPN has to be on: the router reaches Tailscale through it.',
            'ts.waitLogin': 'Waiting for you to log in',
            'ts.step1': 'Open the link and log in to your Tailscale account.',
            'ts.step2': 'Confirm connecting the router.',
            'ts.step3': 'This page will update by itself.',
            'ts.open': 'Open',
            'ts.copy': 'Copy',
            'ts.cancel': 'Cancel',
            'ts.online': 'Online',
            'ts.offline': 'No connection to Tailscale',
            'ts.offlineInfo': 'The router reaches Tailscale through the VPN. Check that the VPN works.',
            'ts.stopped': 'Tailscale is not running',
            'ts.stoppedInfo': 'It is checked every minute and started by itself. If this does not go away, write to support.',
            'ts.name': 'Name in the network',
            'ts.panel': 'Split-KVN panel over Tailscale',
            'ts.panelHint': 'Opens from any device of your Tailscale network. SSH works at the same address, port {ports}: make sure its password is not the default one. Other devices at home are not reachable.',
            'ts.panelNoPassword': 'Closed: the panel has no password. Set one and the address starts working.',
            'ts.setPassword': 'Set a password',
            'ts.expiry': 'Login is valid until',
            'ts.expiryHint': 'The limit can be switched off on the Tailscale site: Machines → this router → Disable key expiry.',
            'ts.noExpiry': 'no limit',
            'ts.exitTitle': 'Internet through this router',
            'ts.exit': 'Allow exit',
            'ts.exitHint': 'On the phone, choose this router in Tailscale under Exit Node.',
            'ts.policy': 'Rules for the traffic',
            'ts.policyHint': 'The same as for the home segments. One set for all Tailscale devices.',
            'ts.approve': 'One step left.',
            'ts.approveHow': 'Allow the exit on the Tailscale site: Machines → this router → Edit route settings → Use as exit node.',
            'ts.exitOffRules': 'The exit was switched off: the Split-KVN rules for it did not hold. Try switching it on again.',
            'ts.logout': 'Leave the network',
            'ts.remove': 'Remove Tailscale',
            'ts.logoutConfirm': 'The router will leave your Tailscale network. If you opened the panel over Tailscale, the connection will be lost. Leave?',
            'ts.removeConfirm': 'Tailscale will be removed from the router together with its login. If you opened the panel over Tailscale, the connection will be lost. Remove?',
            'ts.removeOwnConfirm': 'The router will leave your Tailscale network and the panel will stop running Tailscale. The package itself stays: it was here before the panel. If you opened the panel over Tailscale, the connection will be lost. Continue?',
            'ts.adoptConfirm': 'Your own Tailscale settings on the router will be reset, launch options such as a proxy included; the login stays. If Tailscale is your only way to this router, have another one ready. Continue?',
            'errors.tsMissing': 'The Tailscale part of Split-KVN is missing. Reinstall the update.',
            'errors.tsStatus': 'Could not read the state of Tailscale',
            'errors.tsBusy': 'Another operation is still running, wait a little',
            'errors.tsNoOwner': 'This router cannot filter Tailscale traffic (firmware model or IPv6 settings), so it cannot be installed safely',
            'errors.tsNoRam': 'Not enough free memory on the router (about 90 MB is needed)',
            'errors.tsNoSpace': 'Not enough space on the drive (about 100 MB is needed)',
            'errors.tsNoPackage': 'The package was not found. Check the internet on the router and try again.',
            'errors.tsInstall': 'Could not install Tailscale. Try again in a few minutes.',
            'errors.tsStart': 'Tailscale did not start',
            'errors.tsLogin': 'The login was not finished. Get a new link.',
            'errors.tsRemove': 'Tailscale was stopped but could not be removed completely. Try again in a few minutes.',
            'errors.tsExit': 'Could not change the exit setting',
            'errors.tsPolicy': 'Could not change the rules',
            'server.lanAccess': 'Access to the panel and home network',
            'server.lanAccessLabel': 'VPN-server clients can reach',
            'server.lanAccessOff': 'No access',
            'server.lanAccessPanel': 'Panel only',
            'server.lanAccessLan': 'Panel and home network',
            'server.lanAccessHint': 'Needs a panel password. Internet traffic of VPN-server clients follows the VPN-server segment policy and does not depend on this setting.',
            'server.lanAccessSaved': 'Access for VPN-server clients saved',
            'server.lanAccessInactive': 'Off for now: the panel has no password (after a password recovery or a reinstall). Set a password and apply again.',
            'server.lanAccessPanelAddress': 'From a phone connected to the VPN server the panel opens at',
            'server.lanAccessPanelOr': 'if the name does not open:',
            'server.lanAccessDisablePasswordConfirm': 'VPN-server clients can reach the panel. Without a password the panel and the router settings are open to everyone connected to the VPN server. Turn the password off only if you trust every VPN-server user completely. Turn it off?',
            'server.userActive': 'User active',
            'server.userSuspended': 'User suspended',
            'server.suspendBtn': 'Suspend',
            'server.activateBtn': 'Activate',
            'server.userSuspendedMsg': 'User "{name}" suspended',
            'server.userResumedMsg': 'User "{name}" resumed',
            'server.unavailable': 'Unavailable',
            'server.notDetermined': 'not determined',
            'server.behindNat': 'Router behind NAT',
            'server.behindNatProbable': 'Router likely behind NAT',
            'server.externalIp': 'External IP',
            'server.externalIpUnknown': 'External IP could not be verified (check services unreachable). The router does not appear to have a directly-reachable public IP.',
            'server.natWarning': 'To connect from internet, router must have external static IP address. Contact your ISP.',
            'server.directIp': 'Direct public IP',
            'server.directIpInfo': 'Router has a publicly-reachable IP — incoming connections from the internet should work',
            
            // Logs
            'logs.loading': 'Loading...',
            'logs.fileNotExists': 'Log file does not exist',
            'logs.empty': '(log empty)',
            'logs.info': '{path} • {lines} lines • {size} KB',
            'logs.error': 'Error',
            'logs.confirmClear': 'Clear log "{name}"?',
            'logs.confirmClearAll': 'Clear ALL logs? This cannot be undone.',
            'logs.clearAll': 'Clear All',
            'logs.qrError': 'QR code generation error',
            'logs.qrLibNotLoaded': 'QR code library not loaded',
            
            // Auto-update
            'autoupdate.lastUpdate': 'Last update',
            'autoupdate.never': 'never',
            'autoupdate.enabledMsg': 'Auto-update enabled',
            'autoupdate.disabledMsg': 'Auto-update disabled',
            'autoupdate.intervalChanged': 'Interval changed: {interval}',
            'autoupdate.updateError': 'Update error',
            
            // Remote lists
            'remoteLists.updated': 'Updated',
            'remoteLists.loading': 'Loading...',
            
            // AmneziaWG
            'awg.description': 'AmneziaWG — WireGuard modification with obfuscation for DPI bypass. Parameters Jc, Jmin, Jmax, S1, S2, H1-H4 must match the server.',
            'awg.localAddress': 'Local address',
            'awg.signatures': 'Signature packets I1–I5 (AmneziaWG 1.5+)',
            'awg.v30': 'AmneziaWG 3.0: header protection and timings',
            'awg.seconds': 's',
            'awg.localAddressHint': 'Client IP address in the network',
            'awg.obfuscationParams': 'Obfuscation parameters',
            'awg.minJunk': 'Min junk',
            'awg.maxJunk': 'Max junk',
            
            // Errors
            'errors.connection': 'Connection error',
            'errors.network': 'Network error',
            'errors.loading': 'Loading error',
            'errors.saving': 'Save error',
            'errors.deleting': 'Delete error',
            'errors.unknown': 'Unknown error',
            'errors.vpnStart': 'VPN start error',
            'errors.vpnStop': 'VPN stop error',
            'errors.noLastActiveConfig': 'No last active configuration found. Please activate a VPN configuration first.',
            'errors.vpnActivation': 'Activation error',
            'errors.copyFailed': 'Copy error',
            'errors.readFile': 'File read error',
            'errors.portRequired': 'Enter port number',
            'errors.portRange': 'Port must be between 1024-65535',
            'errors.portReserved': 'Port {port} is reserved by system',
            'errors.passwordMismatch': 'Passwords do not match',
            'errors.currentPasswordRequired': 'Enter current password',
            'errors.checkSubscription': 'Check subscription first',
            'errors.loadDomains': 'Failed to load domain list',
            'errors.loadSubnets': 'Failed to load subnet list',
            'errors.loadConfigs': 'Failed to load configurations',
            'errors.policyFailed': 'Failed to save policy',
            'errors.listBindingSame': 'The two modes must use different lists',
            'errors.vpnLanAccessNeedsPassword': 'Set a panel password first: without it the panel is open to every VPN-server user. You can turn the password off later, with a warning.',
            'errors.vpnLanAccessPasswordRisk': 'VPN-server clients can reach the panel: without a password it is open to all of them.',
            'errors.vpnLanAccessFailed': 'Could not save access for VPN-server clients',
            'errors.listBindingFailed': 'Failed to save the lists for the modes',
            'errors.segmentsUpdate': "Failed to update the home networks",
            'errors.qrModalNotFound': 'QR code modal not found',
            'errors.serverStart': 'Start error',
            'errors.serverStop': 'Stop error',
            'errors.serverRestart': 'Restart error',
            'errors.serverAdd': 'Add error',
            'errors.serverDelete': 'Delete error',
            'errors.serverRename': 'Rename error',
            'errors.serverRegenerate': 'Regenerate error',
            'errors.invalidName': 'Name can only contain latin letters, numbers, - and _',
            'errors.portChange': 'Port change error',
            'errors.serverPortChange': 'Failed to change VPN server port',
            'errors.urlRequired': 'URL is required',
            'errors.urlInvalid': 'URL must start with http:// or https://',
            'errors.listsSourceSave': 'Failed to save lists source URL',
            'errors.listsSourceReset': 'Failed to reset lists source URL',
            'errors.dnsmasqPortChange': 'Failed to change dnsmasq port',
            'errors.withMessage': 'Error: {message}',
            'errors.subscriptionSave': 'Subscription save error',
            'errors.subscriptionUpdate': 'Subscription update error',
            'errors.domainExists': 'Domain already exists in list',
            'errors.settingsSave': 'Settings save error',
            'errors.subscriptionIdRequired': 'Subscription ID is required',
            'errors.emptyListServersKept': 'New list is empty. Current servers kept.',
            'errors.noSupportedServers': 'No servers with supported protocols found',
            'errors.singboxStartFailed': 'sing-box failed to start',
            'errors.vpnIsOff': 'The VPN is off. Turn it on first',
            'errors.ssPluginUnsupported': 'Not added: this Shadowsocks key needs the plugin “{reason}”, the router cannot work with it. v2ray-plugin and simple-obfs are supported.',
            'errors.ssPluginOptions': 'Not saved: the router cannot work with these settings of the Shadowsocks disguise ({reason})',
            'errors.serverRejected': 'Nothing changed, the VPN works as before: sing-box does not accept this server ({reason})',
            'errors.singboxNotInstalled': 'sing-box is not installed',
            'errors.vpnServerNotConfigured': 'VPN server is not configured',
            'errors.usernameRequired': 'Username is required',
            'errors.subscriptionLoadFailed': 'Failed to load subscription. Current servers kept.',
            'errors.invalidValue': 'Invalid value',
            'errors.invalidInterval': 'Invalid interval. Allowed: 6, 12, 24',
            'errors.cannotDeleteActiveSubscription': 'Cannot delete subscription while its server is active. Stop VPN first.',
            'errors.validationErrors': 'Validation errors',
            'errors.enabledRequired': 'Parameter enabled is required',
            'errors.intervalRequired': 'Parameter interval is required',
            'errors.paramQRequired': 'Parameter q is required',
            'errors.updateScriptNotFound': 'Update script not found',
            'errors.oldNewNameRequired': 'Old and new username are required',
            'errors.specifyUsername': 'Specify username',
            'errors.fileNotFound': 'File not found',
            
            // Success messages
            'success.copied': 'Copied',
            'success.codeCopied': 'Code copied',
            'success.passwordSet': 'Password set',
            'success.saved': 'Saved',
            'success.deleted': 'Deleted',
            'success.updated': 'Updated',
            'success.passwordChanged': 'Password changed successfully',
            'success.authDisabled': 'Authorization disabled',
            'success.authModeChanged': 'Authorization mode changed',
            'success.serverDeleted': 'Server deleted',
            'success.configUpdated': 'Configuration updated',
            'success.configAdded': 'Configuration added',
            'success.configDeleted': 'Configuration deleted',
            'success.configParsed': 'Configuration parsed successfully',
            'success.configImported': 'Configuration imported',
            'success.subscriptionDeleted': 'Subscription deleted',
            'success.fileDownloaded': 'File downloaded',
            'success.rulesUpdated': 'dnsmasq/iptables rules updated',
            'success.iptablesUpdated': 'iptables rules updated',
            'success.portChanged': 'Port changed',
            'success.serverPortChanged': 'VPN server port changed successfully',
            'success.updateSourceSaved': 'Update source saved',
            'success.updateStarted': 'Update started',
            'success.updateDone': 'Updated to {version}',
            'success.updateChecked': 'Checked',
            'success.autoUpdateOn': 'Automatic updates enabled',
            'success.autoUpdateOff': 'Automatic updates disabled',
            'success.listsSourceSaved': 'Remote lists source URL saved',
            'success.listsSourceReset': 'Remote lists source URL reset to default',
            'success.dnsmasqPortChanged': 'dnsmasq port changed. Services restarting...',
            'success.accessRestored': 'Access restored! Login with admin/admin.',
            'success.copiedToClipboard': 'Copied to clipboard',
            'success.policyUpdated': 'Policy updated',
            'success.listBindingSaved': 'Lists for the modes saved',
            'success.segmentsUpdated': "Home networks updated",
            'success.logCleared': 'Log cleared',
            'success.allLogsCleared': 'All logs cleared',
            'success.listsUpdated': 'Lists updated ({domains} domains, {subnets} subnets)',
            'success.listsUpdatedShort': 'Lists updated',
            'success.portClosed': 'Port 8388 closed',
            'success.portOpened': 'Port 8388 opened',
            'success.vpnStopped': 'VPN stopped',
            
            // Info/warning messages
            'info.pleaseWait': 'Please wait, operation in progress...',
            'info.startingVpn': 'Starting VPN...',
            'info.checkingConfig': 'Checking configuration...',
            'info.checkingIp': 'Checking IP...',
            'info.disablingIpv6': 'Disabling IPv6...',
            'info.enablingIpv6': 'Enabling IPv6...',
            'info.closingPort': 'Closing port 8388...',
            'info.openingPort': 'Opening port 8388...',
            'info.stoppingVpn': 'Stopping VPN...',
            'info.updatingSubscription': 'Updating subscription...',
            'warning.listEmpty': 'List is empty',
            'warning.logEmpty': 'Log is empty',

            // Donate
            'donate.button': 'Donate',
            'donate.title': '{donut_icon} Support the project',
            'donate.message': 'Split-KVN was built with passion through sleepless nights. If it\u2019s been useful to you, then the effort was worth it.<br><br>The developer will be grateful for any reward in {usdt_icon} USDT (TRC-20).<br><br>It\u2019s not required, but it would mean a lot =)',
            'donate.copyAddress': 'Copy address',
            'donate.copied': 'Address copied!',
            'donate.thankYou': 'Thank you for your support!',
            'donate.close': 'OK',
            // Phrases that had only a Russian text, and the system monitor card
            'server.noUsersWarning': 'No users — nobody can connect. Add a user to activate the VPN server.',
            'server.stoppedMsg': 'VPN server stopped',
            'server.path': 'Path',
            'server.useVlessHint': 'Use the vless:// link or the QR code to connect.',
            'system.monitor': 'System monitor',
            'system.refresh': 'Refresh',
            'system.toggle': 'Collapse/expand',
            'system.cpu': 'CPU',
            'system.memory': 'Memory',
            'system.disk': 'Drive',
            'system.uptime': 'Uptime',
        },
        
        ru: {
            // Header
            'app.title': 'Split-KVN',
            'header.autostart': 'Автозапуск',
            'header.language': 'Язык',
            'header.vpnActive': 'VPN активен',
            'header.vpnStopped': 'VPN остановлен',
            'deviceId.copied': 'Device ID скопирован',
            'time.h': 'ч',
            'time.min': 'мин',
            'time.s': 'с',
            'time.d': 'д',
            'time.ago': 'назад',
            
            // Tabs
            'tab.vpn': 'VPN-конфигурации',
            'tab.domains': 'Домены и подсети',
            'tab.subnets': 'IP-подсети',
            'tab.server': 'VPN-сервер',
            
            // Subtabs
            'subtab.tcpudp': 'TCP + UDP',
            'subtab.udponly': 'Только UDP',
            'subtab.domainsTcpUdp': 'Домены',
            'subtab.domainsUdp': 'Домены UDP',
            'subtab.subnetsTcpUdp': 'Подсети',
            'subtab.subnetsUdp': 'Подсети UDP',
            'subtab.dnsPinned': 'DNS через Google',
            'subtab.listTable': "Таблица",
            'lt.search': "Найти сайт или группу",
            'lt.all': "Все",
            'lt.cloud': "Из готового списка",
            'lt.mine': "Мои",
            'lt.offOnly': "Не используются",
            'lt.ownOnly': "С выбранными серверами",
            'lt.filters': "Фильтры",
            'lt.chipsHint': "Можно включить несколько сразу.",
            'lt.onlyDomains': "Домены",
            'lt.onlySubnets': "Подсети",
            'lt.order': "Порядок",
            'lt.sortName': "Порядок: по имени, А → Я",
            'lt.sortNameBack': "Порядок: по имени, Я → А",
            'lt.sortWay': "Порядок: по подключению, А → Я",
            'lt.sortWayBack': "Порядок: по подключению, Я → А",
            'lt.view': "Вид",
            'lt.viewGroups': "По группам",
            'lt.viewList': "Одним списком",
            'lt.found': "{what}. Найдено: {n} из {all}.",
            'lt.foundReset': "Показать все",
            'lt.emptyAll': "Нет записей, которые подходят под всё сразу: {what}.",
            'lt.inGroup': "группа: {name}",
            'lt.selHidden': "Выделено ещё {n}, но их скрывают поиск или фильтры. Кнопки их не изменят.",
            'lt.selectAll': "Выделить всё найденное",
            'lt.colWay': "Идёт через",
            'lt.colUse': "Использовать",
            'lt.used': "используется",
            'lt.notUsed': "не используется",
            'lt.changeVia': "Изменить подключение",
            'lt.change': "Изменить",
            'lt.range': "диапазон адресов",
            'lt.udpOnly': "только UDP",
            'lt.offWorld': "сайт идёт напрямую, без VPN",
            'lt.offRussia': "сайт идёт через VPN",
            'lt.addedByMe': "добавлено мной",
            'lt.alsoMine': "есть в готовом списке и добавлено мной",
            'lt.lead_main': "Здесь можно отправить отдельные сайты через выбранные серверы. Например, ИИ — через Эстонию. Остальные сайты списка идут через главный сервер.",
            'lt.lead_fast': "Здесь можно отправить отдельные сайты через выбранные серверы. Например, ИИ — через Эстонию. Остальные сайты списка идут через самый быстрый сервер.",
            'lt.lead_one': "Здесь можно отправить отдельные сайты через выбранные серверы. Например, ИИ — через Эстонию. Остальные сайты списка идут через включённый сервер.",
            'lt.wayHelpHtml': "<p>Серверы, через которые открывается сайт.</p><p>«Эстония, затем Латвия +5» значит: сначала Эстония. Не отвечает — Латвия, потом ещё 5 серверов по очереди.</p><p>Нажмите на название сервера, чтобы увидеть все и изменить.</p>",
            'help.ok': "Понятно",
            'help.what': "Что это?",
            'way.main': "главный сервер",
            'way.fast': "самый быстрый сервер",
            'way.one': "включённый сервер",
            'way.through': "Через: ",
            'way.like': "как вся группа",
            'way.then': "{a}, затем {b}",
            'way.thenShort': "{a}, затем {b} +{n}",
            'way.thenMore': "{a}, затем {b} и ещё {n}",
            'way.fastestOf': "самый быстрый из {n} серверов",
            'way.strict': "если не отвечают, сайт не откроется",
            'way.strictOne': "если не отвечает, сайт не откроется",
            'way.equal_main': "наравне с главным",
            'way.equal_fast': "наравне с остальными активными",
            'way.equal_one': "наравне с включённым",
            'way.mixed_one': "по-разному: {n} вариант",
            'way.mixed_few': "по-разному: {n} варианта",
            'way.mixed_other': "по-разному: {n} вариантов",
            'way.except_one': "кроме {n} записи, она идёт иначе",
            'way.except_few': "кроме {n} записей, они идут иначе",
            'way.except_other': "кроме {n} записей, они идут иначе",
            'way.newMain_main': "новые сайты пойдут через главный сервер",
            'way.newMain_fast': "новые сайты пойдут через самый быстрый сервер",
            'way.newMain_one': "новые сайты пойдут через включённый сервер",
            'lt.barDead': "Если они не отвечают:",
            'lt.barDeadOne': "Если он не отвечает:",
            'lt.barEqual': "Кроме того:",
            'lt.bar_strict': "сайт не откроется",
            'lt.bar_fallback_main': "через главный сервер",
            'lt.bar_fallback_fast': "через самый быстрый сервер",
            'lt.bar_fallback_one': "через включённый сервер",
            'lt.bar_equal_main': "главный участвует наравне: если он быстрее, сайт идёт через него",
            'lt.bar_equal_fast': "остальные активные серверы участвуют наравне",
            'lt.bar_equal_one': "включённый сервер участвует наравне",
            'lt.barMixed_one': "Идут по-разному, {n} вариант:",
            'lt.barMixed_few': "Идут по-разному, {n} варианта:",
            'lt.barMixed_other': "Идут по-разному, {n} вариантов:",
            'lt.barOther': "и ещё {n}",
            'lists.modeSplitPlain': "Всё напрямую, список через VPN",
            'lists.modeVpnPrimaryPlain': "Всё через VPN, список напрямую",
            'lists.modeSplitName': "Direct primary",
            'lists.modeVpnPrimaryName': "VPN primary",
            'more': "Показать ещё {n}",
            'dur.less': "меньше минуты",
            'dur.min_one': "{n} минуту",
            'dur.min_few': "{n} минуты",
            'dur.min_other': "{n} минут",
            'dur.hour_one': "{n} час",
            'dur.hour_few': "{n} часа",
            'dur.hour_other': "{n} часов",
            'dur.day_one': "{n} день",
            'dur.day_few': "{n} дня",
            'dur.day_other': "{n} дней",
            'st.ok': "отвечает, {ms} мс",
            'st.down': "не отвечает",
            'st.downFor': "не отвечает {time}",
            'st.downBoot': "не отвечает с запуска роутера ({time})",
            'st.unknown': "ещё не проверялся",
            'st.skipped': "пропущен",
            'lt.n_one': "{n} запись",
            'lt.n_few': "{n} записи",
            'lt.n_other': "{n} записей",
            'dlg.title': "Подключение",
            'dlg.how': "Как открывать {name}",
            'dlg.main_main': "Через главный сервер",
            'dlg.main_fast': "Через самый быстрый сервер",
            'dlg.main_one': "Через включённый сервер",
            'dlg.mainHint': "Как остальные сайты списка.",
            'dlg.now': "Сейчас это {name}.",
            'dlg.own': "Через выбранные серверы",
            'dlg.ownHint': "Один или несколько, только для этих сайтов.",
            'dlg.picked': "Выбрано серверов: {n}",
            'dlg.noneHint': "Отметьте ниже один или несколько серверов.",
            'dlg.oneHint': "Сайты идут только через этот сервер.",
            'dlg.add': "Добавить серверы",
            'dlg.search': "Поиск",
            'dlg.role_main': "Главный сервер для этих сайтов",
            'dlg.role_fast': "Остальные активные серверы для этих сайтов",
            'dlg.role_one': "Включённый сервер для этих сайтов",
            'dlg.fallback_main': "Включается, только если ни один выбранный не отвечает. Обычный вариант.",
            'dlg.fallback_fast': "Самый быстрый из них включается, только если ни один выбранный не отвечает. Обычный вариант.",
            'dlg.fallback_one': "Включается, только если ни один выбранный не отвечает. Обычный вариант.",
            'dlg.strict': "Если ни один выбранный не отвечает, сайт не откроется. Для банков и аккаунтов, привязанных к стране.",
            'dlg.equalPrio_main': "Главный сравнивается с выбранным, чья сейчас очередь. Сайт идёт через более быстрый. Адрес при этом может меняться.",
            'dlg.equalPrio_fast': "Самый быстрый из них сравнивается с выбранным, чья сейчас очередь. Сайт идёт через более быстрый. Адрес при этом может меняться.",
            'dlg.equalPrio_one': "Он сравнивается с выбранным, чья сейчас очередь. Сайт идёт через более быстрый. Адрес при этом может меняться.",
            'dlg.equal_main': "Главный сравнивается с выбранными. Сайт идёт через самый быстрый. Адрес при этом может меняться.",
            'dlg.equal_fast': "Они сравниваются с выбранными. Сайт идёт через самый быстрый из всех. Адрес при этом может меняться.",
            'dlg.equal_one': "Он сравнивается с выбранными. Сайт идёт через самый быстрый. Адрес при этом может меняться.",
            'lt.collapseAll': "Свернуть все группы",
            'lt.expandAll': "Развернуть все группы",
            'dlg.differ': "Сейчас по-разному:",
            'dlg.keepServers': "Оставить серверы как есть",
            'dlg.keepServersHint': "У каждой записи останутся свои, меняется только роль ниже.",
            'dlg.keepRole': "Оставить как есть",
            'dlg.keepRoleHint': "Сейчас по-разному, у каждой записи останется своё.",
            'dlg.lift_main': "Запрет на главный сервер снимется: {n}. Эти сайты смогут идти через него.",
            'dlg.lift_fast': "Запрет на остальные активные серверы снимется: {n}. Эти сайты смогут идти через них.",
            'dlg.lift_one': "Запрет на включённый сервер снимется: {n}. Эти сайты смогут идти через него.",
            'home.askSingleTitle': "Перейти на один сервер?",
            'home.askMultiTitle': "Перейти на несколько серверов?",
            'home.askSingle': "Останется работать только {name}.",
            'home.askSingleAny': "Останется работать только один сервер.",
            'home.askSingleMore': "Остальные не заменят его при сбое. Выбор серверов сохранится. Сайты со своими серверами пойдут через них, как раньше.",
            'home.askMulti': "Заработают отмеченные серверы: {n}. Один перестал отвечать — его заменит другой.",
            'home.askMultiFirst': "Сначала будет работать {name}. Потом отметьте остальные на странице «Все серверы».",
            'home.askRestart': "VPN перезапустится: 2–3 секунды без связи.",
            'home.askTurnsOn': "VPN сейчас выключен. Он включится с этим сервером.",
            'home.askStaysOff': "VPN сейчас выключен и останется выключенным. Выбор заработает, когда вы его включите.",
            'home.askYes': "Перейти",
            'tab.short.vpn': "VPN",
            'tab.short.sites': "Сайты",
            'tab.short.devices': "Устройства",
            'tab.short.server': "VPN-сервер",
            'st.downNew': "ни разу не ответил, проверяем {time}",
            'why.dns': "Адрес сервера не находится.",
            'why.refused': "Сервер не принимает подключение.",
            'why.timeout': "Сервер молчит.",
            'why.tls': "Отвечает, но защищённое соединение не устанавливается. Часто это значит: сервер заблокирован.",
            'why.traffic': "Подключается, но трафик не пропускает. Часто это значит: кончилась подписка или сервер заблокирован.",
            'why.noinet': "Похоже, у роутера нет интернета.",
            'why.skipped': "Настройки не подходят, VPN работает без этого сервера.",
            'size.b': "Б",
            'size.kb': "КБ",
            'size.mb': "МБ",
            'size.gb': "ГБ",
            'size.tb': "ТБ",
            'home.modeText': "Работает несколько серверов, с заменой при сбое.",
            'home.toSingle': "Перейти на один сервер",
            'home.active': "Активные соединения",
            'home.all': "Все серверы",
            'home.vpnOn': "VPN работает",
            'home.vpnOff': "VPN выключен",
            'home.vpnOffText': "Интернет работает напрямую, без VPN.",
            'home.stopText': "Выключит все серверы и правила для сайтов. Интернет будет работать напрямую.",
            'home.startText': "Включит серверы и правила для сайтов.",
            'home.work': "Работают {n} из {all}",
            'home.notYet': "ещё не проверены: {n}",
            'home.mainIs': "Главный: {name}",
            'home.nowVia': "Сейчас через: {name}",
            'home.replaced': "Главный {main} не отвечает, его заменяет {name}",
            'home.system': "Состояние роутера",
            'home.nets': "Домашние сети",
            'home.systemSum': "нагрузка {cpu} · память {mem} · флешка {disk}",
            'home.which': "Через какой сервер идти:",
            'home.sort': "Показывать",
            'home.sortAdd': "по порядку добавления",
            'home.sortSpeed': "по скорости",
            'home.sortName': "по имени",
            'home.sortCountry': "по стране",
            'home.check': "Проверить",
            'home.remove': "Убрать",
            'home.keep': "Оставить",
            'home.checkAll': "Проверить все",
            'home.checkingAll': "Проверяем все…",
            'home.okTitle': "Работают: {n}",
            'home.idleTitle': "Выбрано серверов: {n}",
            'home.downTitle': "Не работают: {n}",
            'home.freshTitle': "Ещё не проверены: {n}",
            'home.addTitle': "Добавятся после «Применить»: {n}",
            'home.removeTitle': "Уберутся после «Применить»: {n}",
            'home.fold': "Свернуть",
            'home.unfold': "Показать",
            'home.before': "До проверки: {state}.",
            'home.allLead': "Отметьте серверы для обычной работы VPN. Они появятся в «Активных соединениях». Серверы с меткой «Для сайтов» работают для выбранных сайтов и без отметки.",
            'home.import': "Добавить подписку или ссылку",
            'home.add': "Ввести сервер вручную",
            'home.export': "Экспорт серверов и подписок",
            'home.subRefresh': "Обновить список серверов",
            'home.subRefreshShort': "Обновить",
            'home.edit': "Изменить",
            'sitesPop.title': "Через «{name}» идут сайты",
            'sitesPop.count': "Всего {n}. Нажмите группу, чтобы увидеть сайты.",
            'sitesPop.show': "Показать, какие сайты идут через {name}",
            'sitesPop.forN': "Для сайтов: {n}",
            'sitesPop.mine': "Свои",
            'sitesPop.gone': "Сейчас нет в списке",
            'sitesPop.whole': "вся группа, {n}",
            'sitesPop.part': "записей: {n} из {all}",
            'sitesPop.reserve': "здесь запасной: {i}-й из {n}",
            'sitesPop.first': "здесь первый, всего в наборе {n}",
            'sitesPop.fast': "работает самый быстрый из {n}",
            'sitesPop.mixed': "для одних первый, для других запасной",
            'sitesPop.goto': "Открыть в таблице",
            'sitesPop.loading': "Загружаю…",
            'sitesPop.noGroups': "Группы прочитать не удалось, вот простой список.",
            'home.noNetDevices_one': "Без интернета {n} устройство с политикой «SplitKVN …».",
            'home.noNetDevices_few': "Без интернета {n} устройства с политикой «SplitKVN …».",
            'home.noNetDevices_other': "Без интернета {n} устройств с политикой «SplitKVN …».",
            'home.noNetSome': "Устройства с политикой «SplitKVN …» без интернета.",
            'home.willNoNet_one': "Без интернета останется {n} устройство с политикой «SplitKVN …».",
            'home.willNoNet_few': "Без интернета останутся {n} устройства с политикой «SplitKVN …».",
            'home.willNoNet_other': "Без интернета останутся {n} устройств с политикой «SplitKVN …».",
            'home.willNoNetSome': "Устройства с политикой «SplitKVN …» останутся без интернета.",
            'info.startCancelled': "VPN выключили, пока он запускался. Он остаётся выключенным.",
            'multi.tolBeforeSites': "Для сайтов с отдельными серверами: переключаться на другой, если он быстрее на",
            'why.skippedSays': "Причина: {reason}.",
            'why.skippedBack': "Вернётся сам, когда настройки исправят.",
            'dlg.others': "Остальные серверы",
            'lt.reset': "Сбросить к умолчанию",
            'lt.resetConfirm': "Сбросить {n}? Они будут использоваться и пойдут как остальные сайты списка. Выбранные для них серверы забудутся.",
            'lt.shift': "Shift+клик выделяет диапазон.",
            'home.subOn': "включено {n} из {all}",
            'home.standalone': "Отдельные серверы",
            'home.deleteServer': "Удалить сервер",
            'role.label': "Роль сервера",
            'lt.offN': "не используется: {n}",
            'lt.selectGroup': "Выделить: {name}",
            'lt.addPlaceholder': "одна или несколько: example.com site.org 203.0.113.0/24",
            'lt.protoAll': "TCP и UDP",
            'lt.protoUdp': "Только UDP",
            'lt.add': "+ Добавить",
            'lt.addOpen': "+ Добавить сайт",
            'lt.addLabel': "Новая своя запись:",
            'lt.notePlaceholder': 'Комментарий: зачем это правило (необязательно)',
            'lt.noteAdd': "+ комментарий",
            'lt.noteEdit': 'Комментарий — зачем добавлено это правило (пусто — удалить):',
            'lt.noteHint': 'Нажмите, чтобы изменить комментарий',
            'lt.addDo': 'Добавить',
            'lt.addCancel': 'Отмена',
            'lt.enable': "Использовать",
            'lt.disable': "Не использовать",
            'lt.deleteOwn': "Удалить мои записи",
            'lt.clearSel': "Снять выделение",
            'lt.cloudInactive': "Автообновление списков выключено: готовые записи показаны, но роутер их не использует.",
            'lt.colEntry': "Сайт или адрес",
            'lt.selected': "Выбрано: {name}",
            'lt.applying': "Применяется…",
            'lt.applied': "Применено",
            'lt.loading': "Загрузка…",
            'lt.empty': "Ничего не найдено",
            'lt.udp': "UDP",
            'lt.noGroup': "Без группы",
            'lt.ownGroup': "Мои записи",
            'lt.entries': "записей: {n}",
            'lt.deleteConfirm': "Удалить ваши записи ({n})? Сайты, которые есть и в готовом списке, останутся в нём.",
            'lt.added': "Добавлено: {v}",
            'lt.addExists': 'уже были: {v}',
            'lt.addInvalid': 'не домен и не подсеть: {v}',
            'listtable.errors.invalid': "Это не домен и не подсеть",
            'listtable.errors.exists': "Уже есть в вашем списке",
            'listtable.errors.empty': "Ничего не выбрано",
            'lt.mode_fallback': "Запасной",
            'lt.mode_strict': "Не использовать",
            'lt.mode_equal': "Наравне с выбранными",
            'lt.tolLabel': 'Переключаться на другой сервер этого набора, если он быстрее на',
            'lt.tolCommon': 'как везде ({ms} мс)',
            'lt.viaGoneClosed': "серверов больше нет, сайт не открывается",
            'lt.wayFastest': 'Самый быстрый',
            'lt.wayPrio': "По порядку",
            'lt.wayFastestHint': "Сайты идут через самый быстрый из выбранных серверов.",
            'lt.wayPrioHint': "Сайты идут через первый сервер. Он перестал отвечать — через следующий, в течение минуты-двух. Снова отвечает — обратно, примерно через три минуты.",
            'lt.flagTitle': 'Страна — по флажку в названии',
            'lt.flagAll': 'Все страны',
            'lt.flagNone': 'Без флага',
            'lt.flagEU': 'Европейский союз',
            'lt.moveUp': 'Выше',
            'lt.moveDown': 'Ниже',
            'lt.aiSection': 'Искусственный интеллект',
            'lt.restSection': 'Остальные группы',
            'lt.ai.claude': "Claude",
            'lt.ai.openai': "ChatGPT",
            'lt.ai.nano': "Nano Banana",
            'lt.ai.other': 'Другие ИИ',
            'server.noTls': 'без TLS',
            'lt.viaSomeGone': "(пропало из подписки: {n})",
            'role.auto': 'автоматически ⇄',
            'role.reserved': 'только для выбранных доменов ⇄',
            'role.title': "Главный: трафик идёт через него. Запасной: заменяет главный. Для сайтов: через него идут только выбранные вами сайты.",
            'role.setReserved': "Сервер теперь работает только для выбранных сайтов. VPN перезапускается, связь моргнёт на пару секунд",
            'role.setAuto': "Сервер снова в общей работе. VPN перезапускается, связь моргнёт на пару секунд",
            'role.setReservedOff': "Сохранено: сервер только для выбранных сайтов. VPN остаётся выключенным",
            'role.setAutoOff': "Сохранено: сервер снова в общей работе. VPN остаётся выключенным",
            'role.sep': "Только для выбранных вами сайтов",
            'role.sepHint': "Выбрать сайты",
            'role.domainsN': "сайтов: {n}",
            'role.unassign': "Не использовать сервер для его сайтов",
            'role.unassignConfirm': "Убрать этот сервер у сайтов ({n})?\n\n{list}\n\nОни пойдут через другие выбранные для них серверы или как остальные сайты списка.",
            'role.unassigned': "Сайтов, которые больше не идут через сервер: {n}",
            'role.autoShort': 'Автоматически',
            'role.reservedShort': "Для сайтов",
            'role.mainFirst': 'Это главный сервер: сначала сделайте главным другой',
            'role.mainLater': "Сервер вернулся в общую работу; через несколько секунд его можно сделать главным",
            'lt.viaGone': "серверов больше нет, идёт как остальные сайты",
            'lt.groupsTitle': 'Выделенные группы',
            'lt.groupsDesc': 'Записи, назначенные выделенной группе, идут через самый быстрый из её серверов; пока ни один не отвечает — как у общей группы. Пока группу использует хоть одна запись, её серверы выходят из общей группы, и та на них не переключается (кроме случая, когда в общей группе не осталось бы ни одного сервера).',
            'lt.groupsAdd': '+ Новая группа',
            'lt.groupName': 'Название группы',
            'lt.groupDelete': 'Удалить',
            'lt.groupOutside': 'Вне общей группы',
            'lt.groupInside': 'Сейчас в общей группе (выйдут из неё)',
            'lt.groupInMark': 'выйдет из общей группы',
            'lt.groupsSaved': 'Группы сохранены',
            'lt.groupsNeedName': 'У каждой группы должно быть название',
            'lt.groupsNeedServer': 'В каждой группе нужен хотя бы один сервер',
            'lt.groupsDup': 'Две группы с одинаковым названием',
            'listtable.errors.groupName': 'Название группы: 1–32 знака, без кавычек',
            'listtable.errors.server': 'Нет такого сервера',
            'dnspin.desc': 'Адреса этих сайтов роутер всегда спрашивает у DNS-серверов ниже, а не у провайдера. Помогает, когда DNS провайдера отвечает, что работающего сайта нет. Маршрут (через VPN или напрямую) не меняется.',
            'dnspin.server1': 'DNS-сервер 1',
            'dnspin.server2': 'DNS-сервер 2',
            'dnspin.saved': 'Сохранено: доменов со своим DNS — {n}',
            'dnspin.errors.servers': 'Укажите один или два DNS-сервера',
            'dnspin.errors.server': 'DNS-сервер — это IPv4-адрес, например 8.8.8.8',
            'dnspin.errors.domain': 'Это не домен: {d}',
            'lists.tabTitle': 'Домены и подсети',
            'lists.modeSplitWhatBoth': 'эти сайты и адреса идут через VPN',
            'lists.modeVpnPrimaryWhatBoth': 'эти сайты и адреса идут напрямую',
            'lists.bothListsHintBoth': 'Если один и тот же сайт или адрес есть в обоих списках, он всегда идёт через VPN.',
            
            // VPN Tab
            'vpn.title': 'VPN-конфигурации',
            'vpn.status.running': 'Работает',
            'vpn.status.stopped': 'Остановлен',
            'vpn.status.notConfigured': 'Не настроено',
            'vpn.addConfig': 'Добавить конфигурацию',
            'vpn.addSubscription': 'Добавить подписку',
            'vpn.noConfigs': 'Нет VPN-конфигураций',
            'vpn.addFirst': 'Добавьте первую VPN-конфигурацию для начала работы',
            'vpn.activate': 'Активировать',
            'vpn.deactivate': 'Деактивировать',
            'vpn.edit': 'Редактировать',
            'vpn.delete': 'Удалить',
            'vpn.active': 'Активна',
            'vpn.routingPolicy': 'Политика маршрутизации',
            'vpn.stop': "Выключить VPN",
            'vpn.start': "Включить VPN",
            'vpn.start.title': 'Запустить VPN с последней активной конфигурацией',
            'vpn.stop.title': "Выключить VPN полностью",
            'vpn.checkIp': "Показать мой IP-адрес",
            'vpn.checkIp.title': 'Проверить текущий IP-адрес',
            'vpn.import': 'Импорт',
            'vpn.import.title': 'Импорт из URL',
            'vpn.export': 'Экспорт',
            'vpn.export.title': 'Экспорт подписок и конфигураций',
            'exportConfigs.title': 'Экспорт конфигураций',
            'exportConfigs.description': 'Выберите, что выгрузить. Подписка выгружается своей ссылкой — серверы внутри неё восстановятся из неё же, поэтому отдельно они не показаны.',
            'exportConfigs.selectAll': 'Выбрать все',
            'exportConfigs.subscriptions': 'Подписки',
            'exportConfigs.kindSubscription': 'подписка',
            'exportConfigs.standalone': 'Отдельные конфигурации',
            'exportConfigs.servers': 'серверов: {n}',
            'exportConfigs.asFile': 'файл',
            'exportConfigs.build': 'Выгрузить',
            'exportConfigs.back': 'Назад',
            'exportConfigs.copyAll': 'Скопировать всё',
            'exportConfigs.linksLabel': 'Ссылки',
            'exportConfigs.filesLabel': 'Доступны файлами',
            'exportConfigs.filesHint': 'У этих протоколов нет ссылочной формы, поэтому они выгружаются файлами .conf.',
            'exportConfigs.download': 'Скачать',
            'exportConfigs.copied': 'Скопировано в буфер обмена',
            'exportConfigs.copyFailed': 'Не удалось скопировать — выделите текст и скопируйте вручную',
            'exportConfigs.selectAtLeastOne': 'Отметьте хотя бы один пункт',
            'exportConfigs.nothing': 'Экспортировать нечего',
            'exportConfigs.noLinks': 'У выбранного нет ссылочной формы — смотрите файлы ниже.',
            'vpn.add': 'Добавить',
            'vpn.servers': 'VPN-серверы',
            'vpn.activeConfig': 'Активная конфигурация',
            'vpn.uptime': 'Время работы',
            'vpn.server': 'Сервер',
            'vpn.configsCount': 'Конфигураций',
            'vpn.domainsCount': 'Доменов',
            'vpn.upload': 'ОТПРАВЛЕНО',
            'vpn.download': 'ПОЛУЧЕНО',
            'vpn.connections': 'СОЕДИНЕНИЯ',
            'vpn.autostart': 'Автостарт при загрузке',
            
            // Routing policies
            'routing.direct': 'Весь трафик напрямую, VPN не используется',
            'routing.split': 'Всё напрямую, набор-список через VPN',
            'routing.vpnprimary': 'Всё через VPN, набор-список напрямую',
            'routing.fullvpn': 'Полный VPN (весь трафик)',
            'routing.disabled': 'VPN отключён для этого сегмента',
            'routing.policyLabel': 'Режим маршрутизации',
            'routing.policy.direct': 'Direct',
            'routing.policy.split': 'Direct primary',
            'routing.policy.vpnprimary': 'VPN primary',
            'routing.policy.fullvpn': 'Full VPN',
            'routing.policy.fullvpnShort': 'VPN',
            
            // Segments
            'segments.title': 'Сегменты сети',
            'segments.refresh': 'Обновить',
            'segments.name': 'Сегмент',
            'segments.network': 'Сеть',
            'segments.policy': 'Политика',
            'segments.devices': 'устройств',
            
            // Domains
            'domains.title': 'Маршрутизация по доменам',
            'domains.description': 'Домены, направляемые через VPN',
            'domains.tcpudp.title': 'TCP+UDP домены',
            'domains.udponly.title': 'UDP-only домены',
            'domains.placeholder': 'Введите домены, по одному на строку',
            'domains.save': 'Сохранить',
            'domains.saved': 'Список доменов сохранён',
            'domains.hint': 'Вводите доменные имена без http://, по одному на строку. Пример: youtube.com',
            
            // Subnets
            'subnets.title': 'Маршрутизация по IP-подсетям',
            'subnets.description': 'IP-подсети, направляемые через VPN',
            'subnets.tcpudp.title': 'TCP+UDP подсети',
            'subnets.udponly.title': 'UDP-only подсети',
            'subnets.placeholder': 'Введите подсети в формате CIDR, по одной на строку',
            'subnets.save': 'Сохранить',
            'subnets.saved': 'Список подсетей сохранён',
            'subnets.hint': 'Вводите подсети в формате CIDR. Пример: 8.8.8.0/24',
            
            // Auto-update lists
            'autoupdate.title': 'Автообновление списков',
            'autoupdate.checkbox': 'Автоматическое дополнение набора доменов и подсетей',
            'autoupdate.source': 'Источник',
            'autoupdate.interval': 'Интервал обновления',
            'autoupdate.lastUpdate': 'Последнее обновление',
            'autoupdate.never': 'Никогда',
            'autoupdate.updateNow': 'Обновить сейчас',
            'autoupdate.hours3': 'Каждые 3 часа',
            'autoupdate.hours6': 'Каждые 6 часов',
            'autoupdate.hours12': 'Каждые 12 часов',
            'autoupdate.hours24': 'Каждые 24 часа',
            'autoupdate.schedule3': 'Расписание: 00:00, 03:00, 06:00, 09:00, 12:00, 15:00, 18:00, 21:00',
            'autoupdate.schedule6': 'Расписание: 00:00, 06:00, 12:00, 18:00',
            'autoupdate.schedule12': 'Расписание: 00:00, 12:00',
            'autoupdate.schedule24': 'Расписание: 04:00 (раз в день)',
            'autoupdate.enabled': 'Автообновление включено',
            'autoupdate.disabled': 'Автообновление отключено',
            'autoupdate.updating': 'Обновление...',
            'autoupdate.success': 'Списки успешно обновлены',
            'autoupdate.viewFiles': 'Просмотреть скачанные списки',
            'autoupdate.transferToLocal': 'Перенести в локальные списки',
            'autoupdate.transferToLocalTitle': 'Скопировать текущие скачанные удалённые списки в локальные и отключить автообновление',
            
            // Server export/import users
            'server.export': 'Экспорт',
            'server.exportTitle': 'Экспорт пользователей VPN-сервера в JSON-файл',
            'server.import': 'Импорт',
            'server.importTitle': 'Импорт пользователей VPN-сервера из JSON-файла',
            'exportUsers.title': 'Экспорт пользователей VPN-сервера',
            'exportUsers.description': 'Выберите пользователей для экспорта. JSON-файл содержит имена и UUID. Его можно загрузить позже (например, после переустановки VPN Manager), чтобы клиенты продолжили работать без изменения их конфигов.',
            'exportUsers.selectAll': 'Выбрать всех',
            'exportUsers.download': 'Скачать',
            'exportUsers.downloadStarted': 'Скачивание начато',
            'exportUsers.selectAtLeastOne': 'Выберите хотя бы одного пользователя',
            'exportUsers.noUsers': 'Нет пользователей для экспорта',
            'importUsers.title': 'Импорт пользователей VPN-сервера',
            'importUsers.description': 'Загрузите JSON-файл, ранее созданный экспортом. При совпадении имён используется правило ниже.',
            'importUsers.fileLabel': 'JSON-файл с пользователями',
            'importUsers.modeLabel': 'Если пользователь с таким именем уже существует:',
            'importUsers.modeSkip': 'Пропустить (оставить существующего)',
            'importUsers.modeOverwrite': 'Перезаписать UUID',
            'importUsers.import': 'Импортировать',
            'importUsers.previewTitle': 'В файле {n} пользователь(ей):',
            'importUsers.invalidFile': 'Это не файл экспорта VPN Manager',
            'importUsers.pickFile': 'Сначала выберите файл',
            'importUsers.summary': 'Добавлено: {added}, перезаписано: {overwritten}, пропущено: {skipped}, невалидных: {invalid}',
            
            // IPSet viewer
            'ipset.viewBtn': 'IPSet',
            'ipset.viewTitle': 'Просмотр ipset ядра и ручной прогрев доменов',
            'ipset.title': 'Содержимое IPSet',
            'ipset.groupDomains': 'Домены (заполняет dnsmasq)',
            'ipset.groupSubnets': 'Подсети (из ваших списков подсетей)',
            'ipset.description': 'Текущий снимок ipset уровня ядра, по которым идёт маршрутизация VPN. Доменные ipset заполняет dnsmasq при разрешении DNS-запросов; подсетные — загружаются из ваших списков подсетей.',
            'ipset.warmupBtn': 'Прогреть домены',
            'ipset.warmupStarting': 'Запуск прогрева…',
            'ipset.warmupRunning': 'Идёт прогрев…',
            'ipset.warmupFinished': 'Прогрев завершён',
            'ipset.warmupStarted': 'Прогрев запущен в фоне',
            'ipset.notLoaded': '(ipset не создан)',
            'ipset.truncated': 'обрезано, показаны первые {n} записей',
            'ipset.downloadBtn': 'Скачать снимок',
            'ipset.downloadTitle': 'Скачать полный текстовый снимок всех ipset (без обрезки)',
            'ipset.downloadStarted': 'Скачивание снимка начато',
            
            // Transfer remote → local modal
            'transferToLocal.title': 'Перенести удалённые списки в локальные',
            'transferToLocal.description': 'Скопировать текущие скачанные удалённые списки обоих наборов (ruunblockdomains и ruservices) в ваши локальные. После переноса автообновление будет отключено — локальные списки станут единственным источником.',
            'transferToLocal.scopeLabel': 'Что переносим',
            'transferToLocal.scopeAll': 'все списки (домены и подсети, TCP+UDP и UDP-only)',
            'transferToLocal.scopeDomains': 'домены (TCP+UDP и UDP-only)',
            'transferToLocal.scopeSubnets': 'подсети (TCP+UDP и UDP-only)',
            'transferToLocal.modeReplace': 'Заменить локальные списки удалёнными',
            'transferToLocal.modeAppend': 'Добавить удалённые к существующим локальным',
            'transferToLocal.warning': 'Резервная копия предыдущего локального файла сохраняется в /opt/etc/vpn-manager/backups (хранится последние 5).',
            'transferToLocal.confirm': 'Перенести',
            'transferToLocal.success': 'Перенесено записей: {n} из {f} файлов; автообновление отключено',
            
            // Failover (auto-switch VPN configs)
            'failover.label': 'Автоматически менять сервер при сбое',
            'failover.modeOff': 'Выкл',
            'failover.modeSubscription': 'Внутри текущей подписки',
            'failover.modeAll': 'По всем конфигурациям',
            'failover.interval': 'Интервал проверки',
            'failover.lastCheck': 'Последняя проверка',
            'failover.checkNow': 'Проверить сейчас',
            'failover.checkNowTitle': 'Запустить проверку немедленно',
            'failover.recentSwitches': 'Недавние переключения',
            'failover.statusOk': 'OK',
            'failover.statusFailed': 'СБОЙ',
            'failover.noActive': 'нет активной конфигурации',
            'failover.toastOk': 'VPN-туннель работает',
            'failover.toastFailed': 'VPN-туннель недоступен',
            'failover.toastNoActive': 'Нет активной VPN-конфигурации для проверки',
            'failover.toastDone': 'Проверка выполнена',
            'failover.toastError': 'Не удалось выполнить проверку: ',
            'failover.checking': 'Проверка…',
            
            // Multi-connection mode (several servers at once, multi.cgi)
            'multi.modeSingle': 'Одно подключение',
            'multi.modeSingleWhat': 'один сервер за раз',
            'multi.modeMulti': 'Несколько подключений',
            'multi.modeMultiWhat': 'несколько серверов, замена при сбое',
            'multi.switchedMulti': 'Включён режим нескольких подключений',
            'multi.switchedMultiOff': 'Выбрано несколько серверов. VPN остаётся выключенным',
            'multi.switchedSingle': 'Включён режим одного подключения',
            'multi.tileTitle': 'Активные соединения',
            'multi.counter': "серверов: {n} из {limit}",
            'multi.checkNow': 'Проверить сейчас',
            'multi.checkNowTitle': "Проверить все серверы сейчас (до 25 с)",
            'multi.checking': "Проверяем…",
            'multi.lastCheck': 'Последняя проверка',
            'multi.never': 'ещё не было',
            'multi.empty': "Серверы не выбраны. Отметьте их на странице",
            'notices.removed': 'Сервер «{name}» больше суток нет в подписке — удалён.',
            'notices.primary': 'Главный сервер пропал, теперь главный — «{name}».',
            'notices.empty': 'Все серверы группы пропали из подписок. Переключено на «{name}» — он отвечает.',
            'notices.emptyNone': 'Все серверы пропали из подписок, и ни один другой не ответил. Проверьте подписки.',
            'notices.ok': 'Понятно',
            'notices.missing': 'нет в подписке с {time}',
            'notices.missingTitle': 'Провайдер больше не отдаёт этот сервер. Он продолжает работать и будет удалён, если не вернётся за сутки.',
            'multi.statusMain': "Главный",
            'multi.statusReserve': "Запасной",
            'multi.strategyPrimary': 'Главный сервер',
            'multi.strategyFastest': 'Самый быстрый',
            'multi.tolBefore': 'Переключаться на другой сервер, если он быстрее на',
            'multi.tolAfter': 'мс',
            'multi.tolSetOff': 'Порог переключения: {ms} мс. Сохранено, VPN остаётся выключенным',
            'multi.tolSet': 'Порог переключения: {ms} мс. sing-box перезапускается — интернет моргнёт на пару секунд',
            'multi.strategyPrimaryHint': "Трафик идёт через главный сервер. Если он не отвечает, его заменяет запасной.",
            'multi.ivBefore': 'Проверять серверы',
            'multi.every1': 'раз в минуту',
            'multi.everyN': 'раз в {n} мин',
            'multi.every60': 'раз в час',
            'multi.ivHint': "Редкая проверка экономит мобильный трафик: одна проверка — около 16 КБ на сервер. Серверы, через которые сейчас ничего не идёт, проверяются реже, раз в полчаса.",
            'multi.ivSetOff': 'Серверы будут проверяться {every}. Сохранено, VPN остаётся выключенным',
            'multi.ivSet': 'Серверы проверяются {every}. sing-box перезапускается — интернет моргнёт на пару секунд',
            'multi.appliedSkipped': 'Применено. Пропущено серверов, которые sing-box не принимает: {n}',
            'multi.errors.skipped': 'sing-box не принимает этот сервер, главным он быть не может',
            'multi.strategyFastestHint': 'Трафик идёт через самый быстрый сервер: роутер меряет все {every} и переключается, только если другой заметно быстрее.',
            'multi.strategySet': 'Режим изменён',
            'multi.strategySetOff': 'Режим изменён. VPN остаётся выключенным',
            'multi.statusReturning': 'Возвращаем трафик…',
            'multi.checkOne': 'Проверить этот сервер сейчас',
            'multi.queued': 'В очереди',
            'multi.carrying': "Работает сейчас",
            'multi.carryingTitle': 'Сейчас трафик идёт через этот сервер',
            'multi.makePrimary': 'Сделать главным',
            'multi.isPrimary': 'Главный сервер',
            'multi.remove': 'Убрать из выбора',
            'multi.undoRemove': 'Оставить сервер',
            'multi.pendingAdd': 'будет добавлен',
            'multi.pendingRemove': 'будет убран',
            'multi.ms': 'мс',
            'multi.truncated': 'Не вошли в лимит {limit}: {n} — эти серверы из отмеченных подписок не используются',
            'multi.subFit': 'вошло {fit} из {n}',
            'multi.subFitTitle': 'В лимит {limit} серверов вошла только часть подписки',
            'multi.countryHint': 'Лучше выбирать серверы одной страны: при переключении сайты видят то же местоположение.',
            'multi.selectSub': 'Отметить все серверы подписки',
            'multi.selectServer': 'Использовать этот сервер',
            'multi.wgDisabled': 'WireGuard и AmneziaWG нельзя совмещать с другими серверами. Используйте их в режиме одного подключения.',
            'multi.limitReached': 'Достигнут лимит: не больше {limit} серверов',
            'multi.subTooBig': 'В подписке «{name}» серверов: {n}. Поместится ещё {free} (лимит {limit}). Отметьте нужные серверы по одному.',
            'multi.pending': 'Выбрано {n} из {limit} · ещё не применено',
            'multi.pendingEmpty': 'Ничего не выбрано · отметьте хотя бы один сервер',
            'multi.applyNote': 'VPN перезапустится: 2–3 с без связи',
            'multi.applyNoteOff': 'VPN выключен и останется выключенным. Выбор заработает, когда вы его включите',
            'multi.apply': 'Применить',
            'multi.applying': 'Применяю…',
            'multi.reset': 'Отменить',
            'multi.applied': 'Выбор применён',
            'multi.appliedOff': 'Выбор сохранён. VPN остаётся выключенным',
            'multi.primarySet': 'Главный сервер изменён',
            'multi.checkDone': 'Проверка выполнена',
            'multi.loadError': 'Не удалось загрузить состояние режима нескольких подключений: ',
            'multi.errors.limit': 'Выбрано слишком много серверов: лимит превышен',
            'multi.errors.empty': 'Выберите хотя бы один сервер',
            'multi.errors.wireguard': 'WireGuard и AmneziaWG нельзя использовать в режиме нескольких подключений',
            'multi.errors.notFound': 'Одного из выбранных серверов уже нет. Обновите страницу.',
            'multi.errors.apply': 'Не удалось собрать конфигурацию для выбранных серверов',
            'multi.errors.start': 'Конфигурация применена, но VPN не запустился',
            'multi.errors.startEmpty': 'VPN не включён: ни одного из выбранных серверов больше нет. Выберите серверы во вкладке «Все серверы».',
            'multi.errors.notMulti': 'Режим изменили на другом устройстве. Обновите страницу.',
            'multi.startMissing': 'VPN включён. Выбранных серверов, которых больше нет: {n}. Работает без них.',
            'multi.startSkipped': 'VPN включён. Серверов с неподходящими настройками: {n}. Работает без них.',
            
            // Remote lists modal
            'remoteLists.title': 'Скачанные списки доменов и подсетей',
            'remoteLists.tcpudpDomains': 'TCP+UDP домены',
            'remoteLists.udpDomains': 'UDP домены',
            'remoteLists.tcpudpSubnets': 'TCP+UDP подсети',
            'remoteLists.udpSubnets': 'UDP подсети',
            
            // VPN Server
            'server.title': 'VPN-сервер',
            'server.status': 'Статус',
            'server.running': 'Работает',
            'server.stopped': 'Остановлен',
            'server.start': 'Запустить',
            'server.stop': 'Остановить',
            'server.restart': 'Перезапустить',
            'server.port': 'Порт',
            'server.method': 'Метод',
            'server.serverKey': 'Серверный ключ',
            'server.protocol': 'Протокол',
            'server.users': 'Пользователи',
            'server.addUser': 'Добавить пользователя',
            'server.noUsers': 'Нет настроенных пользователей',
            'server.username': 'Имя пользователя',
            'server.password': 'Пароль',
            'server.showQR': 'Показать QR',
            'server.copyLink': 'Скопировать ссылку',
            'server.deleteUser': 'Удалить пользователя',
            
            // IPv6
            'ipv6.title': 'Настройки IPv6',
            'ipv6.enabled': 'IPv6 включён',
            'ipv6.disabled': 'IPv6 отключён',
            'ipv6.enable': 'Включить IPv6',
            'ipv6.disable': 'Отключить IPv6',
            'ipv6.pending': 'Ожидание...',
            
            // Modals
            'modal.close': 'Закрыть',
            'modal.save': 'Сохранить',
            'modal.cancel': 'Отмена',
            'modal.confirm': 'Подтвердить',
            'modal.delete': 'Удалить',
            
            // Config modal
            'configModal.titleAdd': 'Добавить VPN-конфигурацию',
            'configModal.titleEdit': 'Изменить сервер',
            'configModal.name': 'Название',
            'configModal.namePlaceholder': 'Мой VPN сервер',
            'configModal.server': 'Адрес сервера',
            'configModal.serverPlaceholder': 'example.com или 1.2.3.4',
            'configModal.port': 'Порт',
            'configModal.protocol': 'Протокол',
            'configModal.importLink': 'Или вставьте ссылку',
            'configModal.importPlaceholder': 'ss://, vless://, vmess://, trojan://, hysteria2://, wg://',
            'configModal.required': '*',
            
            // Config modal - IPv6
            'configModal.ipv6Enable': 'Включить IPv6',
            'configModal.ipv6Hint': 'Включает IPv6 на роутере при активации этой конфигурации. По умолчанию выключено — не все VPN-серверы поддерживают IPv6.',
            'configModal.ipv6Warning': '⚠️ Изменение применится в течение 1 минуты после сохранения',
            
            // Config modal - Shadowsocks
            'configModal.password': 'Пароль',
            'configModal.passwordPlaceholder': 'Пароль Shadowsocks',
            'configModal.encryptionMethod': 'Метод шифрования',
            'configModal.ssPlugin': 'Маскировка соединения',
            'configModal.ssPluginNone': 'Нет, обычный Shadowsocks',
            'configModal.ssPluginV2ray': 'Под сайт (v2ray-plugin)',
            'configModal.ssPluginObfs': 'Под веб-трафик (simple-obfs)',
            'configModal.ssPluginHint': 'Должна быть такой же, как на сервере. При добавлении по ссылке заполняется сама.',
            'configModal.ssPluginHost': 'Имя сайта, под который маскируемся',
            'configModal.ssPluginPath': 'Путь на этом сайте',
            'configModal.ssPluginTls': 'Защищённый сайт (HTTPS)',
            'configModal.ssPluginExtra': 'Остальные настройки маскировки',
            'configModal.ssPluginExtraHint': 'Как их дал владелец сервера, через точку с запятой. Обычно менять не нужно.',
            'configModal.ssPluginUdpHint': 'С этой маскировкой оставьте включённым: без этого не работают звонки, игры и часть видео.',
            'configModal.ssObfsUdpHint': 'С этой маскировкой обычно выключено: звонки и игры идут на сервер напрямую, без маскировки. Включайте, только если владелец сервера говорит, что сервер это умеет.',
            'configModal.udpOverTcp': 'UDP поверх TCP',
            'configModal.udpOverTcpHint': 'Включите, если сервер не поддерживает нативный UDP. Отключите для лучшей работы VoIP (WhatsApp звонки на ПК).',
            'configModal.showPassword': 'Показать пароль',
            
            // Config modal - VLESS
            'configModal.vlessInfo': 'sing-box Extended: Поддерживаются транспорты TCP, WebSocket, gRPC, XHTTP.',
            'configModal.flow': 'Flow',
            'configModal.flowNone': 'Нет',
            'configModal.flowVision': 'xtls-rprx-vision (рекомендуется)',
            'configModal.security': 'Безопасность',
            'configModal.fingerprint': 'Отпечаток браузера (uTLS)',
            'configModal.mlkem': 'Новый Reality (X25519MLKEM768)',
            'configModal.mlkemHint': 'Для серверов на свежем Xray, если другие приложения подключаются, а здесь ошибка «reality verification failed». Ставьте вместе с отпечатком chrome: в этой сборке sing-box «firefox» — это Firefox 120, без нужного ключа. Старые серверы с галочкой могут перестать работать — включайте только там, где нужно.',
            
            // Config modal - VMess
            'configModal.encryption': 'Шифрование',
            
            // Config modal - Trojan
            'configModal.trojanPasswordPlaceholder': 'Пароль Trojan',
            'configModal.hy2PasswordPlaceholder': 'Пароль Hysteria2',
            'configModal.hy2ObfsPassword': 'Пароль маскировки (salamander)',
            'configModal.hy2ObfsPlaceholder': 'Пусто, если не используется',
            'configModal.skipCertVerify': 'Пропустить проверку сертификата',
            
            // Config modal - WireGuard
            'configModal.privateKey': 'Private Key',
            'configModal.peerPublicKey': 'Peer Public Key',
            'configModal.localAddress': 'Локальный адрес',
            'configModal.localAddressHint': 'IP-адрес клиента в сети WireGuard',
            'configModal.presharedKey': 'Pre-shared Key',
            'configModal.optional': 'Опционально',
            'configModal.showKey': 'Показать ключ',
            
            // Subscription modal
            'subModal.titleAdd': 'Добавить подписку',
            'subModal.titleEdit': 'Редактировать подписку',
            'subModal.name': 'Название подписки',
            'subModal.url': 'URL подписки',
            'subModal.update': 'Обновить подписку',
            
            // Logs
            'logs.title': 'Логи',
            'logs.singbox': 'sing-box',
            'logs.boot': 'Загрузка',
            'logs.autoinstall': 'Авто-установка',
            'logs.installer': 'Установщик',
            'logs.vpnmanager': 'Split-KVN',
            'logs.refresh': 'Обновить',
            'logs.download': 'Скачать',
            'logs.clear': 'Очистить',
            'logs.clearAll': 'Очистить все',
            'logs.confirmClearAll': 'Очистить ВСЕ логи? Это действие нельзя отменить.',
            
            // Auth
            'auth.title': 'Авторизация',
            'auth.password': 'Пароль',
            'auth.login': 'Войти',
            'auth.logout': 'Выйти',
            'auth.changePassword': 'Изменить пароль',
            'auth.newPassword': 'Новый пароль',
            'auth.confirmPassword': 'Подтвердите пароль',
            'auth.setPassword': 'Установить пароль',
            'auth.wrongPassword': 'Неверный пароль',
            'auth.passwordChanged': 'Пароль успешно изменён',
            'auth.firstLogin': 'Первый вход. Пожалуйста, установите пароль.',
            
            // Common / Actions
            'actions.copy': 'Копировать',
            'common.settings': 'Настройки',
            'vpn.status': 'Статус VPN',
            'common.loading': 'Загрузка...',
            'common.error': 'Ошибка',
            'common.success': 'Успешно',
            'common.warning': 'Предупреждение',
            'common.info': 'Информация',
            'common.yes': 'Да',
            'common.no': 'Нет',
            'common.on': 'Вкл',
            'common.off': 'Выкл',
            'common.enabled': 'Включено',
            'common.disabled': 'Отключено',
            'common.apply': 'Применить',
            'common.reset': 'Сбросить',
            'common.refresh': 'Обновить',
            'common.actions': 'Действия',
            'time.h': 'ч',
            'time.min': 'мин',
            'lists.invalidLinesSkipped': 'Пропущено невалидных строк: {n}',
            'lists.leadDomains': 'Здесь — списки доменов для режимов Direct primary и VPN primary. Сам режим для каждой сети задаётся на главной странице, в разделе <a href="#routing-tile" class="list-segments-link" data-goto-segments>«Домашние сети»</a>.',
            'lists.leadBoth': 'Здесь — списки доменов и подсетей для режимов Direct primary и VPN primary. Сам режим для каждой сети задаётся на главной странице, в разделе <a href="#routing-tile" class="list-segments-link" data-goto-segments>«Домашние сети»</a>.',
            'lists.leadSubnets': 'Здесь — списки подсетей для режимов Direct primary и VPN primary. Сам режим для каждой сети задаётся на главной странице, в разделе <a href="#routing-tile" class="list-segments-link" data-goto-segments>«Домашние сети»</a>.',
            'lists.modeSplit': 'Direct primary',
            'lists.modeSplitWhat': 'эти сайты — через VPN',
            'lists.modeSplitWhatSubnets': 'эти адреса — через VPN',
            'lists.modeVpnPrimary': 'VPN primary',
            'lists.modeVpnPrimaryWhat': 'эти сайты — напрямую',
            'lists.modeVpnPrimaryWhatSubnets': 'эти адреса — напрямую',
            'lists.ruleSplit': 'В этом режиме всё идёт <strong>напрямую</strong>, а сайты из этого списка — <strong class="list-mode-hl">через VPN</strong>.',
            'lists.ruleSplitSubnets': 'В этом режиме всё идёт <strong>напрямую</strong>, а адреса из этого списка — <strong class="list-mode-hl">через VPN</strong>.',
            'lists.ruleVpnPrimary': 'В этом режиме всё идёт <strong>через VPN</strong>, а сайты из этого списка — <strong class="list-mode-hl">напрямую</strong>.',
            'lists.ruleVpnPrimarySubnets': 'В этом режиме всё идёт <strong>через VPN</strong>, а адреса из этого списка — <strong class="list-mode-hl">напрямую</strong>.',
            'lists.inModeNow': 'Сейчас в этом режиме',
            'lists.noSegmentsInMode': 'Ни одна сеть сейчас не в этом режиме — список не используется. Режим сети задаётся на главной странице, в разделе <a href="#routing-tile" class="list-segments-link" data-goto-segments>«Домашние сети»</a>.',
            'lists.whichList': 'Какой список брать',
            'lists.otherModeHint': 'У {mode} — {list}',
            'lists.bothListsHint': 'Если один и тот же сайт записан в обоих списках, он всегда идёт через VPN.',
            'lists.bothListsHintSubnets': 'Если один и тот же адрес записан в обоих списках, он всегда идёт через VPN.',
            'lists.overlapWarning': '{items} есть и в другом списке — для них главнее VPN.',
            'lists.overlapWarningOne': '{items} есть и в другом списке — для него главнее VPN.',
            'lists.overlapWarningSubnetOne': '{items} есть и в другом списке — для неё главнее VPN.',
            'lists.overlapMore': 'и ещё {n}',
            'lists.descSplitTcpUdp': 'Весь трафик к этим сайтам идёт через VPN.',
            'lists.descSplitTcpUdpSubnets': 'Весь трафик к этим адресам идёт через VPN.',
            'lists.descSplitUdpOnly': 'Через VPN идёт только UDP к этим сайтам, TCP — напрямую.',
            'lists.descSplitUdpOnlySubnets': 'Через VPN идёт только UDP к этим адресам, TCP — напрямую.',
            'lists.descVpnPrimaryTcpUdp': 'Весь трафик к этим сайтам идёт напрямую, мимо VPN.',
            'lists.descVpnPrimaryTcpUdpSubnets': 'Весь трафик к этим адресам идёт напрямую, мимо VPN.',
            'lists.descVpnPrimaryUdpOnly': 'Напрямую идёт только UDP к этим сайтам, TCP — через VPN.',
            'lists.descVpnPrimaryUdpOnlySubnets': 'Напрямую идёт только UDP к этим адресам, TCP — через VPN.',
            'lists.swapLists': 'Поменять списки местами',
            'lists.swapConfirm': 'Поменять списки местами? Тогда {toVpnPrimary} будет для VPN primary, а {toSplit} — для Direct primary.',
            'lists.unsavedSwitchConfirm': 'В списках есть несохранённые изменения. Переключить и отбросить их?',
            
            // Errors
            'error.network': 'Ошибка сети',
            'error.server': 'Ошибка сервера',
            'error.auth': 'Требуется авторизация',
            'error.unknown': 'Неизвестная ошибка',
            
            // Auth additional
            'auth.username': 'Логин',
            'auth.forgotPassword': 'Забыли пароль?',
            'auth.recoveryTitle': 'Восстановление доступа',
            'auth.recoverySubtitle': 'Введите код восстановления',
            'auth.recoveryCode': 'Код восстановления',
            'auth.recoveryHint': 'Код, который вы сохранили при установке пароля',
            'auth.recover': 'Восстановить доступ',
            'auth.backToLogin': '← Вернуться к входу',
            'auth.changePasswordTitle': 'Смена пароля',
            'auth.changePasswordSubtitle': 'Требуется при первом входе',
            'auth.passwordMinLength': 'Минимум 8 символов',
            'auth.setupTitle': 'Настройка доступа',
            'auth.setupSubtitle': 'Выберите режим авторизации',
            'auth.localOnlyInfo': 'Split-KVN доступен только из локальной сети роутера. Доступ из интернета невозможен.',
            'auth.noPassword': 'Без пароля',
            'auth.noPasswordDesc': 'Быстрый доступ без авторизации',
            'auth.setPasswordDesc': 'Защита от несанкционированного доступа',
            
            // Onboarding
            'onboarding.tip': '💡 Совет',
            'onboarding.setPasswordHint': 'Здесь можно установить пароль для защиты Split-KVN',
            'onboarding.gotIt': 'Понятно',
            
            // VPN additional
            'vpn.loadingConfigs': 'Загрузка конфигураций...',
            'vpn.autostartTooltip': 'Автоматически запускать VPN при загрузке роутера',
            
            // Domains additional
            'domains.editorHint': 'Один домен на строку. Поддомены включаются автоматически.',
            'domains.udponly.hint': 'Один домен на строку. TCP-трафик к этим доменам НЕ пойдёт через VPN.',
            'domains.tcpudp.placeholder': '# TCP+UDP домены — весь трафик через VPN\n# Один домен на строку:\nyoutube.com\nnetflix.com\nopenai.com',
            'domains.udponly.placeholder': '# UDP-only домены — только UDP через VPN\n# TCP к этим доменам идёт напрямую\ndiscord.com\ntwitch.tv\nzoom.us',
            
            // Subnets additional
            'subnets.editorHint': 'Формат: CIDR (например, 157.240.0.0/16). Один адрес на строку.',
            'subnets.udponly.hint': 'Формат: CIDR. TCP-трафик к этим подсетям НЕ пойдёт через VPN.',
            'subnets.tcpudp.placeholder': '# IP-подсети для TCP+UDP маршрутизации\n# Формат CIDR:\n157.240.0.0/16\n31.13.0.0/16',
            'subnets.udponly.placeholder': '# IP-подсети для UDP-only маршрутизации\n# TCP к этим адресам идёт напрямую\n# Пример для Telegram:\n# 91.108.4.0/22',
            
            // Common additional
            'common.upload': 'Загрузить',
            'common.download': 'Скачать',
            'common.uploadFile': 'Загрузить из файла',
            'common.downloadFile': 'Скачать в файл',
            
            // Server additional
            'server.description': 'VPN-сервер позволяет подключаться к роутеру извне. Трафик клиентов маршрутизируется по тем же правилам, что и локальных устройств. Для подключения из интернета необходимо открыть порт 8388. Для расширенного управления переадресацией портов используйте веб-интерфейс роутера.',
            'server.credentials': 'Данные для подключения',
            'server.usernameHint': 'Латинские буквы, цифры, - и _',
            'server.userType': 'Тип подключения',
            'server.userTypeWs': 'Обычный (WebSocket)',
            'server.userTypeReality': 'Reality',
            'server.userTypeTls': 'TLS (WebSocket)',
            'server.userTypeXhttp': 'TLS (xhttp)',
            'server.userTypeHint': 'TLS и Reality — с шифрованием: Happ и другие клиенты на Xray принимают только их. У каждого типа свой порт: TLS (WebSocket) 8444, TLS (xhttp) 8445, Reality 8443, обычный 8388.',
            'server.attention': 'Внимание',
            'server.dontAddToVpn': 'Не добавляйте {method} в VPN.',
            'server.ddnsInfo': 'Ссылки продолжат работать при смене IP.',
            'server.important': 'Важно',
            'server.dontAddIpServices': 'Не добавляйте в VPN:',
            'server.transport': 'Транспорт',
            'server.server': 'Сервер',
            'server.notDefined': 'не определён',
            'server.passwordFormat': 'Для подключения используйте полный пароль в формате:',
            'server.serverKeyUserKey': 'СЕРВЕРНЫЙ_КЛЮЧ:КЛЮЧ_ПОЛЬЗОВАТЕЛЯ',
            'server.dataNotFound': 'Данные не найдены',
            'server.rename': 'Переименовать',
            'server.renameUser': 'Переименовать пользователя',
            'server.newUsername': 'Новое имя',
            'server.confirmDeleteText': 'Вы уверены, что хотите удалить пользователя',
            'server.regenerateKey': 'Сгенерировать новый {type}',
            'server.link': 'Ссылка:',
            'server.copyPassword': 'Скопировать пароль',
            'server.showQr': 'Показать QR-код',
            'server.recommendDdns': 'Рекомендуется использовать DDNS-ссылку — она продолжит работать при смене IP-адреса.',
            'server.disabled': 'VPN-сервер отключён',
            'server.noUsersWarning': 'Нет пользователей — подключение невозможно. Добавьте пользователя для активации VPN-сервера.',
            'server.started': 'VPN-сервер запущен',
            'server.stoppedMsg': 'VPN-сервер остановлен',
            'server.restarted': 'VPN-сервер перезапущен',
            'server.userAdded': 'Пользователь "{name}" добавлен',
            'server.userDeleted': 'Пользователь "{name}" удалён',
            'server.userRenamed': 'Пользователь "{old}" переименован в "{new}"',
            'server.confirmDelete': 'Удалить пользователя "{name}"?',
            'server.enterNewName': 'Новое имя для "{name}":',
            'server.confirmRegenerate': 'Сгенерировать новые данные для "{name}"? Старые перестанут работать.',
            'server.credentialsUpdated': 'Данные для "{name}" обновлены',
            'server.notConfigured': 'VPN-сервер не настроен. Переустановите Split-KVN для автоматической настройки.',
            'server.tabUsers': 'Пользователи и порты',
            'ts.description': 'Роутер входит в вашу сеть Tailscale. С телефона или ноутбука можно открыть панель и выйти в интернет через дом, не открывая портов наружу.',
            'ts.notInstalled': 'Не установлен',
            'ts.installInfo': 'Понадобится аккаунт Tailscale. Загрузка около 19 МБ, на флешке займёт примерно 50 МБ.',
            'ts.install': 'Установить Tailscale',
            'ts.installing': 'Устанавливается…',
            'ts.installingInfo': 'Обычно минута-две. Страницу можно закрыть, установка продолжится.',
            'ts.removing': 'Удаляется…',
            'ts.foreign': 'На роутере уже есть Tailscale',
            'ts.foreignInfo': 'Его поставила не панель. Панель может взять его под управление: вход сохранится, а работать он будет в режиме, совместимом со Split-KVN. Ваши настройки в нём (доступ в домашнюю сеть, DNS, выход в интернет, параметры запуска, например прокси) сбросятся.',
            'ts.adopt': 'Передать панели',
            'ts.loggedOut': 'Вход не выполнен',
            'ts.loggedOutInfo': 'Получите ссылку для входа и откройте её на любом устройстве.',
            'ts.login': 'Войти',
            'ts.waitLink': 'Получаем ссылку для входа…',
            'ts.waitLinkInfo': 'Занимает до полуминуты. VPN должен быть включён: роутер связывается с Tailscale через него.',
            'ts.waitLogin': 'Ждёт входа',
            'ts.step1': 'Откройте ссылку и войдите в свой аккаунт Tailscale.',
            'ts.step2': 'Подтвердите подключение роутера.',
            'ts.step3': 'Эта страница обновится сама.',
            'ts.open': 'Открыть',
            'ts.copy': 'Копировать',
            'ts.cancel': 'Отмена',
            'ts.online': 'В сети',
            'ts.offline': 'Нет связи с Tailscale',
            'ts.offlineInfo': 'Роутер связывается с Tailscale через VPN. Проверьте, что VPN работает.',
            'ts.stopped': 'Tailscale не запущен',
            'ts.stoppedInfo': 'Он проверяется раз в минуту и запускается сам. Если не проходит, напишите в поддержку.',
            'ts.name': 'Имя в сети',
            'ts.panel': 'Панель Split-KVN через Tailscale',
            'ts.panelHint': 'Откроется с любого устройства вашей сети Tailscale. По этому же адресу работает SSH, порт {ports}: проверьте, что его пароль не стандартный. Другие устройства дома недоступны.',
            'ts.panelNoPassword': 'Закрыта: у панели нет пароля. Задайте его, и адрес заработает.',
            'ts.setPassword': 'Задать пароль',
            'ts.expiry': 'Вход действует до',
            'ts.expiryHint': 'Срок можно отключить на сайте Tailscale: Machines → этот роутер → Disable key expiry.',
            'ts.noExpiry': 'без срока',
            'ts.exitTitle': 'Интернет через этот роутер',
            'ts.exit': 'Разрешить выход',
            'ts.exitHint': 'На телефоне в Tailscale выберите этот роутер в пункте Exit Node.',
            'ts.policy': 'Правила для трафика',
            'ts.policyHint': 'Те же, что у домашних сегментов. Одни на все устройства Tailscale.',
            'ts.approve': 'Остался один шаг.',
            'ts.approveHow': 'Разрешите выход на сайте Tailscale: Machines → этот роутер → Edit route settings → Use as exit node.',
            'ts.exitOffRules': 'Выход выключен: правила Split-KVN для него не удержались. Попробуйте включить снова.',
            'ts.logout': 'Выйти из сети',
            'ts.remove': 'Удалить Tailscale',
            'ts.logoutConfirm': 'Роутер выйдет из вашей сети Tailscale. Если вы открыли панель через Tailscale, связь пропадёт. Выйти?',
            'ts.removeConfirm': 'Tailscale будет удалён с роутера вместе со входом. Если вы открыли панель через Tailscale, связь пропадёт. Удалить?',
            'ts.removeOwnConfirm': 'Роутер выйдет из вашей сети Tailscale, и панель перестанет им управлять. Сам пакет останется: он стоял до панели. Если вы открыли панель через Tailscale, связь пропадёт. Продолжить?',
            'ts.adoptConfirm': 'Ваши настройки Tailscale на роутере сбросятся, в том числе параметры запуска, например прокси. Вход сохранится. Если Tailscale для вас единственный способ попасть на этот роутер, подготовьте запасной. Продолжить?',
            'errors.tsMissing': 'Не найдена часть Split-KVN для Tailscale. Переустановите обновление.',
            'errors.tsStatus': 'Не удалось узнать состояние Tailscale',
            'errors.tsBusy': 'Предыдущее действие ещё выполняется, подождите немного',
            'errors.tsNoOwner': 'Этот роутер не может отделить трафик Tailscale (дело в модели или в настройках IPv6), поэтому безопасно поставить его нельзя',
            'errors.tsNoRam': 'На роутере мало свободной памяти (нужно около 90 МБ)',
            'errors.tsNoSpace': 'На флешке мало места (нужно около 100 МБ)',
            'errors.tsNoPackage': 'Пакет не найден. Проверьте интернет на роутере и попробуйте ещё раз.',
            'errors.tsInstall': 'Не удалось установить Tailscale. Попробуйте через несколько минут.',
            'errors.tsStart': 'Tailscale не запустился',
            'errors.tsLogin': 'Вход не завершён. Получите новую ссылку.',
            'errors.tsRemove': 'Tailscale остановлен, но удалить его до конца не удалось. Попробуйте через несколько минут.',
            'errors.tsExit': 'Не удалось переключить выход',
            'errors.tsPolicy': 'Не удалось сменить правила',
            'server.lanAccess': 'Доступ к панели и домашней сети',
            'server.lanAccessLabel': 'Клиентам VPN-сервера доступно',
            'server.lanAccessOff': 'Нет доступа',
            'server.lanAccessPanel': 'Только панель',
            'server.lanAccessLan': 'Панель и домашняя сеть',
            'server.lanAccessHint': 'Нужен пароль панели. Интернет-трафик клиентов VPN-сервера идёт по политике сегмента «VPN-сервер» и от этой настройки не зависит.',
            'server.lanAccessSaved': 'Доступ для клиентов VPN-сервера сохранён',
            'server.lanAccessInactive': 'Сейчас выключен: у панели нет пароля (после восстановления или переустановки). Задайте пароль и нажмите «Применить» ещё раз.',
            'server.lanAccessPanelAddress': 'С телефона, подключённого к VPN-серверу, панель открывается по адресу',
            'server.lanAccessPanelOr': 'если имя не откроется:',
            'server.lanAccessDisablePasswordConfirm': 'Клиентам VPN-сервера открыта панель. Без пароля панель и настройки роутера будут доступны любому, кто подключён к VPN-серверу. Отключайте пароль, только если доверяете всем пользователям VPN-сервера на 100%. Отключить?',
            'server.userActive': 'Пользователь активен',
            'server.userSuspended': 'Пользователь приостановлен',
            'server.suspendBtn': 'Приостановить',
            'server.activateBtn': 'Активировать',
            'server.userSuspendedMsg': 'Пользователь "{name}" приостановлен',
            'server.userResumedMsg': 'Пользователь "{name}" возобновлён',
            'server.unavailable': 'Недоступен',
            'server.notDetermined': 'не определён',
            'server.behindNat': 'Роутер за NAT',
            'server.behindNatProbable': 'Роутер, вероятно, за NAT',
            'server.externalIp': 'Внешний IP',
            'server.externalIpUnknown': 'Не удалось проверить внешний IP (сервисы проверки недоступны). Скорее всего, роутер не имеет прямого внешнего адреса.',
            'server.natWarning': 'Для подключения из интернета роутер должен иметь внешний статический IP-адрес. Обратитесь к провайдеру.',
            'server.directIp': 'Прямой внешний IP',
            'server.directIpInfo': 'Роутер имеет публичный IP — входящие подключения из интернета должны работать',
            'server.path': 'Путь',
            'server.useVlessHint': 'Используйте ссылку vless:// или QR-код для подключения.',
            'server.port': 'Порт сервера',
            'server.portLabel': 'Порт VPN-сервера',
            'server.portHint': 'Допустимые значения: 1024-65535. После смены порта пользователи этого типа отключатся: их ссылки и QR-коды изменятся, их нужно будет разослать заново. Проброс порта на роутере переедет сам.',
            'server.portLabelWs': 'Обычный (WebSocket)',
            'server.portLabelTls': 'TLS (WebSocket)',
            'server.portLabelXhttp': 'TLS (xhttp)',
            'server.portLabelReality': 'Reality',
            'server.portChangeWarningType': 'Сменить порт типа «{type}» на {port}?\n\nПользователи этого типа отключатся: их ссылки и QR-коды изменятся, их нужно будет разослать заново.',
            'server.portChangeWarning': 'Все подключённые VPN-клиенты потеряют соединение. Им нужно будет переконфигурировать с новым портом {port}. Продолжить?',
            
            // Settings
            'settings.auth': 'Авторизация',
            'settings.authHint': 'Split-KVN доступен только из локальной сети роутера.',
            'settings.authDisabled': 'Авторизация отключена. Любой пользователь в локальной сети имеет доступ.',
            'settings.enablePassword': 'Включить пароль',
            'settings.disablePassword': 'Отключить пароль',
            'settings.currentPassword': 'Текущий пароль',
            'settings.webInterface': 'Веб-интерфейс',
            'settings.webPort': 'Порт Split-KVN',
            'settings.changePort': 'Изменить',
            'settings.restarting': 'Перезапуск...',
            'settings.portHint': 'Допустимые значения: 1024-65535. После смены порта потребуется перейти по новому адресу.',
            'settings.updates': 'Обновление',
            'settings.autoUpdate': 'Обновляться автоматически',
            'settings.updateInstalled': 'Установлена:',
            'settings.updateAvailable': 'Доступна:',
            'settings.updateCheck': 'Проверить',
            'settings.updateNow': 'Обновить сейчас',
            'settings.updateSource': 'Источник обновлений',
            'settings.updateSourceHint': 'Адрес опубликованного описания выпусков. Пусто — обновления выключены совсем.',
            'settings.updateHeld': 'Этот выпуск ждёт разрешения на раскатку. Кнопка «Обновить сейчас» поставит его всё равно.',
            'settings.updateRunning': 'Идёт обновление, обычно меньше минуты. Панель может ненадолго перезагрузиться.',
            'settings.updating': 'Обновляется…',
            'settings.updateNone': 'Новых выпусков нет.',
            'settings.updateNoSource': 'Источник обновлений не задан.',
            'settings.confirmUpdateNow': 'Поставить доступный выпуск сейчас? Сначала снимается резервная копия, при сбое откат.',
            'updateFail.unreachable': 'Не удалось достучаться до источника обновлений.',
            'updateFail.badManifest': 'Источник ответил чем-то нечитаемым.',
            'updateFail.noSource': 'Источник обновлений не задан.',
            'updateFail.download': 'Архив выпуска не скачался.',
            'updateFail.checksum': 'Контрольная сумма не совпала — архив отвергнут.',
            'updateFail.archive': 'В архиве не установщик, ничего не менялось.',
            'updateFail.backup': 'Резервная копия не получилась, обновление не начиналось.',
            'updateFail.install': 'Установка не удалась, откатились назад.',
            'updateFail.selfCheck': 'После обновления роутер не прошёл проверку, откатились назад.',
            'updateFail.noSha': 'На роутере нет sha256sum, непроверенный код не ставим.',
            'updateFail.tooBig': 'Архив больше ожидаемого, отвергнут.',
            'settings.updateCheckedAt': 'Проверено: {time}',
            'settings.systemInfo': 'Информация о системе',
            'settings.version': 'Версия:',
            'settings.singboxVersion': 'Движок sing-box:',
            'settings.uptime': 'Uptime системы:',
            'settings.memory': 'Память:',
            'settings.disk': 'Диск /opt:',
            'settings.portChangeTitle': '⚠️ Смена порта веб-интерфейса',
            'settings.portChangeMessage': 'После сохранения Split-KVN будет доступен по новому адресу:',
            'settings.portChangeNote': 'Текущая страница перестанет работать. Вам нужно будет перейти по новому адресу.',
            'settings.saveAndRedirect': 'Сохранить и перейти',
            'settings.portChangeSuccess': '✅ Порт изменён',
            'settings.portChangeNowAvailable': 'Split-KVN теперь доступен по адресу:',
            'settings.autoRedirect': 'Автоматический переход через',
            'settings.seconds': 'сек',
            'settings.redirectNow': 'Перейти сейчас',
            'settings.remoteLists': 'Источник удалённых списков',
            'settings.listsSourceUrl': 'Базовый URL для удалённых списков',
            'settings.save': 'Сохранить',
            'settings.resetToDefault': 'Сбросить',
            'settings.listsSourceWarning': '⚠️ Внимание: Удалённый источник должен содержать 4 текстовых файла с точными именами: tcp_udp_domains.txt, udp_domains.txt, tcp_udp_subnets.txt, udp_subnets.txt. Если удалённые списки недоступны, маршрутизация будет использовать только локальные списки (по умолчанию пустые).',
            'settings.confirmResetListsSource': 'Сбросить URL источника удалённых списков к значению по умолчанию?',
            'devpolicy.title': 'Политики для устройств',
            'devpolicy.intro': 'Здесь наши режимы маршрутизации становятся доступны в собственной панели управления роутера. Там любому устройству — телефону, ноутбуку, телевизору — можно назначить свою политику. Неважно, как и где оно подключено.',
            'tab.devpolicy': 'Политики для устройств',
            'devpolicy.d.fullvpn': 'Всё через VPN. Без VPN — без интернета.',
            'devpolicy.d.vpnprimary': 'Российское напрямую, остальное через VPN.',
            'devpolicy.d.split': 'Сайты из списка VPN — через VPN, остальное напрямую.',
            'devpolicy.d.direct': 'Всё напрямую, VPN не используется.',
            'devpolicy.h1': '1. Политики в роутере',
            'devpolicy.h2': '2. Как назначить политику устройству',
            'devpolicy.s1': 'Шаг 1. Откройте списки клиентов в панели управления роутера',
            'devpolicy.s1link': 'Открыть списки клиентов →',
            'devpolicy.s1hint': '(в новой вкладке). Нужен логин и пароль администратора роутера.',
            'devpolicy.s2': 'Шаг 2. Нажмите на устройство',
            'devpolicy.s2hint': 'Устройство должно быть в «Зарегистрированных клиентах». Если его там нет — сначала зарегистрируйте (оно может быть среди незарегистрированных).',
            'devpolicy.s3': 'Шаг 3. Выберите политику доступа «SplitKVN …»',
            'devpolicy.s3hint': 'Изменение сохраняется сразу.',
            'devpolicy.s4': 'Шаг 4. Кабель и Wi-Fi — для роутера это два разных устройства',
            'devpolicy.s4a': 'Всё, что умеет подключаться и так и так — ноутбук, компьютер, телевизор, приставка, — имеет один адрес для кабеля и другой для Wi-Fi. Назначьте политику обоим, даже если сейчас устройство подключено только одним способом.',
            'devpolicy.s4b': 'iPhone, iPad, Mac и Android по умолчанию в каждой сети Wi-Fi ходят с «частным» адресом. Выключите его для домашней сети, иначе роутер не узнает устройство: iPhone/iPad — Настройки → Wi-Fi → (i) у сети → «Частный адрес Wi-Fi» → Выкл; Mac — Системные настройки → Wi-Fi → Подробнее → «Частный адрес Wi-Fi» → Выкл; Android — Wi-Fi → сеть → Конфиденциальность → «MAC-адрес устройства».',
            'devpolicy.s5': 'Как проверить',
            'devpolicy.s5a': 'Откройте на устройстве 2ip.ru и любой зарубежный сайт «мой IP». При «VPN основной» 2ip.ru покажет домашний адрес, а зарубежный сайт — адрес VPN.',
            'devpolicy.hint': 'Отдельное устройство можно перевести на нужную политику маршрутизации, в каком бы сегменте оно ни было, по кабелю или по Wi-Fi.',
            'devpolicy.needTitle': 'Нужен компонент прошивки «Клиент прокси».',
            'devpolicy.needText': 'Без него роутер не умеет такие политики.',
            'devpolicy.need1': 'Откройте {link}.',
            'devpolicy.need1Link': 'панель управления роутера → Общие настройки',
            'devpolicy.need2': '«Изменить набор компонентов» → отметьте «Клиент прокси» → «Установить обновление».',
            'devpolicy.need3': 'Роутер перезагрузится (около 5 минут без интернета). Потом вернитесь сюда и нажмите «Создать в роутере».',
            'devpolicy.whereTitle': 'Где это в панели управления роутера:',
            'devpolicy.linkConnections': 'Подключения-прокси',
            'devpolicy.linkConnectionsPath': 'Интернет → Другие подключения → Прокси',
            'devpolicy.linkPolicies': 'Политики доступа',
            'devpolicy.linkPoliciesPath': 'Интернет → Приоритеты подключений → Политики доступа в интернет',
            'devpolicy.linkDevices': 'Назначить устройство',
            'devpolicy.linkDevicesPath': 'Список устройств → устройство → «Политика доступа в интернет» → «SplitKVN …»',
            'devpolicy.inRouter': '✓ в роутере ({name})',
            'devpolicy.notInRouter': 'нет в роутере',
            'devpolicy.wrongPort': 'в роутере стоит порт {port} — подключение смотрит не туда',
            'devpolicy.portWillChange': 'порт изменён: в роутере {old} → станет {new}',
            'devpolicy.port': 'порт {port}',
            'devpolicy.edit': '✎ изменить',
            'devpolicy.newPort': 'Новый порт:',
            'devpolicy.cancel': 'отмена',
            'devpolicy.portsWarning': '<strong>⚠️ Опасная зона.</strong> Меняйте порт, только если понимаете, зачем. Если не знаете, что это, — вам это, скорее всего, не нужно.',
            'devpolicy.btnCreate': 'Создать в роутере',
            'devpolicy.btnUpToDate': 'Актуально',
            'devpolicy.btnUpToDateHint': 'Всё совпадает — делать ничего не нужно',
            'devpolicy.btnSave': 'Сохранить и обновить',
            'devpolicy.btnFix': 'Исправить в роутере',
            'devpolicy.btnDelete': 'Удалить из роутера',
            'devpolicy.btnDeleteNone': 'Удалять нечего',
            'devpolicy.deleteConfirm': 'Удалить «{name}» из роутера? Устройства на этой политике вернутся к обычной маршрутизации.',
            'devpolicy.done': 'Готово',
            'devpolicy.removed': 'Удалено из роутера',
            'devpolicy.p.fullvpn': 'Только VPN',
            'devpolicy.p.vpnprimary': 'VPN основной',
            'devpolicy.p.split': 'Напрямую основной',
            'devpolicy.p.direct': 'Напрямую',
            'settings.dangerZone': '⚠️ Опасная зона',
            'settings.dangerZoneDescription': 'Расширенные настройки, которые могут сломать DNS и VPN. Меняйте только если знаете, что делаете.',
            'settings.dnsmasqPort': 'Внутренний порт dnsmasq',
            'settings.dnsmasqPortWarning': '🔴 КРИТИЧНО: Этот порт используется внутри для DNS-маршрутизации. Изменение требует полного перезапуска системы (dnsmasq, iptables, sing-box). Неправильная конфигурация может сломать всё DNS-разрешение. Значение по умолчанию: 5354. Меняйте только при конфликте портов.',
            'settings.confirmChangeDnsmasqPort': 'КРИТИЧНО: Изменение порта dnsmasq на {port} перезапустит все VPN-сервисы. DNS может быть временно недоступен. Текущее значение по умолчанию: {default}. Вы абсолютно уверены?',
            'backup.title': 'Резервная копия',
            'backup.hint': 'Один файл: конфигурации, подписки, активный сервер, пользователи VPN-сервера, ваши списки, политики сегментов и настройки. Пароль панели в него не входит.',
            'backup.download': 'Скачать бэкап',
            'backup.downloadStarted': 'Скачивание бэкапа началось',
            'backup.restoreLabel': 'Восстановить из файла',
            'backup.restoreHwid': 'Восстановить и идентификатор роутера (HWID)',
            'backup.restoreHwidHint': 'Включите при переносе на другой роутер: подписки с защитой по HWID продолжат работать. При восстановлении на этом же роутере оставьте выключенным.',
            'backup.restore': 'Восстановить',
            'backup.warning': 'В файле есть ссылки подписок и ключи серверов: храните его как пароль. Восстановление заменяет все текущие конфигурации и ненадолго прерывает VPN; текущее состояние сначала сохраняется на роутере.',
            'backup.chooseFile': 'Сначала выберите файл бэкапа',
            'backup.confirmRestore': 'Заменить все конфигурации, подписки, пользователей VPN-сервера, списки и настройки содержимым этого файла? VPN прервётся на несколько секунд. Текущее состояние сначала сохранится на роутере.',
            'backup.restored': 'Восстановлено: конфигураций — {configs}, подписок — {subscriptions}, пользователей VPN-сервера — {users}. Перезагрузка...',
            'backup.restoreFailed': 'Восстановление не удалось',
            'backup.empty': 'файл пустой',
            'backup.tooLarge': 'файл слишком большой',
            'backup.notArchive': 'это не архив бэкапа',
            'backup.badEntry': 'в архиве есть посторонние файлы',
            'backup.notManagerBackup': 'это не бэкап VPN Manager',
            'backup.badJson': 'данные в бэкапе повреждены',
            'backup.snapshotFailed': 'не удалось сохранить текущее состояние, ничего не изменено',
            'backup.internal': 'внутренняя ошибка',
            'backup.downloadFailed': 'Не удалось скачать бэкап',
            'settings.logTitle': 'Журнал',
            'settings.logHint': 'Журнал хранится в оперативной памяти роутера, чтобы не изнашивать флешку, и после перезагрузки начинается заново. Раз в сутки предупреждения и ошибки копируются на флешку.',
            'settings.verboseOn': 'Подробный журнал на 1 час',
            'settings.verboseOff': 'Выключить подробный журнал',
            'settings.verboseActiveUntil': 'Подробный журнал включён до {time}: записывается каждое соединение.',
            'settings.verboseInactive': 'Обычный журнал: только предупреждения и ошибки.',
            'settings.verboseConfirm': 'Смена уровня журнала перезапускает sing-box: VPN прервётся на несколько секунд. Продолжить?',
            'settings.verboseEnabled': 'Подробный журнал включён на 1 час',
            'settings.verboseDisabled': 'Подробный журнал выключен',
            'logs.download': 'Скачать',
            'logs.downloadHint': 'Скачать весь журнал текстовым файлом',
            'logs.downloadFailed': 'Не удалось скачать журнал',
            'backup.unauthorized': 'сессия истекла, войдите заново',
            'Authorization required': 'сессия истекла, войдите заново',
            'backup.activeMissing': 'Активного сервера из бэкапа в нём не нашлось, поэтому сейчас сервер не выбран. Выберите его на вкладке VPN.',
            
            // Confirm
            'confirm.areYouSure': 'Вы уверены?',
            
            // Logs additional
            'logs.install': 'Установка',
            'logs.copyLog': 'Копировать лог',
            'logs.copy': 'Копировать',
            'logs.selectLog': 'Выберите лог для просмотра...',
            
            // Import
            'import.title': 'Импорт конфигурации',
            'import.file': 'Файл (.conf)',
            'import.subscription': 'Подписка',
            'import.tabLink': 'URL / подписка',
            'import.linkLabel': 'Ссылка на сервер или подписку',
            'import.linkHint': 'Ссылка на сервер (Shadowsocks, VLESS, VMess, Trojan, Hysteria2) добавит один сервер, ссылка https:// — подписку.',
            'import.configUrl': 'URL конфигурации',
            'import.supportedProtocols': 'Поддерживаются: Shadowsocks, VLESS, VMess, Trojan, Hysteria2',
            'import.subscriptionUrl': 'URL подписки',
            'import.subscriptionName': 'Название подписки',
            'import.subscriptionNameHint': 'Необязательно. Если не указано, будет определено автоматически.',
            'import.supportedFormats': 'Поддерживаемые форматы подписок',
            'import.supportedServerProtocols': 'Поддерживаемые протоколы серверов',
            'import.autoUpdate': 'Автообновление',
            'import.serversFound': 'Найдено серверов',
            'import.configName': 'Название конфигурации',
            'import.wgConfigFile': 'Файл конфигурации WireGuard',
            'import.selectOrDrag': 'Выберите файл или перетащите сюда',
            'import.pasteContent': 'Или вставьте содержимое файла',
            'import.preview': 'Предпросмотр:',
            'import.validate': 'Проверить',
            'import.addSubscription': 'Добавить подписку',
            'import.label.protocol': 'Протокол',
            'import.label.name': 'Название',
            'import.label.server': 'Сервер',
            'import.label.port': 'Порт',
            'import.label.method': 'Метод',
            'import.label.plugin': 'Маскировка',
            'import.label.security': 'Безопасность',
            'import.label.address': 'Адрес',
            
            // QR
            'qr.title': 'QR-код',
            
            // Remote lists additional
            'remoteLists.updated': 'Обновлено',
            
            // Recovery
            'recovery.saveCode': '⚠️ Сохраните код восстановления!',
            'recovery.screenshot': '📱 Сделайте скриншот или сохраните код в мессенджер/заметки.',
            'recovery.needForPassword': 'Этот код понадобится, если вы забудете пароль.',
            'recovery.lostWarning': '⚠️ Если вы потеряете код и забудете пароль, потребуется сброс настроек Split-KVN через SSH.',
            'recovery.iSavedCode': 'Я сохранил код',
            
            // Routing tile
            'routing.refreshSegments': "Обновить домашние сети",
            'routing.showAllSegments': "Показать все домашние сети",
            'routing.hideSegments': 'Скрыть сегменты',
            
            // IPv6 toggle
            'ipv6.toggle': 'Включить/выключить IPv6',
            
            // AmneziaWG
            'awg.description': 'AmneziaWG — модификация WireGuard с обфускацией для обхода DPI. Параметры Jc, Jmin, Jmax, S1, S2, H1-H4 должны совпадать с сервером.',
            'awg.localAddress': 'Локальный адрес',
            'awg.signatures': 'Пакеты-подписи I1–I5 (AmneziaWG 1.5+)',
            'awg.v30': 'AmneziaWG 3.0: защита заголовков и тайминги',
            'awg.seconds': 'с',
            'awg.localAddressHint': 'IP-адрес клиента в сети',
            'awg.obfuscationParams': 'Параметры обфускации',
            'awg.minJunk': 'Мин. junk',
            'awg.maxJunk': 'Макс. junk',
            
            // Errors
            'errors.connection': 'Ошибка соединения',
            'errors.network': 'Ошибка сети',
            'errors.loading': 'Ошибка загрузки',
            'errors.saving': 'Ошибка сохранения',
            'errors.deleting': 'Ошибка удаления',
            'errors.unknown': 'Неизвестная ошибка',
            'errors.vpnStart': 'Ошибка запуска VPN',
            'errors.vpnStop': 'Ошибка остановки VPN',
            'errors.noLastActiveConfig': 'Последняя активная конфигурация не найдена. Сначала активируйте VPN конфигурацию.',
            'errors.vpnActivation': 'Ошибка активации',
            'errors.copyFailed': 'Ошибка копирования',
            'errors.readFile': 'Ошибка чтения файла',
            'errors.portRequired': 'Введите номер порта',
            'errors.portRange': 'Порт должен быть в диапазоне 1024-65535',
            'errors.portReserved': 'Порт {port} зарезервирован системой',
            'errors.passwordMismatch': 'Пароли не совпадают',
            'errors.currentPasswordRequired': 'Введите текущий пароль',
            'errors.checkSubscription': 'Сначала проверьте подписку',
            'errors.loadDomains': 'Не удалось загрузить список доменов',
            'errors.loadSubnets': 'Не удалось загрузить список подсетей',
            'errors.loadConfigs': 'Не удалось загрузить конфигурации',
            'errors.policyFailed': 'Ошибка сохранения политики',
            'errors.listBindingSame': 'У двух режимов должны быть разные списки',
            'errors.vpnLanAccessNeedsPassword': 'Сначала задайте пароль панели: без него панель открыта любому пользователю VPN-сервера. Потом пароль можно будет отключить — с предупреждением.',
            'errors.vpnLanAccessPasswordRisk': 'Клиентам VPN-сервера открыта панель: без пароля она доступна им всем.',
            'errors.vpnLanAccessFailed': 'Не удалось сохранить доступ для клиентов VPN-сервера',
            'errors.listBindingFailed': 'Не удалось сохранить списки для режимов',
            'errors.segmentsUpdate': "Не удалось обновить домашние сети",
            'errors.qrModalNotFound': 'Модальное окно QR-кода не найдено',
            'errors.serverStart': 'Ошибка запуска',
            'errors.serverStop': 'Ошибка остановки',
            'errors.serverRestart': 'Ошибка перезапуска',
            'errors.serverAdd': 'Ошибка добавления',
            'errors.serverDelete': 'Ошибка удаления',
            'errors.serverRename': 'Ошибка переименования',
            'errors.serverRegenerate': 'Ошибка регенерации',
            'errors.invalidName': 'Имя может содержать только латинские буквы, цифры, - и _',
            'errors.portChange': 'Ошибка при смене порта',
            'errors.serverPortChange': 'Не удалось изменить порт VPN-сервера',
            'errors.urlRequired': 'URL обязателен',
            'errors.urlInvalid': 'URL должен начинаться с http:// или https://',
            'errors.listsSourceSave': 'Не удалось сохранить URL источника списков',
            'errors.listsSourceReset': 'Не удалось сбросить URL источника списков',
            'errors.dnsmasqPortChange': 'Не удалось изменить порт dnsmasq',
            'errors.withMessage': 'Ошибка: {message}',
            'errors.subscriptionSave': 'Ошибка сохранения подписки',
            'errors.subscriptionUpdate': 'Ошибка обновления подписки',
            'errors.domainExists': 'Домен уже существует в списке',
            'errors.settingsSave': 'Ошибка сохранения настроек',
            'errors.subscriptionIdRequired': 'ID подписки не указан',
            'errors.emptyListServersKept': 'Новый список пуст. Текущие серверы сохранены.',
            'errors.noSupportedServers': 'Не найдено серверов с поддерживаемыми протоколами',
            'errors.singboxStartFailed': 'sing-box не запустился',
            'errors.vpnIsOff': 'VPN выключен. Сначала включите его',
            'errors.ssPluginUnsupported': 'Не добавлено: этому ключу Shadowsocks нужен плагин «{reason}», роутер с ним работать не умеет. Поддерживаются v2ray-plugin и simple-obfs.',
            'errors.ssPluginOptions': 'Не сохранено: с такой настройкой маскировки Shadowsocks роутер работать не умеет ({reason})',
            'errors.serverRejected': 'Ничего не изменилось, VPN работает как раньше: sing-box не принимает этот сервер ({reason})',
            'errors.singboxNotInstalled': 'sing-box не установлен',
            'errors.vpnServerNotConfigured': 'VPN-сервер не настроен',
            'errors.usernameRequired': 'Имя пользователя обязательно',
            'errors.subscriptionLoadFailed': 'Не удалось загрузить подписку. Текущие серверы сохранены.',
            'errors.invalidValue': 'Неверное значение',
            'errors.invalidInterval': 'Неверный интервал. Допустимые: 6, 12, 24',
            'errors.cannotDeleteActiveSubscription': 'Нельзя удалить подписку, пока активен сервер из неё. Сначала остановите VPN.',
            'errors.validationErrors': 'Ошибки валидации',
            'errors.enabledRequired': 'Параметр enabled обязателен',
            'errors.intervalRequired': 'Параметр interval обязателен',
            'errors.paramQRequired': 'Параметр q обязателен',
            'errors.updateScriptNotFound': 'Скрипт обновления не найден',
            'errors.oldNewNameRequired': 'Старое и новое имя пользователя обязательны',
            'errors.specifyUsername': 'Укажите имя пользователя',
            'errors.fileNotFound': 'Файл не найден',
            
            // Success messages
            'success.copied': 'Скопировано',
            'success.codeCopied': 'Код скопирован',
            'success.passwordSet': 'Пароль установлен',
            'success.saved': 'Сохранено',
            'success.deleted': 'Удалено',
            'success.updated': 'Обновлено',
            'success.passwordChanged': 'Пароль успешно изменен',
            'success.authDisabled': 'Авторизация отключена',
            'success.authModeChanged': 'Режим авторизации изменён',
            'success.serverDeleted': 'Сервер удалён',
            'success.configUpdated': 'Конфигурация обновлена',
            'success.configAdded': 'Конфигурация добавлена',
            'success.configDeleted': 'Конфигурация удалена',
            'success.configParsed': 'Конфигурация успешно распарсена',
            'success.configImported': 'Конфигурация импортирована',
            'success.subscriptionDeleted': 'Подписка удалена',
            'success.fileDownloaded': 'Файл скачан',
            'success.rulesUpdated': 'Правила dnsmasq/iptables обновлены',
            'success.iptablesUpdated': 'Правила iptables обновлены',
            'success.portChanged': 'Порт изменён',
            'success.serverPortChanged': 'Порт VPN-сервера успешно изменён',
            'success.updateSourceSaved': 'Источник обновлений сохранён',
            'success.updateStarted': 'Обновление запущено',
            'success.updateDone': 'Обновлено до {version}',
            'success.updateChecked': 'Проверено',
            'success.autoUpdateOn': 'Автообновление включено',
            'success.autoUpdateOff': 'Автообновление выключено',
            'success.listsSourceSaved': 'URL источника удалённых списков сохранён',
            'success.listsSourceReset': 'URL источника удалённых списков сброшен к значению по умолчанию',
            'success.dnsmasqPortChanged': 'Порт dnsmasq изменён. Службы перезапускаются...',
            'success.accessRestored': 'Доступ восстановлен! Войдите с логином admin и паролем admin.',
            'success.copiedToClipboard': 'Скопировано в буфер обмена',
            'success.policyUpdated': 'Политика обновлена',
            'success.listBindingSaved': 'Списки для режимов сохранены',
            'success.segmentsUpdated': "Домашние сети обновлены",
            'success.logCleared': 'Лог очищен',
            'success.allLogsCleared': 'Все логи очищены',
            'success.listsUpdated': 'Списки обновлены ({domains} доменов, {subnets} подсетей)',
            'success.listsUpdatedShort': 'Списки обновлены',
            'success.portClosed': 'Порт 8388 закрыт',
            'success.portOpened': 'Порт 8388 открыт',
            'success.vpnStopped': 'VPN остановлен',
            
            // Info/warning messages
            'info.pleaseWait': 'Подождите, операция выполняется...',
            'info.startingVpn': 'Запускаем VPN...',
            'info.checkingConfig': 'Проверка конфигурации...',
            'info.checkingIp': 'Проверка IP...',
            'info.disablingIpv6': 'Отключение IPv6...',
            'info.enablingIpv6': 'Включение IPv6...',
            'info.closingPort': 'Закрытие порта 8388...',
            'info.openingPort': 'Открытие порта 8388...',
            'info.stoppingVpn': 'Останавливаем VPN...',
            'info.updatingSubscription': 'Обновление подписки...',

            // Subscription
            'subscription.editWarningTitle': 'Редактировать сервер из подписки',
            'subscription.editWarningMessage': 'Этот сервер из подписки. Ваши изменения могут быть перезаписаны при обновлении подписки. Редактируйте только если знаете, что делаете.',
            'subscription.deleteWarningTitle': 'Удалить сервер из подписки',
            'subscription.deleteWarningMessage': 'Этот сервер из подписки "{name}". Он может вернуться при следующем обновлении подписки. Удалить?',
            'subscription.subscription': 'Подписка',
            'subscription.updated': 'Обновлено',
            'subscription.autoEvery': 'Авто: каждые',
            'subscription.hours': 'ч',
            'subscription.days': 'д',
            'subscription.expired': 'Истекла',
            'subscription.expiresIn': 'Истекает через',
            'subscription.trafficUsed': 'Использовано трафика',
            'subscription.downloaded': 'Скачано',
            'subscription.updateInterval': 'Рекомендуемый интервал обновления',
            'subscription.enterUrl': 'Введите URL подписки',
            'subscription.loading': 'Загрузка...',
            'subscription.noServersFound': 'Не найдено серверов с поддерживаемыми протоколами',
            'subscription.andMore': '... и ещё {count} серверов',
            'subscription.addedToast': 'Подписка добавлена ({count} серверов)',
            'subscription.updatedToast': 'Подписка обновлена ({count} серверов)',
            'subscription.deleteTitle': 'Удалить подписку',
            'subscription.rename': 'Переименовать',
            'subscription.renamePrompt': 'Новое имя подписки:',
            'subscription.renamed': 'Подписка переименована',
            'subscription.deleteMessage': 'Удалить подписку "{name}" и все её серверы?',

            'warning.listEmpty': 'Список пуст',
            'warning.logEmpty': 'Лог пуст',

            // Donate
            'donate.button': 'Донат',
            'donate.title': '{donut_icon} Поддержать проект',
            'donate.message': 'Split-KVN создавался на энтузиазме бессонными ночами. Если проект стал вам полезен, значит силы были вложены не зря.<br><br>Разработчик будет благодарен за вознаграждение на ваше усмотрение в {usdt_icon} USDT (TRC-20).<br><br>Это необязательно, но будет очень приятно =)',
            'donate.copyAddress': 'Скопировать адрес',
            'donate.copied': 'Адрес скопирован!',
            'donate.thankYou': 'Спасибо за вашу поддержку!',
            'donate.close': 'OK',
            // Phrases that had only an English text (and the system monitor card, which had none)
            'actions.retry': 'Повторить',
            'vpnCheck.title': 'Проверка VPN',
            'vpnCheck.active': 'VPN работает',
            'vpnCheck.inactive': 'VPN не работает',
            'vpnCheck.currentIp': 'Текущий IP',
            'vpnCheck.vpnServer': 'VPN-сервер',
            'vpnCheck.notConfigured': 'не настроен',
            'vpnCheck.status': 'Состояние',
            'segments.vpnClients': 'VPN-клиенты',
            'segments.port': 'порт',
            'dialog.cancel': 'Отмена',
            'dialog.ok': 'OK',
            'configModal.addTitle': 'Добавить VPN-сервер',
            'configModal.saving': 'Сохраняю...',
            'messages.vpnActivated': 'VPN включён',
            'messages.intervalChanged': 'Интервал изменён',
            'ipv6.on': 'IPv6: ВКЛ',
            'ipv6.off': 'IPv6: ВЫКЛ',
            'ipv6.confirmDisable': 'Выключить IPv6?\n\nТак VPN работает стабильнее.',
            'ipv6.confirmEnable': '⚠️ Включить IPv6?\n\nВНИМАНИЕ: с включённым IPv6 VPN может работать неправильно!\nЧасть трафика может пойти мимо VPN.\n\nПродолжить?',
            'port8388.open': 'Порт 8388: открыт',
            'port8388.openBtn': 'Открыть порт 8388',
            'port8388.confirmClose': 'Порт 8388 уже открыт.\n\nЗакрыть? VPN-сервер станет недоступен из интернета.',
            'port8388.confirmOpen': 'Открыть порт 8388 для VPN-сервера?\n\nК роутеру как к VPN-серверу можно будет подключаться из интернета.',
            'stopVpn.title': "Выключить VPN?",
            'stopVpn.message': "Выключатся все серверы и правила для сайтов. Интернет будет работать напрямую, без VPN.",
            'import.enterUrl': 'Введите ссылку на конфигурацию',
            'import.pasteConfig': 'Вставьте содержимое файла конфигурации',
            'import.awgNotSupported': '⚠️ AmneziaWG временно не поддерживается из-за ошибки в sing-box-extended. Используйте обычный WireGuard или другие протоколы.',
            'import.parseError': 'Не удалось разобрать ссылку',
            'import.parsingError': 'Ошибка разбора',
            'confirm.close': 'Закрыть',
            'config.deleteTitle': 'Удалить конфигурацию',
            'config.deleteMessage': 'Удалить конфигурацию «{name}»?',
            'lists.saving': 'Сохраняю...',
            'lists.savingAndApplying': 'Сохраняю и применяю...',
            'lists.savedSuccess': 'Сохранено',
            'lists.domainsSaved': 'Список доменов {type} сохранён',
            'lists.subnetsSaved': 'Список подсетей {type} сохранён',
            'lists.loadedFrom': 'Загружено из {file}',
            'lists.fileLoaded': 'Файл «{file}» загружен',
            'lists.fileDownloaded': 'Файл «{file}» скачан',
            'lists.replaceConfirm': 'Заменить текущий список? (Отмена — добавить в конец)',
            'lists.empty': '(пусто)',
            'port.changeConfirm': 'Сменить порт на {port}?\n\nПосле смены Split-KVN будет доступен по адресу:\n{url}',
            'port.changed': 'Порт изменён на {port}. Перейдите по адресу: {url}',
            'autostart.enabled': 'Автозапуск включён',
            'autostart.disabled': 'Автозапуск выключен',
            'password.mismatch': 'Пароли не совпадают',
            'password.tooShort': 'Пароль должен быть не короче 8 символов',
            'password.enterRecovery': 'Введите код восстановления',
            'port.reserved': 'Порт {port} занят системой',
            'logs.loading': 'Загрузка...',
            'logs.fileNotExists': 'Файла журнала нет',
            'logs.empty': '(журнал пуст)',
            'logs.info': '{path} • строк: {lines} • {size} КБ',
            'logs.error': 'Ошибка',
            'logs.confirmClear': 'Очистить журнал «{name}»?',
            'logs.qrError': 'Ошибка создания QR-кода',
            'logs.qrLibNotLoaded': 'Библиотека QR-кодов не загрузилась',
            'autoupdate.enabledMsg': 'Автообновление включено',
            'autoupdate.disabledMsg': 'Автообновление выключено',
            'autoupdate.intervalChanged': 'Интервал изменён: {interval}',
            'autoupdate.updateError': 'Ошибка обновления',
            'remoteLists.loading': 'Загрузка...',
            'system.monitor': 'Системный монитор',
            'system.refresh': 'Обновить',
            'system.toggle': 'Свернуть/развернуть',
            'system.cpu': 'Процессор',
            'system.memory': 'Память',
            'system.disk': 'Флешка',
            'system.uptime': 'Работает',
        }
    };
    
    // Current language (loaded from localStorage or default)
    let currentLanguage = localStorage.getItem('vpn-manager-language') || CONFIG.DEFAULT_LANGUAGE;
    if (!TRANSLATIONS[currentLanguage]) {
        currentLanguage = CONFIG.DEFAULT_LANGUAGE;
    }
    
    /**
     * Get translated string by key
     * @param {string} key - Translation key
     * @param {object} params - Optional parameters for interpolation
     * @returns {string} - Translated string or key if not found
     */
    function t(key, params = {}) {
        // B67: "errors.serverRejected|<what sing-box said>" from the router
        // B74: the same for what is wrong with the plugin of Shadowsocks
        const why = typeof key === 'string' && key.match(/^(errors\.(?:serverRejected|ssPluginUnsupported|ssPluginOptions))\|/);
        if (why) {
            const reason = key.slice(key.indexOf('|') + 1);
            // a function: "$&" in the text of sing-box must stay as it is
            return t(why[1]).replace('{reason}', () => reason);
        }
        const lang = TRANSLATIONS[currentLanguage] || TRANSLATIONS[CONFIG.DEFAULT_LANGUAGE];
        let str = lang[key] || TRANSLATIONS[CONFIG.DEFAULT_LANGUAGE][key] || key;
        
        // Simple parameter interpolation: {param} -> value
        Object.keys(params).forEach(param => {
            // a function: "$&" in a value (a server name) must stay as it is
            str = str.replace(new RegExp(`\\{${param}\\}`, 'g'), () => params[param]);
        });
        
        return str;
    }
    
    // Words that change with a number: "key_one", "key_few", "key_many", "key_other"
    function tn(key, n, params = {}) {
        let form = 'other';
        try { form = new Intl.PluralRules(currentLanguage).select(n); } catch (_) { /* a very old browser */ }
        const full = `${key}_${form}`;
        return t(TRANSLATIONS[currentLanguage]?.[full] ? full : `${key}_other`, { n, ...params });
    }

    // "3 days 4 hours", "40 minutes": the biggest unit, and the next one when asked for two
    function durText(sec, units = 1) {
        const parts = [['day', 86400], ['hour', 3600], ['min', 60]];
        let i = parts.findIndex(([, s]) => sec >= s);
        if (i < 0) return t('dur.less');
        const out = [];
        for (const last = Math.min(parts.length, i + units); i < last; i++) {
            const n = Math.floor(sec / parts[i][1]);
            sec -= n * parts[i][1];
            if (n) out.push(tn('dur.' + parts[i][0], n));
        }
        return out.join(' ');
    }

    /**
     * Set application language
     * @param {string} lang - Language code ('en' or 'ru')
     */
    function setLanguage(lang) {
        if (!TRANSLATIONS[lang]) {
            console.warn(`Language '${lang}' not supported, falling back to ${CONFIG.DEFAULT_LANGUAGE}`);
            lang = CONFIG.DEFAULT_LANGUAGE;
        }
        
        currentLanguage = lang;
        localStorage.setItem('vpn-manager-language', lang);
        
        // Update all DOM elements with data-i18n attribute
        updatePageTranslations();
        // B1: texts the Domains/Subnets tabs render themselves
        updateListModeUI();
        // Multi mode: tile, apply bar and config-list checkboxes are rendered by JS
        if (multiState.available) {
            renderMultiUI();
            if (state.configs.length > 0) renderConfigs();
        }
        
        // Update language selector
        const langSelect = document.getElementById('language-select');
        if (langSelect) {
            langSelect.value = lang;
        }
        
        // Notify backend about language change (for logs)
        fetch(`${CONFIG.API_BASE}/settings.cgi/language`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ language: lang })
        }).catch(() => {}); // Ignore errors
    }
    
    /**
     * Update all DOM elements with translations
     */
    function updatePageTranslations() {
        // Update elements with data-i18n attribute (text content)
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            el.textContent = t(key);
        });
        
        const ICON_PARAMS = {
            usdt_icon: '<svg class="tether-icon" viewBox="0 0 339.43 295.27" width="16" height="14" style="vertical-align:-2px"><path fill="#50af95" d="M62.15 1.45l-61.89 130a2.52 2.52 0 0 0 .54 2.94l167.15 160.17a2.55 2.55 0 0 0 3.53 0L338.63 134.4a2.52 2.52 0 0 0 .54-2.94l-61.89-130A2.5 2.5 0 0 0 275 0H64.45a2.5 2.5 0 0 0-2.3 1.45z"/><path fill="#fff" d="M191.19 144.8v-.12c-1.2.09-7.4.46-21.23.46-11 0-18.81-.33-21.55-.46v.13c-42.51-1.87-74.24-9.27-74.24-18.13s31.73-16.25 74.24-18.15v28.91c2.78.2 10.74.67 21.74.67 13.2 0 19.81-.55 21-.66v-28.9c42.42 1.89 74.08 9.29 74.08 18.13s-31.65 16.29-74.08 18.12zm0-39.25V79.68h59.2V40.23H89.21v39.45h59.19v25.86c-48.11 2.17-84.29 11.74-84.29 23.16S100.29 150.87 148.4 153v64.82h42.79V153c48-2.15 84.07-11.71 84.07-23.12s-36.09-20.96-84.07-23.13z"/></svg>',
            donut_icon: '<svg viewBox="0 0 100 100" width="22" height="22" style="vertical-align:-4px"><circle cx="50" cy="50" r="42" fill="#d4a574"/><circle cx="50" cy="50" r="18" fill="#1e1e2e"/><path d="M8 45c0-23.2 18.8-42 42-42s42 18.8 42 42c0 3-1.5 5-4 5-3 0-4-3-6-5s-5-4-8-4-6 2-8 4-3 5-6 5-5-3-7-5-5-4-8-4-6 2-8 4-3 5-6 5-5-3-7-5-5-4-8-4-6 2-8 4-4 5-7 5c-2.5 0-4-2-4-5z" fill="#ff69b4"/><circle cx="50" cy="50" r="18" fill="#1e1e2e"/></svg>'
        };
        // Update elements with data-i18n-html attribute (allows HTML/SVG inside)
        document.querySelectorAll('[data-i18n-html]').forEach(el => {
            const key = el.getAttribute('data-i18n-html');
            el.innerHTML = t(key, ICON_PARAMS);
        });
        
        // Update elements with data-i18n-placeholder (input placeholders)
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const key = el.getAttribute('data-i18n-placeholder');
            el.placeholder = t(key);
        });
        
        // Update elements with data-i18n-title (tooltips)
        document.querySelectorAll('[data-i18n-title]').forEach(el => {
            const key = el.getAttribute('data-i18n-title');
            el.title = t(key);
        });
        
        if (ts.data) renderTailscale(ts.data);

        // Update document title
        document.title = t('app.title');

        // Parts built in code follow the language too (B36: the device policies tab).
        // Before the tab's state exists (page start) there is nothing to redraw.
        try { renderDevicePolicies(); } catch (_) {}
    }
    
    /**
     * Get current language code
     * @returns {string} - Current language code
     */
    function getCurrentLanguage() {
        return currentLanguage;
    }

    // ============================================
    // State
    // ============================================
    const state = {
        authenticated: false,
        firstLogin: false,
        currentTab: 'vpn',
        currentDomainsSubtab: 'list-table',
        currentSubnetsSubtab: 'subnets-tcpudp',
        configs: [],
        subscriptions: [],
        activeConfig: null,
        vpnRunning: false,
        // devices: [], — DISABLED
        domainsTcpUdpOriginal: '',
        domainsUdpOnlyOriginal: '',
        subnetsTcpUdpOriginal: '',
        subnetsUdpOnlyOriginal: '',
        statusInterval: null,
        checkInterval: null,
        ssserver: {
            configured: false,
            running: false,
            users: []
        },
        currentLogName: 'sing-box',
        autostart: false,
        listMode: 'split', // B1: mode tab shown on Domains/Subnets tabs
        listSet: 'world' // B1: list set on screen = listBinding[listMode]
    };

    // B1: list sets. World is the original one; Russia is sent as listset=russia.
    // The UI shows them by list name (the same in both languages).
    const LIST_SETS = ['world', 'russia'];
    const LIST_SET_NAMES = { world: 'ruunblockdomains', russia: 'ruservices' };
    const LIST_MODES = ['split', 'vpnprimary'];
    const LIST_MODE_STORAGE_KEY = 'vpn-manager-listmode';
    // Which set each mode uses (server defaults until settings.cgi answers)
    let listBinding = { split: 'world', vpnprimary: 'russia' };
    try {
        if (localStorage.getItem(LIST_MODE_STORAGE_KEY) === 'vpnprimary') state.listMode = 'vpnprimary';
    } catch (_) {}
    state.listSet = listBinding[state.listMode];
    
    // ============================================
    // Utility Functions
    // ============================================
    function debounce(fn, delay) {
        let timer;
        return function(...args) {
            clearTimeout(timer);
            timer = setTimeout(() => fn.apply(this, args), delay);
        };
    }
    
    // ============================================
    // Protocol Definitions
    // ============================================
    const PROTOCOLS = {
        shadowsocks: {
            name: 'Shadowsocks',
            fields: ['ss_password', 'ss_method', 'ss_udp_over_tcp']
        },
        vless: {
            name: 'VLESS',
            fields: ['vless_uuid', 'vless_flow', 'vless_tls', 'vless_sni', 'vless_security', 'vless_public_key', 'vless_short_id']
        },
        vmess: {
            name: 'VMess',
            fields: ['vmess_uuid', 'vmess_alter_id', 'vmess_security', 'vmess_tls', 'vmess_sni']
        },
        trojan: {
            name: 'Trojan',
            fields: ['trojan_password', 'trojan_sni', 'trojan_skip_verify']
        },
        wireguard: {
            name: 'WireGuard',
            fields: ['wg_private_key', 'wg_peer_public_key', 'wg_local_address', 'wg_preshared_key', 'wg_mtu']
        },
        amneziawg: {
            name: 'AmneziaWG',
            fields: ['awg_private_key', 'awg_peer_public_key', 'awg_local_address', 'awg_preshared_key', 'awg_mtu', 'awg_keepalive',
                     'awg_jc', 'awg_jmin', 'awg_jmax', 'awg_s1', 'awg_s2', 'awg_s3', 'awg_s4', 'awg_h1', 'awg_h2', 'awg_h3', 'awg_h4',
                     'awg_i1', 'awg_i2', 'awg_i3', 'awg_i4', 'awg_i5',
                     'awg_header_protection_key', 'awg_content_padding_addition', 'awg_rekey_after_time', 'awg_rekey_timeout',
                     'awg_reject_after_time', 'awg_keepalive_timeout', 'awg_max_handshake_attempts']
        },
        hysteria2: {
            name: 'Hysteria2',
            fields: ['hy2_password', 'hy2_sni', 'hy2_skip_verify', 'hy2_obfs_password']
        }
    };

    // ============================================
    // DOM Elements
    // ============================================
    const $ = (selector) => document.querySelector(selector);
    const $$ = (selector) => document.querySelectorAll(selector);

    const elements = {
        loginScreen: $('#login-screen'),
        changePasswordScreen: $('#change-password-screen'),
        authSetupScreen: $('#auth-setup-screen'),
        recoveryScreen: $('#recovery-screen'),
        mainScreen: $('#main-screen'),
        loginForm: $('#login-form'),
        loginError: $('#login-error'),
        changePasswordForm: $('#change-password-form'),
        passwordError: $('#password-error'),
        logoutBtn: $('#logout-btn'),
        settingsBtn: $('#settings-btn'),
        
        // Recovery
        forgotPasswordLink: $('#forgot-password-link'),
        recoveryForm: $('#recovery-form'),
        recoveryCodeInput: $('#recovery-code-input'),
        recoveryError: $('#recovery-error'),
        backToLoginLink: $('#back-to-login-link'),
        recoveryCodeModal: $('#recovery-code-modal'),
        recoveryCodeDisplay: $('#recovery-code-display'),
        copyRecoveryCodeBtn: $('#copy-recovery-code-btn'),
        recoveryCodeConfirmBtn: $('#recovery-code-confirm-btn'),
        
        // Onboarding
        onboardingTooltip: $('#onboarding-tooltip'),
        onboardingDismiss: $('#onboarding-dismiss'),
        
        tabs: $$('.tab'),
        tabContents: $$('.tab-content'),
        
        vpnStatusIndicator: $('#vpn-status-indicator'),
        statusBadge: $('#status-badge'),
        statusDetails: $('#status-details'),
        configList: $('#config-list'),
        addConfigBtn: $('#add-config-btn'),
        autostartToggle: $('#autostart-toggle'),
        
        // Domains - TCP+UDP
        domainsEditorTcpUdp: $('#domains-editor-tcpudp'),
        lineNumbersTcpUdp: $('#line-numbers-tcpudp'),
        domainsValidationTcpUdp: $('#domains-validation-tcpudp'),
        domainsSaveTcpUdpBtn: $('#domains-save-tcpudp-btn'),
        
        // Domains - UDP-only
        domainsEditorUdpOnly: $('#domains-editor-udponly'),
        lineNumbersUdpOnly: $('#line-numbers-udponly'),
        domainsValidationUdpOnly: $('#domains-validation-udponly'),
        domainsSaveUdpOnlyBtn: $('#domains-save-udponly-btn'),
        
        domainsStats: $('#domains-stats'),
        
        // Subnets - TCP+UDP
        subnetsEditorTcpUdp: $('#subnets-editor-tcpudp'),
        lineNumbersSubnetsTcpUdp: $('#line-numbers-subnets-tcpudp'),
        subnetsValidationTcpUdp: $('#subnets-validation-tcpudp'),
        subnetsSaveTcpUdpBtn: $('#subnets-save-tcpudp-btn'),
        
        // Subnets - UDP-only
        subnetsEditorUdpOnly: $('#subnets-editor-udponly'),
        lineNumbersSubnetsUdpOnly: $('#line-numbers-subnets-udponly'),
        subnetsValidationUdpOnly: $('#subnets-validation-udponly'),
        subnetsSaveUdpOnlyBtn: $('#subnets-save-udponly-btn'),
        
        subnetsStats: $('#subnets-stats'),
        subnetsSubtabs: $$('#subnets-subtabs .subtab'),
        
        // Domains-page tabs only (data-subtab): viewer tabs and the list set switch
        // in the modals are .subtab too and must not switch the page's panels
        subtabs: $$('.subtab[data-subtab]'),
        subtabContents: $$('.subtab-content'),
        
        // deviceList: $('#device-list'), — DISABLED
        // addDeviceBtn: $('#add-device-btn'), — DISABLED
        
        modalOverlay: $('#modal-overlay'),
        configModal: $('#config-modal'),
        configForm: $('#config-form'),
        // deviceModal: $('#device-modal'), — DISABLED
        // deviceForm: $('#device-form'), — DISABLED
        settingsModal: $('#settings-modal'),
        confirmModal: $('#confirm-modal'),
        
        toastContainer: $('#toast-container')
    };

    // ============================================
    // API Functions
    // ============================================
    async function api(endpoint, options = {}) {
        const url = CONFIG.API_BASE + endpoint;
        
        try {
            const response = await fetch(url, {
                ...options,
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                credentials: 'same-origin'
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || t('errors.unknown'));
            }
            
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // ============================================
    // Toast Notifications
    // ============================================
    function showToast(message, type = 'info', duration = 5000) {
        const icons = {
            success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
            error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
            warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
            info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
        };
        
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <span class="toast-icon">${icons[type]}</span>
            <span class="toast-message">${escapeHtml(message)}</span>
            <button class="toast-close">&times;</button>
        `;
        
        elements.toastContainer.appendChild(toast);
        
        const closeBtn = toast.querySelector('.toast-close');
        closeBtn.addEventListener('click', () => removeToast(toast));
        
        setTimeout(() => removeToast(toast), duration);
    }

    function removeToast(toast) {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }

    // ============================================
    // Modal Functions
    // ============================================
    function showModal(modal) {
        elements.modalOverlay.classList.remove('hidden');
        modal.classList.remove('hidden');
        // Update translations for dynamic content in modal. The confirmation is written by the
        // one who asks: translated again it said "Are you sure?" whatever the question was
        if (modal !== elements.confirmModal) updatePageTranslations();
    }

    function hideModal(modal) {
        modal.classList.add('hidden');
        if (!$$('.modal:not(.hidden)').length) {
            elements.modalOverlay.classList.add('hidden');
        }
        // The update poll only exists to refresh a visible screen; a closed
        // settings window must not keep asking the router every ten seconds.
        if (typeof stopUpdatePolling === 'function') stopUpdatePolling();
    }

    function hideAllModals() {
        // closed by the cross, Escape or a tap outside is a "no": the question is taken back,
        // or its "yes" would still be waiting under the button of the next question
        if (elements.confirmModal && !elements.confirmModal.classList.contains('hidden')) $('#confirm-cancel')?.click();
        $$('.modal').forEach(m => m.classList.add('hidden'));
        elements.modalOverlay.classList.add('hidden');
        if (typeof stopUpdatePolling === 'function') stopUpdatePolling();
    }

    // ============================================
    // Authentication
    // ============================================
    async function checkAuth() {
        try {
            const data = await api('/auth.cgi/check');
            state.authenticated = data.data?.authenticated || false;
            state.authMode = data.data?.auth_mode || 'disabled';
            state.onboardingShown = data.data?.onboarding_shown || false;
            
            // Auth disabled — go straight to interface
            if (state.authMode === 'disabled') {
                state.authenticated = true;
                    showScreen('main');
                    initApp();
                
                // Show tooltip on first login (with delay for DOM)
                if (!state.onboardingShown) {
                    setTimeout(() => showOnboardingTooltip(), 500);
                }
                return;
            }
            
            if (state.authenticated) {
                showScreen('main');
                initApp();
            } else {
                showScreen('login');
            }
        } catch (error) {
            // On check error — try to enter without auth
            showScreen('main');
            initApp();
        }
    }
    
    function showOnboardingTooltip() {
        if (elements.onboardingTooltip) {
            elements.onboardingTooltip.classList.remove('hidden');
        }
    }
    
    async function dismissOnboarding() {
        if (elements.onboardingTooltip) {
            elements.onboardingTooltip.classList.add('hidden');
        }
        try {
            await api('/auth.cgi/dismiss-onboarding', { method: 'POST' });
        } catch (e) {
            // Ignore
        }
    }

    async function login(username, password) {
        try {
            const data = await api('/auth.cgi/login', {
                method: 'POST',
                body: JSON.stringify({ username, password })
            });
            
            if (data.success) {
                state.authenticated = true;
                state.authMode = data.auth_mode || 'password';
                
                if (state.authMode === 'first_login') {
                    showScreen('auth-setup');
                } else {
                    // A real page load after sign-in lets browsers see a finished
                    // login and offer to save the password; the session cookie
                    // brings the panel straight back.
                    window.location.reload();
                }
            }
        } catch (error) {
            throw error;
        }
    }

    async function logout() {
        try {
            await api('/auth.cgi/logout');
        } catch (e) {
            // Ignore
        }
        
        state.authenticated = false;
        clearIntervals();
        showScreen('login');
    }

    async function changePassword(newPassword) {
        const data = await api('/auth.cgi/change-password', {
            method: 'POST',
            body: JSON.stringify({
                current_password: 'admin',
                new_password: newPassword
            })
        });
        
        if (data.success) {
            state.authMode = 'password';
            showScreen('main');
            initApp();
            showToast(t('success.passwordChanged'), 'success');
        }
    }

    // Initial auth mode setup
    async function setupAuth(mode, password = null) {
        const body = { mode };
        if (password) {
            body.password = password;
        }
        
        const data = await api('/auth.cgi/setup', {
            method: 'POST',
            body: JSON.stringify(body)
        });
        
        if (data.success) {
            state.authMode = mode;
            
            // If password is set — show recovery code
            if (mode === 'password' && data.data?.recovery_code) {
                showRecoveryCodeModal(data.data.recovery_code);
            } else {
                showScreen('main');
                initApp();
                showToast(t('success.authDisabled'), 'success');
            }
        }
    }
    
    // Show recovery code modal
    function showRecoveryCodeModal(code) {
        // First hide all other modals
        hideAllModals();
        
        if (elements.recoveryCodeDisplay) {
            elements.recoveryCodeDisplay.textContent = code;
        }
        showModal(elements.recoveryCodeModal);
    }

    // Change auth mode (from settings)
    async function changeAuthMode(mode, password = null, currentPassword = null, confirmVpnRisk = false) {
        const body = { mode };
        if (password) body.password = password;
        if (currentPassword) body.current_password = currentPassword;
        // B8: the router refuses to drop the password while VPN clients can reach the panel,
        // unless the user has confirmed the warning
        if (confirmVpnRisk) body.confirm_vpn_risk = 'true';
        
        const data = await api('/auth.cgi/change-mode', {
            method: 'POST',
            body: JSON.stringify(body)
        });
        
        if (data.success) {
            state.authMode = mode;
            
            // If password enabled — show recovery code
            if (mode === 'password' && data.data?.recovery_code) {
                showRecoveryCodeModal(data.data.recovery_code);
            }
            showToast(t('success.authModeChanged'), 'success');
            return true;
        }
        return false;
    }

    // ============================================
    // Screen Management
    // ============================================
    function showScreen(screen) {
        elements.loginScreen.classList.add('hidden');
        elements.changePasswordScreen.classList.add('hidden');
        elements.authSetupScreen?.classList.add('hidden');
        elements.recoveryScreen?.classList.add('hidden');
        elements.mainScreen.classList.add('hidden');
        
        switch (screen) {
            case 'login':
                elements.loginScreen.classList.remove('hidden');
                break;
            case 'change-password':
                elements.changePasswordScreen.classList.remove('hidden');
                break;
            case 'auth-setup':
                elements.authSetupScreen?.classList.remove('hidden');
                break;
            case 'recovery':
                elements.recoveryScreen?.classList.remove('hidden');
                break;
            case 'main':
                elements.mainScreen.classList.remove('hidden');
                break;
        }
    }

    // ============================================
    // Tab Navigation
    // ============================================
    function switchTab(tabName) {
        state.currentTab = tabName;
        
        elements.tabs.forEach(tab => {
            tab.classList.toggle('active', tab.dataset.tab === tabName);
        });
        
        elements.tabContents.forEach(content => {
            content.classList.toggle('active', content.id === `tab-${tabName}`);
        });
        
        // Load tab data if needed
        switch (tabName) {
            case 'vpn':
                state.policyDevices = undefined;    // may have changed on the tab of the policies
                loadConfigs();
                if (window.VPNFailover?.reload) window.VPNFailover.reload();
                loadMultiState();
                break;
            case 'domains':
            case 'subnets':
                openListsTab(tabName); // B1: binding first, it decides which set is loaded
                break;
            // case 'devices': — DISABLED
            //     loadDevices();
            //     break;
            case 'devpolicy':
                loadDevicePolicies();
                break;
            case 'server':
                loadSSServerStatus();
                loadVpnLanAccess();
                loadTailscale();
                break;
        }
    }

    // ============================================
    // VPN Status
    // ============================================
    async function loadStatus() {
        try {
            const data = await api('/status.cgi');
            
            if (data.success && data.data) {
                updateStatusDisplay(data.data);
            }
            
            // Load traffic stats separately
            loadTrafficStats();
        } catch (error) {
            console.error('Failed to load status:', error);
        }
    }
    
    async function loadTrafficStats() {
        try {
            const data = await api('/status.cgi/traffic');
            
            if (data.success && data.data) {
                updateTrafficDisplay(data.data);
            }
        } catch (error) {
            // Not critical if failed
            console.log('Traffic stats unavailable');
        }
    }
    
    function formatBytes(bytes) {
        if (!bytes || bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    }
    
    function updateTrafficDisplay(data) {
        const upEl = $('#traffic-up');
        const downEl = $('#traffic-down');
        const connEl = $('#traffic-conn');
        
        if (upEl) upEl.textContent = formatBytes(data.upload);
        if (downEl) downEl.textContent = formatBytes(data.download);
        if (connEl) connEl.textContent = data.connections || '0';
        
        // Show/hide block depending on API availability
        const footer = $('#traffic-stats');
        if (footer) {
            footer.style.opacity = data.api_available ? '1' : '0.5';
        }
        state.traffic = data.api_available ? data : null;
        homeSummary();
    }

    function updateStatusDisplay(data) {
        state.lastStatusData = data;
        const vpn = data.vpn || {};
        const isRunning = vpn.singbox_status === 'running';
        state.vpnRunning = isRunning;
        state.vpnOff = !!vpn.off && !isRunning;
        
        // Update Device ID in header
        const deviceIdValue = $('#device-id-value');
        const deviceIdBadge = $('#device-id-badge');
        if (deviceIdValue && data.system?.device_id) {
            deviceIdValue.textContent = data.system.device_id;
            state.deviceId = data.system.device_id;
            // Copy to clipboard on click
            if (!deviceIdBadge._clickHandler) {
                deviceIdBadge._clickHandler = true;
                deviceIdBadge.addEventListener('click', () => {
                    copyToClipboard(state.deviceId);
                });
            }
        }
        
        // Update footer version
        const footerVersion = $('#footer-version');
        if (footerVersion && data.version) {
            footerVersion.textContent = `Split-KVN v${data.version}`;
        }
        
        // Update header indicator
        elements.vpnStatusIndicator.className = `status-indicator ${isRunning ? 'running' : 'stopped'}`;
        elements.vpnStatusIndicator.querySelector('.status-text').textContent = 
            isRunning ? t('header.vpnActive') : t(state.vpnOff ? 'home.vpnOff' : 'header.vpnStopped');
        
        // Update status badge
        elements.statusBadge.className = `status-badge ${isRunning ? 'running' : 'stopped'}`;
        elements.statusBadge.querySelector('.badge-text').textContent = 
            isRunning ? t('vpn.status.running') : t('vpn.status.stopped');
        
        // Update Start/Stop VPN buttons visibility
        const startVpnBtn = $('#start-vpn-btn');
        const stopVpnBtn = $('#stop-vpn-btn');
        if (startVpnBtn && stopVpnBtn) {
            if (isRunning) {
                startVpnBtn.style.display = 'none';
                stopVpnBtn.style.display = '';
            } else {
                startVpnBtn.style.display = '';
                stopVpnBtn.style.display = 'none';
            }
        }
        
        // Update status details
        const domains = data.domains || {};
        const configs = data.configs || {};
        // const devices = data.devices || {}; — DISABLED
        
        let uptimeText = '—';
        if (vpn.uptime) {
            const hours = Math.floor(vpn.uptime / 3600);
            const minutes = Math.floor((vpn.uptime % 3600) / 60);
            uptimeText = `${hours}${t('time.h')} ${minutes}${t('time.min')}`;
        }
        
        // The server's name, not its internal id (the id stays in the tooltip)
        const activeCfg = vpn.active_config ? state.configs.find(c => String(c.id) === String(vpn.active_config)) : null;
        const activeName = activeCfg && activeCfg.name ? srvTitle(activeCfg.name) : (vpn.active_config || '—');

        elements.statusDetails.innerHTML = `
            <div class="status-grid">
                <div class="status-item">
                    <div class="status-item-label">${t('vpn.activeConfig')}</div>
                    <div class="status-item-value" title="${escapeHtml(vpn.active_config || '')}">${escapeHtml(activeName)}</div>
                </div>
                <div class="status-item">
                    <div class="status-item-label">${t('vpn.uptime')}</div>
                    <div class="status-item-value">${uptimeText}</div>
                </div>
                <div class="status-item">
                    <div class="status-item-label">${t('vpn.server')}</div>
                    <div class="status-item-value" title="${vpn.server ? escapeHtml(`${vpn.server}:${vpn.port}`) : ''}">${vpn.server ? escapeHtml(`${vpn.server}:${vpn.port}`) : '—'}</div>
                </div>
                <div class="status-item">
                    <div class="status-item-label">${t('vpn.configsCount')}</div>
                    <div class="status-item-value">${configs.total || 0}</div>
                </div>
                <div class="status-item">
                    <div class="status-item-label">${t('vpn.domainsCount')}</div>
                    <div class="status-item-value">${domains.domains || 0}</div>
                </div>
            </div>
        `;
        
        // Update state
        if (vpn.active_config) {
            state.activeConfig = vpn.active_config;
            state.lastActiveConfig = vpn.active_config; // Save last active for restart
        }
        
        // Re-render configs to update buttons
        if (state.configs.length > 0) {
            renderConfigs();
        }
        homeSummary();
    }

    // ============================================
    // VPN Configurations
    // ============================================
    async function loadConfigs() {
        try {
            const data = await api('/vpn.cgi');
            
            if (data.success) {
                state.configs = data.data.configs || [];
                state.activeConfig = data.data.active;
                await loadReservedIds();
                renderConfigs();
                if (multiOn()) renderMultiUI();
                // The status card may have been drawn before the names were known
                if (state.lastStatusData) updateStatusDisplay(state.lastStatusData);
            }
        } catch (error) {
            elements.configList.innerHTML = `
                <div class="empty-state">
                    <p>${t('errors.loadConfigs')}</p>
                    <button class="btn btn-secondary" onclick="loadConfigs()">${t('actions.retry')}</button>
                </div>
            `;
        }
    }

    // Servers whose role is "only for chosen domains" (B44): out of the automatic switching
    async function loadReservedIds() {
        try {
            const r = await api('/listtable.cgi?what=reserved');
            state.reservedIds = new Set((r.data?.reserved || []).map(String));
        } catch (_) { state.reservedIds = state.reservedIds || new Set(); }
    }
    const isReserved = id => !!state.reservedIds?.has(String(id));
    // marked "For sites" in the panel: by its role, or because only some sites go through it
    const isForSites = id => (isReserved(id) || !!(multiState.domainServers || {})[String(id)]) && !multiEffectiveById(String(id));

    async function setServerRole(id, reserved) {
        try {
            const r = await api('/listtable.cgi/reserved', { method: 'POST', body: JSON.stringify({ id, reserved }) });
            state.reservedIds = new Set((r.data?.reserved || []).map(String));
            renderConfigs();
            renderMultiUI();
            showToast(t(offKey(reserved ? 'role.setReserved' : 'role.setAuto')), 'success', 6000);
            // the shared group is rebuilt in the background
            setTimeout(() => { if (typeof loadMultiState === 'function') loadMultiState(); }, 4000);
        } catch (e) { showToast(e.message || 'Error', 'error'); }
    }

    // Servers "only for chosen domains" go last, under a divider (owner, 26.10)
    function renderConfigsRoleOrdered(configs, fromSub) {
        // (B68: each of them says so itself, no divider)
        const draw = multiOn() ? renderHomeServer : renderConfigItem;
        return [...configs.filter(c => !multiOn() || !isReserved(c.id)), ...configs.filter(c => multiOn() && isReserved(c.id))].map(c => draw(c, fromSub)).join('');
    }

    // Track expanded subscriptions
    const expandedSubscriptions = new Set();

    function renderConfigs() {
        if (state.configs.length === 0) {
            elements.configList.innerHTML = `
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="11" width="18" height="11" rx="2"/>
                        <path d="M7 11V7a5 5 0 0110 0v4"/>
                    </svg>
                    <p>${t('vpn.noConfigs')}</p>
                    <button class="btn btn-primary" id="empty-add-config">${t('vpn.import')}</button>
                </div>
            `;
            
            $('#empty-add-config')?.addEventListener('click', () => openImportModal());
            return;
        }
        
        // Group configs by subscription
        const standaloneConfigs = state.configs.filter(c => !c.subscription_id);
        const subscriptionConfigs = {};
        
        state.configs.filter(c => c.subscription_id).forEach(config => {
            if (!subscriptionConfigs[config.subscription_id]) {
                subscriptionConfigs[config.subscription_id] = [];
            }
            subscriptionConfigs[config.subscription_id].push(config);
        });
        
        let html = '';
        
        // Render subscriptions
        const subscriptions = state.subscriptions || [];
        subscriptions.forEach(sub => {
            const subConfigs = subscriptionConfigs[sub.id] || [];
            if (subConfigs.length === 0) return;
            
            const isExpanded = expandedSubscriptions.has(sub.id);
            const activeConfig = subConfigs.find(c => String(c.id) === String(state.activeConfig));
            const hasActiveServer = !multiOn() && activeConfig && state.vpnRunning;
            
            html += `
                <div class="subscription-group ${isExpanded ? 'expanded' : ''}" data-subscription-id="${sub.id}">
                    <div class="subscription-header" data-action="toggle">
                        ${multiOn() ? renderMultiSubCheck(sub, subConfigs) : ''}
                        ${multiOn() ? `<button type="button" class="lt-fold" data-action="toggle" aria-expanded="${isExpanded}"><span class="lt-fold-arrow" aria-hidden="true"></span><span>${escapeHtml(sub.name)}</span></button>`
                            : `<span class="subscription-toggle">${isExpanded ? '▼' : '▶'}</span>
                        <span class="subscription-name">${escapeHtml(sub.name)}</span>`}
                        ${multiOn() ? renderMultiSubNote(sub, subConfigs) : ''}
                        ${hasActiveServer ? `
                            <span class="subscription-active-server">
                                <span class="status-dot running"></span>
                                ${escapeHtml(srvTitle(activeConfig.name))}
                            </span>
                        ` : ''}
                        ${!multiOn() && !isExpanded && subConfigs.length > 1 ? `
                            <span class="subscription-count">+${subConfigs.length - (hasActiveServer ? 1 : 0)} ${t('vpn.servers').toLowerCase()}</span>
                        ` : ''}
                        ${multiOn() ? `<div class="subscription-actions">
                            ${[['refresh', 'home.subRefreshShort', 'home.subRefresh'], ['rename-sub', 'subscription.rename', 'subscription.rename'], ['delete-sub', 'vpn.delete', 'subscription.deleteTitle']].map(([act, text, full]) =>
                                `<button type="button" class="btn btn-secondary" data-action="${act}" aria-label="${escapeHtml(`${t(full)}: ${sub.name}`)}">${escapeHtml(t(text))}</button>`).join('')}
                        </div>` : `<div class="subscription-actions">
                            <button class="btn btn-sm btn-icon" data-action="rename-sub" title="${t('subscription.rename')}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                                    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                                </svg>
                            </button>
                            <button class="btn btn-sm btn-icon" data-action="refresh" title="${t('success.updated')}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <polyline points="23 4 23 10 17 10"/>
                                    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
                                </svg>
                            </button>
                            <button class="btn btn-sm btn-icon" data-action="delete-sub" title="${t('vpn.delete')}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <polyline points="3 6 5 6 21 6"/>
                                    <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                                </svg>
                            </button>
                        </div>`}
                    </div>
                    <div class="subscription-servers ${isExpanded ? '' : 'hidden'}">
                        ${renderConfigsRoleOrdered(subConfigs, true)}
                    </div>
                    <div class="subscription-footer">
                        ${renderSubscriptionMetadata(sub.metadata)}
                        <span class="sub-footer-updated">${t('subscription.updated')}: ${formatDate(sub.updated_at)} ${sub.auto_update ? `• ${t('subscription.autoEvery')} ${sub.update_interval}${t('subscription.hours')}` : ''}</span>
                    </div>
                </div>
            `;
        });
        
        // Render standalone configs
        if (multiOn() && standaloneConfigs.length && html) html += `<h4 class="home-sep">${escapeHtml(t('home.standalone'))}</h4>`;
        html += renderConfigsRoleOrdered(standaloneConfigs, false);
        
        elements.configList.innerHTML = html;
        
        // Add event listeners for subscription groups
        elements.configList.querySelectorAll('.subscription-group').forEach(group => {
            const subId = group.dataset.subscriptionId;
            
            group.querySelector('.subscription-header')?.addEventListener('click', (e) => {
                if (e.target.closest('[data-action]') && e.target.closest('[data-action]').dataset.action !== 'toggle') return;
                toggleSubscription(subId);
            });
            
            group.querySelector('[data-action="refresh"]')?.addEventListener('click', (e) => {
                e.stopPropagation();
                refreshSubscription(subId);
            });
            
            group.querySelector('[data-action="delete-sub"]')?.addEventListener('click', (e) => {
                e.stopPropagation();
                deleteSubscription(subId);
            });
            
            group.querySelector('[data-action="rename-sub"]')?.addEventListener('click', (e) => {
                e.stopPropagation();
                renameSubscription(subId);
            });
        });
        
        // Multi mode: checkboxes instead of Play (no-op in single mode)
        if (multiOn()) bindMultiChecks(elements.configList);
        
        // Add event listeners for config items
        elements.configList.querySelectorAll('.config-item').forEach(item => {
            const id = item.dataset.id;
            const isFromSubscription = item.closest('.subscription-group') !== null;
            
            item.querySelector('[data-action="activate"]')?.addEventListener('click', (e) => {
                e.stopPropagation();
                activateConfig(id);
            });
            
            item.querySelector('[data-action="stop"]')?.addEventListener('click', (e) => {
                e.stopPropagation();
                stopConfig(id);
            });
            
            item.querySelector('[data-action="edit"]')?.addEventListener('click', (e) => {
                e.stopPropagation();
                if (isFromSubscription) {
                    showSubscriptionEditWarning(() => editConfig(id));
                } else {
                    editConfig(id);
                }
            });
            
            item.querySelector('[data-action="delete"]')?.addEventListener('click', (e) => {
                e.stopPropagation();
                if (isFromSubscription) {
                    showSubscriptionDeleteWarning(id);
                } else {
                    deleteConfig(id);
                }
            });
        });
    }
    
    // Flags in a server name: two "regional indicator" letters each; "🇷🇺🇳🇱" is two countries.
    // Returns the two-letter codes, each once
    function flagCodes(name) {
        const pairs = String(name || '').match(/[\u{1F1E6}-\u{1F1FF}]{2}/gu) || [];
        return [...new Set(pairs.map(p => [...p].map(c => String.fromCharCode(c.codePointAt(0) - 0x1F1E6 + 65)).join('')))];
    }
    const flagEmoji = cc => [...cc].map(c => String.fromCodePoint(c.charCodeAt(0) - 65 + 0x1F1E6)).join('');
    // the country by its code in the panel language; EU is not a country and an unknown code
    // has no name — older browsers throw on both, then our own word or the bare code
    function countryName(cc) {
        if (cc === 'US' && currentLanguage === 'ru') return 'США';
        try {
            const n = new Intl.DisplayNames([currentLanguage], { type: 'region', fallback: 'none' }).of(cc);
            if (n && n !== cc) return n;
        } catch (_) { /* no Intl.DisplayNames or an invalid code */ }
        return cc === 'EU' ? t('lt.flagEU') : cc;
    }

    // Windows shows flag emoji as two letters, and many servers are named by the flag alone:
    // the country is added in words unless the name already says it, in either language
    const srvTitles = new Map();
    // other everyday names of a country
    const SRV_SAID = { US: ['сша', 'usa'], GB: ['англия', 'england', 'uk'], NL: ['голландия', 'holland'], AE: ['оаэ', 'uae'], CZ: ['чехия', 'czech'], TR: ['turkey'], KR: ['корея', 'korea'] };
    function srvTitle(name) {
        const s = String(name || ''), key = currentLanguage + '|' + s;
        if (srvTitles.has(key)) return srvTitles.get(key);
        const codes = flagCodes(s), low = s.toLowerCase();
        const said = cc => (SRV_SAID[cc] || []).some(w => low.includes(w)) || ['ru', 'en'].some(l => {
            try { const n = new Intl.DisplayNames([l], { type: 'region', fallback: 'none' }).of(cc); return n && low.includes(n.toLowerCase()); } catch (_) { return false; }
        });
        let out = s;
        if (codes.length && !codes.some(said)) {
            const words = codes.map(countryName).join(', ');
            const bare = s.replace(/[\u{1F1E6}-\u{1F1FF}]{2}/gu, '').trim();
            out = bare ? `${s} (${words})` : `${s.trim()} ${words}`;
        }
        srvTitles.set(key, out);
        return out;
    }

    // The names of a country people may type, in both languages
    const landWords = cc => [...['ru', 'en'].map(l => {
        try { return (new Intl.DisplayNames([l], { type: 'region', fallback: 'none' }).of(cc) || '').toLowerCase(); } catch (_) { return ''; }
    }), ...(SRV_SAID[cc] || [])].filter(Boolean);
    // a server for the search: its name and the countries of its flags ("польша" → "🇵🇱 Poland")
    const srvWords = name => [srvTitle(name), ...flagCodes(name).flatMap(landWords)].join(' ');

    // A short explanation under a "?" button: opens on a tap and on hover-less devices alike,
    // closes by its button, by Escape and by a tap outside; the focus returns to the "?"
    function helpPop(btn, title, html) {
        const old = document.getElementById('help-pop');
        old?.close();
        if (old?.owner === btn) return;
        const m = document.createElement('div');
        m.id = 'help-pop';
        m.className = 'help-pop';
        m.setAttribute('role', 'dialog');
        m.setAttribute('aria-label', title);
        m.innerHTML = `<strong>${escapeHtml(title)}</strong>${html}<button type="button" class="btn btn-secondary">${escapeHtml(t('help.ok'))}</button>`;
        document.body.appendChild(m);
        const r = btn.getBoundingClientRect(), w = Math.min(340, window.innerWidth - 32);
        m.style.width = w + 'px';
        m.style.left = window.scrollX + Math.max(16, Math.min(r.left - 40, window.innerWidth - w - 16)) + 'px';
        m.style.top = window.scrollY + r.bottom + 10 + 'px';
        const key = e => { if (e.key === 'Escape') { e.stopPropagation(); m.close(); } };
        const out = e => { if (!m.contains(e.target) && !btn.contains(e.target)) m.close(); };
        m.owner = btn;
        m.close = () => { m.remove(); btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('keydown', key, true); document.removeEventListener('click', out, true); btn.focus({ preventScroll: true }); };
        document.addEventListener('keydown', key, true);
        document.addEventListener('click', out, true);
        btn.setAttribute('aria-expanded', 'true');
        const ok = m.querySelector('button');
        ok.addEventListener('click', m.close);
        ok.focus({ preventScroll: true });
        m.scrollIntoView({ block: 'nearest' });
    }

    // What is known about a server now, one answer for every screen. k: ok | down | unknown |
    // skipped | '' (it does not run, so nobody checks it)
    function srvState(id) {
        id = String(id);
        if ((multiState.skipped || {})[id]) return { k: 'skipped' };
        const e = multiEffectiveById(id) || (multiState.reservedChecks || {})[id];
        if (!e || !multiState.running) return { k: '' };
        if (e.status === 'down' || e.check_error) return { k: 'down', time: e.down_for ?? null, from: e.down_from || '', reason: e.reason || '' };
        return e.delay != null ? { k: 'ok', ms: e.delay } : { k: 'unknown' };
    }
    function srvStateText(st) {
        if (st.k === 'ok') return t('st.ok', { ms: st.ms });
        if (st.k === 'down') return st.time == null ? t('st.down') : t(st.from === 'boot' ? 'st.downBoot' : st.from === 'new' ? 'st.downNew' : 'st.downFor', { time: durText(st.time) });
        return st.k ? t('st.' + st.k) : '';
    }
    const upFirst = x => x.charAt(0).toUpperCase() + x.slice(1);

    // ---- B68: the main page with several connections --------------------------------
    // Two pages: "Active connections" (is it working, through what) and "All servers" (the
    // subscriptions, adding, export), and tiles that fold into a line that says it all.
    // The nodes are the ones of the one-server page: they are moved when the mode changes.
    // What is open is a convenience of this browser and lives in its storage.
    const HOME_KEY = 'vpn-manager-home';
    const home = { page: 'active', open: { status: false, active: true, system: false, nets: false }, sort: 'add', down: true };
    try {
        const h = JSON.parse(localStorage.getItem(HOME_KEY)) || {};
        if (h.page === 'all') home.page = 'all';
        if (['speed', 'name', 'country'].includes(h.sort)) home.sort = h.sort;
        if (h.down === false) home.down = false;
        Object.keys(home.open).forEach(k => { if (typeof h.open?.[k] === 'boolean') home.open[k] = h.open[k]; });
    } catch (_) { /* no storage or a broken value */ }
    const homeSave = () => { try { localStorage.setItem(HOME_KEY, JSON.stringify(home)); } catch (_) {} };

    function sizeText(bytes) {
        const n = Number(bytes) || 0, i = n < 1024 ? 0 : Math.min(4, Math.floor(Math.log(n) / Math.log(1024)));
        return (n / 1024 ** i).toLocaleString(currentLanguage, { maximumFractionDigits: 1 }) + ' ' + t('size.' + ['b', 'kb', 'mb', 'gb', 'tb'][i]);
    }

    // the networks opened by a link from the lists: for this visit only, not the owner's choice
    let homePeekNets = false;
    const tileOpen = k => home.open[k] || (k === 'nets' && homePeekNets);

    function homeLayout() {
        const tab = $('#tab-vpn'), on = multiOn();
        if (!tab) return;
        if (tab.classList.contains('home-multi') !== on) {
            tab.classList.toggle('home-multi', on);
            const acts = $('#home-all .section-actions'), tile = $('#multi-tile'), notices = $('#server-notices');
            const start = $('#start-vpn-btn'), stop = $('#stop-vpn-btn'), ip = $('#check-ip-btn');
            if (on) {
                // the tiles stay on top as with one server; under them one block: the tabs and the chosen page
                $('#home-all').before(tile);
                tab.prepend(notices);
                $('#tile-power').prepend(start, stop);
                $('#multi-foot').append(ip);
            } else {
                $('#failover-tile').before(notices, tile);
                acts.prepend(start, stop, ip);
            }
            [[tile, 'home-tab-active'], [$('#home-all'), 'home-tab-all']].forEach(([el, by]) => {
                if (on) { el.setAttribute('role', 'tabpanel'); el.setAttribute('aria-labelledby', by); }
                else { el.removeAttribute('role'); el.removeAttribute('aria-labelledby'); }
            });
            // the buttons of the second page are alone there: said in full
            [['#import-url-btn', 'vpn.import', 'home.import'], ['#add-config-btn', 'vpn.add', 'home.add'], ['#export-configs-btn', 'vpn.export', 'home.export']].forEach(([sel, one, many]) => {
                const x = $(sel + ' span'); if (x) { x.dataset.i18n = on ? many : one; x.textContent = t(x.dataset.i18n); }
            });
        }
        tab.classList.toggle('home-page-all', on && home.page === 'all');
        $$('.home-tabs [data-home]').forEach(b => {
            const a = b.dataset.home === home.page;
            b.classList.toggle('active', a);
            b.setAttribute('aria-selected', String(a));
            b.tabIndex = a ? 0 : -1;
        });
        $$('.tile-head').forEach(b => {
            const o = tileOpen(b.dataset.tile);
            b.setAttribute('aria-expanded', String(o));
            b.parentElement.classList.toggle('folded', !o);
        });
    }

    // the one line of every tile
    function homeSummary() {
        if (!multiOn()) return;
        const put = (name, title, sum, dot) => {
            const T = $('#tile-title-' + name), S = $('#tile-sum-' + name), D = $('#tile-dot-' + name);
            if (T && title) T.textContent = title;
            if (S) S.innerHTML = sum;
            if (D) D.className = 'multi-dot ' + dot;
        };
        const st = state.lastStatusData, run = !!state.vpnRunning, tr = state.traffic;
        if (st) {
            put('status', t(run ? 'home.vpnOn' : 'home.vpnOff'), escapeHtml(run
                ? [durText(st.vpn?.uptime || 0, 2), tr ? `↓ ${sizeText(tr.download)}` : '', tr ? `↑ ${sizeText(tr.upload)}` : ''].filter(Boolean).join(' · ')
                : t('home.vpnOffText') + noNetText(true)), run ? 'ok' : 'down');
            const x = $('#tile-power-text'); if (x) x.textContent = run ? t('home.stopText') + noNetText(false) : t('home.startText');
            if (state.policyDevices === undefined && !policyDevicesAsk) loadPolicyDevices().then(homeSummary);
        }
        // the servers of the group; the ones for chosen sites are counted apart below
        const all = multiState.effective, by = k => all.filter(e => srvState(e.id).k === k).length;
        const ok = by('ok'), fresh = by('unknown'), carrier = all.find(e => e.carrying), main = multiEffectiveById(multiState.primary);
        const ms = e => { const s = srvState(e.id); return s.k === 'ok' ? `, ${s.ms} ${t('multi.ms')}` : ''; };
        let who = '';
        if (wayMode() === 'fast') who = carrier ? t('home.nowVia', { name: srvTitle(carrier.name) }) + ms(carrier) : '';
        else if (main) who = srvState(main.id).k === 'down' && carrier && carrier !== main ? t('home.replaced', { main: srvTitle(main.name), name: srvTitle(carrier.name) })
            : t('home.mainIs', { name: srvTitle(main.name) }) + (srvState(main.id).k === 'down' ? ', ' + srvStateText(srvState(main.id)) : ms(main));
        const lead = html => { const T = $('#tile-title-active'); if (T) T.innerHTML = html; };
        if (run && multiState.running) {
            lead(`<span class="${ok ? 'good' : 'bad'}">${escapeHtml(t('home.work', { n: ok, all: all.length }))}</span>${fresh ? escapeHtml(', ' + t('home.notYet', { n: fresh })) : ''}`);
            put('active', '', escapeHtml(who), ok ? 'ok' : 'down');
        } else {
            lead(escapeHtml(t('home.vpnOff')));
            put('active', '', '', 'down');
        }
        // the tab above already says "Active connections"; for a screen reader the button says it itself
        $('.tile-head[data-tile="active"]')?.setAttribute('aria-label', [t('multi.tileTitle'), $('#tile-title-active')?.textContent, $('#tile-sum-active')?.textContent].filter(Boolean).join('. '));
        const val = id => $(id)?.textContent || '—';
        put('system', '', escapeHtml(t('home.systemSum', { cpu: val('#cpu-value'), mem: val('#memory-value'), disk: val('#disk-value') })), '');
        const segs = cachedSegmentsData?.segments || [];
        const names = segs.slice(0, 4).map(x => `${x.description || x.name}: ${policyLabel(x.policy).text}`);
        put('nets', '', escapeHtml(names.join(' · ') + (segs.length > 4 ? ' · ' + t('lt.barOther', { n: segs.length - 4 }) : '')), '');
    }

    function initHome() {
        // the tabs stay where they are on the screen: a short page after a long one must not pull them down
        const go = page => {
            const y = window.scrollY, block = $('#home-block');
            home.page = page; homeSave();
            block.style.minHeight = '';
            homeLayout();
            const lack = y + window.innerHeight - document.documentElement.scrollHeight;
            if (lack > 0) block.style.minHeight = `${block.offsetHeight + lack}px`;
            window.scrollTo({ top: y, behavior: 'instant' });
        };
        const tabs = [...$$('.home-tabs [data-home]')];
        tabs.forEach((b, i) => {
            b.addEventListener('click', () => go(b.dataset.home));
            b.addEventListener('keydown', e => {
                if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
                e.preventDefault();
                const n = tabs[(i + 1) % 2]; n.focus(); go(n.dataset.home);
            });
        });
        $$('.tile-head').forEach(b => b.addEventListener('click', () => {
            const k = b.dataset.tile, o = tileOpen(k);
            if (k === 'nets') homePeekNets = false;
            home.open[k] = !o; homeSave(); homeLayout();
        }));
        $('#home-single')?.addEventListener('click', () => multiSwitchMode('single'));
        $('#multi-sort')?.addEventListener('change', e => { home.sort = e.target.value; homeSave(); renderMultiUI(); });
        $('#multi-iv-help')?.addEventListener('click', e => helpPop(e.currentTarget, t('multi.ivBefore'), `<p>${escapeHtml(t('multi.ivHint'))}</p>`));
        document.addEventListener('system-metrics', homeSummary);
        $('#config-delete-btn')?.addEventListener('click', () => {
            const id = $('#config-id')?.value, c = state.configs.find(x => String(x.id) === id);
            if (!c) return;
            hideModal(elements.configModal);
            if (c.subscription_id) showSubscriptionDeleteWarning(id); else deleteConfig(id);
        });
    }

    // The order of the active servers; "add" is the order they were added in, as it comes
    function homeSorted(rows) {
        const name = r => srvTitle(r.name).replace(/[\u{1F1E6}-\u{1F1FF}]/gu, '').trim();
        const byName = (a, b) => name(a).localeCompare(name(b), undefined, { numeric: true });    // "-9" before "-10"
        const land = r => { const c = flagCodes(r.name)[0]; return c ? countryName(c) : '\uffff'; };
        const key = {
            speed: (a, b) => (srvState(a.id).ms ?? 1e9) - (srvState(b.id).ms ?? 1e9),
            name: (a, b) => byName(a, b),
            country: (a, b) => land(a).localeCompare(land(b)) || byName(a, b)
        }[home.sort];
        const mainId = String((multiState.draft || multiState).primary);
        const lead = r => wayMode() === 'fast' ? !!r.carrying : String(r.id) === mainId;
        return rows.map((r, i) => [r, i]).sort(([a, i], [b, j]) => lead(b) - lead(a) || (key ? key(a, b) : 0) || i - j).map(x => x[0]);
    }

    // The way of everything that has no servers of its own, in the words of the mode:
    // main — several servers with a main one, fast — "Fastest" (it has no main), one — one server
    const wayMode = () => !multiOn() ? 'one' : multiState.strategy === 'fastest' ? 'fast' : 'main';
    // which server that is at the moment, '' when unknown
    function wayNow() {
        const id = multiOn() ? (multiState.effective.find(e => e.carrying)?.id || (wayMode() === 'main' ? multiState.primary : '')) : state.activeConfig;
        const c = id ? (state.configs.find(x => String(x.id) === String(id)) || lt.servers.find(x => String(x.id) === String(id))) : null;
        return c ? srvTitle(c.name) : '';
    }

    // What kind of server it is: protocol · security · transport — "VLESS · Reality",
    // "VLESS · TLS · WS", "VLESS · no TLS", "Hysteria2". The one place that names it, for every
    // list of servers. Plain TCP is the default and is not written.
    function serverKind(s) {
        const parts = [PROTOCOLS[s.protocol]?.name || s.protocol || ''];
        const sec = String(s.security ?? '').toLowerCase();
        if (sec === 'reality') parts.push('Reality');
        else if (sec === 'tls') parts.push('TLS');
        // only VLESS: the field empty or "none" means an open connection there; in VMess the
        // same field is the cipher, the other protocols are encrypted by themselves
        else if (s.protocol === 'vless' && (sec === '' || sec === 'none')) parts.push(t('server.noTls'));
        const tr = String(s.transport_type || '').toLowerCase();
        if (tr && tr !== 'tcp' && tr !== 'none' && tr !== 'raw') {
            parts.push({ ws: 'WS', grpc: 'gRPC', xhttp: 'XHTTP', splithttp: 'XHTTP', http: 'HTTP', h2: 'HTTP/2', httpupgrade: 'HTTPUpgrade', quic: 'QUIC' }[tr] || tr);
        }
        return parts.filter(Boolean).join(' · ');
    }

    // B68, "All servers": the tick, the name, what the server does now, "Edit" and "Delete"
    function renderHomeServer(config, isFromSubscription) {
        const id = String(config.id), eff = multiEffectiveById(id), sel = multiIsSelected(config), sites = isReserved(id) || !!(multiState.domainServers || {})[id];
        const badge = (cls, key) => `<span class="multi-badge ${cls}">${escapeHtml(t(key))}</span>`;
        const blocked = multiBlocked(config) ? `<span class="multi-skipped">${escapeHtml(t('multi.wgDisabled'))}</span>` : '';
        const role = !!eff !== sel && multiState.draft ? badge('pending', sel ? 'multi.pendingAdd' : 'multi.pendingRemove')
            : eff && wayMode() === 'main' && id === String(multiState.primary) ? badge('main', 'multi.statusMain')
            : eff && wayMode() === 'main' ? badge('reserve', 'multi.statusReserve')
            : !eff && sites && !sitesCount(id) ? badge('reserved-role', 'role.reservedShort') : '';
        // which sites: a tap opens the same window as in "Active connections"
        const chip = sitesCount(id) ? sitesChip(id, srvTitle(config.name), t(eff ? 'role.domainsN' : 'sitesPop.forN', { n: sitesCount(id) })) : '';
        return `
            <div class="config-item home-server ${isFromSubscription ? 'from-subscription' : ''}" data-id="${escapeHtml(id)}">
                ${renderMultiCheck(config)}
                <div class="config-info">
                    <div class="config-name">${escapeHtml(srvTitle(config.name))}</div>
                    <div class="config-server">${escapeHtml([serverKind(config), `${config.server}:${config.server_port}`].filter(Boolean).join(' · '))} ${blocked || multiSkippedTag(id)}</div>
                </div>
                ${role}
                ${chip}
                ${eff?.carrying && multiState.running ? `<span class="multi-slot multi-traffic"><span class="multi-carry-dot"></span>${t('multi.carrying')}</span>` : ''}
                <div class="home-server-actions">
                    ${[['edit', 'home.edit'], ['delete', 'vpn.delete']].map(([act, text]) =>
                        `<button type="button" class="btn btn-secondary" data-action="${act}" aria-label="${escapeHtml(`${t(text)}: ${srvTitle(config.name)}`)}">${escapeHtml(t(text))}</button>`).join('')}
                </div>
            </div>`;
    }

    function renderConfigItem(config, isFromSubscription) {
            const isActive = String(config.id) === String(state.activeConfig);
            const isRunning = isActive && state.vpnRunning;
        const protocolLabel = serverKind(config) || 'ss';
            
            return `
            <div class="config-item ${isActive ? 'active' : ''} ${isFromSubscription ? 'from-subscription' : ''}" data-id="${config.id}">
                    <div class="config-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="3" y="11" width="18" height="11" rx="2"/>
                            <path d="M7 11V7a5 5 0 0110 0v4"/>
                        </svg>
                    </div>
                    <div class="config-info">
                        <div class="config-name">${escapeHtml(srvTitle(config.name))}</div>
                    <div class="config-server">
                        <span class="config-protocol">${escapeHtml(protocolLabel)}</span>
                        ${escapeHtml(config.server)}:${escapeHtml(config.server_port)}
                        ${multiSkippedTag(config.id)}
                    </div>
                    </div>
                    <div class="config-actions">
                        ${isRunning ? `
                            <button class="btn btn-sm btn-secondary" data-action="stop" title="${t('vpn.stop')}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <rect x="6" y="6" width="12" height="12"/>
                                </svg>
                            </button>
                        ` : `
                            <button class="btn btn-sm btn-primary" data-action="activate" title="${t('vpn.activate')}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <polygon points="5 3 19 12 5 21 5 3"/>
                                </svg>
                            </button>
                        `}
                        <button class="btn btn-sm btn-icon" data-action="edit" title="${t('vpn.edit')}">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                                <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                            </svg>
                        </button>
                        <button class="btn btn-sm btn-icon" data-action="delete" title="${t('vpn.delete')}">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"/>
                                <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                            </svg>
                        </button>
                    </div>
                </div>
            `;
    }
    
    function toggleSubscription(subId) {
        if (expandedSubscriptions.has(subId)) {
            expandedSubscriptions.delete(subId);
        } else {
            expandedSubscriptions.add(subId);
        }
        renderConfigs();
    }
    
    function showSubscriptionEditWarning(callback) {
        $('#confirm-title').textContent = t('subscription.editWarningTitle');
        $('#confirm-message').textContent = t('subscription.editWarningMessage');
        
        const okBtn = $('#confirm-ok');
        const cancelBtn = $('#confirm-cancel');
        
        okBtn.textContent = t('vpn.edit');
        cancelBtn.textContent = t('dialog.cancel');
        
        showModal(elements.confirmModal);
        
        const handler = () => {
            okBtn.removeEventListener('click', handler);
            cancelBtn.removeEventListener('click', cancelHandler);
            hideModal(elements.confirmModal);
            callback();
        };
        
        const cancelHandler = () => {
            okBtn.removeEventListener('click', handler);
            cancelBtn.removeEventListener('click', cancelHandler);
            hideModal(elements.confirmModal);
        };
        
        okBtn.addEventListener('click', handler);
        cancelBtn.addEventListener('click', cancelHandler);
    }
    
    function showSubscriptionDeleteWarning(configId) {
        const config = state.configs.find(c => c.id === configId);
        const sub = state.subscriptions?.find(s => s.id === config?.subscription_id);
        
        $('#confirm-title').textContent = t('subscription.deleteWarningTitle');
        $('#confirm-message').textContent = t('subscription.deleteWarningMessage').replace('{name}', sub?.name || t('subscription.subscription'));
        
        const okBtn = $('#confirm-ok');
        const cancelBtn = $('#confirm-cancel');
        
        okBtn.textContent = t('vpn.delete');
        cancelBtn.textContent = t('dialog.cancel');
        
        showModal(elements.confirmModal);
        
        const handler = async () => {
            okBtn.removeEventListener('click', handler);
            cancelBtn.removeEventListener('click', cancelHandler);
            
            try {
                await api(`/vpn.cgi/${configId}`, { method: 'DELETE' });
                showToast(t('success.serverDeleted'), 'success');
                hideModal(elements.confirmModal);
                loadConfigs();
                loadStatus();
            } catch (err) {
                showToast(t(err.message) || t('errors.deleting'), 'error');
            }
        };
        
        const cancelHandler = () => {
            okBtn.removeEventListener('click', handler);
            cancelBtn.removeEventListener('click', cancelHandler);
            hideModal(elements.confirmModal);
        };
        
        okBtn.addEventListener('click', handler);
        cancelBtn.addEventListener('click', cancelHandler);
    }
    
    function formatDate(dateStr) {
        if (!dateStr) return '';
        try {
            const date = new Date(dateStr);
            const locale = currentLanguage === 'ru' ? 'ru-RU' : 'en-US';
            return date.toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
        } catch {
            return dateStr;
        }
    }

    // Format traffic size (bytes → human readable)
    function formatBytes(bytes) {
        if (!bytes || bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    // Format subscription expiry (unix timestamp → days until expiry)
    function formatExpire(timestamp) {
        if (!timestamp) return null;
        const now = Math.floor(Date.now() / 1000);
        const diff = timestamp - now;
        
        if (diff <= 0) return { text: t('subscription.expired'), class: 'expired' };
        
        const days = Math.floor(diff / 86400);
        const hours = Math.floor((diff % 86400) / 3600);
        
        if (days > 30) {
            return { text: `${days} ${t('subscription.days')}`, class: 'ok' };
        } else if (days > 7) {
            return { text: `${days} ${t('subscription.days')}`, class: 'warning' };
        } else if (days > 0) {
            return { text: `${days} ${t('subscription.days')} ${hours} ${t('subscription.hours')}`, class: 'critical' };
        } else {
            return { text: `${hours} ${t('subscription.hours')}`, class: 'critical' };
        }
    }

    // Render subscription metadata (universal)
    function renderSubscriptionMetadata(metadata) {
        if (!metadata) return '';
        
        let parts = [];
        
        // 1. Expire from subscription-userinfo (standard format — unix timestamp)
        if (metadata.expire) {
            const exp = formatExpire(metadata.expire);
            if (exp) {
                parts.push(`<span class="sub-meta-expire ${exp.class}" title="${t('subscription.expiresIn')}">⏳ ${exp.text}</span>`);
            }
        }
        
        // 2. Fallback: try to extract days from title (various formats)
        if (!metadata.expire && metadata.title) {
            // Support: "383D", "383 days", "expires in 30d", etc.
            const patterns = [
                /(\d+)\s*[ДDд]/i,           // ru/en days: 383D
                /(\d+)\s*days?/i,           // english: 30 days
                /expires?\s*in\s*(\d+)/i,   // expires in 30
            ];
            for (const pattern of patterns) {
                const match = metadata.title.match(pattern);
                if (match) {
                    const days = parseInt(match[1]);
                    if (days > 0 && days < 10000) { // sanitization
                        const expClass = days > 30 ? 'ok' : days > 7 ? 'warning' : 'critical';
                        parts.push(`<span class="sub-meta-expire ${expClass}" title="${t('subscription.expiresIn')}">⏳ ${days} ${t('subscription.days')}</span>`);
                        break;
                    }
                }
            }
        }
        
        // 3. Traffic (standard format: upload + download / total)
        if (metadata.total && metadata.total > 0) {
            const used = (metadata.upload || 0) + (metadata.download || 0);
            const percent = metadata.total > 0 ? Math.round((used / metadata.total) * 100) : 0;
            const usedStr = formatBytes(used);
            const totalStr = formatBytes(metadata.total);
            const trafficClass = percent > 90 ? 'critical' : percent > 70 ? 'warning' : 'ok';
            parts.push(`<span class="sub-meta-traffic ${trafficClass}" title="${t('subscription.trafficUsed')}">📊 ${usedStr} / ${totalStr}</span>`);
        }
        
        // 4. Only download if total not specified
        if (!metadata.total && metadata.download && metadata.download > 0) {
            parts.push(`<span class="sub-meta-traffic ok" title="${t('subscription.downloaded')}">📥 ${formatBytes(metadata.download)}</span>`);
        }
        
        // 5. Update interval (show if non-standard: not 24h and not 0)
        if (metadata.update_interval && metadata.update_interval > 0 && metadata.update_interval !== 24) {
            parts.push(`<span class="sub-meta-info" title="${t('subscription.updateInterval')}">🔄 ${metadata.update_interval}${t('subscription.hours')}</span>`);
        }
        
        if (parts.length === 0) return '';
        return `<div class="subscription-metadata">${parts.join('')}</div>`;
    }

    // Show/hide protocol fields
    function showProtocolFields(protocol) {
        // Hide all
        $$('.protocol-fields').forEach(el => el.classList.add('hidden'));
        
        // Show required
        const fields = $(`#protocol-${protocol}`);
        if (fields) {
            fields.classList.remove('hidden');
        }
        
        // Update required attributes
        $$('.protocol-fields input, .protocol-fields select').forEach(el => {
            el.removeAttribute('required');
        });
        
        // Add required for visible fields
        if (protocol === 'shadowsocks') {
            $('#ss-password')?.setAttribute('required', '');
        } else if (protocol === 'vless') {
            $('#vless-uuid')?.setAttribute('required', '');
        } else if (protocol === 'vmess') {
            $('#vmess-uuid')?.setAttribute('required', '');
        } else if (protocol === 'trojan') {
            $('#trojan-password')?.setAttribute('required', '');
        } else if (protocol === 'wireguard') {
            $('#wg-private-key')?.setAttribute('required', '');
            $('#wg-peer-public-key')?.setAttribute('required', '');
            $('#wg-local-address')?.setAttribute('required', '');
        } else if (protocol === 'amneziawg') {
            $('#awg-private-key')?.setAttribute('required', '');
            $('#awg-peer-public-key')?.setAttribute('required', '');
            $('#awg-local-address')?.setAttribute('required', '');
        } else if (protocol === 'hysteria2') {
            $('#hy2-password')?.setAttribute('required', '');
        }
    }

    // ---- B74: the disguise (plugin) of a Shadowsocks server ----
    // The settings are one line, "mode=websocket;host=example.com;path=/ws;mux=0", with ";", "="
    // and "\" escaped by "\" inside a value. The form has the name of the site, the path and HTTPS
    // apart; everything else stays as it is in "other settings"
    const ssPluginKeys = plugin => plugin === 'obfs-local' ? { host: 'obfs-host', tls: 'obfs' } : { host: 'host', path: 'path', tls: 'tls' };
    let ssPluginLoaded = null; // the line as it came, and how the form writes the same
    // UDP goes through v2ray-plugin only inside TCP; with simple-obfs, as without a disguise, it
    // goes straight to the server
    const ssUotUsual = plugin => plugin === 'v2ray-plugin';
    let ssUotChosen = false;

    function ssPluginOpts() {
        const plugin = $('#ss-plugin').value, K = ssPluginKeys(plugin);
        if (!plugin) return '';
        const esc = v => v.trim().replace(/[\\;]/g, '\\$&');
        const extra = $('#ss-plugin-extra').value.trim().replace(/^;+|;+$/g, '');
        const host = esc($('#ss-plugin-host').value), path = esc($('#ss-plugin-path').value), tls = $('#ss-plugin-tls').checked;
        const line = [extra, host && `${K.host}=${host}`, K.path && path && `${K.path}=${path}`,
            plugin === 'obfs-local' ? `obfs=${tls ? 'tls' : 'http'}` : tls && 'tls'].filter(Boolean).join(';');
        // nothing touched: the line as it came, so that a new name alone does not restart the VPN
        return ssPluginLoaded && ssPluginLoaded.plugin === plugin && ssPluginLoaded.line === line ? ssPluginLoaded.opts : line;
    }

    function ssPluginFill(plugin = '', opts = '') {
        const K = ssPluginKeys(plugin), found = {}, rest = [];
        (opts.match(/(?:\\.|[^;\\])+/g) || []).forEach(seg => {
            const m = seg.match(/^((?:\\.|[^=\\])+)(?:=(.*))?$/), key = m ? m[1] : '';
            const name = Object.keys(K).find(k => K[k] === key);
            if (!name) rest.push(seg);
            else if (!(name in found)) found[name] = (m[2] ?? '').replace(/\\(.)/g, '$1');
        });
        $('#ss-plugin').value = plugin;
        $('#ss-plugin-host').value = found.host || '';
        $('#ss-plugin-path').value = found.path || '';
        $('#ss-plugin-tls').checked = plugin === 'obfs-local' ? found.tls === 'tls' : 'tls' in found;
        $('#ss-plugin-extra').value = rest.join(';');
        ssPluginLoaded = null;
        ssPluginLoaded = { plugin, opts, line: ssPluginOpts() };
        // a saved choice other than the usual one is the owner's, as is a click on the box
        ssUotChosen = $('#ss-udp-over-tcp').checked !== ssUotUsual(plugin);
        ssPluginShow();
    }

    function ssPluginShow() {
        const plugin = $('#ss-plugin').value;
        $('#ss-plugin-options').classList.toggle('hidden', !plugin);
        $('#ss-plugin-path-group').classList.toggle('hidden', plugin === 'obfs-local');
        $('#ss-udp-hint').classList.toggle('hidden', !!plugin);
        $('#ss-plugin-udp-hint').classList.toggle('hidden', plugin !== 'v2ray-plugin');
        $('#ss-obfs-udp-hint').classList.toggle('hidden', plugin !== 'obfs-local');
    }

    function openConfigModal(config = null) {
        const form = elements.configForm;
        const title = $('#config-modal-title');
        
        form.reset();
        $('#config-delete-btn')?.classList.toggle('hidden', !config);
        
        if (config) {
            title.dataset.i18n = 'configModal.titleEdit';   // by the key: the page is translated again when a window opens
            title.textContent = t(title.dataset.i18n);
            $('#config-id').value = config.id;
            $('#config-name').value = config.name;
            $('#config-protocol').value = config.protocol || 'shadowsocks';
            $('#config-server').value = config.server;
            $('#config-port').value = config.server_port;
            $('#config-ipv6').checked = config.ipv6_enabled === true;
            // Save initial IPv6 state for tracking changes
            $('#config-ipv6').dataset.initialValue = config.ipv6_enabled === true ? 'true' : 'false';
            // Hide warning banner
            const ipv6Banner = $('#ipv6-warning-banner');
            if (ipv6Banner) ipv6Banner.style.display = 'none';
            
            // Fill protocol fields
            const protocol = config.protocol || 'shadowsocks';
            showProtocolFields(protocol);
            
            if (protocol === 'shadowsocks') {
                $('#ss-password').value = config.password || '';
                $('#ss-method').value = config.method || 'chacha20-ietf-poly1305';
                $('#ss-udp-over-tcp').checked = config.udp_over_tcp === true; // disabled by default
                ssPluginFill(config.plugin, config.plugin_opts);
            } else if (protocol === 'vless') {
                $('#vless-uuid').value = config.uuid || '';
                $('#vless-flow').value = config.flow || '';
                $('#vless-tls').checked = config.tls !== false;
                $('#vless-sni').value = config.sni || '';
                $('#vless-security').value = config.security || 'tls';
                // B51: the keys live in public_key / short_id; reality_* is the old form's spelling
                $('#vless-public-key').value = config.public_key || config.reality_public_key || '';
                $('#vless-short-id').value = config.short_id || config.reality_short_id || '';
                // B50: the fingerprint as imported — an unusual one is kept, not replaced silently
                const fpSel = $('#vless-fingerprint');
                if (fpSel) {
                    const fp = config.fingerprint || 'chrome';
                    if (![...fpSel.options].some(o => o.value === fp)) fpSel.add(new Option(fp, fp));
                    fpSel.value = fp;
                }
                const mlkem = $('#vless-mlkem');
                if (mlkem) mlkem.checked = config.support_x25519mlkem768 === true;
                $('#vless-reality-options')?.classList.toggle('hidden', (config.security || 'tls') !== 'reality');
                // the TLS block too: a TLS box unticked earlier in the dialog must not hide it
                // for the next server
                $('#vless-tls-options')?.classList.toggle('hidden', config.tls === false);
            } else if (protocol === 'vmess') {
                $('#vmess-uuid').value = config.uuid || '';
                $('#vmess-alter-id').value = config.alter_id || 0;
                $('#vmess-security').value = config.security || 'auto';
                $('#vmess-tls').checked = config.tls || false;
                $('#vmess-sni').value = config.sni || '';
            } else if (protocol === 'trojan') {
                $('#trojan-password').value = config.password || '';
                $('#trojan-sni').value = config.sni || '';
                $('#trojan-skip-verify').checked = config.skip_verify || false;
            } else if (protocol === 'wireguard') {
                $('#wg-private-key').value = config.private_key || '';
                $('#wg-peer-public-key').value = config.peer_public_key || '';
                $('#wg-local-address').value = config.local_address || '';
                $('#wg-preshared-key').value = config.pre_shared_key || config.preshared_key || '';
                $('#wg-mtu').value = config.mtu || 1420;
            } else if (protocol === 'amneziawg') {
                $('#awg-private-key').value = config.private_key || '';
                $('#awg-peer-public-key').value = config.peer_public_key || '';
                $('#awg-local-address').value = config.local_address || '';
                $('#awg-preshared-key').value = config.pre_shared_key || config.preshared_key || '';
                $('#awg-keepalive').value = config.persistent_keepalive ?? '';
                $('#awg-mtu').value = config.mtu || 1280;
                // AmneziaWG obfuscation
                $('#awg-jc').value = config.jc ?? '';
                $('#awg-jmin').value = config.jmin ?? '';
                $('#awg-jmax').value = config.jmax ?? '';
                $('#awg-s1').value = config.s1 ?? '';
                $('#awg-s2').value = config.s2 ?? '';
                $('#awg-s3').value = config.s3 ?? '';
                $('#awg-s4').value = config.s4 ?? '';
                ['i1', 'i2', 'i3', 'i4', 'i5'].forEach(k => { const el = $('#awg-' + k); if (el) el.value = config[k] || ''; });
                AWG30_FIELDS.forEach(k => { const el = $('#awg-' + k.replace(/_/g, '-')); if (el) el.value = config[k] ?? ''; });
                $('#awg-h1').value = config.h1 ?? '';
                $('#awg-h2').value = config.h2 ?? '';
                $('#awg-h3').value = config.h3 ?? '';
                $('#awg-h4').value = config.h4 ?? '';
            } else if (protocol === 'hysteria2') {
                $('#hy2-password').value = config.password || '';
                $('#hy2-sni').value = config.sni || '';
                $('#hy2-skip-verify').checked = config.skip_verify || false;
                $('#hy2-obfs-password').value = config.obfs_password || '';
            }
        } else {
            title.dataset.i18n = 'configModal.titleAdd';
            title.textContent = t(title.dataset.i18n);
            $('#config-id').value = '';
            $('#config-protocol').value = 'shadowsocks';
            $('#config-ipv6').checked = false; // IPv6 disabled by default
            $('#config-ipv6').dataset.initialValue = 'false'; // For new configs
            // Hide warning banner
            const ipv6Banner = $('#ipv6-warning-banner');
            if (ipv6Banner) ipv6Banner.style.display = 'none';
            ssPluginFill();
            showProtocolFields('shadowsocks');
        }
        
        showModal(elements.configModal);
    }

    async function saveConfig(formData) {
        const id = formData.get('id');
        const protocol = formData.get('protocol');
        
        // Basic fields
        const data = {
            name: formData.get('name'),
            protocol: protocol,
            server: formData.get('server'),
            server_port: parseInt(formData.get('server_port')),
            ipv6_enabled: $('#config-ipv6').checked
        };
        
        // Fields depending on protocol
        if (protocol === 'shadowsocks') {
            data.password = formData.get('ss_password');
            data.method = formData.get('ss_method');
            data.udp_over_tcp = $('#ss-udp-over-tcp').checked;
            data.plugin = $('#ss-plugin').value;
            data.plugin_opts = ssPluginOpts();
        } else if (protocol === 'vless') {
            data.uuid = formData.get('vless_uuid');
            data.flow = formData.get('vless_flow') || '';
            data.tls = formData.get('vless_tls') === 'on';
            data.sni = formData.get('vless_sni') || '';
            data.security = formData.get('vless_security') || 'tls';
            data.fingerprint = formData.get('vless_fingerprint') || 'chrome';
            if (data.security === 'reality') {
                // B51: the names the router reads (the form used to send reality_* — ignored)
                data.public_key = formData.get('vless_public_key') || '';
                data.short_id = formData.get('vless_short_id') || '';
                data.support_x25519mlkem768 = $('#vless-mlkem')?.checked === true;
            }
        } else if (protocol === 'vmess') {
            data.uuid = formData.get('vmess_uuid');
            data.alter_id = parseInt(formData.get('vmess_alter_id')) || 0;
            data.security = formData.get('vmess_security') || 'auto';
            data.tls = formData.get('vmess_tls') === 'on';
            data.sni = formData.get('vmess_sni') || '';
        } else if (protocol === 'trojan') {
            data.password = formData.get('trojan_password');
            data.sni = formData.get('trojan_sni') || '';
            data.skip_verify = formData.get('trojan_skip_verify') === 'on';
        } else if (protocol === 'wireguard') {
            data.private_key = formData.get('wg_private_key');
            data.peer_public_key = formData.get('wg_peer_public_key');
            data.local_address = formData.get('wg_local_address');
            data.pre_shared_key = formData.get('wg_preshared_key') || '';
            data.mtu = parseInt(formData.get('wg_mtu')) || 1420;
        } else if (protocol === 'amneziawg') {
            data.private_key = formData.get('awg_private_key');
            data.peer_public_key = formData.get('awg_peer_public_key');
            data.local_address = formData.get('awg_local_address');
            data.pre_shared_key = formData.get('awg_preshared_key') || '';
            data.mtu = parseInt(formData.get('awg_mtu')) || 1280;
            // Every field is sent, an emptied one as '' — the server then drops it instead of
            // keeping the old value (editing merges into the stored config)
            const keepalive = formData.get('awg_keepalive');
            // a number, or a "from-to" range (AmneziaWG 3.0)
            data.persistent_keepalive = keepalive ? (keepalive.includes('-') ? keepalive.trim() : parseInt(keepalive)) : '';
            // AmneziaWG obfuscation: numbers for Jc/Jmin/Jmax/S1-S4; H1-H4 a number or a
            // "from-to" range (AWG 2.0), kept as text; I1-I5 signature packets as text
            ['jc', 'jmin', 'jmax', 's1', 's2', 's3', 's4'].forEach(k => {
                const v = formData.get('awg_' + k);
                data[k] = (v !== null && v !== '') ? parseInt(v) : '';
            });
            ['h1', 'h2', 'h3', 'h4', 'i1', 'i2', 'i3', 'i4', 'i5', ...AWG30_FIELDS].forEach(k => {
                data[k] = (formData.get('awg_' + k) || '').trim();
            });
        } else if (protocol === 'hysteria2') {
            data.password = formData.get('hy2_password');
            data.sni = formData.get('hy2_sni') || '';
            data.skip_verify = formData.get('hy2_skip_verify') === 'on';
            data.obfs_password = formData.get('hy2_obfs_password') || '';
            data.obfs = data.obfs_password ? 'salamander' : '';
        }
        
        // Show loader on button
        const submitBtn = elements.configForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span class="btn-spinner"></span> ${t('configModal.saving')}`;
        
        try {
            if (id) {
                await api(`/vpn.cgi/${id}`, {
                    method: 'PUT',
                    body: JSON.stringify(data)
                });
                showToast(t('success.configUpdated'), 'success');
            } else {
                await api('/vpn.cgi', {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
                showToast(t('success.configAdded'), 'success');
                maybeShowDonateAfterConfig();
            }
            
            hideModal(elements.configModal);
            loadConfigs();
            loadStatus();
        } catch (error) {
            showToast(t(error.message) || error.message, 'error');
        } finally {
            // Return button to initial state
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }
    }

    async function editConfig(id) {
        const config = state.configs.find(c => c.id === id);
        if (config) {
            openConfigModal(config);
        }
    }

    let vpnActionInProgress = false;
    let loadingConfigId = null;
    
    // Show loader on config button
    function showConfigLoader(id) {
        loadingConfigId = id;
        const item = document.querySelector(`.config-item[data-id="${id}"]`);
        if (item) {
            const actionBtn = item.querySelector('[data-action="activate"], [data-action="stop"]');
            if (actionBtn) {
                actionBtn.disabled = true;
                actionBtn.innerHTML = `<span class="btn-spinner"></span>`;
            }
        }
    }
    
    // Hide loader
    function hideConfigLoader() {
        loadingConfigId = null;
    }
    
    async function activateConfig(id) {
        if (vpnActionInProgress) {
            showToast(t('info.pleaseWait'), 'warning');
            return;
        }
        
        vpnActionInProgress = true;
        showConfigLoader(id);
        
        try {
            const response = await api(`/vpn.cgi/${id}/activate`, { method: 'POST' });
            
            if (response.success && response.data?.status === 'stopped') {
                showToast(t('info.startCancelled'), 'info', 6000);
            } else if (response.success) {
                showToast(t('messages.vpnActivated'), 'success');
                // Update state and UI
                state.activeConfig = id;
                state.vpnRunning = true;
            } else {
                showToast(t(response.error) || t('errors.vpnActivation'), 'error');
            }
        } catch (error) {
            const errorMsg = t(error.message || 'errors.unknown');
            showToast(`${t('errors.vpnStart')}: ${errorMsg}`, 'error', 8000);
            // the row says why, and the mode is the one from before
            loadMultiState();
        } finally {
            vpnActionInProgress = false;
            hideConfigLoader();
            // Update UI
            await loadStatus();
            renderConfigs();
        }
    }

    async function stopConfig(id) {
        if (vpnActionInProgress) {
            showToast(t('info.pleaseWait'), 'warning');
            return;
        }
        
        vpnActionInProgress = true;
        showConfigLoader(id);
        
        try {
            await api(`/vpn.cgi/active/stop`, { method: 'POST' });
            showToast(t('success.vpnStopped'), 'success');
            state.vpnRunning = false;
        } catch (error) {
            showToast(t(error.message) || error.message, 'error');
        } finally {
            vpnActionInProgress = false;
            hideConfigLoader();
            renderConfigs();
            loadStatus();
        }
    }

    // ============================================
    // Multi-connection mode (several servers at once)
    // ============================================
    // Backend: /multi.cgi. In "multi" mode the Play button of each config is
    // replaced by a checkbox, subscriptions get a "tick all" checkbox, and the
    // failover tile is replaced by #multi-tile. Ticks are collected in a draft
    // and sent only by the Apply button (sing-box restarts, 2–3 s).
    const MULTI_POLL_MS = 20000;
    // AmneziaWG 3.0: header protection key and ranges (a number or "from-to"), kept as text
    const AWG30_FIELDS = ['header_protection_key', 'content_padding_addition', 'rekey_after_time', 'rekey_timeout',
                          'reject_after_time', 'keepalive_timeout', 'max_handshake_attempts'];

    // WireGuard/AmneziaWG take part in the group as sing-box endpoints (B29)
    const MULTI_BLOCKED_PROTOCOLS = [];
    const multiState = {
        available: false,   // multi.cgi answered at least once
        mode: 'single',
        limit: 64,
        primary: '',
        members: [],
        subscriptions: [],
        effective: [],
        truncated: 0,
        running: false,
        lastCheck: null,
        draft: null,        // { members:Set, subs:Set, primary } while not applied
        applying: false,
        switching: null,    // mode being switched to
        checking: false,
        checks: new Map(),  // single checks: server id → 'queued' | 'running' (B65)
        checksRev: 0,       // revision of the check results on screen, and when it came
        checksRevAt: 0,
        gen: 0,             // grows with every change sent to the router (apply, mode…)
        pollTimer: null
    };
    // single checks at the same time: a browser keeps about 6 connections to one address,
    // the rest are left for the panel itself; every check is also a process on the router
    const MULTI_CHECK_PARALLEL = 4;
    
    function multiOn() {
        return multiState.available && multiState.mode === 'multi';
    }
    
    function multiBlocked(config) {
        return MULTI_BLOCKED_PROTOCOLS.includes(String(config.protocol || '').toLowerCase());
    }
    
    // Applied selection as a draft-shaped object
    function multiApplied() {
        return {
            members: new Set(multiState.members.map(String)),
            subs: new Set(multiState.subscriptions.map(String)),
            primary: multiState.primary ? String(multiState.primary) : ''
        };
    }
    
    function multiSelection() {
        return multiState.draft || multiApplied();
    }
    
    function multiEnsureDraft() {
        if (!multiState.draft) multiState.draft = multiApplied();
        return multiState.draft;
    }
    
    // Server ids a selection resolves to, in config-list order
    function multiSelectionIds(sel) {
        return state.configs
            .filter(c => !multiBlocked(c) &&
                (sel.members.has(String(c.id)) || (c.subscription_id && sel.subs.has(String(c.subscription_id)))))
            .map(c => String(c.id));
    }
    
    function multiIsSelected(config) {
        const sel = multiSelection();
        if (multiBlocked(config)) return false;
        return sel.members.has(String(config.id)) ||
            (!!config.subscription_id && sel.subs.has(String(config.subscription_id)));
    }
    
    function multiEffectiveById(id) {
        return multiState.effective.find(e => String(e.id) === String(id)) || null;
    }
    
    function multiSetsEqual(a, b) {
        if (a.size !== b.size) return false;
        for (const v of a) if (!b.has(v)) return false;
        return true;
    }
    
    // Drop the draft when it is back to what is applied
    function multiSettleDraft() {
        const d = multiState.draft;
        if (!d) return;
        const ids = multiSelectionIds(d);
        if (!ids.includes(d.primary)) d.primary = ids[0] || '';
        const a = multiApplied();
        if (multiSetsEqual(d.members, a.members) && multiSetsEqual(d.subs, a.subs) &&
            (d.primary === a.primary || !d.primary)) {
            multiState.draft = null;
        }
    }
    
    function multiRefresh() {
        multiSettleDraft();
        renderMultiUI();
        if (state.configs.length > 0) renderConfigs();
    }
    
    // --- Config list pieces -------------------------------------------------
    
    function renderMultiCheck(config) {
        if (multiState.applying && multiIsSelected(config)) {
            return `<span class="multi-check multi-check-busy"><span class="btn-spinner"></span></span>`;
        }
        if (multiBlocked(config)) {
            return `
                <label class="multi-check disabled" data-action="multi-blocked">
                    <input type="checkbox" disabled aria-label="${escapeHtml(t('multi.wgDisabled'))}">
                    <span class="multi-check-box"></span>
                </label>`;
        }
        return `
            <label class="multi-check" title="${escapeHtml(t('multi.selectServer'))}">
                <input type="checkbox" data-action="multi-server" data-id="${escapeHtml(String(config.id))}"
                    ${multiIsSelected(config) ? 'checked' : ''} ${multiState.applying ? 'disabled' : ''}
                    aria-label="${escapeHtml(t('multi.selectServer'))}">
                <span class="multi-check-box"></span>
            </label>`;
    }
    
    function renderMultiSubCheck(sub, subConfigs) {
        const eligible = subConfigs.filter(c => !multiBlocked(c));
        const sel = multiSelection();
        const subTicked = sel.subs.has(String(sub.id));
        const some = !subTicked && eligible.some(c => sel.members.has(String(c.id)));
        if (multiState.applying && (subTicked || some)) {
            return `<span class="multi-check multi-check-sub multi-check-busy"><span class="btn-spinner"></span></span>`;
        }
        const disabled = eligible.length === 0 || multiState.applying;
        const title = eligible.length === 0 ? t('multi.wgDisabled') : t('multi.selectSub');
        return `
            <label class="multi-check multi-check-sub ${eligible.length === 0 ? 'disabled' : ''}" data-action="multi-sub"
                title="${escapeHtml(title)}">
                <input type="checkbox" data-action="multi-sub" data-sub-id="${escapeHtml(String(sub.id))}"
                    ${subTicked ? 'checked' : ''} ${some ? 'data-indeterminate="1"' : ''} ${disabled ? 'disabled' : ''}
                    aria-label="${escapeHtml(title)}">
                <span class="multi-check-box"></span>
            </label>`;
    }
    
    // "N selected" in the header, or "fit X of Y" when the limit cut the subscription
    function renderMultiSubNote(sub, subConfigs) {
        const sel = multiSelection();
        const eligible = subConfigs.filter(c => !multiBlocked(c));
        if (!multiState.draft && sel.subs.has(String(sub.id)) && multiState.effective.length > 0) {
            const fit = multiState.effective.filter(e => String(e.subscription_id) === String(sub.id)).length;
            if (fit < eligible.length) {
                return `<span class="multi-sub-note warn" title="${escapeHtml(t('multi.subFitTitle', { limit: multiState.limit }))}">${t('multi.subFit', { fit, n: eligible.length })}</span>`;
            }
        }
        const n = eligible.filter(c => multiIsSelected(c)).length;
        return `<span class="multi-sub-note">${t('home.subOn', { n, all: eligible.length })}</span>`;
    }
    
    function bindMultiChecks(root) {
        root.querySelectorAll('input[data-indeterminate]').forEach(el => { el.indeterminate = true; });
        root.querySelectorAll('button[data-action="multi-role"]').forEach(el => {
            el.addEventListener('click', (e) => { e.stopPropagation(); setServerRole(el.dataset.id, !isReserved(el.dataset.id)); });
        });
        root.querySelectorAll('input[data-action="multi-server"]').forEach(el => {
            el.addEventListener('change', () => multiToggleServer(el.dataset.id, el.checked));
        });
        root.querySelectorAll('input[data-action="multi-sub"]').forEach(el => {
            el.addEventListener('change', () => multiToggleSubscription(el.dataset.subId, el.checked));
        });
        // Disabled inputs fire nothing; the label still gets the click (touch has no tooltip)
        root.querySelectorAll('label[data-action="multi-blocked"], label.multi-check-sub.disabled').forEach(el => {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                showToast(t('multi.wgDisabled'), 'info', 4000);
            });
        });
    }
    
    // --- Selection changes (draft only, applied by the Apply button) --------
    
    function multiToggleServer(id, checked) {
        if (multiState.applying) return;
        id = String(id);
        const config = state.configs.find(c => String(c.id) === id);
        if (!config || multiBlocked(config)) return;
        const d = multiEnsureDraft();
        if (checked) {
            if (!multiSelectionIds(d).includes(id) && multiSelectionIds(d).length >= multiState.limit) {
                showToast(t('multi.limitReached', { limit: multiState.limit }), 'warning');
                multiRefresh();
                return;
            }
            d.members.add(id);
            if (!d.primary) d.primary = id;
        } else {
            d.members.delete(id);
            // Unticking one server of a ticked subscription: keep the rest one by one
            const subId = config.subscription_id ? String(config.subscription_id) : '';
            if (subId && d.subs.has(subId)) {
                d.subs.delete(subId);
                state.configs
                    .filter(c => String(c.subscription_id) === subId && !multiBlocked(c) && String(c.id) !== id)
                    .forEach(c => d.members.add(String(c.id)));
            }
        }
        multiRefresh();
    }
    
    function multiToggleSubscription(subId, checked) {
        if (multiState.applying) return;
        subId = String(subId);
        const d = multiEnsureDraft();
        const subConfigs = state.configs.filter(c => String(c.subscription_id) === subId && !multiBlocked(c));
        const subIds = subConfigs.map(c => String(c.id));
        if (checked) {
            const others = multiSelectionIds(d).filter(id => !subIds.includes(id)).length;
            if (others + subIds.length > multiState.limit) {
                const sub = (state.subscriptions || []).find(s => String(s.id) === subId);
                showToast(t('multi.subTooBig', {
                    name: sub ? sub.name : '',
                    n: subIds.length,
                    free: Math.max(0, multiState.limit - others),
                    limit: multiState.limit
                }), 'warning', 8000);
                multiRefresh();
                return;
            }
            d.subs.add(subId);
            subIds.forEach(id => d.members.delete(id)); // covered by the subscription
            if (!d.primary) d.primary = subIds[0] || '';
        } else {
            d.subs.delete(subId);
            subIds.forEach(id => d.members.delete(id));
        }
        multiRefresh();
    }
    
    // --- API ----------------------------------------------------------------
    
    // Several checks answer in any order, each with the whole state. An answer put together
    // before the one on screen (a lower revision) is dropped: the newer one already has its
    // result. Older than a minute the revision is not trusted (the router's clock was set back)
    function multiIsStale(data) {
        const rev = data.checks_rev || 0;
        if (rev < multiState.checksRev && Date.now() - multiState.checksRevAt < 60000) return true;
        multiState.checksRev = rev;
        multiState.checksRevAt = Date.now();
        return false;
    }

    function multiApplyState(data) {
        if (!data) return;
        multiState.available = true;
        multiState.mode = data.mode === 'multi' ? 'multi' : 'single';
        multiState.limit = parseInt(data.limit, 10) || 64;
        multiState.tolerance = parseInt(data.tolerance, 10) || 150;
        multiState.interval = parseInt(data.interval, 10) || 1;
        multiState.tolSites = !!data.tolerance_sites;    // some sites have a set of servers this threshold is for
        // B67: servers sing-box does not accept, {id: reason}
        multiState.skipped = data.skipped && typeof data.skipped === 'object' ? data.skipped : {};
        multiState.primary = data.primary ? String(data.primary) : '';
        multiState.strategy = data.strategy === 'fastest' ? 'fastest' : 'primary';
        multiState.members = Array.isArray(data.members) ? data.members.map(String) : [];
        multiState.subscriptions = Array.isArray(data.subscriptions) ? data.subscriptions.map(String) : [];
        multiState.effective = Array.isArray(data.effective) ? data.effective : [];
        multiState.reservedChecks = data.reserved_checks || {};
        multiState.domainServers = data.domain_servers || {};
        multiState.truncated = parseInt(data.truncated, 10) || 0;
        multiState.running = !!data.running;
        if (data.off !== undefined) state.vpnOff = !!data.off && !data.running;
        multiState.lastCheck = data.last_check || null;
        multiState.notices = Array.isArray(data.notices) ? data.notices : [];
        if (multiState.mode !== 'multi') multiState.draft = null;
        multiSettleDraft();
        scheduleMultiPoll();
        renderMultiUI();
        if (state.configs.length > 0) renderConfigs();
    }
    
    // ---- Which sites go through a server (B78): the groups first, the sites inside them ----
    // One window for both marks: "sites: N" in "Active connections" and in "All servers"
    const sitesCount = id => ((multiState.domainServers || {})[String(id)] || []).length;
    const sitesChip = (id, name, text) => `<button type="button" class="multi-domains" data-multi-domains="${escapeHtml(id)}" aria-haspopup="dialog" aria-label="${escapeHtml(`${text}. ${t('sitesPop.show', { name })}`)}">${escapeHtml(text)}</button>`;

    // what the server is for an entry: {k: 'reserve' | 'first' | 'fast' | '', i, n}
    function sitesRank(via, id, groups) {
        if (via.startsWith('g:')) { const n = (groups[via.slice(2)] || []).length; return n > 1 ? { k: 'fast', n } : { k: '' }; }
        const ids = ltViaIds(via), i = ids.indexOf(id) + 1, n = ids.length;
        if (n < 2) return { k: '' };
        return !ltIsPrio(via) ? { k: 'fast', n } : i > 1 ? { k: 'reserve', i, n } : { k: 'first', n };
    }
    const sitesRankText = r => r.k ? t('sitesPop.' + r.k, r) : '';

    // [{key, name, sites: [{v, rank}], all}] in the order of the table
    function sitesGroups(id, data) {
        const mine = (multiState.domainServers || {})[id] || [], want = new Set(mine), via = data.via || {}, map = new Map();
        (data.entries || []).filter(e => e.on).forEach(e => {
            const g = ltGroupOf(e);
            if (!map.has(g.key)) map.set(g.key, { key: g.key, name: g.key === 'mine' ? t('sitesPop.mine') : g.name, got: new Set(), every: new Set() });
            const x = map.get(g.key);
            x.every.add(e.v);
            if (want.has(e.v)) x.got.add(e.v);
        });
        const known = new Set([...map.values()].flatMap(g => [...g.got])), gone = mine.filter(v => !known.has(v));
        const at = k => k === 'mine' ? 0 : k.startsWith('ai:') ? 1 + LT_AI.indexOf(k.slice(3)) : k === 'none' ? 99 : 50;
        const out = [...map.values()].filter(g => g.got.size).sort((a, b) => at(a.key) - at(b.key) || a.name.localeCompare(b.name));
        if (gone.length) out.push({ key: '', name: t('sitesPop.gone'), got: new Set(gone), every: new Set() });
        // domains first, subnets after: a long list of subnets hid the domains (owner, 27.10)
        const isNet = x => /^[0-9.]+(\/\d+)?$|:/.test(x);
        return out.map(g => ({ key: g.key, name: g.name, all: g.every.size,
            sites: [...g.got].sort((a, b) => (isNet(a) - isNet(b)) || a.localeCompare(b)).map(v => ({ v, rank: sitesRank(via[v] || '', id, data.groups || {}) })) }));
    }

    function sitesPopClose(focus) {
        const m = document.getElementById('multi-domains-pop');
        if (!m) return;
        const { id, page } = m.dataset;
        m.remove();
        $$('[data-multi-domains][aria-expanded]').forEach(b => b.removeAttribute('aria-expanded'));
        // (the lists are drawn again every 20 seconds: the button is found anew)
        if (focus) $(`${page} [data-multi-domains="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
    }

    async function sitesPopOpen(btn) {
        const id = btn.dataset.multiDomains, again = document.getElementById('multi-domains-pop')?.dataset.id === id;
        sitesPopClose();
        if (again) return;
        const cfg = state.configs.find(c => String(c.id) === id), name = srvTitle(cfg?.name || multiEffectiveById(id)?.name || id);
        const m = document.createElement('div');
        m.id = 'multi-domains-pop';
        m.className = 'sites-pop';
        m.dataset.id = id;
        m.dataset.page = btn.closest('#multi-list') ? '#multi-list' : '.home-server';
        m.setAttribute('role', 'dialog');
        m.setAttribute('aria-labelledby', 'sites-pop-title');
        m.tabIndex = -1;
        m.innerHTML = `<div class="sites-pop-head"><strong id="sites-pop-title">${escapeHtml(t('sitesPop.title', { name }))}</strong>
                <button type="button" class="sites-pop-x" aria-label="${escapeHtml(t('confirm.close'))}">✕</button></div>
            <div class="sites-pop-body">${escapeHtml(t('sitesPop.loading'))}</div>`;
        document.body.appendChild(m);
        btn.setAttribute('aria-expanded', 'true');
        // next to the button: under it, or above when there is more room; never off the screen
        const sy = window.scrollY, r = btn.getBoundingClientRect(), H = window.innerHeight, W = document.documentElement.clientWidth, below = H - r.bottom - 12, above = r.top - 12;
        const low = H < 500, up = !low && below < 260 && above > below, room = low ? H - 16 : Math.max(180, Math.min(up ? above : below, 520)), wide = m.offsetWidth;
        // a phone on its side: the whole height, next to the button and not over it
        m.style.maxHeight = room + 'px';
        const x = !low ? r.left : W - r.right >= wide + 12 ? r.right + 4 : r.left >= wide + 12 ? r.left - wide - 4 : r.left;
        m.style.left = (window.scrollX + Math.max(8, Math.min(x, W - wide - 8))) + 'px';
        const place = () => { m.style.top = (sy + Math.max(8, up ? r.top - 4 - m.offsetHeight : Math.min(r.bottom + 4, H - 8 - room))) + 'px'; };
        place();
        m.querySelector('.sites-pop-x').addEventListener('click', () => sitesPopClose(true));
        m.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); sitesPopClose(true); } });
        // Tab out of the window closes it (not a press on its own button: that click closes it itself)
        m.addEventListener('focusout', e => { if (e.relatedTarget && !m.contains(e.relatedTarget) && e.relatedTarget !== btn) sitesPopClose(); });
        m.focus({ preventScroll: true });

        const body = m.querySelector('.sites-pop-body');
        let groups;
        try {
            const data = await api('/listtable.cgi?set=world');
            if (!data.success) throw new Error(data.error);
            groups = sitesGroups(id, data.data);
        } catch (_) {
            if (m.isConnected) {
                body.innerHTML = `<p>${escapeHtml(t('sitesPop.noGroups'))}</p><ul>${((multiState.domainServers || {})[id] || []).map(v => `<li>${escapeHtml(v)}</li>`).join('')}</ul>`;
                place();
            }
            return;
        }
        if (!m.isConnected) return;
        body.innerHTML = `<p>${escapeHtml(t('sitesPop.count', { n: tn('lt.n', sitesCount(id)) }))}</p>` + groups.map((g, i) => {
            const n = g.sites.length, ranks = new Set(g.sites.map(s => sitesRankText(s.rank))), one = ranks.size === 1;
            const count = g.key && g.key !== 'mine' && g.key !== 'none' ? (n === g.all ? t('sitesPop.whole', { n: tn('lt.n', n) }) : t('sitesPop.part', { n, all: g.all })) : tn('lt.n', n);
            const rank = one ? [...ranks][0] : t('sitesPop.mixed');
            return `<button type="button" class="sites-pop-g" aria-expanded="false" aria-controls="sites-pop-${i}"><span class="lt-fold-arrow" aria-hidden="true"></span>
                    <span><b>${escapeHtml(g.name)}</b><small>${escapeHtml(count)}</small>${rank ? `<small class="${g.sites.some(s => s.rank.k === 'reserve') ? 'res' : ''}">${escapeHtml(rank)}</small>` : ''}</span></button>
                <div id="sites-pop-${i}" class="hidden"><ul>${g.sites.map(s => `<li>${escapeHtml(s.v)}${!one && s.rank.k ? `<small>${escapeHtml(sitesRankText(s.rank))}</small>` : ''}</li>`).join('')}</ul>
                    ${g.key ? `<button type="button" class="lt-link" data-sites-goto="${escapeHtml(g.key)}">${escapeHtml(t('sitesPop.goto'))}</button>` : ''}</div>`;
        }).join('');
        body.querySelectorAll('.sites-pop-g').forEach(b => b.addEventListener('click', () => {
            const open = b.getAttribute('aria-expanded') !== 'true';
            b.setAttribute('aria-expanded', String(open));
            b.nextElementSibling.classList.toggle('hidden', !open);
            place();
        }));
        body.querySelectorAll('[data-sites-goto]').forEach(b => b.addEventListener('click', () => { sitesPopClose(); ltGoto(b.dataset.sitesGoto); }));
        place();
    }

    // one listener for both lists: they are drawn again and again
    document.addEventListener('click', e => {
        const b = e.target.closest?.('[data-multi-domains]');
        if (b) { e.stopPropagation(); e.preventDefault(); sitesPopOpen(b); return; }
        if (!e.target.closest?.('#multi-domains-pop')) sitesPopClose();
    }, true);

    // the domain table, with this group open and in sight
    function ltGoto(key) {
        if (listBinding[state.listMode] !== 'world') {
            const mode = LIST_MODES.find(m => listBinding[m] === 'world');
            if (mode) switchListMode(mode);
            if (state.listSet !== 'world') return;
        }
        lt.goto = key;
        switchTab('domains');
        if (state.currentDomainsSubtab !== 'list-table') document.querySelector('.subtab[data-subtab="list-table"]')?.click();
    }
    function ltGotoShow() {
        const key = lt.goto;
        if (!key || lt.set !== 'world') return;
        lt.goto = null;
        ltShowAll();
        lt.flat = false;    // the group is what was asked for; the remembered view stays
        ltFold([key, key.startsWith('ai:') ? LT_AI_ALL : key === 'mine' ? key : LT_REST], true);
        const row = [...($('#lt-body')?.rows || [])].find(r => r.dataset.g === key);
        row?.scrollIntoView({ block: 'center' });
        row?.querySelector('.lt-fold')?.focus({ preventScroll: true });
    }

    // With the VPN off the connections of the "SplitKVN ..." device policies lead nowhere: such
    // devices have no internet. undefined — not asked yet, null — unknown
    // (one question at a time: who asks meanwhile waits for the same answer)
    let policyDevicesAsk = null;
    function loadPolicyDevices() {
        return policyDevicesAsk = policyDevicesAsk || (async () => {
            try {
                const r = await api('/devpolicy.cgi?what=devices');
                state.policyDevices = r.success ? (r.data.segments ? { segments: true } : r.data.devices || 0) : null;
            } catch (_) { state.policyDevices = null; }
            policyDevicesAsk = null;
        })();
    }
    // key: home.noNet (now) or home.willNoNet (what "off" will do); '' when nobody is concerned
    const noNetText = now => {
        const d = state.policyDevices;
        if (!d && d !== null) return '';
        return ' ' + (typeof d === 'number' ? tn(now ? 'home.noNetDevices' : 'home.willNoNet', d) : t(now ? 'home.noNetSome' : 'home.willNoNetSome'));
    };

    // A server chosen only for domains, removed from the list: the domains stop using it
    // (the rest of a "several servers" choice stays; none left — back to automatic)
    async function multiUnassign(id) {
        const d = (multiState.domainServers || {})[id] || [];
        if (!d.length) return;
        if (!confirm(t('role.unassignConfirm', { n: d.length, list: d.slice(0, 15).join(', ') + (d.length > 15 ? '…' : '') }))) return;
        try {
            const r = await api('/listtable.cgi?set=world');
            const via = r.data?.via || {};
            const alive = new Set((r.data?.servers || []).map(s => s.id));
            const byNew = {};
            d.forEach(v => {
                const cur = via[v] || '';
                // a server deleted earlier may still be named there: the router refuses the
                // whole choice if it is sent back
                const left = ltViaIds(cur).filter(x => x !== id && alive.has(x));
                // an order of priority (B65) stays one while there is something to order
                const next = (ltIsPrio(cur) && left.length > 1 ? 'p:' : '') + left.join(',');
                (byNew[next] = byNew[next] || []).push(v);
            });
            for (const [server, values] of Object.entries(byNew)) {
                await api('/listtable.cgi/via', { method: 'POST', body: JSON.stringify({ set: 'world', values, server }) });
            }
            showToast(t('role.unassigned', { n: d.length }), 'success', 5000);
            setTimeout(loadMultiState, 5000);
        } catch (err) { showToast(err.message || 'Error', 'error'); }
    }

    // Hidden on purpose (owner, 26.10): a click on the "N of 32" counter opens a plain menu
    // to raise the server limit. Nothing hints at it — only those who know will find it
    function multiLimitMenu(e) {
        e.stopPropagation();
        document.getElementById('multi-limit-menu')?.remove();
        const r = e.currentTarget.getBoundingClientRect();
        const m = document.createElement('div');
        m.id = 'multi-limit-menu';
        m.className = 'multi-limit-menu';
        m.style.top = (window.scrollY + r.bottom + 4) + 'px';
        m.style.left = (window.scrollX + r.left) + 'px';
        m.innerHTML = [32, 48, 64, 72, 96, 128].map(n => `<button type="button" data-n="${n}"${n === multiState.limit ? ' class="on"' : ''}>${n}</button>`).join('')
            + `<input type="number" min="8" max="128" placeholder="…" value="">`;
        document.body.appendChild(m);
        const set = async n => {
            n = parseInt(n, 10);
            if (!(n >= 8 && n <= 128)) return;
            m.remove();
            try {
                const d = await api('/multi.cgi/limit', { method: 'POST', body: JSON.stringify({ limit: n }) });
                if (d.success) { multiState.limit = n; renderMultiUI(); setTimeout(loadMultiState, 6000); }
            } catch (err) { showToast(err.message || 'Error', 'error'); }
        };
        m.querySelectorAll('button').forEach(b => b.addEventListener('click', ev => { ev.stopPropagation(); set(b.dataset.n); }));
        const inp = m.querySelector('input');
        inp.addEventListener('click', ev => ev.stopPropagation());
        inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') set(inp.value); if (ev.key === 'Escape') m.remove(); });
        setTimeout(() => document.addEventListener('click', () => m.remove(), { once: true }), 0);
    }

    async function loadMultiState() {
        try {
            const gen = multiState.gen;
            const res = await api('/multi.cgi');
            // asked before a change was sent, answered after: the old picture, not shown
            if (res && res.success && gen === multiState.gen && !multiIsStale(res.data)) multiApplyState(res.data);
        } catch (e) {
            // No backend (older install) → the mode switch stays hidden, single mode as before
            if (multiState.available && multiOn()) {
                console.warn('multi state load failed', e);
            }
        }
    }
    
    async function multiPost(path, body) {
        const isCheck = path === '/check' || path === '/check-one';
        if (!isCheck) multiState.gen++;
        const gen = multiState.gen;
        try {
            const res = await api('/multi.cgi' + path, { method: 'POST', body: JSON.stringify(body || {}) });
            if (!res || !res.success) throw new Error((res && res.error) || 'errors.unknown');
            // a check answer that crossed a change of the selection, or is older than the
            // state on screen, has nothing to show (null)
            if (isCheck && (gen !== multiState.gen || multiIsStale(res.data))) return null;
            return res.data;
        } finally {
            if (!isCheck) multiState.gen++;
        }
    }
    
    function multiErrorText(e) {
        const msg = (e && e.message) || 'errors.unknown';
        return t(msg);
    }
    
    // A question before something that touches the whole home. true — "yes"; the cross, Escape
    // and a tap outside are a "no" (hideAllModals presses "Cancel")
    function askConfirm(title, text, yes) {
        return new Promise(done => {
            $('#confirm-title').textContent = title;
            $('#confirm-message').textContent = text;
            const ok = $('#confirm-ok'), no = $('#confirm-cancel');
            ok.textContent = yes;
            no.textContent = t('dialog.cancel');
            const end = v => { ok.removeEventListener('click', onOk); no.removeEventListener('click', onNo); hideModal(elements.confirmModal); done(v); };
            const onOk = () => end(true), onNo = () => end(false);
            ok.addEventListener('click', onOk);
            no.addEventListener('click', onNo);
            showModal(elements.confirmModal);
        });
    }

    // B77: the VPN is turned off by the owner: a change is saved and does not turn it on,
    // the words say so instead of promising a restart
    const offKey = key => state.vpnOff ? key + 'Off' : key;

    async function multiSwitchMode(mode) {
        if (mode === multiState.mode || multiState.switching || multiState.applying) return;
        const nameOf = id => { const c = state.configs.find(x => String(x.id) === String(id)); return c ? srvTitle(c.name) : ''; };
        const one = nameOf(multiState.primary) || nameOf(state.activeConfig), many = multiSelectionIds(multiApplied()).length;
        const text = mode === 'single'
            ? (one ? t('home.askSingle', { name: one }) : t('home.askSingleAny')) + ' ' + t('home.askSingleMore')
            : many > 1 ? t('home.askMulti', { n: many }) : t('home.askMultiFirst', { name: nameOf(state.activeConfig) || t('way.one') });
        if (!await askConfirm(t(mode === 'single' ? 'home.askSingleTitle' : 'home.askMultiTitle'), text + ' ' + t(!state.vpnOff ? 'home.askRestart' : mode === 'single' ? 'home.askTurnsOn' : 'home.askStaysOff'), t('home.askYes'))) return;
        if (mode === multiState.mode || multiState.switching || multiState.applying) return;
        if (vpnActionInProgress) {
            showToast(t('info.pleaseWait'), 'warning');
            return;
        }
        vpnActionInProgress = true;
        multiState.switching = mode;
        renderMultiUI();
        try {
            const data = await multiPost('/mode', { mode });
            multiState.draft = null;
            multiApplyState(data);
            showToast(t(mode === 'multi' ? offKey('multi.switchedMulti') : 'multi.switchedSingle'), 'success');
        } catch (e) {
            showToast(multiErrorText(e), 'error');
        } finally {
            vpnActionInProgress = false;
            multiState.switching = null;
            renderMultiUI();
            await loadStatus();
            if (mode === 'single' && window.VPNFailover?.reload) window.VPNFailover.reload();
        }
    }
    
    async function multiApply() {
        const d = multiState.draft;
        if (!d || multiState.applying) return;
        if (multiSelectionIds(d).length === 0) {
            showToast(t('multi.errors.empty'), 'warning');
            return;
        }
        if (vpnActionInProgress) {
            showToast(t('info.pleaseWait'), 'warning');
            return;
        }
        vpnActionInProgress = true;
        multiState.applying = true;
        renderMultiUI();
        renderConfigs();
        try {
            const body = { members: [...d.members], subscriptions: [...d.subs] };
            if (d.primary) body.primary = d.primary;
            const data = await multiPost('/members', body);
            multiState.draft = null;
            multiState.applying = false;
            multiApplyState(data);
            const left = multiState.effective.filter(e => e.skipped).length;
            if (left) showToast(t('multi.appliedSkipped', { n: left }), 'warning', 8000);
            else showToast(t(offKey('multi.applied')), 'success');
        } catch (e) {
            showToast(multiErrorText(e), 'error');
        } finally {
            vpnActionInProgress = false;
            multiState.applying = false;
            await loadStatus();
            multiRefresh();
        }
    }
    
    function multiResetDraft() {
        if (multiState.applying) return;
        multiState.draft = null;
        multiRefresh();
    }
    
    async function multiSetPrimary(id) {
        id = String(id);
        // Pending changes: the main server goes with them on Apply
        if (multiState.draft || !multiEffectiveById(id)) {
            multiEnsureDraft().primary = id;
            multiRefresh();
            return;
        }
        if (id === String(multiState.primary)) return;
        const loader = $('#multi-loader');
        if (loader) loader.classList.remove('hidden');
        try {
            multiApplyState(await multiPost('/primary', { id }));
            showToast(t('multi.primarySet'), 'success');
            // The status card and the server list show the active server too — refresh them
            // now instead of after a page reload (26.09)
            await loadStatus();
        } catch (e) {
            showToast(multiErrorText(e), 'error');
        } finally {
            if (loader) loader.classList.add('hidden');
        }
    }
    
    // B42: main server leads / the fastest leads (sing-box restarts, 2–3 s)
    async function multiSetStrategy(strategy) {
        if (strategy === multiState.strategy || multiState.settingStrategy) return;
        multiState.settingStrategy = strategy;
        renderMultiUI();
        const loader = $('#multi-loader');
        if (loader) loader.classList.remove('hidden');
        try {
            multiApplyState(await multiPost('/strategy', { strategy }));
            showToast(t(offKey('multi.strategySet')), 'success');
            // sing-box restarts: which server carries traffic is known a few seconds later
            setTimeout(loadMultiState, 6000);
            setTimeout(loadMultiState, 15000);
        } catch (e) {
            showToast(multiErrorText(e), 'error');
        } finally {
            multiState.settingStrategy = null;
            if (loader) loader.classList.add('hidden');
            renderMultiUI();
        }
    }

    // How much faster another server must be to take the traffic ("fastest", and the
    // domains' "several servers"); sing-box restarts to take it
    async function multiSetTolerance(ms) {
        if (!(ms >= 50 && ms <= 1000) || ms === multiState.tolerance || multiState.settingTolerance) return;
        multiState.settingTolerance = true;
        try {
            multiApplyState(await multiPost('/tolerance', { ms }));
            multiState.tolerance = ms;
            showToast(t(offKey('multi.tolSet'), { ms }), 'success', 5000);
            setTimeout(loadMultiState, 8000);
        } catch (e) {
            showToast(multiErrorText(e), 'error');
        } finally {
            multiState.settingTolerance = false;
            renderMultiUI();
        }
    }

    // B67: how often sing-box checks the servers, minutes
    const MULTI_INTERVALS = [1, 2, 5, 10, 15, 30, 60];
    const multiEvery = n => t(n === 1 ? 'multi.every1' : n === 60 ? 'multi.every60' : 'multi.everyN', { n });

    async function multiSetInterval(minutes) {
        if (!MULTI_INTERVALS.includes(minutes) || minutes === multiState.interval || multiState.settingInterval) return;
        multiState.settingInterval = true;
        try {
            multiApplyState(await multiPost('/interval', { minutes }));
            showToast(t(offKey('multi.ivSet'), { every: multiEvery(minutes) }), 'success', 5000);
            setTimeout(loadMultiState, 8000);
        } catch (e) {
            showToast(multiErrorText(e), 'error');
        } finally {
            multiState.settingInterval = false;
            renderMultiUI();
        }
    }

    // "skipped" on the row of a server sing-box does not accept (B67), with its words
    function multiSkippedTag(id) {
        const reason = (multiState.skipped || {})[String(id)];
        return reason ? `<span class="multi-skipped">${escapeHtml(multiSkippedText(reason))}</span>` : '';
    }
    // in the row itself: a hint on hover cannot be read on a phone
    const multiSkippedText = reason => [t('why.skipped'), t('why.skippedSays', { reason: String(reason).replace(/[.\s]+$/, '') }), t('why.skippedBack')].join(' ');

    // "check all" goes over every server that runs (B68: the ones for chosen sites too)
    const multiCheckedByAll = id => multiState.checking && !(multiState.skipped || {})[String(id)];

    // One server now. Several can be started one after another: MULTI_CHECK_PARALLEL run at
    // once, the rest wait in the queue; each row shows its own state (B65)
    function multiCheckOne(id) {
        id = String(id);
        if (multiState.checks.has(id) || multiCheckedByAll(id)) return;
        multiState.checks.set(id, 'queued');
        multiCheckPump();
    }

    function multiCheckPump() {
        const busy = [...multiState.checks.values()].filter(s => s === 'running').length;
        [...multiState.checks].filter(([, s]) => s === 'queued').slice(0, Math.max(0, MULTI_CHECK_PARALLEL - busy))
            .forEach(([id]) => { multiState.checks.set(id, 'running'); multiCheckRun(id); });
        renderMultiUI();
    }

    async function multiCheckRun(id) {
        try {
            multiApplyState(await multiPost('/check-one', { id }));
        } catch (e) {
            showToast(multiErrorText(e), 'error');
        } finally {
            multiState.checks.delete(id);
            multiCheckPump();
        }
    }

    async function multiCheckNow() {
        if (multiState.checking || multiState.applying) return;
        multiState.checking = true;
        renderMultiUI();
        try {
            multiApplyState(await multiPost('/check', {}));
            showToast(t('multi.checkDone'), 'success');
            // why the silent ones are silent is found out a little later, in the background
            setTimeout(loadMultiState, 12000);
        } catch (e) {
            showToast(multiErrorText(e), 'error');
        } finally {
            multiState.checking = false;
            renderMultiUI();
        }
    }
    
    // Poll only in multi mode, only while the VPN tab is on screen
    function scheduleMultiPoll() {
        if (!multiOn()) {
            if (multiState.pollTimer) {
                clearInterval(multiState.pollTimer);
                multiState.pollTimer = null;
            }
            return;
        }
        if (multiState.pollTimer) return;
        multiState.pollTimer = setInterval(() => {
            const vpnTab = document.getElementById('tab-vpn');
            if (!multiOn() || document.hidden || !vpnTab || !vpnTab.classList.contains('active')) return;
            if (multiState.applying || multiState.checking || multiState.switching) return;
            loadMultiState();
        }, MULTI_POLL_MS);
    }
    
    // --- Tile, mode switch, apply bar ----------------------------------------
    
    function multiAge(iso) {
        if (!iso) return t('multi.never');
        const d = new Date(iso);
        if (isNaN(d.getTime())) return t('multi.never');
        const sec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
        let v;
        if (sec < 60) v = sec + t('time.s');
        else if (sec < 3600) v = Math.floor(sec / 60) + t('time.min');
        else if (sec < 86400) v = Math.floor(sec / 3600) + t('time.h');
        else v = Math.floor(sec / 86400) + t('time.d');
        return `${v} ${t('time.ago')}`;
    }
    
    // Flags in server names ("🇩🇪 Frankfurt") → how many countries are mixed
    function multiCountryCount(names) {
        const flags = new Set();
        names.forEach(n => {
            const m = String(n || '').match(/[\u{1F1E6}-\u{1F1FF}]{2}/u);
            if (m) flags.add(m[0]);
        });
        return flags.size;
    }
    
    function renderMultiRow(row) {
        const id = String(row.id);
        // B42 "fastest": no main server, no "Make main" button
        const fastest = multiState.strategy === 'fastest';
        const isPrimary = !fastest && id === String((multiState.draft || multiState).primary);
        const status = row.status || 'unknown';
        const pendingAdd = row.pending === 'add';
        const pendingRemove = row.pending === 'remove';
        const live = !pendingAdd && multiState.running;
        
        const skipped = !!(multiState.skipped || {})[id];
        let health = 'unknown';
        if (skipped) health = 'down';
        else if (live && status === 'down') health = 'down';
        else if (live && status === 'returning') health = 'returning';
        else if (live && row.delay != null) health = 'ok';
        
        let badge = '';
        if (pendingAdd) badge = `<span class="multi-badge pending">${t('multi.pendingAdd')}</span>`;
        else if (pendingRemove) badge = `<span class="multi-badge pending">${t('multi.pendingRemove')}</span>`;
        
        const st = srvState(id);
        let delay = '', why = '';
        if (skipped) why = escapeHtml(multiSkippedText(multiState.skipped[id]));
        else if (live && st.k === 'down' && st.reason) why = escapeHtml(t('why.' + st.reason));
        if (skipped || live) delay = st.k === 'ok' && health !== 'returning' ? `${st.ms} ${t('multi.ms')}` : health === 'returning' ? t('multi.statusReturning') : upFirst(srvStateText(st));
        
        const protocol = serverKind(row);
        const sub = row.subscription_id
            ? (state.subscriptions || []).find(s => String(s.id) === String(row.subscription_id))
            : null;
        
        const act = (attr, text, title, extra = '') => `<button type="button" class="btn btn-secondary" ${attr}="${escapeHtml(id)}" aria-label="${escapeHtml(`${text}: ${srvTitle(row.name || id)}`)}" title="${escapeHtml(title)}" ${extra}>${escapeHtml(text)}</button>`;
        const removeBtn = pendingRemove ? act('data-multi-undo', t('home.keep'), t('multi.undoRemove'))
            : row.domainOnly || row.reserved ? ((multiState.domainServers || {})[id]?.length ? act('data-multi-unassign', t('home.remove'), t('role.unassign')) : '')
            : act('data-multi-remove', t('home.remove'), t('multi.remove'));
        
        // Check just this server now (sing-box forgets a server whose check failed,
        // so "not checked" could hide "does not answer")
        const check = multiState.checks.get(id);
        if (check || (multiCheckedByAll(id) && !skipped)) {
            // what was known before stays in sight until the answer comes
            if (st.k === 'down') why = escapeHtml(t('home.before', { state: srvStateText(st) }));
            delay = t(check === 'queued' ? 'multi.queued' : 'multi.checking');
            health = 'returning';
        }
        // (nothing to check: sing-box runs without a skipped server)
        const checkBtn = pendingAdd || pendingRemove || skipped || !live ? '' : act('data-multi-check', t(delay === t('multi.checking') ? 'multi.checking' : 'home.check'), t('multi.checkOne'), check || multiCheckedByAll(id) ? 'disabled' : '');

        // "in use now": in a frame, next to the role
        const slot = row.carrying && live ? `<span class="multi-slot multi-traffic" title="${escapeHtml(t('multi.carryingTitle'))}"><span class="multi-carry-dot"></span>${t('multi.carrying')}</span>` : '';
        // the server's role, one choice: main / reserve / only for chosen domains
        // ("fastest" has no main: automatic / only for chosen domains)
        if (!pendingAdd && !pendingRemove) {
            // a server chosen only for domains can join the group too: as a reserve or main
            const cur = row.reserved || row.domainOnly ? 'domains' : isPrimary ? 'main' : 'reserve';
            const o = (v, label) => `<option value="${v}"${cur === v ? ' selected' : ''}>${escapeHtml(label)}</option>`;
            badge = `<select class="lt-select multi-role-select ${cur}" data-multi-role="${escapeHtml(id)}" aria-label="${escapeHtml(`${t('role.label')}: ${srvTitle(row.name || id)}`)}" title="${escapeHtml(t('role.title'))}">
                ${fastest ? '' : o('main', t('multi.statusMain'))}${o('reserve', fastest ? t('role.autoShort') : t('multi.statusReserve'))}${o('domains', t('role.reservedShort'))}</select>`;
        }
        
        return `
            <div class="multi-row ${isPrimary ? 'is-main' : ''} ${row.carrying && live ? 'carrying' : ''} ${pendingAdd ? 'pending-add' : ''} ${pendingRemove ? 'pending-remove' : ''}">
                <span class="multi-dot ${health}"></span>
                <div class="multi-row-main">
                    <div class="multi-row-name">${escapeHtml(srvTitle(row.name || id))}</div>
                    <div class="multi-row-sub">
                        <span>${escapeHtml([sub?.name, protocol].filter(Boolean).join(' · '))}</span>
                        ${(() => { const n = sitesCount(id);
                            // on the line under the name: next to a long name on a phone it was cut off
                            return n ? sitesChip(id, srvTitle(row.name || id), t('role.domainsN', { n })) : ''; })()}
                        ${row.missing_since ? `<span class="multi-missing" title="${escapeHtml(t('notices.missingTitle'))}">${t('notices.missing', { time: new Date(row.missing_since * 1000).toLocaleString(currentLanguage === 'ru' ? 'ru-RU' : 'en-GB', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) })}</span>` : ''}
                    </div>
                </div>
                ${badge}
                ${slot}
                <span class="multi-delay ${health === 'down' ? 'down' : ''}">${escapeHtml(delay)}</span>
                <div class="multi-row-actions">${checkBtn}${removeBtn}</div>
                ${why ? `<div class="multi-why">${why}</div>` : ''}
            </div>`;
    }
    
    // B28: what happened to servers that left their subscription
    function renderServerNotices() {
        const box = $('#server-notices');
        if (!box) return;
        const list = multiState.notices || [];
        box.classList.toggle('hidden', !list.length);
        if (!list.length) { box.innerHTML = ''; return; }
        const when = ts => new Date(ts * 1000).toLocaleString(currentLanguage === 'ru' ? 'ru-RU' : 'en-GB',
            { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
        const red = list.some(n => n.kind === 'empty');
        box.classList.toggle('danger', red);
        box.innerHTML = `
            <ul>${list.map(n => {
                const name = escapeHtml(n.name || n.id || '');
                let text;
                if (n.kind === 'removed') text = t('notices.removed', { name });
                else if (n.kind === 'primary') text = t('notices.primary', { name });
                else text = n.id ? t('notices.empty', { name }) : t('notices.emptyNone');
                return `<li><span class="server-notice-time">${when(n.time)}</span> ${text}</li>`;
            }).join('')}</ul>
            <button class="btn btn-sm btn-secondary" id="server-notices-ok">${t('notices.ok')}</button>`;
        $('#server-notices-ok')?.addEventListener('click', async () => {
            try { multiApplyState(await multiPost('/notices')); } catch (e) { showToast(multiErrorText(e), 'error'); }
        });
    }

    // servers shown at once in a part of the list
    const HOME_FIRST = 5;

    function renderMultiUI() {
        renderServerNotices();
        const sw = $('#multi-mode-switch');
        const tile = $('#multi-tile');
        const failoverTile = $('#failover-tile');
        const bar = $('#multi-apply-bar');
        if (!sw || !tile) return;
        
        if (!multiState.available) { sw.classList.add('hidden'); return; }
        
        const on = multiOn();
        sw.querySelectorAll('[data-multi-mode]').forEach(btn => {
            const m = btn.dataset.multiMode;
            const active = m === multiState.mode;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-selected', active ? 'true' : 'false');
            btn.disabled = !!multiState.switching || multiState.applying;
            const spin = btn.querySelector('.multi-mode-spinner');
            if (spin) spin.classList.toggle('hidden', multiState.switching !== m);
        });
        
        homeLayout();
        if (failoverTile) failoverTile.classList.toggle('hidden', on);
        sw.classList.toggle('hidden', on);    // the line above the two pages leads back to one server
        tile.classList.toggle('hidden', !on);
        if (bar) bar.classList.toggle('hidden', !on || !multiState.draft);
        const note = bar?.querySelector('small');
        if (note) note.textContent = t(offKey('multi.applyNote'));
        if (!on) return;
        
        // a list open under a finger stays: the regular refresh draws again in 20 seconds
        if (document.activeElement?.matches?.('#multi-list select') && !multiState.checks.size && !multiState.checking) { homeSummary(); return; }
        // Rows: what runs now, plus what the draft adds or removes
        const draft = multiState.draft;
        const draftIds = draft ? multiSelectionIds(draft) : null;
        const appliedIds = multiSelectionIds(multiApplied());
        const rows = multiState.effective.map(e => ({
            ...e,
            pending: draftIds && !draftIds.includes(String(e.id)) ? 'remove' : null
        }));
        if (draftIds) {
            draftIds.forEach(id => {
                if (appliedIds.includes(id) || multiEffectiveById(id)) return;
                const c = state.configs.find(x => String(x.id) === id);
                if (c) rows.push({ id, name: c.name, protocol: c.protocol, security: c.security, transport_type: c.transport_type, subscription_id: c.subscription_id || '', status: 'unknown', delay: null, carrying: false, pending: 'add' });
            });
        }
        
        const count = draftIds ? draftIds.length : multiState.effective.length;
        const list = $('#multi-list');
        if (list) {
            // servers "only for chosen domains" are out of the switching: last, under a divider
            // plus servers chosen for domains in the table that the group does not run (owner, 27.10)
            const dserv = multiState.domainServers || {};
            const reservedRows = state.configs.filter(c => (isReserved(c.id) || dserv[String(c.id)]) && !multiEffectiveById(c.id))
                .map(c => { const rc = (multiState.reservedChecks || {})[String(c.id)] || {};
                    return { id: c.id, name: c.name, protocol: c.protocol, security: c.security, transport_type: c.transport_type, subscription_id: c.subscription_id || '', status: rc.status || 'unknown',
                             delay: rc.delay ?? null, check_error: rc.check_error || null, carrying: false, reserved: isReserved(c.id),
                             domainOnly: !isReserved(c.id) }; });
            // working first, then the ones to look at; a long list is cut, the rest one tap away
            const kind = r => r.pending === 'add' ? 'add' : r.pending === 'remove' ? 'remove' : !multiState.running ? 'idle' : { ok: 'ok', unknown: 'fresh' }[srvState(r.id).k] || 'down';
            const part = { ok: [], fresh: [], down: [], idle: [], add: [], remove: [] };
            homeSorted(rows).forEach(r => part[kind(r)].push(r));
            const cutRows = (key, items) => {
                const n = multiState.more?.[key] || items.length <= HOME_FIRST + 2 ? items.length : HOME_FIRST;
                return items.slice(0, n).map(renderMultiRow).join('') + (n < items.length ? `<button type="button" class="lt-link" data-home-more="${key}">${escapeHtml(t('more', { n: items.length - n }))}</button>` : '');
            };
            const block = (key, title, items, cls = '', extra = '', open = true) => items.length ? `<div class="multi-bar ${cls}"><h4>${escapeHtml(title)}</h4>${extra}</div>${open ? cutRows(key, items) : ''}` : '';
            const okTitle = $('#multi-ok-title');
            if (okTitle) okTitle.textContent = multiState.running ? t('home.okTitle', { n: part.ok.length }) : t('home.idleTitle', { n: part.idle.length });
            list.innerHTML = (rows.length || reservedRows.length ? '' : `<div class="multi-empty">${t('multi.empty')} <button type="button" class="lt-link" data-home-all>${escapeHtml(t('home.all'))}</button></div>`)
                + cutRows('ok', [...part.ok, ...part.idle])
                + block('add', t('home.addTitle', { n: part.add.length }), part.add)
                + block('remove', t('home.removeTitle', { n: part.remove.length }), part.remove)
                + block('fresh', t('home.freshTitle', { n: part.fresh.length }), part.fresh)
                + block('down', t('home.downTitle', { n: part.down.length }), part.down, 'bad', `<button type="button" class="lt-link" data-home-down aria-expanded="${home.down}">${escapeHtml(t(home.down ? 'home.fold' : 'home.unfold'))}</button>`, home.down)
                + block('sites', t('role.sep'), homeSorted(reservedRows).sort((a, b) => (kind(a) === 'down') - (kind(b) === 'down')), 'sites', `<button type="button" class="lt-link" data-goto-table>${escapeHtml(t('role.sepHint'))}</button>`);
            list.querySelectorAll('[data-home-more]').forEach(b => b.addEventListener('click', () => { (multiState.more = multiState.more || {})[b.dataset.homeMore] = true; renderMultiUI(); }));
            list.querySelector('[data-home-down]')?.addEventListener('click', () => { home.down = !home.down; homeSave(); renderMultiUI(); list.querySelector('[data-home-down]')?.focus({ preventScroll: true }); });
            list.querySelector('[data-home-all]')?.addEventListener('click', () => { home.page = 'all'; homeSave(); homeLayout(); });
            // the hint under the heading: where domains get their servers
            list.querySelectorAll('[data-goto-table]').forEach(b => b.addEventListener('click', e => {
                e.preventDefault();
                switchTab('domains');
                document.querySelector('.subtab[data-subtab="list-table"]')?.click();
            }));
            list.querySelectorAll('[data-multi-unassign]').forEach(b => b.addEventListener('click', () => multiUnassign(b.dataset.multiUnassign)));
            list.querySelectorAll('select[data-multi-role]').forEach(sel => sel.addEventListener('change', () => {
                const id = sel.dataset.multiRole, v = sel.value;
                const wasMain = String((multiState.draft || multiState).primary) === String(id) && multiState.strategy !== 'fastest';
                // chosen for domains only, not in the group: joins it (Apply, like a ticked server)
                if (!isReserved(id) && !multiEffectiveById(id)) {
                    if (v === 'main' || v === 'reserve') { multiToggleServer(id, true); if (v === 'main') multiSetPrimary(id); }
                    return;
                }
                if (v === 'main') {
                    // a server back from "chosen domains" joins the group in the background first
                    if (isReserved(id)) { setServerRole(id, false); showToast(t('role.mainLater'), 'info', 6000); } else multiSetPrimary(id);
                } else if (v === 'domains') {
                    if (wasMain) { showToast(t('role.mainFirst'), 'info', 5000); renderMultiUI(); return; }
                    setServerRole(id, true);
                } else if (isReserved(id)) {
                    setServerRole(id, false);
                } else if (wasMain) {
                    showToast(t('role.mainFirst'), 'info', 5000); renderMultiUI();
                }
            }));
            list.querySelectorAll('[data-multi-primary]').forEach(b =>
                b.addEventListener('click', () => multiSetPrimary(b.dataset.multiPrimary)));
            list.querySelectorAll('[data-multi-check]').forEach(b =>
                b.addEventListener('click', () => multiCheckOne(b.dataset.multiCheck)));
            list.querySelectorAll('[data-multi-remove]').forEach(b =>
                b.addEventListener('click', () => multiToggleServer(b.dataset.multiRemove, false)));
            list.querySelectorAll('[data-multi-undo]').forEach(b =>
                b.addEventListener('click', () => multiToggleServer(b.dataset.multiUndo, true)));
        }
        
        const ssel = $('#multi-sort'); if (ssel && ssel.value !== home.sort) ssel.value = home.sort;
        const strat = $('#multi-strategy');
        // the threshold is about "the fastest": the shared one, and the sets of servers of the sites
        // (they use it with a main server too)
        const fastOne = multiState.strategy === 'fastest', tolText = $('#multi-tol-text');
        $('#multi-tolerance')?.classList.toggle('hidden', !fastOne && !multiState.tolSites);
        if (tolText) tolText.textContent = t(fastOne ? 'multi.tolBefore' : 'multi.tolBeforeSites');
        if (strat) {
            strat.querySelectorAll('[data-multi-strategy]').forEach(b => {
                const active = b.dataset.multiStrategy === multiState.strategy;
                b.classList.toggle('active', active);
                b.setAttribute('aria-checked', active ? 'true' : 'false');
                b.disabled = multiState.applying || !!multiState.settingStrategy;
            });
            const hint = $('#multi-strategy-hint');
            if (hint) hint.textContent = t(multiState.strategy === 'fastest' ? 'multi.strategyFastestHint' : 'multi.strategyPrimaryHint', { every: multiEvery(multiState.interval || 1) });
            const isel = $('#multi-interval-select');
            if (isel) {
                // the labels are words: written again after a change of the language
                if (isel.dataset.lang !== currentLanguage) {
                    isel.dataset.lang = currentLanguage;
                    isel.innerHTML = MULTI_INTERVALS.map(n => `<option value="${n}">${escapeHtml(multiEvery(n))}</option>`).join('');
                }
                if (!isel.dataset.bound) {
                    isel.dataset.bound = '1';
                    isel.addEventListener('change', () => multiSetInterval(parseInt(isel.value, 10)));
                }
                if (document.activeElement !== isel) isel.value = String(multiState.interval || 1);
                isel.disabled = multiState.applying || !!multiState.settingInterval;
            }
            const tsel = $('#multi-tolerance-select');
            if (tsel) {
                if (!tsel.options.length) {
                    for (let n = 50; n <= 1000; n += 50) tsel.insertAdjacentHTML('beforeend', `<option value="${n}">${n}</option>`);
                    tsel.addEventListener('change', () => multiSetTolerance(parseInt(tsel.value, 10)));
                }
                if (document.activeElement !== tsel) tsel.value = String(multiState.tolerance || 150);
                tsel.disabled = multiState.applying || !!multiState.settingTolerance;
            }
        }

        const checkBtn = $('#multi-check-btn');
        if (checkBtn) {
            checkBtn.disabled = multiState.checking || multiState.applying || !multiState.effective.length;
            checkBtn.classList.toggle('btn-loading', multiState.checking);
            checkBtn.innerHTML = multiState.checking ? `<span class="btn-spinner"></span> ${t('home.checkingAll')}` : escapeHtml(t('home.checkAll'));
        }
        
        const info = $('#multi-info');
        if (info) {
            // (a click on the counter opens the hidden menu of the limit)
            const parts = [`<span class="auto-update-last">${t('multi.lastCheck')}: ${multiAge(multiState.lastCheck)}</span>`,
                `<span class="multi-counter ${count >= multiState.limit ? 'full' : ''}" id="multi-counter">${escapeHtml(t('multi.counter', { n: count, limit: multiState.limit }))}</span>`];
            if (multiState.truncated > 0 && !draft) {
                parts.push(`<span class="multi-warn">${t('multi.truncated', { n: multiState.truncated, limit: multiState.limit })}</span>`);
            }
            if (multiCountryCount(rows.filter(r => r.pending !== 'remove').map(r => r.name)) > 1) {
                parts.push(`<span class="multi-hint">${t('multi.countryHint')}</span>`);
            }
            info.innerHTML = parts.join('<span class="auto-update-separator">•</span>');
            $('#multi-counter')?.addEventListener('click', multiLimitMenu);
        }
        
        if (bar && draft) {
            const n = draftIds.length;
            const text = $('#multi-apply-count');
            if (text) {
                text.textContent = n > 0
                    ? t('multi.pending', { n, limit: multiState.limit })
                    : t('multi.pendingEmpty');
            }
            const applyBtn = $('#multi-apply-btn');
            if (applyBtn) {
                applyBtn.disabled = multiState.applying || n === 0;
                applyBtn.classList.toggle('btn-loading', multiState.applying);
                applyBtn.innerHTML = multiState.applying
                    ? `<span class="btn-spinner"></span> ${t('multi.applying')}`
                    : t('multi.apply');
            }
            const resetBtn = $('#multi-reset-btn');
            if (resetBtn) resetBtn.disabled = multiState.applying;
        }
        homeSummary();
    }
    
    function initMultiMode() {
        $$('#multi-mode-switch [data-multi-mode]').forEach(btn => {
            btn.addEventListener('click', () => multiSwitchMode(btn.dataset.multiMode));
        });
        $('#multi-check-btn')?.addEventListener('click', multiCheckNow);
        $$('#multi-strategy [data-multi-strategy]').forEach(btn => {
            btn.addEventListener('click', () => multiSetStrategy(btn.dataset.multiStrategy));
        });
        initHome();
        $('#multi-apply-btn')?.addEventListener('click', multiApply);
        $('#multi-reset-btn')?.addEventListener('click', multiResetDraft);
    }

    async function checkVpnIp() {
        try {
            showToast(t('info.checkingIp'), 'info');
            const response = await api(`/vpn.cgi/active/check-ip`, { method: 'POST' });
            
            if (response.data) {
                const { current_ip, vpn_working, vpn_server } = response.data;
                
                if (vpn_working) {
                    showToast(`${t('vpnCheck.active')}! IP: ${current_ip}`, 'success');
                } else {
                    showToast(`${t('vpnCheck.inactive')}. IP: ${current_ip}`, 'warning');
                }
                
                // Show modal with details
                showVpnCheckResult(current_ip, vpn_working, vpn_server);
            }
        } catch (error) {
            showToast(t(error.message) || error.message, 'error');
        }
    }
    
    // ============================================
    // Network Settings (IPv6, Port)
    // ============================================
    
    async function loadNetworkStatus() {
        try {
            const response = await api('/network.cgi?action=all_status');
            if (response.data) {
                updateIPv6Button(response.data.ipv6);
                updatePortButton(response.data.port_8388);
            }
        } catch (error) {
            console.warn('Failed to load network status:', error);
        }
    }
    
    function updateIPv6Button(status) {
        const btn = $('#ipv6-toggle-btn');
        const text = $('#ipv6-btn-text');
        if (!btn || !text) return;
        
        if (status === 'enabled') {
            text.textContent = t('ipv6.on');
            btn.classList.remove('btn-secondary');
            btn.classList.add('btn-warning');
        } else {
            text.textContent = t('ipv6.off');
            btn.classList.remove('btn-warning');
            btn.classList.add('btn-secondary');
        }
        btn.dataset.status = status;
    }
    
    function updatePortButton(status) {
        const btn = $('#open-port-btn');
        const text = $('#port-btn-text');
        if (!btn || !text) return;
        
        if (status === 'open') {
            text.textContent = t('port8388.open');
            btn.classList.remove('btn-primary');
            btn.classList.add('btn-success');
        } else {
            text.textContent = t('port8388.openBtn');
            btn.classList.remove('btn-success');
            btn.classList.add('btn-primary');
        }
        btn.dataset.status = status;
    }
    
    async function toggleIPv6() {
        const btn = $('#ipv6-toggle-btn');
        const currentStatus = btn?.dataset.status || 'unknown';
        
        if (currentStatus === 'enabled') {
            // Disable — simple confirmation
            if (!confirm(t('ipv6.confirmDisable'))) {
                return;
            }
            
            try {
                showToast(t('info.disablingIpv6'), 'info');
                const response = await api('/network.cgi', {
                    method: 'POST',
                    body: JSON.stringify({ action: 'disable_ipv6' })
                });
                
                if (response.data) {
                    updateIPv6Button('disabled');
                    showToast(t('ipv6.disabled'), 'success');
                    if (response.data.log) {
                        console.log('IPv6 disable log:', response.data.log);
                    }
                }
            } catch (error) {
                showToast(t('errors.withMessage', {message: error.message}), 'error');
            }
        } else {
            // Enable — VPN warning
            if (!confirm(t('ipv6.confirmEnable'))) {
                return;
            }
            
            try {
                showToast(t('info.enablingIpv6'), 'info');
                const response = await api('/network.cgi', {
                    method: 'POST',
                    body: JSON.stringify({ action: 'enable_ipv6' })
                });
                
                if (response.data) {
                    updateIPv6Button('enabled');
                    showToast(t('ipv6.enabled'), 'warning');
                    if (response.data.log) {
                        console.log('IPv6 enable log:', response.data.log);
                    }
                }
            } catch (error) {
                showToast(t('errors.withMessage', {message: error.message}), 'error');
            }
        }
    }
    
    async function openPort8388() {
        const btn = $('#open-port-btn');
        const currentStatus = btn?.dataset.status || 'closed';
        
        if (currentStatus === 'open') {
            // Port already open — offer to close
            if (!confirm(t('port8388.confirmClose'))) {
                return;
            }
            
            try {
                showToast(t('info.closingPort'), 'info');
                const response = await api('/network.cgi', {
                    method: 'POST',
                    body: JSON.stringify({ action: 'close_port' })
                });
                
                if (response.data) {
                    updatePortButton(response.data.status);
                    showToast(t('success.portClosed'), 'success');
                }
            } catch (error) {
                showToast(t('errors.withMessage', {message: error.message}), 'error');
            }
        } else {
            // Opening port
            if (!confirm(t('port8388.confirmOpen'))) {
                return;
            }
            
            try {
                showToast(t('info.openingPort'), 'info');
                const response = await api('/network.cgi', {
                    method: 'POST',
                    body: JSON.stringify({ action: 'open_port' })
                });
                
                if (response.data) {
                    updatePortButton(response.data.status);
                    showToast(t('success.portOpened'), 'success');
                }
            } catch (error) {
                showToast(t('errors.withMessage', {message: error.message}), 'error');
            }
        }
    }
    
    // "Turn VPN on" with several servers: the whole group as it was, not the last server alone
    async function startMulti() {
        if (vpnActionInProgress) { showToast(t('info.pleaseWait'), 'warning'); return; }
        vpnActionInProgress = true;
        showToast(t('info.startingVpn'), 'info');
        try {
            const data = await multiPost('/start');
            multiApplyState(data);
            if (data.off && !data.running) { showToast(t('info.startCancelled'), 'info', 6000); return; }
            const gone = data.start_missing || 0, unfit = multiState.members.filter(id => multiState.skipped[id]).length;
            if (gone) showToast(t('multi.startMissing', { n: gone }), 'warning', 8000);
            if (unfit) showToast(t('multi.startSkipped', { n: unfit }), 'warning', 8000);
            if (!gone && !unfit) showToast(t('messages.vpnActivated'), 'success');
        } catch (e) {
            showToast(multiErrorText(e), 'error', 8000);
            loadMultiState();
        } finally {
            vpnActionInProgress = false;
            await loadStatus();
            renderMultiUI();
        }
    }

    async function startVpn() {
        await loadMultiState();    // the mode may have been changed on another device
        if (multiOn()) return startMulti();

        // Try to use last active configuration from state
        const lastConfig = state.lastActiveConfig || state.activeConfig;
        
        if (!lastConfig) {
            // If no last config in state, try to get it from backend
            try {
                showToast(t('info.checkingConfig'), 'info');
                const statusData = await api('/status.cgi');
                const backendLastConfig = statusData.data?.vpn?.active_config;
                
                if (!backendLastConfig) {
                    showToast(t('errors.noLastActiveConfig'), 'warning');
                    return;
                }
                
                await activateConfig(backendLastConfig);
            } catch (error) {
                showToast(t('errors.noLastActiveConfig'), 'warning');
            }
            return;
        }
        
        // Show loader and activate the last active configuration
        showToast(t('info.startingVpn'), 'info');
        try {
            await activateConfig(lastConfig);
        } catch (error) {
            showToast(t('errors.vpnStart') + ': ' + (error.message || t('errors.unknown')), 'error');
        }
    }
    
    async function stopVpn() {
        $('#confirm-title').textContent = t('stopVpn.title');
        const say = () => { $('#confirm-message').textContent = t('stopVpn.message') + noNetText(false); };
        say();
        // a policy may have been given to a device a minute ago
        const asked = $('#confirm-title').textContent;
        loadPolicyDevices().then(() => { if ($('#confirm-title').textContent === asked) say(); });
        
        showModal(elements.confirmModal);
        
        const okBtn = $('#confirm-ok');
        const cancelBtn = $('#confirm-cancel');
        
        // Change button style to "danger"
        okBtn.textContent = t('vpn.stop');
        okBtn.classList.add('btn-danger');
        okBtn.classList.remove('btn-primary');
        
        const handler = async () => {
            okBtn.removeEventListener('click', handler);
            cancelBtn.removeEventListener('click', cancelHandler);
            okBtn.classList.remove('btn-danger');
            okBtn.classList.add('btn-primary');
            okBtn.textContent = 'OK';
            
            // Hide modal immediately
            hideModal(elements.confirmModal);
            
            // Show loading toast
            showToast(t('info.stoppingVpn'), 'info');
            
            try {
                const response = await api(`/vpn.cgi/active/stop`, { method: 'POST' });
                
                if (response.success) {
                    showToast(t('success.vpnStopped'), 'success');
                    state.vpnRunning = false;
                    state.activeConfig = null;
                    await loadStatus();
                    loadConfigs();
                } else {
                    showToast(t(response.error) || t('errors.vpnStop'), 'error');
                }
            } catch (error) {
                showToast(t(error.message) || error.message, 'error');
            }
        };
        
        const cancelHandler = () => {
            cancelBtn.removeEventListener('click', cancelHandler);
            okBtn.removeEventListener('click', handler);
            okBtn.classList.remove('btn-danger');
            okBtn.classList.add('btn-primary');
            okBtn.textContent = 'OK';
            hideModal(elements.confirmModal);
        };
        
        okBtn.addEventListener('click', handler);
        cancelBtn.addEventListener('click', cancelHandler);
    }
    
    function showVpnCheckResult(ip, working, server) {
        const status = working ? 
            `<span style="color: var(--success-color)">✓ ${t('vpnCheck.active')}</span>` :
            `<span style="color: var(--warning-color)">✗ ${t('vpnCheck.inactive')}</span>`;
        
        $('#confirm-title').textContent = t('vpnCheck.title');
        $('#confirm-message').innerHTML = `
            <div style="text-align: left; line-height: 1.8;">
                <p><strong>${t('vpnCheck.currentIp')}:</strong> ${escapeHtml(ip)}</p>
                <p><strong>${t('vpnCheck.vpnServer')}:</strong> ${server ? escapeHtml(server) : t('vpnCheck.notConfigured')}</p>
                <p><strong>${t('vpnCheck.status')}:</strong> ${status}</p>
            </div>
        `;
        
        showModal(elements.confirmModal);
        
        // Hide OK button, keep only Cancel as "Close"
        const okBtn = $('#confirm-ok');
        const cancelBtn = $('#confirm-cancel');
        okBtn.style.display = 'none';
        cancelBtn.textContent = t('confirm.close');
        
        const handler = () => {
            cancelBtn.removeEventListener('click', handler);
            okBtn.style.display = '';
            cancelBtn.textContent = t('dialog.cancel');
            hideModal(elements.confirmModal);
        };
        cancelBtn.addEventListener('click', handler);
    }

    // ============================================
    // Import from URL
    // ============================================
    
    let importedConfigData = null;
    let currentImportTab = 'url';
    
    function openImportModal() {
        const modal = $('#import-modal');
        const urlInput = $('#import-url');
        const fileContent = $('#import-file-content');
        const preview = $('#import-preview');
        const error = $('#import-error');
        const saveBtn = $('#import-save-btn');
        const fileName = $('#file-name');
        
        // Clear URL tab
        urlInput.value = '';
        if (fileContent) fileContent.value = '';
        preview.classList.add('hidden');
        error.classList.add('hidden');
        if (fileName) fileName.classList.add('hidden');
        saveBtn.disabled = true;
        importedConfigData = null;
        currentImportTab = 'url';
        
        // Clear subscription tab
        const subUrl = $('#subscription-url');
        const subName = $('#subscription-name');
        const subPreview = $('#subscription-preview');
        const subSaveBtn = $('#subscription-save-btn');
        if (subUrl) subUrl.value = '';
        if (subName) subName.value = '';
        if (subPreview) subPreview.classList.add('hidden');
        if (subSaveBtn) subSaveBtn.disabled = true;
        subscriptionPreviewData = null;
        
        // Reset tabs
        $$('.import-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.importTab === 'url');
        });
        $('#import-url-section')?.classList.remove('hidden');
        $('#import-file-section')?.classList.add('hidden');
        $('#import-subscription-section')?.classList.add('hidden');
        applyImportLinkKind();
        
        showModal(modal);
        urlInput.focus();
    }
    
    // B22: a server link imports one server, an http(s)/ssconf link is a subscription
    function importLinkKind(value) {
        return /^(https?|ssconf):\/\//i.test((value || '').trim()) ? 'subscription' : 'config';
    }

    // On the link tab: show the subscription fields and buttons only for a subscription link
    function applyImportLinkKind() {
        if (currentImportTab !== 'url') return;
        const value = $('#import-url')?.value || '';
        const isSub = importLinkKind(value) === 'subscription';
        const subUrl = $('#subscription-url');
        if (subUrl) subUrl.value = value.trim();
        $('#import-subscription-section')?.classList.toggle('hidden', !isSub);
        if (isSub) $('#import-preview')?.classList.add('hidden');
        else $('#subscription-preview')?.classList.add('hidden');
        const show = (sel, on) => { const el = $(sel); if (el) el.style.display = on ? '' : 'none'; };
        show('#import-parse-btn', !isSub);
        show('#import-save-btn', !isSub);
        show('#subscription-preview-btn', isSub);
        show('#subscription-save-btn', isSub);
    }

    function switchImportTab(tabName) {
        currentImportTab = tabName;
        
        $$('.import-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.importTab === tabName);
        });
        
        const urlSection = $('#import-url-section');
        const fileSection = $('#import-file-section');
        const subscriptionSection = $('#import-subscription-section');
        
        // Hide all sections
        urlSection?.classList.add('hidden');
        fileSection?.classList.add('hidden');
        subscriptionSection?.classList.add('hidden');
        
        // Show/hide appropriate buttons
        const parseBtn = $('#import-parse-btn');
        const saveBtn = $('#import-save-btn');
        const subPreviewBtn = $('#subscription-preview-btn');
        const subSaveBtn = $('#subscription-save-btn');
        
        if (tabName === 'subscription') {
            subscriptionSection?.classList.remove('hidden');
            parseBtn.style.display = 'none';
            saveBtn.style.display = 'none';
            subPreviewBtn.style.display = '';
            subSaveBtn.style.display = '';
        } else {
        if (tabName === 'url') {
            urlSection?.classList.remove('hidden');
        } else {
            fileSection?.classList.remove('hidden');
            }
            parseBtn.style.display = '';
            saveBtn.style.display = '';
            subPreviewBtn.style.display = 'none';
            subSaveBtn.style.display = 'none';
        }
        
        // Reset preview
        $('#import-preview')?.classList.add('hidden');
        $('#import-error')?.classList.add('hidden');
        $('#subscription-preview')?.classList.add('hidden');
        $('#import-save-btn').disabled = true;
        $('#subscription-save-btn').disabled = true;
        importedConfigData = null;
        applyImportLinkKind();
    }
    
    function showImportPreview(data) {
        const preview = $('#import-preview');
        const previewContent = $('#import-preview-content');
        const saveBtn = $('#import-save-btn');
        
        importedConfigData = data;
        
        // Show preview
        let html = '';
        const labels = {
            protocol: t('import.label.protocol'),
            name: t('import.label.name'),
            server: t('import.label.server'),
            server_port: t('import.label.port'),
            method: t('import.label.method'),
            plugin: t('import.label.plugin'),
            uuid: 'UUID',
            flow: 'Flow',
            security: t('import.label.security'),
            sni: 'SNI',
            private_key: 'Private Key',
            peer_public_key: 'Peer Public Key',
            local_address: t('import.label.address'),
            mtu: 'MTU'
        };
        
        for (const [key, value] of Object.entries(data)) {
            if (value && labels[key]) {
                let displayValue = value;
                // Mask keys
                if (key === 'private_key' || key === 'peer_public_key') {
                    displayValue = value.substring(0, 8) + '...' + value.substring(value.length - 4);
                }
                html += `<div class="import-preview-item">
                    <span class="import-preview-label">${labels[key]}</span>
                    <span class="import-preview-value">${escapeHtml(displayValue)}</span>
                </div>`;
            }
        }
        
        previewContent.innerHTML = html;
        preview.classList.remove('hidden');
        saveBtn.disabled = false;
    }
    
    async function parseImportUrl() {
        const error = $('#import-error');
        const saveBtn = $('#import-save-btn');
        const parseBtn = $('#import-parse-btn');
        let dataToSend = {};
        let customName = '';
        
        if (currentImportTab === 'url') {
            const url = $('#import-url').value.trim();
            if (!url) {
                error.textContent = t('import.enterUrl');
                error.classList.remove('hidden');
                return;
            }
            dataToSend = { url };
        } else {
            // File/conf tab
            const fileContent = $('#import-file-content')?.value.trim();
            if (!fileContent) {
                error.textContent = t('import.pasteConfig');
                error.classList.remove('hidden');
                return;
            }
            dataToSend = { url: fileContent };
            customName = $('#import-file-name')?.value?.trim() || '';
        }
        
        error.classList.add('hidden');
        
        const originalBtnText = parseBtn.innerHTML;
        parseBtn.disabled = true;
        parseBtn.innerHTML = `<span class="btn-spinner"></span> ${t('import.validate')}`;
        
        try {
            const response = await api('/vpn.cgi/import', {
                method: 'POST',
                body: JSON.stringify(dataToSend)
            });
            
            if (response.data && response.data.error) {
                // Parser returned error (e.g. unsupported plugin), a key of a translation
                throw new Error(response.data.error);
            } else if (response.data && response.data.protocol) {
                // XHTTP is supported in sing-box Extended - block removed
                
                // AmneziaWG check (disabled due to bug in sing-box-extended)
                if (response.data.protocol === 'amneziawg' && !CONFIG.AMNEZIAWG_ENABLED) {
                    error.textContent = t('import.awgNotSupported');
                    error.classList.remove('hidden');
                    $('#import-preview')?.classList.add('hidden');
                    saveBtn.disabled = true;
                    return;
                }
                
                // If user entered a name — use it
                if (customName) {
                    response.data.name = customName;
                }
                showImportPreview(response.data);
                showToast(t('success.configParsed'), 'success');
            } else {
                throw new Error(t('import.parseError'));
            }
        } catch (err) {
            error.textContent = t(err.message) || t('import.parsingError');
            error.classList.remove('hidden');
            $('#import-preview')?.classList.add('hidden');
            saveBtn.disabled = true;
        } finally {
            parseBtn.disabled = false;
            parseBtn.innerHTML = originalBtnText;
        }
    }
    
    async function saveImportedConfig() {
        if (!importedConfigData) return;
        
        const saveBtn = $('#import-save-btn');
        const originalBtnText = saveBtn.innerHTML;
        saveBtn.disabled = true;
        saveBtn.innerHTML = `<span class="btn-spinner"></span> ${t('vpn.import')}`;
        
        try {
            await api('/vpn.cgi', {
                method: 'POST',
                body: JSON.stringify(importedConfigData)
            });
            
            showToast(t('success.configImported'), 'success');
            hideModal($('#import-modal'));
            loadConfigs();
            maybeShowDonateAfterConfig();
        } catch (err) {
            showToast(t(err.message) || t('errors.saving'), 'error');
        } finally {
            saveBtn.disabled = false;
            saveBtn.innerHTML = originalBtnText;
        }
    }

    // ============================================
    // Subscriptions
    // ============================================
    
    let subscriptionPreviewData = null;
    
    async function previewSubscription() {
        const url = $('#subscription-url')?.value?.trim();
        const error = $('#import-error');
        const previewSection = $('#subscription-preview');
        const serverCount = $('#subscription-server-count');
        const serverList = $('#subscription-server-list');
        const saveBtn = $('#subscription-save-btn');
        const previewBtn = $('#subscription-preview-btn');
        
        error?.classList.add('hidden');
        previewSection?.classList.add('hidden');
        saveBtn.disabled = true;
        subscriptionPreviewData = null;
        
        if (!url) {
            error.textContent = t('subscription.enterUrl');
            error?.classList.remove('hidden');
            return;
        }
        
        // Show loader on button
        const originalBtnText = previewBtn.innerHTML;
        previewBtn.disabled = true;
        previewBtn.innerHTML = `<span class="btn-spinner"></span> ${t('subscription.loading')}`;
        
        try {
            const result = await api('/subscriptions.cgi/preview', {
                method: 'POST',
                body: JSON.stringify({ url })
            });
            
            const data = result.data;
            
            if (!data.servers || data.count === 0) {
                error.textContent = t('subscription.noServersFound');
                error?.classList.remove('hidden');
                return;
            }
            
            subscriptionPreviewData = data.servers;
            serverCount.textContent = data.count;
            
            // Render server list
            let html = '';
            data.servers.slice(0, 10).forEach(server => {
                const proto = serverKind(server);
                html += `<div class="subscription-server-item">
                    <span class="server-protocol">${escapeHtml(proto)}</span>
                    <span class="server-name">${escapeHtml(server.name || server.server)}</span>
                    <span class="server-address">${escapeHtml(server.server)}:${escapeHtml(server.server_port)}</span>
                </div>`;
            });
            
            if (data.count > 10) {
                html += `<div class="subscription-server-more">${t('subscription.andMore').replace('{count}', data.count - 10)}</div>`;
            }
            
            serverList.innerHTML = html;
            previewSection?.classList.remove('hidden');
            saveBtn.disabled = false;
            
        } catch (err) {
            error.textContent = err.message || t('errors.loading');
            error?.classList.remove('hidden');
        } finally {
            // Restore button
            previewBtn.disabled = false;
            previewBtn.innerHTML = originalBtnText;
        }
    }
    
    async function saveSubscription() {
        const url = $('#subscription-url')?.value?.trim();
        const name = $('#subscription-name')?.value?.trim();
        const autoUpdate = $('#subscription-auto-update')?.checked ?? true;
        const updateInterval = parseInt($('#subscription-interval')?.value) || 3;
        
        if (!url || !subscriptionPreviewData) {
            showToast(t('errors.checkSubscription'), 'error');
            return;
        }
        
        const saveBtn = $('#subscription-save-btn');
        const originalBtnText = saveBtn.innerHTML;
        saveBtn.disabled = true;
        saveBtn.innerHTML = `<span class="btn-spinner"></span> ${t('import.addSubscription')}`;
        
        try {
            const result = await api('/subscriptions.cgi', {
                method: 'POST',
                body: JSON.stringify({
                    url,
                    name,
                    auto_update: autoUpdate,
                    update_interval: updateInterval
                })
            });
            
            const data = result.data;
            showToast(t('subscription.addedToast').replace('{count}', data.server_count), 'success');
            hideModal($('#import-modal'));
            loadConfigs();
            loadSubscriptions();
            maybeShowDonateAfterConfig();
            
        } catch (err) {
            showToast(t(err.message) || t('errors.subscriptionSave'), 'error');
        } finally {
            saveBtn.disabled = false;
            saveBtn.innerHTML = originalBtnText;
        }
    }
    
    async function loadSubscriptions() {
        try {
            const result = await api('/subscriptions.cgi/list');
            state.subscriptions = result.data?.subscriptions || [];
        } catch (err) {
            state.subscriptions = [];
        }
    }
    
    async function refreshSubscription(subId) {
        const group = $(`.subscription-group[data-subscription-id="${subId}"]`);
        const refreshBtn = group?.querySelector('[data-action="refresh"]');
        if (refreshBtn) refreshBtn.classList.add('spinning');
        
        try {
            showToast(t('info.updatingSubscription'), 'info');
            const result = await api(`/subscriptions.cgi/${subId}/refresh`, {
                method: 'POST'
            });
            const data = result.data;
            showToast(t('subscription.updatedToast').replace('{count}', data.server_count), 'success');
            loadConfigs();
            loadSubscriptions();
        } catch (err) {
            showToast(t(err.message) || t('errors.subscriptionUpdate'), 'error');
        } finally {
            if (refreshBtn) refreshBtn.classList.remove('spinning');
        }
    }
    
    // B41: rename a subscription (the name shown in the panel; the link stays)
    async function renameSubscription(subId) {
        const sub = state.subscriptions?.find(s => s.id === subId);
        const name = prompt(t('subscription.renamePrompt'), sub?.name || '');
        if (name === null) return;
        const clean = name.replace(/["\\]/g, '').trim().slice(0, 64);
        if (!clean || clean === sub?.name) return;
        try {
            await api(`/subscriptions.cgi/${subId}`, { method: 'PUT', body: JSON.stringify({ name: clean }) });
            showToast(t('subscription.renamed'), 'success');
            loadSubscriptions();
            loadConfigs();
        } catch (err) {
            showToast(t(err.message) || t('errors.saving'), 'error');
        }
    }
    
    async function deleteSubscription(subId) {
        const sub = state.subscriptions?.find(s => s.id === subId);
        
        $('#confirm-title').textContent = t('subscription.deleteTitle');
        $('#confirm-message').textContent = t('subscription.deleteMessage').replace('{name}', sub?.name || subId);
        
        const okBtn = $('#confirm-ok');
        const cancelBtn = $('#confirm-cancel');
        
        okBtn.textContent = t('vpn.delete');
        cancelBtn.textContent = t('dialog.cancel');
        
        showModal(elements.confirmModal);
        
        const cleanup = () => {
            okBtn.removeEventListener('click', handler);
            cancelBtn.removeEventListener('click', cancelHandler);
            hideModal(elements.confirmModal);
        };
        
        const handler = async () => {
            try {
                await api(`/subscriptions.cgi/${subId}`, { method: 'DELETE' });
                showToast(t('success.subscriptionDeleted'), 'success');
                cleanup();
                loadConfigs();
                loadSubscriptions();
            } catch (err) {
                showToast(t(err.message) || t('errors.deleting'), 'error');
                cleanup();
            }
        };
        
        const cancelHandler = () => {
            cleanup();
        };
        
        okBtn.addEventListener('click', handler);
        cancelBtn.addEventListener('click', cancelHandler);
    }

    async function deleteConfig(id) {
        const config = state.configs.find(c => c.id === id);
        
        $('#confirm-title').textContent = t('config.deleteTitle');
        $('#confirm-message').textContent = t('config.deleteMessage').replace('{name}', config?.name || id);
        
        const okBtn = $('#confirm-ok');
        const cancelBtn = $('#confirm-cancel');
        
        okBtn.textContent = t('vpn.delete');
        cancelBtn.textContent = t('dialog.cancel');
        
        showModal(elements.confirmModal);
        
        const handler = async () => {
            okBtn.removeEventListener('click', handler);
            cancelBtn.removeEventListener('click', cancelHandler);
            
            try {
                await api(`/vpn.cgi/${id}`, { method: 'DELETE' });
                showToast(t('success.configDeleted'), 'success');
                hideModal(elements.confirmModal);
                loadConfigs();
                loadStatus();
            } catch (error) {
                showToast(t(error.message) || error.message, 'error');
            }
        };
        
        const cancelHandler = () => {
            okBtn.removeEventListener('click', handler);
            cancelBtn.removeEventListener('click', cancelHandler);
            hideModal(elements.confirmModal);
        };
        
        okBtn.addEventListener('click', handler);
        cancelBtn.addEventListener('click', cancelHandler);
    }

    // ============================================
    // List sets (B1): lists for Direct primary / VPN primary
    // ============================================

    // Add listset parameter for the Russia set; World sends nothing extra
    function withListSet(url, listSet = state.listSet) {
        if (listSet !== 'russia') return url;
        return url + (url.includes('?') ? '&' : '?') + 'listset=russia';
    }

    function otherListMode(mode) {
        return mode === 'split' ? 'vpnprimary' : 'split';
    }

    function otherListSet(listSet) {
        return listSet === 'world' ? 'russia' : 'world';
    }

    function listModeName(mode) {
        return t(mode === 'split' ? 'lists.modeSplit' : 'lists.modeVpnPrimary');
    }

    // Mode tabs, rule, list selector and networks on both tabs
    function updateListModeUI() {
        const mode = state.listMode;
        const other = otherListMode(mode);
        const ruleKey = mode === 'split' ? 'lists.ruleSplit' : 'lists.ruleVpnPrimary';
        const modeKey = mode === 'split' ? 'Split' : 'VpnPrimary';
        ['domains', 'subnets'].forEach(tab => {
            $$(`#tab-${tab} .list-mode-tab`).forEach(btn => {
                const active = btn.dataset.listMode === mode;
                btn.classList.toggle('active', active);
                btn.setAttribute('aria-selected', active ? 'true' : 'false');
            });
            const panel = $(`#list-mode-panel-${tab}`);
            if (panel) panel.dataset.mode = mode;
            const rule = $(`#list-mode-rule-${tab}`);
            const aboutSubnets = tab === 'subnets' || (state.currentDomainsSubtab || '').startsWith('subnets-');
            if (rule) rule.innerHTML = t(aboutSubnets ? `${ruleKey}Subnets` : ruleKey);
            // Sub-tab descriptions follow the mode: in VPN primary the list goes direct
            ['tcpudp', 'udponly'].forEach(type => {
                const desc = $(`#${tab}-desc-${type}`);
                const typeKey = type === 'tcpudp' ? 'TcpUdp' : 'UdpOnly';
                if (desc) desc.textContent = t(`lists.desc${modeKey}${typeKey}${tab === 'subnets' ? 'Subnets' : ''}`);
            });
            const select = $(`#list-binding-select-${tab}`);
            if (select) select.value = listBinding[mode];
            const hint = $(`#list-other-hint-${tab}`);
            if (hint) hint.textContent = t('lists.otherModeHint', { mode: listModeName(other), list: LIST_SET_NAMES[listBinding[other]] });
        });
        renderListModeSegments();
    }

    // Networks and their modes from segments.cgi (null: not loaded)
    let listModeSegments = null;

    async function loadListModeSegments() {
        try {
            const response = await api('/segments.cgi');
            // Same order and names as the routing tile on the main page
            const segments = [...(response.segments || [])].sort((a, b) => {
                if (a.bridge === 'br0') return -1;
                if (b.bridge === 'br0') return 1;
                return a.index - b.index;
            }).map(seg => ({ name: seg.description || seg.name || seg.bridge, policy: seg.policy }));
            if (response.vpn_server) {
                segments.push({ isVpnServer: true, policy: response.vpn_server.policy || 'split' });
            }
            listModeSegments = segments;
        } catch (error) {
            console.error('Failed to load segments for lists:', error);
            listModeSegments = null;
        }
        renderListModeSegments();
    }

    function renderListModeSegments() {
        ['domains', 'subnets'].forEach(tab => {
            const box = $(`#list-mode-nets-${tab}`);
            if (!box) return;
            if (!listModeSegments) {
                box.textContent = '—';
                return;
            }
            const names = listModeSegments
                .filter(seg => seg.policy === state.listMode)
                .map(seg => seg.isVpnServer ? t('tab.server') : seg.name);
            box.innerHTML = names.length
                ? names.map(name => `<span class="list-mode-chip">${escapeHtml(name)}</span>`).join('')
                : `<span class="list-mode-empty">${t('lists.noSegmentsInMode')}</span>`;
        });
    }

    function listsHaveUnsavedChanges() {
        if (state.currentTab === 'domains') {
            return (elements.domainsEditorTcpUdp && elements.domainsEditorTcpUdp.value !== state.domainsTcpUdpOriginal) ||
                (elements.domainsEditorUdpOnly && elements.domainsEditorUdpOnly.value !== state.domainsUdpOnlyOriginal) ||
                (elements.subnetsEditorTcpUdp && elements.subnetsEditorTcpUdp.value !== state.subnetsTcpUdpOriginal) ||
                (elements.subnetsEditorUdpOnly && elements.subnetsEditorUdpOnly.value !== state.subnetsUdpOnlyOriginal);
        }
        if (state.currentTab === 'subnets') {
            return (elements.subnetsEditorTcpUdp && elements.subnetsEditorTcpUdp.value !== state.subnetsTcpUdpOriginal) ||
                (elements.subnetsEditorUdpOnly && elements.subnetsEditorUdpOnly.value !== state.subnetsUdpOnlyOriginal);
        }
        return false;
    }

    // Point the editors at a list set; reload the open tab when the set changes
    function showListSet(listSet) {
        const changed = listSet !== state.listSet;
        state.listSet = listSet;
        updateListModeUI();
        if (!changed) return;
        hideListOverlapWarnings();

        // The other tab reloads its lists when opened
        if (state.currentTab === 'domains') { loadDomains(); loadSubnets(); if (state.currentDomainsSubtab === 'list-table') loadListTable(); }
        else if (state.currentTab === 'subnets') loadSubnets();
    }

    function switchListMode(mode) {
        if (!LIST_MODES.includes(mode) || mode === state.listMode) return;
        const listSet = listBinding[mode];
        if (listSet !== state.listSet && listsHaveUnsavedChanges() && !confirm(t('lists.unsavedSwitchConfirm'))) return;

        state.listMode = mode;
        try { localStorage.setItem(LIST_MODE_STORAGE_KEY, mode); } catch (_) {}
        showListSet(listSet);
    }

    // Opening Domains or Subnets: the binding decides which set is loaded
    async function openListsTab(tab) {
        hideListOverlapWarnings();
        loadListModeSegments();
        await loadListBinding();
        if (state.currentTab !== tab) return;

        state.listSet = listBinding[state.listMode];
        updateListModeUI();
        // B25: domains and subnets share one tab
        if (tab === 'domains') { loadDomains(); loadSubnets(); if (state.currentDomainsSubtab === 'list-table') loadListTable(); }
        else loadSubnets();
    }

    async function loadListBinding() {
        try {
            const data = await api('/settings.cgi');
            const b = data.success && data.data ? data.data.list_binding : null;
            if (b && LIST_SETS.includes(b.split) && LIST_SETS.includes(b.vpnprimary)) {
                listBinding = { split: b.split, vpnprimary: b.vpnprimary };
            }
        } catch (error) {
            console.error('Failed to load list binding:', error);
        }
    }

    // Save a new binding; the list on screen follows the selected mode
    async function saveListBinding(next) {
        if (next[state.listMode] !== state.listSet && listsHaveUnsavedChanges() && !confirm(t('lists.unsavedSwitchConfirm'))) {
            updateListModeUI(); // put the select back
            return;
        }
        const controls = $$('.list-binding-select, .list-swap-btn');
        controls.forEach(c => { c.disabled = true; });

        try {
            const data = await api('/settings.cgi/list-binding', {
                method: 'POST',
                body: JSON.stringify(next)
            });
            if (data.success === false) {
                throw new Error(data.error || 'errors.listBindingFailed');
            }
            listBinding = next;
            showToast(t('success.listBindingSaved'), 'success');
        } catch (error) {
            showToast(t(error.message) || t('errors.listBindingFailed'), 'error');
        } finally {
            controls.forEach(c => { c.disabled = false; });
            // On error the binding is unchanged and the select goes back
            showListSet(listBinding[state.listMode]);
        }
    }

    function handleListBindingChange(e) {
        const value = e.target.value;
        if (!LIST_SETS.includes(value)) return;
        // The two modes must use different sets: the other mode gets the other one
        const mode = state.listMode;
        const next = { [mode]: value, [otherListMode(mode)]: otherListSet(value) };
        if (next.split === listBinding.split) return;
        saveListBinding(next);
    }

    function swapListBinding() {
        const message = t('lists.swapConfirm', {
            toVpnPrimary: LIST_SET_NAMES[listBinding.split],
            toSplit: LIST_SET_NAMES[listBinding.vpnprimary]
        });
        if (!confirm(message)) return;
        saveListBinding({ split: listBinding.vpnprimary, vpnprimary: listBinding.split });
    }

    // Main page, routing tile ("Home networks"): open it and scroll there
    function goToSegments() {
        switchTab('vpn');
        const tile = $('#routing-tile');
        if (!tile || tile.classList.contains('hidden')) return;
        if (multiOn()) { homePeekNets = true; homeLayout(); }
        else if (!tile.classList.contains('expanded')) toggleRoutingTile();
        tile.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Entries of a list for comparison: no comments, no "*." prefix, lower-case
    function listEntries(content) {
        return content.split('\n')
            .map(line => line.replace(/#.*/, '').trim().toLowerCase().replace(/^\*\./, ''))
            .filter(Boolean);
    }

    function hideListOverlapWarnings() {
        $$('.list-overlap-warning').forEach(el => {
            el.classList.add('hidden');
            el.innerHTML = '';
        });
    }

    // After a save: warn about entries that are also in the other set's list of the same type
    async function checkListOverlap(kind, type, content, listSet) {
        const warning = $(`#${kind}-overlap-${type}`);
        if (!warning) return;
        try {
            const data = await api(withListSet(`/${kind}.cgi?type=${type}`, otherListSet(listSet)));
            if (!data.success || !data.data || listSet !== state.listSet) return;
            const other = new Set(listEntries(data.data.content?.replace(/\\n/g, '\n') || ''));
            const common = [...new Set(listEntries(content))].filter(entry => other.has(entry));
            if (common.length === 0) return;

            let items = common.slice(0, 5).map(entry => `<strong>${escapeHtml(entry)}</strong>`).join(', ');
            if (common.length > 5) items += ' ' + t('lists.overlapMore', { n: common.length - 5 });
            const key = common.length > 1 ? 'lists.overlapWarning'
                : (kind === 'subnets' ? 'lists.overlapWarningSubnetOne' : 'lists.overlapWarningOne');
            warning.innerHTML = t(key, { items });
            warning.classList.remove('hidden');
        } catch (error) {
            console.error('Failed to check list overlap:', error);
        }
    }

    // ============================================
    // Domains (TCP+UDP and UDP-only)
    // ============================================
    
    // Domain subtab switching
    function switchDomainsSubtab(subtabName) {
        state.currentDomainsSubtab = subtabName;
        if (subtabName.startsWith('subnets-')) state.currentSubnetsSubtab = subtabName;
        
        elements.subtabs.forEach(tab => {
            tab.classList.toggle('active', tab.dataset.subtab === subtabName);
        });
        
        elements.subtabContents.forEach(content => {
            content.classList.toggle('hidden', content.id !== `subtab-${subtabName}`);
            content.classList.toggle('active', content.id === `subtab-${subtabName}`);
        });
        updateListModeUI(); // the rule text says "sites" or "addresses"
        // DNS via Google is not a routing list: the mode rows above do not apply to it
        $('#list-mode-panel-domains')?.classList.toggle('dns-pinned-open', subtabName === 'dns-pinned');
        $('#list-mode-panel-domains')?.classList.toggle('table-open', subtabName === 'list-table');
        if (subtabName === 'dns-pinned') loadDnsPinned();
        if (subtabName === 'list-table') loadListTable();
    }

    // ============================================
    // B44: the lists as one table (listtable.cgi)
    // ============================================
    const lt = {
        entries: [], set: null, loading: false,
        filters: new Set(), query: '', // keys of LT_FILTERS: an entry passes all of them
        sort: 'name',          // name | way, '-' in front — backwards
        flat: false,           // B81: one list instead of the groups
        more: {},              // rows shown beyond the first ones, per group ('' — the one list)
        sel: new Set(), lastKey: null, order: [], pollTimer: null,
        open: {},              // B68: per list set, the keys of the groups the user opened
        foldTmp: new Set(), filterSig: '',   // groups closed by hand while a search or a filter is on
        via: {}, servers: [], groupMode: 'single', groups: {}
    };
    const ltKey = e => e.v + '|' + e.proto;

    async function loadListTable(quiet) {
        const set = state.listSet;
        if (!quiet) { const b = $('#lt-body'); if (b && !lt.entries.length) b.innerHTML = `<tr><td colspan="4" class="lt-empty">${t('lt.loading')}</td></tr>`; }
        try {
            const data = await api('/listtable.cgi?set=' + encodeURIComponent(set));
            if (set !== state.listSet || !data.success) return;
            if (lt.set !== set) { lt.sel.clear(); lt.lastKey = null; }
            lt.set = set;
            lt.entries = data.data.entries || [];
            lt.via = data.data.via || {};
            lt.groups = data.data.groups || {};
            lt.servers = data.data.servers || [];
            lt.groupMode = data.data.group_mode || 'single';
            lt.mode = data.data.mode || {};
            lt.notes = data.data.notes || {};
            lt.tol = data.data.tolerance || {};
            lt.defTol = data.data.default_tolerance || 150;
            lt.entries.forEach(e => { e.via = lt.via[e.v] || ''; e.mode = lt.mode[e.v] || 'fallback'; e.note = lt.notes[e.v] || ''; });
            $('#lt-cloud-note')?.classList.toggle('hidden', data.data.cloud_active !== false);
            ltStatus(data.data.applying ? t('lt.applying') : '');
            if (data.data.applying) ltPoll();
            renderListTable();
            ltGotoShow();
            // the note above the table names the server in use: known once the servers are
            if (!quiet) loadMultiState().then(ltLead);
        } catch (e) {
            ltStatus(e.message, true);
        }
    }

    function ltStatus(text, error) {
        const el = $('#lt-status');
        if (!el) return;
        el.textContent = text || '';
        el.classList.toggle('error', !!error);
    }

    // while the router applies, ask every 2 s; say "Applied" once
    function ltPoll() {
        clearTimeout(lt.pollTimer);
        lt.pollTimer = setTimeout(async () => {
            try {
                const data = await api('/listtable.cgi?set=' + encodeURIComponent(state.listSet));
                if (data.success && data.data.applying) { ltPoll(); return; }
                ltStatus(t('lt.applied'));
                setTimeout(() => { if ($('#lt-status')?.textContent === t('lt.applied')) ltStatus(''); }, 3000);
            } catch (_) { ltPoll(); }
        }, 2000);
    }

    const LT_FILTERS = {
        mine: { name: 'lt.mine', test: e => e.src !== 'cloud' },
        cloud: { name: 'lt.cloud', test: e => e.src !== 'mine' },
        domain: { name: 'lt.onlyDomains', test: e => e.kind === 'domain' },
        subnet: { name: 'lt.onlySubnets', test: e => e.kind === 'subnet' },
        // rare: no such button while there is nothing of the kind
        off: { name: 'lt.offOnly', test: e => !e.on, rare: true },
        own: { name: 'lt.ownOnly', test: e => !!e.via && ltViaAllowed(), rare: true }
    };
    // The one way to the screen: entries → filters → order → view (renderListTable: groups or one list)
    const ltVisible = () => lt.entries.filter(ltMatcher(lt.filters)).sort(ltSorter());
    // domains first, then address ranges, by name; by connection — the unused ones, which go nowhere, last
    function ltSorter() {
        const dir = lt.sort.startsWith('-') ? -1 : 1, cmp = (a, b) => a < b ? -1 : a > b ? 1 : 0, text = new Map();
        const byName = (a, b) => cmp(a.kind, b.kind) || cmp(a.v, b.v);
        if (!lt.sort.endsWith('way')) return (a, b) => cmp(a.kind, b.kind) || dir * cmp(a.v, b.v);
        lt.entries.forEach(e => { if (!text.has(e.via)) text.set(e.via, ltWayText(e.via, e.mode)); });
        return (a, b) => cmp(!a.on, !b.on) || dir * text.get(a.via).localeCompare(text.get(b.via)) || byName(a, b);
    }
    function ltMatcher(filters) {
        const q = lt.query.trim().toLowerCase(), on = [...filters].map(k => LT_FILTERS[k].test), pass = e => on.every(f => f(e));
        // a country finds the sites sent through its servers. Only a country, from its first four
        // letters: servers are called "YouTube" or "GPT" too, and a search for a site is about sites
        const land = q.length < 4 ? null : new Set(lt.servers.filter(s => flagCodes(s.name).some(cc => landWords(cc).some(w => w.startsWith(q)))).map(s => s.id));
        const there = e => !!land?.size && ltViaAllowed() && ltViaIds(e.via).some(id => land.has(id));
        return e => pass(e) && (!q || [e.v, e.group, e.note, ltGroupOf(e).name].some(x => (x || '').toLowerCase().includes(q)) || there(e));
    }
    // "Mine + Not used + “abc”"
    const ltWhat = () => [...Object.keys(LT_FILTERS).filter(k => lt.filters.has(k)).map(k => t(LT_FILTERS[k].name)), ...(lt.query.trim() ? [`«${lt.query.trim()}»`] : [])].join(' + ');
    function ltShowAll() {
        lt.query = ''; lt.filters.clear();
        const s = $('#lt-search'); if (s) s.value = '';
    }

    // "Connection" applies to the VPN lists (World set); the Russia set goes direct
    const ltViaAllowed = () => state.listSet !== 'russia';
    const ltServerLabel = s => s.sub ? `${s.name} · ${s.sub}` : s.name;
    // "p:id1,id2" — the same servers by priority, the order is the choice itself (B65)
    const ltIsPrio = via => !!via && via.startsWith('p:');
    const ltViaIds = via => !via || via.startsWith('g:') ? [] : (ltIsPrio(via) ? via.slice(2) : via).split(',').filter(Boolean);
    // known: at least one of the chosen servers still exists (the rest are skipped by the router)
    const ltViaKnown = id => !id || (id.startsWith('g:') ? (Object.prototype.hasOwnProperty.call(lt.groups, id.slice(2)) && lt.groups[id.slice(2)]) || [] : ltViaIds(id))
        .some(i => lt.servers.some(x => x.id === i));
    // what a choice with no server left does: automatic; with "never the shared server" it
    // stays closed (the router refuses the connections instead of leaking them)
    const ltGoneText = mode => t(mode === 'strict' ? 'lt.viaGoneClosed' : 'lt.viaGone');
    // What a connection is, in words. full: every server by name (the selection bar), else short
    function ltWayText(via, mode, full) {
        if (!via) return t('way.' + wayMode());
        if (!ltViaKnown(via)) return ltGoneText(mode);
        if (via.startsWith('g:')) return '◆ ' + via.slice(2);
        const ids = ltViaIds(via), names = ids.map(i => lt.servers.find(s => s.id === i)).filter(Boolean).map(s => srvTitle(s.name));
        const gone = ids.length - names.length, n = names.length;
        // a server the subscription dropped is just left out; the rest still carry the entry
        const text = n === 1 ? names[0]
            : ltIsPrio(via) ? t(n === 2 ? 'way.then' : full ? 'way.thenMore' : 'way.thenShort', { a: names[0], b: names[1], n: n - 2 })
            : t('way.fastestOf', { n }) + (full ? ': ' + names.join(', ') : '');
        return text + (gone ? ' ' + t('lt.viaSomeGone', { n: gone }) : '');
    }
    // what the common way does for entries with servers of their own; '' — a plain backup
    const ltRoleText = (via, mode) => !via || mode === 'fallback' || !ltViaKnown(via) ? ''
        : mode === 'strict' ? t(ltViaIds(via).length === 1 ? 'way.strictOne' : 'way.strict') : t('way.equal_' + wayMode());

    // The connection of the chosen entries (B68): the common way, or servers of their own —
    // in an order (B65) or the fastest of them — and what the common way does for them then.
    // The entries may go differently now. Then nothing is ticked for the user, and what is not
    // chosen stays with every entry as it is; only what really changes is written.
    // own: null — not chosen yet, 'keep' — every entry keeps its servers, false — the common
    // way, true — servers of their own. role: fallback | strict | equal | 'keep'. cur: the
    // servers all of them have now (null — they differ), touched: the user changed that set.
    // order: ticked ids in the order of priority; items: every server with its flags and search
    // text, worked out once per opening (300 servers, a filter on every key press)
    const ltm = { entries: [], own: null, cur: null, touched: false, order: [], prio: true, role: 'fallback', roles: 1, ms: '', query: '', flag: '', items: [], all: false, more: 0 };
    const LTM_FIRST = 5, LTM_FOUND = 8;

    function ltmRenderFlags() {
        const count = new Map();
        let none = 0;
        ltm.items.forEach(i => { if (!i.flags.length) none++; i.flags.forEach(f => count.set(f, (count.get(f) || 0) + 1)); });
        const list = [...count].map(([cc, n]) => ({ cc, n, name: countryName(cc) })).sort((a, b) => a.name.localeCompare(b.name));
        const sel = $('#lt-multi-flag');
        if (!sel) return;
        sel.innerHTML = `<option value="">${escapeHtml(t('lt.flagAll'))} (${ltm.items.length})</option>`
            + list.map(f => `<option value="${f.cc}">${flagEmoji(f.cc)} ${escapeHtml(f.name)} (${f.n})</option>`).join('')
            + (none ? `<option value="-">${escapeHtml(t('lt.flagNone'))} (${none})</option>` : '');
        sel.value = ltm.flag;
    }

    const ltmText = s => `<span class="ltm-text"><span class="ltm-name">${escapeHtml(srvTitle(s.name))}${isForSites(s.id) ? `<span class="ltm-tag">${escapeHtml(t('role.reservedShort'))}</span>` : ''}</span><span class="ltm-sub">${escapeHtml([s.sub, serverKind(s), srvStateText(srvState(s.id))].filter(Boolean).join(' · '))}</span></span>`;

    // the ticked servers as the router stores them; a set nobody touched stays as it is written
    // (with servers a subscription has dropped, and the named groups of 3.1.0–3.1.2)
    const ltmVia = () => ltm.cur && !ltm.touched ? ltm.cur : ltm.prio && ltm.order.length > 1 ? 'p:' + ltm.order.join(',') : [...ltm.order].sort().join(',');
    // what an entry would have after "Save"
    function ltmNext(e) {
        const via = ltm.own === false ? '' : ltm.own === true ? ltmVia() : e.via || '';
        return { via, mode: !via ? 'fallback' : ltm.role !== 'keep' ? ltm.role : e.via ? e.mode : 'fallback' };
    }
    const ltmMs = () => ltm.own === true && ltm.order.length > 1 && !ltm.prio;
    function ltmChanged() {
        if (ltm.own === null || (ltm.own === true && !ltmVia())) return [];
        // the threshold belongs to the set of servers, not to an entry
        if (ltmMs() && ltm.ms !== String(lt.tol[ltmVia()] || '')) return ltm.entries;
        return ltm.entries.filter(e => { const n = ltmNext(e); return n.via !== (e.via || '') || n.mode !== (e.via ? e.mode : 'fallback'); });
    }

    // the ways a set of entries goes now, the biggest first
    function ltWays(entries) {
        const kinds = new Map();
        entries.forEach(e => { const k = ltWayKey(e); if (!kinds.has(k)) kinds.set(k, []); kinds.get(k).push(e); });
        return [...kinds.values()].sort((a, b) => b.length - a.length);
    }
    const ltWaysHtml = (list, most) => `<ul>${list.slice(0, most).map(x => {
        const role = ltRoleText(x[0].via, x[0].mode), off = x.filter(e => !e.on).length;
        return `<li>${escapeHtml(tn('lt.n', x.length))}: <strong>${escapeHtml(ltWayText(x[0].via, x[0].mode, true))}</strong>${escapeHtml((role ? ', ' + role : '') + (off ? ` (${t('lt.offN', { n: off })})` : ''))}</li>`;
    }).join('')}${list.length > most ? `<li>${escapeHtml(t('lt.barOther', { n: list.length - most }))}</li>` : ''}</ul>`;

    // one of several cards, a real radio button inside
    const ltmCard = (name, value, on, title, text) => `<label class="ltm-card ${on ? 'on' : ''}"><input type="radio" name="${name}" value="${value}" ${on ? 'checked' : ''}><span>${escapeHtml(title)}<small>${escapeHtml(text)}</small></span></label>`;

    function ltmRender() {
        const m = wayMode(), now = wayNow(), several = ltm.order.length > 1;
        const way = $('#lt-multi-main');
        if (way) way.innerHTML = ltmCard('ltm-own', '0', ltm.own === false, t('dlg.main_' + m), t('dlg.mainHint') + (now ? ' ' + t('dlg.now', { name: now }) : ''))
            + ltmCard('ltm-own', '1', ltm.own === true, t('dlg.own'), t('dlg.ownHint'))
            + (ltm.cur === null ? ltmCard('ltm-own', 'keep', ltm.own === 'keep', t('dlg.keepServers'), t('dlg.keepServersHint')) : '');
        $('#lt-multi-own')?.classList.toggle('hidden', ltm.own !== true && ltm.own !== 'keep');
        $('#lt-multi-servers')?.classList.toggle('hidden', ltm.own !== true);
        // the button waits until there is something to write; taking away a ban on the main
        // server is said before, not after
        const changed = ltmChanged(), lifted = changed.filter(e => e.via && e.mode === 'strict' && ltmNext(e).mode !== 'strict').length;
        const save = $('#lt-multi-save'); if (save) save.disabled = !changed.length;
        const warn = $('#lt-multi-lift');
        if (warn) { warn.classList.toggle('hidden', !lifted); warn.textContent = lifted ? t('dlg.lift_' + m, { n: tn('lt.n', lifted) }) : ''; }
        if (ltm.own !== true && ltm.own !== 'keep') return;
        // the order and the speed mean nothing for one server
        $('#lt-multi-way')?.classList.toggle('hidden', !several);
        $$('#lt-multi-way [data-way]').forEach(b => {
            const on = (b.dataset.way === 'prio') === ltm.prio;
            b.classList.toggle('active', on);
            b.setAttribute('aria-checked', String(on));
        });
        const hint = $('#lt-multi-hint');
        if (hint) hint.textContent = !ltm.order.length ? t('dlg.noneHint') : t(!several ? 'dlg.oneHint' : ltm.prio ? 'lt.wayPrioHint' : 'lt.wayFastestHint');
        // the threshold is about speed: an order of priority does not use it
        $('#lt-multi-tol')?.closest('label')?.classList.toggle('hidden', !several || ltm.prio);
        const prio = ltm.own === true && several && ltm.prio;
        const role = $('#lt-multi-role');
        if (role) role.innerHTML = `<h4>${escapeHtml(t('dlg.role_' + m))}</h4>`
            + ['fallback', 'strict', 'equal'].map(r => ltmCard('ltm-role', r, ltm.role === r, t('lt.mode_' + r),
                r === 'equal' ? t(`dlg.${prio ? 'equalPrio' : 'equal'}_${m}`) : r === 'strict' ? t('dlg.strict') : t('dlg.fallback_' + m))).join('')
            // the entries differ in this: leaving it so is a choice too, and the first one
            + (ltm.roles > 1 ? ltmCard('ltm-role', 'keep', ltm.role === 'keep', t('dlg.keepRole'), t('dlg.keepRoleHint')) : '');
    }

    // the ticked servers: always all of them, whatever the search and the country say
    function ltmRenderPicked() {
        const box = $('#lt-multi-picked');
        if (!box) return;
        const prio = ltm.prio && ltm.order.length > 1, last = ltm.order.length - 1;
        const shown = ltm.all || ltm.order.length <= LTM_FIRST + 1 ? ltm.order : ltm.order.slice(0, LTM_FIRST);
        const move = (id, by, word, off) => `<button type="button" class="ltm-move" data-move="${by}" data-id="${escapeHtml(id)}" aria-label="${escapeHtml(t(word))}" title="${escapeHtml(t(word))}" ${off ? 'disabled' : ''}>${by < 0 ? '▲' : '▼'}</button>`;
        box.innerHTML = `<h4>${escapeHtml(t('dlg.picked', { n: ltm.order.length }))}</h4>`
            + shown.map((id, i) => {
                const it = ltm.items.find(x => x.s.id === id);
                return `<div class="ltm-item picked"><label><input type="checkbox" value="${escapeHtml(id)}" checked>
                    ${prio ? `<span class="ltm-num">${i + 1}</span>` : ''}${ltmText(it.s)}</label>
                    ${prio ? move(id, -1, 'lt.moveUp', i === 0) + move(id, 1, 'lt.moveDown', i === last) : ''}</div>`;
            }).join('')
            + (shown.length < ltm.order.length ? `<button type="button" class="lt-link" data-ltm-all>${escapeHtml(t('more', { n: ltm.order.length - shown.length }))}</button>` : '');
        ltmRender();
    }

    function ltmRenderFound() {
        const box = $('#lt-multi-list');
        if (!box) return;
        const q = ltm.query.trim().toLowerCase();
        const found = ltm.items.filter(i => !ltm.order.includes(i.s.id)
            && (!q || i.text.includes(q))
            && (!ltm.flag || (ltm.flag === '-' ? !i.flags.length : i.flags.includes(ltm.flag)))).map(i => i.s);
        // the servers kept for sites come first and are never cut (owner, 26.10)
        const sites = found.filter(s => isForSites(s.id)), rest = found.filter(s => !isForSites(s.id));
        const shown = rest.slice(0, LTM_FOUND + ltm.more);
        const item = s => `<label class="ltm-item"><input type="checkbox" value="${escapeHtml(s.id)}">${ltmText(s)}</label>`;
        box.innerHTML = (sites.length ? `<h4>${escapeHtml(t('role.sep'))}</h4>${sites.map(item).join('')}${rest.length ? `<h4>${escapeHtml(t('dlg.others'))}</h4>` : ''}` : '')
            + shown.map(item).join('')
            + (shown.length < rest.length ? `<button type="button" class="lt-link" data-ltm-more>${escapeHtml(t('more', { n: rest.length - shown.length }))}</button>` : '')
            || `<div class="lt-empty">${escapeHtml(t('lt.empty'))}</div>`;
    }

    function ltmToggle(id, on) {
        ltm.order = ltm.order.filter(x => x !== id);
        if (on) ltm.order.push(id);
        ltm.touched = true;
        ltmRenderPicked();
        ltmRenderFound();
    }

    function ltmMove(id, by) {
        const i = ltm.order.indexOf(id), j = i + by;
        if (i < 0 || j < 0 || j >= ltm.order.length) return;
        [ltm.order[i], ltm.order[j]] = [ltm.order[j], ltm.order[i]];
        ltm.touched = true;
        ltmRenderPicked();
        // keep the finger (and the keyboard) on the same server; at the end of the list the
        // button is disabled, so the opposite one takes the focus
        const btns = [...$$('#lt-multi-picked .ltm-move')].filter(b => b.dataset.id === id);
        (btns.find(b => b.dataset.move === String(by) && !b.disabled) || btns.find(b => !b.disabled))?.focus();
    }

    // name: how the window calls the entries ("ChatGPT, 14 entries")
    function ltOpenMulti(entries, name) {
        ltm.entries = entries;
        const all = key => new Set(entries.map(key)), vias = all(e => e.via || '');
        ltm.cur = vias.size === 1 ? [...vias][0] : null;
        ltm.touched = false;
        ltm.items = lt.servers.map(s => ({ s, flags: flagCodes(s.name), text: (srvWords(s.name) + ' ' + (s.sub || '')).toLowerCase() }));
        // (a named group of 3.1.0–3.1.2 opens as the fastest of its servers)
        const cur = ltm.cur || '';
        ltm.order = (cur.startsWith('g:') ? lt.groups[cur.slice(2)] || [] : ltViaIds(cur)).filter(id => lt.servers.some(s => s.id === id));
        ltm.own = ltm.cur === null ? null : !!cur;
        ltm.prio = !cur || ltm.order.length < 2 || ltIsPrio(cur);
        // the role is a thing of its own: known when the entries with servers agree about it
        const roles = new Set(entries.filter(e => e.via).map(e => e.mode));
        ltm.roles = roles.size;
        ltm.role = roles.size > 1 ? 'keep' : [...roles][0] || 'fallback';
        ltm.ms = cur && lt.tol[cur] ? String(lt.tol[cur]) : '';
        ltm.query = ''; ltm.flag = ''; ltm.all = false; ltm.more = 0;
        const search = $('#lt-multi-search'); if (search) search.value = '';
        const title = $('#lt-multi-for'); if (title) title.textContent = t('dlg.how', { name });
        const ways = ltWays(entries), diff = $('#lt-multi-now');
        if (diff) { diff.classList.toggle('hidden', ways.length < 2); diff.innerHTML = ways.length < 2 ? '' : escapeHtml(t('dlg.differ')) + ltWaysHtml(ways, 6); }
        const tsel = $('#lt-multi-tol');
        if (tsel) {
            tsel.innerHTML = `<option value="">${escapeHtml(t('lt.tolCommon', { ms: lt.defTol }))}</option>`
                + Array.from({ length: 20 }, (_, i) => (i + 1) * 50).map(n => `<option value="${n}">${n} ${t('multi.tolAfter')}</option>`).join('');
            tsel.value = ltm.ms;
        }
        ltmRenderFlags();
        ltmRenderPicked();
        ltmRenderFound();
        showModal($('#lt-multi-modal'));
        // who answers now: asked for when the window opens, put in when it comes
        const before = ltm.entries;
        loadMultiState().then(() => {
            if (ltm.entries === before && !$('#lt-multi-modal')?.classList.contains('hidden')) { ltmRenderPicked(); ltmRenderFound(); }
        });
    }

    async function ltSaveMulti() {
        const changed = ltmChanged();
        if (!changed.length) return;
        hideModal($('#lt-multi-modal'));
        const values = list => [...new Set(list.map(e => e.v))];
        let action = 'via', body;
        if (ltm.own === 'keep' || (ltm.own === true && ltm.cur && ltmVia() === ltm.cur && !ltmMs())) {
            // only the role: the servers are not written, each entry keeps its own
            action = 'mode';
            body = { values: values(changed), mode: ltm.role };
        } else {
            const server = ltm.own ? ltmVia() : '';
            body = { values: values(changed), server, mode: ltm.own ? ltm.role : 'fallback' };
            // the set's own switch threshold (B47); null — the common one
            if (ltmMs()) {
                body.ms = ltm.ms ? parseInt(ltm.ms, 10) : null;
                if (body.ms) lt.tol[server] = body.ms; else delete lt.tol[server];
            }
        }
        // (all of them are worked out before the first one is changed)
        changed.map(e => [e, ltmNext(e)]).forEach(([e, n]) => {
            e.via = n.via; lt.via[e.v] = n.via;
            e.mode = n.mode; if (n.mode === 'fallback') delete lt.mode[e.v]; else lt.mode[e.v] = n.mode;
        });
        ltClearSel(ltm.entries);
        try { await ltPost(action, body); } catch (e) { ltErr(e); loadListTable(true); }
    }

    function initLtDialog() {
        $('#lt-multi-save')?.addEventListener('click', ltSaveMulti);
        $('#lt-multi-search')?.addEventListener('input', e => { ltm.query = e.target.value; ltm.more = 0; ltmRenderFound(); });
        $('#lt-multi-flag')?.addEventListener('change', e => { ltm.flag = e.target.value; ltm.more = 0; ltmRenderFound(); });
        $('#lt-multi-tol')?.addEventListener('change', e => { ltm.ms = e.target.value; ltmRender(); });
        $$('#lt-multi-way [data-way]').forEach(b => b.addEventListener('click', () => { ltm.prio = b.dataset.way === 'prio'; ltm.touched = true; ltmRenderPicked(); }));
        $('#lt-multi-modal')?.addEventListener('change', e => {
            // (drawn again: the keyboard stays on the button just chosen)
            const again = () => { ltmRender(); document.querySelector(`#lt-multi-modal input[name="${e.target.name}"]:checked`)?.focus({ preventScroll: true }); };
            if (e.target.name === 'ltm-own') { ltm.own = e.target.value === 'keep' ? 'keep' : e.target.value === '1'; again(); }
            else if (e.target.name === 'ltm-role') { ltm.role = e.target.value; again(); }
            else if (e.target.type === 'checkbox') ltmToggle(e.target.value, e.target.checked);
        });
        $('#lt-multi-modal')?.addEventListener('click', e => {
            const b = e.target.closest('.ltm-move');
            if (b) ltmMove(b.dataset.id, parseInt(b.dataset.move, 10));
            else if (e.target.closest('[data-ltm-all]')) { ltm.all = true; ltmRenderPicked(); }
            else if (e.target.closest('[data-ltm-more]')) { ltm.more += 100; ltmRenderFound(); }
        });
    }

    function ltGroupName(e) {
        if (e.group) return e.group;
        return e.src === 'mine' ? t('lt.ownGroup') : t('lt.noGroup');
    }

    // The "Artificial intelligence" section (B65): which subgroup an entry belongs to, '' — none.
    // Cloud entries by the name of their group (domains and subnets alike), own entries — they
    // have no group — by the domain itself.
    const LT_AI = ['claude', 'openai', 'nano', 'other'];
    const LT_AI_OWN = {
        claude: ['anthropic.com', 'claude.ai', 'claude.com', 'claudeusercontent.com'],
        openai: ['openai.com', 'chatgpt.com', 'chat.com', 'sora.com', 'oaistatic.com', 'oaiusercontent.com'],
        nano: ['nanobanana.ai', 'nanabanana.ai'],
        other: ['tavily.com', 'firecrawl.dev', 'perplexity.ai', 'mistral.ai', 'huggingface.co', 'gemini.google.com', 'aistudio.google.com',
            'generativelanguage.googleapis.com', 'notebooklm.google.com', 'labs.google', 'copilot.microsoft.com', 'githubcopilot.com',
            'x.ai', 'grok.com', 'groq.com', 'deepseek.com', 'openrouter.ai', 'cursor.com', 'cursor.sh', 'windsurf.com', 'codeium.com',
            'elevenlabs.io', 'midjourney.com', 'suno.com', 'runwayml.com', 'replicate.com', 'cohere.com', 'poe.com', 'character.ai',
            'higgsfield.ai', 'together.ai', 'fireworks.ai', 'lovable.dev', 'v0.dev', 'stability.ai', 'ideogram.ai', 'recraft.ai',
            'manus.im', 'klingai.com', 'heygen.com', 'krea.ai', 'lmarena.ai', 'cerebras.ai', 'qwen.ai', 'kimi.com', 'moonshot.ai', 'crewai.com']
    };
    function ltAiSub(e) {
        if (e.group) {
            const g = e.group.toLowerCase();
            return /anthropic|claude/.test(g) ? 'claude' : /openai|chatgpt/.test(g) ? 'openai'
                : /nano ?banana/.test(g) ? 'nano' : /(^|[^a-z])ai([^a-z]|$)|gemini/.test(g) ? 'other' : '';
        }
        if (e.kind !== 'domain') return '';
        const v = e.v.toLowerCase();
        return LT_AI.find(k => LT_AI_OWN[k].some(d => v === d || v.endsWith('.' + d))) || '';
    }
    // the group a row stands under: a key for the checkbox and the name on screen
    function ltGroupOf(e) {
        const ai = ltAiSub(e);
        if (ai) return { key: 'ai:' + ai, ai, name: t('lt.ai.' + ai) };
        // the keys go to the browser storage: the two groups of our own are keyed by role, not
        // by their translated names, or a change of the language would forget what is open
        const key = e.group ? 'g:' + e.group : e.src === 'mine' ? 'mine' : 'none';
        return { key, ai: '', name: ltGroupName(e) };
    }

    // ---- B68: collapsing the groups ----
    // Only the OPEN groups are remembered: everything is collapsed the first time, and a group
    // that appears later with a list update starts collapsed too.
    const LT_AI_ALL = 'ai:*', LT_REST = 'rest:*';
    const LT_VIEW_KEY = 'vpn-manager-lt-view', LT_ROWS = 300;
    const LT_OPEN_KEY = 'vpn-manager-lt-open-';
    function ltOpenSet() {
        const set = lt.set || 'world';
        if (!lt.open[set]) {
            let keys = [];
            try { keys = JSON.parse(localStorage.getItem(LT_OPEN_KEY + set)) || []; } catch (_) { /* no storage or a broken value */ }
            lt.open[set] = new Set(Array.isArray(keys) ? keys : []);
        }
        return lt.open[set];
    }
    function ltSaveOpen() {
        // without the storage the state still lives until the page is reloaded
        try { localStorage.setItem(LT_OPEN_KEY + (lt.set || 'world'), JSON.stringify([...ltOpenSet()])); } catch (_) {}
    }
    const ltFiltering = () => !!lt.query.trim() || lt.filters.size > 0;
    // While a search or a filter is on, every group with a match is open. Closing one then is
    // temporary (foldTmp): the remembered state is not touched and returns with the full list.
    const ltIsOpen = key => ltFiltering() ? !lt.foldTmp.has(key) : ltOpenSet().has(key);
    function ltFold(keys, open) {
        if (ltFiltering()) {
            keys.forEach(k => open ? lt.foldTmp.delete(k) : lt.foldTmp.add(k));
        } else {
            const set = ltOpenSet();
            keys.forEach(k => open ? set.add(k) : set.delete(k));
            ltSaveOpen();
        }
        renderListTable();
    }

    // The sections in the order on screen: own entries, AI with its groups, the rest by name.
    // A section has either groups (subs) or only entries (items has them all in both cases).
    function ltSections(rows) {
        const groups = new Map();
        rows.forEach(e => {
            const g = ltGroupOf(e);
            if (!groups.has(g.key)) groups.set(g.key, { ...g, items: [] });
            groups.get(g.key).items.push(e);
        });
        const out = [];
        if (groups.has('mine')) out.push(groups.get('mine'));
        const section = (key, name, subs) => { if (subs.length) out.push({ key, name, items: subs.flatMap(g => g.items), subs }); };
        section(LT_AI_ALL, t('lt.aiSection'), LT_AI.map(k => groups.get('ai:' + k)).filter(Boolean));
        // "without a group" is not a name to look for: it goes last
        section(LT_REST, t('lt.restSection'), [...groups.values()].filter(g => !g.ai && g.key !== 'mine')
            .sort((a, b) => ((a.key === 'none') - (b.key === 'none')) || a.name.localeCompare(b.name)));
        return out;
    }
    const ltSectionKeys = secs => secs.flatMap(s => [s.key, ...(s.subs || []).map(g => g.key)]);
    const ltInGroup = (e, key) => key === LT_AI_ALL ? !!ltAiSub(e) : key === LT_REST ? !ltAiSub(e) && ltGroupOf(e).key !== 'mine' : ltGroupOf(e).key === key;

    // one connection as a key: the servers, and what the common way does for them
    const ltWayKey = e => e.via ? e.via + '|' + e.mode : '';
    // Which way a group goes. A group of the ready-made list has a way of its own when more
    // than half of its used entries share it: new entries take exactly this one
    // (list-overrides.sh inherit counts the same way). Entries that go otherwise are "other".
    // Sections and own entries have no such rule: either all go the same way or it is mixed
    function ltGroupWay(items, isGroup) {
        const used = items.some(e => e.on) ? items.filter(e => e.on) : items;
        const cloud = used.filter(e => e.src !== 'mine'), base = isGroup && cloud.length ? cloud : used;
        const count = new Map();
        base.forEach(e => count.set(ltWayKey(e), (count.get(ltWayKey(e)) || 0) + 1));
        const [key, n] = [...count].sort((a, b) => b[1] - a[1])[0];
        const other = used.filter(e => ltWayKey(e) !== key).length;
        const kinds = new Set(used.map(ltWayKey)).size;
        if (isGroup ? n * 2 > base.length : !other) { const e = base.find(x => ltWayKey(x) === key); return { key, via: e.via, mode: e.mode, other, kinds }; }
        return { key: null, kinds };
    }

    // The heading row of a group. The arrow and the name are one button; the checkbox and the
    // connection are apart. items: what is on screen; whole: the group without the search and
    // the filter — its connection does not depend on them
    function ltHeadHtml(g, cls, way) {
        const picked = g.items.filter(e => lt.sel.has(ltKey(e))).length, all = picked === g.items.length;
        const off = g.items.filter(e => !e.on).length;
        let text, small = [];
        if (way.key === null) {
            text = tn('way.mixed', way.kinds);
            if (cls === 'lt-subgrp' && g.key !== 'none' && g.items.some(e => e.src !== 'mine')) small.push(['', t('way.newMain_' + wayMode())]);
        } else {
            text = ltWayText(way.via, way.mode);
            const role = ltRoleText(way.via, way.mode);
            if (role) small.push(['warn', role]);
            if (way.other) small.push(['', tn('way.except', way.other)]);
        }
        return `<tr class="lt-grp ${cls}" data-g="${escapeHtml(g.key)}"><td class="lt-c-sel"><label class="lt-tick"><input type="checkbox" class="lt-gcb" ${all ? 'checked' : ''} ${picked && !all ? 'data-part="1"' : ''} aria-label="${escapeHtml(t('lt.selectGroup', { name: g.name }))}"></label></td>
            <td class="lt-gh"><button type="button" class="lt-fold" aria-expanded="${ltIsOpen(g.key)}"><span class="lt-fold-arrow" aria-hidden="true"></span><span class="lt-gname">${escapeHtml(g.name)}</span></button><span class="lt-cnt">${tn('lt.n', g.items.length)}${off ? `, <span class="lt-goff">${t('lt.offN', { n: off })}</span>` : ''}</span></td>
            ${ltViaAllowed() ? `<td class="lt-c-via">${ltWayButton(text, small, way.key === null ? 'mixed' : '', g.name)}</td>` : ''}<td class="lt-c-use"></td></tr>`;
    }
    // the connection as a button: it opens the dialog for the row it stands in
    const ltWayButton = (text, small, cls, name) => `<button type="button" class="lt-way ${cls}" aria-label="${escapeHtml(`${name}. ${t('lt.colWay')}: ${[text, ...small.map(x => x[1])].join(', ')}. ${t('lt.change')}`)}"><span>${cls === 'mixed' ? '' : `<span class="lt-thru">${escapeHtml(t('way.through'))}</span>`}${escapeHtml(text)}${small.map(([c, x]) => `<small class="${c}">${escapeHtml(x)}</small>`).join('')}</span></button>`;

    function renderListTable() {
        const body = $('#lt-body');
        if (!body) return;
        const viaOn = ltViaAllowed();
        if (!viaOn) { lt.filters.delete('own'); lt.sort = lt.sort.replace('way', 'name'); }
        const rows = ltVisible();
        // another search or filter: what was closed by hand for the previous one opens again
        const sig = JSON.stringify([lt.query.trim(), [...lt.filters].sort(), lt.flat, lt.set]);
        if (sig !== lt.filterSig) { lt.filterSig = sig; lt.foldTmp.clear(); lt.more = {}; }
        body.closest('table')?.classList.toggle('no-via', !viaOn);
        body.closest('table')?.classList.toggle('lt-flat', lt.flat);
        $('#lt-view')?.setAttribute('aria-label', t('lt.view'));
        const sort = $('#lt-sort');
        if (sort) {
            sort.value = lt.sort;
            sort.setAttribute('aria-label', t('lt.order'));
            [...sort.options].forEach(o => { o.hidden = o.disabled = !viaOn && o.value.endsWith('way'); });
        }
        $$('#lt-view [data-lt-view]').forEach(b => {
            const a = (b.dataset.ltView === 'list') === lt.flat;
            b.classList.toggle('active', a);
            b.setAttribute('aria-pressed', String(a));
        });
        const found = $('#lt-found'), foundText = $('#lt-found-text');
        found?.classList.toggle('hidden', !ltFiltering());
        if (foundText) foundText.textContent = ltFiltering() ? t('lt.found', { what: ltWhat(), n: rows.length, all: lt.entries.length }) : '';
        $$('#lt-chips [data-lt-filter]').forEach(b => {
            const k = b.dataset.ltFilter, on = k === 'all' ? !lt.filters.size : lt.filters.has(k);
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', String(on));
            if (k === 'all') return;
            b.classList.toggle('hidden', !!LT_FILTERS[k].rare && !on && !lt.entries.some(LT_FILTERS[k].test));
            // how many it gives together with the search and the other filters
            const c = b.querySelector('.lt-chip-n'); if (c) c.textContent = `· ${lt.entries.filter(ltMatcher(new Set([...lt.filters, k]))).length}`;
        });
        const ft = $('#lt-filter-toggle');
        if (ft) ft.textContent = t('lt.filters') + (lt.filters.size ? ' · ' + lt.filters.size : '');
        ltLead();
        const foldAll = $('#lt-fold-all');
        foldAll?.classList.toggle('hidden', !rows.length || lt.flat);
        if (!rows.length) {
            lt.order = [];
            const several = lt.filters.size + (lt.query.trim() ? 1 : 0) > 1;
            body.innerHTML = `<tr><td colspan="4" class="lt-empty">${escapeHtml(several ? t('lt.emptyAll', { what: ltWhat() }) : t('lt.empty'))}${ltFiltering() ? `<button type="button" class="lt-link" data-lt-reset>${escapeHtml(t('lt.foundReset'))}</button>` : ''}</td></tr>`;
            const none = $('#lt-sel-all'); if (none) none.checked = none.indeterminate = false;
            ltBulkUI();
            return;
        }
        const rowHtml = (e, i, groupKey) => {
            const k = ltKey(e), sel = lt.sel.has(k), same = ltWayKey(e) === groupKey;
            const notes = [];
            if (lt.flat) notes.push(escapeHtml(t('lt.inGroup', { name: ltGroupOf(e).name })));
            if (!e.on) notes.push(escapeHtml(t(viaOn ? 'lt.offWorld' : 'lt.offRussia')));
            if (e.kind === 'subnet') notes.push(escapeHtml(t('lt.range')));
            if (e.proto === 'udp') notes.push(escapeHtml(t('lt.udpOnly')));
            // own entries: the comment of the owner, a tap changes it
            if (e.src !== 'cloud') notes.push(`<button type="button" class="lt-note-btn" title="${escapeHtml(t('lt.noteHint'))}">${escapeHtml(t(e.src === 'both' ? 'lt.alsoMine' : 'lt.addedByMe'))}${e.note ? ': ' + escapeHtml(e.note) : ` · <span class="lt-note-add">${escapeHtml(t('lt.noteAdd'))}</span>`}</button>`);
            const role = ltRoleText(e.via, e.mode);
            const way = !viaOn ? '' : `<td class="lt-c-via ${!e.on || same ? 'same' : ''}">${!e.on ? '' : same ? `<button type="button" class="lt-way like" aria-label="${escapeHtml(`${e.v}. ${t('way.like')}. ${t('lt.change')}`)}">${escapeHtml(t('way.like'))}</button>`
                : ltWayButton(ltWayText(e.via, e.mode), role ? [['warn', role]] : [], e.via || !lt.flat ? 'own' : '', e.v)}</td>`;
            return `<tr class="lt-ent ${sel ? 'lt-sel' : ''} ${e.on ? '' : 'lt-off'}" data-k="${escapeHtml(k)}" data-i="${i}">
                <td class="lt-c-sel"><label class="lt-tick"><input type="checkbox" class="lt-cb" ${sel ? 'checked' : ''} aria-label="${escapeHtml(t('lt.selectGroup', { name: e.v }))}"></label></td>
                <td class="lt-v"><span class="lt-dom">${escapeHtml(e.v)}</span>${notes.length ? `<small>${notes.join(' · ')}</small>` : ''}</td>${way}
                <td class="lt-c-use"><button type="button" class="lt-use" role="switch" aria-checked="${e.on}" aria-label="${escapeHtml(`${t('lt.colUse')}: ${e.v}`)}"><span class="lt-sw ${e.on ? 'on' : ''}"></span><span>${escapeHtml(t(e.on ? 'lt.used' : 'lt.notUsed'))}</span></button></td>
            </tr>`;
        };
        // lt.order is the order on screen: Shift+click selects what the eye sees between, so the
        // rows of a collapsed group are not in it
        let html = '';
        lt.order = [];
        // Thousands of rows would hang a phone: about LT_ROWS of them are drawn, the rest one tap
        // away. An opened group always shows its first ones, whatever is open above it
        let left = LT_ROWS;
        const rowsHtml = (items, key, wayKey) => {
            let n = Math.max(40, left) + (lt.more[key] || 0);
            if (items.length <= n + 10) n = items.length;
            left -= n;
            return items.slice(0, n).map(e => { const i = lt.order.length; lt.order.push(ltKey(e)); return rowHtml(e, i, wayKey); }).join('')
                + (n < items.length ? `<tr class="lt-more"><td colspan="4"><button type="button" class="lt-link" data-lt-more="${escapeHtml(key)}">${escapeHtml(t('more', { n: items.length - n }))}</button></td></tr>` : '');
        };
        // the whole groups, whatever is found: what they go through
        const whole = new Map();
        lt.entries.forEach(e => { const k = ltGroupOf(e).key; if (!whole.has(k)) whole.set(k, []); whole.get(k).push(e); });
        const block = (g, cls) => {
            const way = ltGroupWay(whole.get(g.key), g.key !== 'mine' && g.key !== 'none');
            html += ltHeadHtml(g, cls, way);
            if (ltIsOpen(g.key)) html += rowsHtml(g.items, g.key, way.key);
        };
        const secs = lt.flat ? [] : ltSections(rows);
        if (lt.flat) html = rowsHtml(rows, '', null);
        secs.forEach(s => {
            if (!s.subs) { block(s, 'lt-sec'); return; }
            html += ltHeadHtml(s, 'lt-sec', ltGroupWay(lt.entries.filter(e => ltInGroup(e, s.key)), false));
            if (ltIsOpen(s.key)) s.subs.forEach(g => block(g, 'lt-subgrp'));
        });
        if (foldAll && !lt.flat) {
            // the key goes to data-i18n as well: a change of the language translates the button
            const key = secs.some(s => ltIsOpen(s.key)) ? 'lt.collapseAll' : 'lt.expandAll';
            foldAll.dataset.i18n = key;
            foldAll.textContent = t(key);
        }
        // the rows are rebuilt whole: keep the place in the list and the keyboard focus
        const act = document.activeElement, tr = act && body.contains(act) ? act.closest('tr') : null;
        const at = lt.anchor && [...body.rows].find(r => r.dataset.g === lt.anchor.g && r.dataset.k === lt.anchor.k);
        const place = at ? at.getBoundingClientRect().top : null;
        const focus = tr ? { g: tr.dataset.g, k: tr.dataset.k, cls: [...act.classList].find(c => ['lt-gcb', 'lt-cb', 'lt-fold', 'lt-way', 'lt-use'].includes(c)) } : null;
        body.innerHTML = html;
        // "partly selected" can only be set from a script
        body.querySelectorAll('.lt-gcb[data-part]').forEach(c => { c.indeterminate = true; });
        if (focus?.cls) [...body.rows].find(r => r.dataset.g === focus.g && r.dataset.k === focus.k)?.querySelector('.' + focus.cls)?.focus({ preventScroll: true });
        const all = $('#lt-sel-all');
        if (all) {
            const n = rows.filter(e => lt.sel.has(ltKey(e))).length;
            all.checked = n === rows.length;
            all.indeterminate = n > 0 && n < rows.length;
        }
        ltBulkUI();
        if (place !== null) {
            // (the bar of the chosen entries comes and goes above the table)
            const row = [...body.rows].find(r => r.dataset.g === lt.anchor.g && r.dataset.k === lt.anchor.k);
            if (row) scrollParent(body).scrollTop += row.getBoundingClientRect().top - place;
            lt.anchor = null;
        }
    }

    // the element that scrolls: the content area of the panel, or the page itself
    function scrollParent(el) {
        for (let p = el.parentElement; p; p = p.parentElement) {
            if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) return p;
        }
        return document.scrollingElement;
    }

    // What the table is for, with the server everything else goes through now
    function ltLead() {
        const el = $('#lt-lead');
        if (!el) return;
        const now = wayNow();
        el.classList.toggle('hidden', !ltViaAllowed());
        el.textContent = t('lt.lead_' + wayMode()) + (now ? ' ' + t('dlg.now', { name: now }) : '');
    }

    // How the chosen entries are called: a whole group by its name, one entry by itself
    function ltNameOf(entries) {
        if (entries.length === 1) return entries[0].v;
        const n = tn('lt.n', entries.length), set = new Set(entries);
        const secs = ltSections(lt.entries), all = secs.flatMap(s => [s, ...(s.subs || [])]);
        const g = all.find(x => x.items.length === set.size && x.items.every(e => set.has(e)));
        return g ? `${g.name}, ${n}` : n;
    }

    // The bar of the chosen entries: how they go now and what happens when the servers are
    // silent, then only the buttons that change something
    function ltBulkUI() {
        const bar = $('#lt-bulk');
        if (!bar) return;
        const sel = ltSelected();
        bar.classList.toggle('hidden', !sel.length);
        if (!sel.length) return;
        const viaOn = ltViaAllowed(), title = $('#lt-bulk-title'), box = $('#lt-bulk-way');
        if (title) title.textContent = t('lt.selected', { name: ltNameOf(sel) });
        const more = lt.entries.filter(e => lt.sel.has(ltKey(e))).length - sel.length, hid = $('#lt-bulk-hidden');
        if (hid) { hid.classList.toggle('hidden', !more); hid.textContent = more ? t('lt.selHidden', { n: tn('lt.n', more) }) : ''; }
        if (box) {
            box.classList.toggle('hidden', !viaOn);
            const list = ltWays(sel);
            const strong = x => `<strong>${escapeHtml(x)}</strong>`;
            if (list.length === 1) {
                const { via, mode } = sel[0], one = ltViaIds(via).length === 1;
                box.innerHTML = `${escapeHtml(t('lt.colWay'))}: ${strong(ltWayText(via, mode, true))}`
                    + (via && ltViaKnown(via) ? `<br>${escapeHtml(t(mode === 'equal' ? 'lt.barEqual' : one ? 'lt.barDeadOne' : 'lt.barDead'))} ${strong(t(`lt.bar_${mode}` + (mode === 'strict' ? '' : '_' + wayMode())))}` : '');
            } else {
                box.innerHTML = escapeHtml(tn('lt.barMixed', list.length)) + ltWaysHtml(list, 6);
            }
        }
        const n = { off: sel.filter(e => e.on).length, on: sel.filter(e => !e.on).length, delete: sel.filter(e => e.src !== 'cloud').length, via: viaOn ? sel.length : 0, reset: sel.filter(ltTouched).length };
        bar.querySelectorAll('[data-lt-bulk]').forEach(b => {
            const k = b.dataset.ltBulk;
            if (k in n) b.classList.toggle('hidden', !n[k]);
            const c = b.querySelector('.lt-n'); if (c) c.textContent = `(${n[k]})`;
        });
    }

    // changed by the owner: not used, or sent through servers of its own
    const ltTouched = e => !e.on || (ltViaAllowed() && !!e.via);

    // Back to the default in one go: in use, the common way
    async function ltReset(entries) {
        const list = entries.filter(ltTouched);
        if (!list.length || !confirm(t('lt.resetConfirm', { n: tn('lt.n', list.length) }))) return;
        const off = list.filter(e => !e.on), own = ltViaAllowed() ? list.filter(e => e.via) : [];
        const values = l => [...new Set(l.map(e => e.v))];
        off.forEach(e => { e.on = true; });
        own.forEach(e => { e.via = ''; e.mode = 'fallback'; lt.via[e.v] = ''; delete lt.mode[e.v]; });
        ltClearSel(entries);
        try {
            if (own.length) await ltPost('via', { values: values(own), server: '', mode: 'fallback' });
            if (off.length) await ltPost('set', { values: values(off), on: true });
        } catch (e) { ltErr(e); loadListTable(true); }
    }

    // what the buttons work on: chosen and in sight. The ones a search or a filter hides stay
    // chosen, but nothing is done to them
    function ltSelected() {
        return lt.sel.size ? lt.entries.filter(ltMatcher(lt.filters)).filter(e => lt.sel.has(ltKey(e))) : [];
    }

    async function ltPost(action, body) {
        const data = await api('/listtable.cgi/' + action, { method: 'POST', body: JSON.stringify({ set: state.listSet, ...body }) });
        ltStatus(t('lt.applying'));
        ltPoll();
        return data;
    }

    function ltErr(e) {
        const m = e.message || '';
        ltStatus(m.startsWith('listtable.errors.') ? t(m) : m, true);
    }

    // B44 stage 3: dedicated groups of servers
    function ltGroupItemHtml(name, members) {
        const box = s => `<label><input type="checkbox" value="${escapeHtml(s.id)}" ${members.includes(s.id) ? 'checked' : ''}>
            <span>${escapeHtml(ltServerLabel(s))}</span>${s.in_group ? `<span class="ltg-in">· ${t('lt.groupInMark')}</span>` : ''}</label>`;
        const outside = lt.servers.filter(s => !s.in_group), inside = lt.servers.filter(s => s.in_group);
        return `<div class="ltg-item">
            <div class="ltg-head"><input type="text" class="ltg-name" maxlength="32" placeholder="${escapeHtml(t('lt.groupName'))}" value="${escapeHtml(name)}">
                <button type="button" class="btn btn-sm btn-secondary ltg-del">${t('lt.groupDelete')}</button></div>
            <div class="ltg-servers">
                ${outside.length ? `<div class="ltg-sub">${t('lt.groupOutside')}</div>${outside.map(box).join('')}` : ''}
                ${inside.length ? `<div class="ltg-sub">${t('lt.groupInside')}</div>${inside.map(box).join('')}` : ''}
            </div></div>`;
    }

    function ltOpenGroups() {
        const list = $('#lt-groups-list');
        if (!list) return;
        const names = Object.keys(lt.groups).sort((a, b) => a.localeCompare(b));
        list.innerHTML = names.map(n => ltGroupItemHtml(n, lt.groups[n] || [])).join('') || ltGroupItemHtml('', []);
        const msg = $('#lt-groups-msg'); if (msg) { msg.textContent = ''; msg.className = 'validation-message'; }
        showModal($('#lt-groups-modal'));
    }

    async function ltSaveGroups() {
        const msg = $('#lt-groups-msg');
        const say = (text, ok) => { if (msg) { msg.textContent = text; msg.className = 'validation-message ' + (ok ? 'success' : 'error'); } };
        const groups = {};
        for (const item of $$('#lt-groups-list .ltg-item')) {
            const name = item.querySelector('.ltg-name').value.trim();
            const members = [...item.querySelectorAll('.ltg-servers input:checked')].map(i => i.value);
            if (!name && !members.length) continue;
            if (!name) return say(t('lt.groupsNeedName'));
            if (!members.length) return say(t('lt.groupsNeedServer'));
            if (groups[name]) return say(t('lt.groupsDup'));
            groups[name] = members;
        }
        try {
            const data = await api('/listtable.cgi/groups', { method: 'POST', body: JSON.stringify({ groups }) });
            lt.groups = data.data?.groups || groups;
            say(t('lt.groupsSaved'), true);
            hideModal($('#lt-groups-modal'));
            ltStatus(t('lt.applying')); ltPoll();
            loadListTable(true);
        } catch (e) {
            const m = e.message || '';
            say(m.startsWith('listtable.errors.') ? t(m) : m);
        }
    }

    // after a bulk action the selection goes: left in place (often out of view behind a
    // search) it was silently taken into the next action too (owner, 27.10)
    // done: only these (the hidden ones stay chosen); nothing: all
    function ltClearSel(done) {
        if (done) done.forEach(e => lt.sel.delete(ltKey(e))); else lt.sel.clear();
        lt.lastKey = null;
        renderListTable();
    }

    async function ltSwitch(entries, on) {
        const values = [...new Set(entries.map(e => e.v))];
        if (!values.length) return;
        entries.forEach(e => { e.on = on; });
        renderListTable();
        try { await ltPost('set', { values, on }); } catch (e) { ltErr(e); loadListTable(true); }
    }

    // a comment on an own entry: why it was added (only for the owner, the router does not use it)
    async function ltEditNote(entry) {
        const v = prompt(t('lt.noteEdit'), entry.note || '');
        if (v === null) return;
        const note = v.replace(/\s+/g, ' ').trim().slice(0, 200);
        if (note === (entry.note || '')) return;
        try {
            const data = await ltPost('note', { values: [entry.v], note });
            lt.notes = (data.data && data.data.notes) || {};
            lt.entries.forEach(e => { e.note = lt.notes[e.v] || ''; });
            renderListTable();
        } catch (e) { ltErr(e); }
    }

    function initListTable() {
        const body = $('#lt-body');
        if (!body || body.dataset.ready) return;
        body.dataset.ready = '1';
        $('#lt-search')?.addEventListener('input', e => { lt.query = e.target.value; renderListTable(); });
        $('#lt-chips [data-lt-filter="all"]')?.insertAdjacentHTML('afterend', Object.entries(LT_FILTERS).map(([k, f]) =>
            `<button type="button" class="lt-chip" data-lt-filter="${k}"><span data-i18n="${f.name}">${escapeHtml(t(f.name))}</span> <span class="lt-chip-n"></span></button>`).join(''));
        $('#lt-sort')?.addEventListener('change', e => { lt.sort = e.target.value; renderListTable(); });
        $$('#lt-chips [data-lt-filter]').forEach(b => b.addEventListener('click', () => {
            const k = b.dataset.ltFilter;
            if (k === 'all') lt.filters.clear(); else if (!lt.filters.delete(k)) lt.filters.add(k);
            renderListTable();
        }));
        try { lt.flat = localStorage.getItem(LT_VIEW_KEY) === 'list'; } catch (_) { /* no storage */ }
        $$('#lt-view [data-lt-view]').forEach(b => b.addEventListener('click', () => {
            lt.flat = b.dataset.ltView === 'list';
            try { localStorage.setItem(LT_VIEW_KEY, b.dataset.ltView); } catch (_) { /* until the page is reloaded */ }
            renderListTable();
        }));
        const showAll = () => { ltShowAll(); renderListTable(); $('#lt-view .active')?.focus({ preventScroll: true }); };
        $('#lt-found [data-lt-reset]')?.addEventListener('click', showAll);
        $('#lt-filter-toggle')?.addEventListener('click', e => {
            const open = $('#lt-chips').classList.toggle('open');
            e.currentTarget.setAttribute('aria-expanded', String(open));
        });
        $('#lt-fold-all')?.addEventListener('click', () => {
            const secs = ltSections(ltVisible());
            ltFold(ltSectionKeys(secs), !secs.some(s => ltIsOpen(s.key)));
        });
        $('#lt-way-help')?.addEventListener('click', e => helpPop(e.currentTarget, t('lt.colWay'), t('lt.wayHelpHtml')));
        $('#lt-sel-all')?.addEventListener('change', e => {
            ltVisible().forEach(r => e.target.checked ? lt.sel.add(ltKey(r)) : lt.sel.delete(ltKey(r)));
            renderListTable();
        });
        body.addEventListener('click', e => {
            const tr = e.target.closest('tr');
            if (!tr) return;
            if (e.target.closest('[data-lt-reset]')) { showAll(); return; }
            const more = e.target.closest('[data-lt-more]');
            if (more) {
                const key = more.dataset.ltMore, last = tr.previousElementSibling?.dataset.k;
                lt.more[key] = (lt.more[key] || 0) + LT_ROWS;
                renderListTable();
                [...body.rows].find(r => r.dataset.k === last)?.nextElementSibling?.querySelector('.lt-cb')?.focus({ preventScroll: true });
                return;
            }
            lt.anchor = { g: tr.dataset.g, k: tr.dataset.k };
            if (tr.classList.contains('lt-grp')) {
                // everything found in the group, the rows of a collapsed one too;
                // the box of a section takes all its groups
                const g = tr.dataset.g, items = () => ltVisible().filter(r => ltInGroup(r, g));
                if (e.target.classList.contains('lt-gcb')) {
                    items().forEach(r => e.target.checked ? lt.sel.add(ltKey(r)) : lt.sel.delete(ltKey(r)));
                    renderListTable();
                } else if (e.target.closest('.lt-way')) {
                    const list = items();
                    ltOpenMulti(list, ltNameOf(list));
                } else if (e.target.closest('.lt-gh')) ltFold([g], !ltIsOpen(g));    // the whole heading opens and closes the group
                return;
            }
            const k = tr.dataset.k;
            const entry = lt.entries.find(x => ltKey(x) === k);
            if (!entry) return;
            if (e.target.closest('.lt-use')) { ltSwitch([entry], !entry.on); return; }
            if (e.target.closest('.lt-note-btn')) { ltEditNote(entry); return; }
            if (e.target.closest('.lt-way')) { ltOpenMulti([entry], entry.v); return; }
            if (!e.target.classList.contains('lt-cb')) return;
            const idx = parseInt(tr.dataset.i, 10);
            const on = e.target.checked;
            // the start of a range is kept by entry, not by number: collapsing renumbers the rows.
            // Its group collapsed meanwhile — no range, the click takes one row
            const from = e.shiftKey && lt.lastKey !== null ? lt.order.indexOf(lt.lastKey) : -1;
            if (from >= 0) {
                const [a, b] = [Math.min(from, idx), Math.max(from, idx)];
                for (let i = a; i <= b; i++) on ? lt.sel.add(lt.order[i]) : lt.sel.delete(lt.order[i]);
            } else {
                on ? lt.sel.add(k) : lt.sel.delete(k);
            }
            lt.lastKey = k;
            renderListTable();
        });
        $('#lt-groups-add')?.addEventListener('click', () => {
            const list = $('#lt-groups-list');
            list.insertAdjacentHTML('beforeend', ltGroupItemHtml('', []));
        });
        $('#lt-groups-list')?.addEventListener('click', e => {
            if (e.target.classList.contains('ltg-del')) e.target.closest('.ltg-item')?.remove();
        });
        $('#lt-groups-save')?.addEventListener('click', ltSaveGroups);
        initLtDialog();
        $$('#lt-bulk [data-lt-bulk]').forEach(b => b.addEventListener('click', async () => {
            const what = b.dataset.ltBulk;
            if (what === 'clear') { ltClearSel(); return; }
            const sel = ltSelected();
            if (what === 'on' || what === 'off') { await ltSwitch(sel, what === 'on'); ltClearSel(sel); return; }
            if (what === 'reset') { await ltReset(sel); return; }
            if (what === 'via') { ltOpenMulti(sel, ltNameOf(sel)); return; }
            if (what === 'delete') {
                const own = sel.filter(e => e.src !== 'cloud');
                if (!own.length || !confirm(t('lt.deleteConfirm', { n: own.length }))) return;
                try {
                    await ltPost('delete', { values: [...new Set(own.map(e => e.v))] });
                    own.forEach(e => lt.sel.delete(ltKey(e)));
                    setTimeout(() => loadListTable(true), 800);
                } catch (e) { ltErr(e); }
            }
        }));
        // several entries at once: separated by spaces, commas or new lines
        const add = async () => {
            const input = $('#lt-add-value');
            const values = (input?.value || '').split(/[\s,;]+/).map(v => v.trim()).filter(Boolean);
            if (!values.length) return;
            try {
                const note = ($('#lt-add-note')?.value || '').replace(/\s+/g, ' ').trim().slice(0, 200);
                const data = await ltPost('add', { values, proto: $('#lt-add-proto')?.value || 'tcpudp', note });
                const r = data.data || {};
                const added = r.added || values, exists = r.exists || [], invalid = r.invalid || [];
                const parts = [];
                if (added.length) parts.push(t('lt.added', { v: added.length === 1 ? added[0] : added.length }));
                if (exists.length) parts.push(t('lt.addExists', { v: exists.join(', ') }));
                if (invalid.length) parts.push(t('lt.addInvalid', { v: invalid.join(', ') }));
                // what could not be added stays in the field to fix
                if (invalid.length) { input.value = invalid.join('\n'); } else { addForm(false); }
                ltStatus(parts.join(' · '), invalid.length > 0 && !added.length);
                if (added.length) setTimeout(() => loadListTable(true), 800);
            } catch (e) { ltErr(e); }
        };
        const addForm = (open) => {
            $('#lt-add-form')?.classList.toggle('hidden', !open);
            $('#lt-add-open')?.classList.toggle('hidden', open);
            if (open) $('#lt-add-value')?.focus();
            else { const i = $('#lt-add-value'); if (i) i.value = ''; const n = $('#lt-add-note'); if (n) n.value = ''; }
        };
        $('#lt-add-open')?.addEventListener('click', () => addForm(true));
        $('#lt-add-cancel')?.addEventListener('click', () => { addForm(false); ltStatus(''); });
        $('#lt-add-btn')?.addEventListener('click', add);
        $('#lt-add-note')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); add(); } });
        // Enter adds, Shift+Enter starts a new line
        $('#lt-add-value')?.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); add(); } });
    }

    // Domains with their own DNS servers (dnspin.cgi)
    async function loadDnsPinned() {
        try {
            const data = await api('/dnspin.cgi');
            if (!data.success || !data.data) return;
            const servers = data.data.servers || data.data.default_servers || [];
            const s1 = $('#dnspin-server-1'), s2 = $('#dnspin-server-2'), ed = $('#dnspin-editor');
            if (s1) s1.value = servers[0] || '';
            if (s2) s2.value = servers[1] || '';
            if (ed) ed.value = data.data.domains || '';
        } catch (e) {
            showToast(e.message, 'error');
        }
    }

    async function saveDnsPinned() {
        const btn = $('#dnspin-save-btn');
        const validation = $('#dnspin-validation');
        const servers = [$('#dnspin-server-1')?.value, $('#dnspin-server-2')?.value].map(v => (v || '').trim()).filter(Boolean);
        const domains = $('#dnspin-editor')?.value || '';
        if (!btn) return;
        btn.disabled = true;
        const originalText = btn.textContent;
        btn.innerHTML = `<span class="btn-spinner"></span> ${t('lists.saving')}`;
        try {
            const data = await api('/dnspin.cgi', { method: 'POST', body: JSON.stringify({ servers, domains }) });
            const n = (data.data?.domains || '').split('\n').map(l => l.replace(/#.*/, '').trim()).filter(Boolean).length;
            if (validation) {
                validation.textContent = t('dnspin.saved', { n });
                validation.className = 'validation-message success';
            }
        } catch (e) {
            let msg = e.message || '';
            if (msg.startsWith('dnspin.errors.domain:')) msg = t('dnspin.errors.domain', { d: msg.split(':').slice(1).join(':') });
            else if (msg.startsWith('dnspin.errors.')) msg = t(msg);
            if (validation) {
                validation.textContent = msg;
                validation.className = 'validation-message error';
            }
        } finally {
            btn.disabled = false;
            btn.textContent = originalText;
        }
    }
    
    async function loadDomains() {
        try {
            const listSet = state.listSet;
            const tcpUdpData = await api(withListSet('/domains.cgi?type=tcpudp', listSet));
            const udpOnlyData = await api(withListSet('/domains.cgi?type=udponly', listSet));
            // Set switched while loading: the newer load fills the editors
            if (listSet !== state.listSet) return;

            // TCP+UDP domains
            if (tcpUdpData.success && tcpUdpData.data) {
                const content = tcpUdpData.data.content?.replace(/\\n/g, '\n') || '';
                if (elements.domainsEditorTcpUdp) {
                    elements.domainsEditorTcpUdp.value = content;
                }
                state.domainsTcpUdpOriginal = content;
                updateLineNumbers('tcpudp');
            }
            
            // UDP-only domains
            if (udpOnlyData.success && udpOnlyData.data) {
                const content = udpOnlyData.data.content?.replace(/\\n/g, '\n') || '';
                if (elements.domainsEditorUdpOnly) {
                    elements.domainsEditorUdpOnly.value = content;
                }
                state.domainsUdpOnlyOriginal = content;
                updateLineNumbers('udponly');
            }
            
            // Update stats
            const tcpUdpCount = tcpUdpData.data?.domains_count || 0;
            const udpOnlyCount = udpOnlyData.data?.domains_count || 0;
            elements.domainsStats.textContent = `${t('subtab.domainsTcpUdp')}: ${tcpUdpCount} + ${udpOnlyCount} UDP`;
            
        } catch (error) {
            showToast(t('errors.loadDomains'), 'error');
        }
    }

    function updateLineNumbers(type) {
        if (type === 'tcpudp' && elements.domainsEditorTcpUdp && elements.lineNumbersTcpUdp) {
            const lines = elements.domainsEditorTcpUdp.value.split('\n');
            elements.lineNumbersTcpUdp.innerHTML = lines.map((_, i) => i + 1).join('<br>');
        } else if (type === 'udponly' && elements.domainsEditorUdpOnly && elements.lineNumbersUdpOnly) {
            const lines = elements.domainsEditorUdpOnly.value.split('\n');
            elements.lineNumbersUdpOnly.innerHTML = lines.map((_, i) => i + 1).join('<br>');
        }
    }

    // File upload/download handlers for editors
    function setupFileHandlers(prefix, type, editor) {
        const uploadBtn = $(`#${prefix}-upload-${type}-btn`);
        const downloadBtn = $(`#${prefix}-download-${type}-btn`);
        const fileInput = $(`#${prefix}-file-${type}`);
        
        if (uploadBtn && fileInput && editor) {
            uploadBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                fileInput.click();
            });
            
            fileInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        const newContent = event.target.result.trim();
                        
                        // Replace content with file contents
                        editor.value = newContent;
                        
                        // Trigger update for line numbers
                        editor.dispatchEvent(new Event('input'));
                        showToast(t('lists.loadedFrom').replace('{file}', file.name), 'success');
                    };
                    reader.readAsText(file);
                }
                // Reset file input
                fileInput.value = '';
            });
        }
        
        if (downloadBtn && editor) {
            downloadBtn.addEventListener('click', () => {
                const content = editor.value.trim();
                if (!content) {
                    showToast(t('warning.listEmpty'), 'warning');
                    return;
                }
                
                const blob = new Blob([content], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${prefix}-${type}.txt`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                
                showToast(t('success.fileDownloaded'), 'success');
            });
        }
    }

    async function saveDomains(type) {
        const isTcpUdp = type === 'tcpudp';
        const editor = isTcpUdp ? elements.domainsEditorTcpUdp : elements.domainsEditorUdpOnly;
        const btn = isTcpUdp ? elements.domainsSaveTcpUdpBtn : elements.domainsSaveUdpOnlyBtn;
        const validation = isTcpUdp ? elements.domainsValidationTcpUdp : elements.domainsValidationUdpOnly;
        
        if (!editor || !btn) return;
        
        const content = editor.value;
        const originalText = btn.textContent;
        
        // Show loader
        btn.disabled = true;
        btn.innerHTML = `<span class="btn-spinner"></span> ${t('lists.saving')}`;
        if (validation) {
            validation.textContent = t('lists.savingAndApplying');
            validation.className = 'validation-message';
        }
        
        const listSet = state.listSet;

        try {
            $(`#domains-overlap-${type}`)?.classList.add('hidden');
            const data = await api(withListSet(`/domains.cgi/save?type=${type}`, listSet), {
                method: 'POST',
                body: JSON.stringify({ content, type })
            });
            
            if (data.success) {
                if (isTcpUdp) {
                    state.domainsTcpUdpOriginal = content;
                } else {
                    state.domainsUdpOnlyOriginal = content;
                }
                
                if (validation) {
                    validation.textContent = t('lists.savedSuccess');
                    validation.className = 'validation-message success';
                }
                const setSuffix = ` (${LIST_SET_NAMES[listSet]})`;
                showToast(t('lists.domainsSaved').replace('{type}', (isTcpUdp ? 'TCP+UDP' : 'UDP-only') + setSuffix), 'success');
                checkListOverlap('domains', type, content, listSet);
                
                if (data.data?.singbox_applied) {
                    showToast(t('success.rulesUpdated'), 'info');
                }
                
                const skipped = parseInt(data.data?.skipped_count || 0, 10);
                if (skipped > 0) {
                    const sample = (data.data.skipped_sample || '').split('|').filter(Boolean).slice(0, 3).join(', ');
                    const msg = t('lists.invalidLinesSkipped').replace('{n}', skipped) + (sample ? ` (${sample})` : '');
                    showToast(msg, 'warning');
                }
                
                // Update stats
                loadDomains();
            }
        } catch (error) {
            if (validation) {
                validation.textContent = error.message;
                validation.className = 'validation-message error';
            }
            showToast(t(error.message) || error.message, 'error');
        } finally {
            btn.disabled = false;
            btn.textContent = originalText;
        }
    }

    // ============================================
    // Subnets (TCP+UDP and UDP-only)
    // ============================================
    
    // Subnet subtab switching
    function switchSubnetsSubtab(subtabName) {
        state.currentSubnetsSubtab = subtabName;
        
        if (elements.subnetsSubtabs) {
            elements.subnetsSubtabs.forEach(tab => {
                tab.classList.toggle('active', tab.dataset.subtab === subtabName);
            });
        }
        
        // Switch subtab content
        const tcpudpContent = $('#subtab-subnets-tcpudp');
        const udponlyContent = $('#subtab-subnets-udponly');
        
        if (tcpudpContent) {
            tcpudpContent.classList.toggle('hidden', subtabName !== 'subnets-tcpudp');
            tcpudpContent.classList.toggle('active', subtabName === 'subnets-tcpudp');
        }
        if (udponlyContent) {
            udponlyContent.classList.toggle('hidden', subtabName !== 'subnets-udponly');
            udponlyContent.classList.toggle('active', subtabName === 'subnets-udponly');
        }
    }
    
    async function loadSubnets() {
        try {
            const listSet = state.listSet;
            const tcpUdpData = await api(withListSet('/subnets.cgi?type=tcpudp', listSet));
            const udpOnlyData = await api(withListSet('/subnets.cgi?type=udponly', listSet));
            // Set switched while loading: the newer load fills the editors
            if (listSet !== state.listSet) return;

            // TCP+UDP subnets
            if (tcpUdpData.success && tcpUdpData.data) {
                const content = tcpUdpData.data.content?.replace(/\\n/g, '\n') || '';
                if (elements.subnetsEditorTcpUdp) {
                    elements.subnetsEditorTcpUdp.value = content;
                }
                state.subnetsTcpUdpOriginal = content;
                updateSubnetLineNumbers('tcpudp');
            }
            
            // UDP-only subnets
            if (udpOnlyData.success && udpOnlyData.data) {
                const content = udpOnlyData.data.content?.replace(/\\n/g, '\n') || '';
                if (elements.subnetsEditorUdpOnly) {
                    elements.subnetsEditorUdpOnly.value = content;
                }
                state.subnetsUdpOnlyOriginal = content;
                updateSubnetLineNumbers('udponly');
            }
            
            // Update stats
            const tcpUdpCount = tcpUdpData.data?.subnets_count || 0;
            const udpOnlyCount = udpOnlyData.data?.subnets_count || 0;
            if (elements.subnetsStats) {
                elements.subnetsStats.textContent = `${t('subtab.subnetsTcpUdp')}: ${tcpUdpCount} + ${udpOnlyCount} UDP`;
            }
            
        } catch (error) {
            showToast(t('errors.loadSubnets'), 'error');
        }
    }

    function updateSubnetLineNumbers(type) {
        if (type === 'tcpudp' && elements.subnetsEditorTcpUdp && elements.lineNumbersSubnetsTcpUdp) {
            const lines = elements.subnetsEditorTcpUdp.value.split('\n');
            elements.lineNumbersSubnetsTcpUdp.innerHTML = lines.map((_, i) => i + 1).join('<br>');
        } else if (type === 'udponly' && elements.subnetsEditorUdpOnly && elements.lineNumbersSubnetsUdpOnly) {
            const lines = elements.subnetsEditorUdpOnly.value.split('\n');
            elements.lineNumbersSubnetsUdpOnly.innerHTML = lines.map((_, i) => i + 1).join('<br>');
        }
    }

    async function saveSubnets(type) {
        const isTcpUdp = type === 'tcpudp';
        const editor = isTcpUdp ? elements.subnetsEditorTcpUdp : elements.subnetsEditorUdpOnly;
        const btn = isTcpUdp ? elements.subnetsSaveTcpUdpBtn : elements.subnetsSaveUdpOnlyBtn;
        const validation = isTcpUdp ? elements.subnetsValidationTcpUdp : elements.subnetsValidationUdpOnly;
        
        if (!editor || !btn) return;
        
        const content = editor.value;
        const originalText = btn.textContent;
        
        // Show loader
        btn.disabled = true;
        btn.innerHTML = `<span class="btn-spinner"></span> ${t('lists.saving')}`;
        if (validation) {
            validation.textContent = t('lists.savingAndApplying');
            validation.className = 'validation-message';
        }
        
        const listSet = state.listSet;

        try {
            $(`#subnets-overlap-${type}`)?.classList.add('hidden');
            const data = await api(withListSet(`/subnets.cgi/save?type=${type}`, listSet), {
                method: 'POST',
                body: JSON.stringify({ content, type })
            });
            
            if (data.success) {
                if (isTcpUdp) {
                    state.subnetsTcpUdpOriginal = content;
                } else {
                    state.subnetsUdpOnlyOriginal = content;
                }
                
                if (validation) {
                    validation.textContent = t('lists.savedSuccess');
                    validation.className = 'validation-message success';
                }
                const setSuffix = ` (${LIST_SET_NAMES[listSet]})`;
                showToast(t('lists.subnetsSaved').replace('{type}', (isTcpUdp ? 'TCP+UDP' : 'UDP-only') + setSuffix), 'success');
                checkListOverlap('subnets', type, content, listSet);
                
                if (data.data?.rules_applied) {
                    showToast(t('success.iptablesUpdated'), 'info');
                }
                
                const skippedSn = parseInt(data.data?.skipped_count || 0, 10);
                if (skippedSn > 0) {
                    const sample = (data.data.skipped_sample || '').split('|').filter(Boolean).slice(0, 3).join(', ');
                    const msg = t('lists.invalidLinesSkipped').replace('{n}', skippedSn) + (sample ? ` (${sample})` : '');
                    showToast(msg, 'warning');
                }
                
                // Update stats
                loadSubnets();
            }
        } catch (error) {
            if (validation) {
                validation.textContent = error.message;
                validation.className = 'validation-message error';
            }
            showToast(t(error.message) || error.message, 'error');
        } finally {
            btn.disabled = false;
            btn.textContent = originalText;
        }
    }

    // ============================================
    // Devices — DISABLED: does not work correctly with PSN and other services
    // For device routing use native Keenetic WireGuard
    // ============================================
    // async function loadDevices() { ... }
    // function renderDevices() { ... }
    // function openDeviceModal() { ... }
    // async function addDevice(formData) { ... }
    // async function toggleDevice(ip, enabled) { ... }
    // async function deleteDevice(ip) { ... }

    // ============================================
    // Settings
    // ============================================
    async function loadSystemInfo() {
        try {
            const data = await api('/status.cgi');
            
            if (data.success && data.data) {
                $('#info-version').textContent = data.data.version || '1.0.0';
                const sbv = $('#info-singbox-version');
                if (sbv) sbv.textContent = data.data.singbox_version || '—';
                
                if (data.data.system) {
                    const uptime = data.data.system.uptime;
                    const hours = Math.floor(uptime / 3600);
                    const minutes = Math.floor((uptime % 3600) / 60);
                    $('#info-uptime').textContent = `${hours}${t('time.h')} ${minutes}${t('time.min')}`;
                    
                    const memTotal = Math.round(data.data.system.memory.total / 1024);
                    const memFree = Math.round(data.data.system.memory.free / 1024);
                    $('#info-memory').textContent = `${memFree} / ${memTotal} MB`;
                    
                    const diskTotal = Math.round(data.data.system.disk.total / 1024);
                    const diskFree = Math.round(data.data.system.disk.free / 1024);
                    $('#info-disk').textContent = `${diskFree} / ${diskTotal} MB`;
                }
            }
        } catch (error) {
            // Ignore
        }
        
        // Load donation wallet
        loadDonateSetting();
    }

    // Verbose sing-box logging: on for an hour, then the router turns it off itself
    function renderVerboseLogState(until) {
        const status = $('#verbose-log-status');
        const btn = $('#btn-verbose-log');
        const active = until && until * 1000 > Date.now();
        if (status) {
            status.textContent = active
                ? t('settings.verboseActiveUntil', { time: new Date(until * 1000).toLocaleTimeString(currentLanguage === 'ru' ? 'ru-RU' : 'en-US', { hour: '2-digit', minute: '2-digit' }) })
                : t('settings.verboseInactive');
        }
        if (btn) {
            btn.dataset.active = active ? '1' : '0';
            btn.textContent = active ? t('settings.verboseOff') : t('settings.verboseOn');
        }
    }

    async function loadVerboseLogState() {
        try {
            const data = await api('/settings.cgi');
            if (data.success) renderVerboseLogState(data.data.verbose_log_until);
        } catch (error) {
            console.error('Failed to load log settings:', error);
        }
    }

    async function toggleVerboseLog() {
        const btn = $('#btn-verbose-log');
        const enable = btn?.dataset.active !== '1';
        if (!state.vpnOff && !confirm(t('settings.verboseConfirm'))) return;
        if (btn) btn.disabled = true;
        try {
            const data = await api('/settings.cgi/verbose-log', {
                method: 'POST',
                body: JSON.stringify({ enabled: enable })
            });
            renderVerboseLogState(data.data?.verbose_log_until);
            showToast(enable ? t('settings.verboseEnabled') : t('settings.verboseDisabled'), 'success');
        } catch (error) {
            showToast(t('errors.withMessage', { message: error.message }), 'error');
        } finally {
            if (btn) btn.disabled = false;
        }
    }

    async function downloadRouterLog() {
        try {
            const response = await fetch(`${CONFIG.API_BASE}/logs.cgi/download`, { credentials: 'same-origin' });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const name = (response.headers.get('Content-Disposition') || '').match(/filename="([^"]+)"/)?.[1]
                || 'router-log.txt';
            const url = URL.createObjectURL(await response.blob());
            const link = document.createElement('a');
            link.href = url;
            link.download = name;
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 10000);
        } catch (error) {
            showToast(`${t('logs.downloadFailed')}: ${error.message}`, 'error');
        }
    }

    async function loadDonateSetting() {
        try {
            const data = await api('/settings.cgi');
            if (data.success && data.data && data.data.usdt_wallet) {
                state.usdtWallet = data.data.usdt_wallet;
                const donateBtn = $('#donate-btn');
                if (donateBtn) donateBtn.classList.remove('hidden');
            }
        } catch (error) {
            console.error('Failed to load settings:', error);
        }
    }

    async function changePasswordFromSettings(currentPassword, newPassword) {
        try {
            await api('/auth.cgi/change-password', {
                method: 'POST',
                body: JSON.stringify({
                    current_password: currentPassword,
                    new_password: newPassword
                })
            });
            
            showToast(t('success.passwordChanged'), 'success');
            hideModal(elements.settingsModal);
        } catch (error) {
            showToast(t(error.message) || error.message, 'error');
        }
    }

    // ============================================
    // Web Port Settings
    // ============================================
    async function loadWebPortSettings() {
        try {
            const response = await api('/settings.cgi');
            if (!response.success || !response.data) return;
            
            const data = response.data;
            const portInput = $('#settings-web-port');
            if (portInput && data.web_port) {
                portInput.value = data.web_port;
                portInput.placeholder = data.default_port || 8001;
            }
        } catch (error) {
            console.error('Failed to load web port settings:', error);
        }
    }

    async function changeWebPort(newPort) {
        try {
            const response = await api('/settings.cgi/port', {
                method: 'POST',
                body: JSON.stringify({ port: parseInt(newPort) })
            });
            
            if (response.success && response.data) {
                const newUrl = response.data.new_url;
                showPortChangeSuccessModal(newUrl, newPort);
            } else {
                showToast(t('success.portChanged'), 'success');
            }
        } catch (error) {
            showToast(t(error.message) || t('errors.portChange'), 'error');
        }
    }

    function showPortChangeConfirmModal(newPort) {
        const currentHost = window.location.hostname;
        const newUrl = `http://${currentHost}:${newPort}`;
        
        const modal = $('#port-change-modal');
        const newUrlEl = $('#port-change-new-url');
        const confirmBtn = $('#port-change-confirm');
        const cancelBtn = $('#port-change-cancel');
        
        if (!modal) {
            // Fallback if modal not found
            if (confirm(t('port.changeConfirm').replace('{port}', newPort).replace('{url}', newUrl))) {
                changeWebPort(newPort);
            }
            return;
        }
        
        newUrlEl.textContent = newUrl;
        newUrlEl.href = newUrl;
        
        // Remove old handlers
        const newConfirmBtn = confirmBtn.cloneNode(true);
        const newCancelBtn = cancelBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);
        cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
        
        newCancelBtn.addEventListener('click', () => {
            hideModal(modal);
        });
        
        newConfirmBtn.addEventListener('click', async () => {
            newConfirmBtn.disabled = true;
            newConfirmBtn.textContent = t('lists.saving');
            await changeWebPort(newPort);
            hideModal(modal);
        });
        
        showModal(modal);
    }

    function showPortChangeSuccessModal(newUrl, newPort) {
        const modal = $('#port-change-success-modal');
        const urlEl = $('#port-success-url');
        const redirectBtn = $('#port-success-redirect');
        
        if (!modal) {
            // Fallback
            showToast(t('port.changed').replace('{port}', newPort).replace('{url}', newUrl), 'success');
            setTimeout(() => {
                window.location.href = newUrl;
            }, 3000);
            return;
        }
        
        urlEl.textContent = newUrl;
        urlEl.href = newUrl;
        
        // Remove old handlers
        const newRedirectBtn = redirectBtn.cloneNode(true);
        redirectBtn.parentNode.replaceChild(newRedirectBtn, redirectBtn);
        
        newRedirectBtn.addEventListener('click', () => {
            window.location.href = newUrl;
        });
        
        // Close settings modal if open
        hideModal(elements.settingsModal);
        showModal(modal);
        
        // Auto redirect in 5 seconds
        let countdown = 5;
        const countdownEl = $('#port-success-countdown');
        if (countdownEl) {
            countdownEl.textContent = countdown;
            const interval = setInterval(() => {
                countdown--;
                countdownEl.textContent = countdown;
                if (countdown <= 0) {
                    clearInterval(interval);
                    window.location.href = newUrl;
                }
            }, 1000);
        }
    }

    // ============================================
    // Lists Source Settings (FEAT-200)
    // ============================================
    // ============================================
    // Updates (B2)
    // ============================================

    // The script records why it failed; the panel has to say it out loud rather
    // than leave the last good answer on screen looking fresh.
    const UPDATE_FAIL_TEXT = {
        'check-unreachable': 'updateFail.unreachable',
        'check-bad-manifest': 'updateFail.badManifest',
        'no-source': 'updateFail.noSource',
        'download-failed': 'updateFail.download',
        'checksum-mismatch': 'updateFail.checksum',
        'bad-archive': 'updateFail.archive',
        'backup-failed': 'updateFail.backup',
        'install-failed': 'updateFail.install',
        'self-check-failed': 'updateFail.selfCheck',
        'no-sha256sum': 'updateFail.noSha',
        'archive-too-big': 'updateFail.tooBig'
    };

    let updatePollTimer = null;

    function setUpdateLine(el, text, cls) {
        if (!el) return;
        el.textContent = text || '';
        el.className = 'form-hint' + (cls ? ' ' + cls : '');
    }

    // "Update now" spins while the router is updating
    function setApplyBusy(busy) {
        const btn = $('#btn-update-apply');
        if (!btn) return;
        if (busy) {
            btn.hidden = false;
            btn.disabled = true;
            btn.classList.add('btn-loading');
            btn.innerHTML = `<span class="btn-spinner"></span> ${t('settings.updating')}`;
        } else if (btn.classList.contains('btn-loading')) {
            btn.classList.remove('btn-loading');
            btn.textContent = t('settings.updateNow');
        }
    }

    function renderUpdateState(d) {
        const cb = $('#settings-auto-update');
        if (cb) cb.checked = d.auto_update !== false;

        const src = $('#settings-update-source');
        if (src && document.activeElement !== src) src.value = d.source || '';

        const installed = $('#update-installed');
        if (installed) installed.textContent = d.installed || d.current || '—';

        const newer = d.available && d.available !== (d.installed || d.current);
        const available = $('#update-available');
        if (available) available.textContent = newer ? d.available : '—';

        setUpdateLine($('#update-notes'), newer ? (d.notes || '') : '', 'text-muted');

        const statusEl = $('#update-status');
        const btnApply = $('#btn-update-apply');
        const btnCheck = $('#btn-update-check');

        if (d.running) {
            setUpdateLine(statusEl, t('settings.updateRunning'), 'text-warning');
            setApplyBusy(true);
            if (btnCheck) btnCheck.disabled = true;
            startUpdatePolling();
            return;
        }

        stopUpdatePolling();
        setApplyBusy(false);
        // Nothing newer to install: no button that looks pressable but does nothing
        if (btnApply) { btnApply.disabled = !newer; btnApply.hidden = !newer; }
        if (btnCheck) btnCheck.disabled = false;

        const failKey = UPDATE_FAIL_TEXT[d.last_result];
        if (failKey) {
            setUpdateLine(statusEl, t(failKey), 'text-error');
        } else if (d.last_result === 'updated') {
            setUpdateLine(statusEl, t('success.updateDone').replace('{version}', d.installed || d.current || ''), 'text-success');
        } else if (d.held && newer) {
            setUpdateLine(statusEl, t('settings.updateHeld'), 'text-warning');
        } else if (!newer && d.checked_at) {
            setUpdateLine(statusEl, t('settings.updateNone'), 'text-muted');
        } else if (d.checked_at) {
            setUpdateLine(statusEl, t('settings.updateCheckedAt').replace('{time}', d.checked_at), 'text-muted');
        } else {
            setUpdateLine(statusEl, '', 'text-muted');
        }
    }

    function startUpdatePolling() {
        if (updatePollTimer) return;
        updatePollTimer = setInterval(loadUpdateSettings, 3000);
    }

    function stopUpdatePolling() {
        if (!updatePollTimer) return;
        clearInterval(updatePollTimer);
        updatePollTimer = null;
    }

    // ============================================
    // Device policies in the router firmware (B36)
    // ============================================
    const devpolicyState = { data: null, editing: {} };

    function devpolicyWebUi(path) {
        const port = devpolicyState.data?.webui_port || 80;
        return `http://${location.hostname}${port === 80 ? '' : ':' + port}/${path}`;
    }

    // What the row's button does now: create, up to date, save new port, fix the router
    function devpolicyRowState(p) {
        const edited = devpolicyState.editing[p.key];
        if (edited !== undefined && String(edited) !== String(p.port)) return 'save';
        if (!p.policy || !p.connection) return 'create';
        if (p.router_port && p.router_port !== p.port) return 'fix';
        return 'ok';
    }

    function renderDevicePolicies() {
        const body = $('#devpolicy-body');
        const data = devpolicyState.data;
        if (!body || !data) return;
        if (!data.component) {
            body.innerHTML = `
                <div class="devpolicy-need">
                    <strong>${escapeHtml(t('devpolicy.needTitle'))}</strong> ${escapeHtml(t('devpolicy.needText'))}
                    <ol>
                        <li>${t('devpolicy.need1', { link: `<a href="${devpolicyWebUi('system')}" target="_blank" rel="noopener">${escapeHtml(t('devpolicy.need1Link'))}</a>` })}</li>
                        <li>${escapeHtml(t('devpolicy.need2'))}</li>
                        <li>${escapeHtml(t('devpolicy.need3'))}</li>
                    </ol>
                </div>`;
            return;
        }
        const link = (path, key) => `<a href="${devpolicyWebUi(path)}" target="_blank" rel="noopener">${escapeHtml(t(key))}</a> — ${escapeHtml(t(key + 'Path'))}`;
        const rows = (data.policies || []).map(p => {
            const state = devpolicyRowState(p);
            const editing = devpolicyState.editing[p.key] !== undefined;
            let sub;
            if (state === 'save' && p.connection) sub = `<div class="devpolicy-sub warn">${escapeHtml(t('devpolicy.portWillChange', { old: p.router_port ?? p.port, new: devpolicyState.editing[p.key] }))}</div>`;
            else if (!p.policy || !p.connection) sub = `<div class="devpolicy-sub">${escapeHtml(t('devpolicy.notInRouter'))}</div>`;
            else if (state === 'fix') sub = `<div class="devpolicy-sub warn">${escapeHtml(t('devpolicy.wrongPort', { port: p.router_port }))}</div>`;
            else sub = `<div class="devpolicy-sub ok">${escapeHtml(t('devpolicy.inRouter', { name: p.name }))}</div>`;
            const btn = {
                create: `<button class="btn btn-primary btn-sm devpolicy-act" data-devpolicy-do="apply" data-key="${p.key}">${escapeHtml(t('devpolicy.btnCreate'))}</button>`,
                ok: `<button class="btn btn-secondary btn-sm devpolicy-act" disabled title="${escapeHtml(t('devpolicy.btnUpToDateHint'))}">${escapeHtml(t('devpolicy.btnUpToDate'))}</button>`,
                save: `<button class="btn btn-primary btn-sm devpolicy-act" data-devpolicy-do="save" data-key="${p.key}">${escapeHtml(t('devpolicy.btnSave'))}</button>`,
                fix: `<button class="btn btn-primary btn-sm devpolicy-act" data-devpolicy-do="apply" data-key="${p.key}">${escapeHtml(t('devpolicy.btnFix'))}</button>`
            }[state];
            const hasAny = p.policy || p.connection;
            const del = `<button class="btn btn-sm btn-icon devpolicy-del" data-devpolicy-do="remove" data-key="${p.key}" ${hasAny ? '' : 'disabled'}
                title="${escapeHtml(t(hasAny ? 'devpolicy.btnDelete' : 'devpolicy.btnDeleteNone'))}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg></button>`;
            const edit = editing ? `
                <div class="devpolicy-edit"><div class="warning-box warning-box-sm">
                    <p>${t('devpolicy.portsWarning')}</p>
                    <div class="devpolicy-edit-line">${escapeHtml(t('devpolicy.newPort'))}
                        <input type="number" min="1024" max="65535" class="input-sm" data-devpolicy-port="${p.key}" value="${escapeHtml(String(devpolicyState.editing[p.key]))}">
                        <button type="button" data-devpolicy-do="cancel" data-key="${p.key}">${escapeHtml(t('devpolicy.cancel'))}</button>
                    </div></div></div>` : '';
            return `
                <div class="devpolicy-row">
                    <div class="devpolicy-info">
                        <div class="devpolicy-name">${escapeHtml(t('devpolicy.p.' + p.key))}</div>
                        ${sub}
                        <div class="devpolicy-port">${escapeHtml(t('devpolicy.port', { port: p.port }))}${editing ? '' : `<button type="button" data-devpolicy-do="edit" data-key="${p.key}">${escapeHtml(t('devpolicy.edit'))}</button>`}</div>
                    </div>
                    ${btn}${del}${edit}
                </div>`;
        }).join('');
        const openDevices = $('#devpolicy-open-devices');
        if (openDevices) openDevices.href = devpolicyWebUi('devicesList');
        body.innerHTML = `
            <div class="devpolicy-links"><strong>${escapeHtml(t('devpolicy.whereTitle'))}</strong><br>
                • ${link('otherConnections', 'devpolicy.linkConnections')}<br>
                • ${link('policies', 'devpolicy.linkPolicies')}<br>
                • ${link('devicesList', 'devpolicy.linkDevices')}
            </div>
            <div class="devpolicy-list">${rows}</div>`;
    }

    async function loadDevicePolicies() {
        devpolicyState.editing = {};
        try {
            const response = await api('/devpolicy.cgi');
            if (response.success) { devpolicyState.data = response.data || {}; renderDevicePolicies(); }
        } catch (error) {
            const body = $('#devpolicy-body');
            if (body) body.textContent = error.message || t('errors.unknown');
        }
    }

    async function devpolicyAction(action, key, button) {
        if (action === 'edit') {
            const p = (devpolicyState.data?.policies || []).find(x => x.key === key);
            devpolicyState.editing[key] = p ? p.port : '';
            return renderDevicePolicies();
        }
        if (action === 'cancel') { delete devpolicyState.editing[key]; return renderDevicePolicies(); }
        if (action === 'remove' && !confirm(t('devpolicy.deleteConfirm', { name: t('devpolicy.p.' + key) }))) return;
        if (button) {
            button.disabled = true;
            // the router takes 5-15 s (its rules are rebuilt): show that it is working
            if (button.classList.contains('devpolicy-act')) button.innerHTML = '<span class="btn-spinner"></span>';
        }
        try {
            let response;
            if (action === 'save') {
                const port = parseInt(devpolicyState.editing[key], 10);
                response = await api('/devpolicy.cgi/ports', { method: 'POST', body: JSON.stringify({ ports: { [key]: port } }) });
                delete devpolicyState.editing[key];
            } else {
                response = await api(`/devpolicy.cgi/${action}`, { method: 'POST', body: JSON.stringify({ key }) });
            }
            devpolicyState.data = response.data || devpolicyState.data;
            renderDevicePolicies();
            showToast(t(action === 'remove' ? 'devpolicy.removed' : 'devpolicy.done'), 'success');
        } catch (error) {
            renderDevicePolicies();
            showToast(error.message === 'component_missing' ? t('devpolicy.needTitle') : (error.message || t('errors.unknown')), 'error', 8000);
        }
    }

    async function loadUpdateSettings() {
        try {
            const response = await api('/update.cgi');
            if (response.success) renderUpdateState(response.data || {});
        } catch (error) {
            stopUpdatePolling();
            setUpdateLine($('#update-status'), error.message || t('errors.unknown'), 'text-error');
        }
    }

    async function checkUpdateNow() {
        const btn = $('#btn-update-check');
        if (btn) btn.disabled = true;
        try {
            const response = await api('/update.cgi/check', { method: 'POST' });
            if (response.success) {
                renderUpdateState(response.data || {});
                showToast(t('success.updateChecked'), 'success');
            }
        } catch (error) {
            setUpdateLine($('#update-status'), error.message || t('errors.unknown'), 'text-error');
            showToast(error.message || t('errors.unknown'), 'error');
        } finally {
            if (btn) btn.disabled = false;
        }
    }

    async function applyUpdateNow() {
        if (!confirm(t('settings.confirmUpdateNow'))) return;
        // Show the update as running right away, not when the router answers
        const btnCheck = $('#btn-update-check');
        setApplyBusy(true);
        if (btnCheck) btnCheck.disabled = true;
        setUpdateLine($('#update-status'), t('settings.updateRunning'), 'text-warning');
        try {
            const response = await api('/update.cgi/apply', { method: 'POST' });
            if (response.success) {
                renderUpdateState(response.data || {});
                showToast(t('success.updateStarted'), 'success');
                startUpdatePolling();
            }
        } catch (error) {
            setUpdateLine($('#update-status'), error.message || t('errors.unknown'), 'text-error');
            showToast(error.message || t('errors.unknown'), 'error');
            await loadUpdateSettings();
        }
    }

    async function toggleAutoUpdate(enabled) {
        try {
            const response = await api('/update.cgi/toggle', {
                method: 'POST',
                body: JSON.stringify({ enabled })
            });
            if (response.success) {
                renderUpdateState(response.data || {});
                showToast(t(enabled ? 'success.autoUpdateOn' : 'success.autoUpdateOff'), 'success');
            }
        } catch (error) {
            showToast(error.message || t('errors.unknown'), 'error');
            await loadUpdateSettings();
        }
    }

    async function saveUpdateSource(url) {
        try {
            const response = await api('/update.cgi/source', {
                method: 'POST',
                body: JSON.stringify({ url })
            });
            if (response.success) {
                renderUpdateState(response.data || {});
                showToast(t('success.updateSourceSaved'), 'success');
            }
        } catch (error) {
            showToast(error.message || t('errors.unknown'), 'error');
        }
    }

    async function loadListsSourceSettings() {
        try {
            const response = await api('/settings.cgi');
            if (!response.success || !response.data) return;
            
            const data = response.data;
            const urlInput = $('#settings-lists-source-url');
            if (urlInput && data.lists_source_url) {
                urlInput.value = data.lists_source_url;
                urlInput.placeholder = data.default_lists_source || 'https://raw.githubusercontent.com/user/repo/branch';
            }
        } catch (error) {
            console.error('Failed to load lists source settings:', error);
        }
    }

    async function saveListsSource(newUrl) {
        try {
            const response = await api('/settings.cgi/lists-source', {
                method: 'POST',
                body: JSON.stringify({ url: newUrl })
            });
            
            if (response.success) {
                showToast(t('success.listsSourceSaved'), 'success');
                await loadListsSourceSettings();
            }
        } catch (error) {
            showToast(t(error.message) || t('errors.listsSourceSave'), 'error');
        }
    }

    async function resetListsSource() {
        try {
            const response = await api('/settings.cgi/lists-source-reset', {
                method: 'POST'
            });
            
            if (response.success) {
                showToast(t('success.listsSourceReset'), 'success');
                await loadListsSourceSettings();
            }
        } catch (error) {
            showToast(t(error.message) || t('errors.listsSourceReset'), 'error');
        }
    }

    // ============================================
    // dnsmasq Port Settings (FEAT-202) — DANGER ZONE
    // ============================================
    async function loadDnsmasqPortSettings() {
        try {
            const response = await api('/settings.cgi');
            if (!response.success || !response.data) return;
            
            const data = response.data;
            const portInput = $('#settings-dnsmasq-port');
            if (portInput && data.dnsmasq_port) {
                portInput.value = data.dnsmasq_port;
                portInput.placeholder = data.default_dnsmasq_port || 5354;
            }
        } catch (error) {
            console.error('Failed to load dnsmasq port settings:', error);
        }
    }

    async function changeDnsmasqPort(newPort, btnEl) {
        const btn = btnEl || $('#btn-change-dnsmasq-port');
        const originalHtml = btn ? btn.innerHTML : '';
        
        if (btn) {
            btn.disabled = true;
            btn.classList.add('btn-loading');
            btn.innerHTML = `<span class="btn-spinner"></span> ${t('settings.restarting')}`;
        }
        
        try {
            const response = await api('/settings.cgi/dnsmasq-port', {
                method: 'POST',
                body: JSON.stringify({ port: parseInt(newPort) })
            });
            
            if (response.success) {
                showToast(t('success.dnsmasqPortChanged'), 'success');
                await loadDnsmasqPortSettings();
            }
        } catch (error) {
            showToast(t(error.message) || t('errors.dnsmasqPortChange'), 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.classList.remove('btn-loading');
                btn.textContent = t('settings.changePort');
            }
        }
    }

    // ============================================
    // Utilities
    // ============================================
    // Text for HTML: <, >, & by the browser, and both quotes, so the result is safe inside
    // attribute values too (title="…", value="…")
    // A value as a JavaScript string argument inside an HTML attribute (onclick="f(…)")
    function jsArg(v) {
        return escapeHtml(JSON.stringify(v == null ? '' : String(v)));
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text == null ? '' : String(text);
        return div.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function clearIntervals() {
        if (state.statusInterval) {
            clearInterval(state.statusInterval);
            state.statusInterval = null;
        }
        if (state.checkInterval) {
            clearInterval(state.checkInterval);
            state.checkInterval = null;
        }
    }

    // ============================================
    // Initialization
    // ============================================
    function initApp() {
        updatePageTranslations();
        loadStatus();
        loadConfigs();
        loadSubscriptions();
        loadAutostartStatus();
        loadNetworkStatus();
        loadDonateSettings();
        
        if (window.VPNFailover?.init) window.VPNFailover.init();
        if (window.VPNFailover?.reload) window.VPNFailover.reload();
        loadMultiState();
        
        // Set link to router web interface (without port 8001)
        const routerLink = $('#router-portfwd-link');
        if (routerLink) {
            const routerUrl = `http://${window.location.hostname}/portForwarding`;
            routerLink.href = routerUrl;
        }
        
        // Status refresh interval
        state.statusInterval = setInterval(loadStatus, CONFIG.STATUS_INTERVAL);
        
    }
    
    // Load autostart status
    async function loadAutostartStatus() {
        try {
            const response = await api('/vpn.cgi/active/autostart-status');
            console.log('Autostart API response:', response);
            const autostart = response.data?.autostart ?? response.autostart;
            console.log('Autostart value:', autostart);
            if (autostart !== undefined) {
                state.autostart = autostart;
                if (elements.autostartToggle) {
                    elements.autostartToggle.checked = autostart;
                    console.log('Autostart toggle set to:', autostart);
                }
            }
        } catch (error) {
            console.error('Failed to load autostart status:', error);
        }
    }
    
    // Toggle autostart
    async function toggleAutostart(enabled) {
        try {
            const action = enabled ? 'autostart-enable' : 'autostart-disable';
            const response = await api(`/vpn.cgi/active/${action}`, { method: 'POST' });
            const autostart = response.data?.autostart ?? response.autostart;
            state.autostart = autostart;
            const message = response.data?.message ?? response.message;
            showToast(message || (enabled ? t('autostart.enabled') : t('autostart.disabled')), 'success');
        } catch (error) {
            // Revert checkbox state
            if (elements.autostartToggle) {
                elements.autostartToggle.checked = !enabled;
            }
            showToast(t('errors.withMessage', {message: error.message}), 'error');
        }
    }

    function initEventListeners() {
        initMultiMode();
        initTailscale();
        
        // Language selector
        const langSelect = document.getElementById('language-select');
        if (langSelect) {
            // Set initial value from current language
            langSelect.value = currentLanguage;
            
            langSelect.addEventListener('change', (e) => {
                setLanguage(e.target.value);
            });
        }
        
        // Apply translations on initial load
        updatePageTranslations();
        
        // Login form
        elements.loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            elements.loginError.classList.add('hidden');
            
            const username = $('#username').value;
            const password = $('#password').value;
            
            try {
                await login(username, password);
            } catch (error) {
                elements.loginError.textContent = error.message;
                elements.loginError.classList.remove('hidden');
            }
        });
        
        // Change password form
        elements.changePasswordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            elements.passwordError.classList.add('hidden');
            
            const newPassword = $('#new-password').value;
            const confirmPassword = $('#confirm-password').value;
            
            if (newPassword !== confirmPassword) {
                elements.passwordError.textContent = t('password.mismatch');
                elements.passwordError.classList.remove('hidden');
                return;
            }
            
            if (newPassword.length < 8) {
                elements.passwordError.textContent = t('password.tooShort');
                elements.passwordError.classList.remove('hidden');
                return;
            }
            
            try {
                await changePassword(newPassword);
            } catch (error) {
                elements.passwordError.textContent = error.message;
                elements.passwordError.classList.remove('hidden');
            }
        });
        
        // Auth setup form (initial setup)
        const authSetupDisableBtn = $('#auth-setup-disable');
        const authSetupPasswordBtn = $('#auth-setup-password');
        const authSetupPasswordForm = $('#auth-setup-password-form');
        const authSetupError = $('#auth-setup-error');
        
        if (authSetupDisableBtn) {
            authSetupDisableBtn.addEventListener('click', async () => {
                try {
                    await setupAuth('disabled');
                } catch (error) {
                    if (authSetupError) {
                        authSetupError.textContent = error.message;
                        authSetupError.classList.remove('hidden');
                    }
                }
            });
        }
        
        if (authSetupPasswordBtn) {
            authSetupPasswordBtn.addEventListener('click', () => {
                // Show password entry form
                authSetupPasswordForm?.classList.remove('hidden');
                authSetupPasswordBtn.classList.add('hidden');
                authSetupDisableBtn?.classList.add('hidden');
            });
        }
        
        if (authSetupPasswordForm) {
            authSetupPasswordForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const newPassword = $('#auth-setup-new-password')?.value;
                const confirmPassword = $('#auth-setup-confirm-password')?.value;
                
                if (newPassword !== confirmPassword) {
                    if (authSetupError) {
                        authSetupError.textContent = t('password.mismatch');
                        authSetupError.classList.remove('hidden');
                    }
                    return;
                }
                
                if (newPassword.length < 8) {
                    if (authSetupError) {
                        authSetupError.textContent = t('password.tooShort');
                        authSetupError.classList.remove('hidden');
                    }
                    return;
                }
                
                try {
                    await setupAuth('password', newPassword);
                } catch (error) {
                    if (authSetupError) {
                        authSetupError.textContent = error.message;
                        authSetupError.classList.remove('hidden');
                    }
                }
            });
        }
        
        // Logout
        elements.logoutBtn.addEventListener('click', logout);
        
        // Autostart toggle
        if (elements.autostartToggle) {
            elements.autostartToggle.addEventListener('change', (e) => {
                toggleAutostart(e.target.checked);
            });
        }
        
        // Settings
        elements.settingsBtn.addEventListener('click', () => {
            loadSystemInfo();
            loadWebPortSettings();
            loadListsSourceSettings();
            loadDnsmasqPortSettings();
            loadVerboseLogState();
            loadUpdateSettings();
            showModal(elements.settingsModal);
        });
        
        // Routing tile expand/collapse
        const routingTileHeader = $('.routing-tile-header');
        if (routingTileHeader) {
            routingTileHeader.addEventListener('click', (e) => {
                // Don't switch if clicked on policy control
                if (e.target.closest('.policy-btn, .policy-select')) return;
                toggleRoutingTile();
            });
        }
        
        // Load routing tile on startup
        loadRoutingTile();
        
        // Segments refresh button
        const routingRefreshBtn = $('#routing-refresh-btn');
        if (routingRefreshBtn) {
            routingRefreshBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                refreshSegmentsCache();
            });
        }
        
        $('#routing-refresh-in')?.addEventListener('click', e => { e.stopPropagation(); refreshSegmentsCache(); });
        
        // Recalculate overflow on resize
        window.addEventListener('resize', debounce(checkHeaderOverflow, 150));
        
        // Port change button
        const btnChangePort = $('#btn-change-port');
        if (btnChangePort) {
            btnChangePort.addEventListener('click', () => {
                const portInput = $('#settings-web-port');
                const newPort = portInput?.value;
                
                if (!newPort) {
                    showToast(t('errors.portRequired'), 'error');
                    return;
                }
                
                const port = parseInt(newPort);
                if (isNaN(port) || port < 1024 || port > 65535) {
                    showToast(t('errors.portRange'), 'error');
                    return;
                }
                
                // Reserved ports
                const reserved = [22, 53, 80, 222, 443, 5353, 5354, 8080, 8388];
                if (reserved.includes(port)) {
                    showToast(t('port.reserved').replace('{port}', port), 'error');
                    return;
                }
                
                showPortChangeConfirmModal(port);
            });
        }
        
        // Lists source save button (FEAT-200)
        // Device policies (B36): one delegated handler for the rows
        const devpolicyBody = $('#devpolicy-body');
        devpolicyBody?.addEventListener('click', (e) => {
            const el = e.target.closest('[data-devpolicy-do]');
            if (el) devpolicyAction(el.dataset.devpolicyDo, el.dataset.key, el);
        });
        devpolicyBody?.addEventListener('input', (e) => {
            const el = e.target.closest('[data-devpolicy-port]');
            if (!el) return;
            devpolicyState.editing[el.dataset.devpolicyPort] = el.value;
            // re-render without losing the focus: only the button and the status line change
            const pos = el.selectionStart;
            renderDevicePolicies();
            const again = $(`[data-devpolicy-port="${el.dataset.devpolicyPort}"]`);
            if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (_) {} }
        });

        // Updates (B2)
        const btnUpdateCheck = $('#btn-update-check');
        if (btnUpdateCheck) {
            btnUpdateCheck.addEventListener('click', () => checkUpdateNow());
        }

        const btnUpdateApply = $('#btn-update-apply');
        if (btnUpdateApply) {
            btnUpdateApply.addEventListener('click', () => applyUpdateNow());
        }

        const cbAutoUpdate = $('#settings-auto-update');
        if (cbAutoUpdate) {
            cbAutoUpdate.addEventListener('change', () => toggleAutoUpdate(cbAutoUpdate.checked));
        }

        const btnSaveUpdateSource = $('#btn-save-update-source');
        if (btnSaveUpdateSource) {
            btnSaveUpdateSource.addEventListener('click', () => {
                const value = $('#settings-update-source')?.value.trim() || '';
                // Empty is allowed: that is how updates are switched off entirely.
                if (value && !value.startsWith('https://')) {
                    showToast(t('errors.urlInvalid'), 'error');
                    return;
                }
                saveUpdateSource(value);
            });
        }

        const btnSaveListsSource = $('#btn-save-lists-source');
        if (btnSaveListsSource) {
            btnSaveListsSource.addEventListener('click', () => {
                const urlInput = $('#settings-lists-source-url');
                const newUrl = urlInput?.value.trim();
                
                if (!newUrl) {
                    showToast(t('errors.urlRequired'), 'error');
                    return;
                }
                
                if (!newUrl.startsWith('http://') && !newUrl.startsWith('https://')) {
                    showToast(t('errors.urlInvalid'), 'error');
                    return;
                }
                
                saveListsSource(newUrl);
            });
        }
        
        // Lists source reset button (FEAT-200)
        const btnResetListsSource = $('#btn-reset-lists-source');
        if (btnResetListsSource) {
            btnResetListsSource.addEventListener('click', () => {
                if (confirm(t('settings.confirmResetListsSource'))) {
                    resetListsSource();
                }
            });
        }
        
        // dnsmasq port change button (FEAT-202) — DANGER ZONE
        const btnChangeDnsmasqPort = $('#btn-change-dnsmasq-port');
        if (btnChangeDnsmasqPort) {
            btnChangeDnsmasqPort.addEventListener('click', () => {
                const portInput = $('#settings-dnsmasq-port');
                const newPort = portInput?.value;
                
                if (!newPort) {
                    showToast(t('errors.portRequired'), 'error');
                    return;
                }
                
                const port = parseInt(newPort);
                if (isNaN(port) || port < 1024 || port > 65535) {
                    showToast(t('errors.portRange'), 'error');
                    return;
                }
                
                // Critical confirmation dialog
                const message = t('settings.confirmChangeDnsmasqPort')
                    .replace('{port}', port)
                    .replace('{default}', '5354');
                
                if (confirm(message)) {
                    changeDnsmasqPort(port, btnChangeDnsmasqPort);
                }
            });
        }
        
        // Verbose log toggle and log download
        $('#btn-verbose-log')?.addEventListener('click', toggleVerboseLog);
        $('#logs-download-btn')?.addEventListener('click', downloadRouterLog);

        // Full backup / restore
        // JSON error body of a failed backup request, or a generic key for anything else
        async function backupError(response) {
            try {
                const data = await response.json();
                return data.error || 'backup.internal';
            } catch {
                return response.status === 401 ? 'backup.unauthorized' : 'backup.internal';
            }
        }

        $('#btn-backup-export')?.addEventListener('click', async () => {
            const btn = $('#btn-backup-export');
            btn.disabled = true;
            try {
                const response = await fetch(`${CONFIG.API_BASE}/backup.cgi/export`, { credentials: 'same-origin' });
                if (!response.ok || !(response.headers.get('Content-Type') || '').includes('gzip')) {
                    throw new Error(await backupError(response));
                }
                const name = (response.headers.get('Content-Disposition') || '').match(/filename="([^"]+)"/)?.[1]
                    || 'vpn-manager-backup.tar.gz';
                const url = URL.createObjectURL(await response.blob());
                const link = document.createElement('a');
                link.href = url;
                link.download = name;
                document.body.appendChild(link);
                link.click();
                link.remove();
                setTimeout(() => URL.revokeObjectURL(url), 10000);
                showToast(t('backup.downloadStarted'), 'success');
            } catch (error) {
                showToast(`${t('backup.downloadFailed')}: ${t(error.message)}`, 'error', 8000);
            } finally {
                btn.disabled = false;
            }
        });

        $('#backup-restore-file')?.addEventListener('change', (e) => {
            const name = e.target.files?.[0]?.name || '';
            const el = $('#backup-file-name');
            el.textContent = name;
            el.classList.toggle('hidden', !name);
        });

        $('#btn-backup-restore')?.addEventListener('click', async () => {
            const btn = $('#btn-backup-restore');
            const file = $('#backup-restore-file')?.files?.[0];
            if (!file) {
                showToast(t('backup.chooseFile'), 'error');
                return;
            }
            if (!confirm(t('backup.confirmRestore'))) return;

            const hwid = $('#backup-restore-hwid')?.checked ? '1' : '0';
            btn.disabled = true;
            try {
                const response = await fetch(`${CONFIG.API_BASE}/backup.cgi/restore?hwid=${hwid}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/octet-stream' },
                    body: file,
                    credentials: 'same-origin'
                });
                if (!response.ok) {
                    throw new Error(await backupError(response));
                }
                const data = await response.json();
                if (!data.success) {
                    throw new Error(data.error || 'backup.internal');
                }
                showToast(t('backup.restored', data.data), 'success', 8000);
                if (data.data.active_missing) {
                    showToast(t('backup.activeMissing'), 'warning', 10000);
                }
                setTimeout(() => window.location.reload(), 3000);
            } catch (error) {
                showToast(`${t('backup.restoreFailed')}: ${t(error.message)}`, 'error', 8000);
            } finally {
                btn.disabled = false;
            }
        });

        // Settings password form
        $('#settings-password-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const currentPassword = $('#settings-current-password').value;
            const newPassword = $('#settings-new-password').value;
            const confirmPassword = $('#settings-confirm-password').value;
            
            if (newPassword !== confirmPassword) {
                showToast(t('errors.passwordMismatch'), 'error');
                return;
            }
            
            await changePasswordFromSettings(currentPassword, newPassword);
        });
        
        // Auth mode settings
        const authModeDisabled = $('#auth-mode-disabled');
        const authModePassword = $('#auth-mode-password');
        const enablePasswordForm = $('#enable-password-form');
        const btnEnablePassword = $('#btn-enable-password');
        const btnDisablePassword = $('#btn-disable-password');
        const btnCancelEnable = $('#btn-cancel-enable');
        
        // Show correct mode when opening settings
        elements.settingsBtn?.addEventListener('click', () => {
            updateAuthModeUI();
        });
        
        function updateAuthModeUI() {
            if (authModeDisabled && authModePassword && enablePasswordForm) {
                authModeDisabled.classList.add('hidden');
                authModePassword.classList.add('hidden');
                enablePasswordForm.classList.add('hidden');
                
                if (state.authMode === 'disabled') {
                    authModeDisabled.classList.remove('hidden');
                } else {
                    authModePassword.classList.remove('hidden');
                }
            }
        }
        
        btnEnablePassword?.addEventListener('click', () => {
            authModeDisabled?.classList.add('hidden');
            enablePasswordForm?.classList.remove('hidden');
        });
        
        btnCancelEnable?.addEventListener('click', () => {
            enablePasswordForm?.classList.add('hidden');
            authModeDisabled?.classList.remove('hidden');
        });
        
        btnDisablePassword?.addEventListener('click', async () => {
            const currentPassword = $('#settings-current-password').value;
            if (!currentPassword) {
                showToast(t('errors.currentPasswordRequired'), 'error');
                return;
            }
            
            try {
                let success;
                try {
                    success = await changeAuthMode('disabled', null, currentPassword);
                } catch (error) {
                    // B8: VPN clients can reach the panel — only after an explicit warning
                    if (error.message !== 'errors.vpnLanAccessPasswordRisk') throw error;
                    if (!confirm(t('server.lanAccessDisablePasswordConfirm'))) return;
                    success = await changeAuthMode('disabled', null, currentPassword, true);
                }
                if (success) {
                    updateAuthModeUI();
                    $('#settings-current-password').value = '';
                }
            } catch (error) {
                showToast(t(error.message) || error.message, 'error');
            }
        });
        
        enablePasswordForm?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const newPassword = $('#enable-new-password').value;
            const confirmPassword = $('#enable-confirm-password').value;
            const errorEl = $('#enable-password-error');
            
            if (newPassword !== confirmPassword) {
                if (errorEl) {
                    errorEl.textContent = t('password.mismatch');
                    errorEl.classList.remove('hidden');
                }
                return;
            }
            
            if (newPassword.length < 8) {
                if (errorEl) {
                    errorEl.textContent = t('password.tooShort');
                    errorEl.classList.remove('hidden');
                }
                return;
            }
            
            try {
                const success = await changeAuthMode('password', newPassword);
                if (success) {
                    updateAuthModeUI();
                    $('#enable-new-password').value = '';
                    $('#enable-confirm-password').value = '';
                    errorEl?.classList.add('hidden');
                }
            } catch (error) {
                if (errorEl) {
                    errorEl.textContent = error.message;
                    errorEl.classList.remove('hidden');
                }
            }
        });
        
        // ============================================
        // Recovery handlers
        // ============================================
        
        // "Forgot password?" link
        elements.forgotPasswordLink?.addEventListener('click', (e) => {
            e.preventDefault();
            showScreen('recovery');
        });
        
        // Back to login link
        elements.backToLoginLink?.addEventListener('click', (e) => {
            e.preventDefault();
            showScreen('login');
        });
        
        // Recovery form submit
        elements.recoveryForm?.addEventListener('submit', async (e) => {
            e.preventDefault();
            elements.recoveryError?.classList.add('hidden');
            
            const code = elements.recoveryCodeInput?.value?.trim();
            if (!code) {
                elements.recoveryError.textContent = t('password.enterRecovery');
                elements.recoveryError?.classList.remove('hidden');
                return;
            }
            
            try {
                const data = await api('/auth.cgi/recover', {
                    method: 'POST',
                    body: JSON.stringify({ recovery_code: code })
                });
                
                if (data.success) {
                    showToast(t('success.accessRestored'), 'success');
                    elements.recoveryCodeInput.value = '';
                    showScreen('login');
                    // Fill login fields
                    $('#username').value = 'admin';
                    $('#password').value = '';
                    $('#password').focus();
                }
            } catch (error) {
                elements.recoveryError.textContent = error.message;
                elements.recoveryError?.classList.remove('hidden');
            }
        });
        
        // Recovery code modal: copy button
        elements.copyRecoveryCodeBtn?.addEventListener('click', async () => {
            const code = elements.recoveryCodeDisplay?.textContent;
            if (code) {
                try {
                    await navigator.clipboard.writeText(code);
                    showToast(t('success.codeCopied'), 'success');
                } catch (err) {
                    // Fallback for old browsers
                    const textArea = document.createElement('textarea');
                    textArea.value = code;
                    document.body.appendChild(textArea);
                    textArea.select();
                    document.execCommand('copy');
                    document.body.removeChild(textArea);
                    showToast(t('success.codeCopied'), 'success');
                }
            }
        });
        
        // Recovery code modal: confirm button
        elements.recoveryCodeConfirmBtn?.addEventListener('click', () => {
            hideModal(elements.recoveryCodeModal);
            showScreen('main');
            initApp();
            showToast(t('success.passwordSet'), 'success');
        });
        
        // Onboarding tooltip: dismiss button
        elements.onboardingDismiss?.addEventListener('click', () => {
            dismissOnboarding();
        });
        
        // Tab navigation
        elements.tabs.forEach(tab => {
            tab.addEventListener('click', () => switchTab(tab.dataset.tab));
        });
        
        // Modal close buttons
        $$('[data-close]').forEach(btn => {
            btn.addEventListener('click', () => {
                hideAllModals();
            });
        });
        
        // Modal overlay click — only close if mousedown also started on the overlay
        let overlayMouseDownTarget = null;
        elements.modalOverlay.addEventListener('mousedown', (e) => {
            overlayMouseDownTarget = e.target;
        });
        elements.modalOverlay.addEventListener('click', (e) => {
            if (e.target === elements.modalOverlay && overlayMouseDownTarget === elements.modalOverlay) {
                hideAllModals();
            }
            overlayMouseDownTarget = null;
        });
        
        // Add config button
        elements.addConfigBtn.addEventListener('click', () => openConfigModal());
        
        // Start VPN button
        const startVpnBtn = $('#start-vpn-btn');
        if (startVpnBtn) {
            startVpnBtn.addEventListener('click', () => startVpn());
        }
        
        // Stop VPN button
        const stopVpnBtn = $('#stop-vpn-btn');
        if (stopVpnBtn) {
            stopVpnBtn.addEventListener('click', () => stopVpn());
        }
        
        // Check IP button
        const checkIpBtn = $('#check-ip-btn');
        if (checkIpBtn) {
            checkIpBtn.addEventListener('click', () => checkVpnIp());
        }
        
        // IPv6 toggle button
        const ipv6ToggleBtn = $('#ipv6-toggle-btn');
        if (ipv6ToggleBtn) {
            ipv6ToggleBtn.addEventListener('click', () => toggleIPv6());
        }
        
        // Open port button
        const openPortBtn = $('#open-port-btn');
        if (openPortBtn) {
            openPortBtn.addEventListener('click', () => openPort8388());
        }
        
        // Import URL button
        const importUrlBtn = $('#import-url-btn');
        if (importUrlBtn) {
            importUrlBtn.addEventListener('click', () => openImportModal());
        }
        
        // Import modal buttons
        const importParseBtn = $('#import-parse-btn');
        const importSaveBtn = $('#import-save-btn');
        if (importParseBtn) {
            importParseBtn.addEventListener('click', () => parseImportUrl());
        }
        if (importSaveBtn) {
            importSaveBtn.addEventListener('click', () => saveImportedConfig());
        }
        
        // Subscription buttons
        const subPreviewBtn = $('#subscription-preview-btn');
        const subSaveBtn = $('#subscription-save-btn');
        if (subPreviewBtn) {
            subPreviewBtn.addEventListener('click', () => previewSubscription());
        }
        if (subSaveBtn) {
            subSaveBtn.addEventListener('click', () => saveSubscription());
        }

        // B24: Enter in the import window — first it checks, once the check has
        // passed the next Enter adds. A changed link must be checked again first.
        ['#import-url', '#subscription-url'].forEach(sel => {
            const input = $(sel);
            if (!input) return;
            input.addEventListener('input', () => {
                if (sel === '#import-url') {
                    if (importSaveBtn) importSaveBtn.disabled = true;
                    if (subSaveBtn) subSaveBtn.disabled = true;
                    applyImportLinkKind();
                }
                if (sel === '#subscription-url' && subSaveBtn) subSaveBtn.disabled = true;
            });
        });
        const importModal = $('#import-modal');
        if (importModal) {
            importModal.addEventListener('keydown', (e) => {
                if (e.key !== 'Enter' || e.isComposing || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
                const target = e.target;
                if (!target || target.tagName !== 'INPUT' || target.type === 'checkbox' || target.type === 'file') return;
                const onSubscription = subSaveBtn && subSaveBtn.style.display !== 'none';
                const checkBtn = onSubscription ? subPreviewBtn : importParseBtn;
                const addBtn = onSubscription ? subSaveBtn : importSaveBtn;
                e.preventDefault();
                if (addBtn && !addBtn.disabled) addBtn.click();
                else if (checkBtn && !checkBtn.disabled) checkBtn.click();
            });
        }
        
        // Auto-update checkbox toggle for interval
        const autoUpdateCheckbox = $('#subscription-auto-update');
        if (autoUpdateCheckbox) {
            autoUpdateCheckbox.addEventListener('change', (e) => {
                const intervalGroup = $('#subscription-interval-group');
                if (intervalGroup) {
                    intervalGroup.style.display = e.target.checked ? '' : 'none';
                }
            });
        }
        
        // Import tabs
        $$('.import-tab').forEach(tab => {
            tab.addEventListener('click', () => switchImportTab(tab.dataset.importTab));
        });
        
        // File input handler
        const fileInput = $('#import-file');
        const fileUploadArea = $('#file-upload-area');
        const fileContentArea = $('#import-file-content');
        const fileNameDisplay = $('#file-name');
        
        if (fileInput) {
            fileInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file) {
                    fileNameDisplay.textContent = file.name;
                    fileNameDisplay.classList.remove('hidden');
                    
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        if (fileContentArea) {
                            fileContentArea.value = event.target.result;
                        }
                    };
                    reader.readAsText(file);
                }
            });
        }
        
        if (fileUploadArea) {
            fileUploadArea.addEventListener('dragover', (e) => {
                e.preventDefault();
                fileUploadArea.classList.add('dragover');
            });
            fileUploadArea.addEventListener('dragleave', () => {
                fileUploadArea.classList.remove('dragover');
            });
            fileUploadArea.addEventListener('drop', (e) => {
                e.preventDefault();
                fileUploadArea.classList.remove('dragover');
                const file = e.dataTransfer.files[0];
                if (file && fileInput) {
                    // Create a new FileList-like object
                    const dataTransfer = new DataTransfer();
                    dataTransfer.items.add(file);
                    fileInput.files = dataTransfer.files;
                    fileInput.dispatchEvent(new Event('change'));
                }
            });
        }
        
        // Config form
        elements.configForm.addEventListener('submit', (e) => {
            e.preventDefault();
            saveConfig(new FormData(e.target));
        });
        
        // IPv6 checkbox — show warning on change
        const ipv6Checkbox = $('#config-ipv6');
        const ipv6WarningBanner = $('#ipv6-warning-banner');
        if (ipv6Checkbox && ipv6WarningBanner) {
            ipv6Checkbox.addEventListener('change', () => {
                const initialValue = ipv6Checkbox.dataset.initialValue;
                const currentValue = String(ipv6Checkbox.checked);
                if (initialValue !== currentValue) {
                    ipv6WarningBanner.style.display = 'block';
                } else {
                    ipv6WarningBanner.style.display = 'none';
                }
            });
        }
        
        // Password toggle
        $$('.toggle-password').forEach(btn => {
            btn.addEventListener('click', () => {
                const input = btn.previousElementSibling;
                input.type = input.type === 'password' ? 'text' : 'password';
            });
        });
        
        // Protocol selector
        const protocolSelect = $('#config-protocol');
        if (protocolSelect) {
            protocolSelect.addEventListener('change', (e) => {
                showProtocolFields(e.target.value);
            });
            
            // Hide AmneziaWG option if disabled (bug in sing-box-extended wireguard-go)
            if (!CONFIG.AMNEZIAWG_ENABLED) {
                const awgOption = protocolSelect.querySelector('option[value="amneziawg"]');
                if (awgOption) {
                    awgOption.style.display = 'none';
                    awgOption.disabled = true;
                }
            }
        }
        
        // B74: another disguise: the "other settings" of the previous one do not fit it, and UDP
        // goes its usual way, unless the owner chose another
        $('#ss-plugin')?.addEventListener('change', e => {
            $('#ss-plugin-extra').value = '';
            if (!ssUotChosen) $('#ss-udp-over-tcp').checked = ssUotUsual(e.target.value);
            ssPluginShow();
        });
        $('#ss-udp-over-tcp')?.addEventListener('change', () => { ssUotChosen = true; });
        
        // VLESS TLS toggle
        const vlessTls = $('#vless-tls');
        if (vlessTls) {
            vlessTls.addEventListener('change', (e) => {
                const tlsOptions = $('#vless-tls-options');
                if (tlsOptions) {
                    tlsOptions.classList.toggle('hidden', !e.target.checked);
                }
            });
        }
        
        // VLESS security (TLS vs Reality)
        const vlessSecurity = $('#vless-security');
        if (vlessSecurity) {
            vlessSecurity.addEventListener('change', (e) => {
                const realityOptions = $('#vless-reality-options');
                if (realityOptions) {
                    realityOptions.classList.toggle('hidden', e.target.value !== 'reality');
                }
            });
        }
        
        // VMess TLS toggle
        const vmessTls = $('#vmess-tls');
        if (vmessTls) {
            vmessTls.addEventListener('change', (e) => {
                const tlsOptions = $('#vmess-tls-options');
                if (tlsOptions) {
                    tlsOptions.classList.toggle('hidden', !e.target.checked);
                }
            });
        }
        
        // Subtabs (domains types)
        elements.subtabs.forEach(tab => {
            tab.addEventListener('click', () => switchDomainsSubtab(tab.dataset.subtab));
        });
        
        // Domains editor - TCP+UDP
        if (elements.domainsEditorTcpUdp) {
            elements.domainsEditorTcpUdp.addEventListener('input', () => updateLineNumbers('tcpudp'));
            elements.domainsEditorTcpUdp.addEventListener('scroll', () => {
                if (elements.lineNumbersTcpUdp) {
                    elements.lineNumbersTcpUdp.style.top = -elements.domainsEditorTcpUdp.scrollTop + 'px';
                }
            });
        }
        
        // Domains editor - UDP-only
        if (elements.domainsEditorUdpOnly) {
            elements.domainsEditorUdpOnly.addEventListener('input', () => updateLineNumbers('udponly'));
            elements.domainsEditorUdpOnly.addEventListener('scroll', () => {
                if (elements.lineNumbersUdpOnly) {
                    elements.lineNumbersUdpOnly.style.top = -elements.domainsEditorUdpOnly.scrollTop + 'px';
                }
            });
        }
        
        // Save buttons for domains
        $('#dnspin-save-btn')?.addEventListener('click', saveDnsPinned);
        initListTable();
        if (elements.domainsSaveTcpUdpBtn) {
            elements.domainsSaveTcpUdpBtn.addEventListener('click', () => saveDomains('tcpudp'));
        }
        if (elements.domainsSaveUdpOnlyBtn) {
            elements.domainsSaveUdpOnlyBtn.addEventListener('click', () => saveDomains('udponly'));
        }
        
        // Subnets subtabs
        if (elements.subnetsSubtabs) {
            elements.subnetsSubtabs.forEach(tab => {
                tab.addEventListener('click', () => switchSubnetsSubtab(tab.dataset.subtab));
            });
        }

        // B1: mode tabs, list selector and swap link (shared by Domains and Subnets tabs)
        $$('.list-mode-tab').forEach(btn => {
            btn.addEventListener('click', () => switchListMode(btn.dataset.listMode));
        });
        $$('.list-binding-select').forEach(select => {
            select.addEventListener('change', handleListBindingChange);
        });
        $$('.list-swap-btn').forEach(btn => {
            btn.addEventListener('click', swapListBinding);
        });
        // "Segments" links sit inside translated texts, so they are caught here
        document.addEventListener('click', (e) => {
            if (!e.target.closest('[data-goto-segments]')) return;
            e.preventDefault();
            goToSegments();
        });
        updateListModeUI();
        
        // Subnets editor - TCP+UDP
        if (elements.subnetsEditorTcpUdp) {
            elements.subnetsEditorTcpUdp.addEventListener('input', () => updateSubnetLineNumbers('tcpudp'));
            elements.subnetsEditorTcpUdp.addEventListener('scroll', () => {
                if (elements.lineNumbersSubnetsTcpUdp) {
                    elements.lineNumbersSubnetsTcpUdp.style.top = -elements.subnetsEditorTcpUdp.scrollTop + 'px';
                }
            });
        }
        
        // Subnets editor - UDP-only
        if (elements.subnetsEditorUdpOnly) {
            elements.subnetsEditorUdpOnly.addEventListener('input', () => updateSubnetLineNumbers('udponly'));
            elements.subnetsEditorUdpOnly.addEventListener('scroll', () => {
                if (elements.lineNumbersSubnetsUdpOnly) {
                    elements.lineNumbersSubnetsUdpOnly.style.top = -elements.subnetsEditorUdpOnly.scrollTop + 'px';
                }
            });
        }
        
        // Save buttons for subnets
        if (elements.subnetsSaveTcpUdpBtn) {
            elements.subnetsSaveTcpUdpBtn.addEventListener('click', () => saveSubnets('tcpudp'));
        }
        if (elements.subnetsSaveUdpOnlyBtn) {
            elements.subnetsSaveUdpOnlyBtn.addEventListener('click', () => saveSubnets('udponly'));
        }
        
        // File upload/download for domains
        setupFileHandlers('domains', 'tcpudp', elements.domainsEditorTcpUdp);
        setupFileHandlers('domains', 'udponly', elements.domainsEditorUdpOnly);
        
        // File upload/download for subnets
        setupFileHandlers('subnets', 'tcpudp', elements.subnetsEditorTcpUdp);
        setupFileHandlers('subnets', 'udponly', elements.subnetsEditorUdpOnly);
        
        // Add device button — DISABLED
        // elements.addDeviceBtn.addEventListener('click', openDeviceModal);
        
        // Device form — DISABLED
        // elements.deviceForm.addEventListener('submit', (e) => {
        //     e.preventDefault();
        //     addDevice(new FormData(e.target));
        // });
        
        // VPN Server (ssserver) buttons
        const ssserverStartBtn = $('#ssserver-start-btn');
        const ssserverStopBtn = $('#ssserver-stop-btn');
        const ssserverRestartBtn = $('#ssserver-restart-btn');
        const addSSUserBtn = $('#add-ssuser-btn');
        const ssUserForm = $('#ssuser-form');
        
        if (ssserverStartBtn) {
            ssserverStartBtn.addEventListener('click', ssserverStart);
        }
        if (ssserverStopBtn) {
            ssserverStopBtn.addEventListener('click', ssserverStop);
        }
        if (ssserverRestartBtn) {
            ssserverRestartBtn.addEventListener('click', ssserverRestart);
        }
        if (addSSUserBtn) {
            addSSUserBtn.addEventListener('click', openSSUserModal);
        }
        const exportBtn = $('#export-ssusers-btn');
        if (exportBtn) {
            exportBtn.addEventListener('click', openExportSSUsersModal);
        }
        const importBtn = $('#import-ssusers-btn');
        if (importBtn) {
            importBtn.addEventListener('click', openImportSSUsersModal);
        }
        const exportConfirmBtn = $('#export-ssusers-confirm-btn');
        if (exportConfirmBtn) {
            exportConfirmBtn.addEventListener('click', confirmExportSSUsers);
        }
        const exportSelectAll = $('#export-ssusers-selectall');
        if (exportSelectAll) {
            exportSelectAll.addEventListener('change', (e) => {
                $$('#export-ssusers-list input[type="checkbox"][data-username]').forEach(cb => {
                    cb.checked = e.target.checked;
                });
            });
        }
        const importConfirmBtn = $('#import-ssusers-confirm-btn');
        if (importConfirmBtn) {
            importConfirmBtn.addEventListener('click', confirmImportSSUsers);
        }

        // Configuration export
        const exportConfigsBtn = $('#export-configs-btn');
        if (exportConfigsBtn) {
            exportConfigsBtn.addEventListener('click', openExportConfigsModal);
        }
        const exportConfigsConfirm = $('#export-configs-confirm-btn');
        if (exportConfigsConfirm) {
            exportConfigsConfirm.addEventListener('click', confirmExportConfigs);
        }
        const exportConfigsCopy = $('#export-configs-copy-btn');
        if (exportConfigsCopy) {
            exportConfigsCopy.addEventListener('click', copyExportConfigsText);
        }
        const exportConfigsBack = $('#export-configs-back-btn');
        if (exportConfigsBack) {
            exportConfigsBack.addEventListener('click', () => showExportConfigsStep('select'));
        }
        const exportConfigsSelectAll = $('#export-configs-selectall');
        if (exportConfigsSelectAll) {
            exportConfigsSelectAll.addEventListener('change', (e) => {
                $$('#export-configs-list input[type="checkbox"]').forEach(cb => {
                    cb.checked = e.target.checked;
                });
            });
        }
        // The download buttons are rendered per export, so delegate instead of
        // rebinding them each time the result view is filled in.
        const exportConfigsFilesList = $('#export-configs-files-list');
        if (exportConfigsFilesList) {
            exportConfigsFilesList.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-export-file]');
                if (btn) downloadExportConfigFile(Number(btn.dataset.exportFile));
            });
        }
        const importFileInput = $('#import-ssusers-file');
        if (importFileInput) {
            importFileInput.addEventListener('change', previewImportSSUsersFile);
        }
        if (ssUserForm) {
            ssUserForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const name = $('#ssuser-name').value.trim();
                const type = ($('#ssuser-type') || {}).value || 'tls';
                if (name) {
                    const submitBtn = ssUserForm.querySelector('button[type="submit"]');
                    if (submitBtn) {
                        submitBtn.disabled = true;
                        submitBtn.textContent = '...';
                    }
                    try {
                        await addSSUser(name, type);
                    } finally {
                        if (submitBtn) {
                            submitBtn.disabled = false;
                            submitBtn.textContent = t('vpn.add');
                        }
                    }
                }
            });
        }
        
        // VPN Server Port Change (FEAT-201; B38: one row per connection type)
        document.querySelectorAll('[data-port-type]').forEach(btnChangeServerPort => {
            btnChangeServerPort.addEventListener('click', () => {
                const ptype = btnChangeServerPort.dataset.portType;
                const portInput = $(`#server-port-${ptype}`);
                const newPort = portInput?.value;
                
                if (!newPort) {
                    showToast(t('errors.portRequired'), 'error');
                    return;
                }
                
                const port = parseInt(newPort);
                if (isNaN(port) || port < 1024 || port > 65535) {
                    showToast(t('errors.portRange'), 'error');
                    return;
                }
                
                // Confirmation dialog with warning
                const typeName = t({ws: 'server.portLabelWs', tls: 'server.portLabelTls', xhttp: 'server.portLabelXhttp', reality: 'server.portLabelReality'}[ptype]);
                if (confirm(t('server.portChangeWarningType').replace('{type}', typeName).replace('{port}', port))) {
                    changeServerPort(port, btnChangeServerPort, ptype);
                }
            });
        });
        
        // Rename user form
        const ssUserRenameForm = $('#ssuser-rename-form');
        if (ssUserRenameForm) {
            ssUserRenameForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await confirmRenameSSUser();
            });
        }
        
        // Delete user confirm button
        const ssUserDeleteBtn = $('#ssuser-delete-confirm-btn');
        if (ssUserDeleteBtn) {
            ssUserDeleteBtn.addEventListener('click', async () => {
                await confirmDeleteSSUser();
            });
        }
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                hideAllModals();
            }
        });
        
        // Donate button
        const donateBtn = $('#donate-btn');
        if (donateBtn) {
            donateBtn.addEventListener('click', openDonateModal);
        }
        
        // Donate copy button
        const donateCopyBtn = $('#donate-copy-btn');
        if (donateCopyBtn) {
            donateCopyBtn.addEventListener('click', () => {
                if (state.usdtWallet) {
                    copyToClipboard(state.usdtWallet);
                    showToast(t('donate.copied'), 'success');
                }
            });
        }
        
        // Logs button
        const logsBtn = $('#logs-btn');
        if (logsBtn) {
            logsBtn.addEventListener('click', openLogsModal);
        }
        
        // Logs tabs
        $$('.logs-tab').forEach(tab => {
            tab.addEventListener('click', () => loadLog(tab.dataset.log));
        });
        
        // Logs refresh button
        const logsRefreshBtn = $('#logs-refresh-btn');
        if (logsRefreshBtn) {
            logsRefreshBtn.addEventListener('click', () => loadLog(state.currentLogName));
        }
        
        // Logs copy button
        const logsCopyBtn = $('#logs-copy-btn');
        if (logsCopyBtn) {
            logsCopyBtn.addEventListener('click', copyCurrentLog);
        }
        
        // Logs clear button
        const logsClearBtn = $('#logs-clear-btn');
        if (logsClearBtn) {
            logsClearBtn.addEventListener('click', clearCurrentLog);
        }
        
        // Logs clear all button
        const logsClearAllBtn = $('#logs-clear-all-btn');
        if (logsClearAllBtn) {
            logsClearAllBtn.addEventListener('click', clearAllLogs);
        }
        
        // File upload handlers
        $$('.file-upload-input').forEach(input => {
            input.addEventListener('change', handleFileUpload);
        });
        
        // File download handlers
        $$('[data-download]').forEach(btn => {
            btn.addEventListener('click', handleFileDownload);
        });
    }
    
    function handleFileUpload(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        const targetId = e.target.dataset.target;
        const textarea = $(`#${targetId}`);
        if (!textarea) return;
        
        const reader = new FileReader();
        reader.onload = (event) => {
            const content = event.target.result;
            if (textarea.value.trim() && !confirm(t('lists.replaceConfirm'))) {
                textarea.value = textarea.value.trim() + '\n' + content;
            } else {
                textarea.value = content;
            }
            textarea.dispatchEvent(new Event('input'));
            showToast(t('lists.fileLoaded').replace('{file}', file.name), 'success');
        };
        reader.onerror = () => showToast(t('errors.readFile'), 'error');
        reader.readAsText(file);
        e.target.value = '';
    }
    
    function handleFileDownload(e) {
        const targetId = e.currentTarget.dataset.download;
        const filename = e.currentTarget.dataset.filename || 'list.txt';
        const textarea = $(`#${targetId}`);
        
        if (!textarea || !textarea.value.trim()) {
            showToast(t('warning.listEmpty'), 'warning');
            return;
        }
        
        const blob = new Blob([textarea.value], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast(t('lists.fileDownloaded').replace('{file}', filename), 'success');
    }
    
    function copyCurrentLog() {
        const logsOutput = $('#logs-output');
        if (logsOutput && logsOutput.textContent) {
            copyToClipboard(logsOutput.textContent);
        } else {
            showToast(t('warning.logEmpty'), 'warning');
        }
    }

    // Start application
    document.addEventListener('DOMContentLoaded', () => {
        initEventListeners();
        checkAuth();
    });

    // ============================================
    // VPN Server (ssserver) Functions
    // ============================================
    
    async function loadSSServerStatus() {
        try {
            console.log('Loading VPN Server status...');
            const response = await fetch(`${CONFIG.API_BASE}/vpnserver.cgi`);
            if (!response.ok) {
                console.error('VPN Server status response not ok:', response.status);
                return;
            }
            
            const data = await response.json();
            console.log('VPN Server status loaded:', data);
            state.ssserver = data;
            updateSSServerUI();
            console.log('VPN Server UI updated');
        } catch (error) {
            console.error('Failed to load VPN Server status:', error);
        }
    }
    
    // B8: what VPN-server clients can reach at home — off / panel / lan
    const VPN_LAN_MODES = ['off', 'panel', 'lan'];

    async function loadVpnLanAccess() {
        const select = $('#vpn-lan-access-select');
        const btn = $('#btn-vpn-lan-access');
        if (!select || !btn) return;
        if (!btn.dataset.bound) {
            btn.dataset.bound = '1';
            btn.addEventListener('click', () => saveVpnLanAccess(select.value));
        }
        const status = $('#vpn-lan-access-status');
        try {
            const data = await api('/settings.cgi');
            const d = data.success && data.data ? data.data : {};
            if (!VPN_LAN_MODES.includes(d.vpn_lan_access)) throw new Error('errors.vpnLanAccessFailed');
            state.vpnLanAccess = d.vpn_lan_access;
            select.value = state.vpnLanAccess;
            select.disabled = false;
            btn.disabled = false;
            // Chosen, but not given: the panel has no password (after a recovery or a reinstall)
            const inactive = state.vpnLanAccess !== 'off' && d.vpn_lan_access_active === 'off';
            if (status) {
                status.textContent = inactive ? t('server.lanAccessInactive') : '';
                status.classList.toggle('hidden', !inactive);
            }
            // Where the panel opens from a phone on the VPN (no VPN-client settings needed)
            const address = $('#vpn-lan-access-address');
            const active = d.vpn_lan_access_active && d.vpn_lan_access_active !== 'off';
            if (address) {
                address.textContent = active && d.vpn_panel_name && d.vpn_panel_ip && d.web_port
                    ? `${t('server.lanAccessPanelAddress')} http://${d.vpn_panel_name}:${d.web_port} ` +
                      `(${t('server.lanAccessPanelOr')} http://${d.vpn_panel_ip}:${d.web_port})`
                    : '';
                address.classList.toggle('hidden', !address.textContent);
            }
        } catch (error) {
            console.error('Failed to load VPN LAN access:', error);
            // Do not show "no access" when the real value is unknown
            select.disabled = true;
            btn.disabled = true;
        }
    }

    async function saveVpnLanAccess(mode) {
        if (!VPN_LAN_MODES.includes(mode)) return;
        const select = $('#vpn-lan-access-select');
        const btn = $('#btn-vpn-lan-access');
        btn.disabled = true;
        select.disabled = true;
        try {
            const data = await api('/settings.cgi/vpn-lan-access', {
                method: 'POST',
                body: JSON.stringify({ mode })
            });
            if (data.success === false) {
                throw new Error(data.error || 'errors.vpnLanAccessFailed');
            }
            state.vpnLanAccess = mode;
            showToast(t('server.lanAccessSaved'), 'success');
            // Status line and panel address follow the new state
            loadVpnLanAccess();
        } catch (error) {
            if (error.message === 'errors.vpnLanAccessNeedsPassword') {
                // No password yet: open the settings with the form for setting one
                showToast(t('errors.vpnLanAccessNeedsPassword'), 'warning', 10000);
                elements.settingsBtn?.click();
                setTimeout(() => $('#btn-enable-password')?.click(), 50);
            } else {
                // t() returns the key itself when there is no text for it
                const text = t(error.message);
                showToast(text && text !== error.message ? text : t('errors.vpnLanAccessFailed'), 'error');
            }
        } finally {
            btn.disabled = false;
            select.disabled = false;
            // On error the setting is unchanged and the select goes back
            select.value = state.vpnLanAccess || 'off';
        }
    }

    // ============================================
    // Tailscale (B61), a subtab of "VPN server"
    // ============================================
    const TS_POLICIES = ['direct', 'split', 'vpnprimary', 'fullvpn'];
    const ts = { timer: null, shown: '', data: null, busy: false };

    function switchServerSubtab(name) {
        $$('.subtab[data-srvtab]').forEach(b => b.classList.toggle('active', b.dataset.srvtab === name));
        $('#srvtab-users')?.classList.toggle('hidden', name !== 'users');
        $('#srvtab-tailscale')?.classList.toggle('hidden', name !== 'tailscale');
        clearTimeout(ts.timer);
        if (name === 'tailscale') loadTailscale();
    }

    function tsVisible() {
        return state.currentTab === 'server' && !$('#srvtab-tailscale')?.classList.contains('hidden');
    }

    async function loadTailscale() {
        clearTimeout(ts.timer);
        if (!tsVisible()) return;
        let wait = 15000;
        try {
            const data = await api('/tailscale.cgi');
            if (!ts.busy) renderTailscale(data.data);
            const d = data.data;
            // While something is going on the page follows it closely
            if (d.job_state === 'running' || d.auth_url || (d.exit && !d.exit_approved) || (d.managed && !d.online)) wait = 3000;
        } catch (error) {
            if (!ts.data) $('#ts-view').innerHTML = `<p class="ts-p ts-err">${escapeHtml(t(error.message))}</p>`;
            wait = 5000;
        }
        clearTimeout(ts.timer);
        if (tsVisible()) ts.timer = setTimeout(loadTailscale, document.hidden ? 60000 : wait);
    }

    function tsHead(dot, text) {
        return `<div class="ts-state"><span class="ts-dot ${dot}"></span><h3>${escapeHtml(text)}</h3></div>`;
    }
    function tsButton(act, key, cls = 'btn-primary') {
        return `<button type="button" class="btn ${cls}" data-ts="${act}">${escapeHtml(t(key))}</button>`;
    }
    function tsBlock(head, text, buttons) {
        return `<div class="section-block">${head}<p class="ts-p">${escapeHtml(t(text))}</p>` +
            (buttons ? `<div class="ts-btns">${buttons}</div>` : '') + '</div>';
    }

    function tailscaleHtml(d) {
        const err = d.job_state === 'error' && d.job_error
            ? `<p class="ts-p ts-err">${escapeHtml(t(d.job_error))}</p>` : '';
        const removeBtn = tsButton('remove', 'ts.remove', 'btn-danger');

        if (d.job_state === 'running' && (d.job === 'install' || d.job === 'adopt')) {
            return tsBlock(tsHead('wait', t('ts.installing')), 'ts.installingInfo');
        }
        if (d.job_state === 'running' && d.job === 'remove') {
            return `<div class="section-block">${tsHead('wait', t('ts.removing'))}</div>`;
        }
        if (!d.managed) {
            return (d.installed
                ? tsBlock(tsHead('', t('ts.foreign')), 'ts.foreignInfo', tsButton('adopt', 'ts.adopt'))
                : tsBlock(tsHead('', t('ts.notInstalled')), 'ts.installInfo', tsButton('install', 'ts.install'))) + err;
        }
        if (!d.running) {
            return tsBlock(tsHead('wait', t('ts.stopped')), 'ts.stoppedInfo', removeBtn) + err;
        }
        if (d.state !== 'Running') {
            if (d.job_state === 'running' && d.job === 'login') {
                // Only an https link of Tailscale itself is ever offered for a click
                if (!/^https:\/\/login\.tailscale\.com\//.test(d.auth_url)) {
                    return tsBlock(tsHead('wait', t('ts.waitLink')), 'ts.waitLinkInfo', tsButton('cancel', 'ts.cancel', 'btn-secondary'));
                }
                const url = escapeHtml(d.auth_url);
                return `<div class="section-block">${tsHead('wait', t('ts.waitLogin'))}
                    <ol class="ts-steps"><li>${escapeHtml(t('ts.step1'))}</li><li>${escapeHtml(t('ts.step2'))}</li><li>${escapeHtml(t('ts.step3'))}</li></ol>
                    <a class="ts-link" href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>
                    <div class="ts-btns"><a class="btn btn-primary" href="${url}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('ts.open'))}</a>
                    ${tsButton('copy-link', 'ts.copy', 'btn-secondary')}${tsButton('cancel', 'ts.cancel', 'btn-secondary')}</div></div>`;
            }
            return tsBlock(tsHead('', t('ts.loggedOut')), 'ts.loggedOutInfo',
                tsButton('login', 'ts.login') + removeBtn) + err;
        }

        const address = `http://${d.ip}:${d.web_port}`;
        const expiry = d.key_expiry ? new Date(d.key_expiry) : null;
        const options = TS_POLICIES.map(p =>
            `<option value="${p}"${p === d.policy ? ' selected' : ''}>${escapeHtml(t('routing.policy.' + p))}</option>`).join('');
        let note = '';
        if (d.exit && !d.exit_approved) {
            note = `<div class="info-box"><p><strong>${escapeHtml(t('ts.approve'))}</strong> ${escapeHtml(t('ts.approveHow'))}</p></div>`;
        } else if (!d.exit && d.exit_off_reason) {
            note = `<div class="info-box"><p>${escapeHtml(t('ts.exitOffRules'))}</p></div>`;
        }
        return `<div class="section-block">${tsHead(d.online ? 'on' : 'wait', t(d.online ? 'ts.online' : 'ts.offline'))}
            ${d.online ? '' : `<p class="ts-p">${escapeHtml(t('ts.offlineInfo'))}</p>`}
            <div class="ts-row"><div class="l"><b>${escapeHtml(t('ts.name'))}</b></div><span>${escapeHtml(d.name)}</span></div>
            <div class="ts-row sel"><div class="l"><b>${escapeHtml(t('ts.panel'))}</b><small>${escapeHtml(d.password
                ? t('ts.panelHint', { ports: d.ssh_ports.split(' ').pop() }) : t('ts.panelNoPassword'))}</small></div>
                <span class="ts-addr">${d.password
                ? `<a href="${escapeHtml(address)}" target="_blank" rel="noopener">${escapeHtml(address)}</a>${tsButton('copy-address', 'ts.copy', 'btn-secondary btn-sm')}`
                : tsButton('password', 'ts.setPassword', 'btn-primary btn-sm')}</span></div>
            <div class="ts-row"><div class="l"><b>${escapeHtml(t('ts.expiry'))}</b>${expiry ? `<small>${escapeHtml(t('ts.expiryHint'))}</small>` : ''}</div>
                <span>${expiry ? expiry.toLocaleDateString(currentLanguage === 'ru' ? 'ru-RU' : 'en-GB') : escapeHtml(t('ts.noExpiry'))}</span></div></div>
            <div class="section-block"><h3>${escapeHtml(t('ts.exitTitle'))}</h3>
            <div class="ts-row"><div class="l"><b>${escapeHtml(t('ts.exit'))}</b><small>${escapeHtml(t('ts.exitHint'))}</small></div>
                <label class="toggle-switch"><input type="checkbox" id="ts-exit"${d.exit ? ' checked' : ''}><span class="toggle-slider"></span></label></div>
            <div class="ts-row sel"><div class="l"><b>${escapeHtml(t('ts.policy'))}</b><small>${escapeHtml(t('ts.policyHint'))}</small></div>
                <select class="input-sm" id="ts-policy">${options}</select></div>${note}</div>
            <div class="ts-btns">${tsButton('logout', 'ts.logout', 'btn-secondary')}${removeBtn}</div>${err}`;
    }

    function renderTailscale(d) {
        const view = $('#ts-view');
        if (!view || !d) return;
        ts.data = d;
        const html = tailscaleHtml(d);
        // An open select or a focused button must not be redrawn under the owner's hand
        if (html === ts.shown) return;
        ts.shown = html;
        view.innerHTML = html;
    }

    async function tsPost(action, body = {}) {
        ts.busy = true;
        $$('#ts-view button, #ts-view input, #ts-view select').forEach(el => { el.disabled = true; });
        try {
            await api(`/tailscale.cgi/${action}`, { method: 'POST', body: JSON.stringify(body) });
        } catch (error) {
            const text = t(error.message);
            showToast(text || t('errors.unknown'), 'error');
        } finally {
            ts.busy = false;
            ts.shown = '';
            loadTailscale();
        }
    }

    function initTailscale() {
        $$('.subtab[data-srvtab]').forEach(b => b.addEventListener('click', () => switchServerSubtab(b.dataset.srvtab)));
        const view = $('#ts-view');
        view?.addEventListener('click', e => {
            const act = e.target.closest('[data-ts]')?.dataset.ts;
            if (!act) return;
            const d = ts.data || {};
            if (act === 'copy-link') return copyToClipboard(d.auth_url);
            if (act === 'copy-address') return copyToClipboard(`http://${d.ip}:${d.web_port}`);
            if (act === 'password') {
                elements.settingsBtn?.click();
                setTimeout(() => $('#btn-enable-password')?.click(), 50);
                return;
            }
            const ask = act === 'remove' && d.own ? 'removeOwn' : act;
            if (['logout', 'remove', 'adopt'].includes(act) && !confirm(t(`ts.${ask}Confirm`))) return;
            tsPost(act);
        });
        view?.addEventListener('change', e => {
            if (e.target.id === 'ts-exit') tsPost('exit', { enabled: e.target.checked });
            if (e.target.id === 'ts-policy') tsPost('policy', { policy: e.target.value });
        });
        document.addEventListener('visibilitychange', () => { if (!document.hidden && tsVisible()) loadTailscale(); });
    }

    function updateSSServerUI() {
        const credentials = $('#ssserver-credentials');
        const users = $('#ssserver-users');
        
        // Update port inputs (FEAT-201, B38)
        const srv = state.ssserver || {};
        const ports = {
            ws: srv.server_port || 8388,
            reality: (srv.reality && srv.reality.port) || 8443,
            tls: (srv.tls && srv.tls.ws_port) || 8444,
            xhttp: (srv.tls && srv.tls.xhttp_port) || 8445
        };
        Object.keys(ports).forEach(k => {
            const el = $(`#server-port-${k}`);
            if (el && document.activeElement !== el) el.value = ports[k];
        });
        
        if (!state.ssserver.configured) {
            if (credentials) credentials.innerHTML = `<p class="text-muted">${t('server.notConfigured')}</p>`;
            if (users) users.innerHTML = `<p class="text-muted">${t('server.unavailable')}</p>`;
            return;
        }
        
        const running = state.ssserver.status?.running || state.ssserver.status?.port_open;
        const hasUsers = state.ssserver.users && state.ssserver.users.length > 0;
        
        // Credentials - now for VLESS (or Shadowsocks for compatibility)
        const hasCredentials = state.ssserver.public_key || state.ssserver.server_key || 
                               (state.ssserver.protocol === 'vless' && state.ssserver.transport === 'ws');
        if (hasCredentials) {
            // Form warnings (collect in array for display)
            let alerts = [];
            
            // NAT warning — three states:
            //   is_nat=true,  uncertain=false → red/orange "behind NAT" (definite)
            //   is_nat=true,  uncertain=true  → orange "probably behind NAT" (couldn't verify)
            //   is_nat=false                  → green "direct IP" (confirmed)
            if (state.ssserver.is_nat) {
                const uncertain = !!state.ssserver.is_nat_uncertain;
                const externalIp = state.ssserver.external_ip || t('server.notDetermined');
                const headline = uncertain
                    ? t('server.behindNatProbable')
                    : t('server.behindNat');
                const ipLine = uncertain
                    ? `<p>${t('server.externalIpUnknown')}</p>`
                    : `<p>${t('server.externalIp')}: <code>${escapeHtml(externalIp)}</code></p>`;
                alerts.push(`
                    <div class="alert alert-warning">
                        <strong>⚠️ ${headline}</strong>
                        ${ipLine}
                        <p>${t('server.natWarning')}</p>
                    </div>
                `);
            } else {
                alerts.push(`
                    <div class="alert alert-success">
                        <strong>✓ ${t('server.directIp')}</strong>
                        <p>${t('server.directIpInfo')}: <code>${escapeHtml(state.ssserver.external_ip)}</code></p>
                    </div>
                `);
            }
            
            // IP detection service warning (only for external services)
            if (state.ssserver.detection_method && 
                state.ssserver.detection_method !== 'ddns' && 
                state.ssserver.detection_method !== 'keendns' && 
                state.ssserver.detection_method !== 'local' && 
                state.ssserver.detection_method !== 'none') {
                alerts.push(`
                    <div class="alert alert-info">
                        <strong>ℹ️ ${t('server.attention')}</strong>
                        <p>${t('server.dontAddToVpn').replace('{method}', `<code>${state.ssserver.detection_method}</code>`)}</p>
                    </div>
                `);
            }
            
            // DDNS info
            if (state.ssserver.detection_method === 'ddns') {
                alerts.push(`
                    <div class="alert alert-success">
                        <strong>✓ DDNS</strong>
                        <p>${t('server.ddnsInfo')}</p>
                    </div>
                `);
            }
            
            // IP detection services warning (always shown)
            alerts.push(`
                <div class="alert alert-info">
                    <strong>ℹ️ ${t('server.important')}</strong>
                    <p>${t('server.dontAddIpServices')} <code>api.ipify.org</code>, <code>ifconfig.me</code>, <code>icanhazip.com</code></p>
                </div>
            `);
            
            const serverWarnings = alerts.length > 0 
                ? `<div class="alerts-grid">${alerts.join('')}</div>` 
                : '';
            
            // Show IP separately if DDNS is used
            const ipInfo = (state.ssserver.detection_method === 'ddns' && state.ssserver.server_ip) 
                ? `<div class="server-ip-hint">
                    IP: <code id="ss-server-ip">${escapeHtml(state.ssserver.server_ip)}</code>
                    <button type="button" class="btn btn-icon btn-copy btn-xs" data-copy="ss-server-ip" title="${t('actions.copy')} IP">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="12" height="12">
                            <rect x="9" y="9" width="13" height="13" rx="2"/>
                            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                        </svg>
                    </button>
                </div>` 
                : '';
            
            // VLESS or Shadowsocks depending on protocol
            const isVless = state.ssserver.protocol === 'vless';
            const isWebSocket = state.ssserver.transport === 'ws';
            const port = state.ssserver.server_port || state.ssserver.port || 8388;
            
            if (isVless) {
                const transportInfo = isWebSocket 
                    ? `<div class="credential-item">
                            <label>${t('server.transport')}</label>
                            <div class="credential-value">
                                <code>WebSocket</code>
                            </div>
                        </div>
                        <div class="credential-item">
                            <label>${t('server.path')}</label>
                            <div class="credential-value">
                                <code id="vless-ws-path">${state.ssserver.ws_path || '/vless-ws'}</code>
                                <button type="button" class="btn btn-icon btn-copy" data-copy="vless-ws-path" title="${t('actions.copy')}">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                                        <rect x="9" y="9" width="13" height="13" rx="2"/>
                                        <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                                    </svg>
                                </button>
                            </div>
                        </div>`
                    : `<div class="credential-item">
                            <label>SNI</label>
                            <div class="credential-value">
                                <code id="vless-sni">${escapeHtml(state.ssserver.sni || 'www.google.com')}</code>
                            </div>
                        </div>
                        <div class="credential-item full-width">
                            <label>Public Key (Reality)</label>
                            <div class="credential-value">
                                <code id="vless-public-key" class="text-truncate">${state.ssserver.public_key}</code>
                            </div>
                        </div>
                        <div class="credential-item">
                            <label>Short ID</label>
                            <div class="credential-value">
                                <code id="vless-short-id">${state.ssserver.short_id || ''}</code>
                            </div>
                        </div>`;
                
                credentials.innerHTML = `
                    <div class="credentials-grid">
                        <div class="credential-item">
                            <label>${t('server.server')}</label>
                            <div class="credential-value">
                                <code id="vless-server-addr">${state.ssserver.server ? escapeHtml(state.ssserver.server) : t('server.notDefined')}</code>
                                <button type="button" class="btn btn-icon btn-copy" data-copy="vless-server-addr" title="${t('actions.copy')}">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                                        <rect x="9" y="9" width="13" height="13" rx="2"/>
                                        <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                                    </svg>
                                </button>
                            </div>
                            ${ipInfo}
                            ${serverWarnings}
                        </div>
                        <div class="credential-item">
                            <label>${t('server.port')}</label>
                            <div class="credential-value">
                                <code id="vless-port">${port}</code>
                                <button type="button" class="btn btn-icon btn-copy" data-copy="vless-port" title="${t('actions.copy')}">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                                        <rect x="9" y="9" width="13" height="13" rx="2"/>
                                        <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                                    </svg>
                                </button>
                            </div>
                        </div>
                        <div class="credential-item">
                            <label>${t('server.protocol')}</label>
                            <div class="credential-value">
                                <code>VLESS${isWebSocket ? ' + WebSocket' : ' + Reality'}</code>
                            </div>
                        </div>
                        ${transportInfo}
                    </div>
                    <p class="hint">${t('server.useVlessHint')}</p>
                `;
            } else {
            credentials.innerHTML = `
                <div class="credentials-grid">
                    <div class="credential-item">
                        <label>${t('server.server')}</label>
                        <div class="credential-value">
                            <code id="ss-server-addr">${state.ssserver.server ? escapeHtml(state.ssserver.server) : t('server.notDefined')}</code>
                            <button type="button" class="btn btn-icon btn-copy" data-copy="ss-server-addr" title="${t('actions.copy')}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                                    <rect x="9" y="9" width="13" height="13" rx="2"/>
                                    <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                                </svg>
                            </button>
                        </div>
                        ${ipInfo}
                        ${serverWarnings}
                    </div>
                    <div class="credential-item">
                        <label>${t('server.port')}</label>
                        <div class="credential-value">
                                <code id="ss-server-port">${port}</code>
                            <button type="button" class="btn btn-icon btn-copy" data-copy="ss-server-port" title="${t('actions.copy')}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                                    <rect x="9" y="9" width="13" height="13" rx="2"/>
                                    <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                    <div class="credential-item">
                        <label>${t('server.method')}</label>
                        <div class="credential-value">
                            <code id="ss-method-val">${state.ssserver.method || '2022-blake3-aes-256-gcm'}</code>
                            <button type="button" class="btn btn-icon btn-copy" data-copy="ss-method-val" title="${t('actions.copy')}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                                    <rect x="9" y="9" width="13" height="13" rx="2"/>
                                    <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                    <div class="credential-item full-width">
                        <label>${t('server.serverKey')}</label>
                        <div class="credential-value">
                            <code id="ss-server-key" class="text-truncate">${escapeHtml(state.ssserver.server_key)}</code>
                            <button type="button" class="btn btn-icon btn-copy" data-copy="ss-server-key" title="${t('actions.copy')}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                                    <rect x="9" y="9" width="13" height="13" rx="2"/>
                                    <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>
                <p class="hint">${t('server.passwordFormat')} <code>${t('server.serverKeyUserKey')}</code></p>
            `;
            }
        } else {
            credentials.innerHTML = `<p class="text-muted">${t('server.dataNotFound')}</p>`;
        }
        
        // Users list - VLESS and Shadowsocks support
        if (state.ssserver.users && state.ssserver.users.length > 0) {
            users.innerHTML = state.ssserver.users.map(user => {
                const userUrl = user.vless_url || user.ss_url;
                const userUrlIp = user.vless_url_ip || user.ss_url_ip;
                const userKey = user.uuid || user.full_password || user.password;
                const keyLabel = user.uuid ? 'UUID:' : t('server.password');
                const urlPrefix = user.vless_url ? 'vless://' : 'ss://';
                
                const isSuspended = user.suspended === true;
                return `
                <div class="user-card ${isSuspended ? 'suspended' : ''}" data-user="${escapeHtml(user.name)}">
                    <div class="user-header">
                        <span class="user-name">${escapeHtml(user.name)}${({reality: 'Reality', tls: 'TLS', xhttp: 'xhttp'})[user.type] ? ` <span class="user-type-badge">${({reality: 'Reality', tls: 'TLS', xhttp: 'xhttp'})[user.type]}</span>` : ''}</span>
                        <div class="user-actions">
                            <button type="button" class="btn btn-sm ${isSuspended ? 'btn-success' : 'btn-secondary'} btn-suspend" onclick="VPNManager.toggleUserSuspend(${jsArg(user.name)}, ${!isSuspended})" title="${isSuspended ? t('server.activateBtn') : t('server.suspendBtn')}">
                                ${isSuspended ? t('server.activateBtn') : t('server.suspendBtn')}
                            </button>
                            <button type="button" class="btn btn-icon" onclick="VPNManager.openRenameSSUserModal(${jsArg(user.name)})" title="${t('server.rename')}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                                    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                                </svg>
                            </button>
                            <button type="button" class="btn btn-icon btn-warning" onclick="VPNManager.regenerateUserKey(${jsArg(user.name)})" title="${t('server.regenerateKey').replace('{type}', user.uuid ? 'UUID' : 'key')}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                                    <polyline points="23 4 23 10 17 10"/>
                                    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
                                </svg>
                            </button>
                            <button type="button" class="btn btn-icon btn-danger" onclick="VPNManager.openDeleteSSUserModal(${jsArg(user.name)})" title="${t('server.deleteUser')}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                                    <polyline points="3 6 5 6 21 6"/>
                                    <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                    <div class="user-credentials">
                        <div class="credential-row">
                            <label>${keyLabel}</label>
                            <code class="text-truncate" id="user-key-${escapeHtml(user.name)}">${escapeHtml(userKey)}</code>
                            <button type="button" class="btn btn-icon btn-copy btn-sm" data-copy="user-key-${escapeHtml(user.name)}" title="${t('actions.copy')} ${user.uuid ? 'UUID' : t('server.password').replace(':', '')}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                                    <rect x="9" y="9" width="13" height="13" rx="2"/>
                                    <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                                </svg>
                            </button>
                        </div>
                        ${userUrl ? `
                        <div class="credential-row">
                            <label>${state.ssserver.detection_method === 'ddns' ? 'DDNS:' : t('server.link')}</label>
                            <code class="text-truncate vpn-url" id="user-url-${escapeHtml(user.name)}">${escapeHtml(userUrl)}</code>
                            <button type="button" class="btn btn-icon btn-copy btn-sm" data-copy="user-url-${escapeHtml(user.name)}" title="${t('server.copyLink')}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                                    <rect x="9" y="9" width="13" height="13" rx="2"/>
                                    <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                                </svg>
                            </button>
                            <button type="button" class="btn btn-icon btn-sm" onclick="VPNManager.showQRCode(${jsArg(userUrl)}, ${jsArg(user.name)})" title="${t('server.showQr')}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                                    <rect x="3" y="3" width="7" height="7"/>
                                    <rect x="14" y="3" width="7" height="7"/>
                                    <rect x="3" y="14" width="7" height="7"/>
                                    <rect x="14" y="14" width="3" height="3"/>
                                    <rect x="18" y="14" width="3" height="3"/>
                                    <rect x="14" y="18" width="3" height="3"/>
                                    <rect x="18" y="18" width="3" height="3"/>
                                </svg>
                            </button>
                        </div>
                        ` : ''}
                        ${userUrlIp ? `
                        <div class="credential-row">
                            <label>IP:</label>
                            <code class="text-truncate vpn-url" id="user-url-ip-${escapeHtml(user.name)}">${escapeHtml(userUrlIp)}</code>
                            <button type="button" class="btn btn-icon btn-copy btn-sm" data-copy="user-url-ip-${escapeHtml(user.name)}" title="${t('server.copyLink')} (IP)">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                                    <rect x="9" y="9" width="13" height="13" rx="2"/>
                                    <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
                                </svg>
                            </button>
                            <button type="button" class="btn btn-icon btn-sm" onclick="VPNManager.showQRCode(${jsArg(userUrlIp)}, ${jsArg(user.name + ' (IP)')})" title="${t('server.showQr')}">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                                    <rect x="3" y="3" width="7" height="7"/>
                                    <rect x="14" y="3" width="7" height="7"/>
                                    <rect x="3" y="14" width="7" height="7"/>
                                    <rect x="14" y="14" width="3" height="3"/>
                                    <rect x="18" y="14" width="3" height="3"/>
                                    <rect x="14" y="18" width="3" height="3"/>
                                    <rect x="18" y="18" width="3" height="3"/>
                                </svg>
                            </button>
                        </div>
                        ` : ''}
                        ${(userUrl && userUrlIp && state.ssserver.detection_method === 'ddns') ? `
                        <p class="hint user-link-hint">💡 ${t('server.recommendDdns')}</p>
                        ` : ''}
                    </div>
                </div>
            `}).join('');
        } else {
            users.innerHTML = `
                <div class="empty-state">
                    <p class="text-warning"><strong>${t('server.disabled')}</strong></p>
                    <p class="text-muted">${t('server.noUsers')}</p>
                </div>
            `;
        }
        
        // Add copy event listeners with fallback
        initCopyButtons();
    }
    
    // Universal copy function with fallback
    function copyToClipboard(text) {
        // Try modern API
        if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(text)
                .then(() => {
                    showToast(t('success.copiedToClipboard'), 'success');
                    return true;
                })
                .catch(() => {
                    // Fallback
                    return copyFallback(text);
                });
        }
        // Fallback for HTTP
        return Promise.resolve(copyFallback(text));
    }
    
    function copyFallback(text) {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.left = '-9999px';
        textarea.style.top = '0';
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        
        try {
            const successful = document.execCommand('copy');
            document.body.removeChild(textarea);
            if (successful) {
                showToast(t('success.copiedToClipboard'), 'success');
                return true;
            } else {
                showToast(t('errors.copyFailed'), 'error');
                return false;
            }
        } catch (err) {
            document.body.removeChild(textarea);
            showToast(t('errors.copyFailed'), 'error');
            return false;
        }
    }
    
    function initCopyButtons() {
        document.querySelectorAll('.btn-copy[data-copy]').forEach(btn => {
            // Remove old handlers (clone element)
            const newBtn = btn.cloneNode(true);
            btn.parentNode.replaceChild(newBtn, btn);
            
            newBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const targetId = newBtn.dataset.copy;
                const target = document.getElementById(targetId);
                if (target) {
                    copyToClipboard(target.textContent.trim());
                }
            });
        });
    }
    
    async function ssserverStart() {
        try {
            const response = await fetch(`${CONFIG.API_BASE}/vpnserver.cgi/start`, { method: 'POST' });
            const data = await response.json();
            
            if (response.ok) {
                showToast(data.message || t('server.started'), 'success');
                loadSSServerStatus();
            } else {
                showToast(t(data.error) || t('errors.serverStart'), 'error');
            }
        } catch (error) {
            showToast(t('errors.connection'), 'error');
        }
    }
    
    async function ssserverStop() {
        try {
            const response = await fetch(`${CONFIG.API_BASE}/vpnserver.cgi/stop`, { method: 'POST' });
            const data = await response.json();
            
            if (response.ok) {
                showToast(data.message || t('server.stopped'), 'success');
                loadSSServerStatus();
            } else {
                showToast(t(data.error) || t('errors.serverStop'), 'error');
            }
        } catch (error) {
            showToast(t('errors.connection'), 'error');
        }
    }
    
    async function ssserverRestart() {
        try {
            const response = await fetch(`${CONFIG.API_BASE}/vpnserver.cgi/restart`, { method: 'POST' });
            const data = await response.json();
            
            if (response.ok) {
                showToast(data.message || t('server.restarted'), 'success');
                loadSSServerStatus();
            } else {
                showToast(t(data.error) || t('errors.serverRestart'), 'error');
            }
        } catch (error) {
            showToast(t('errors.connection'), 'error');
        }
    }
    
    async function addSSUser(name, type = 'ws') {
        try {
            console.log('Adding user:', name, type);
            const response = await fetch(`${CONFIG.API_BASE}/vpnserver.cgi/users`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, type })
            });
            const data = await response.json();
            console.log('Add user response:', data);
            
            if (response.ok && data.success !== false) {
                showToast(t('server.userAdded').replace('{name}', name), 'success');
                hideAllModals();
                await loadSSServerStatus();
            } else {
                showToast(t(data.error) || t('errors.serverAdd'), 'error');
            }
        } catch (error) {
            console.error('Add user error:', error);
            showToast(t('errors.connection'), 'error');
        }
    }
    
    function openDeleteSSUserModal(name) {
        const modal = $('#ssuser-delete-modal');
        const nameInput = $('#ssuser-delete-name');
        const displayName = $('#ssuser-delete-display-name');
        
        nameInput.value = name;
        displayName.textContent = name;
        showModal(modal);
    }
    
    async function confirmDeleteSSUser() {
        const name = $('#ssuser-delete-name').value;
        const confirmBtn = $('#ssuser-delete-confirm-btn');
        
        if (confirmBtn) {
            confirmBtn.disabled = true;
            confirmBtn.textContent = '...';
        }
        
        try {
            console.log('Deleting user:', name);
            const response = await fetch(`${CONFIG.API_BASE}/vpnserver.cgi/users/${name}`, { method: 'DELETE' });
            const data = await response.json();
            console.log('Delete response:', data);
            
            if (response.ok && data.success !== false) {
                showToast(t('server.userDeleted').replace('{name}', name), 'success');
                hideAllModals();
                await loadSSServerStatus();
            } else {
                showToast(t(data.error) || t('errors.serverDelete'), 'error');
            }
        } catch (error) {
            console.error('Delete user error:', error);
            showToast(t('errors.connection'), 'error');
        } finally {
            if (confirmBtn) {
                confirmBtn.disabled = false;
                confirmBtn.textContent = t('modal.delete');
            }
        }
    }
    
    function openRenameSSUserModal(oldName) {
        const modal = $('#ssuser-rename-modal');
        const oldNameInput = $('#ssuser-rename-oldname');
        const newNameInput = $('#ssuser-rename-newname');
        
        oldNameInput.value = oldName;
        newNameInput.value = oldName;
        showModal(modal);
        newNameInput.focus();
        newNameInput.select();
    }
    
    async function confirmRenameSSUser() {
        const oldName = $('#ssuser-rename-oldname').value;
        const newName = $('#ssuser-rename-newname').value.trim();
        const form = $('#ssuser-rename-form');
        const submitBtn = form.querySelector('button[type="submit"]');
        
        if (!newName || newName === oldName) {
            hideAllModals();
            return;
        }
        
        if (!/^[a-zA-Z0-9_-]+$/.test(newName)) {
            showToast(t('errors.invalidName'), 'error');
            return;
        }
        
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = '...';
        }
        
        try {
            console.log('Renaming user:', oldName, '->', newName);
            const response = await fetch(`${CONFIG.API_BASE}/vpnserver.cgi/rename`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ old_name: oldName, new_name: newName })
            });
            const data = await response.json();
            console.log('Rename response:', data);
            
            if (response.ok && data.success !== false) {
                showToast(t('server.userRenamed').replace('{old}', oldName).replace('{new}', newName), 'success');
                hideAllModals();
                await loadSSServerStatus();
            } else {
                showToast(t(data.error) || t('errors.serverRename'), 'error');
            }
        } catch (error) {
            console.error('Rename user error:', error);
            showToast(t('errors.connection'), 'error');
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = t('modal.save');
            }
        }
    }
    
    async function toggleUserSuspend(name, suspended) {
        const card = document.querySelector(`.user-card[data-user="${name}"]`);
        const btn = card?.querySelector('.btn-suspend');
        if (btn) {
            btn.disabled = true;
            btn.dataset.origText = btn.textContent;
            btn.innerHTML = '<svg class="btn-spinner" viewBox="0 0 24 24" width="14" height="14"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="31.4 31.4" stroke-linecap="round"/></svg>';
            btn.classList.add('spinning');
        }
        try {
            await api('/vpnserver.cgi/suspend', {
                method: 'POST',
                body: JSON.stringify({ name, suspended })
            });
            showToast(suspended ? t('server.userSuspendedMsg').replace('{name}', name) : t('server.userResumedMsg').replace('{name}', name), 'success');
            loadSSServerStatus();
        } catch (err) {
            showToast(err.message || t('errors.unknown'), 'error');
            if (btn) {
                btn.disabled = false;
                btn.textContent = btn.dataset.origText;
                btn.classList.remove('spinning');
            }
        }
    }
    
    async function regenerateUserKey(name) {
        if (!confirm(t('server.confirmRegenerate').replace('{name}', name))) return;
        
        try {
            const response = await fetch(`${CONFIG.API_BASE}/vpnserver.cgi/regenerate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name })
            });
            const data = await response.json();
            
            if (response.ok) {
                showToast(t('server.credentialsUpdated').replace('{name}', name), 'success');
                loadSSServerStatus();
            } else {
                showToast(t(data.error) || t('errors.serverRegenerate'), 'error');
            }
        } catch (error) {
            showToast(t('errors.connection'), 'error');
        }
    }
    
    function openSSUserModal() {
        const modal = $('#ssuser-modal');
        const form = $('#ssuser-form');
        form.reset();
        showModal(modal);
    }
    
    // ============================================
    // VPN configurations export
    // ============================================

    // Files from the last export, kept so the download buttons can reach their
    // bodies without asking the backend again.
    let exportConfigsFiles = [];

    function showExportConfigsStep(step) {
        const select = $('#export-configs-select');
        const result = $('#export-configs-result');
        const confirmBtn = $('#export-configs-confirm-btn');
        const copyBtn = $('#export-configs-copy-btn');
        const backBtn = $('#export-configs-back-btn');
        const onResult = step === 'result';

        if (select) select.classList.toggle('hidden', onResult);
        if (result) result.classList.toggle('hidden', !onResult);
        if (confirmBtn) confirmBtn.classList.toggle('hidden', onResult);
        if (copyBtn) copyBtn.classList.toggle('hidden', !onResult);
        if (backBtn) backBtn.classList.toggle('hidden', !onResult);
    }

    async function openExportConfigsModal() {
        const modal = $('#export-configs-modal');
        const list = $('#export-configs-list');
        if (!modal || !list) return;

        // Reopening must land on the picker — the modal keeps the previous state.
        showExportConfigsStep('select');
        exportConfigsFiles = [];
        const selectAll = $('#export-configs-selectall');
        if (selectAll) selectAll.checked = true;

        list.innerHTML = `<div class="loading">${t('common.loading')}</div>`;
        showModal(modal);

        try {
            const res = await api('/vpn.cgi/export-list');
            const data = res.data || {};
            const subs = data.subscriptions || [];
            const cfgs = data.configs || [];

            if (!subs.length && !cfgs.length) {
                list.innerHTML = `<div class="empty-state">${t('exportConfigs.nothing')}</div>`;
                return;
            }

            let html = '';
            if (subs.length) {
                html += `<div class="export-group-title">${t('exportConfigs.subscriptions')}</div>`;
                html += subs.map(s => `
                    <label class="checkbox-inline">
                        <input type="checkbox" data-sub-id="${escapeHtml(s.id)}" checked>
                        <span>${escapeHtml(s.name)}
                            <span class="text-muted">(${t('exportConfigs.servers').replace('{n}', s.server_count || 0)})</span>
                        </span>
                    </label>
                `).join('');
            }
            if (cfgs.length) {
                html += `<div class="export-group-title">${t('exportConfigs.standalone')}</div>`;
                html += cfgs.map(c => `
                    <label class="checkbox-inline">
                        <input type="checkbox" data-config-id="${escapeHtml(c.id)}" checked>
                        <span>${escapeHtml(c.name)}
                            <span class="text-muted">(${escapeHtml(serverKind(c))}${c.kind === 'file' ? ', ' + t('exportConfigs.asFile') : ''})</span>
                        </span>
                    </label>
                `).join('');
            }
            list.innerHTML = html;
        } catch (error) {
            list.innerHTML = `<div class="error">${t('errors.loading')}</div>`;
        }
    }

    async function confirmExportConfigs() {
        const subIds = Array.from($$('#export-configs-list input[data-sub-id]:checked')).map(cb => cb.dataset.subId);
        const cfgIds = Array.from($$('#export-configs-list input[data-config-id]:checked')).map(cb => cb.dataset.configId);

        if (!subIds.length && !cfgIds.length) {
            showToast(t('exportConfigs.selectAtLeastOne'), 'warning');
            return;
        }

        const params = [];
        if (subIds.length) params.push('subs=' + encodeURIComponent(subIds.join(',')));
        if (cfgIds.length) params.push('configs=' + encodeURIComponent(cfgIds.join(',')));

        try {
            const res = await api('/vpn.cgi/export?' + params.join('&'));
            renderExportConfigsResult(res.data || {});
        } catch (error) {
            showToast(t('errors.loading'), 'error');
        }
    }

    function renderExportConfigsResult(data) {
        const links = data.links || [];
        const files = data.files || [];

        // A comment line above each entry and a blank line between entries, so the
        // block stays readable once pasted into a note.
        const text = links.map(item => {
            const kind = item.kind === 'subscription' ? t('exportConfigs.kindSubscription') : serverKind(item);
            return `# ${item.name} — ${kind}\n${item.link}`;
        }).join('\n\n');

        const textarea = $('#export-configs-text');
        if (textarea) textarea.value = text || t('exportConfigs.noLinks');

        exportConfigsFiles = files;
        const filesBlock = $('#export-configs-files');
        const filesList = $('#export-configs-files-list');
        if (filesBlock && filesList) {
            if (files.length) {
                filesList.innerHTML = files.map((f, i) => `
                    <div class="export-file-row">
                        <span>${escapeHtml(f.name)} <span class="text-muted">(${escapeHtml(serverKind(f))})</span></span>
                        <button type="button" class="btn btn-secondary btn-sm" data-export-file="${i}">${t('exportConfigs.download')}</button>
                    </div>
                `).join('');
                filesBlock.classList.remove('hidden');
            } else {
                filesList.innerHTML = '';
                filesBlock.classList.add('hidden');
            }
        }

        showExportConfigsStep('result');
    }

    function downloadExportConfigFile(index) {
        const file = exportConfigsFiles[index];
        if (!file) return;

        const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.filename || 'config.conf';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    async function copyExportConfigsText() {
        const textarea = $('#export-configs-text');
        if (!textarea || !textarea.value) return;

        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(textarea.value);
            } else {
                // The panel is served over plain HTTP, where the async clipboard API
                // is not available, so fall back to the legacy selection copy.
                textarea.removeAttribute('readonly');
                textarea.select();
                const ok = document.execCommand('copy');
                textarea.setAttribute('readonly', '');
                textarea.blur();
                if (!ok) throw new Error('execCommand copy rejected');
            }
            showToast(t('exportConfigs.copied'), 'success');
        } catch (error) {
            showToast(t('exportConfigs.copyFailed'), 'warning');
        }
    }

    // ============================================
    // VPN Server Users Export / Import
    // ============================================
    
    async function openExportSSUsersModal() {
        const modal = $('#export-ssusers-modal');
        const list = $('#export-ssusers-list');
        const selectAll = $('#export-ssusers-selectall');
        if (!modal || !list) return;
        
        list.innerHTML = `<div class="loading">${t('common.loading')}</div>`;
        if (selectAll) selectAll.checked = true;
        showModal(modal);
        
        try {
            const data = await api('/vpnserver.cgi');
            // /vpnserver.cgi GET returns the server config object directly,
            // not the {success, data} wrapper used by most endpoints.
            const users = (data && Array.isArray(data.users)) ? data.users
                        : (data && data.data && Array.isArray(data.data.users)) ? data.data.users
                        : [];
            if (!users.length) {
                list.innerHTML = `<div class="empty-state">${t('exportUsers.noUsers')}</div>`;
                return;
            }
            list.innerHTML = users.map(u => `
                <label class="checkbox-inline">
                    <input type="checkbox" data-username="${escapeHtml(u.name)}" checked>
                    <span>${escapeHtml(u.name)}</span>
                </label>
            `).join('');
        } catch (error) {
            list.innerHTML = `<div class="error">${t('errors.loading')}</div>`;
        }
    }
    
    function confirmExportSSUsers() {
        const checked = Array.from($$('#export-ssusers-list input[type="checkbox"][data-username]:checked'));
        if (!checked.length) {
            showToast(t('exportUsers.selectAtLeastOne'), 'warning');
            return;
        }
        const names = checked.map(cb => cb.dataset.username);
        // Use a hidden iframe-style download via window.open of the GET endpoint with query.
        const url = `${CONFIG.API_BASE}/vpnserver.cgi/export?names=${encodeURIComponent(names.join(','))}`;
        // Trigger download
        const a = document.createElement('a');
        a.href = url;
        a.download = '';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        hideModal($('#export-ssusers-modal'));
        showToast(t('exportUsers.downloadStarted'), 'success');
    }
    
    function openImportSSUsersModal() {
        const modal = $('#import-ssusers-modal');
        if (!modal) return;
        const fileInput = $('#import-ssusers-file');
        if (fileInput) fileInput.value = '';
        const preview = $('#import-ssusers-preview');
        if (preview) {
            preview.classList.add('hidden');
            preview.innerHTML = '';
        }
        const skipRadio = modal.querySelector('input[name="import-ssusers-mode"][value="skip"]');
        if (skipRadio) skipRadio.checked = true;
        // Reset cached parsed file
        modal._parsedPayload = null;
        showModal(modal);
    }
    
    function previewImportSSUsersFile(e) {
        const file = e.target.files && e.target.files[0];
        const preview = $('#import-ssusers-preview');
        const modal = $('#import-ssusers-modal');
        if (!file || !preview || !modal) return;
        
        const reader = new FileReader();
        reader.onload = (ev) => {
            const text = ev.target.result;
            try {
                const parsed = JSON.parse(text);
                if (parsed.type !== 'vpn-manager-vlessserver-users' || !Array.isArray(parsed.users)) {
                    throw new Error('shape');
                }
                modal._parsedPayload = parsed;
                const usersHtml = parsed.users.slice(0, 20).map(u => `<li>${escapeHtml(u.name || '?')} <span class="muted">${escapeHtml((u.uuid || '').slice(0, 8))}…</span></li>`).join('');
                const more = parsed.users.length > 20 ? `<li>… +${parsed.users.length - 20}</li>` : '';
                preview.innerHTML = `
                    <p><strong>${t('importUsers.previewTitle').replace('{n}', parsed.users.length)}</strong></p>
                    <ul class="import-preview-list">${usersHtml}${more}</ul>
                `;
                preview.classList.remove('hidden');
            } catch (err) {
                modal._parsedPayload = null;
                preview.innerHTML = `<div class="error">${t('importUsers.invalidFile')}</div>`;
                preview.classList.remove('hidden');
            }
        };
        reader.readAsText(file);
    }
    
    async function confirmImportSSUsers() {
        const modal = $('#import-ssusers-modal');
        if (!modal) return;
        const payload = modal._parsedPayload;
        if (!payload) {
            showToast(t('importUsers.pickFile'), 'warning');
            return;
        }
        const modeRadio = modal.querySelector('input[name="import-ssusers-mode"]:checked');
        const mode = modeRadio ? modeRadio.value : 'skip';
        const btn = $('#import-ssusers-confirm-btn');
        const originalText = btn ? btn.textContent : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = `<span class="btn-spinner"></span> ${t('common.loading')}`;
        }
        try {
            const body = JSON.stringify({ ...payload, mode });
            const data = await api('/vpnserver.cgi/import', { method: 'POST', body });
            if (data.success) {
                const r = data.data || {};
                const summary = t('importUsers.summary')
                    .replace('{added}', r.added || 0)
                    .replace('{overwritten}', r.overwritten || 0)
                    .replace('{skipped}', r.skipped || 0)
                    .replace('{invalid}', r.invalid || 0);
                showToast(summary, 'success');
                hideModal(modal);
                loadSSServerStatus();
            }
        } catch (error) {
            showToast(t(error.message) || error.message, 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = originalText;
            }
        }
    }

    // ============================================
    // VPN Server Port Management (FEAT-201)
    // ============================================
    
    async function changeServerPort(newPort, btnEl, ptype = 'ws') {
        const btn = btnEl || $('[data-port-type="ws"]');
        
        if (btn) {
            btn.disabled = true;
            btn.classList.add('btn-loading');
            btn.innerHTML = `<span class="btn-spinner"></span> ${t('settings.restarting')}`;
        }
        
        try {
            const response = await fetch(`${CONFIG.API_BASE}/vpnserver.cgi/change-port`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ port: parseInt(newPort), type: ptype })
            });
            const data = await response.json();
            
            if (response.ok && data.success !== false) {
                showToast(t('success.serverPortChanged'), 'success');
                await loadSSServerStatus();
            } else {
                showToast(t(data.error) || t('errors.serverPortChange'), 'error');
            }
        } catch (error) {
            console.error('Change server port error:', error);
            showToast(t('errors.connection'), 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.classList.remove('btn-loading');
                btn.textContent = t('settings.changePort');
            }
        }
    }

    // ============================================
    // Routing Policies Functions
    // ============================================
    
    // Order here is the order in the dropdown
    const POLICY_LABELS = {
        direct: { icon: '➡️', textKey: 'routing.policy.direct', shortKey: 'routing.policy.direct', hintKey: 'routing.direct' },
        split: { icon: '🔀', textKey: 'routing.policy.split', shortKey: 'routing.policy.split', hintKey: 'routing.split' },
        vpnprimary: { icon: '🛡️', textKey: 'routing.policy.vpnprimary', shortKey: 'routing.policy.vpnprimary', hintKey: 'routing.vpnprimary' },
        fullvpn: { icon: '🔒', textKey: 'routing.policy.fullvpn', shortKey: 'routing.policy.fullvpnShort', hintKey: 'routing.fullvpn' }
    };

    // Translated label for a policy (unknown values fall back to split)
    function policyLabel(policy) {
        const p = POLICY_LABELS[policy] || POLICY_LABELS.split;
        return { icon: p.icon, text: t(p.textKey), short: t(p.shortKey), hint: t(p.hintKey) };
    }

    // Segments data cache
    let cachedSegmentsData = null;
    
    async function loadRoutingTile() {
        try {
            const response = await api('/segments.cgi');
            
            if (!response.segments || response.segments.length === 0) {
                $('#routing-tile')?.classList.add('hidden');
                return;
            }
            
            // Cache data
            cachedSegmentsData = response;
            
            // Collect all segments (br0 first)
            const allSegments = [...response.segments].sort((a, b) => {
                if (a.bridge === 'br0') return -1;
                if (b.bridge === 'br0') return 1;
                return a.index - b.index;
            });
            
            // Add VPN server if exists (sing-box inbound on port 8388)
            if (response.vpn_server) {
                allSegments.push({
                    id: 'vpn-server',
                    name: t('tab.server'),
                    description: t('segments.vpnClients'),
                    bridge: 'vpn_server',
                    subnet: response.vpn_server.port ? `${t('segments.port')} ${response.vpn_server.port}` : `${t('segments.port')} 8388`,
                    policy: response.vpn_server.policy || 'split',
                    isVpnServer: true,
                    isInternal: response.vpn_server.isInternal || false
                });
            }
            
            renderRoutingHeader(allSegments);
            renderRoutingBody(allSegments);
            homeSummary();
            
            // Check overflow after render
            requestAnimationFrame(() => checkHeaderOverflow());
            
        } catch (error) {
            console.error('Error loading routing tile:', error);
            $('#routing-tile')?.classList.add('hidden');
        }
    }
    
    function renderRoutingHeader(segments) {
        const container = $('#routing-header-segments');
        
        container.innerHTML = segments.map(seg => {
            const policy = policyLabel(seg.policy);
            const name = seg.description || seg.name;
            return `
                <div class="routing-header-badge" data-bridge="${seg.bridge}">
                    <span class="badge-name">${escapeHtml(name)}</span>
                    <span class="badge-policy" data-policy="${seg.policy}">${policy.icon} ${policy.short}</span>
                </div>
            `;
        }).join('');
    }
    
    function renderRoutingBody(segments) {
        const container = $('#routing-tile-segments');
        
        container.innerHTML = segments.map(seg => {
            const name = seg.description || seg.name;
            const iface = seg.isVpnServer ? '' : seg.bridge;
            const wifi = seg.wifi || '';
            const subnet = seg.subnet || '';
            
            return `
                <div class="routing-segment-card" data-bridge="${seg.bridge}">
                    <div class="segment-info">
                        <span class="segment-name">${escapeHtml(name)}</span>
                        <div class="segment-meta">
                            ${iface ? `<span class="segment-interface">${iface}</span>` : ''}
                            ${wifi ? `<span class="segment-wifi">📶 ${escapeHtml(wifi)}</span>` : ''}
                            ${subnet ? `<span class="segment-subnet">${subnet}</span>` : ''}
                        </div>
                    </div>
                    <div class="routing-policy-selector" data-bridge="${seg.bridge}">
                        ${renderPolicySelect(seg.policy)}
                    </div>
                </div>
            `;
        }).join('');

        // Attach handlers to policy dropdowns
        container.querySelectorAll('.policy-select').forEach(select => {
            select.addEventListener('change', handlePolicyChange);
        });
    }

    function renderPolicySelect(currentPolicy) {
        const selected = POLICY_LABELS[currentPolicy] ? currentPolicy : 'split';
        const options = Object.keys(POLICY_LABELS).map(key => {
            const label = policyLabel(key);
            return `<option value="${key}" title="${escapeHtml(label.hint)}"${key === selected ? ' selected' : ''}>${label.icon} ${escapeHtml(label.text)}</option>`;
        }).join('');
        return `<select class="policy-select" data-policy="${selected}" aria-label="${escapeHtml(t('routing.policyLabel'))}" title="${escapeHtml(policyLabel(selected).hint)}">${options}</select>`;
    }

    async function handlePolicyChange(e) {
        const select = e.currentTarget;
        const newPolicy = select.value;
        const bridge = select.closest('.routing-policy-selector').dataset.bridge;
        const policy = policyLabel(newPolicy);

        // Visually update
        select.dataset.policy = newPolicy;
        select.title = policy.hint;

        // Update in header too
        const headerBadge = $(`.routing-header-badge[data-bridge="${bridge}"] .badge-policy`);
        if (headerBadge) {
            headerBadge.dataset.policy = newPolicy;
            headerBadge.innerHTML = `${policy.icon} ${policy.short}`;
        }
        
        // Save to server
        try {
            await saveSegmentPolicy(bridge, newPolicy);
            (cachedSegmentsData?.segments || []).forEach(x => { if (x.bridge === bridge) x.policy = newPolicy; });
            homeSummary();
        } catch (error) {
            console.error('Failed to save policy:', error);
            showToast(t('errors.policyFailed'), 'error');
        }
    }
    
    async function saveSegmentPolicy(bridge, policy) {
        // Collect all current policies
        const policies = {};
        $$('.routing-policy-selector').forEach(sel => {
            const br = sel.dataset.bridge;
            const select = sel.querySelector('.policy-select');
            if (select) {
                policies[br] = select.value;
            }
        });
        
        await api('/segments.cgi', {
            method: 'POST',
            body: JSON.stringify({ policies })
        });
        
        showToast(t('success.policyUpdated'), 'success');
    }
    
    function checkHeaderOverflow() {
        const container = $('#routing-header-segments');
        const moreIndicator = $('#routing-header-more');
        const badges = container.querySelectorAll('.routing-header-badge');
        
        if (!container || badges.length === 0) return;
        
        const containerRect = container.getBoundingClientRect();
        let hasHidden = false;
        
        badges.forEach((badge, i) => {
            const badgeRect = badge.getBoundingClientRect();
            // If badge goes beyond container
            if (badgeRect.right > containerRect.right - 30) {
                badge.style.display = 'none';
                hasHidden = true;
            } else {
                badge.style.display = '';
            }
        });
        
        if (moreIndicator) {
            moreIndicator.classList.toggle('hidden', !hasHidden);
        }
    }
    
    function toggleRoutingTile() {
        const tile = $('#routing-tile');
        const body = $('#routing-segments-body');
        
        tile.classList.toggle('expanded');
        body.classList.toggle('hidden');
    }
    
    async function refreshSegmentsCache() {
        const btns = [$('#routing-refresh-btn'), $('#routing-refresh-in')].filter(Boolean);
        btns.forEach(b => { b.disabled = true; b.classList.add('loading'); });
        
        try {
            await api('/segments.cgi?action=refresh');
            showToast(t('success.segmentsUpdated'), 'success');
            // Reload tile
            await loadRoutingTile();
        } catch (error) {
            console.error('Failed to refresh segments:', error);
            showToast(t('errors.segmentsUpdate'), 'error');
        } finally {
            btns.forEach(b => { b.disabled = false; b.classList.remove('loading'); });
        }
    }

    // ============================================
    // Donate Functions
    // ============================================
    
    async function loadDonateSettings() {
        try {
            const data = await api('/settings.cgi');
            if (data.success && data.data && data.data.usdt_wallet) {
                state.usdtWallet = data.data.usdt_wallet;
                const donateBtn = $('#donate-btn');
                if (donateBtn) donateBtn.classList.remove('hidden');
            }
        } catch (_) {}
    }
    
    function openDonateModal() {
        if (!state.usdtWallet) return;
        const addressEl = $('#donate-address');
        if (addressEl) addressEl.textContent = state.usdtWallet;
        showModal($('#donate-modal'));
    }
    
    function maybeShowDonateAfterConfig() {
        if (!state.usdtWallet) return;
        try { if (localStorage.getItem('donateShown')) return; } catch (_) {}
        try { localStorage.setItem('donateShown', '1'); } catch (_) {}
        setTimeout(() => openDonateModal(), 500);
    }

    // ============================================
    // Logs Functions
    // ============================================
    
    function openLogsModal() {
        const modal = $('#logs-modal');
        showModal(modal);
        loadLog(state.currentLogName);
    }
    
    async function loadLog(logName) {
        state.currentLogName = logName;
        
        // Update active tab
        $$('.logs-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.log === logName);
        });
        
        const output = $('#logs-output');
        const info = $('#logs-info');
        
        output.textContent = t('logs.loading');
        info.textContent = t('logs.loading');
        
        try {
            const response = await api(`/logs.cgi/${logName}?lines=300`);
            
            if (response.exists === false) {
                output.textContent = t('logs.fileNotExists');
                info.textContent = response.path || '';
                return;
            }
            
            // Decode escape sequences
            let content = response.content || '';
            content = content.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
            
            if (!content.trim()) {
                content = t('logs.empty');
            }
            
            // Highlighting — on escaped text: log lines carry outside input (request paths
            // from internet scanners, host names), never markup
            content = highlightLogs(escapeHtml(content));
            
            output.innerHTML = content;
            
            // Scroll down
            const container = $('#logs-content');
            container.scrollTop = container.scrollHeight;
            
            // Update info
            const sizeKB = Math.round((response.size || 0) / 1024);
            info.textContent = t('logs.info').replace('{path}', response.path).replace('{lines}', response.total_lines || 0).replace('{size}', sizeKB);
            
        } catch (error) {
            output.textContent = t('errors.loading') + ': ' + error.message;
            info.textContent = t('logs.error');
        }
    }
    
    function highlightLogs(content) {
        // Highlight errors and important messages
        return content
            .replace(/\b(ERROR|FATAL|CRITICAL|error|Error)\b/g, '<span class="log-error">$1</span>')
            .replace(/\b(WARN|WARNING|warn|Warning)\b/g, '<span class="log-warning">$1</span>')
            .replace(/\b(INFO|info)\b/g, '<span class="log-info">$1</span>')
            .replace(/\b(SUCCESS|OK|success)\b/g, '<span class="log-success">$1</span>');
    }
    
    async function clearCurrentLog() {
        if (!confirm(t('logs.confirmClear').replace('{name}', state.currentLogName))) return;
        
        try {
            await api(`/logs.cgi/clear/${state.currentLogName}`, { method: 'POST' });
            showToast(t('success.logCleared'), 'success');
            loadLog(state.currentLogName);
        } catch (error) {
            showToast(t('errors.withMessage', {message: error.message}), 'error');
        }
    }
    
    async function clearAllLogs() {
        if (!confirm(t('logs.confirmClearAll'))) return;
        
        try {
            await api('/logs.cgi/clear-all', { method: 'POST' });
            showToast(t('success.allLogsCleared'), 'success');
            loadLog(state.currentLogName);
        } catch (error) {
            showToast(t('errors.withMessage', {message: error.message}), 'error');
        }
    }

    // Export for debugging
    // QR Code Modal
    function showQRCode(url, userName) {
        const modal = $('#qr-modal');
        const title = $('#qr-modal-title');
        const container = $('#qr-modal-canvas');
        const textEl = $('#qr-modal-text');
        
        if (!modal || !container) {
            showToast(t('errors.qrModalNotFound'), 'error');
            return;
        }
        
        title.textContent = `QR-код: ${userName}`;
        container.innerHTML = '';
        if (textEl) textEl.textContent = url;
        
        if (typeof QRCode !== 'undefined') {
            try {
                new QRCode(container, {
                    text: url,
                    width: 256,
                    height: 256,
                    colorDark: '#000000',
                    colorLight: '#ffffff',
                    correctLevel: QRCode.CorrectLevel.M
                });
            } catch (e) {
                container.innerHTML = `<p class="text-error">${t('logs.qrError')}</p>`;
                console.error('QR code generation error:', e);
            }
        } else {
            container.innerHTML = `<p class="text-error">${t('logs.qrLibNotLoaded')}</p>`;
        }
        
        showModal($('#qr-modal'));
    }
    
    // ============================================
    // FEAT-011: Lists Auto-Update
    // ============================================
    
    const listsState = {
        autoUpdateEnabled: true,
        updateInterval: 24,
        lastUpdate: null,
        source: null,
        isUpdating: false
    };
    
    function formatListsSourceDisplay(url) {
        if (!url) return '—';
        try {
            const u = new URL(url);
            if (u.hostname === 'raw.githubusercontent.com' && u.pathname) {
                const parts = u.pathname.replace(/^\/+/, '').split('/');
                if (parts.length >= 2) return `${parts[0]}/${parts[1]}`;
            }
            return u.hostname || url;
        } catch (_) {
            return url;
        }
    }
    
    async function loadListsStatus() {
        try {
            const response = await fetch(`${CONFIG.API_BASE}/lists.cgi/status`);
            if (!response.ok) return;
            
            const data = await response.json();
            listsState.autoUpdateEnabled = data.auto_update_enabled;
            listsState.updateInterval = data.update_interval;
            listsState.lastUpdate = data.last_update;
            listsState.source = data.source || null;
            
            updateListsTileUI();
        } catch (error) {
            console.error('Failed to load lists status:', error);
        }
    }
    
    function updateScheduleHint(tab, interval) {
        const hint = $(`#lists-schedule-hint-${tab}`);
        if (!hint) return;
        
        const scheduleKey = `autoupdate.schedule${interval}`;
        hint.textContent = t(scheduleKey);
    }
    
    function updateListsTileUI() {
        // Block events during programmatic update
        listsSyncing = true;
        
        // Update both tiles (on Domains and Subnets tabs)
        ['domains', 'subnets'].forEach(tab => {
            const checkbox = $(`#lists-auto-update-checkbox-${tab}`);
            const interval = $(`#lists-interval-select-${tab}`);
            const lastUpdate = $(`#lists-last-update-${tab}`);
            const tile = $(`#lists-auto-update-tile-${tab}`);
            const loader = $(`#lists-update-loader-${tab}`);
            const sourceDisplay = $(`#lists-source-display-${tab}`);
            
            if (checkbox) checkbox.checked = listsState.autoUpdateEnabled;
            if (interval) interval.value = listsState.updateInterval;
            if (sourceDisplay) {
                sourceDisplay.textContent = formatListsSourceDisplay(listsState.source);
                sourceDisplay.title = listsState.source || '';
            }
            
            // Update schedule hint
            updateScheduleHint(tab, listsState.updateInterval);
            
            if (lastUpdate) {
                if (listsState.lastUpdate) {
                    const date = new Date(listsState.lastUpdate);
                    lastUpdate.textContent = `${t('autoupdate.lastUpdate')}: ${date.toLocaleString()}`;
                } else {
                    lastUpdate.textContent = `${t('autoupdate.lastUpdate')}: ${t('autoupdate.never')}`;
                }
            }
            
            if (tile) {
                tile.classList.toggle('disabled', !listsState.autoUpdateEnabled);
                tile.classList.toggle('updating', listsState.isUpdating);
            }
            
            if (loader) {
                loader.classList.toggle('hidden', !listsState.isUpdating);
            }
            
            const refreshBtn = $(`#lists-refresh-btn-${tab}`);
            if (refreshBtn) {
                refreshBtn.classList.toggle('spinning', listsState.isUpdating);
                refreshBtn.disabled = listsState.isUpdating;
            }
        });
        
        // Unblock after UI update
        setTimeout(() => { listsSyncing = false; }, 50);
    }
    
    async function toggleListsAutoUpdate(enabled) {
        try {
            const response = await fetch(`${CONFIG.API_BASE}/lists.cgi/toggle?enabled=${enabled}`);
            
            const data = await response.json();
            
            if (data.success) {
                listsState.autoUpdateEnabled = data.auto_update_enabled;
                updateListsTileUI();
                showToast(enabled ? t('autoupdate.enabledMsg') : t('autoupdate.disabledMsg'), 'success');
                
                // If enabled — start update
                if (enabled) {
                    triggerListsUpdate();
                }
            } else {
                showToast(t(data.error) || t('errors.unknown'), 'error');
            }
        } catch (error) {
            console.error('Toggle lists auto-update error:', error);
            showToast(t('errors.network'), 'error');
        }
    }
    
    async function setListsInterval(interval) {
        try {
            const response = await fetch(`${CONFIG.API_BASE}/lists.cgi/interval?interval=${parseInt(interval)}`);
            
            const data = await response.json();
            
            if (data.success) {
                listsState.updateInterval = data.update_interval;
                updateListsTileUI();
                showToast(t('autoupdate.intervalChanged').replace('{interval}', `${interval}${t('subscription.hours')}`), 'success');
            } else {
                showToast(t(data.error) || t('errors.unknown'), 'error');
            }
        } catch (error) {
            console.error('Set lists interval error:', error);
            showToast(t('errors.network'), 'error');
        }
    }
    
    async function triggerListsUpdate() {
        if (listsState.isUpdating) return;
        
        listsState.isUpdating = true;
        updateListsTileUI();
        
        try {
            const response = await fetch(`${CONFIG.API_BASE}/lists.cgi/update`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });
            
            const data = await response.json();
            
            if (data.success) {
                listsState.lastUpdate = data.last_update;
                if (data.domains !== undefined && data.subnets !== undefined) {
                    showToast(t('success.listsUpdated').replace('{domains}', data.domains).replace('{subnets}', data.subnets), 'success');
                } else {
                    showToast(t('success.listsUpdatedShort'), 'success');
                }
                await loadListsStatus();
            } else {
                showToast(data.message || t('autoupdate.updateError'), 'warning');
            }
        } catch (error) {
            console.error('Trigger lists update error:', error);
            showToast(t('errors.network'), 'error');
        } finally {
            listsState.isUpdating = false;
            updateListsTileUI();
        }
    }
    
    // Flag to prevent double calls during sync
    let listsSyncing = false;
    
    function initListsAutoUpdate() {
        // Initialize handlers for both tiles
        ['domains', 'subnets'].forEach(tab => {
            const checkbox = $(`#lists-auto-update-checkbox-${tab}`);
            const interval = $(`#lists-interval-select-${tab}`);
            const refreshBtn = $(`#lists-refresh-btn-${tab}`);
            const viewBtn = $(`#lists-view-btn-${tab}`);
            const transferBtn = $(`#lists-transfer-btn-${tab}`);
            
            if (checkbox) {
                checkbox.addEventListener('change', (e) => {
                    if (listsSyncing) return; // Prevent double call
                    listsSyncing = true;
                    
                    // Sync state between tiles
                    const otherTab = tab === 'domains' ? 'subnets' : 'domains';
                    const otherCheckbox = $(`#lists-auto-update-checkbox-${otherTab}`);
                    if (otherCheckbox) otherCheckbox.checked = e.target.checked;
                    
                    toggleListsAutoUpdate(e.target.checked);
                    
                    setTimeout(() => { listsSyncing = false; }, 100);
                });
            }
            
            if (interval) {
                interval.addEventListener('change', (e) => {
                    if (listsSyncing) return;
                    listsSyncing = true;
                    
                    // Sync between tiles
                    const otherTab = tab === 'domains' ? 'subnets' : 'domains';
                    const otherInterval = $(`#lists-interval-select-${otherTab}`);
                    if (otherInterval) otherInterval.value = e.target.value;
                    
                    // Update schedule hints
                    updateScheduleHint(tab, e.target.value);
                    updateScheduleHint(otherTab, e.target.value);
                    
                    setListsInterval(e.target.value);
                    
                    setTimeout(() => { listsSyncing = false; }, 100);
                });
            }
            
            if (refreshBtn) {
                refreshBtn.addEventListener('click', () => {
                    triggerListsUpdate();
                });
            }
            
            if (viewBtn) {
                viewBtn.addEventListener('click', () => {
                    openRemoteListsModal();
                });
            }
            
            if (transferBtn) {
                transferBtn.addEventListener('click', () => {
                    openTransferToLocalModal();
                });
            }
        });
        
        // Initialize tabs in modal
        initRemoteListsTabs();
        
        // Wire confirm button for transfer modal (once)
        const transferConfirm = $('#transfer-to-local-confirm-btn');
        if (transferConfirm && !transferConfirm._wired) {
            transferConfirm._wired = true;
            transferConfirm.addEventListener('click', () => confirmTransferToLocal());
        }
        
        // Load status
        loadListsStatus();
    }
    
    // Transfer remote → local: open mode-selection modal
    function openTransferToLocalModal() {
        const modal = $('#transfer-to-local-modal');
        if (!modal) return;
        const scopeText = $('#transfer-to-local-scope-text');
        if (scopeText) {
            scopeText.textContent = t('transferToLocal.scopeAll');
        }
        // Reset radio to default
        const replaceRadio = modal.querySelector('input[name="transfer-mode"][value="replace"]');
        if (replaceRadio) replaceRadio.checked = true;
        showModal(modal);
    }
    
    async function confirmTransferToLocal() {
        const modal = $('#transfer-to-local-modal');
        if (!modal) return;
        const checked = modal.querySelector('input[name="transfer-mode"]:checked');
        const mode = checked ? checked.value : 'replace';
        const btn = $('#transfer-to-local-confirm-btn');
        const originalText = btn ? btn.textContent : '';
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = `<span class="btn-spinner"></span> ${t('common.loading')}`;
        }
        try {
            const data = await api('/lists.cgi/transfer', {
                method: 'POST',
                body: JSON.stringify({ kind: 'all', mode })
            });
            if (data.success) {
                hideModal(modal);
                const entries = data.total_entries ?? data.data?.total_entries ?? 0;
                const files = data.files_processed ?? data.data?.files_processed ?? 0;
                showToast(
                    t('transferToLocal.success')
                        .replace('{n}', entries)
                        .replace('{f}', files),
                    'success'
                );
                
                // Reflect: auto-update checkbox is now OFF on both tiles
                ['domains', 'subnets'].forEach(t2 => {
                    const cb = $(`#lists-auto-update-checkbox-${t2}`);
                    if (cb) cb.checked = false;
                });
                listsState.enabled = false;
                updateListsTileUI();
                
                // Reload both editors so user sees the new merged content
                await Promise.all([loadDomains(), loadSubnets()]);
            }
        } catch (error) {
            showToast(t(error.message) || error.message, 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = originalText;
            }
        }
    }
    
    // Remote lists modal tabs
    function initRemoteListsTabs() {
        document.querySelectorAll('[data-remotetab]').forEach(btn => {
            btn.addEventListener('click', () => {
                const tabId = btn.dataset.remotetab;
                
                // Deactivate all tabs
                document.querySelectorAll('[data-remotetab]').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.remotetab-content').forEach(c => {
                    c.classList.remove('active');
                    c.classList.add('hidden');
                });
                
                // Activate selected
                btn.classList.add('active');
                const content = $(`#remotetab-${tabId}`);
                if (content) {
                    content.classList.add('active');
                    content.classList.remove('hidden');
                }
            });
        });
    }
    
    // Open remote lists modal
    // Set shown in the viewer: World files in remote-lists/, Russia in remote-lists/direct/
    let remoteListSet = 'world';

    function openRemoteListsModal() {
        // Opens on the set the page is showing; the switch changes it inside the viewer
        remoteListSet = state.listSet === 'russia' ? 'russia' : 'world';
        markListSetSwitch('remote-lists-set', remoteListSet);
        document.querySelectorAll('#remote-lists-set [data-listset]').forEach(btn => {
            if (btn._wired) return;
            btn._wired = true;
            btn.addEventListener('click', () => {
                if (remoteListSet === btn.dataset.listset) return;
                remoteListSet = btn.dataset.listset;
                markListSetSwitch('remote-lists-set', remoteListSet);
                ['tcp-udp-domains', 'udp-domains', 'tcp-udp-subnets', 'udp-subnets'].forEach(id => {
                    const cnt = $(`#remote-${id}-count`);
                    if (cnt) cnt.textContent = '—';
                });
                loadRemoteLists();
            });
        });
        return loadRemoteLists();
    }

    // Fill the viewer with the chosen set's downloaded files
    async function loadRemoteLists() {
        const modal = $('#remote-lists-modal');
        if (!modal) return;
        
        // Show loading
        ['tcp-udp-domains', 'udp-domains', 'tcp-udp-subnets', 'udp-subnets'].forEach(id => {
            const content = $(`#remote-${id}-content`);
            if (content) content.textContent = t('remoteLists.loading');
        });
        
        showModal(modal);
        
        try {
            const listSet = remoteListSet;
            const response = await fetch(withListSet(`${CONFIG.API_BASE}/lists.cgi/files`, listSet));
            if (!response.ok) throw new Error('Failed to load files');
            if (listSet !== remoteListSet) return; // switched to the other set while loading
            
            const data = await response.json();
            
            // Update time
            const updatedEl = $('#remote-lists-updated');
            if (updatedEl) {
                if (data.last_update) {
                    const date = new Date(data.last_update);
                    updatedEl.textContent = `${t('remoteLists.updated')}: ${date.toLocaleString()}`;
                } else {
                    updatedEl.textContent = `${t('remoteLists.updated')}: ${t('autoupdate.never')}`;
                }
            }
            
            // Update source link
            const sourceLink = $('#remote-lists-source-link');
            if (sourceLink && data.source) {
                sourceLink.href = data.source;
                // The Russia set comes from the same source as direct_<file>
                sourceLink.textContent = formatListsSourceDisplay(data.source) + (data.file_prefix ? ` · ${data.file_prefix}*` : '');
                sourceLink.title = data.source;
            }
            
            // Fill content
            const files = data.files;
            
            if (files.tcp_udp_domains) {
                $('#remote-tcp-udp-domains-content').textContent = files.tcp_udp_domains.content || t('lists.empty');
                $('#remote-tcp-udp-domains-count').textContent = files.tcp_udp_domains.count || 0;
            }
            
            if (files.udp_domains) {
                $('#remote-udp-domains-content').textContent = files.udp_domains.content || t('lists.empty');
                $('#remote-udp-domains-count').textContent = files.udp_domains.count || 0;
            }
            
            if (files.tcp_udp_subnets) {
                $('#remote-tcp-udp-subnets-content').textContent = files.tcp_udp_subnets.content || t('lists.empty');
                $('#remote-tcp-udp-subnets-count').textContent = files.tcp_udp_subnets.count || 0;
            }
            
            if (files.udp_subnets) {
                $('#remote-udp-subnets-content').textContent = files.udp_subnets.content || t('lists.empty');
                $('#remote-udp-subnets-count').textContent = files.udp_subnets.count || 0;
            }
            
        } catch (error) {
            console.error('Failed to load remote lists:', error);
            ['tcp-udp-domains', 'udp-domains', 'tcp-udp-subnets', 'udp-subnets'].forEach(id => {
                const content = $(`#remote-${id}-content`);
                if (content) content.textContent = t('errors.loading');
            });
        }
    }
    
    // ============================================
    // IPSet viewer + manual warmup
    // ============================================
    const IPSET_NAMES = [
        'vpn_domains', 'vpn_domains_udp', 'vpn_domains6', 'vpn_domains6_udp',
        'vpn_subnets', 'vpn_subnets_udp', 'vpn_subnets6', 'vpn_subnets6_udp'
    ];
    let _ipsetWarmupPoll = null;
    // Set shown in the viewer: World lists fill the vpn_* ipsets, Russia the direct_* ones.
    // The page keeps the vpn_* element ids as slots for either set.
    let ipsetListSet = 'world';
    const ipsetPrefix = () => (ipsetListSet === 'russia' ? 'direct' : 'vpn');

    // Highlight the chosen set in a list viewer's ruunblockdomains / ruservices switch
    function markListSetSwitch(navId, listSet) {
        document.querySelectorAll(`#${navId} [data-listset]`).forEach(b =>
            b.classList.toggle('active', b.dataset.listset === listSet));
    }

    function resetIpsetView() {
        IPSET_NAMES.forEach(name => {
            const pre = $(`#ipset-content-${name}`);
            if (pre) pre.textContent = t('common.loading');
            const cnt = $(`#ipset-count-${name}`);
            if (cnt) cnt.textContent = '—';
        });
    }

    function initIpsetSetSwitch() {
        document.querySelectorAll('#ipset-set [data-listset]').forEach(btn => {
            if (btn._wired) return;
            btn._wired = true;
            btn.addEventListener('click', () => {
                if (ipsetListSet === btn.dataset.listset) return;
                ipsetListSet = btn.dataset.listset;
                markListSetSwitch('ipset-set', ipsetListSet);
                resetIpsetView();
                loadIpsetStatus();
            });
        });
    }
    
    function initIpsetTabs() {
        document.querySelectorAll('[data-ipsettab]').forEach(btn => {
            if (btn._wired) return;
            btn._wired = true;
            btn.addEventListener('click', () => {
                const name = btn.dataset.ipsettab;
                document.querySelectorAll('[data-ipsettab]').forEach(b => b.classList.remove('active'));
                document.querySelectorAll('.ipsettab-content').forEach(c => {
                    c.classList.remove('active');
                    c.classList.add('hidden');
                });
                btn.classList.add('active');
                const pane = $(`#ipsettab-${name}`);
                if (pane) {
                    pane.classList.add('active');
                    pane.classList.remove('hidden');
                }
            });
        });
    }
    
    function openIpsetModal() {
        const modal = $('#ipset-modal');
        if (!modal) return;
        initIpsetTabs();
        initIpsetSetSwitch();
        // Opens on the set the page is showing; the switch changes it inside the viewer
        ipsetListSet = state.listSet === 'russia' ? 'russia' : 'world';
        markListSetSwitch('ipset-set', ipsetListSet);
        resetIpsetView();
        showModal(modal);
        loadIpsetStatus();
    }
    
    async function loadIpsetStatus() {
        try {
            const listSet = ipsetListSet;
            const data = await api(withListSet('/domains.cgi/ipset-status', listSet));
            if (!data.success) throw new Error('failed');
            if (listSet !== ipsetListSet) return; // switched to the other set while loading
            const sets = data.data;
            IPSET_NAMES.forEach(name => {
                // vpn_* slots on the page, the router answers with the chosen set's names
                const info = sets[name.replace(/^vpn/, ipsetPrefix())] || { count: 0, entries: [], exists: false, truncated: false };
                const pre = $(`#ipset-content-${name}`);
                const cnt = $(`#ipset-count-${name}`);
                if (cnt) cnt.textContent = info.count != null ? info.count : 0;
                if (pre) {
                    if (!info.exists) {
                        pre.textContent = t('ipset.notLoaded');
                    } else if (!info.entries || info.entries.length === 0) {
                        pre.textContent = t('lists.empty');
                    } else {
                        let body = info.entries.join('\n');
                        if (info.truncated) {
                            body += `\n\n…${t('ipset.truncated').replace('{n}', sets.max_lines)}`;
                        }
                        pre.textContent = body;
                    }
                }
            });
            
            // Reflect warmup status
            const statusEl = $('#ipset-warmup-status');
            const warmupBtn = $('#ipset-warmup-btn');
            if (sets.warmup_running) {
                if (statusEl) statusEl.textContent = t('ipset.warmupRunning');
                if (warmupBtn) warmupBtn.disabled = true;
                if (!_ipsetWarmupPoll) {
                    _ipsetWarmupPoll = setInterval(loadIpsetStatus, 5000);
                }
            } else {
                if (statusEl && statusEl.textContent === t('ipset.warmupRunning')) {
                    statusEl.textContent = t('ipset.warmupFinished');
                    setTimeout(() => { if (statusEl.textContent === t('ipset.warmupFinished')) statusEl.textContent = ''; }, 5000);
                }
                if (warmupBtn) warmupBtn.disabled = false;
                if (_ipsetWarmupPoll) {
                    clearInterval(_ipsetWarmupPoll);
                    _ipsetWarmupPoll = null;
                }
            }
        } catch (error) {
            IPSET_NAMES.forEach(name => {
                const pre = $(`#ipset-content-${name}`);
                if (pre) pre.textContent = t('errors.loading');
            });
        }
    }
    
    async function triggerIpsetWarmup() {
        const warmupBtn = $('#ipset-warmup-btn');
        const statusEl = $('#ipset-warmup-status');
        try {
            if (warmupBtn) warmupBtn.disabled = true;
            if (statusEl) statusEl.textContent = t('ipset.warmupStarting');
            const data = await api('/domains.cgi/warmup', { method: 'POST', body: JSON.stringify({}) });
            if (data.success) {
                if (statusEl) statusEl.textContent = t('ipset.warmupRunning');
                showToast(t('ipset.warmupStarted'), 'info');
                if (!_ipsetWarmupPoll) {
                    _ipsetWarmupPoll = setInterval(loadIpsetStatus, 5000);
                }
                // Refresh once immediately to pick up warmup_running flag
                setTimeout(loadIpsetStatus, 1000);
            }
        } catch (error) {
            if (warmupBtn) warmupBtn.disabled = false;
            if (statusEl) statusEl.textContent = '';
            showToast(t(error.message) || error.message, 'error');
        }
    }
    
    function initIpsetViewerHandlers() {
        const openBtn = $('#ipset-view-btn');
        if (openBtn && !openBtn._wired) {
            openBtn._wired = true;
            openBtn.addEventListener('click', openIpsetModal);
        }
        const refreshBtn = $('#ipset-refresh-btn');
        if (refreshBtn && !refreshBtn._wired) {
            refreshBtn._wired = true;
            refreshBtn.addEventListener('click', loadIpsetStatus);
        }
        const warmupBtn = $('#ipset-warmup-btn');
        if (warmupBtn && !warmupBtn._wired) {
            warmupBtn._wired = true;
            warmupBtn.addEventListener('click', triggerIpsetWarmup);
        }
        const downloadBtn = $('#ipset-download-btn');
        if (downloadBtn && !downloadBtn._wired) {
            downloadBtn._wired = true;
            downloadBtn.addEventListener('click', downloadIpsetSnapshot);
        }
    }

    function downloadIpsetSnapshot() {
        // Browser handles the file via Content-Disposition header from the CGI.
        // Anchor click is preferred over window.location to keep the modal open.
        const url = withListSet(CONFIG.API_BASE + '/domains.cgi/ipset-export', ipsetListSet);
        const a = document.createElement('a');
        a.href = url;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => a.remove(), 0);
        showToast(t('ipset.downloadStarted'), 'info', 2500);
    }

    window.VPNManager = {
        state,
        loadStatus,
        loadConfigs,
        // loadDevices, — DISABLED
        loadSSServerStatus,
        openDeleteSSUserModal,
        openRenameSSUserModal,
        regenerateUserKey,
        toggleUserSuspend,
        openLogsModal,
        loadLog,
        showQRCode,
        // FEAT-011
        loadListsStatus,
        triggerListsUpdate,
        // i18n + UX bridges for sub-modules (e.g. VPNFailover)
        t,
        showToast
    };
    
    // Call init after page load
    document.addEventListener('DOMContentLoaded', initListsAutoUpdate);
    document.addEventListener('DOMContentLoaded', initIpsetViewerHandlers);
})();

// ============================================
// System Monitor Module
// ============================================
(function() {
    'use strict';
    
    let updateInterval = null;
    const UPDATE_INTERVAL_MS = 5000; // Update every 5 seconds
    
    // Format bytes to human readable
    function formatBytes(mb) {
        if (mb >= 1024) {
            return (mb / 1024).toFixed(1) + ' GB';
        }
        return mb + ' MB';
    }
    
    // Format uptime to human readable
    function formatUptime(seconds) {
        const days = Math.floor(seconds / 86400);
        const hours = Math.floor((seconds % 86400) / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        
        if (days > 0) {
            return `${days}d ${hours}h ${minutes}m`;
        } else if (hours > 0) {
            return `${hours}h ${minutes}m`;
        } else {
            return `${minutes}m`;
        }
    }
    
    // Update system metrics
    async function updateSystemMetrics() {
        try {
            const response = await fetch('/api/system.cgi');
            if (!response.ok) {
                throw new Error('Failed to fetch system metrics');
            }
            
            const result = await response.json();
            if (!result.success) {
                throw new Error(result.error || 'Unknown error');
            }
            
            const data = result.data;
            
            // Update CPU - show load average directly
            const cpuValue = document.getElementById('cpu-value');
            const cpuLoad = document.getElementById('cpu-load');
            
            if (cpuValue) {
                // Show load average (1 min) as the main value
                cpuValue.textContent = data.cpu.load1;
            }
            
            if (cpuLoad) {
                cpuLoad.textContent = `load: ${data.cpu.load5}/${data.cpu.load15}`;
            }
            
            // Update Memory
            const memoryValue = document.getElementById('memory-value');
            const memoryDetails = document.getElementById('memory-details');
            
            if (memoryValue) {
                memoryValue.textContent = data.memory.percent + '%';
            }
            
            if (memoryDetails) {
                memoryDetails.textContent = `${data.memory.used} / ${data.memory.total} MB`;
            }
            
            // Update Disk
            const diskValue = document.getElementById('disk-value');
            const diskDetails = document.getElementById('disk-details');
            
            if (diskValue) {
                diskValue.textContent = data.disk.percent + '%';
            }
            
            if (diskDetails) {
                diskDetails.textContent = `${data.disk.used} / ${data.disk.total}`;
            }
            
            // Update Uptime
            const uptimeValue = document.getElementById('uptime-value');
            if (uptimeValue) {
                uptimeValue.textContent = formatUptime(data.uptime);
            }
            document.dispatchEvent(new Event('system-metrics'));
            
        } catch (error) {
            console.error('Failed to update system metrics:', error);
            ['cpu-value', 'memory-value', 'disk-value', 'uptime-value'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.textContent = 'Error';
            });
        }
    }

    
    // Start auto-update
    function startMonitoring() {
        // Initial update
        updateSystemMetrics();
        
        // Set up periodic updates
        if (updateInterval) {
            clearInterval(updateInterval);
        }
        updateInterval = setInterval(updateSystemMetrics, UPDATE_INTERVAL_MS);
    }
    
    // Stop auto-update
    function stopMonitoring() {
        if (updateInterval) {
            clearInterval(updateInterval);
            updateInterval = null;
        }
    }
    
    // Initialize
    function init() {
        // Toggle collapse/expand - clickable header and button
        const toggleBtn = document.getElementById('toggle-system-monitor');
        const monitorHeader = document.querySelector('#system-monitor-card .status-card-header');
        const monitorBody = document.getElementById('system-monitor-body');
        const chevronIcon = toggleBtn ? toggleBtn.querySelector('.chevron-icon') : null;
        
        const doToggle = () => {
            if (monitorBody) {
                monitorBody.classList.toggle('collapsed');
            }
            if (chevronIcon) {
                chevronIcon.classList.toggle('collapsed');
            }
        };
        
        // Click on button
        if (toggleBtn) {
            toggleBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                doToggle();
            });
        }
        
        // Click on header (except buttons)
        if (monitorHeader) {
            monitorHeader.style.cursor = 'pointer';
            monitorHeader.addEventListener('click', (e) => {
                // Don't toggle if clicked on a button
                if (!e.target.closest('button')) {
                    doToggle();
                }
            });
        }
        
        const refreshBtn = document.getElementById('refresh-system-btn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                // Add spin animation
                refreshBtn.style.transform = 'rotate(360deg)';
                refreshBtn.style.transition = 'transform 0.5s ease';
                setTimeout(() => {
                    refreshBtn.style.transform = '';
                }, 500);
                
                updateSystemMetrics();
            });
        }
        
        // Start monitoring when VPN tab is active
        const vpnTab = document.getElementById('tab-vpn');
        if (vpnTab && vpnTab.classList.contains('active')) {
            startMonitoring();
        }
        
        // Listen for tab changes
        document.addEventListener('click', (e) => {
            const tabBtn = e.target.closest('[data-tab]');
            if (tabBtn) {
                const tabId = tabBtn.getAttribute('data-tab');
                if (tabId === 'vpn') {
                    startMonitoring();
                } else {
                    stopMonitoring();
                }
            }
        });
        
        // Stop monitoring when page is hidden
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                stopMonitoring();
            } else {
                const vpnTab = document.getElementById('tab-vpn');
                if (vpnTab && vpnTab.classList.contains('active')) {
                    startMonitoring();
                }
            }
        });
    }

    
    // Initialize after DOM is ready
    document.addEventListener('DOMContentLoaded', init);
    
    // Export for testing
    window.SystemMonitor = {
        update: updateSystemMetrics,
        start: startMonitoring,
        stop: stopMonitoring
    };
})();

// ============================================
// Failover Module (auto-switch VPN configs)
// ============================================
(function() {
    'use strict';
    
    const API_BASE = '/api';
    let pollTimer = null;
    let saving = false;
    
    function $(s) { return document.querySelector(s); }
    
    // i18n bridge: defer to main module's t() if available
    function tr(key, fallback) {
        try {
            if (window.VPNManager && typeof window.VPNManager.t === 'function') {
                const v = window.VPNManager.t(key);
                if (v && v !== key) return v;
            }
        } catch (e) {}
        return fallback || key;
    }
    
    function relativeAgeLabel(sec) {
        if (sec < 60) return sec + tr('time.s', 's') + ' ' + tr('time.ago', 'ago');
        if (sec < 3600) return Math.floor(sec / 60) + tr('time.min', 'min') + ' ' + tr('time.ago', 'ago');
        if (sec < 86400) return Math.floor(sec / 3600) + tr('time.h', 'h') + ' ' + tr('time.ago', 'ago');
        return Math.floor(sec / 86400) + tr('time.d', 'd') + ' ' + tr('time.ago', 'ago');
    }
    
    async function apiCall(path, opts) {
        const res = await fetch(API_BASE + path, {
            credentials: 'same-origin',
            ...opts
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    }
    
    function relativeAge(iso) {
        if (!iso) return '—';
        const d = new Date(iso);
        if (isNaN(d.getTime())) return '—';
        const sec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
        return relativeAgeLabel(sec);
    }
    
    function renderStatus(data) {
        const lastEl = $('#failover-last');
        const histEl = $('#failover-history');
        const modeEl = $('#failover-mode-select');
        const intervalEl = $('#failover-interval-select');
        
        if (modeEl && data.mode) modeEl.value = data.mode;
        if (intervalEl && data.check_interval) intervalEl.value = String(data.check_interval);
        
        const state = data.daemon_state || {};
        if (lastEl) {
            const age = state.last_check_at ? relativeAge(state.last_check_at) : '—';
            const result = state.last_check_result || '—';
            let resultLabel = result;
            if (result === 'ok') resultLabel = tr('failover.statusOk', 'OK');
            else if (result === 'failed') resultLabel = tr('failover.statusFailed', 'FAILED');
            else if (result === 'no-active') resultLabel = tr('failover.noActive', 'no active config');
            const lastLbl = tr('failover.lastCheck', 'Last check');
            lastEl.innerHTML = `${lastLbl}: ${age} — <strong>${resultLabel}</strong>`;
        }
        
        const histSep = document.querySelector('.failover-history-sep');
        if (histEl) {
            const switches = state.switches || [];
            if (switches.length === 0) {
                histEl.textContent = '';
                if (histSep) histSep.style.display = 'none';
            } else {
                const recent = switches.slice(0, 3).map(sw => {
                    const fromLbl = sw.from_label || sw.from || '?';
                    const toLbl   = sw.to_label   || sw.to   || '?';
                    return `${relativeAge(sw.at)}: ${fromLbl} → ${toLbl}`;
                }).join(' · ');
                const recentLbl = tr('failover.recentSwitches', 'Recent switches');
                histEl.innerHTML = `<small>${recentLbl}: ${recent}</small>`;
                if (histSep) histSep.style.display = '';
            }
        }
        
        // Show/hide loader for "settings being saved"
        const loader = $('#failover-loader');
        if (loader) loader.classList.toggle('hidden', !saving);
    }
    
    async function loadStatus() {
        try {
            const data = await apiCall('/failover.cgi/status');
            if (data && (data.mode || data.daemon_state)) {
                // common.sh's json_response wraps differently from json_success — both shapes supported here
                renderStatus(data.success ? (data.data || {}) : data);
            }
        } catch (e) {
            console.warn('failover status load failed', e);
            // Only surface errors when the main UI is visible (user is logged in)
            const mainScreen = document.getElementById('main-screen');
            if (mainScreen && !mainScreen.classList.contains('hidden')) {
                toast(tr('failover.toastError', 'Health check request failed: ') + (e && e.message ? e.message : ''), 'error');
            }
        }
    }
    
    async function saveSettings() {
        const mode = $('#failover-mode-select').value;
        const interval = parseInt($('#failover-interval-select').value, 10);
        saving = true;
        const loader = $('#failover-loader');
        if (loader) loader.classList.remove('hidden');
        try {
            await apiCall('/failover.cgi/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mode, check_interval: interval })
            });
            // Restart polling cadence
            schedulePoll();
            await loadStatus();
        } catch (e) {
            console.warn('failover save failed', e);
            toast(tr('failover.toastError', 'Health check request failed: ') + (e && e.message ? e.message : ''), 'error');
        } finally {
            saving = false;
            if (loader) loader.classList.add('hidden');
        }
    }
    
    function toast(msg, type) {
        try {
            if (window.VPNManager && typeof window.VPNManager.showToast === 'function') {
                window.VPNManager.showToast(msg, type || 'info');
            }
        } catch (e) {}
    }
    
    async function manualCheck() {
        const btn = $('#failover-check-btn');
        const loader = $('#failover-loader');
        const originalHtml = btn ? btn.innerHTML : '';
        
        if (btn) {
            btn.disabled = true;
            btn.classList.add('btn-loading');
            btn.innerHTML = `<span class="btn-spinner"></span> ${tr('failover.checking', 'Checking…')}`;
        }
        if (loader) loader.classList.remove('hidden');
        
        try {
            const data = await apiCall('/failover.cgi/check', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: '{}'
            });
            // Response shape: raw status JSON (not wrapped)
            const status = data && (data.success !== undefined ? data.data || {} : data);
            renderStatus(status);
            
            const result = (status.daemon_state && status.daemon_state.last_check_result) || '';
            if (result === 'ok') {
                toast(tr('failover.toastOk', 'VPN is healthy'), 'success');
            } else if (result === 'failed') {
                toast(tr('failover.toastFailed', 'VPN unreachable'), 'error');
            } else if (result === 'no-active') {
                toast(tr('failover.toastNoActive', 'No active VPN config'), 'warning');
            } else {
                toast(tr('failover.toastDone', 'Check completed'), 'info');
            }
        } catch (e) {
            console.warn('failover check failed', e);
            if (e && e.message === 'HTTP 409') toast(tr('errors.vpnIsOff', 'The VPN is off. Turn it on first'), 'warning');
            else toast(tr('failover.toastError', 'Check failed: ') + (e && e.message ? e.message : ''), 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.classList.remove('btn-loading');
                btn.innerHTML = originalHtml;
            }
            if (loader) loader.classList.add('hidden');
        }
    }
    
    function schedulePoll() {
        if (pollTimer) {
            clearInterval(pollTimer);
            pollTimer = null;
        }
        // Poll status every 30s while VPN tab is visible
        pollTimer = setInterval(() => {
            const vpnTab = document.getElementById('tab-vpn');
            if (vpnTab && vpnTab.classList.contains('active') && !document.hidden) {
                loadStatus();
            }
        }, 30000);
    }
    
    let wired = false;
    
    function init() {
        const tile = $('#failover-tile');
        if (!tile) return;
        
        if (!wired) {
            wired = true;
            const modeEl = $('#failover-mode-select');
            const intervalEl = $('#failover-interval-select');
            const checkBtn = $('#failover-check-btn');
            
            if (modeEl) modeEl.addEventListener('change', saveSettings);
            if (intervalEl) intervalEl.addEventListener('change', saveSettings);
            if (checkBtn) checkBtn.addEventListener('click', manualCheck);
            
            schedulePoll();
            
            // Reload status when switching to VPN tab
            document.addEventListener('click', (e) => {
                const tabBtn = e.target.closest('[data-tab="vpn"]');
                if (tabBtn) loadStatus();
            });
        }
        
        // Apply i18n to failover controls (options, labels) — safe to repeat
        if (window.VPNManager && typeof window.VPNManager.t === 'function') {
            tile.querySelectorAll('[data-i18n]').forEach(el => {
                const key = el.getAttribute('data-i18n');
                el.textContent = window.VPNManager.t(key);
            });
            tile.querySelectorAll('[data-i18n-title]').forEach(el => {
                const key = el.getAttribute('data-i18n-title');
                el.title = window.VPNManager.t(key);
            });
        }
    }
    
    document.addEventListener('DOMContentLoaded', init);
    
    window.VPNFailover = { reload: loadStatus, check: manualCheck, init };
})();