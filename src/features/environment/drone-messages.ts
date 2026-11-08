// User-facing strings for drone waste surveys (docs/contracts/
// drone-waste-surveys-v1.md). Registered in src/features/locale/messages.ts
// alongside the other per-feature files.
// Wording rule: "waste counted in this area", "approximate area". Describe
// what people counted; never label a place as the origin of the waste, never
// name who left it, and never say an authority knows unless a referral event
// records that step.

export const droneEnglish = {
  "Drone waste surveys": "Drone waste surveys",
  "Fly the same saved route each time, upload the photos, and count waste on fixed tiles. Counts are made by people; machine-learning counting is off.":
    "Fly the same saved route each time, upload the photos, and count waste on fixed tiles. Counts are made by people; machine-learning counting is off.",
  "Drone survey views": "Drone survey views",
  "Loading drone surveys…": "Loading drone surveys…",
  "Drone surveys could not be loaded.": "Drone surveys could not be loaded.",
  "Flights in Kenya need KCAA authorisation under the 2020 drone regulations, and KWS permission over marine parks and reserves. Mvuvi stores the permit reference you type; it does not check or grant permits.":
    "Flights in Kenya need KCAA authorisation under the 2020 drone regulations, and KWS permission over marine parks and reserves. Mvuvi stores the permit reference you type; it does not check or grant permits.",
  "The flight could not be saved.": "The flight could not be saved.",
  "Flight {number} saved. Upload its images next.":
    "Flight {number} saved. Upload its images next.",
  "Record a flight": "Record a flight",
  "Saved route": "Saved route",
  "Ad hoc (no saved route; not compared)":
    "Ad hoc (no saved route; not compared)",
  "{name} (revision {revision})": "{name} (revision {revision})",
  "Camera preset": "Camera preset",
  "Same as the route": "Same as the route",
  "Choose…": "Choose…",
  "Flown at": "Flown at",
  "Pilot name": "Pilot name",
  "Permit reference (optional)": "Permit reference (optional)",
  "Weather note (optional)": "Weather note (optional)",
  "Save flight": "Save flight",
  "No drone flights are recorded for this site yet.":
    "No drone flights are recorded for this site yet.",
  Flights: "Flights",
  "Flight number": "Flight number",
  "Ad hoc flight": "Ad hoc flight",
  position: "position",
  altitude: "altitude",
  "gimbal pitch": "gimbal pitch",
  "capture time": "capture time",
  "Not a readable JPEG": "Not a readable JPEG",
  "Metadata in file: {fields}": "Metadata in file: {fields}",
  "No metadata in file": "No metadata in file",
  "The drone image could not be saved.": "The drone image could not be saved.",
  "The flight could not be updated.": "The flight could not be updated.",
  "Flight ready for counting.": "Flight ready for counting.",
  "The flight could not be loaded.": "The flight could not be loaded.",
  "Loading flight…": "Loading flight…",
  "Flight {number}": "Flight {number}",
  Route: "Route",
  "Ad hoc flight (not used for before and after)":
    "Ad hoc flight (not used for before and after)",
  "Permit reference": "Permit reference",
  Tiles: "Tiles",
  "{agreed} checked, {needsCheck} waiting for a check, {uncounted} not counted, {disagree} counts disagree, {unusable} unusable":
    "{agreed} checked, {needsCheck} waiting for a check, {uncounted} not counted, {disagree} counts disagree, {unusable} unusable",
  "Upload images": "Upload images",
  "JPEG files as saved by the drone, up to 25 MB each. Position, time, altitude and gimbal pitch are read from the file. Type them only for a file that has none.":
    "JPEG files as saved by the drone, up to 25 MB each. Position, time, altitude and gimbal pitch are read from the file. Type them only for a file that has none.",
  "Drone images": "Drone images",
  "Upload progress": "Upload progress",
  "{done} of {total} images processed": "{done} of {total} images processed",
  "Uploading…": "Uploading…",
  "Finish upload and start counting": "Finish upload and start counting",
  "Images and metadata": "Images and metadata",
  "Position unknown": "Position unknown",
  "No approximate area (oblique photo, or altitude or camera unknown); items only":
    "No approximate area (oblique photo, or altitude or camera unknown); items only",
  "Approximate area {area} m²": "Approximate area {area} m²",
  "Training labels export": "Training labels export",
  "YOLO-format labels from checked human counts, for retraining a future detector. Images whose tiles are not all checked are left out.":
    "YOLO-format labels from checked human counts, for retraining a future detector. Images whose tiles are not all checked are left out.",
  "Include images: I have looked at them and they contain no identifiable people.":
    "Include images: I have looked at them and they contain no identifiable people.",
  "Download labels and images (zip)": "Download labels and images (zip)",
  "Download labels only (zip)": "Download labels only (zip)",
  "{count} referral packages prepared from this flight. See the waste counted map.":
    "{count} referral packages prepared from this flight. See the waste counted map.",
  "Typed metadata (optional, marked manual)":
    "Typed metadata (optional, marked manual)",
  "New route": "New route",
  "No saved routes yet. Save a route so every survey flies the same path.":
    "No saved routes yet. Save a route so every survey flies the same path.",
  "{points} points · {altitude} m above take-off · overlap {front}% / {side}%":
    "{points} points · {altitude} m above take-off · overlap {front}% / {side}%",
  "Download KML": "Download KML",
  "Edit as a new revision": "Edit as a new revision",
  'Enter at least two points, one "latitude, longitude" pair per line.':
    'Enter at least two points, one "latitude, longitude" pair per line.',
  "The route could not be saved.": "The route could not be saved.",
  "Edit {name}: saves revision {revision}":
    "Edit {name}: saves revision {revision}",
  "Flights already flown keep the revision they used.":
    "Flights already flown keep the revision they used.",
  "Route name": "Route name",
  "Altitude above take-off (m)": "Altitude above take-off (m)",
  "Front overlap (%)": "Front overlap (%)",
  "Side overlap (%)": "Side overlap (%)",
  "Description (optional)": "Description (optional)",
  'Route points: one "latitude, longitude" per line':
    'Route points: one "latitude, longitude" per line',
  "{count} valid points": "{count} valid points",
  "Opening the map shares your IP address and the viewed map area with Stadia Maps. Route points are drawn in your browser and are not sent to the map provider.":
    "Opening the map shares your IP address and the viewed map area with Stadia Maps. Route points are drawn in your browser and are not sent to the map provider.",
  "Draw on map": "Draw on map",
  "The map is unavailable. Paste the route points instead.":
    "The map is unavailable. Paste the route points instead.",
  "Tap the map to add the next route point.":
    "Tap the map to add the next route point.",
  "Route editor map": "Route editor map",
  "Save route": "Save route",
  "Saved routes": "Saved routes",
  "Count tiles": "Count tiles",
  "Check queue": "Check queue",
  "Waste counted map": "Waste counted map",
  "Before and after": "Before and after",
  "Uploading images": "Uploading images",
  "Ready for counting": "Ready for counting",
  "Counting in progress": "Counting in progress",
  "Counted and checked": "Counted and checked",
  Waiting: "Waiting",
  "Already uploaded to this flight": "Already uploaded to this flight",
  "Not saved": "Not saved",
  "Metadata read from the file": "Metadata read from the file",
  "Metadata typed by a person (file had none)":
    "Metadata typed by a person (file had none)",
  "No metadata": "No metadata",
  "Gimbal pitch (degrees, -90 is straight down)":
    "Gimbal pitch (degrees, -90 is straight down)",
  "No flight is ready for counting. Finish an upload first.":
    "No flight is ready for counting. Finish an upload first.",
  Flight: "Flight",
  "Waiting for a check": "Waiting for a check",
  "Counts disagree": "Counts disagree",
  "Tap the photo to place each item, choosing its category first. Mark the tile 'no waste' or 'unusable' when that applies.":
    "Tap the photo to place each item, choosing its category first. Mark the tile 'no waste' or 'unusable' when that applies.",
  "Both counts are shown. Either counter can record a corrected count; the tile is left out of the map until the counts agree.":
    "Both counts are shown. Either counter can record a corrected count; the tile is left out of the map until the counts agree.",
  "Check a tile counted by someone else. The first count is hidden so the check is independent.":
    "Check a tile counted by someone else. The first count is hidden so the check is independent.",
  "Loading tiles…": "Loading tiles…",
  "Tiles could not be loaded.": "Tiles could not be loaded.",
  "No tiles are waiting for a first count on this flight.":
    "No tiles are waiting for a first count on this flight.",
  "No tiles have disagreeing counts.": "No tiles have disagreeing counts.",
  "No tiles are waiting for your check.":
    "No tiles are waiting for your check.",
  "{count} tiles in this queue": "{count} tiles in this queue",
  "The count could not be saved.": "The count could not be saved.",
  "First count saved. A different person must check this tile.":
    "First count saved. A different person must check this tile.",
  "Check saved. The two counts agree.": "Check saved. The two counts agree.",
  "Check saved. The counts disagree, so this tile is left out until it is resolved.":
    "Check saved. The counts disagree, so this tile is left out until it is resolved.",
  "Tile row {row}, column {col}": "Tile row {row}, column {col}",
  "No approximate area for this photo; items only":
    "No approximate area for this photo; items only",
  "First count": "First count",
  Check: "Check",
  yours: "yours",
  "Unusable: {reason}": "Unusable: {reason}",
  "Category for the next point": "Category for the next point",
  Zoom: "Zoom",
  "The original image is unavailable.": "The original image is unavailable.",
  "Place a {category} here": "Place a {category} here",
  "Tile of the original drone photo": "Tile of the original drone photo",
  "Placed points": "Placed points",
  "Remove point {number} ({category})": "Remove point {number} ({category})",
  "Save count ({count} items)": "Save count ({count} items)",
  "No waste on this tile": "No waste on this tile",
  "Why is the tile unusable? (blur, glare, water, people)":
    "Why is the tile unusable? (blur, glare, water, people)",
  "Mark unusable": "Mark unusable",
  "Plastic bottle": "Plastic bottle",
  "Plastic bag": "Plastic bag",
  "Fishing gear": "Fishing gear",
  Foam: "Foam",
  "Other waste": "Other waste",
  Category: "Category",
  "All categories": "All categories",
  "Waste counted in this area, in items per approximate square metre, from tiles counted twice by different people. Overlapping photos are not added together: each cell shows the highest single-photo value. Tiles whose counts disagree are left out until resolved.":
    "Waste counted in this area, in items per approximate square metre, from tiles counted twice by different people. Overlapping photos are not added together: each cell shows the highest single-photo value. Tiles whose counts disagree are left out until resolved.",
  "Loading waste counts…": "Loading waste counts…",
  "The waste counts could not be loaded.":
    "The waste counts could not be loaded.",
  "No counted images with a position on this flight yet.":
    "No counted images with a position on this flight yet.",
  "Waste counted per area cell": "Waste counted per area cell",
  "Area cell": "Area cell",
  "Items per m² (approximate)": "Items per m² (approximate)",
  "Most items in one photo": "Most items in one photo",
  Photos: "Photos",
  "Checked tiles": "Checked tiles",
  "Unusable tiles": "Unusable tiles",
  "Not yet usable": "Not yet usable",
  "Items only (no area)": "Items only (no area)",
  "{count} counts disagree": "{count} counts disagree",
  "{count} not checked": "{count} not checked",
  "{count} photos have no position and are not on the grid.":
    "{count} photos have no position and are not on the grid.",
  "Selected area cell": "Selected area cell",
  "Waste counted in this area": "Waste counted in this area",
  "{value} per m² (approximate)": "{value} per m² (approximate)",
  "{count} items (no area)": "{count} items (no area)",
  "The comparison could not be loaded.": "The comparison could not be loaded.",
  "Before and after needs two counted flights on the same saved route. Ad hoc flights are not compared.":
    "Before and after needs two counted flights on the same saved route. Ad hoc flights are not compared.",
  Before: "Before",
  After: "After",
  Compare: "Compare",
  "Items per m² (approximate), all categories. A change is a difference in waste counted, not a cause.":
    "Items per m² (approximate), all categories. A change is a difference in waste counted, not a cause.",
  Change: "Change",
  "Not covered": "Not covered",
} as const;

