import {
  reviewEnglish,
  reviewSwahili,
} from "@/features/reviews/review-messages";
import { tripEnglish, tripSwahili } from "@/features/trips/trip-messages";
import { bmuEnglish, bmuSwahili } from "@/features/bmu/bmu-messages";
import {
  zoneAlertEnglish,
  zoneAlertSwahili,
} from "@/features/protected-areas/zone-alert-messages";
import {
  analyticsEnglish,
  analyticsSwahili,
} from "@/features/trips/trip-analytics-messages";

export type Locale = "en" | "sw";

const englishMessages = {
  ...reviewEnglish,
  ...tripEnglish,
  ...bmuEnglish,
  ...zoneAlertEnglish,
  ...analyticsEnglish,
  HQ: "HQ",
  "Sign in to Mvuvi": "Sign in to Mvuvi",
  "Use the email and password the Mvuvi team set up for you.":
    "Use the email and password the Mvuvi team set up for you.",
  "Account menu for {email}": "Account menu for {email}",
  "Signed in as": "Signed in as",
  "Weights are entered by hand; Mvuvi does not connect to a scale.":
    "Weights are entered by hand; Mvuvi does not connect to a scale.",
  "Landing records, trips and sea conditions for coastal BMUs.":
    "Landing records, trips and sea conditions for coastal BMUs.",
  "BMU staff record each landing, dispatch trips with boat trackers and see SOS alerts. Fishers can check their own landings.":
    "BMU staff record each landing, dispatch trips with boat trackers and see SOS alerts. Fishers can check their own landings.",
  "What Mvuvi does": "What Mvuvi does",
  "Access depends on your account and assigned site.":
    "Access depends on your account and assigned site.",
  "Trips and SOS": "Trips and SOS",
  "The BMU records each departure with a boat tracker. An SOS from the boat shows on the home BMU’s screen.":
    "The BMU records each departure with a boat tracker. An SOS from the boat shows on the home BMU’s screen.",
  "Wind, waves and rain for the coming hours along the Kenyan coast, from ECMWF forecasts.":
    "Wind, waves and rain for the coming hours along the Kenyan coast, from ECMWF forecasts.",
  "Open map": "Open map",
  "Close map": "Close map",
  "Loading map…": "Loading map…",
  "Select language": "Select language",
  Language: "Language",
  "Please wait…": "Please wait…",
  "Mvuvi home": "Mvuvi home",
  "Sign in": "Sign in",
  "Forgot password?": "Forgot password?",
  "Back to sign in": "Back to sign in",
  "Request another reset link": "Request another reset link",
  "Continue to sign in": "Continue to sign in",
  "Your password has been changed. Sign in with your new password.":
    "Your password has been changed. Sign in with your new password.",
  "That reset link may have expired. You can request another one below.":
    "That reset link may have expired. You can request another one below.",
  "Verify your email": "Verify your email",
  Name: "Name",
  "Email address": "Email address",
  Password: "Password",
  "Enter your name.": "Enter your name.",
  "Enter your email address.": "Enter your email address.",
  "Enter a valid email address.": "Enter a valid email address.",
  "Enter your password.": "Enter your password.",
  "Enter a new password.": "Enter a new password.",
  "Confirm your new password.": "Confirm your new password.",
  "Password must be at least 8 characters.":
    "Password must be at least 8 characters.",
  "Password must be no more than 128 characters.":
    "Password must be no more than 128 characters.",
  "Passwords must match.": "Passwords must match.",
  "Choose a new password for your Mvuvi account.":
    "Choose a new password for your Mvuvi account.",
  "Open the one-time link sent to your email address. Once verified, come back here to sign in to Mvuvi.":
    "Open the one-time link sent to your email address. Once verified, come back here to sign in to Mvuvi.",
  "Verify your email before signing in. Check your inbox for the verification link.":
    "Verify your email before signing in. Check your inbox for the verification link.",
  "This sign-in request came from an untrusted app address. Open Mvuvi at the approved URL or contact the local administrator.":
    "This sign-in request came from an untrusted app address. Open Mvuvi at the approved URL or contact the local administrator.",
  "Email or password was not accepted. Check your details and try again.":
    "Email or password was not accepted. Check your details and try again.",
  "We could not sign you in. Check your connection and try again.":
    "We could not sign you in. Check your connection and try again.",
  "Reset your password": "Reset your password",
  "We’ll send a one-time password-reset link if an account matches your email.":
    "We’ll send a one-time password-reset link if an account matches your email.",
  "Send reset link": "Send reset link",
  "We could not process that request. Please try again.":
    "We could not process that request. Please try again.",
  "If an account matches that address, a password-reset link has been sent.":
    "If an account matches that address, a password-reset link has been sent.",
  "We could not process that request. Check your connection and try again.":
    "We could not process that request. Check your connection and try again.",
  "This reset link is missing or invalid. Request a new one.":
    "This reset link is missing or invalid. Request a new one.",
  "This reset link is invalid or expired. Request a new one.":
    "This reset link is invalid or expired. Request a new one.",
  "Save new password": "Save new password",
  "Choose a new password": "Choose a new password",
  "New password": "New password",
  "Confirm new password": "Confirm new password",
  "We could not change the password. Check your connection and try again.":
    "We could not change the password. Check your connection and try again.",
  "Primary navigation": "Primary navigation",
  Home: "Home",
  "Sign out": "Sign out",
  "Signing out…": "Signing out…",
  "Sign-out failed. Check your connection and try again.":
    "Sign-out failed. Check your connection and try again.",
  "Coastal outlook": "Coastal outlook",
  "A short model forecast for a broad coast area you choose.":
    "A short model forecast for a broad coast area you choose.",
  "Loading forecast…": "Loading forecast…",
  "Forecast unavailable": "Forecast unavailable",
  "Model forecast · not a measurement": "Model forecast · not a measurement",
  "No GPS used; area is selected manually.":
    "No GPS used; area is selected manually.",
  "Next forecast hour": "Next forecast hour",
  "Significant wave height": "Significant wave height",
  "ECMWF WAM waves": "ECMWF WAM waves",
  "Wave period": "Wave period",
  "Wave direction (from)": "Wave direction (from)",
  "Wind direction (from)": "Wind direction (from)",
  seconds: "seconds",
  "Wave model data is unavailable for this area right now.":
    "Wave model data is unavailable for this area right now.",
  "Weather model data is unavailable for this area right now.":
    "Weather model data is unavailable for this area right now.",
  "Air temperature": "Air temperature",
  "Wind gusts": "Wind gusts",
  Rainfall: "Rainfall",
  "ECMWF IFS": "ECMWF IFS",
  "ECMWF IFS · 2 m temperature": "ECMWF IFS · 2 m temperature",
  "ECMWF IFS · 10 m wind": "ECMWF IFS · 10 m wind",
  "Previous forecast hour total": "Previous forecast hour total",
  "Coming hours": "Coming hours",
  "Hourly model values · East Africa Time":
    "Hourly model values · East Africa Time",
  "Brief checked at {time}": "Brief checked at {time}",
  "We could not load the coastal forecast.":
    "We could not load the coastal forecast.",
  "Check your connection, or use the official KMD forecast below.":
    "Check your connection, or use the official KMD forecast below.",
  "Refresh forecast": "Refresh forecast",
  "Refreshing forecast…": "Refreshing forecast…",
  "Use official safety guidance": "Use official safety guidance",
  "Forecast data may be cached for up to 30 minutes.":
    "Forecast data may be cached for up to 30 minutes.",
  "This is model guidance for a representative coastal grid area, not a measurement or a KMD forecast. It is not for navigation or safety decisions; check the official KMD marine bulletin.":
    "This is model guidance for a representative coastal grid area, not a measurement or a KMD forecast. It is not for navigation or safety decisions; check the official KMD marine bulletin.",
  "KMD daily marine forecast": "KMD daily marine forecast",
  "KMD seven-day outlook": "KMD seven-day outlook",
  "Wave model: ECMWF WAM · weather model: ECMWF IFS.":
    "Wave model: ECMWF WAM · weather model: ECMWF IFS.",
  "Data served by Open-Meteo": "Data served by Open-Meteo",
  "ECMWF WAM source": "ECMWF WAM model source",
  "ECMWF IFS source": "ECMWF IFS model source",
  "CC BY 4.0 license": "CC BY 4.0 license",
  "Data terms and attribution": "Data terms and attribution",
  Waves: "Waves",
  Wind: "Wind",
  "BMU station": "BMU station",
  "BMU station sections": "BMU station sections",
  "Capture landing": "Capture landing",
  "Recorded at": "Recorded at",
  "Pending approvals": "Pending approvals",
  "Records and history": "Records and history",
  "Loading BMU sites…": "Loading BMU sites…",
  "Assigned BMU site": "Assigned BMU site",
  "No BMU sites are assigned to your account. Ask a site administrator to grant attendant or checker access.":
    "No BMU sites are assigned to your account. Ask a site administrator to grant attendant or checker access.",
  "BMU station data could not be loaded.":
    "BMU station data could not be loaded.",
  "Assigned BMU sites could not be loaded.":
    "Assigned BMU sites could not be loaded.",
  "Loading BMU station records…": "Loading BMU station records…",
  Unverified: "Unverified",
  "Not recorded": "Not recorded",
  "Add fisher participant": "Add fisher participant",
  "Participant could not be added.": "Participant could not be added.",
  "Fisher participant": "Fisher participant",
  "Landing date and time": "Landing date and time",
  "This landing is being entered later than the trip":
    "This landing is being entered later than the trip",
  "Species and weights": "Species and weights",
  "Species batch {number}": "Species batch {number}",
  "Species name or local fish type": "Species name or local fish type",
  "Net weight (kg)": "Net weight (kg)",
  "Gross weight (kg; optional)": "Gross weight (kg; optional)",
  "Tare weight (kg; optional)": "Tare weight (kg; optional)",
  "Add species batch": "Add species batch",
  "Save landing for checking": "Save landing for checking",
  "No landings have been recorded for this site yet.":
    "No landings have been recorded for this site yet.",
  "Checked entries will appear here after a checker acts.":
    "Checked entries will appear here after a checker acts.",
  "Mvuvi account email (optional link)": "Mvuvi account email (optional link)",
  "Local participant reference": "Local participant reference",
  "Fisher name": "Fisher name",
  "Default vessel type": "Default vessel type",
  "Default vessel length (m)": "Default vessel length (m)",
  "Vessel registration reference": "Vessel registration reference",
  "Default gear type": "Default gear type",
  "Default gear count": "Default gear count",
  "Add participant": "Add participant",
  "Verify this landing": "Verify this landing",
  "Record a landing": "Record a landing",
  "Record a landing to start the next check.":
    "Record a landing to start the next check.",
  "Simulated reading": "Simulated reading",
  "Manual weight": "Manual weight",
  "This operator-entered name is saved on the landing. Model suggestions never replace it.":
    "This operator-entered name is saved on the landing. Model suggestions never replace it.",
  "Not measured": "Not measured",
  "Gross weight must exceed tare weight.":
    "Gross weight must exceed tare weight.",
  "Gear type": "Gear type",
  "Gear count": "Gear count",
  Gross: "Gross",
  Tare: "Tare",
  "BMU-assisted fish landings": "BMU-assisted fish landings",
  "My fishing overview": "My fishing overview",
  "BMU-checked weights and your own sale and trip-cost notes.":
    "BMU-checked weights and your own sale and trip-cost notes.",
  "Recent landings": "Recent landings",
  "These are your personal records, not an official BMU account or payment receipt. Missing costs are not counted as zero.":
    "These are your personal records, not an official BMU account or payment receipt. Missing costs are not counted as zero.",
  "My fisher details": "My fisher details",
  "Your BMU, KeFS and licence details are private notes. They are not official registration or verification.":
    "Your BMU, KeFS and licence details are private notes. They are not official registration or verification.",
  "Edit my fisher details": "Edit my fisher details",
  "My details": "My details",
  "Interactive demo": "Interactive demo",
  "Skip to main content": "Skip to main content",
  Attendant: "Attendant",
  Checker: "Checker",
  "Attendant and checker": "Attendant and checker",
  "Recorded {time}": "Recorded {time}",
  Reviewer: "Reviewer",
  "BMU member number": "BMU member number",
  "Before you verify, confirm with the fisher":
    "Before you verify, confirm with the fisher",
  "Boat length": "Boat length",
  "Boat ownership reference": "Boat ownership reference",
  "Boat registration": "Boat registration",
  "Boat type": "Boat type",
  "Boat, crew and gear details are right":
    "Boat, crew and gear details are right",
  Catches: "Catches",
  "Checked by the BMU": "Checked by the BMU",
  "Correction waiting for a separate check":
    "Correction waiting for a separate check",
  Crew: "Crew",
  "Download weighing record {number}": "Download weighing record {number}",
  "Each fish name is right": "Each fish name is right",
  "Each weight matches what the scale showed":
    "Each weight matches what the scale showed",
  "Entered after the landing day": "Entered after the landing day",
  Fisher: "Fisher",
  "Fisher phone account": "Fisher phone account",
  "Fisheries Service number": "Fisheries Service number",
  "Fishing licence number": "Fishing licence number",
  "How it was weighed": "How it was weighed",
  "Landed on": "Landed on",
  "Landing number": "Landing number",
  "Landing site": "Landing site",
  "Linked; the fisher sees this record": "Linked; the fisher sees this record",
  "Money marked received": "Money marked received",
  "Money marked received on {date}": "Money marked received on {date}",
  "Money received on": "Money received on",
  "No sale recorded yet": "No sale recorded yet",
  "Not linked; served at the station": "Not linked; served at the station",
  "Number not yet issued": "Number not yet issued",
  "Participant number": "Participant number",
  "Practice reading, not a real scale": "Practice reading, not a real scale",
  Sale: "Sale",
  "Sale agreed, money not yet received": "Sale agreed, money not yet received",
  "Sent back for correction": "Sent back for correction",
  "Show details": "Show details",
  "Trip length": "Trip length",
  "Waiting for a BMU checker": "Waiting for a BMU checker",
  "Weight entered by the BMU clerk": "Weight entered by the BMU clerk",
  "{count} people": "{count} people",
  "{hours} hours": "{hours} hours",
  "{value} metres": "{value} metres",
  "Loading fisher details…": "Loading fisher details…",
  "Your BMU and KeFS details": "Your BMU and KeFS details",
  "Profile source: self-reported. No KeFS registry connection is active.":
    "Profile source: self-reported. No KeFS registry connection is active.",
  "BMU name": "BMU name",
  "BMU member reference": "BMU member reference",
  "KeFS fisher reference": "KeFS fisher reference",
  "Fishing licence reference": "Fishing licence reference",
  "Licence valid until": "Licence valid until",
  "Vessel registration": "Vessel registration",
  "Vessel type": "Vessel type",
  "Vessel length (m)": "Vessel length (m)",
  "Vessel ownership reference": "Vessel ownership reference",
  "Registration reference": "Registration reference",
  "Crew size": "Crew size",
  "Fishing ground": "Fishing ground",
  "Duration (hours)": "Duration (hours)",
  "Usual fishing gear": "Usual fishing gear",
  "Usual gear count": "Usual gear count",
  "Save fisher details": "Save fisher details",
  "Fisher details saved. Their source remains self-reported until checked by an authorised officer.":
    "Fisher details saved. Their source remains self-reported until checked by an authorised officer.",
  "Fisher details could not be saved.": "Fisher details could not be saved.",
  "Fisher details could not be loaded.": "Fisher details could not be loaded.",
  "My BMU landings and money": "My BMU landings and money",
  "Catch weight checked by BMU": "Catch weight checked by BMU",
  "Costs recorded": "Costs recorded",
  "Net so far": "Net so far",
  "{count} catches still need sale or cost details, so net is not shown for them.":
    "{count} catches still need sale or cost details, so net is not shown for them.",
  "Save sale and costs": "Save sale and costs",
  "BMU landing records will appear here when the station links them to your account.":
    "BMU landing records will appear here when the station links them to your account.",
  "Not enough data yet": "Not enough data yet",
  "Showing your most recent 50 landings; financial totals include all linked catches.":
    "Showing your most recent 50 landings; financial totals include all linked catches.",
  "Not sold": "Not sold",
  "Sale agreed, not yet received": "Sale agreed, not yet received",
  Gear: "Gear",
  Remove: "Remove",
  "Saving…": "Saving…",
  "Preparing…": "Preparing…",
  Dismiss: "Dismiss",
  "Loading your landing records…": "Loading your landing records…",
  "Your landing records could not be loaded.":
    "Your landing records could not be loaded.",
  "Choose a broad coast area": "Choose a broad coast area",
  "Mombasa coast": "Mombasa coast",
  "Kilifi coast": "Kilifi coast",
  "Kwale coast": "Kwale coast",
  "Lamu coast": "Lamu coast",
  "Weather and sea conditions": "Weather and sea conditions",
  "Wind speed": "Wind speed",

  "Built for Kenya’s coastal fishing communities":
    "Built for Kenya’s coastal fishing communities",
  About: "About",
  "Illustrative coastal graphic; not field evidence.":
    "Illustrative coastal graphic; not field evidence.",
  "Sign in to my Mvuvi workspace": "Sign in to my Mvuvi workspace",
  "A shared station records the fisher, trip and catch weight. The fisher can later check linked landing and sale details.":
    "A shared station records the fisher, trip and catch weight. The fisher can later check linked landing and sale details.",
  "Mvuvi records support local work; they do not replace KeFS registration, official receipts or field-authority decisions.":
    "Mvuvi records support local work; they do not replace KeFS registration, official receipts or field-authority decisions.",
  "Try again": "Try again",
  Unavailable: "Unavailable",

  "Private reports for {email}": "Private reports for {email}",
  Unknown: "Unknown",
  "date unavailable": "date unavailable",
  "Loading…": "Loading…",
  Other: "Other",
  "Reviewer issue map": "Reviewer issue map",
  "Issue data refreshes every 5 minutes while this map is visible.":
    "Issue data refreshes every 5 minutes while this map is visible.",
  "Last checked at {time} EAT": "Last checked at {time} EAT",
  "Issue data has not been checked yet.":
    "Issue data has not been checked yet.",
  "A new hotspot cell now meets the reporting threshold.":
    "A new hotspot cell now meets the reporting threshold.",
  "New hotspot cells now meet the reporting threshold ({count}).":
    "New hotspot cells now meet the reporting threshold ({count}).",
  "This notice is in-app only and is not a safety alert.":
    "This notice is in-app only and is not a safety alert.",
  "It marks submitted reports or observations, not a confirmed incident.":
    "It marks submitted reports or observations, not a confirmed incident.",
  "Environmental context": "Environmental context",
  "Latest coastal forecast by broad area":
    "Latest coastal forecast by broad area",
  "Map markers are approximate broad-area anchors, not landing sites or sensor locations.":
    "Map markers are approximate broad-area anchors, not landing sites or sensor locations.",
  "Wave forecasts use ECMWF WAM and weather forecasts use ECMWF IFS via Open-Meteo. These short-range model values are context only, not measurements, climate trends, or safety guidance.":
    "Wave forecasts use ECMWF WAM and weather forecasts use ECMWF IFS via Open-Meteo. These short-range model values are context only, not measurements, climate trends, or safety guidance.",
  waves: "waves",
  wind: "wind",
  "Valid at {time} EAT": "Valid at {time} EAT",
  "Forecast checked at {time} EAT": "Forecast checked at {time} EAT",
  "Refresh failed; the displayed forecast may be stale.":
    "Refresh failed; the displayed forecast may be stale.",
  "Forecast refreshes every 30 minutes while this map is visible.":
    "Forecast refreshes every 30 minutes while this map is visible.",
  "ECMWF WAM wave model": "ECMWF WAM wave model",
  "ECMWF IFS weather model": "ECMWF IFS weather model",
  "Official KMD marine guidance": "Official KMD marine guidance",
  "Satellite imagery and climate datasets are not connected. No imagery is shown until an approved Google Earth Engine project and source are available.":
    "Satellite imagery and climate datasets are not connected. No imagery is shown until an approved Google Earth Engine project and source are available.",
  "The map loads Stadia basemap tiles; the provider receives your IP address and viewed area. Only thresholded aggregate cells are placed on the map; no report payload is sent to the tile provider.":
    "The map loads Stadia basemap tiles; the provider receives your IP address and viewed area. Only thresholded aggregate cells are placed on the map; no report payload is sent to the tile provider.",
  "Reviewer workspace": "Reviewer workspace",
  "Reviewer aggregation map": "Reviewer aggregation map",
  "Eligible aggregated cells": "Eligible aggregated cells",
  "Explore coarse monthly aggregates of environmental observations submitted by fishers. These observations are not verified.":
    "Explore coarse monthly aggregates of environmental observations submitted by fishers. These observations are not verified.",
  "Map date range": "Map date range",
  "From month": "From month",
  "To month": "To month",
  "Loading issue map…": "Loading issue map…",
  "Load issues": "Load issues",
  "Refresh issue data": "Refresh issue data",
  "All available months": "All available months",
  "Only 1 km cells with at least 5 distinct reporters per month and issue layer are returned. Smaller groups are suppressed. Exact coordinates, reporter identities, photos, and descriptions are not sent to this map.":
    "Only 1 km cells with at least 5 distinct reporters per month and issue layer are returned. Smaller groups are suppressed. Exact coordinates, reporter identities, photos, and descriptions are not sent to this map.",
  "No eligible issue cells in this period. Suppressed cells are omitted for privacy.":
    "No eligible issue cells in this period. Suppressed cells are omitted for privacy.",
  "No eligible cells for this month and issue layer.":
    "No eligible cells for this month and issue layer.",
  "Calendar month": "Calendar month",
  "Issue layer": "Issue layer",
  "All issue layers": "All issue layers",
  "Could not load the reviewer issue map. Please try again.":
    "Could not load the reviewer issue map. Please try again.",
  "Map tiles are unavailable. Use the aggregated cell list below.":
    "Map tiles are unavailable. Use the aggregated cell list below.",
  "Reporter pollution observations": "Reporter pollution observations",
  "Reporter hazard observations": "Reporter hazard observations",
  "Reporter species sightings": "Reporter species sightings",
  "Other reporter observations": "Other reporter observations",
  reports: "reports",
  reporters: "reporters",
  Cell: "Cell",
  "Selected issue cell": "Selected issue cell",
  "Selected cell summary": "Selected cell summary",
  "Grid cell": "Grid cell",
  "Choose an eligible cell to inspect its aggregate.":
    "Choose an eligible cell to inspect its aggregate.",
  "For account access, ask the Mvuvi team for assistance.":
    "For account access, ask the Mvuvi team for assistance.",
  "Ask the Mvuvi team for assistance with a correction.":
    "Ask the Mvuvi team for assistance with a correction.",
  "Help with your records": "Help with your records",
  "Export nonfinancial site summary": "Export nonfinancial site summary",
  "Choose up to 366 days. Export separates record status, species and weight source; it does not include fisher finances or send data externally.":
    "Choose up to 366 days. Export separates record status, species and weight source; it does not include fisher finances or send data externally.",
  "From date": "From date",
  "To date": "To date",
  "Download CSV": "Download CSV",
  "The summary could not be exported. Check the dates, use a shorter range, and try again.":
    "The summary could not be exported. Check the dates, use a shorter range, and try again.",
  "Download nonfinancial weighing record (JSON)":
    "Download nonfinancial weighing record (JSON)",
  "Species suggestions — not the landing species":
    "Species suggestions — not the landing species",
  "Species recorded on landing": "Species recorded on landing",
  "Suggestions and human selections below are context only; they do not replace this recorded species.":
    "Suggestions and human selections below are context only; they do not replace this recorded species.",
  "Human selection (context only)": "Human selection (context only)",
  "Use one clear fish image. Suggestions are uncalibrated and not verified species decisions; the sample image is not retained.":
    "Use one clear fish image. Suggestions are uncalibrated and not verified species decisions; the sample image is not retained.",
  "A selection is recorded as model context; it does not change the saved species or verify this landing.":
    "A selection is recorded as model context; it does not change the saved species or verify this landing.",
  "Species assistance is unavailable or could not be saved. Manual station work can continue.":
    "Species assistance is unavailable or could not be saved. Manual station work can continue.",
  "Choose one fish photo": "Choose one fish photo",
  "Analyse fish image": "Analyse fish image",
  "Uncalibrated ranking score": "Uncalibrated ranking score",
  "Enter another name": "Enter another name",
  "Save human selection": "Save human selection",
  Source: "Source",
  "Your fisher details could not be loaded.":
    "Your fisher details could not be loaded.",
  "Open a linked landing to save a generic assistance request. Assisted finance updates are not yet available; no message is sent.":
    "Open a linked landing to save a generic assistance request. Assisted finance updates are not yet available; no message is sent.",
  "Request assistance with this landing":
    "Request assistance with this landing",
  "Request saved": "Request saved",
  "This saves a generic request for an authorised site coordinator. It does not send a message or change a record.":
    "This saves a generic request for an authorised site coordinator. It does not send a message or change a record.",
  "The request could not be confirmed. Try again, or ask Mvuvi directly.":
    "The request could not be confirmed. Try again, or ask Mvuvi directly.",
  "Request saved; external contact has not been sent.":
    "Request saved; external contact has not been sent.",
  "Assistance requests": "Assistance requests",
  "Generic site requests only. No financial details are shared and no message has been sent.":
    "Generic site requests only. No financial details are shared and no message has been sent.",
  "Assistance requests could not be loaded.":
    "Assistance requests could not be loaded.",
  "No assistance requests at this site.":
    "No assistance requests at this site.",
  "Stored references are informational and are not official verification. Ask Mvuvi for help with corrections.":
    "Stored references are informational and are not official verification. Ask Mvuvi for help with corrections.",
  "See landing records linked to you and your private financial information. Ask Mvuvi for help with changes.":
    "See landing records linked to you and your private financial information. Ask Mvuvi for help with changes.",
  Received: "Received",
  "Sale amount": "Sale amount",
  "Mvuvi-operated coastal service": "Mvuvi-operated coastal service",
  "Assisted landing and separate checking":
    "Assisted landing and separate checking",
  "Tides unavailable: no verified tide source is connected.":
    "Tides unavailable: no verified tide source is connected.",
  "Some forecast data is unavailable for this area.":
    "Some forecast data is unavailable for this area.",
  "Forecast valid: {time}": "Forecast valid: {time}",
  "Forecasts do not guarantee safe conditions.":
    "Forecasts do not guarantee safe conditions.",
  "This forecast may be stale. Refresh before relying on it.":
    "This forecast may be stale. Refresh before relying on it.",
  "Fisher account snapshot": "Fisher account snapshot",
  "Example landing": "Example landing",
  "Map layers": "Map layers",
  "Privacy-thresholded report cells": "Privacy-thresholded report cells",
  "Broad-area forecast markers": "Broad-area forecast markers",
  "Satellite imagery — not connected": "Satellite imagery — not connected",
  "Satellite imagery needs an approved Google Earth Engine project and source, or a separately approved imagery provider. No satellite scenes are shown or substituted here.":
    "Satellite imagery needs an approved Google Earth Engine project and source, or a separately approved imagery provider. No satellite scenes are shown or substituted here.",
  "{reference} updated: {status}.": "{reference} updated: {status}.",
  "Participant saved. Account link status is shown explicitly; membership and licence remain unverified.":
    "Participant saved. Account link status is shown explicitly; membership and licence remain unverified.",
  "Correction awaiting check": "Correction awaiting check",
  "Checked and verified": "Checked and verified",
  "Corrected and resubmitted": "Corrected and resubmitted",
  "Correction requested": "Correction requested",
  "Correction approved and checked": "Correction approved and checked",
  "Correction rejected; original kept": "Correction rejected; original kept",
  "Checked — weight verified": "Checked — weight verified",
  "Returned for correction": "Returned for correction",
  "Correction decision recorded": "Correction decision recorded",
  "Checking action could not be saved.": "Checking action could not be saved.",
  "{reference} was resubmitted. A separate checker acts next.":
    "{reference} was resubmitted. A separate checker acts next.",
  "Correction for {reference} was saved. The original checked values remain active until a separate checker decides.":
    "Correction for {reference} was saved. The original checked values remain active until a separate checker decides.",
  "{reference} saved on the server and added to Needs checking.":
    "{reference} saved on the server and added to Needs checking.",
  "Needs checking": "Needs checking",
  "A separate checker should verify or return each entry with a reason. Corrections after verification also return here.":
    "A separate checker should verify or return each entry with a reason. Corrections after verification also return here.",
  "No records are waiting for a checker.":
    "No records are waiting for a checker.",
  "A Mvuvi account email is optional. Leave it blank for assisted service; the unlinked landing remains site-only and cannot appear in another fisher’s account.":
    "A Mvuvi account email is optional. Leave it blank for assisted service; the unlinked landing remains site-only and cannot appear in another fisher’s account.",
  "Checker’s reason": "Checker’s reason",
  "Proposed correction — original checked values remain active":
    "Proposed correction — original checked values remain active",
  "Attendant’s reason": "Attendant’s reason",
  "Change and checking history": "Change and checking history",
  "Saved version": "Saved version",
  "Submitted version": "Submitted version",
  "Return reason (required only when returning)":
    "Return reason (required only when returning)",
  "Return for correction": "Return for correction",
  "Checker note (required to reject)": "Checker note (required to reject)",
  "Approve correction and verify": "Approve correction and verify",
  "Reject correction; keep original": "Reject correction; keep original",
  "A different authorised checker must verify or return this landing with a reason.":
    "A different authorised checker must verify or return this landing with a reason.",
  "Correct and resubmit": "Correct and resubmit",
  "Request a correction": "Request a correction",
  "Choose a participant before continuing.":
    "Choose a participant before continuing.",
  "Check each species name and weight. Your entered values are still here.":
    "Check each species name and weight. Your entered values are still here.",
  "Explain what needs correcting in at least four characters.":
    "Explain what needs correcting in at least four characters.",
  "The landing was not confirmed as saved.":
    "The landing was not confirmed as saved.",
  "Saved landing": "Saved landing",
  "Connection lost before confirmation. Your entry is held here; retry the same save to safely check whether the server stored it.":
    "Connection lost before confirmation. Your entry is held here; retry the same save to safely check whether the server stored it.",
  "Correct and resubmit landing": "Correct and resubmit landing",
  "Request a correction to checked landing":
    "Request a correction to checked landing",
  "The existing entry stays unchanged until a separate checker reviews your correction.":
    "The existing entry stays unchanged until a separate checker reviews your correction.",
  Trip: "Trip",
  "Choose participant": "Choose participant",
  "Linked to a fisher account": "Linked to a fisher account",
  "Assisted service — no fisher account link":
    "Assisted service — no fisher account link",
  "Only this linked fisher account can see this participant’s landing records.":
    "Only this linked fisher account can see this participant’s landing records.",
  "This participant can receive assisted service. These records will not appear in another fisher’s account.":
    "This participant can receive assisted service. These records will not appear in another fisher’s account.",
  "BMU membership and licence details are recorded as supplied, not officially verified.":
    "BMU membership and licence details are recorded as supplied, not officially verified.",
  "Leave unknown trip details blank; do not enter zero unless zero was measured or reported.":
    "Leave unknown trip details blank; do not enter zero unless zero was measured or reported.",
  unknown: "unknown",
  "Why does this record need correction?":
    "Why does this record need correction?",
  "The checked values remain active until a separate checker approves. This correction is a manual entry, not a new scale reading. The old source and version stay in history.":
    "The checked values remain active until a separate checker approves. This correction is a manual entry, not a new scale reading. The old source and version stay in history.",
  "Not yet confirmed by server. Do not change this draft; retry the same save safely.":
    "Not yet confirmed by server. Do not change this draft; retry the same save safely.",
  "Cancel correction": "Cancel correction",
  "Retry same save": "Retry same save",
  "Resubmit for checking": "Resubmit for checking",
  "Submit correction for checking": "Submit correction for checking",
  "Money you marked received": "Money you marked received",
  "This total uses your own sale and cost entries; Mvuvi has not independently confirmed payment. Net appears only when you mark money received and mark all costs entered.":
    "This total uses your own sale and cost entries; Mvuvi has not independently confirmed payment. Net appears only when you mark money received and mark all costs entered.",
  kg: "kg",
} as const;

