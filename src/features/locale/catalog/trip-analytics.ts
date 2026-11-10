// User-facing strings for BMU trip analytics (CPUE roll-ups and the
// fishing-grounds grid). Registered in src/features/locale/messages.ts.
// Wording rule: describe recorded trips and landings only. Never claim stock
// health, sustainability or legal compliance.

export const analyticsEnglish = {
  "Trip analytics": "Trip analytics",
  "Catch per hour at sea (CPUE) and fishing-grounds cells from trips recorded at this BMU. These figures describe recorded trips only; they do not show stock health.":
    "Catch per hour at sea (CPUE) and fishing-grounds cells from trips recorded at this BMU. These figures describe recorded trips only; they do not show stock health.",
  "CPUE changes from month to month need many trips before they mean anything. Weather, gear, crew and how many boats went out all change the figure.":
    "CPUE changes from month to month need many trips before they mean anything. Weather, gear, crew and how many boats went out all change the figure.",
  "Analytics could not be loaded.": "Analytics could not be loaded.",
  "Loading analytics…": "Loading analytics…",
  "Period from": "Period from",
  "Period to": "Period to",
  "All species": "All species",
  "All vessels": "All vessels",
  "Show analytics": "Show analytics",
  "Analytics filters": "Analytics filters",
  "Includes simulated tracker data. Not real vessel effort.":
    "Includes simulated tracker data. Not real vessel effort.",
  "Not enough trips": "Not enough trips",
  "Fewer than {count} returned trips with a linked landing in this period. Figures are shown with their base but should not be read as a trend.":
    "Fewer than {count} returned trips with a linked landing in this period. Figures are shown with their base but should not be read as a trend.",
  "Trips counted": "Trips counted",
  "Excluded trips": "Excluded trips",
  "{count} finished trips have no linked landing (or no valid hours at sea) and are left out of CPUE.":
    "{count} finished trips have no linked landing (or no valid hours at sea) and are left out of CPUE.",
  "{count} trips are still at sea and not counted yet.":
    "{count} trips are still at sea and not counted yet.",
  "{count} counted trips have a landing that is not verified yet.":
    "{count} counted trips have a landing that is not verified yet.",
  "Only the latest {count} trips were used.":
    "Only the latest {count} trips were used.",
  "CPUE by species": "CPUE by species",
  "CPUE by vessel": "CPUE by vessel",
  "CPUE by month": "CPUE by month",
  "kg per hour": "kg per hour",
  "Trips with species": "Trips with species",
  Month: "Month",
  "No returned trips with a linked landing in this period.":
    "No returned trips with a linked landing in this period.",
  "CPUE is total landed net kg divided by total hours at sea of every counted trip in the row, so trips that did not land a species still count as effort.":
    "CPUE is total landed net kg divided by total hours at sea of every counted trip in the row, so trips that did not land a species still count as effort.",
  "CPUE trend by month": "CPUE trend by month",
  "{species}: kg per hour by month": "{species}: kg per hour by month",
  "{month}: {value} kg per hour from {trips} trips":
    "{month}: {value} kg per hour from {trips} trips",
  "{month}: not enough trips ({trips})": "{month}: not enough trips ({trips})",
  "Hollow points are months with fewer than {count} trips.":
    "Hollow points are months with fewer than {count} trips.",
  "Fishing grounds": "Fishing grounds",
  "Current fixes from returned trips, counted in cells of about 1 km (0.01°). Individual tracks are not shown here.":
    "Current fixes from returned trips, counted in cells of about 1 km (0.01°). Individual tracks are not shown here.",
  "Grounds view": "Grounds view",
  "Shared view: only cells with {count} or more vessels":
    "Shared view: only cells with {count} or more vessels",
  "This BMU's own vessels: all cells": "This BMU's own vessels: all cells",
  "{count} cells with fewer than {min} vessels are hidden to protect fishers' grounds.":
    "{count} cells with fewer than {min} vessels are hidden to protect fishers' grounds.",
  "Own-vessel cells may identify a single boat's grounds. Do not share this view outside the BMU.":
    "Own-vessel cells may identify a single boat's grounds. Do not share this view outside the BMU.",
  "No cells to show for this period.": "No cells to show for this period.",
  "Grid cell": "Grid cell",
  Vessels: "Vessels",
  Positions: "Positions",
  "Hours share": "Hours share",
  "Fishing grounds map": "Fishing grounds map",
  "Opening the map shares your IP address and the viewed map area with Stadia Maps. Cells are drawn in your browser and are not sent to the map provider.":
    "Opening the map shares your IP address and the viewed map area with Stadia Maps. Cells are drawn in your browser and are not sent to the map provider.",
  "The map is unavailable. The cells are listed in the table.":
    "The map is unavailable. The cells are listed in the table.",
};

