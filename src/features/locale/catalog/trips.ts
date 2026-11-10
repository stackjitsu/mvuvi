// User-facing strings for BMU trips, vessels, trackers and SOS. Registered in
// src/features/locale/messages.ts alongside the other per-feature files.
// Wording rule: describe what a tracker reported or what a BMU user recorded.
// Never claim live tracking, rescue dispatch or enforcement.

export const tripEnglish = {
  Trips: "Trips",
  "Trips could not be loaded.": "Trips could not be loaded.",
  "Record departures, see positions reported by paired trackers, and link each trip to the landing that closes it. Positions are as reported; this is not live tracking.":
    "Record departures, see positions reported by paired trackers, and link each trip to the landing that closes it. Positions are as reported; this is not live tracking.",
  Simulated: "Simulated",
  "From a simulated tracker (Wokwi) or marked simulated by the device. Not a real vessel position.":
    "From a simulated tracker (Wokwi) or marked simulated by the device. Not a real vessel position.",
  "At sea": "At sea",
  Overdue: "Overdue",
  Returned: "Returned",
  "Closed without landing": "Closed without landing",
  "Returned or closed": "Returned or closed",
  "All trips": "All trips",
  "Filter trips": "Filter trips",
  "Trip list": "Trip list",
  "Trip number": "Trip number",
  "Loading trips…": "Loading trips…",
  "Loading trip…": "Loading trip…",
  "No trips match this filter.": "No trips match this filter.",
  "Choose a trip to see its reported route and details.":
    "Choose a trip to see its reported route and details.",
  "Departed {time}": "Departed {time}",
  "Expected back {time}": "Expected back {time}",
  "Last fix {age}": "Last fix {age}",
  "No position reported for this trip.": "No position reported for this trip.",
  "Fix reported {age}": "Fix reported {age}",
  "Fix time not reported": "Fix time not reported",
  "Delayed or stale fix — not a current position":
    "Delayed or stale fix — not a current position",
  SOS: "SOS",
  "SOS alerts from this BMU's vessels": "SOS alerts from this BMU's vessels",
  "Mvuvi does not contact rescue services or send alerts outside this screen. Acknowledging records only that someone at this BMU has seen the alert. Follow your BMU's own emergency procedure.":
    "Mvuvi does not contact rescue services or send alerts outside this screen. Acknowledging records only that someone at this BMU has seen the alert. Follow your BMU's own emergency procedure.",
  "SOS — not yet acknowledged": "SOS — not yet acknowledged",
  "SOS — acknowledged at BMU": "SOS — acknowledged at BMU",
  "SOS cancelled by tracker": "SOS cancelled by tracker",
  "SOS reported by tracker at {time}; last update {age}.":
    "SOS reported by tracker at {time}; last update {age}.",
  "Last reported position": "Last reported position",
  "No position reported by the tracker.":
    "No position reported by the tracker.",
  "Seen at this BMU by {name} at {time}.":
    "Seen at this BMU by {name} at {time}.",
  "a BMU user": "a BMU user",
  "Acknowledge: I have seen this alert": "Acknowledge: I have seen this alert",
  "Acknowledgement recorded. The SOS stays open until the tracker cancels it.":
    "Acknowledgement recorded. The SOS stays open until the tracker cancels it.",
  "The acknowledgement could not be saved.":
    "The acknowledgement could not be saved.",
  "SOS incidents on this trip": "SOS incidents on this trip",
  "Record a departure (dispatch)": "Record a departure (dispatch)",
  "Register a vessel without an open trip to record a departure.":
    "Register a vessel without an open trip to record a departure.",
  Vessel: "Vessel",
  "Departure time": "Departure time",
  "Expected return": "Expected return",
  "Record departure": "Record departure",
  "Enter the departure and expected return times.":
    "Enter the departure and expected return times.",
  "The trip could not be saved.": "The trip could not be saved.",
  "{reference} recorded as at sea.": "{reference} recorded as at sea.",
  "Vessels and trackers ({count})": "Vessels and trackers ({count})",
  "No vessels are registered with this BMU yet.":
    "No vessels are registered with this BMU yet.",
  "Register a vessel": "Register a vessel",
  "Vessel name or label": "Vessel name or label",
  "Owner (optional)": "Owner (optional)",
  "Owner: {name}": "Owner: {name}",
  "Register vessel": "Register vessel",
  "Vessel registered at this BMU.": "Vessel registered at this BMU.",
  "The vessel could not be saved.": "The vessel could not be saved.",
  "No tracker paired.": "No tracker paired.",
  "Tracker {device}, paired {time}": "Tracker {device}, paired {time}",
  "Tracker device ID": "Tracker device ID",
  "Tracker source": "Tracker source",
  "Simulated (Wokwi)": "Simulated (Wokwi)",
  "Hardware device": "Hardware device",
  "Pair tracker": "Pair tracker",
  "Pair a different tracker": "Pair a different tracker",
  "Unpair tracker": "Unpair tracker",
  "Tracker paired to {vessel}.": "Tracker paired to {vessel}.",
  "Tracker unpaired from {vessel}.": "Tracker unpaired from {vessel}.",
  "The tracker pairing could not be saved.":
    "The tracker pairing could not be saved.",
  "Device credential for {device} on {vessel}":
    "Device credential for {device} on {vessel}",
  "Copy it into the tracker configuration now. It is shown only once and is not stored in readable form; to get a new one, unpair and pair again.":
    "Copy it into the tracker configuration now. It is shown only once and is not stored in readable form; to get a new one, unpair and pair again.",
  "I have copied it": "I have copied it",
  "The trip could not be loaded.": "The trip could not be loaded.",
  "The trip could not be updated.": "The trip could not be updated.",
  Departed: "Departed",
  "Returned (landing time)": "Returned (landing time)",
  "Hours at sea": "Hours at sea",
  "Closed without landing because": "Closed without landing because",
  "Tracker events on this trip": "Tracker events on this trip",
  "Past the expected return time and not yet linked to a landing. This is a record status only; check with the crew or owner.":
    "Past the expected return time and not yet linked to a landing. This is a record status only; check with the crew or owner.",
  "Reported route": "Reported route",
  "The line joins reported fixes in time order; it is not a measured track between them. Grey markers are earlier or delayed fixes.":
    "The line joins reported fixes in time order; it is not a measured track between them. Grey markers are earlier or delayed fixes.",
  "Showing the first 2,000 positions.": "Showing the first 2,000 positions.",
  "Opening the map shares your IP address and the viewed map area with Stadia Maps. Positions are drawn in your browser and are not sent to the map provider.":
    "Opening the map shares your IP address and the viewed map area with Stadia Maps. Positions are drawn in your browser and are not sent to the map provider.",
  "The map is unavailable. The reported positions are listed below.":
    "The map is unavailable. The reported positions are listed below.",
  "Reported trip route map": "Reported trip route map",
  "Linked landing": "Linked landing",
  "Catch per hour at sea (landed net kg ÷ hours at sea)":
    "Catch per hour at sea (landed net kg ÷ hours at sea)",
  Species: "Species",
  "Net kg": "Net kg",
  "kg per hour": "kg per hour",
  "Link to a recorded landing": "Link to a recorded landing",
  "No unlinked landing since departure": "No unlinked landing since departure",
  "Choose the landing for this trip": "Choose the landing for this trip",
  "Link landing and close trip": "Link landing and close trip",
  "Linking is never automatic. Record the landing first, then choose it here.":
    "Linking is never automatic. Record the landing first, then choose it here.",
  "Trip {reference} linked to the landing and marked returned.":
    "Trip {reference} linked to the landing and marked returned.",
  "Close without a landing": "Close without a landing",
  "Reason (required)": "Reason (required)",
  "Close trip without landing": "Close trip without landing",
  "Trip {reference} closed without a landing.":
    "Trip {reference} closed without a landing.",
  "Unassigned tracker events": "Unassigned tracker events",
  "{count} events from this BMU's trackers were captured outside any open trip and are kept unassigned. They are not added to a trip automatically.":
    "{count} events from this BMU's trackers were captured outside any open trip and are kept unassigned. They are not added to a trip automatically.",
} as const;