export const droneSwahili: Record<keyof typeof droneEnglish, string> = {
  "Drone waste surveys": "Uchunguzi wa taka kwa droni",
  "Fly the same saved route each time, upload the photos, and count waste on fixed tiles. Counts are made by people; machine-learning counting is off.":
    "Rusha njia ileile iliyohifadhiwa kila mara, pakia picha, na hesabu taka kwenye vigae vilivyowekwa. Hesabu hufanywa na watu; kuhesabu kwa mashine (ML) kumezimwa.",
  "Drone survey views": "Sehemu za uchunguzi wa droni",
  "Loading drone surveys…": "Inapakia uchunguzi wa droni…",
  "Drone surveys could not be loaded.":
    "Uchunguzi wa droni haukuweza kupakiwa.",
  "Flights in Kenya need KCAA authorisation under the 2020 drone regulations, and KWS permission over marine parks and reserves. Mvuvi stores the permit reference you type; it does not check or grant permits.":
    "Safari za droni nchini Kenya zinahitaji idhini ya KCAA chini ya kanuni za droni za 2020, na ruhusa ya KWS juu ya mbuga na hifadhi za baharini. Mvuvi huhifadhi nambari ya kibali unayoandika; haikagui wala haitoi vibali.",
  "The flight could not be saved.": "Safari ya droni haikuweza kuhifadhiwa.",
  "Flight {number} saved. Upload its images next.":
    "Safari {number} imehifadhiwa. Sasa pakia picha zake.",
  "Record a flight": "Rekodi safari ya droni",
  "Saved route": "Njia iliyohifadhiwa",
  "Ad hoc (no saved route; not compared)":
    "Ya dharura (hakuna njia iliyohifadhiwa; hailinganishwi)",
  "{name} (revision {revision})": "{name} (toleo {revision})",
  "Camera preset": "Mpangilio wa kamera",
  "Same as the route": "Sawa na njia",
  "Choose…": "Chagua…",
  "Flown at": "Muda wa kurusha",
  "Pilot name": "Jina la rubani",
  "Permit reference (optional)": "Nambari ya kibali (si lazima)",
  "Weather note (optional)": "Maelezo ya hali ya hewa (si lazima)",
  "Save flight": "Hifadhi safari",
  "No drone flights are recorded for this site yet.":
    "Bado hakuna safari za droni zilizorekodiwa kwa eneo hili.",
  Flights: "Safari",
  "Flight number": "Nambari ya safari",
  "Ad hoc flight": "Safari ya dharura",
  position: "mahali",
  altitude: "kimo",
  "gimbal pitch": "mwinamo wa kamera",
  "capture time": "muda wa kupiga picha",
  "Not a readable JPEG": "Si JPEG inayosomeka",
  "Metadata in file: {fields}": "Taarifa ndani ya faili: {fields}",
  "No metadata in file": "Hakuna taarifa ndani ya faili",
  "The drone image could not be saved.":
    "Picha ya droni haikuweza kuhifadhiwa.",
  "The flight could not be updated.": "Safari haikuweza kusasishwa.",
  "Flight ready for counting.": "Safari iko tayari kuhesabiwa.",
  "The flight could not be loaded.": "Safari haikuweza kupakiwa.",
  "Loading flight…": "Inapakia safari…",
  "Flight {number}": "Safari {number}",
  Route: "Njia",
  "Ad hoc flight (not used for before and after)":
    "Safari ya dharura (haitumiki kwa kabla na baada)",
  "Permit reference": "Nambari ya kibali",
  Tiles: "Vigae",
  "{agreed} checked, {needsCheck} waiting for a check, {uncounted} not counted, {disagree} counts disagree, {unusable} unusable":
    "{agreed} vimekaguliwa, {needsCheck} vinasubiri ukaguzi, {uncounted} havijahesabiwa, {disagree} hesabu hazilingani, {unusable} havitumiki",
  "Upload images": "Pakia picha",
  "JPEG files as saved by the drone, up to 25 MB each. Position, time, altitude and gimbal pitch are read from the file. Type them only for a file that has none.":
    "Faili za JPEG kama zilivyohifadhiwa na droni, hadi MB 25 kila moja. Mahali, muda, kimo na mwinamo wa kamera husomwa kutoka kwenye faili. Ziandike tu kwa faili isiyokuwa nazo.",
  "Drone images": "Picha za droni",
  "Upload progress": "Maendeleo ya kupakia",
  "{done} of {total} images processed":
    "Picha {done} kati ya {total} zimeshughulikiwa",
  "Uploading…": "Inapakia…",
  "Finish upload and start counting": "Maliza kupakia na anza kuhesabu",
  "Images and metadata": "Picha na taarifa zake",
  "Position unknown": "Mahali hapajulikani",
  "No approximate area (oblique photo, or altitude or camera unknown); items only":
    "Hakuna eneo la takriban (picha ya pembeni, au kimo au kamera haijulikani); vitu tu",
  "Approximate area {area} m²": "Eneo la takriban m² {area}",
  "Training labels export": "Hamisha lebo za mafunzo",
  "YOLO-format labels from checked human counts, for retraining a future detector. Images whose tiles are not all checked are left out.":
    "Lebo za muundo wa YOLO kutoka kwa hesabu za watu zilizokaguliwa, kwa kufunza upya kigunduzi cha baadaye. Picha ambazo vigae vyake havijakaguliwa vyote haziingizwi.",
  "Include images: I have looked at them and they contain no identifiable people.":
    "Jumuisha picha: nimeziangalia na hazina watu wanaoweza kutambulika.",
  "Download labels and images (zip)": "Pakua lebo na picha (zip)",
  "Download labels only (zip)": "Pakua lebo pekee (zip)",
  "{count} referral packages prepared from this flight. See the waste counted map.":
    "Vifurushi {count} vya rufaa vimeandaliwa kutoka safari hii. Tazama ramani ya taka zilizohesabiwa.",
  "Typed metadata (optional, marked manual)":
    "Taarifa zilizoandikwa (si lazima, zinawekwa alama ya kuandikwa kwa mkono)",
  "New route": "Njia mpya",
  "No saved routes yet. Save a route so every survey flies the same path.":
    "Bado hakuna njia zilizohifadhiwa. Hifadhi njia ili kila uchunguzi urushwe kwenye njia ileile.",
  "{points} points · {altitude} m above take-off · overlap {front}% / {side}%":
    "Vituo {points} · m {altitude} juu ya mahali pa kuruka · mwingiliano {front}% / {side}%",
  "Download KML": "Pakua KML",
  "Edit as a new revision": "Hariri kama toleo jipya",
  'Enter at least two points, one "latitude, longitude" pair per line.':
    'Weka angalau vituo viwili, jozi moja ya "latitudo, longitudo" kwa kila mstari.',
  "The route could not be saved.": "Njia haikuweza kuhifadhiwa.",
  "Edit {name}: saves revision {revision}":
    "Hariri {name}: inahifadhi toleo {revision}",
  "Flights already flown keep the revision they used.":
    "Safari zilizokwisha rushwa zinabaki na toleo zilizotumia.",
  "Route name": "Jina la njia",
  "Altitude above take-off (m)": "Kimo juu ya mahali pa kuruka (m)",
  "Front overlap (%)": "Mwingiliano wa mbele (%)",
  "Side overlap (%)": "Mwingiliano wa pembeni (%)",
  "Description (optional)": "Maelezo (si lazima)",
  'Route points: one "latitude, longitude" per line':
    'Vituo vya njia: "latitudo, longitudo" moja kwa kila mstari',
  "{count} valid points": "Vituo halali {count}",
  "Opening the map shares your IP address and the viewed map area with Stadia Maps. Route points are drawn in your browser and are not sent to the map provider.":
    "Kufungua ramani kunashiriki anwani yako ya IP na eneo la ramani unaloangalia na Stadia Maps. Vituo vya njia vinachorwa kwenye kivinjari chako na havitumwi kwa mtoa ramani.",
  "Draw on map": "Chora kwenye ramani",
  "The map is unavailable. Paste the route points instead.":
    "Ramani haipatikani. Bandika vituo vya njia badala yake.",
  "Tap the map to add the next route point.":
    "Gusa ramani kuongeza kituo kinachofuata cha njia.",
  "Route editor map": "Ramani ya kuhariri njia",
  "Save route": "Hifadhi njia",
  "Saved routes": "Njia zilizohifadhiwa",
  "Count tiles": "Hesabu vigae",
  "Check queue": "Foleni ya ukaguzi",
  "Waste counted map": "Ramani ya taka zilizohesabiwa",
  "Before and after": "Kabla na baada",
  "Uploading images": "Inapakia picha",
  "Ready for counting": "Tayari kuhesabiwa",
  "Counting in progress": "Kuhesabu kunaendelea",
  "Counted and checked": "Imehesabiwa na kukaguliwa",
  Waiting: "Inasubiri",
  "Already uploaded to this flight": "Tayari imepakiwa kwenye safari hii",
  "Not saved": "Haijahifadhiwa",
  "Metadata read from the file": "Taarifa zimesomwa kutoka kwenye faili",
  "Metadata typed by a person (file had none)":
    "Taarifa zimeandikwa na mtu (faili haikuwa nazo)",
  "No metadata": "Hakuna taarifa",
  "Gimbal pitch (degrees, -90 is straight down)":
    "Mwinamo wa kamera (nyuzi, -90 ni kuelekea chini moja kwa moja)",
  "No flight is ready for counting. Finish an upload first.":
    "Hakuna safari iliyo tayari kuhesabiwa. Maliza kupakia kwanza.",
  Flight: "Safari",
  "Waiting for a check": "Inasubiri ukaguzi",
  "Counts disagree": "Hesabu hazilingani",
  "Tap the photo to place each item, choosing its category first. Mark the tile 'no waste' or 'unusable' when that applies.":
    "Gusa picha kuweka kila kitu, ukichagua aina yake kwanza. Weka alama kigae 'hakuna taka' au 'hakitumiki' inapofaa.",
  "Both counts are shown. Either counter can record a corrected count; the tile is left out of the map until the counts agree.":
    "Hesabu zote mbili zinaonyeshwa. Yeyote kati ya wahesabuji anaweza kurekodi hesabu iliyosahihishwa; kigae hakiingizwi kwenye ramani hadi hesabu zilingane.",
  "Check a tile counted by someone else. The first count is hidden so the check is independent.":
    "Kagua kigae kilichohesabiwa na mtu mwingine. Hesabu ya kwanza imefichwa ili ukaguzi uwe huru.",
  "Loading tiles…": "Inapakia vigae…",
  "Tiles could not be loaded.": "Vigae havikuweza kupakiwa.",
  "No tiles are waiting for a first count on this flight.":
    "Hakuna vigae vinavyosubiri hesabu ya kwanza kwenye safari hii.",
  "No tiles have disagreeing counts.":
    "Hakuna vigae vyenye hesabu zisizolingana.",
  "No tiles are waiting for your check.":
    "Hakuna vigae vinavyosubiri ukaguzi wako.",
  "{count} tiles in this queue": "Vigae {count} kwenye foleni hii",
  "The count could not be saved.": "Hesabu haikuweza kuhifadhiwa.",
  "First count saved. A different person must check this tile.":
    "Hesabu ya kwanza imehifadhiwa. Mtu mwingine lazima akague kigae hiki.",
  "Check saved. The two counts agree.":
    "Ukaguzi umehifadhiwa. Hesabu mbili zinalingana.",
  "Check saved. The counts disagree, so this tile is left out until it is resolved.":
    "Ukaguzi umehifadhiwa. Hesabu hazilingani, kwa hiyo kigae hiki hakiingizwi hadi kitatuliwe.",
  "Tile row {row}, column {col}": "Kigae safu {row}, safu wima {col}",
  "No approximate area for this photo; items only":
    "Hakuna eneo la takriban kwa picha hii; vitu tu",
  "First count": "Hesabu ya kwanza",
  Check: "Ukaguzi",
  yours: "yako",
  "Unusable: {reason}": "Hakitumiki: {reason}",
  "Category for the next point": "Aina ya kituo kinachofuata",
  Zoom: "Kuza",
  "The original image is unavailable.": "Picha asili haipatikani.",
  "Place a {category} here": "Weka {category} hapa",
  "Tile of the original drone photo": "Kigae cha picha asili ya droni",
  "Placed points": "Vituo vilivyowekwa",
  "Remove point {number} ({category})": "Ondoa kituo {number} ({category})",
  "Save count ({count} items)": "Hifadhi hesabu (vitu {count})",
  "No waste on this tile": "Hakuna taka kwenye kigae hiki",
  "Why is the tile unusable? (blur, glare, water, people)":
    "Kwa nini kigae hakitumiki? (ukungu, mng'ao, maji, watu)",
  "Mark unusable": "Weka alama hakitumiki",
  "Plastic bottle": "Chupa ya plastiki",
  "Plastic bag": "Mfuko wa plastiki",
  "Fishing gear": "Zana za uvuvi",
  Foam: "Povu (fomu)",
  "Other waste": "Taka nyingine",
  Category: "Aina",
  "All categories": "Aina zote",
  "Waste counted in this area, in items per approximate square metre, from tiles counted twice by different people. Overlapping photos are not added together: each cell shows the highest single-photo value. Tiles whose counts disagree are left out until resolved.":
    "Taka zilizohesabiwa katika eneo hili, kwa vitu kwa kila mita ya mraba ya takriban, kutoka vigae vilivyohesabiwa mara mbili na watu tofauti. Picha zinazoingiliana hazijumlishwi: kila kisanduku kinaonyesha thamani ya juu ya picha moja. Vigae vyenye hesabu zisizolingana haviingizwi hadi vitatuliwe.",
  "Loading waste counts…": "Inapakia hesabu za taka…",
  "The waste counts could not be loaded.":
    "Hesabu za taka hazikuweza kupakiwa.",
  "No counted images with a position on this flight yet.":
    "Bado hakuna picha zilizohesabiwa zenye mahali kwenye safari hii.",
  "Waste counted per area cell":
    "Taka zilizohesabiwa kwa kila kisanduku cha eneo",
  "Area cell": "Kisanduku cha eneo",
  "Items per m² (approximate)": "Vitu kwa m² (takriban)",
  "Most items in one photo": "Vitu vingi zaidi kwenye picha moja",
  Photos: "Picha",
  "Checked tiles": "Vigae vilivyokaguliwa",
  "Unusable tiles": "Vigae visivyotumika",
  "Not yet usable": "Bado havitumiki",
  "Items only (no area)": "Vitu tu (hakuna eneo)",
  "{count} counts disagree": "Hesabu {count} hazilingani",
  "{count} not checked": "{count} havijakaguliwa",
  "{count} photos have no position and are not on the grid.":
    "Picha {count} hazina mahali na haziko kwenye gridi.",
  "Selected area cell": "Kisanduku cha eneo kilichochaguliwa",
  "Waste counted in this area": "Taka zilizohesabiwa katika eneo hili",
  "{value} per m² (approximate)": "{value} kwa m² (takriban)",
  "{count} items (no area)": "Vitu {count} (hakuna eneo)",
  "The comparison could not be loaded.": "Ulinganisho haukuweza kupakiwa.",
  "Before and after needs two counted flights on the same saved route. Ad hoc flights are not compared.":
    "Kabla na baada kunahitaji safari mbili zilizohesabiwa kwenye njia ileile iliyohifadhiwa. Safari za dharura hazilinganishwi.",
  Before: "Kabla",
  After: "Baada",
  Compare: "Linganisha",
  "Items per m² (approximate), all categories. A change is a difference in waste counted, not a cause.":
    "Vitu kwa m² (takriban), aina zote. Mabadiliko ni tofauti ya taka zilizohesabiwa, si chanzo.",
  Change: "Mabadiliko",
  "Not covered": "Haijafunikwa",
};