export const analyticsSwahili: Record<keyof typeof analyticsEnglish, string> = {
  "Trip analytics": "Uchambuzi wa safari",
  "Catch per hour at sea (CPUE) and fishing-grounds cells from trips recorded at this BMU. These figures describe recorded trips only; they do not show stock health.":
    "Samaki kwa saa moja baharini (CPUE) na visanduku vya maeneo ya uvuvi kutoka safari zilizorekodiwa katika BMU hii. Takwimu hizi zinaeleza safari zilizorekodiwa tu; hazionyeshi hali ya samaki baharini.",
  "CPUE changes from month to month need many trips before they mean anything. Weather, gear, crew and how many boats went out all change the figure.":
    "Mabadiliko ya CPUE kati ya mwezi na mwezi yanahitaji safari nyingi kabla ya kuwa na maana. Hali ya hewa, zana, wafanyakazi na idadi ya boti zilizotoka zote hubadilisha takwimu.",
  "Analytics could not be loaded.": "Uchambuzi haukuweza kupakiwa.",
  "Loading analytics…": "Inapakia uchambuzi…",
  "Period from": "Kipindi kuanzia",
  "Period to": "Kipindi hadi",
  "All species": "Aina zote",
  "All vessels": "Vyombo vyote",
  "Show analytics": "Onyesha uchambuzi",
  "Analytics filters": "Vichujio vya uchambuzi",
  "Includes simulated tracker data. Not real vessel effort.":
    "Inajumuisha data ya kifaa cha kuigiza. Si juhudi halisi ya chombo.",
  "Not enough trips": "Safari hazitoshi",
  "Fewer than {count} returned trips with a linked landing in this period. Figures are shown with their base but should not be read as a trend.":
    "Chini ya safari {count} zilizorudi zenye kutua kilichounganishwa katika kipindi hiki. Takwimu zinaonyeshwa pamoja na msingi wake lakini zisisomwe kama mwelekeo.",
  "Trips counted": "Safari zilizohesabiwa",
  "Excluded trips": "Safari zilizoachwa",
  "{count} finished trips have no linked landing (or no valid hours at sea) and are left out of CPUE.":
    "Safari {count} zilizokamilika hazina kutua kilichounganishwa (au saa halali baharini) na zimeachwa nje ya CPUE.",
  "{count} trips are still at sea and not counted yet.":
    "Safari {count} bado ziko baharini na hazijahesabiwa.",
  "{count} counted trips have a landing that is not verified yet.":
    "Safari {count} zilizohesabiwa zina kutua ambacho bado hakijathibitishwa.",
  "Only the latest {count} trips were used.":
    "Safari {count} za karibuni tu ndizo zilizotumika.",
  "CPUE by species": "CPUE kwa aina ya samaki",
  "CPUE by vessel": "CPUE kwa chombo",
  "CPUE by month": "CPUE kwa mwezi",
  "kg per hour": "kg kwa saa",
  "Trips with species": "Safari zenye aina hii",
  Month: "Mwezi",
  "No returned trips with a linked landing in this period.":
    "Hakuna safari zilizorudi zenye kutua kilichounganishwa katika kipindi hiki.",
  "CPUE is total landed net kg divided by total hours at sea of every counted trip in the row, so trips that did not land a species still count as effort.":
    "CPUE ni jumla ya kg halisi zilizotuliwa ikigawanywa kwa jumla ya saa baharini za kila safari iliyohesabiwa kwenye safu, hivyo safari ambazo hazikutua aina fulani bado zinahesabiwa kama juhudi.",
  "CPUE trend by month": "Mwelekeo wa CPUE kwa mwezi",
  "{species}: kg per hour by month": "{species}: kg kwa saa kwa mwezi",
  "{month}: {value} kg per hour from {trips} trips":
    "{month}: kg {value} kwa saa kutoka safari {trips}",
  "{month}: not enough trips ({trips})": "{month}: safari hazitoshi ({trips})",
  "Hollow points are months with fewer than {count} trips.":
    "Vitone vitupu ni miezi yenye safari chini ya {count}.",
  "Fishing grounds": "Maeneo ya uvuvi",
  "Current fixes from returned trips, counted in cells of about 1 km (0.01°). Individual tracks are not shown here.":
    "Mahali halisi pa sasa kutoka safari zilizorudi, zimehesabiwa katika visanduku vya takriban km 1 (0.01°). Njia za kila chombo hazionyeshwi hapa.",
  "Grounds view": "Mwonekano wa maeneo",
  "Shared view: only cells with {count} or more vessels":
    "Mwonekano wa pamoja: visanduku vyenye vyombo {count} au zaidi tu",
  "This BMU's own vessels: all cells": "Vyombo vya BMU hii: visanduku vyote",
  "{count} cells with fewer than {min} vessels are hidden to protect fishers' grounds.":
    "Visanduku {count} vyenye vyombo chini ya {min} vimefichwa kulinda maeneo ya wavuvi.",
  "Own-vessel cells may identify a single boat's grounds. Do not share this view outside the BMU.":
    "Visanduku vya vyombo vya BMU vinaweza kutambulisha maeneo ya boti moja. Usishiriki mwonekano huu nje ya BMU.",
  "No cells to show for this period.":
    "Hakuna visanduku vya kuonyesha kwa kipindi hiki.",
  "Grid cell": "Kisanduku",
  Vessels: "Vyombo",
  Positions: "Mahali",
  "Hours share": "Sehemu ya saa",
  "Fishing grounds map": "Ramani ya maeneo ya uvuvi",
  "Opening the map shares your IP address and the viewed map area with Stadia Maps. Cells are drawn in your browser and are not sent to the map provider.":
    "Kufungua ramani kunashiriki anwani yako ya IP na eneo la ramani unalotazama na Stadia Maps. Visanduku vinachorwa kwenye kivinjari chako na havitumwi kwa mtoa ramani.",
  "The map is unavailable. The cells are listed in the table.":
    "Ramani haipatikani. Visanduku vimeorodheshwa kwenye jedwali.",
};
