// BMU record lookup, filters and paging strings. Spread into
// src/features/locale/messages.ts the same way as review-messages.
export const bmuEnglish = {
  "No participants yet": "No participants yet",
  "Add a fisher participant to start recording landings for this site.":
    "Add a fisher participant to start recording landings for this site.",
  "Find a record by number": "Find a record by number",
  "Landing number, for example LDG-2026-00007 or 7":
    "Landing number, for example LDG-2026-00007 or 7",
  "Observation or referral number, for example ENV-2026-00004 or REF-2026-00002":
    "Observation or referral number, for example ENV-2026-00004 or REF-2026-00002",
  Find: "Find",
  "Searching…": "Searching…",
  "Clear search": "Clear search",
  "Enter a landing number such as LDG-2026-00007, or just 7.":
    "Enter a landing number such as LDG-2026-00007, or just 7.",
  "Enter an observation number such as ENV-2026-00004, a referral number such as REF-2026-00002, or just 4.":
    "Enter an observation number such as ENV-2026-00004, a referral number such as REF-2026-00002, or just 4.",
  "No record {number} was found at this site.":
    "No record {number} was found at this site.",
  "The search could not be completed. Try again.":
    "The search could not be completed. Try again.",
  "Search result": "Search result",
  "Filter records": "Filter records",
  "Landing status": "Landing status",
  "All statuses": "All statuses",
  "Species contains": "Species contains",
  "Apply filters": "Apply filters",
  "Clear filters": "Clear filters",
  "Load more records": "Load more records",
  "Loading more…": "Loading more…",
  "Showing {count} records.": "Showing {count} records.",
  "Showing {count} records. More are available.":
    "Showing {count} records. More are available.",
  "No landings match these filters.": "No landings match these filters.",
  "Records could not be loaded. Check the filters and try again.":
    "Records could not be loaded. Check the filters and try again.",
  "The end date must be on or after the start date.":
    "The end date must be on or after the start date.",
  "The status and species filters above also apply to this export.":
    "The status and species filters above also apply to this export.",
} as const;

export const bmuSwahili: Record<keyof typeof bmuEnglish, string> = {
  "No participants yet": "Bado hakuna washiriki",
  "Add a fisher participant to start recording landings for this site.":
    "Ongeza mvuvi mshiriki ili kuanza kurekodi kutua kwa kituo hiki.",
  "Find a record by number": "Tafuta rekodi kwa nambari",
  "Landing number, for example LDG-2026-00007 or 7":
    "Nambari ya kutua, kwa mfano LDG-2026-00007 au 7",
  "Observation or referral number, for example ENV-2026-00004 or REF-2026-00002":
    "Nambari ya uchunguzi au rufaa, kwa mfano ENV-2026-00004 au REF-2026-00002",
  Find: "Tafuta",
  "Searching…": "Inatafuta…",
  "Clear search": "Futa utafutaji",
  "Enter a landing number such as LDG-2026-00007, or just 7.":
    "Weka nambari ya kutua kama LDG-2026-00007, au 7 tu.",
  "Enter an observation number such as ENV-2026-00004, a referral number such as REF-2026-00002, or just 4.":
    "Weka nambari ya uchunguzi kama ENV-2026-00004, nambari ya rufaa kama REF-2026-00002, au 4 tu.",
  "No record {number} was found at this site.":
    "Hakuna rekodi {number} iliyopatikana katika kituo hiki.",
  "The search could not be completed. Try again.":
    "Utafutaji haukuweza kukamilika. Jaribu tena.",
  "Search result": "Tokeo la utafutaji",
  "Filter records": "Chuja rekodi",
  "Landing status": "Hali ya kutua",
  "All statuses": "Hali zote",
  "Species contains": "Jina la samaki lina",
  "Apply filters": "Tumia vichujio",
  "Clear filters": "Futa vichujio",
  "Load more records": "Pakia rekodi zaidi",
  "Loading more…": "Inapakia zaidi…",
  "Showing {count} records.": "Inaonyesha rekodi {count}.",
  "Showing {count} records. More are available.":
    "Inaonyesha rekodi {count}. Zipo zaidi.",
  "No landings match these filters.":
    "Hakuna kutua kunakolingana na vichujio hivi.",
  "Records could not be loaded. Check the filters and try again.":
    "Rekodi hazikuweza kupakiwa. Angalia vichujio na ujaribu tena.",
  "The end date must be on or after the start date.":
    "Tarehe ya mwisho lazima iwe siku ya kuanza au baadaye.",
  "The status and species filters above also apply to this export.":
    "Vichujio vya hali na samaki vilivyo hapo juu vinatumika pia kwa usafirishaji huu.",
};