export const tripSwahili: Record<keyof typeof tripEnglish, string> = {
  Trips: "Safari",
  "Trips could not be loaded.": "Safari hazikuweza kupakiwa.",
  "Record departures, see positions reported by paired trackers, and link each trip to the landing that closes it. Positions are as reported; this is not live tracking.":
    "Rekodi kuondoka, angalia mahali paliporipotiwa na vifaa vya kufuatilia vilivyounganishwa, na unganisha kila safari na kutua kunakoifunga. Mahali ni kama palivyoripotiwa; huu si ufuatiliaji wa moja kwa moja.",
  Simulated: "Ya majaribio",
  "From a simulated tracker (Wokwi) or marked simulated by the device. Not a real vessel position.":
    "Kutoka kifaa cha majaribio (Wokwi) au kimewekwa alama ya majaribio na kifaa. Si mahali halisi pa chombo.",
  "At sea": "Baharini",
  Overdue: "Imechelewa",
  Returned: "Imerudi",
  "Closed without landing": "Imefungwa bila kutua",
  "Returned or closed": "Imerudi au imefungwa",
  "All trips": "Safari zote",
  "Filter trips": "Chuja safari",
  "Trip list": "Orodha ya safari",
  "Trip number": "Nambari ya safari",
  "Loading trips…": "Inapakia safari…",
  "Loading trip…": "Inapakia safari…",
  "No trips match this filter.":
    "Hakuna safari zinazolingana na kichujio hiki.",
  "Choose a trip to see its reported route and details.":
    "Chagua safari kuona njia iliyoripotiwa na maelezo yake.",
  "Departed {time}": "Iliondoka {time}",
  "Expected back {time}": "Inatarajiwa kurudi {time}",
  "Last fix {age}": "Mahali pa mwisho {age}",
  "No position reported for this trip.":
    "Hakuna mahali paliporipotiwa kwa safari hii.",
  "Fix reported {age}": "Mahali paliripotiwa {age}",
  "Fix time not reported": "Muda wa mahali haukuripotiwa",
  "Delayed or stale fix — not a current position":
    "Mahali pamechelewa au pamepitwa na wakati — si mahali pa sasa",
  SOS: "SOS",
  "SOS alerts from this BMU's vessels":
    "Tahadhari za SOS kutoka vyombo vya BMU hii",
  "Mvuvi does not contact rescue services or send alerts outside this screen. Acknowledging records only that someone at this BMU has seen the alert. Follow your BMU's own emergency procedure.":
    "Mvuvi haiwasiliani na huduma za uokoaji wala haitumi tahadhari nje ya skrini hii. Kuthibitisha kunarekodi tu kwamba mtu katika BMU hii ameona tahadhari. Fuata utaratibu wa dharura wa BMU yako.",
  "SOS — not yet acknowledged": "SOS — bado haijathibitishwa",
  "SOS — acknowledged at BMU": "SOS — imethibitishwa katika BMU",
  "SOS cancelled by tracker": "SOS imeghairiwa na kifaa",
  "SOS reported by tracker at {time}; last update {age}.":
    "SOS iliripotiwa na kifaa saa {time}; taarifa ya mwisho {age}.",
  "Last reported position": "Mahali paliporipotiwa mwisho",
  "No position reported by the tracker.": "Kifaa hakijaripoti mahali popote.",
  "Seen at this BMU by {name} at {time}.":
    "Imeonwa katika BMU hii na {name} saa {time}.",
  "a BMU user": "mtumiaji wa BMU",
  "Acknowledge: I have seen this alert": "Thibitisha: nimeona tahadhari hii",
  "Acknowledgement recorded. The SOS stays open until the tracker cancels it.":
    "Uthibitisho umerekodiwa. SOS inabaki wazi hadi kifaa kiighairi.",
  "The acknowledgement could not be saved.":
    "Uthibitisho haukuweza kuhifadhiwa.",
  "SOS incidents on this trip": "Matukio ya SOS katika safari hii",
  "Record a departure (dispatch)": "Rekodi kuondoka (kutuma)",
  "Register a vessel without an open trip to record a departure.":
    "Sajili chombo kisicho na safari iliyo wazi ili kurekodi kuondoka.",
  Vessel: "Chombo",
  "Departure time": "Muda wa kuondoka",
  "Expected return": "Kurudi kunakotarajiwa",
  "Record departure": "Rekodi kuondoka",
  "Enter the departure and expected return times.":
    "Weka muda wa kuondoka na wa kurudi unaotarajiwa.",
  "The trip could not be saved.": "Safari haikuweza kuhifadhiwa.",
  "{reference} recorded as at sea.": "{reference} imerekodiwa kuwa baharini.",
  "Vessels and trackers ({count})": "Vyombo na vifaa vya kufuatilia ({count})",
  "No vessels are registered with this BMU yet.":
    "Bado hakuna vyombo vilivyosajiliwa na BMU hii.",
  "Register a vessel": "Sajili chombo",
  "Vessel name or label": "Jina au alama ya chombo",
  "Owner (optional)": "Mmiliki (si lazima)",
  "Owner: {name}": "Mmiliki: {name}",
  "Register vessel": "Sajili chombo",
  "Vessel registered at this BMU.": "Chombo kimesajiliwa katika BMU hii.",
  "The vessel could not be saved.": "Chombo hakikuweza kuhifadhiwa.",
  "No tracker paired.": "Hakuna kifaa cha kufuatilia kilichounganishwa.",
  "Tracker {device}, paired {time}": "Kifaa {device}, kiliunganishwa {time}",
  "Tracker device ID": "Kitambulisho cha kifaa",
  "Tracker source": "Chanzo cha kifaa",
  "Simulated (Wokwi)": "Majaribio (Wokwi)",
  "Hardware device": "Kifaa halisi",
  "Pair tracker": "Unganisha kifaa",
  "Pair a different tracker": "Unganisha kifaa kingine",
  "Unpair tracker": "Tenganisha kifaa",
  "Tracker paired to {vessel}.": "Kifaa kimeunganishwa na {vessel}.",
  "Tracker unpaired from {vessel}.": "Kifaa kimetenganishwa na {vessel}.",
  "The tracker pairing could not be saved.":
    "Uunganishaji wa kifaa haukuweza kuhifadhiwa.",
  "Device credential for {device} on {vessel}":
    "Kitambulisho cha siri cha {device} kwenye {vessel}",
  "Copy it into the tracker configuration now. It is shown only once and is not stored in readable form; to get a new one, unpair and pair again.":
    "Kinakili kwenye mipangilio ya kifaa sasa. Kinaonyeshwa mara moja tu na hakihifadhiwi kwa namna inayosomeka; ili kupata kipya, tenganisha kisha unganisha tena.",
  "I have copied it": "Nimekinakili",
  "The trip could not be loaded.": "Safari haikuweza kupakiwa.",
  "The trip could not be updated.": "Safari haikuweza kusasishwa.",
  Departed: "Iliondoka",
  "Returned (landing time)": "Ilirudi (muda wa kutua)",
  "Hours at sea": "Saa baharini",
  "Closed without landing because": "Imefungwa bila kutua kwa sababu",
  "Tracker events on this trip": "Taarifa za kifaa katika safari hii",
  "Past the expected return time and not yet linked to a landing. This is a record status only; check with the crew or owner.":
    "Muda wa kurudi unaotarajiwa umepita na bado haijaunganishwa na kutua. Hii ni hali ya rekodi tu; wasiliana na wafanyakazi au mmiliki.",
  "Reported route": "Njia iliyoripotiwa",
  "The line joins reported fixes in time order; it is not a measured track between them. Grey markers are earlier or delayed fixes.":
    "Mstari unaunganisha mahali paliporipotiwa kwa mpangilio wa muda; si njia iliyopimwa kati yao. Alama za kijivu ni mahali pa awali au palipochelewa.",
  "Showing the first 2,000 positions.": "Inaonyesha mahali 2,000 za kwanza.",
  "Opening the map shares your IP address and the viewed map area with Stadia Maps. Positions are drawn in your browser and are not sent to the map provider.":
    "Kufungua ramani kunashiriki anwani yako ya IP na eneo la ramani unaloangalia na Stadia Maps. Mahali huchorwa kwenye kivinjari chako na hayatumwi kwa mtoa ramani.",
  "The map is unavailable. The reported positions are listed below.":
    "Ramani haipatikani. Mahali paliporipotiwa pameorodheshwa hapa chini.",
  "Reported trip route map": "Ramani ya njia ya safari iliyoripotiwa",
  "Linked landing": "Kutua kulikounganishwa",
  "Catch per hour at sea (landed net kg ÷ hours at sea)":
    "Samaki kwa saa baharini (kg halisi zilizotuliwa ÷ saa baharini)",
  Species: "Aina ya samaki",
  "Net kg": "Kg halisi",
  "kg per hour": "kg kwa saa",
  "Link to a recorded landing": "Unganisha na kutua kulikorekodiwa",
  "No unlinked landing since departure":
    "Hakuna kutua ambako hakujaunganishwa tangu kuondoka",
  "Choose the landing for this trip": "Chagua kutua kwa safari hii",
  "Link landing and close trip": "Unganisha kutua na funga safari",
  "Linking is never automatic. Record the landing first, then choose it here.":
    "Kuunganisha si kwa kujiendesha. Rekodi kutua kwanza, kisha ukichague hapa.",
  "Trip {reference} linked to the landing and marked returned.":
    "Safari {reference} imeunganishwa na kutua na kuwekwa kuwa imerudi.",
  "Close without a landing": "Funga bila kutua",
  "Reason (required)": "Sababu (inahitajika)",
  "Close trip without landing": "Funga safari bila kutua",
  "Trip {reference} closed without a landing.":
    "Safari {reference} imefungwa bila kutua.",
  "Unassigned tracker events": "Taarifa za kifaa zisizo na safari",
  "{count} events from this BMU's trackers were captured outside any open trip and are kept unassigned. They are not added to a trip automatically.":
    "Taarifa {count} kutoka vifaa vya BMU hii zilinaswa nje ya safari yoyote iliyo wazi na zimehifadhiwa bila safari. Haziongezwi kwenye safari kwa kujiendesha.",
};