const swahiliMessages: Record<keyof typeof englishMessages, string> = {
  ...reviewSwahili,
  ...tripSwahili,
  ...bmuSwahili,
  ...zoneAlertSwahili,
  ...analyticsSwahili,
  HQ: "Makao makuu",
  "Sign in to Mvuvi": "Ingia kwenye Mvuvi",
  "Use the email and password the Mvuvi team set up for you.":
    "Tumia barua pepe na nenosiri ambalo timu ya Mvuvi ilikuwekea.",
  "Account menu for {email}": "Menyu ya akaunti ya {email}",
  "Signed in as": "Umeingia kama",
  "Weights are entered by hand; Mvuvi does not connect to a scale.":
    "Uzito unaingizwa kwa mkono; Mvuvi haiunganishwi na mizani.",
  "Landing records, trips and sea conditions for coastal BMUs.":
    "Rekodi za kutua kwa samaki, safari na hali ya bahari kwa BMU za pwani.",
  "BMU staff record each landing, dispatch trips with boat trackers and see SOS alerts. Fishers can check their own landings.":
    "Wafanyakazi wa BMU hurekodi kila kutua kwa samaki, hutuma safari zenye vifaa vya kufuatilia vyombo na huona tahadhari za SOS. Wavuvi wanaweza kuangalia rekodi zao za kutua.",
  "What Mvuvi does": "Mvuvi inafanya nini",
  "Access depends on your account and assigned site.":
    "Ufikiaji unategemea akaunti yako na kituo ulichopangiwa.",
  "Trips and SOS": "Safari na SOS",
  "The BMU records each departure with a boat tracker. An SOS from the boat shows on the home BMU’s screen.":
    "BMU hurekodi kila kuondoka pamoja na kifaa cha kufuatilia chombo. SOS kutoka kwa chombo huonekana kwenye skrini ya BMU yake.",
  "Wind, waves and rain for the coming hours along the Kenyan coast, from ECMWF forecasts.":
    "Upepo, mawimbi na mvua kwa saa zijazo katika pwani ya Kenya, kutoka kwa utabiri wa ECMWF.",
  "Open map": "Fungua ramani",
  "Close map": "Funga ramani",
  "Loading map…": "Inapakia ramani…",
  "Select language": "Chagua lugha",
  Language: "Lugha",
  "Please wait…": "Tafadhali subiri…",
  "Mvuvi home": "Ukurasa wa mwanzo wa Mvuvi",
  "Sign in": "Ingia",
  "Forgot password?": "Umesahau nenosiri?",
  "Back to sign in": "Rudi kwenye kuingia",
  "Request another reset link": "Omba kiungo kingine cha kuweka upya nenosiri",
  "Continue to sign in": "Endelea kuingia",
  "Your password has been changed. Sign in with your new password.":
    "Nenosiri lako limebadilishwa. Ingia ukitumia nenosiri lako jipya.",
  "That reset link may have expired. You can request another one below.":
    "Kiungo hicho cha kuweka upya huenda kimeisha muda. Unaweza kuomba kingine hapa chini.",
  "Verify your email": "Thibitisha barua pepe yako",
  Name: "Jina",
  "Email address": "Anwani ya barua pepe",
  Password: "Nenosiri",
  "Enter your name.": "Weka jina lako.",
  "Enter your email address.": "Weka anwani yako ya barua pepe.",
  "Enter a valid email address.": "Weka anwani sahihi ya barua pepe.",
  "Enter your password.": "Weka nenosiri lako.",
  "Enter a new password.": "Weka nenosiri jipya.",
  "Confirm your new password.": "Thibitisha nenosiri lako jipya.",
  "Password must be at least 8 characters.":
    "Nenosiri lazima liwe na herufi au alama zisizopungua 8.",
  "Password must be no more than 128 characters.":
    "Nenosiri haliwezi kuwa na herufi au alama zaidi ya 128.",
  "Passwords must match.": "Manenosiri lazima yalingane.",
  "Choose a new password for your Mvuvi account.":
    "Chagua nenosiri jipya la akaunti yako ya Mvuvi.",
  "Open the one-time link sent to your email address. Once verified, come back here to sign in to Mvuvi.":
    "Fungua kiungo cha mara moja kilichotumwa kwenye barua pepe yako. Baada ya kuthibitisha, rudi hapa uingie kwenye Mvuvi.",
  "Verify your email before signing in. Check your inbox for the verification link.":
    "Thibitisha barua pepe yako kabla ya kuingia. Angalia kikasha chako upate kiungo cha uthibitisho.",
  "This sign-in request came from an untrusted app address. Open Mvuvi at the approved URL or contact the local administrator.":
    "Ombi hili la kuingia limetoka kwenye anwani ya programu isiyoaminika. Fungua Mvuvi kupitia URL iliyoidhinishwa au wasiliana na msimamizi wa eneo lako.",
  "Email or password was not accepted. Check your details and try again.":
    "Barua pepe au nenosiri halikukubaliwa. Kagua taarifa zako kisha ujaribu tena.",
  "We could not sign you in. Check your connection and try again.":
    "Hatukuweza kukuingiza. Kagua muunganisho wako kisha ujaribu tena.",
  "Reset your password": "Weka upya nenosiri lako",
  "We’ll send a one-time password-reset link if an account matches your email.":
    "Tutakutumia kiungo cha matumizi ya mara moja cha kuweka upya nenosiri ikiwa kuna akaunti inayolingana na barua pepe yako.",
  "Send reset link": "Tuma kiungo cha kuweka upya",
  "We could not process that request. Please try again.":
    "Hatukuweza kushughulikia ombi hilo. Tafadhali jaribu tena.",
  "If an account matches that address, a password-reset link has been sent.":
    "Ikiwa kuna akaunti inayolingana na anwani hiyo, kiungo cha kuweka upya nenosiri kimetumwa.",
  "We could not process that request. Check your connection and try again.":
    "Hatukuweza kushughulikia ombi hilo. Kagua muunganisho wako kisha ujaribu tena.",
  "This reset link is missing or invalid. Request a new one.":
    "Kiungo hiki cha kuweka upya hakipo au si sahihi. Omba kingine.",
  "This reset link is invalid or expired. Request a new one.":
    "Kiungo hiki cha kuweka upya si sahihi au muda wake umeisha. Omba kingine.",
  "Save new password": "Hifadhi nenosiri jipya",
  "Choose a new password": "Chagua nenosiri jipya",
  "New password": "Nenosiri jipya",
  "Confirm new password": "Thibitisha nenosiri jipya",
  "We could not change the password. Check your connection and try again.":
    "Hatukuweza kubadilisha nenosiri. Kagua muunganisho wako kisha ujaribu tena.",
  "Primary navigation": "Urambazaji mkuu",
  Home: "Nyumbani",
  "Sign out": "Toka",
  "Signing out…": "Unatoka…",
  "Sign-out failed. Check your connection and try again.":
    "Kutoa akaunti hakukufaulu. Kagua muunganisho wako kisha ujaribu tena.",
  "Coastal outlook": "Muhtasari wa pwani",
  "A short model forecast for a broad coast area you choose.":
    "Utabiri mfupi wa modeli kwa eneo pana la pwani unalochagua.",
  "Loading forecast…": "Inapakia utabiri…",
  "Forecast unavailable": "Utabiri haupatikani",
  "Model forecast · not a measurement": "Utabiri wa modeli · si kipimo halisi",
  "No GPS used; area is selected manually.":
    "GPS haijatumika; eneo umechagua wewe mwenyewe.",
  "Next forecast hour": "Saa inayofuata ya utabiri",
  "Significant wave height": "Urefu wa mawimbi makubwa",
  "ECMWF WAM waves": "Mawimbi ya ECMWF WAM",
  "Wave period": "Muda wa wimbi",
  "Wave direction (from)": "Mwelekeo mawimbi yanakotoka",
  "Wind direction (from)": "Mwelekeo upepo unatoka",
  seconds: "sekunde",
  "Wave model data is unavailable for this area right now.":
    "Taarifa za modeli ya mawimbi hazipatikani kwa eneo hili kwa sasa.",
  "Weather model data is unavailable for this area right now.":
    "Taarifa za modeli ya hali ya hewa hazipatikani kwa eneo hili kwa sasa.",
  "Air temperature": "Joto la hewa",
  "Wind gusts": "Mivumo ya upepo",
  Rainfall: "Mvua",
  "ECMWF IFS": "ECMWF IFS",
  "ECMWF IFS · 2 m temperature": "ECMWF IFS · joto la mita 2",
  "ECMWF IFS · 10 m wind": "ECMWF IFS · upepo wa mita 10",
  "Previous forecast hour total": "Jumla ya saa ya utabiri iliyotangulia",
  "Coming hours": "Saa zijazo",
  "Hourly model values · East Africa Time":
    "Thamani za modeli kwa saa · Saa za Afrika Mashariki",
  "Brief checked at {time}": "Muhtasari ulikaguliwa saa {time}",
  "We could not load the coastal forecast.":
    "Hatukuweza kupakia utabiri wa pwani.",
  "Check your connection, or use the official KMD forecast below.":
    "Angalia muunganisho wako, au tumia utabiri rasmi wa KMD hapa chini.",
  "Refresh forecast": "Onyesha utabiri upya",
  "Refreshing forecast…": "Inasasisha utabiri…",
  "Use official safety guidance": "Tumia mwongozo rasmi wa usalama",
  "Forecast data may be cached for up to 30 minutes.":
    "Taarifa za utabiri zinaweza kuhifadhiwa kwa muda wa hadi dakika 30.",
  "This is model guidance for a representative coastal grid area, not a measurement or a KMD forecast. It is not for navigation or safety decisions; check the official KMD marine bulletin.":
    "Huu ni mwongozo wa modeli kwa eneo wakilishi la pwani, si kipimo halisi wala utabiri wa KMD. Usitumie kwa urambazaji au maamuzi ya usalama; angalia taarifa rasmi ya bahari ya KMD.",
  "KMD daily marine forecast": "Utabiri wa bahari wa kila siku wa KMD",
  "KMD seven-day outlook": "Muhtasari wa siku saba wa KMD",
  "Wave model: ECMWF WAM · weather model: ECMWF IFS.":
    "Modeli ya mawimbi: ECMWF WAM · modeli ya hali ya hewa: ECMWF IFS.",
  "Data served by Open-Meteo": "Taarifa zimetolewa kupitia Open-Meteo",
  "ECMWF WAM source": "Chanzo cha modeli ya ECMWF WAM",
  "ECMWF IFS source": "Chanzo cha modeli ya ECMWF IFS",
  "CC BY 4.0 license": "Leseni ya CC BY 4.0",
  "Data terms and attribution": "Masharti na chanzo cha taarifa",
  Waves: "Mawimbi",
  Wind: "Upepo",
  "BMU station": "Kituo cha BMU",
  "BMU station sections": "Sehemu za kituo cha BMU",
  "Capture landing": "Rekodi kutua kwa samaki",
  "Recorded at": "Muda wa kurekodi",
  "Pending approvals": "Uhakiki unaosubiri",
  "Records and history": "Rekodi na historia",
  "Loading BMU sites…": "Inapakia vituo vya BMU…",
  "Assigned BMU site": "Kituo cha BMU ulipokabidhiwa",
  "No BMU sites are assigned to your account. Ask a site administrator to grant attendant or checker access.":
    "Hakuna kituo cha BMU kilichokabidhiwa akaunti yako. Omba msimamizi wa kituo akupe ufikiaji wa mhudumu au mkaguzi.",
  "BMU station data could not be loaded.":
    "Data ya kituo cha BMU haikuweza kupakiwa.",
  "Assigned BMU sites could not be loaded.":
    "Vituo vya BMU ulivyokabidhiwa havikuweza kupakiwa.",
  "Loading BMU station records…": "Inapakia rekodi za kituo cha BMU…",
  Unverified: "Haijathibitishwa",
  "Not recorded": "Haijarekodiwa",
  "Add fisher participant": "Ongeza mshiriki mvuvi",
  "Participant could not be added.": "Mshiriki hakuweza kuongezwa.",
  "Fisher participant": "Mshiriki mvuvi",
  "Landing date and time": "Tarehe na saa ya kutua kwa samaki",
  "This landing is being entered later than the trip":
    "Taarifa hii inaingizwa baada ya safari",
  "Species and weights": "Aina na uzito wa samaki",
  "Species batch {number}": "Kundi la aina ya samaki {number}",
  "Species name or local fish type": "Jina la spishi au aina ya samaki ya eneo",
  "Net weight (kg)": "Uzito halisi (kg)",
  "Gross weight (kg; optional)": "Uzito ghafi (kg; hiari)",
  "Tare weight (kg; optional)": "Uzito wa chombo tupu (kg; hiari)",
  "Add species batch": "Ongeza kundi la aina nyingine ya samaki",
  "Save landing for checking": "Hifadhi rekodi ya kutua ikaguliwe",
  "No landings have been recorded for this site yet.":
    "Bado hakuna rekodi za samaki waliotua kwenye kituo hiki.",
  "Checked entries will appear here after a checker acts.":
    "Rekodi zilizokaguliwa zitaonekana hapa baada ya mkaguzi kuchukua hatua.",
  "Mvuvi account email (optional link)":
    "Barua pepe ya akaunti ya Mvuvi (kiungo cha hiari)",
  "Local participant reference": "Nambari ya mshiriki ya eneo",
  "Fisher name": "Jina la mvuvi",
  "Default vessel type": "Aina ya kawaida ya chombo",
  "Default vessel length (m)": "Urefu wa kawaida wa chombo (m)",
  "Vessel registration reference": "Nambari ya usajili wa chombo",
  "Default gear type": "Aina ya kawaida ya zana",
  "Default gear count": "Idadi ya kawaida ya zana",
  "Add participant": "Ongeza mshiriki",
  "Verify this landing": "Thibitisha rekodi hii ya kutua",
  "Record a landing": "Rekodi samaki waliotua",
  "Record a landing to start the next check.":
    "Rekodi kutua ili kuanza ukaguzi unaofuata.",
  "Simulated reading": "Kipimo cha majaribio",
  "Manual weight": "Uzito uliowekwa kwa mkono",
  "This operator-entered name is saved on the landing. Model suggestions never replace it.":
    "Jina hili lililoingizwa na mhudumu huhifadhiwa kwenye rekodi. Mapendekezo ya modeli hayalibadilishi.",
  "Not measured": "Haijapimwa",
  "Gross weight must exceed tare weight.":
    "Uzito ghafi lazima uwe mkubwa kuliko uzito wa chombo tupu.",
  "Gear type": "Aina ya zana",
  "Gear count": "Idadi ya zana",
  Gross: "Ghafi",
  Tare: "Chombo tupu",
  "BMU-assisted fish landings": "Kutua kwa samaki kwa usaidizi wa BMU",
  "My fishing overview": "Muhtasari wangu wa uvuvi",
  "BMU-checked weights and your own sale and trip-cost notes.":
    "Uzito uliokaguliwa na BMU pamoja na rekodi zako za mauzo na gharama za safari.",
  "Recent landings": "Rekodi za hivi karibuni za kutua kwa samaki",
  "My fisher details": "Maelezo yangu ya uvuvi",
  "Your BMU, KeFS and licence details are private notes. They are not official registration or verification.":
    "Maelezo yako ya BMU, KeFS na leseni ni taarifa binafsi. Si usajili wala uthibitisho rasmi.",
  "Edit my fisher details": "Badili maelezo yangu ya uvuvi",
  "My details": "Maelezo yangu",
  "Interactive demo": "Onyesho shirikishi",
  "Skip to main content": "Ruka hadi maudhui makuu",
  Attendant: "Mhudumu",
  Checker: "Mkaguzi",
  "Attendant and checker": "Mhudumu na mkaguzi",
  "Recorded {time}": "Ilirekodiwa {time}",
  Reviewer: "Mhakiki",
  "BMU member number": "Nambari ya mwanachama wa BMU",
  "Before you verify, confirm with the fisher":
    "Kabla ya kuthibitisha, hakikisha na mvuvi",
  "Boat length": "Urefu wa mashua",
  "Boat ownership reference": "Kumbukumbu ya umiliki wa mashua",
  "Boat registration": "Usajili wa mashua",
  "Boat type": "Aina ya mashua",
  "Boat, crew and gear details are right":
    "Maelezo ya mashua, wafanyakazi na zana ni sahihi",
  Catches: "Samaki waliovuliwa",
  "Checked by the BMU": "Imekaguliwa na BMU",
  "Correction waiting for a separate check":
    "Marekebisho yanasubiri ukaguzi wa mtu mwingine",
  Crew: "Wafanyakazi",
  "Download weighing record {number}": "Pakua rekodi ya kupima {number}",
  "Each fish name is right": "Kila jina la samaki ni sahihi",
  "Each weight matches what the scale showed":
    "Kila uzito unalingana na kipimo",
  "Entered after the landing day": "Iliingizwa baada ya siku ya kutua",
  Fisher: "Mvuvi",
  "Fisher phone account": "Akaunti ya simu ya mvuvi",
  "Fisheries Service number": "Nambari ya Huduma ya Uvuvi",
  "Fishing licence number": "Nambari ya leseni ya uvuvi",
  "How it was weighed": "Jinsi ulivyopimwa",
  "Landed on": "Ilitua tarehe",
  "Landing number": "Nambari ya kutua",
  "Landing site": "Kituo cha kutua",
  "Linked; the fisher sees this record":
    "Imeunganishwa; mvuvi anaona rekodi hii",
  "Money marked received": "Pesa zimewekwa kama zimepokelewa",
  "Money marked received on {date}": "Pesa zilipokelewa tarehe {date}",
  "Money received on": "Pesa zilipokelewa tarehe",
  "No sale recorded yet": "Bado hakuna mauzo yaliyorekodiwa",
  "Not linked; served at the station": "Haijaunganishwa; anahudumiwa kituoni",
  "Number not yet issued": "Nambari bado haijatolewa",
  "Participant number": "Nambari ya mshiriki",
  "Practice reading, not a real scale": "Kipimo cha mazoezi, si mizani halisi",
  Sale: "Mauzo",
  "Sale agreed, money not yet received":
    "Mauzo yamekubaliwa, pesa bado hazijapokelewa",
  "Sent back for correction": "Imerudishwa kwa marekebisho",
  "Show details": "Onyesha maelezo",
  "Trip length": "Muda wa safari",
  "Waiting for a BMU checker": "Inasubiri mkaguzi wa BMU",
  "Weight entered by the BMU clerk": "Uzito umeingizwa na karani wa BMU",
  "{count} people": "watu {count}",
  "{hours} hours": "saa {hours}",
  "{value} metres": "mita {value}",
  "Loading fisher details…": "Inapakia maelezo ya mvuvi…",
  "Your BMU and KeFS details": "Maelezo yako ya BMU na KeFS",
  "Profile source: self-reported. No KeFS registry connection is active.":
    "Chanzo cha wasifu: umejiripoti. Hakuna muunganisho wa sajili ya KeFS unaotumika.",
  "BMU name": "Jina la BMU",
  "BMU member reference": "Nambari ya uanachama wa BMU",
  "KeFS fisher reference": "Nambari ya mvuvi ya KeFS",
  "Fishing licence reference": "Nambari ya leseni ya uvuvi",
  "Licence valid until": "Leseni inaisha tarehe",
  "Vessel registration": "Usajili wa chombo",
  "Vessel type": "Aina ya chombo",
  "Vessel length (m)": "Urefu wa chombo (m)",
  "Vessel ownership reference": "Marejeleo ya umiliki wa chombo",
  "Registration reference": "Nambari ya usajili",
  "Crew size": "Idadi ya wafanyakazi",
  "Fishing ground": "Eneo la uvuvi",
  "Duration (hours)": "Muda (saa)",
  "Usual fishing gear": "Zana ya kawaida ya uvuvi",
  "Usual gear count": "Idadi ya zana za kawaida",
  "Save fisher details": "Hifadhi maelezo ya mvuvi",
  "Fisher details saved. Their source remains self-reported until checked by an authorised officer.":
    "Maelezo ya mvuvi yamehifadhiwa. Chanzo kitabaki kuwa taarifa binafsi hadi yakaguliwe na afisa aliyeidhinishwa.",
  "Fisher details could not be saved.":
    "Maelezo ya mvuvi hayakuweza kuhifadhiwa.",
  "Fisher details could not be loaded.":
    "Maelezo ya mvuvi hayakuweza kupakiwa.",
  "My BMU landings and money": "Rekodi zangu za kutua kwa samaki na fedha",
  "Catch weight checked by BMU": "Uzito wa samaki uliokaguliwa na BMU",
  "Costs recorded": "Gharama zilizorekodiwa",
  "Net so far": "Salio hadi sasa",
  "{count} catches still need sale or cost details, so net is not shown for them.":
    "Samaki {count} bado wanahitaji maelezo ya mauzo au gharama, kwa hiyo salio lao halijaonyeshwa.",
  "Save sale and costs": "Hifadhi mauzo na gharama",
  "BMU landing records will appear here when the station links them to your account.":
    "Rekodi za kutua kwa samaki za BMU zitaonekana hapa kituo kitakapounganisha na akaunti yako.",
  "These are your personal records, not an official BMU account or payment receipt. Missing costs are not counted as zero.":
    "Hizi ni rekodi zako binafsi, si hesabu rasmi ya BMU wala risiti ya malipo. Gharama zisizorekodiwa hazihesabiwi kama sifuri.",
  "Not enough data yet": "Bado hakuna data ya kutosha",
  "Showing your most recent 50 landings; financial totals include all linked catches.":
    "Inaonyesha landing zako 50 za hivi karibuni; jumla za fedha zinajumuisha samaki wote waliounganishwa na akaunti yako.",
  "Not sold": "Haijauzwa",
  "Sale agreed, not yet received": "Mauzo yamekubaliwa, malipo hayajapokelewa",
  Gear: "Zana",
  Remove: "Ondoa",
  "Saving…": "Inahifadhi…",
  "Preparing…": "Inatayarisha…",
  Dismiss: "Ondoa",
  "Loading your landing records…": "Inapakia rekodi zako za landing…",
  "Your landing records could not be loaded.":
    "Rekodi zako za landing hazikuweza kupakiwa.",
  "Choose a broad coast area": "Chagua eneo pana la pwani",
  "Mombasa coast": "Pwani ya Mombasa",
  "Kilifi coast": "Pwani ya Kilifi",
  "Kwale coast": "Pwani ya Kwale",
  "Lamu coast": "Pwani ya Lamu",
  "Weather and sea conditions": "Hali ya hewa na bahari",
  "Wind speed": "Kasi ya upepo",

  "Built for Kenya’s coastal fishing communities":
    "Imetengenezwa kwa jamii za wavuvi wa pwani ya Kenya",
  About: "Kuhusu",
  "Illustrative coastal graphic; not field evidence.":
    "Mchoro wa pwani kwa mfano tu; si ushahidi wa uwandani.",
  "Sign in to my Mvuvi workspace": "Ingia kwenye eneo langu la kazi la Mvuvi",
  "A shared station records the fisher, trip and catch weight. The fisher can later check linked landing and sale details.":
    "Kituo cha pamoja hurekodi mvuvi, safari na uzito wa samaki. Baadaye mvuvi anaweza kuangalia rekodi za kutua na mauzo zilizounganishwa.",
  "Mvuvi records support local work; they do not replace KeFS registration, official receipts or field-authority decisions.":
    "Rekodi za Mvuvi husaidia kazi za eneo husika; hazichukui nafasi ya usajili wa KeFS, risiti rasmi au maamuzi ya mamlaka za eneo.",
  "Try again": "Jaribu tena",
  Unavailable: "Haipatikani",

  "Private reports for {email}": "Taarifa za faragha za {email}",
  Unknown: "Haijulikani",
  "date unavailable": "tarehe haipatikani",
  "Loading…": "Inapakia…",
  Other: "Nyingine",
  "Reviewer issue map": "Ramani ya masuala kwa wakaguzi",
  "Issue data refreshes every 5 minutes while this map is visible.":
    "Data ya masuala huonyeshwa upya kila dakika 5 ramani hii inapoonekana.",
  "Last checked at {time} EAT": "Ilipoangaliwa mwisho: saa {time} EAT",
  "Issue data has not been checked yet.": "Data ya masuala bado haijaangaliwa.",
  "A new hotspot cell now meets the reporting threshold.":
    "Seli mpya ya hotspot inafikia kiwango cha taarifa.",
  "New hotspot cells now meet the reporting threshold ({count}).":
    "Seli mpya za hotspot zinafikia kiwango cha taarifa ({count}).",
  "This notice is in-app only and is not a safety alert.":
    "Taarifa hii inaonekana ndani ya programu pekee; si tahadhari ya usalama.",
  "It marks submitted reports or observations, not a confirmed incident.":
    "Inaashiria ripoti au maoni yaliyowasilishwa, si tukio lililothibitishwa.",
  "Environmental context": "Muktadha wa mazingira",
  "Latest coastal forecast by broad area":
    "Utabiri wa hivi karibuni kwa maeneo makubwa ya pwani",
  "Map markers are approximate broad-area anchors, not landing sites or sensor locations.":
    "Alama za ramani zinaonyesha maeneo mapana kwa makadirio; si sehemu za kutua wala maeneo ya vitambuzi.",
  "Wave forecasts use ECMWF WAM and weather forecasts use ECMWF IFS via Open-Meteo. These short-range model values are context only, not measurements, climate trends, or safety guidance.":
    "Utabiri wa mawimbi hutumia ECMWF WAM na utabiri wa hali ya hewa ECMWF IFS kupitia Open-Meteo. Thamani hizi za muda mfupi ni muktadha tu, si vipimo, mwenendo wa hali ya hewa, wala mwongozo wa usalama.",
  waves: "mawimbi",
  wind: "upepo",
  "Valid at {time} EAT": "Utabiri unahusu saa {time} EAT",
  "Forecast checked at {time} EAT": "Utabiri uliangaliwa saa {time} EAT",
  "Refresh failed; the displayed forecast may be stale.":
    "Usasishaji umeshindwa; utabiri unaoonyeshwa unaweza kuwa wa zamani.",
  "Forecast refreshes every 30 minutes while this map is visible.":
    "Utabiri huonyeshwa upya kila dakika 30 ramani hii inapoonekana.",
  "ECMWF WAM wave model": "Mfumo wa mawimbi wa ECMWF WAM",
  "ECMWF IFS weather model": "Mfumo wa hali ya hewa wa ECMWF IFS",
  "Official KMD marine guidance": "Mwongozo rasmi wa bahari wa KMD",
  "Satellite imagery and climate datasets are not connected. No imagery is shown until an approved Google Earth Engine project and source are available.":
    "Picha za satelaiti na seti za data za hali ya hewa hazijaunganishwa. Hakuna picha itakayoonyeshwa hadi mradi na chanzo cha Google Earth Engine viidhinishwe.",
  "The map loads Stadia basemap tiles; the provider receives your IP address and viewed area. Only thresholded aggregate cells are placed on the map; no report payload is sent to the tile provider.":
    "Ramani hupakia vigae vya msingi kutoka Stadia; mtoa huduma hupokea anwani yako ya IP na eneo unaloangalia. Seli za muhtasari zilizochujwa pekee ndizo zinazoonyeshwa; taarifa za ripoti hazitumwi kwa mtoa huduma wa vigae.",
  "Reviewer workspace": "Sehemu ya wakaguzi",
  "Reviewer aggregation map": "Ramani ya muhtasari wa mkaguzi",
  "Eligible aggregated cells": "Seli za muhtasari zinazostahili",
  "Explore coarse monthly aggregates of environmental observations submitted by fishers. These observations are not verified.":
    "Chunguza muhtasari wa kila mwezi wa maoni ya mazingira yaliyowasilishwa na wavuvi. Maoni haya hayajathibitishwa.",
  "Map date range": "Kipindi cha tarehe za ramani",
  "From month": "Kuanzia mwezi",
  "To month": "Hadi mwezi",
  "Loading issue map…": "Inapakia ramani ya masuala…",
  "Load issues": "Pakia masuala",
  "Refresh issue data": "Onyesha upya data ya masuala",
  "All available months": "Miezi yote inayopatikana",
  "Only 1 km cells with at least 5 distinct reporters per month and issue layer are returned. Smaller groups are suppressed. Exact coordinates, reporter identities, photos, and descriptions are not sent to this map.":
    "Ni seli za kilomita 1 pekee zenye angalau watoa taarifa 5 tofauti kwa mwezi na aina ya suala zinazoonyeshwa. Makundi madogo yanafichwa. Viwianishi sahihi, utambulisho, picha na maelezo havitumwi kwenye ramani hii.",
  "No eligible issue cells in this period. Suppressed cells are omitted for privacy.":
    "Hakuna seli za masuala zinazostahili katika kipindi hiki. Seli zilizofichwa kwa faragha hazionyeshwi.",
  "No eligible cells for this month and issue layer.":
    "Hakuna seli zinazostahili kwa mwezi na aina hii ya suala.",
  "Calendar month": "Mwezi wa kalenda",
  "Issue layer": "Aina ya suala",
  "All issue layers": "Aina zote za masuala",
  "Could not load the reviewer issue map. Please try again.":
    "Ramani ya masuala ya mkaguzi haikupakiwa. Tafadhali jaribu tena.",
  "Map tiles are unavailable. Use the aggregated cell list below.":
    "Vigae vya ramani havipatikani. Tumia orodha ya seli za muhtasari hapa chini.",
  "Reporter pollution observations": "Maoni ya uchafuzi yaliyowasilishwa",
  "Reporter hazard observations": "Maoni ya hatari yaliyowasilishwa",
  "Reporter species sightings": "Maono ya spishi yaliyowasilishwa",
  "Other reporter observations": "Maoni mengine yaliyowasilishwa",
  reports: "ripoti",
  reporters: "watoa taarifa",
  Cell: "Seli",
  "Selected issue cell": "Seli ya suala iliyochaguliwa",
  "Selected cell summary": "Muhtasari wa seli iliyochaguliwa",
  "Grid cell": "Seli ya gridi",
  "Choose an eligible cell to inspect its aggregate.":
    "Chagua seli inayostahili ili kuona muhtasari wake.",
  "For account access, ask the Mvuvi team for assistance.":
    "Kwa ufikiaji wa akaunti, omba msaada kutoka kwa timu ya Mvuvi.",
  "Ask the Mvuvi team for assistance with a correction.":
    "Omba msaada wa timu ya Mvuvi kufanya marekebisho.",
  "Help with your records": "Msaada kuhusu rekodi zako",
  "Export nonfinancial site summary": "Pakua muhtasari wa kituo usio wa fedha",
  "Choose up to 366 days. Export separates record status, species and weight source; it does not include fisher finances or send data externally.":
    "Chagua hadi siku 366. Muhtasari unatenganisha hali ya rekodi, spishi na chanzo cha uzito; haujumuishi fedha za mvuvi wala kutuma data nje.",
  "From date": "Kuanzia tarehe",
  "To date": "Hadi tarehe",
  "Download CSV": "Pakua CSV",
  "The summary could not be exported. Check the dates, use a shorter range, and try again.":
    "Muhtasari haukuweza kupakuliwa. Angalia tarehe, tumia kipindi kifupi na ujaribu tena.",
  "Download nonfinancial weighing record (JSON)":
    "Pakua rekodi ya uzito isiyo ya fedha (JSON)",
  "Species suggestions — not the landing species":
    "Mapendekezo ya spishi — si spishi iliyo kwenye rekodi",
  "Species recorded on landing": "Spishi iliyoandikwa kwenye rekodi",
  "Suggestions and human selections below are context only; they do not replace this recorded species.":
    "Mapendekezo na chaguo za binadamu hapa chini ni muktadha tu; hazibadilishi spishi iliyoandikwa kwenye rekodi.",
  "Human selection (context only)": "Chaguo la binadamu (muktadha tu)",
  "Use one clear fish image. Suggestions are uncalibrated and not verified species decisions; the sample image is not retained.":
    "Tumia picha moja iliyo wazi ya samaki. Mapendekezo hayajapimwa kama uwezekano na si uthibitisho wa spishi; picha ya sampuli haihifadhiwi.",
  "A selection is recorded as model context; it does not change the saved species or verify this landing.":
    "Chaguo linarekodiwa kama muktadha wa modeli; halibadilishi spishi iliyohifadhiwa wala kuthibitisha rekodi hii.",
  "Species assistance is unavailable or could not be saved. Manual station work can continue.":
    "Msaada wa spishi haupatikani au haukuhifadhiwa. Kazi ya kituoni inaweza kuendelea kwa mkono.",
  "Choose one fish photo": "Chagua picha moja ya samaki",
  "Analyse fish image": "Changanua picha ya samaki",
  "Uncalibrated ranking score": "Alama ya mpangilio isiyorekebishwa",
  "Enter another name": "Ingiza jina jingine",
  "Save human selection": "Hifadhi chaguo la binadamu",
  Source: "Chanzo",
  "Your fisher details could not be loaded.":
    "Taarifa zako za mvuvi hazikuweza kupakiwa.",
  "Open a linked landing to save a generic assistance request. Assisted finance updates are not yet available; no message is sent.":
    "Fungua rekodi iliyounganishwa kuhifadhi ombi la jumla la msaada. Masasisho ya fedha kwa kusaidiwa bado hayapatikani; hakuna ujumbe unaotumwa.",
  "Request assistance with this landing": "Omba msaada kuhusu rekodi hii",
  "Request saved": "Ombi limehifadhiwa",
  "This saves a generic request for an authorised site coordinator. It does not send a message or change a record.":
    "Hii huhifadhi ombi la jumla kwa mratibu wa kituo aliyeidhinishwa. Haitumi ujumbe wala kubadilisha rekodi.",
  "The request could not be confirmed. Try again, or ask Mvuvi directly.":
    "Ombi halikuweza kuthibitishwa. Jaribu tena, au omba msaada moja kwa moja kwa Mvuvi.",
  "Request saved; external contact has not been sent.":
    "Ombi limehifadhiwa; hakuna ujumbe uliotumwa nje.",
  "Assistance requests": "Maombi ya msaada",
  "Generic site requests only. No financial details are shared and no message has been sent.":
    "Maombi ya jumla ya kituo pekee. Hakuna taarifa za fedha zinazoshirikiwa wala ujumbe uliotumwa.",
  "Assistance requests could not be loaded.":
    "Maombi ya msaada hayakuweza kupakiwa.",
  "No assistance requests at this site.":
    "Hakuna maombi ya msaada katika kituo hiki.",
  "Stored references are informational and are not official verification. Ask Mvuvi for help with corrections.":
    "Marejeo yaliyohifadhiwa ni taarifa tu na si uthibitisho rasmi. Omba msaada wa Mvuvi kwa marekebisho.",
  "See landing records linked to you and your private financial information. Ask Mvuvi for help with changes.":
    "Angalia rekodi za samaki uliotua na taarifa zako binafsi za fedha. Omba msaada wa Mvuvi kwa mabadiliko.",
  Received: "Imepokelewa",
  "Sale amount": "Kiasi cha mauzo",
  "Mvuvi-operated coastal service": "Huduma ya pwani inayoendeshwa na Mvuvi",
  "Assisted landing and separate checking":
    "Kurekodi samaki kwa kusaidiwa na ukaguzi tofauti",
  "Tides unavailable: no verified tide source is connected.":
    "Taarifa za maji kujaa na kupwa hazipatikani: hakuna chanzo kilichothibitishwa kilichounganishwa.",
  "Some forecast data is unavailable for this area.":
    "Baadhi ya data za utabiri hazipatikani kwa eneo hili.",
  "Forecast valid: {time}": "Utabiri unatumika: {time}",
  "Forecasts do not guarantee safe conditions.":
    "Utabiri hauhakikishi hali salama.",
  "This forecast may be stale. Refresh before relying on it.":
    "Utabiri huu unaweza kuwa umepitwa na wakati. Sasisha kabla ya kuutegemea.",
  "Fisher account snapshot": "Muhtasari wa akaunti ya mvuvi",
  "Example landing": "Mfano wa rekodi ya samaki waliotua",
  "Map layers": "Tabaka za ramani",
  "Privacy-thresholded report cells": "Seli za ripoti zilizochujwa kwa faragha",
  "Broad-area forecast markers": "Alama za utabiri wa maeneo mapana",
  "Satellite imagery — not connected": "Picha za satelaiti — hazijaunganishwa",
  "Satellite imagery needs an approved Google Earth Engine project and source, or a separately approved imagery provider. No satellite scenes are shown or substituted here.":
    "Picha za satelaiti zinahitaji mradi/chanzo cha Google Earth Engine kilichoidhinishwa, au mtoa picha aliyeidhinishwa kando. Hakuna picha ya satelaiti inayoonyeshwa au kubadilishwa hapa.",
  "{reference} updated: {status}.": "{reference} imesasishwa: {status}.",
  "Participant saved. Account link status is shown explicitly; membership and licence remain unverified.":
    "Mshiriki amehifadhiwa. Hali ya muunganisho wa akaunti inaonyeshwa; uanachama na leseni bado havijathibitishwa.",
  "Correction awaiting check": "Marekebisho yanasubiri ukaguzi",
  "Checked and verified": "Imekaguliwa na kuthibitishwa",
  "Corrected and resubmitted": "Imerekebishwa na kuwasilishwa tena",
  "Correction requested": "Marekebisho yameombwa",
  "Correction approved and checked": "Marekebisho yameidhinishwa na kukaguliwa",
  "Correction rejected; original kept":
    "Marekebisho yamekataliwa; ya awali yamehifadhiwa",
  "Checked — weight verified": "Imekaguliwa — uzito umethibitishwa",
  "Returned for correction": "Imerejeshwa ili irekebishwe",
  "Correction decision recorded": "Uamuzi wa marekebisho umehifadhiwa",
  "Checking action could not be saved.":
    "Hatua ya ukaguzi haikuweza kuhifadhiwa.",
  "{reference} was resubmitted. A separate checker acts next.":
    "{reference} imewasilishwa tena. Mkaguzi tofauti atafuata.",
  "Correction for {reference} was saved. The original checked values remain active until a separate checker decides.":
    "Marekebisho ya {reference} yamehifadhiwa. Thamani zilizokaguliwa zitaendelea kutumika hadi mkaguzi tofauti aamue.",
  "{reference} saved on the server and added to Needs checking.":
    "{reference} imehifadhiwa kwenye seva na kuwekwa kwenye Inahitaji kukaguliwa.",
  "Needs checking": "Inahitaji kukaguliwa",
  "A separate checker should verify or return each entry with a reason. Corrections after verification also return here.":
    "Mkaguzi tofauti athibitishe au arejeshe kila rekodi akiwa na sababu. Marekebisho ya rekodi zilizothibitishwa pia hurudi hapa.",
  "No records are waiting for a checker.": "Hakuna rekodi inayosubiri mkaguzi.",
  "A Mvuvi account email is optional. Leave it blank for assisted service; the unlinked landing remains site-only and cannot appear in another fisher’s account.":
    "Barua pepe ya akaunti ya Mvuvi si lazima. Iache wazi kwa huduma ya kusaidiwa; rekodi isiyounganishwa hubaki kwenye kituo na haitaonekana kwenye akaunti ya mvuvi mwingine.",
  "Checker’s reason": "Sababu ya mkaguzi",
  "Proposed correction — original checked values remain active":
    "Marekebisho yaliyopendekezwa — thamani za awali zilizokaguliwa bado zinatumika",
  "Attendant’s reason": "Sababu ya mhudumu",
  "Change and checking history": "Historia ya mabadiliko na ukaguzi",
  "Saved version": "Toleo lililohifadhiwa",
  "Submitted version": "Toleo lililowasilishwa",
  "Return reason (required only when returning)":
    "Sababu ya kurejesha (inahitajika ukirejesha)",
  "Return for correction": "Rejesha ili irekebishwe",
  "Checker note (required to reject)":
    "Maelezo ya mkaguzi (yanahitajika kukataa)",
  "Approve correction and verify": "Idhinisha marekebisho na uthibitishe",
  "Reject correction; keep original": "Kataa marekebisho; hifadhi ya awali",
  "A different authorised checker must verify or return this landing with a reason.":
    "Mkaguzi mwingine aliyeidhinishwa athibitishe au arejeshe rekodi hii akiwa na sababu.",
  "Correct and resubmit": "Rekebisha na uwasilishe tena",
  "Request a correction": "Omba marekebisho",
  "Choose a participant before continuing.":
    "Chagua mshiriki kabla ya kuendelea.",
  "Check each species name and weight. Your entered values are still here.":
    "Kagua jina la kila aina na uzito. Ulichoweka bado kipo hapa.",
  "Explain what needs correcting in at least four characters.":
    "Eleza kinachohitaji kurekebishwa kwa angalau herufi nne.",
  "The landing was not confirmed as saved.":
    "Kuhifadhi rekodi ya kutua hakujathibitishwa.",
  "Saved landing": "Rekodi ya kutua iliyohifadhiwa",
  "Connection lost before confirmation. Your entry is held here; retry the same save to safely check whether the server stored it.":
    "Muunganisho umekatika kabla ya uthibitisho. Ulichoweka kimehifadhiwa hapa; jaribu tena uhifadhi huohuo ili kuthibitisha kwa usalama kama seva iliupokea.",
  "Correct and resubmit landing":
    "Rekebisha na uwasilishe tena rekodi ya kutua",
  "Request a correction to checked landing":
    "Omba marekebisho ya rekodi iliyokaguliwa",
  "The existing entry stays unchanged until a separate checker reviews your correction.":
    "Rekodi iliyopo haitabadilika hadi mkaguzi tofauti akague marekebisho yako.",
  Trip: "Safari ya uvuvi",
  "Choose participant": "Chagua mshiriki",
  "Linked to a fisher account": "Imeunganishwa na akaunti ya mvuvi",
  "Assisted service — no fisher account link":
    "Huduma ya kusaidiwa — hakuna muunganisho wa akaunti ya mvuvi",
  "Only this linked fisher account can see this participant’s landing records.":
    "Akaunti hii ya mvuvi iliyounganishwa pekee ndiyo inayoweza kuona rekodi za kutua za mshiriki huyu.",
  "This participant can receive assisted service. These records will not appear in another fisher’s account.":
    "Mshiriki huyu anaweza kuhudumiwa kwa kusaidiwa. Rekodi hizi hazitaonekana kwenye akaunti ya mvuvi mwingine.",
  "BMU membership and licence details are recorded as supplied, not officially verified.":
    "Maelezo ya uanachama wa BMU na leseni yameandikwa kama yalivyotolewa, hayajathibitishwa rasmi.",
  "Leave unknown trip details blank; do not enter zero unless zero was measured or reported.":
    "Acha maelezo ya safari yasiyojulikana wazi; usiweke sifuri isipokuwa sifuri ilipimwa au kuripotiwa.",
  unknown: "haijulikani",
  "Why does this record need correction?":
    "Kwa nini rekodi hii inahitaji kurekebishwa?",
  "The checked values remain active until a separate checker approves. This correction is a manual entry, not a new scale reading. The old source and version stay in history.":
    "Thamani zilizokaguliwa zitaendelea kutumika hadi mkaguzi tofauti aidhinishe. Marekebisho haya ni ingizo la mkono, si usomaji mpya wa mizani. Chanzo na toleo la awali vitabaki kwenye historia.",
  "Not yet confirmed by server. Do not change this draft; retry the same save safely.":
    "Bado seva haijathibitisha. Usibadilishe rasimu hii; jaribu tena kuihifadhi kwa usalama.",
  "Cancel correction": "Ghairi marekebisho",
  "Retry same save": "Jaribu kuhifadhi tena",
  "Resubmit for checking": "Wasilisha tena ikaguliwe",
  "Submit correction for checking": "Wasilisha marekebisho yakaguliwe",
  "Money you marked received": "Pesa ulizoweka kuwa zimepokelewa",
  "This total uses your own sale and cost entries; Mvuvi has not independently confirmed payment. Net appears only when you mark money received and mark all costs entered.":
    "Jumla hii hutumia taarifa zako za mauzo na gharama; Mvuvi haijathibitisha malipo kwa kujitegemea. Salio huonyeshwa tu ukisema umepokea pesa na umeingiza gharama zote.",
  kg: "kg",
};

export type MessageKey = keyof typeof englishMessages;

export const localeMessages = {
  en: englishMessages,
  sw: swahiliMessages,
} satisfies Record<Locale, Record<MessageKey, string>>;

export function translate(
  locale: Locale,
  message: MessageKey,
  values?: Record<string, string | number>,
): string {
  let translated: string = localeMessages[locale][message];
  if (values) {
    for (const [key, value] of Object.entries(values)) {
      translated = translated.replaceAll(`{${key}}`, String(value));
    }
  }
  return translated;
}

export function translateKnownOrFallback(
  locale: Locale,
  message: string,
  fallback: MessageKey,
): string {
  if (Object.hasOwn(englishMessages, message)) {
    return translate(locale, message as MessageKey);
  }
  return translate(locale, fallback);
}
