// User-facing strings for protected-area alerts
// (docs/contracts/protected-area-alerts-v1.md). Registered in
// src/features/locale/messages.ts alongside the other per-feature files.
// Wording rule: "reported positions inside {area}" — evidence for the home
// BMU. Never claim illegal fishing, a violation, enforcement, or that KWS,
// KeFS or anyone else has been told.

export const zoneAlertEnglish = {
  "Protected-area alerts": "Protected-area alerts",
  "Reported positions inside {area}": "Reported positions inside {area}",
  "Evidence for this BMU only: tracker positions reported inside a protected area. Mvuvi does not know the zoning rules, permits or what the crew was doing, and does not send this to anyone. Record what the BMU decided.":
    "Evidence for this BMU only: tracker positions reported inside a protected area. Mvuvi does not know the zoning rules, permits or what the crew was doing, and does not send this to anyone. Record what the BMU decided.",
  "Protected-area alerts could not be loaded.":
    "Protected-area alerts could not be loaded.",
  "No reported positions inside protected areas.":
    "No reported positions inside protected areas.",
  "Only current positions are checked; delayed or stale fixes are not.":
    "Only current positions are checked; delayed or stale fixes are not.",
  Synthetic: "Synthetic",
  "Synthetic demo zone for testing. Not a real protected-area boundary.":
    "Synthetic demo zone for testing. Not a real protected-area boundary.",
  "Boundary source: {attribution}": "Boundary source: {attribution}",
  "{designation} · IUCN {category}": "{designation} · IUCN {category}",
  "Positions inside: {count}": "Positions inside: {count}",
  "First and last fix inside: {first} – {last}":
    "First and last fix inside: {first} – {last}",
  "Not yet reviewed": "Not yet reviewed",
  "Acknowledged at BMU": "Acknowledged at BMU",
  "Dismissed with reason": "Dismissed with reason",
  "Acknowledge: seen at this BMU": "Acknowledge: seen at this BMU",
  "Dismiss with a reason": "Dismiss with a reason",
  "Reason for dismissing (required)": "Reason for dismissing (required)",
  "Boat was transiting": "Boat was transiting",
  "GPS error": "GPS error",
  "Save dismissal": "Save dismissal",
  "Reviewed by {name} at {time}.": "Reviewed by {name} at {time}.",
  "Reason: {reason}": "Reason: {reason}",
  "More positions were reported inside this area after the review.":
    "More positions were reported inside this area after the review.",
  "Show trip": "Show trip",
  "Acknowledgement saved.": "Acknowledgement saved.",
  "Dismissal saved.": "Dismissal saved.",
  "The review could not be saved.": "The review could not be saved.",
  "Protected areas on this trip": "Protected areas on this trip",
  "Protected area and reported positions map":
    "Protected area and reported positions map",
  "The map is unavailable. The positions inside the area are listed below.":
    "The map is unavailable. The positions inside the area are listed below.",
  "Positions reported inside the area": "Positions reported inside the area",
  "Fix time": "Fix time",
  "Position (lat, lon)": "Position (lat, lon)",
};

export const zoneAlertSwahili: Record<keyof typeof zoneAlertEnglish, string> = {
  "Protected-area alerts": "Arifa za maeneo yaliyohifadhiwa",
  "Reported positions inside {area}": "Mahali palipotumwa ndani ya {area}",
  "Evidence for this BMU only: tracker positions reported inside a protected area. Mvuvi does not know the zoning rules, permits or what the crew was doing, and does not send this to anyone. Record what the BMU decided.":
    "Ushahidi kwa BMU hii pekee: mahali palipotumwa na kifaa ndani ya eneo lililohifadhiwa. Mvuvi haijui sheria za eneo, vibali wala wahudumu walikuwa wakifanya nini, na haitumi taarifa hii kwa mtu yeyote. Rekodi uamuzi wa BMU.",
  "Protected-area alerts could not be loaded.":
    "Arifa za maeneo yaliyohifadhiwa hazikuweza kupakiwa.",
  "No reported positions inside protected areas.":
    "Hakuna mahali palipotumwa ndani ya maeneo yaliyohifadhiwa.",
  "Only current positions are checked; delayed or stale fixes are not.":
    "Mahali pa sasa pekee ndipo panakaguliwa; mahali palipochelewa au pa zamani hapakaguliwi.",
  Synthetic: "Bandia",
  "Synthetic demo zone for testing. Not a real protected-area boundary.":
    "Eneo bandia la majaribio. Si mpaka halisi wa eneo lililohifadhiwa.",
  "Boundary source: {attribution}": "Chanzo cha mpaka: {attribution}",
  "{designation} · IUCN {category}": "{designation} · IUCN {category}",
  "Positions inside: {count}": "Mahali ndani: {count}",
  "First and last fix inside: {first} – {last}":
    "Mahali pa kwanza na pa mwisho ndani: {first} – {last}",
  "Not yet reviewed": "Bado haijakaguliwa",
  "Acknowledged at BMU": "Imeonekana BMU",
  "Dismissed with reason": "Imeondolewa kwa sababu",
  "Acknowledge: seen at this BMU": "Thibitisha: imeonekana BMU hii",
  "Dismiss with a reason": "Ondoa kwa sababu",
  "Reason for dismissing (required)": "Sababu ya kuondoa (inahitajika)",
  "Boat was transiting": "Chombo kilikuwa kikipita tu",
  "GPS error": "Hitilafu ya GPS",
  "Save dismissal": "Hifadhi uondoaji",
  "Reviewed by {name} at {time}.": "Imekaguliwa na {name} saa {time}.",
  "Reason: {reason}": "Sababu: {reason}",
  "More positions were reported inside this area after the review.":
    "Mahali zaidi palitumwa ndani ya eneo hili baada ya ukaguzi.",
  "Show trip": "Onyesha safari",
  "Acknowledgement saved.": "Uthibitisho umehifadhiwa.",
  "Dismissal saved.": "Uondoaji umehifadhiwa.",
  "The review could not be saved.": "Ukaguzi haukuweza kuhifadhiwa.",
  "Protected areas on this trip": "Maeneo yaliyohifadhiwa katika safari hii",
  "Protected area and reported positions map":
    "Ramani ya eneo lililohifadhiwa na mahali palipotumwa",
  "The map is unavailable. The positions inside the area are listed below.":
    "Ramani haipatikani. Mahali ndani ya eneo vimeorodheshwa hapa chini.",
  "Positions reported inside the area": "Mahali palipotumwa ndani ya eneo",
  "Fix time": "Muda wa mahali",
  "Position (lat, lon)": "Mahali (lat, lon)",
};
