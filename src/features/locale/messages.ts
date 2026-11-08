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
import {
  droneEnglish,
  droneSwahili,
} from "@/features/environment/drone-messages";

export type Locale = "en" | "sw";

const englishMessages = {
  ...reviewEnglish,
  ...tripEnglish,
  ...bmuEnglish,
  ...zoneAlertEnglish,
  ...analyticsEnglish,
  ...droneEnglish,
  "Open map": "Open map",
  "Close map": "Close map",
  "Loading map…": "Loading map…",
  "Observation location map": "Observation location map",
  "Opening the map shares your IP address and viewed map area with Stadia Maps. No photos, account details, report IDs, or descriptions are sent. Manual coordinates and GPS remain available without opening the map.":
    "Opening the map shares your IP address and viewed map area with Stadia Maps. No photos, account details, report IDs, or descriptions are sent. Manual coordinates and GPS remain available without opening the map.",
  "The map is unavailable. Check your connection or enter coordinates manually. GPS is still available.":
    "The map is unavailable. Check your connection or enter coordinates manually. GPS is still available.",
  "Click the map to choose a location, or use the latitude and longitude fields below with your keyboard. Confirm the coordinates before submitting.":
    "Click the map to choose a location, or use the latitude and longitude fields below with your keyboard. Confirm the coordinates before submitting.",
  "Select language": "Select language",
  Language: "Language",
  "Mvuvi account": "Mvuvi account",
  "Mvuvi reporter": "Mvuvi reporter",
  "Please wait…": "Please wait…",
  "Mvuvi home": "Mvuvi home",
  "Already registered?": "Already registered?",
  "Sign in": "Sign in",
  "New to Mvuvi?": "New to Mvuvi?",
  "Create an account": "Create an account",
  "Forgot password?": "Forgot password?",
  "Back to sign in": "Back to sign in",
  "Request another reset link": "Request another reset link",
  "Continue to sign in": "Continue to sign in",
  "Your password has been changed. Sign in with your new password.":
    "Your password has been changed. Sign in with your new password.",
  "That reset link may have expired. You can request another one below.":
    "That reset link may have expired. You can request another one below.",
  "Check your inbox": "Check your inbox",
  "Verify your email": "Verify your email",
  "Open the one-time link sent to your email address. Once verified, come back here to sign in to your reporter account.":
    "Open the one-time link sent to your email address. Once verified, come back here to sign in to your reporter account.",
  "Join Mvuvi": "Join Mvuvi",
  "Create an account to keep your community reports linked to you.":
    "Create an account to keep your community reports linked to you.",
  "Create reporter account": "Create reporter account",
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
  "Use 8–128 characters.": "Use 8–128 characters.",
  "Enter your name and a valid email address. Passwords must be 8–128 characters.":
    "Enter your name and a valid email address. Passwords must be 8–128 characters.",
  "We could not create the account. Check your details and try again.":
    "We could not create the account. Check your details and try again.",
  "If this email can be registered, a verification link is on its way. Open it to activate your reporter account, then sign in.":
    "If this email can be registered, a verification link is on its way. Open it to activate your reporter account, then sign in.",
  "We could not create the account. Check your connection and try again.":
    "We could not create the account. Check your connection and try again.",
  "Create your personal Mvuvi account. BMU and environmental staff access must be assigned separately.":
    "Create your personal Mvuvi account. BMU and environmental staff access must be assigned separately.",
  "Create Mvuvi account": "Create Mvuvi account",
  "If this email can be registered, a verification link is on its way. Open it to activate your Mvuvi account, then sign in. BMU or environmental staff access is assigned separately.":
    "If this email can be registered, a verification link is on its way. Open it to activate your Mvuvi account, then sign in. BMU or environmental staff access is assigned separately.",
  "Sign in to open your fishing, BMU or coastal-waste workspace.":
    "Sign in to open your fishing, BMU or coastal-waste workspace.",
  "Choose a new password for your Mvuvi account.":
    "Choose a new password for your Mvuvi account.",
  "Open the one-time link sent to your email address. Once verified, come back here to sign in to Mvuvi.":
    "Open the one-time link sent to your email address. Once verified, come back here to sign in to Mvuvi.",
  "Welcome back": "Welcome back",
  "Sign in to continue to your private reporter space.":
    "Sign in to continue to your private reporter space.",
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
  "Enter matching passwords between 8 and 128 characters long.":
    "Enter matching passwords between 8 and 128 characters long.",
  "This reset link is invalid or expired. Request a new one.":
    "This reset link is invalid or expired. Request a new one.",
  "Choose a new password for your reporter account.":
    "Choose a new password for your reporter account.",
  "Save new password": "Save new password",
  "Choose a new password": "Choose a new password",
  "New password": "New password",
  "Confirm new password": "Confirm new password",
  "We could not change the password. Check your connection and try again.":
    "We could not change the password. Check your connection and try again.",
  "Your private reports": "Your private reports",
  "Private reports for": "Private reports for",
  "Reporter navigation": "Reporter navigation",
  "Primary navigation": "Primary navigation",
  More: "More",
  Report: "Report",
  Observe: "Observe",
  Catch: "Catch",
  "Close navigation": "Close navigation",
  "Open navigation": "Open navigation",
  Reports: "Reports",
  Home: "Home",
  "View your report history": "View your report history",
  "Offline workspace": "Offline workspace",
  "Fish species demo": "Fish species demo",
  "Two-model demo": "Two-model demo",
  "Prototype demos": "Prototype demos",
  "Open waste report form": "Open waste report form",
  "The photo and model results are not carried over; select the photo again and submit it separately.":
    "The photo and model results are not carried over; select the photo again and submit it separately.",
  "If you independently confirm the sighting, you can record it as a private field observation. This demo does not transfer its suggestion.":
    "If you independently confirm the sighting, you can record it as a private field observation. This demo does not transfer its suggestion.",
  "Open field observations": "Open field observations",
  "Local model demo": "Local model demo",
  "Two-model photo demo": "Two-model photo demo",
  "Send one selected photo to the waste and fish models independently.":
    "Send one selected photo to the waste and fish models independently.",
  "Photo for both models": "Photo for both models",
  "Demo limits": "Demo limits",
  "Waste output is an AI suggestion, not a verified finding. The fish model classifies the whole image; it does not locate individual fish and is not validated for schools or mixed catches.":
    "Waste output is an AI suggestion, not a verified finding. The fish model classifies the whole image; it does not locate individual fish and is not validated for schools or mixed catches.",
  "This demo does not create a report or save the photo or results. Use the waste-report flow to submit an observation for human review.":
    "This demo does not create a report or save the photo or results. Use the waste-report flow to submit an observation for human review.",
  "This demo does not create a report or save the photo or results.":
    "This demo does not create a report or save the photo or results.",
  "Selected photo preview": "Selected photo preview",
  "Running both models…": "Running both models…",
  "Run both model suggestions": "Run both model suggestions",
  "Independent model results": "Independent model results",
  "Waste-model suggestion": "Waste-model suggestion",
  "Fish-species suggestion": "Fish-species suggestion",
  "Both models could not process this photo.":
    "Both models could not process this photo.",
  "The model services returned an invalid response.":
    "The model services returned an invalid response.",
  "This model did not return a result.": "This model did not return a result.",
  "Ranking scores are uncalibrated and are not probabilities.":
    "Ranking scores are uncalibrated and are not probabilities.",
  "Request reference": "Request reference",
  "{count} waste region(s) suggested": "{count} waste region(s) suggested",
  "regions: {count}": "regions: {count}",
  "model score": "model score",
  "Hackathon demo": "Hackathon demo",
  "Fish species suggestions": "Fish species suggestions",
  "Use one clear photo with a single visible fish. The model returns up to three candidate species.":
    "Use one clear photo with a single visible fish. The model returns up to three candidate species.",
  "Fish photo": "Fish photo",
  "The photo is sent to the local demo model for this request and is not saved as a Mvuvi report.":
    "The photo is sent to the local demo model for this request and is not saved as a Mvuvi report.",
  "Selected fish photo preview": "Selected fish photo preview",
  "Checking the fish photo…": "Checking the fish photo…",
  "Suggest species": "Suggest species",
  "The fish photo could not be classified. Try again.":
    "The fish photo could not be classified. Try again.",
  "The fish-species service returned an invalid response.":
    "The fish-species service returned an invalid response.",
  "Candidate species — confirm before relying on the result":
    "Candidate species — confirm before relying on the result",
  "ranking score": "ranking score",
  "No reference profile is available for this label.":
    "No reference profile is available for this label.",
  "Kiswahili names recorded in source": "Kiswahili names recorded in source",
  "No Kiswahili name is recorded in these references.":
    "No Kiswahili name is recorded in these references.",
  "Species facts and sources": "Species facts and sources",
  Family: "Family",
  "Habitat and depth": "Habitat and depth",
  "Recorded range summary": "Recorded range summary",
  "Maximum recorded length": "Maximum recorded length",
  "total length": "total length",
  "fork length": "fork length",
  "standard length": "standard length",
  "Names are source-listed for Kenya or Tanzania, not validated by Mombasa landing-site communities; a local name can be shared by different species. Source facts are in English, and maximum lengths are reported records, not typical catch sizes.":
    "Names are source-listed for Kenya or Tanzania, not validated by Mombasa landing-site communities; a local name can be shared by different species. Source facts are in English, and maximum lengths are reported records, not typical catch sizes.",
  "FishBase species record": "FishBase species record",
  "iNaturalist common-name record": "iNaturalist common-name record",
  "Reference data snapshot": "Reference data snapshot",
  "Scores are uncalibrated ranking scores, not probabilities. This demo is not validated for schools, mixed catches, or fish outside its trained classes.":
    "Scores are uncalibrated ranking scores, not probabilities. This demo is not validated for schools, mixed catches, or fish outside its trained classes.",
  "New report": "New report",
  "Sign out": "Sign out",
  "Signing out…": "Signing out…",
  "Your account changed in another tab. Refresh this page before signing out; no drafts were removed.":
    "Your account changed in another tab. Refresh this page before signing out; no drafts were removed.",
  "Could not check local drafts. Sign-out is paused so unsent work is not removed unexpectedly.":
    "Could not check local drafts. Sign-out is paused so unsent work is not removed unexpectedly.",
  "Your drafts were discarded, but sign-out failed. Your session is still active.":
    "Your drafts were discarded, but sign-out failed. Your session is still active.",
  "Sign-out failed. Check your connection and try again.":
    "Sign-out failed. Check your connection and try again.",
  "Your drafts may have been discarded, but sign-out could not finish. Check your connection.":
    "Your drafts may have been discarded, but sign-out could not finish. Check your connection.",
  "Unsent local drafts": "Unsent local drafts",
  "You have {count} unsent draft(s) on this device. Cancel keeps your session and drafts. Confirmed discard deletes only this account’s drafts before signing out.":
    "You have {count} unsent draft(s) on this device. Cancel keeps your session and drafts. Confirmed discard deletes only this account’s drafts before signing out.",
  Cancel: "Cancel",
  "Discard drafts and sign out": "Discard drafts and sign out",
  "Concept preview": "Concept preview",
  "Blue Economy sandbox": "Blue Economy sandbox",
  "Explore the Blue Economy sandbox": "Explore the Blue Economy sandbox",
  "See what the prototype supports today and what needs an approved future integration.":
    "See what the prototype supports today and what needs an approved future integration.",
  "Sandbox boundary": "Sandbox boundary",
  "This preview shows capability status only. It contains no live forecast, simulated incident, community metric, or partner dispatch. Do not use it for safety or response decisions.":
    "This preview shows capability status only. It contains no live forecast, simulated incident, community metric, or partner dispatch. Do not use it for safety or response decisions.",
  "Connected prototype workflows": "Connected prototype workflows",
  "These links open the existing authenticated app workflows. Available in the prototype does not mean hosted or production accepted.":
    "These links open the existing authenticated app workflows. Available in the prototype does not mean hosted or production accepted.",
  "Future integration points": "Future integration points",
  "These are reserved product capabilities, not active feeds or services.":
    "These are reserved product capabilities, not active feeds or services.",
  "Concept workflow": "Concept workflow",
  "Available in prototype": "Available in prototype",
  "Beta suggestion": "Beta suggestion",
  "Demo only": "Demo only",
  "Reviewer-only": "Reviewer-only",
  "Not connected": "Not connected",
  "Waste reporting": "Waste reporting",
  "Submit a private waste photo report and follow its AI suggestion separately from human review.":
    "Submit a private waste photo report and follow its AI suggestion separately from human review.",
  "Environmental observations": "Environmental observations",
  "Privately record pollution, a species sighting, a hazard, or another observation.":
    "Privately record pollution, a species sighting, a hazard, or another observation.",
  "Catch and sales records": "Catch and sales records",
  "Keep optional personal records. Analysis and market-price feeds are not connected.":
    "Keep optional personal records. Analysis and market-price feeds are not connected.",
  "Try a separate whole-image demo. It is not validated for schools or mixed catches.":
    "Try a separate whole-image demo. It is not validated for schools or mixed catches.",
  "Same-photo model demo": "Same-photo model demo",
  "Compare separate waste and fish suggestions. The photo and results are not saved.":
    "Compare separate waste and fish suggestions. The photo and results are not saved.",
  "Illustrative only: rewards are not earned, funded, or redeemable.":
    "Illustrative only: rewards are not earned, funded, or redeemable.",
  "Illustrative only: rewards are not earned, funded, redeemable, or linked to fishing volume.":
    "Illustrative only: rewards are not earned, funded, redeemable, or linked to fishing volume.",
  "Open observations": "Open observations",
  "Open catch log": "Open catch log",
  "Open species demo": "Open species demo",
  "Open two-model demo": "Open two-model demo",
  "Open rewards demo": "Open rewards demo",
  "Weather and marine safety": "Weather and marine safety",
  "No live marine forecast or safety alert is connected. Check official local guidance before going out.":
    "No live marine forecast or safety alert is connected. Check official local guidance before going out.",
  "Environmental GIS and hotspots": "Environmental GIS and hotspots",
  "An authorized-reviewer issue map is separate; reporter-facing environmental trends and hotspots are not available.":
    "An authorized-reviewer issue map is separate; reporter-facing environmental trends and hotspots are not available.",
  "Fisheries trends and resource signals":
    "Fisheries trends and resource signals",
  "Catch records are not yet effort-normalized or aggregated. The prototype makes no overfishing determination.":
    "Catch records are not yet effort-normalized or aggregated. The prototype makes no overfishing determination.",
  "Institutional partner response": "Institutional partner response",
  "No partner routing, assignment, notification, cleanup, or incident-resolution workflow is connected.":
    "No partner routing, assignment, notification, cleanup, or incident-resolution workflow is connected.",
  "No county/agency/NGO partner routing, assignment, notification, cleanup, or incident-resolution workflow is connected.":
    "No county/agency/NGO partner routing, assignment, notification, cleanup, or incident-resolution workflow is connected.",
  "Satellite and IoT context": "Satellite and IoT context",
  "No satellite, Earth Engine, weather API, or IoT feed is connected to this prototype.":
    "No satellite, Earth Engine, weather API, or IoT feed is connected to this prototype.",
  "Synthetic workflow walkthrough": "Synthetic workflow walkthrough",
  "This is a local UI simulation only. It sends no requests, creates no records, uses no real location or weather data, and does not contact a partner.":
    "This is a local UI simulation only. It sends no requests, creates no records, uses no real location or weather data, and does not contact a partner.",
  "Step {current} of {total}": "Step {current} of {total}",
  "Previous stage": "Previous stage",
  "Next stage": "Next stage",
  "Reset walkthrough": "Reset walkthrough",
  "Concept workflow stages": "Concept workflow stages",
  "Report an observation": "Report an observation",
  "Private reporter routes accept waste reports and field observations.":
    "Private reporter routes accept waste reports and field observations.",
  "AI classification suggestion": "AI classification suggestion",
  "Waste inference is asynchronous; the separate fish photo tools are demos.":
    "Waste inference is asynchronous; the separate fish photo tools are demos.",
  "Location and pattern assessment": "Location and pattern assessment",
  "No reporter-facing GIS correlation or public hotspot is available.":
    "No reporter-facing GIS correlation or public hotspot is available.",
  "Authorized reviewers make separate auditable decisions; verification is not resolution.":
    "Authorized reviewers make separate auditable decisions; verification is not resolution.",
  "Potential partner response": "Potential partner response",
  "Future partner handoff needs approved organizations, permissions, and response states.":
    "Future partner handoff needs approved organizations, permissions, and response states.",
  "Location analysis": "Location analysis",
  "Private aggregation and environmental correlation rules are not connected.":
    "Private aggregation and environmental correlation rules are not connected.",
  "Severity and trend assessment": "Severity and trend assessment",
  "No automated severity assessment or effort-normalized trend analysis is available.":
    "No automated severity assessment or effort-normalized trend analysis is available.",
  "Hotspot detection": "Hotspot detection",
  "Only a separate authorized-reviewer issue map exists; it is not a public hotspot feed.":
    "Only a separate authorized-reviewer issue map exists; it is not a public hotspot feed.",
  "Your coastal workspace": "Your coast. Your records.",
  "Your reports stay private, with official marine guidance one step away.":
    "Your reports stay private, with official marine guidance one step away.",
  "Your reports stay private, with a coast-area forecast and official KMD guidance at hand.":
    "Your reports stay private, with a coast-area forecast and official KMD guidance at hand.",
  "Official marine information": "Official marine information",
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
  "Wave direction": "Wave direction",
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
  "Per forecast hour": "Per forecast hour",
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
  "Model provider: ECMWF": "Model provider: ECMWF",
  "Data terms and attribution": "Data terms and attribution",
  Waves: "Waves",
  Wind: "Wind",
  "Get the latest nearshore marine guidance for Kenya’s coast directly from the Kenya Meteorological Department.":
    "Get the latest nearshore marine guidance for Kenya’s coast directly from the Kenya Meteorological Department.",
  "Kenya Meteorological Department": "Kenya Meteorological Department",
  "Seven-day outlook": "Seven-day outlook",
  "Marine forecast": "Marine forecast",
  "Forecasts open on KMD. Check the issue time and local guidance; Mvuvi does not issue safety alerts.":
    "Forecasts open on KMD. Check the issue time and local guidance; Mvuvi does not issue safety alerts.",
  "Your personal records": "Your personal records",
  "Field operations": "Field operations",
  "BMU station": "BMU station",
  "Waste workspace": "Waste workspace",
  "Fisher account": "Fisher account",
  "BMU operations": "BMU operations",
  "BMU landing station": "BMU landing station",
  "BMU station sections": "BMU station sections",
  "Capture landing": "Capture landing",
  "Recorded at": "Recorded at",
  "Pending approvals": "Pending approvals",
  "Records and history": "Records and history",
  "Record trip context and species weights once at the station. A different authorised checker handles verification; this station does not issue financial receipts.":
    "Record trip context and species weights once at the station. A different authorised checker handles verification; this station does not issue financial receipts.",
  "Loading BMU sites…": "Loading BMU sites…",
  "Assigned BMU site": "Assigned BMU site",
  "No BMU sites are assigned to your account. Ask a site administrator to grant attendant or checker access.":
    "No BMU sites are assigned to your account. Ask a site administrator to grant attendant or checker access.",
  "BMU station data could not be loaded.":
    "BMU station data could not be loaded.",
  "Assigned BMU sites could not be loaded.":
    "Assigned BMU sites could not be loaded.",
  "Loading BMU station records…": "Loading BMU station records…",
  "Fisher participants": "Fisher participants",
  "Registered participants": "Registered participants",
  "Mvuvi account link": "Mvuvi account link",
  Linked: "Linked",
  "No account link": "No account link",
  Unverified: "Unverified",
  "Not recorded": "Not recorded",
  "Leave missing trip details blank; do not turn unknown values into zero.":
    "Leave missing trip details blank; do not turn unknown values into zero.",
  "Recent landing records": "Recent landing records",
  "Add fisher participant": "Add fisher participant",
  "Participant added. Membership and licence remain unverified.":
    "Participant added. Membership and licence remain unverified.",
  "Participant could not be added.": "Participant could not be added.",
  "Fisher participant": "Fisher participant",
  "Participant references are recorded as supplied; BMU membership and licence are not verified by this screen.":
    "Participant references are recorded as supplied; BMU membership and licence are not verified by this screen.",
  "Use manual station entry unless a separately authorised measurement device is connected.":
    "Use manual station entry unless a separately authorised measurement device is connected.",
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
  "Manual entry is not a connected scale. Simulated or physical device readings are not represented as field-ready here.":
    "Manual entry is not a connected scale. Simulated or physical device readings are not represented as field-ready here.",
  "Save landing for checking": "Save landing for checking",
  "Landing saved as pending verification.":
    "Landing saved as pending verification.",
  "No landings have been recorded for this site yet.":
    "No landings have been recorded for this site yet.",
  "Checked entries will appear here after a checker acts.":
    "Checked entries will appear here after a checker acts.",
  "References and licence details remain unverified until an authorised process checks them.":
    "References and licence details remain unverified until an authorised process checks them.",
  "Mvuvi account email (optional link)": "Mvuvi account email (optional link)",
  "Local participant reference": "Local participant reference",
  "Fisher name": "Fisher name",
  "Default vessel type": "Default vessel type",
  "Default vessel length (m)": "Default vessel length (m)",
  "Vessel registration reference": "Vessel registration reference",
  "Default gear type": "Default gear type",
  "Default gear count": "Default gear count",
  "Add participant": "Add participant",
  "Landing could not be saved.": "Landing could not be saved.",
  "Landing could not be verified.": "Landing could not be verified.",
  "Landing verified by a separate checker.":
    "Landing verified by a separate checker.",
  "A different authorised checker must verify this landing.":
    "A different authorised checker must verify this landing.",
  "Verify this landing": "Verify this landing",
  "Site landings": "Site landings",
  "Record a landing": "Record a landing",
  Participants: "Participants",
  "Recent records": "Recent records",
  "New landing": "New landing",
  "Capture the trip once, add species weights, review, then save for a separate checker.":
    "Capture the trip once, add species weights, review, then save for a separate checker.",
  "Next action": "Next action",
  "Close capture form": "Close capture form",
  "Record a landing to start the next check.":
    "Record a landing to start the next check.",
  "Measurement source": "Measurement source",
  "Simulated reading": "Simulated reading",
  "Manual weight": "Manual weight",
  "Operator-entered manual value": "Operator-entered manual value",
  "Local synthetic sample": "Local synthetic sample",
  "Local synthetic sample — not a device reading":
    "Local synthetic sample — not a device reading",
  "Entered by operator — scale not connected to Mvuvi":
    "Entered by operator — scale not connected to Mvuvi",
  "This operator-entered name is saved on the landing. Model suggestions never replace it.":
    "This operator-entered name is saved on the landing. Model suggestions never replace it.",
  "Not measured": "Not measured",
  Saved: "Saved",
  "Manual entry and the local simulator do not connect to a physical scale.":
    "Manual entry and the local simulator do not connect to a physical scale.",
  "A simulator-only sample is synthetic and must not be treated as a field scale reading.":
    "A simulator-only sample is synthetic and must not be treated as a field scale reading.",
  "Generate simulated reading": "Generate simulated reading",
  "Regenerate simulated reading": "Regenerate simulated reading",
  "Sample generated — ready to save": "Sample generated — ready to save",
  "Generate a simulated sample before continuing.":
    "Generate a simulated sample before continuing.",
  "Gross weight must exceed tare weight.":
    "Gross weight must exceed tare weight.",
  "Local simulator only": "Local simulator only",
  "Gear type": "Gear type",
  "Gear count": "Gear count",
  "Manual entry": "Manual entry",
  Gross: "Gross",
  Tare: "Tare",
  "Mvuvi workspace": "Mvuvi workspace",
  "Mvuvi coastal operations": "Mvuvi coastal operations",
  "Mvuvi coastal fisheries and environment":
    "Mvuvi coastal fisheries and environment",
  "Landing records and coastal evidence, with separate access.":
    "Landing records and coastal evidence, with separate access.",
  "Fishers check their own linked landing and sale details. Assigned teams use separate BMU or coastal-waste workspaces.":
    "Fishers check their own linked landing and sale details. Assigned teams use separate BMU or coastal-waste workspaces.",
  "Built around Kenya’s coastal fishing communities.":
    "Built around Kenya’s coastal fishing communities.",
  "Choose your workspace": "Choose your workspace",
  "Open the work area assigned to you. Each workspace shows only the records and actions you are allowed to use.":
    "Open the work area assigned to you. Each workspace shows only the records and actions you are allowed to use.",
  "Record fish landings, trip details and weights.":
    "Record fish landings, trip details and weights.",
  "Review assigned images and prepare evidence referrals.":
    "Review assigned images and prepare evidence referrals.",
  "See your linked landings, catch weights and sale details.":
    "See your linked landings, catch weights and sale details.",
  "My fisher records": "My fisher records",
  "View landings linked to your account and your private sale and cost notes.":
    "View landings linked to your account and your private sale and cost notes.",
  "Open workspace": "Open workspace",
  "BMU membership and KeFS details shown in Mvuvi are not official registration or verification.":
    "BMU membership and KeFS details shown in Mvuvi are not official registration or verification.",
  "BMU-assisted fish landings": "BMU-assisted fish landings",
  "Coastal waste evidence": "Coastal waste evidence",
  "Coastal waste": "Coastal waste",
  "My fishing records": "My fishing records",
  "Fisher dashboard": "Fisher dashboard",
  "My fishing dashboard": "My fishing dashboard",
  "My fishing overview": "My fishing overview",
  "BMU-checked weights and your own sale and trip-cost notes.":
    "BMU-checked weights and your own sale and trip-cost notes.",
  "Recent landings": "Recent landings",
  "Finances complete": "Finances complete",
  "Finances incomplete": "Finances incomplete",
  "These are your personal records, not an official BMU account or payment receipt. Missing costs are not counted as zero.":
    "These are your personal records, not an official BMU account or payment receipt. Missing costs are not counted as zero.",
  "For Kenya’s coastal fishers": "For Kenya’s coastal fishers",
  "See the landings your BMU has linked to you, update sale and trip costs, and keep your fisher details together.":
    "See the landings your BMU has linked to you, update sale and trip costs, and keep your fisher details together.",
  "Check my landings and money": "Check my landings and money",
  "Add a personal catch note": "Add a personal catch note",
  "Save your own optional catch note here. BMU station landings are entered separately; this page does not create or change a BMU landing.":
    "Save your own optional catch note here. BMU station landings are entered separately; this page does not create or change a BMU landing.",
  "Value of this catch (KES)": "Value of this catch (KES)",
  "My fisher details": "My fisher details",
  "Your BMU, KeFS and licence details are private notes. They are not official registration or verification.":
    "Your BMU, KeFS and licence details are private notes. They are not official registration or verification.",
  "Edit my fisher details": "Edit my fisher details",
  "Fisher profile": "Fisher profile",
  "My details": "My details",
  "My landings": "My landings",
  "More services": "More services",
  "Community reporting": "Community reporting",
  "My observations": "My observations",
  "Personal catch notes": "Personal catch notes",
  "Concept simulations": "Concept simulations",
  "Interactive demo": "Interactive demo",
  "Assigned workspaces": "Assigned workspaces",
  "Choose workspace": "Choose workspace",
  "Coastal operations": "Coastal operations",
  "Skip to main content": "Skip to main content",
  Attendant: "Attendant",
  Checker: "Checker",
  "Attendant and checker": "Attendant and checker",
  "Recorded {time}": "Recorded {time}",
  Operator: "Operator",
  Reviewer: "Reviewer",
  "Operator and reviewer": "Operator and reviewer",
  "Referral prepared": "Referral prepared",
  "Capture time unknown": "Capture time unknown",
  "Not analysed": "Not analysed",
  "Acknowledged by the receiving organisation":
    "Acknowledged by the receiving organisation",
  "Action taken by the receiving organisation":
    "Action taken by the receiving organisation",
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
  "Download referral package {number}": "Download referral package {number}",
  "Download weighing record {number}": "Download weighing record {number}",
  "Each fish name is right": "Each fish name is right",
  "Each weight matches what the scale showed":
    "Each weight matches what the scale showed",
  "Entered after the landing day": "Entered after the landing day",
  "Field reference": "Field reference",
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
  "Mvuvi does not send referrals. Record each step after you have contacted the organisation yourself.":
    "Mvuvi does not send referrals. Record each step after you have contacted the organisation yourself.",
  "No sale recorded yet": "No sale recorded yet",
  "Not linked; served at the station": "Not linked; served at the station",
  "Note for this step (optional)": "Note for this step (optional)",
  "Number not yet issued": "Number not yet issued",
  "Observation number": "Observation number",
  "Observation {number}": "Observation {number}",
  "Participant number": "Participant number",
  "Practice reading, not a real scale": "Practice reading, not a real scale",
  "Prepared, not yet sent": "Prepared, not yet sent",
  "Record that action was taken": "Record that action was taken",
  "Record that it was sent": "Record that it was sent",
  "Record that it was sent back": "Record that it was sent back",
  "Record that they acknowledged it": "Record that they acknowledged it",
  "Referral number": "Referral number",
  "Referral step saved.": "Referral step saved.",
  "Referral {number}": "Referral {number}",
  Sale: "Sale",
  "Sale agreed, money not yet received": "Sale agreed, money not yet received",
  "Sent back by the receiving organisation":
    "Sent back by the receiving organisation",
  "Sent back for correction": "Sent back for correction",
  "Sent by the operator, waiting for a reply":
    "Sent by the operator, waiting for a reply",
  "Show details": "Show details",
  "The referral step could not be saved.":
    "The referral step could not be saved.",
  "Trip length": "Trip length",
  "Waiting for a BMU checker": "Waiting for a BMU checker",
  "Weight entered by the BMU clerk": "Weight entered by the BMU clerk",
  "fishers registered at this site": "fishers registered at this site",
  "landings waiting for a checker": "landings waiting for a checker",
  "observations waiting for review": "observations waiting for review",
  "recent landings shown": "recent landings shown",
  "referrals prepared": "referrals prepared",
  reviewed: "reviewed",
  "{count} people": "{count} people",
  "{hours} hours": "{hours} hours",
  "{value} metres": "{value} metres",
  "Signed in as {email}": "Signed in as {email}",
  "Your account": "Your account",
  "Loading fisher details…": "Loading fisher details…",
  "Your BMU and KeFS details": "Your BMU and KeFS details",
  "Keep your BMU membership, fishing licence and vessel references together. These details do not verify or register you with KeFS.":
    "Keep your BMU membership, fishing licence and vessel references together. These details do not verify or register you with KeFS.",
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
  "Trip details": "Trip details",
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
  "Your fishing account": "Your fishing account",
  "My BMU landings and money": "My BMU landings and money",
  "See the landing records your BMU linked to you. Add sale and trip-cost details for your personal running total.":
    "See the landing records your BMU linked to you. Add sale and trip-cost details for your personal running total.",
  "Landings and finances": "Landings and finances",
  "Check your BMU and KeFS references, landing weights, sale money, costs and net result. Your records are private to your account.":
    "Check your BMU and KeFS references, landing weights, sale money, costs and net result. Your records are private to your account.",
  "Your catches, sale money, recorded costs and net result—only for landings linked to your fisher account.":
    "Your catches, sale money, recorded costs and net result—only for landings linked to your fisher account.",
  "Catch weight checked by BMU": "Catch weight checked by BMU",
  "Sale money received": "Sale money received",
  "Costs recorded": "Costs recorded",
  "Net so far": "Net so far",
  "We show net only after you confirm the money came in and all catch costs are entered.":
    "We show net only after you confirm the money came in and all catch costs are entered.",
  "{count} catches still need sale or cost details, so net is not shown for them.":
    "{count} catches still need sale or cost details, so net is not shown for them.",
  "Was this catch sold?": "Was this catch sold?",
  "Money from this catch (KES)": "Money from this catch (KES)",
  "Costs for this catch": "Costs for this catch",
  "I have entered all costs I know for this catch":
    "I have entered all costs I know for this catch",
  "Save sale and costs": "Save sale and costs",
  "BMU landing records will appear here when the station links them to your account.":
    "BMU landing records will appear here when the station links them to your account.",
  "Verified catch weight": "Verified catch weight",
  "Sales received": "Sales received",
  "Recorded catch costs": "Recorded catch costs",
  "Net on complete catches": "Net on complete catches",
  "Not enough data yet": "Not enough data yet",
  "Calculated only when sale is received and all direct costs are marked complete.":
    "Calculated only when sale is received and all direct costs are marked complete.",
  "{count} catches have incomplete sale or cost details; they are excluded from net totals.":
    "{count} catches have incomplete sale or cost details; they are excluded from net totals.",
  "Showing your most recent 50 landings; financial totals include all linked catches.":
    "Showing your most recent 50 landings; financial totals include all linked catches.",
  "Money totals use only values you record. Unknown or incomplete costs are not treated as zero; this is not BMU accounting or a payment receipt.":
    "Money totals use only values you record. Unknown or incomplete costs are not treated as zero; this is not BMU accounting or a payment receipt.",
  "Sale status": "Sale status",
  "Sale amount (KES)": "Sale amount (KES)",
  "Not sold": "Not sold",
  "Sale agreed, not yet received": "Sale agreed, not yet received",
  "Money received": "Money received",
  "I have entered all costs for this catch":
    "I have entered all costs for this catch",
  "Direct costs for this catch": "Direct costs for this catch",
  "Cost category": "Cost category",
  Fuel: "Fuel",
  Ice: "Ice",
  Gear: "Gear",
  Transport: "Transport",
  "Market fee": "Market fee",
  "Other cost": "Other cost",
  "Cost amount in KES": "Cost amount in KES",
  "Cost note": "Cost note",
  "Amount KES": "Amount KES",
  "Optional note": "Optional note",
  Remove: "Remove",
  "Add a cost": "Add a cost",
  "I have entered all direct costs for this catch":
    "I have entered all direct costs for this catch",
  "Net is calculated only for money received when you confirm all direct costs are entered.":
    "Net is calculated only for money received when you confirm all direct costs are entered.",
  "Save catch finances": "Save catch finances",
  "Could not save this catch's finances.":
    "Could not save this catch's finances.",
  "Catch finances saved.": "Catch finances saved.",
  "Net result not complete": "Net result not complete",
  "Measurement source: {source}": "Measurement source: {source}",
  "catch finances": "catch finances",
  Loss: "Loss",
  Net: "Net",
  "Site operations": "Site operations",
  "Bring site-level bin readings and reviewed image evidence into one view without treating them as the same observation.":
    "Bring site-level bin readings and reviewed image evidence into one view without treating them as the same observation.",
  "Recent image evidence": "Recent image evidence",
  "Awaiting human review": "Awaiting human review",
  "Prepared referral packages": "Prepared referral packages",
  "A site view does not link a sensor reading to an individual fisher, landing, or image. Collection dispatch is not connected.":
    "A site view does not link a sensor reading to an individual fisher, landing, or image. Collection dispatch is not connected.",
  "Bin sensor rehearsal": "Bin sensor rehearsal",
  "Paste one line from the Wokwi serial monitor. This local import stores synthetic readings only; it does not contact a collector.":
    "Paste one line from the Wokwi serial monitor. This local import stores synthetic readings only; it does not contact a collector.",
  "Synthetic only": "Synthetic only",
  "Wokwi telemetry JSON": "Wokwi telemetry JSON",
  "Bin readings could not be loaded.": "Bin readings could not be loaded.",
  "Paste one complete Wokwi JSON event.":
    "Paste one complete Wokwi JSON event.",
  "Wokwi reading was not saved.": "Wokwi reading was not saved.",
  "This synthetic event was already saved; no duplicate was added.":
    "This synthetic event was already saved; no duplicate was added.",
  "Synthetic Wokwi reading saved on the server.":
    "Synthetic Wokwi reading saved on the server.",
  "Load synthetic sample": "Load synthetic sample",
  "Import simulated reading": "Import simulated reading",
  "Recent bin readings": "Recent bin readings",
  Refresh: "Refresh",
  "Loading bin readings…": "Loading bin readings…",
  "No bin readings have been imported for this site.":
    "No bin readings have been imported for this site.",
  "Wokwi simulated": "Wokwi simulated",
  "Fill level unknown — insufficient sensor samples":
    "Fill level unknown — insufficient sensor samples",
  "estimated volume fill": "estimated volume fill",
  Device: "Device",
  Event: "Event",
  Quality: "Quality",
  "Estimated fill percentage": "Estimated fill percentage",
  "Capture time": "Capture time",
  "Fill is an estimate, not waste weight or proof of collection. This site-level reading is not automatically linked to any particular image.":
    "Fill is an estimate, not waste weight or proof of collection. This site-level reading is not automatically linked to any particular image.",
  "Coastal waste workspace": "Coastal waste workspace",
  "Review the original image, preserve unknown location details, and record human decisions. No live drone connection is included; preparing a referral does not send it.":
    "Review the original image, preserve unknown location details, and record human decisions. No live drone connection is included; preparing a referral does not send it.",
  "Keep the original coastal image, preserve unknown location details, and route it for human review. No live drone connection is included; preparing a referral does not send it.":
    "Keep the original coastal image, preserve unknown location details, and route it for human review. No live drone connection is included; preparing a referral does not send it.",
  "Upload evidence image": "Upload evidence image",
  "Choose a coastal evidence image to preview it here.":
    "Choose a coastal evidence image to preview it here.",
  "Preview of the selected coastal evidence image":
    "Preview of the selected coastal evidence image",
  "The original file is stored privately. This preview does not change or enhance the image.":
    "The original file is stored privately. This preview does not change or enhance the image.",
  "Add known time, location, and reference (optional)":
    "Add known time, location, and reference (optional)",
  "Stored original image unavailable": "Stored original image unavailable",
  "The saved metadata remains available for review.":
    "The saved metadata remains available for review.",
  "Upload an original coastal image from this device, keep known location details, and have an authorised person review it. No live drone connection is included; preparing a referral does not send it.":
    "Upload an original coastal image from this device, keep known location details, and have an authorised person review it. No live drone connection is included; preparing a referral does not send it.",
  "Loading environmental records…": "Loading environmental records…",
  "Partner environmental workspace": "Partner environmental workspace",
  "Coastal evidence review": "Coastal evidence review",
  "Import original drone or field images, preserve location provenance, and review evidence. Image export does not send a referral.":
    "Import original drone or field images, preserve location provenance, and review evidence. Image export does not send a referral.",
  "Loading assigned sites…": "Loading assigned sites…",
  "Assigned sites could not be loaded.": "Assigned sites could not be loaded.",
  "No environmental sites are assigned to your account.":
    "No environmental sites are assigned to your account.",
  "Assigned site": "Assigned site",
  "Import original image": "Import original image",
  "Environmental evidence views": "Environmental evidence views",
  "Review evidence": "Review evidence",
  "Evidence records": "Evidence records",
  "Human reviewers make the decision from the original image and known context.":
    "Human reviewers make the decision from the original image and known context.",
  "Original images, saved review decisions and referral preparation remain separate records.":
    "Original images, saved review decisions and referral preparation remain separate records.",
  "No environmental records are available for this site yet.":
    "No environmental records are available for this site yet.",
  "Open camera": "Open camera",
  "On supported phones, this asks for the rear camera. The original image is kept unchanged.":
    "On supported phones, this asks for the rear camera. The original image is kept unchanged.",
  "Choose an image or use the camera before saving.":
    "Choose an image or use the camera before saving.",
  "Technical metadata": "Technical metadata",
  "Capture and upload details": "Capture and upload details",
  Uploaded: "Uploaded",
  "Uploader ID": "Uploader ID",
  "Observation accuracy": "Observation accuracy",
  "Image file (JPEG, PNG, or WebP; max 10 MiB)":
    "Image file (JPEG, PNG, or WebP; max 10 MiB)",
  "Survey reference (optional)": "Survey reference (optional)",
  "Capture time (optional)": "Capture time (optional)",
  "Camera GPS (not waste location)": "Camera GPS (not waste location)",
  "Camera latitude": "Camera latitude",
  "Camera longitude": "Camera longitude",
  "Observed waste position (optional)": "Observed waste position (optional)",
  "Observation latitude": "Observation latitude",
  "Observation longitude": "Observation longitude",
  "Observation accuracy in metres": "Observation accuracy in metres",
  "Accuracy (m)": "Accuracy (m)",
  Estimated: "Estimated",
  Confirmed: "Confirmed",
  "Saving…": "Saving…",
  "Save original image": "Save original image",
  "Environmental records could not be loaded.":
    "Environmental records could not be loaded.",
  "Image upload failed; your original file is unchanged.":
    "Image upload failed; your original file is unchanged.",
  "Original image saved for human review.":
    "Original image saved for human review.",
  "Review could not be saved.": "Review could not be saved.",
  "Human review saved.": "Human review saved.",
  "Environmental evidence": "Environmental evidence",
  "Referral package prepared — not sent":
    "Referral package prepared — not sent",
  "Preparing or downloading this package does not contact the selected organisation.":
    "Preparing or downloading this package does not contact the selected organisation.",
  "Download prepared referral package": "Download prepared referral package",
  "Prepare referral package": "Prepare referral package",
  "This is a restricted evidence export only; nothing will be sent.":
    "This is a restricted evidence export only; nothing will be sent.",
  "Recipient category": "Recipient category",
  "Site partner": "Site partner",
  "Local authority": "Local authority",
  "Environmental agency": "Environmental agency",
  "Referral summary": "Referral summary",
  "Preparing…": "Preparing…",
  "Referral package could not be prepared.":
    "Referral package could not be prepared.",
  "Referral package prepared. No message was sent.":
    "Referral package prepared. No message was sent.",
  "No image evidence has been uploaded for this site.":
    "No image evidence has been uploaded for this site.",
  "Original uploaded coastal evidence": "Original uploaded coastal evidence",
  Captured: "Captured",
  "Camera position": "Camera position",
  "Waste position": "Waste position",
  "Review status": "Review status",
  "Pending review": "Pending review",
  Reviewed: "Reviewed",
  Dismissed: "Dismissed",
  "Human review note": "Human review note",
  "Mark reviewed": "Mark reviewed",
  Dismiss: "Dismiss",
  "Fisher activity": "Fisher activity",
  "Your BMU landings": "Your BMU landings",
  "Only landings linked to your fisher account appear here.":
    "Only landings linked to your fisher account appear here.",
  "Loading your landing records…": "Loading your landing records…",
  "Your landing records could not be loaded.":
    "Your landing records could not be loaded.",
  "No BMU landing records are linked to your account yet.":
    "No BMU landing records are linked to your account yet.",
  "Reported later": "Reported later",
  "Pending verification": "Pending verification",
  "Personal catch entries are not BMU-verified landings.":
    "Personal catch entries are not BMU-verified landings.",
  "Loading your catch records…": "Loading your catch records…",
  "Your catch records could not be loaded.":
    "Your catch records could not be loaded.",
  "Most recent personal catch entry": "Most recent personal catch entry",
  "Recent records shown": "Recent records shown: {count}",
  "Add a catch entry": "Add a catch entry",
  "Field logbook": "Field logbook",
  "Keep your own observations and catch notes together.":
    "Keep your own observations and catch notes together.",
  "Waste, hazards, and species sightings":
    "Waste, hazards, and species sightings",
  "Optional records, private to your account":
    "Optional records, private to your account",
  "Resume saved drafts on this device": "Resume saved drafts on this device",
  "Your submitted reports and exact locations stay private to you and authorized reviewers.":
    "Your submitted reports and exact locations stay private to you and authorized reviewers.",
  "Use this space to share what you observe and keep voluntary records.":
    "Use this space to share what you observe and keep voluntary records.",
  "Quick actions": "Quick actions",
  "Report marine waste": "Report marine waste",
  "Share a field observation": "Share a field observation",
  "Record an observation": "Record an observation",
  "Field observations are voluntary and private to your account.":
    "Field observations are voluntary and private to your account.",
  "Log a catch or sale": "Log a catch or sale",
  "Catch and sales entries are optional records for your own reference.":
    "Catch and sales entries are optional records for your own reference.",
  "AI results are suggestions, not verified findings.":
    "AI results are suggestions, not verified findings.",
  "Rewards sandbox": "Rewards sandbox",
  "Demo only — there are no real rewards or payouts.":
    "Demo only — there are no real rewards or payouts.",
  "Concept simulation": "Concept simulation",
  "More ways to take part": "More ways to take part",
  "Try a feature-phone menu and a small fisheries monitoring station. Both are local demonstrations only; nothing is sent, measured, saved, or used to train a model.":
    "Try a feature-phone menu and a small fisheries monitoring station. Both are local demonstrations only; nothing is sent, measured, saved, or used to train a model.",
  "Feature-phone access": "Feature-phone access",
  "USSD journey": "USSD journey",
  SIMULATION: "SIMULATION",
  "Mvuvi coastal service": "Mvuvi coastal service",
  "USSD menu simulation": "USSD menu simulation",
  "Choose a service": "Choose a service",
  "Report pollution": "Report pollution",
  "Report a hazard": "Report a hazard",
  "Check demo points": "Check demo points",
  "A short menu designed for a basic phone.":
    "A short menu designed for a basic phone.",
  "Example balance · demo only": "Example balance · demo only",
  "demo points": "demo points",
  "Fictional balance. No points are earned, stored, or redeemable.":
    "Fictional balance. No points are earned, stored, or redeemable.",
  "Back to menu": "Back to menu",
  "Choose a broad coast area": "Choose a broad coast area",
  "No exact GPS location is requested in this mock.":
    "No exact GPS location is requested in this mock.",
  "Coast area": "Coast area",
  "Mombasa coast": "Mombasa coast",
  "Kilifi coast": "Kilifi coast",
  "Kwale coast": "Kwale coast",
  "Lamu coast": "Lamu coast",
  Continue: "Continue",
  "Review demo signal": "Review demo signal",
  "Finish simulation": "Finish simulation",
  "Demo complete": "Demo complete",
  "Nothing was transmitted or saved. No Mvuvi report or reward was created.":
    "Nothing was transmitted or saved. No Mvuvi report or reward was created.",
  "Start again": "Start again",
  "illustrative menu only": "illustrative menu only",
  "Not connected to a mobile network": "Not connected to a mobile network",
  "This is a local menu mock. It does not send a USSD request, submit a report, or award points.":
    "This is a local menu mock. It does not send a USSD request, submit a report, or award points.",
  "Important reporting boundary": "Important reporting boundary",
  "The current waste-report flow requires a photo. A photo-free USSD signal would need a separate product and evidence policy; this demo does not change that requirement.":
    "The current waste-report flow requires a photo. A photo-free USSD signal would need a separate product and evidence policy; this demo does not change that requirement.",
  "Open the separate rewards demo": "Open the separate rewards demo",
  "Reset simulation": "Reset simulation",
  "Fisheries concept": "Fisheries concept",
  "Water and species station": "Water and species station",
  "Synthetic sample · not a measurement":
    "Synthetic sample · not a measurement",
  "These illustrative values come from a UI fixture. No sensor or water-quality API is connected; do not use them to judge water safety.":
    "These illustrative values come from a UI fixture. No sensor or water-quality API is connected; do not use them to judge water safety.",
  "Water temperature": "Water temperature",
  pH: "pH",
  "Dissolved oxygen": "Dissolved oxygen",
  Salinity: "Salinity",
  "Clear local sample": "Clear local sample",
  "Record sample in simulation": "Record sample in simulation",
  "Demo state only. This sample was not stored or sent.":
    "Demo state only. This sample was not stored or sent.",
  "Species note · local demo only": "Species note · local demo only",
  "Try a locally used name. This note stays in this page and is not saved, sent to a model, or used for training.":
    "Try a locally used name. This note stays in this page and is not saved, sent to a model, or used for training.",
  "Enter a local species name": "Enter a local species name",
  "Try note": "Try note",
  "Local demo note added; it will clear when you leave or reload.":
    "Local demo note added; it will clear when you leave or reload.",
  "What a real monitoring flow would need":
    "What a real monitoring flow would need",
  "A selected, permitted data source; calibrated measurements; collection time and broad area; and consent before any species record could be considered for model research.":
    "A selected, permitted data source; calibrated measurements; collection time and broad area; and consent before any species record could be considered for model research.",
  "No safety threshold, live API, sensor, or model training is connected.":
    "No safety threshold, live API, sensor, or model training is connected.",
  "Open real field observations": "Open real field observations",
  "Open personal catch log": "Open personal catch log",
  "Fictional points balance — simulation only":
    "Fictional points balance — simulation only",
  "Synthetic UI fixture — no sensor/API connected":
    "Synthetic UI fixture — no sensor/API connected",
  "Feature-phone reporting": "Feature-phone reporting",
  "The interactive menu below is a demonstration only; no mobile network, real report, or points are connected.":
    "The interactive menu below is a demonstration only; no mobile network, real report, or points are connected.",
  "Try USSD simulation": "Try USSD simulation",
  "Fisheries and water observations": "Fisheries and water observations",
  "A local simulation for species notes and illustrative water readings. No sensor or quality API is connected.":
    "A local simulation for species notes and illustrative water readings. No sensor or quality API is connected.",
  "Open station simulation": "Open station simulation",
  "Weather and sea conditions": "Weather and sea conditions",
  "Not connected yet": "Not connected yet",
  "Community trends and hotspots": "Community trends and hotspots",
  "Community-wide trends and hotspot summaries are not available in this prototype. Report details and exact locations remain private.":
    "Community-wide trends and hotspot summaries are not available in this prototype. Report details and exact locations remain private.",
  "SIMULATION ONLY — NOT A FORECAST": "SIMULATION ONLY — NOT A FORECAST",
  "Live marine forecasts and safety alerts are not available in this prototype. The values below are invented for a partner-contract demo, not sailing guidance. Check official local guidance before going out.":
    "Live marine forecasts and safety alerts are not available in this prototype. The values below are invented for a partner-contract demo, not sailing guidance. Check official local guidance before going out.",
  "Wind speed": "Wind speed",
  "Wave height": "Wave height",
  "Illustrative validity window": "Illustrative validity window",
  "{value} kn (sample)": "{value} kn (sample)",
  "{value} m (sample)": "{value} m (sample)",
  "06:00–12:00 EAT (illustrative test window)":
    "06:00–12:00 EAT (illustrative test window)",
  "Generated UI fixture — no weather provider connected":
    "Generated UI fixture — no weather provider connected",
  "Synthetic preview": "Synthetic preview",
  "A synthetic trends and hotspot scenario is available in the sandbox. It uses no real accounts, reports, or locations; real community summaries remain unavailable.":
    "A synthetic trends and hotspot scenario is available in the sandbox. It uses no real accounts, reports, or locations; real community summaries remain unavailable.",
  "Review data-exchange draft": "Review data-exchange draft",
  "Open official KMD daily marine forecast (external site)":
    "Open official KMD daily marine forecast (external site)",
  "Open official KMD 7-day marine forecast (external site)":
    "Open official KMD 7-day marine forecast (external site)",
  "The KMD link opens its external official page; Mvuvi does not ingest its content or imply a partnership.":
    "The KMD link opens its external official page; Mvuvi does not ingest its content or imply a partnership.",
  "View synthetic community preview": "View synthetic community preview",
  "A synthetic example is shown below for contract discussion. No live forecast or safety alert is connected; check official local guidance.":
    "A synthetic example is shown below for contract discussion. No live forecast or safety alert is connected; check official local guidance.",
  "The reporter-facing preview below uses only synthetic fixtures. The real aggregate issue map remains a separate reviewer-only feature.":
    "The reporter-facing preview below uses only synthetic fixtures. The real aggregate issue map remains a separate reviewer-only feature.",
  "A reviewer-only local simulator uses an invented case. There is no real agency account, case routing, notification, cleanup, or partner agreement.":
    "A reviewer-only local simulator uses an invented case. There is no real agency account, case routing, notification, cleanup, or partner agreement.",
  "A synthetic preview demonstrates aggregation and suppression; the real issue map is reviewer-only and is not a public hotspot feed.":
    "A synthetic preview demonstrates aggregation and suppression; the real issue map is reviewer-only and is not a public hotspot feed.",
  "The reviewer workspace has a local-only agency/partner simulation; real handoff needs approved organizations, permissions, and response states.":
    "The reviewer workspace has a local-only agency/partner simulation; real handoff needs approved organizations, permissions, and response states.",
  "Weather, community, USSD, points, and fisheries examples here are simulations only. They make no network requests, use no real user data, create no real records or rewards, and provide no safety guidance.":
    "Weather, community, USSD, points, and fisheries examples here are simulations only. They make no network requests, use no real user data, create no real records or rewards, and provide no safety guidance.",
  "Demo-only previews are labeled below; they do not mean that an external provider, partner, or live data feed is connected.":
    "Demo-only previews are labeled below; they do not mean that an external provider, partner, or live data feed is connected.",
  "These invented values only demonstrate fields for a future partner feed. They are not current, historical, or official conditions and must never be used to decide whether it is safe to go to sea.":
    "These invented values only demonstrate fields for a future partner feed. They are not current, historical, or official conditions and must never be used to decide whether it is safe to go to sea.",
  "Forecast area": "Forecast area",
  "Synthetic test zone (no real geography)":
    "Synthetic test zone (no real geography)",
  "12 kn (sample)": "12 kn (sample)",
  "0.8 m (sample)": "0.8 m (sample)",
  "Discussion draft — not an agreement": "Discussion draft — not an agreement",
  "Two-way partner data exchange": "Two-way partner data exchange",
  "The intended idea is that Mvuvi shares agreed, privacy-screened information and a partner returns useful information or an explicit response status. No partner or exchange is approved yet.":
    "The intended idea is that Mvuvi shares agreed, privacy-screened information and a partner returns useful information or an explicit response status. No partner or exchange is approved yet.",
  "What Mvuvi could provide (only if approved)":
    "What Mvuvi could provide (only if approved)",
  "Privacy-screened aggregate report trends":
    "Privacy-screened aggregate report trends",
  "Human review state kept separate from AI suggestions":
    "Human review state kept separate from AI suggestions",
  "Voluntary fisher records only under agreed consent and use rules":
    "Voluntary fisher records only under agreed consent and use rules",
  "What a partner could return (only if agreed)":
    "What a partner could return (only if agreed)",
  "Attributed marine forecast with issue and validity times":
    "Attributed marine forecast with issue and validity times",
  "Source, units, coverage, update cadence, and stale status":
    "Source, units, coverage, update cadence, and stale status",
  "Acknowledgement or response status with a defined meaning":
    "Acknowledgement or response status with a defined meaning",
  "Open decisions: partner identity, permitted data fields and use, privacy/consent, delivery method, attribution, update schedule, and response expectations. No exact fisher locations or identities are included by default.":
    "Open decisions: partner identity, permitted data fields and use, privacy/consent, delivery method, attribution, update schedule, and response expectations. No exact fisher locations or identities are included by default.",
  "SYNTHETIC COMMUNITY DATA — NOT REAL REPORTS":
    "SYNTHETIC COMMUNITY DATA — NOT REAL REPORTS",
  "Community trends and hotspot simulation":
    "Community trends and hotspot simulation",
  "This local-only fixture illustrates submission-volume trends and privacy suppression. It uses no real reports, accounts, locations, or database; real multi-account testing still needs an approved test environment.":
    "This local-only fixture illustrates submission-volume trends and privacy suppression. It uses no real reports, accounts, locations, or database; real multi-account testing still needs an approved test environment.",
  "Sample period A": "Sample period A",
  "Sample period B": "Sample period B",
  "Sample period C": "Sample period C",
  "Waste report submissions": "Waste report submissions",
  "Counts represent submitted records in this fixture, not pollution prevalence, cleanup outcomes, fishing effort, fish stocks, or causation.":
    "Counts represent submitted records in this fixture, not pollution prevalence, cleanup outcomes, fishing effort, fish stocks, or causation.",
  "Synthetic hotspot cells": "Synthetic hotspot cells",
  "Fictional 1 km grid A": "Fictional 1 km grid A",
  "Fictional 1 km grid B": "Fictional 1 km grid B",
  "5+ synthetic test accounts": "5+ synthetic test accounts",
  "Suppressed — below the minimum-contributor threshold":
    "Suppressed — below the minimum-contributor threshold",
  "{count} synthetic submissions": "{count} synthetic submissions",

  "Your reports": "Your reports",
  "Built for Kenya’s coastal fishing communities":
    "Built for Kenya’s coastal fishing communities",
  About: "About",
  "Better landing records. Clearer coastal evidence.":
    "Better landing records. Clearer coastal evidence.",
  "Two separate workflows": "Two separate workflows",
  "Access depends on your account and assigned site. The two workflows do not share private fisher finance or environmental review decisions.":
    "Access depends on your account and assigned site. The two workflows do not share private fisher finance or environmental review decisions.",
  "Illustrative coastal graphic; not field evidence.":
    "Illustrative coastal graphic; not field evidence.",
  "Simpler fish landings. Better coastal waste evidence.":
    "Simpler fish landings. Better coastal waste evidence.",
  "Mvuvi connects BMU-assisted landing records for fishers with a separate coastal-waste evidence workflow for environmental teams.":
    "Mvuvi connects BMU-assisted landing records for fishers with a separate coastal-waste evidence workflow for environmental teams.",
  "Sign in to my Mvuvi workspace": "Sign in to my Mvuvi workspace",
  "Report coastal waste": "Report coastal waste",
  "Fishers can use BMU-assisted landing records without collecting coastal-waste evidence. Staff and partners use separate, assigned workspaces.":
    "Fishers can use BMU-assisted landing records without collecting coastal-waste evidence. Staff and partners use separate, assigned workspaces.",
  "Two workflows. One coastal focus.": "Two workflows. One coastal focus.",
  "A shared station records the fisher, trip and catch weight. The fisher can later check linked landing and sale details.":
    "A shared station records the fisher, trip and catch weight. The fisher can later check linked landing and sale details.",
  "Assigned teams preserve original images, review observations and prepare referral files. Preparation does not send them.":
    "Assigned teams preserve original images, review observations and prepare referral files. Preparation does not send them.",
  "Mvuvi records support local work; they do not replace KeFS registration, official receipts or field-authority decisions.":
    "Mvuvi records support local work; they do not replace KeFS registration, official receipts or field-authority decisions.",
  "Private community waste reporting": "Private community waste reporting",
  "Share what you observe. Keep your reports private.":
    "Share what you observe. Keep your reports private.",
  "A simple way to record what you see along the coast and manage your own reports.":
    "A simple way to record what you see along the coast and manage your own reports.",
  "For people and communities living and working by the ocean.":
    "For people and communities living and working by the ocean.",
  "Start a report": "Start a report",
  "You can save a draft when offline.": "You can save a draft when offline.",
  "Report history": "Report history",
  "Only you can view your reports and their private photos.":
    "Only you can view your reports and their private photos.",
  "Submit a report": "Submit a report",
  "Loading your reports…": "Loading your reports…",
  "No reports yet": "No reports yet",
  "Share a photo and the details of a waste observation to get started.":
    "Share a photo and the details of a waste observation to get started.",
  "Create your first report": "Create your first report",
  "Load more reports": "Load more reports",
  "Waste observation": "Waste observation",
  Submitted: "Submitted",
  Submission: "Submission",
  Classification: "Classification",
  Correction: "Correction",
  "View report →": "View report →",
  "Your session has ended.": "Your session has ended.",
  "to view your reports.": "to view your reports.",
  "Your reports are unchanged; check your connection and try again.":
    "Your reports are unchanged; check your connection and try again.",
  Retry: "Retry",
  "Could not load your reports. Please try again.":
    "Could not load your reports. Please try again.",
  "Private report": "Private report",
  "Submit a correction": "Submit a correction",
  "The report submission is separate from AI processing.":
    "The report submission is separate from AI processing.",
  "This status describes classification processing only.":
    "This status describes classification processing only.",
  "This is a correction. The original report remains unchanged.":
    "This is a correction. The original report remains unchanged.",
  "View original report": "View original report",
  "Report photo": "Report photo",
  "Photo unavailable.": "Photo unavailable.",
  Description: "Description",
  Observed: "Observed",
  "Latitude (WGS84)": "Latitude (WGS84)",
  "Longitude (WGS84)": "Longitude (WGS84)",
  "Report ID": "Report ID",
  "← Back to report history": "← Back to report history",
  "The private photo is unavailable.": "The private photo is unavailable.",
  "Your session has ended. Sign in to view this private photo.":
    "Your session has ended. Sign in to view this private photo.",
  "The private photo could not be loaded. Check your connection and try again.":
    "The private photo could not be loaded. Check your connection and try again.",
  "Loading private photo…": "Loading private photo…",
  "Photo attached to this private waste report":
    "Photo attached to this private waste report",
  "Sign in to view this report": "Sign in to view this report",
  "Report not found": "Report not found",
  "Could not load this report": "Could not load this report",
  "This report may not exist or may not be available to your account.":
    "This report may not exist or may not be available to your account.",
  "Check your connection and try again.":
    "Check your connection and try again.",
  "Try again": "Try again",
  "Back to report history": "Back to report history",
  Unavailable: "Unavailable",
  "Sign in to continue": "Sign in to continue",
  "Original report unavailable": "Original report unavailable",
  "Your session has ended. Sign in to view your report.":
    "Your session has ended. Sign in to view your report.",
  "We could not load the original report. Check your connection and try again.":
    "We could not load the original report. Check your connection and try again.",
  "Loading the original report…": "Loading the original report…",
  "AI suggestion — not a human verification decision":
    "AI suggestion — not a human verification decision",
  "Classification details": "Classification details",
  "Mock fixture only": "Mock fixture only",
  "This result needs review. This does not mean a person has reviewed this report.":
    "This result needs review. This does not mean a person has reviewed this report.",
  "Failure code": "Failure code",
  "No safe failure code was provided.": "No safe failure code was provided.",
  "Your submitted report and photo are unchanged.":
    "Your submitted report and photo are unchanged.",
  "If this persists, contact support and share this code.":
    "If this persists, contact support and share this code.",
  "Check back later or contact support if classification remains unavailable.":
    "Check back later or contact support if classification remains unavailable.",
  "AI suggestion predictions": "AI suggestion predictions",
  "No prediction details are available for this suggestion.":
    "No prediction details are available for this suggestion.",
  Model: "Model",
  "Suggestion returned": "Suggestion returned",
  "Technical suggestion details": "Technical suggestion details",
  "Contract version": "Contract version",
  "Request ID": "Request ID",
  "Your session has ended. Sign in again to update classification status.":
    "Your session has ended. Sign in again to update classification status.",
  Checking: "Checking",
  "Check status now": "Check status now",
  "Automatically checks every 10 seconds for up to 2 minutes.":
    "Automatically checks every 10 seconds for up to 2 minutes.",
  "Retrying classification…": "Retrying classification…",
  "Retry AI classification": "Retry AI classification",
  "This retries classification for this existing report; it does not submit another report.":
    "This retries classification for this existing report; it does not submit another report.",
  "Classification status: {status}.": "Classification status: {status}.",
  "We could not update classification status. Please try again.":
    "We could not update classification status. Please try again.",
  "Correct a report": "Correct a report",
  "Community report": "Community report",
  "Report a waste observation": "Report a waste observation",
  "Add one photo, confirm the location coordinates, and tell us when you observed it.":
    "Add one photo, confirm the location coordinates, and tell us when you observed it.",
  "This creates a new report linked to the original. The original report and its photo remain unchanged. A new photo is required.":
    "This creates a new report linked to the original. The original report and its photo remain unchanged. A new photo is required.",
  "Local draft · not sent to Mvuvi": "Local draft · not sent to Mvuvi",
  "Saving this draft on this device…": "Saving this draft on this device…",
  "Saved on this device. You can close the app and reopen it later.":
    "Saved on this device. You can close the app and reopen it later.",
  "This draft has not been submitted.": "This draft has not been submitted.",
  "You are offline. Reconnect, then choose Submit this draft.":
    "You are offline. Reconnect, then choose Submit this draft.",
  "Back to saved drafts": "Back to saved drafts",
  "The draft remains in this open form; try saving again after freeing device storage.":
    "The draft remains in this open form; try saving again after freeing device storage.",
  "Your session has ended. Sign in to continue.":
    "Your session has ended. Sign in to continue.",
  "Choose a photo no larger than 10 MiB.":
    "Choose a photo no larger than 10 MiB.",
  "The photo is too large. Your form is still here.":
    "The photo is too large. Your form is still here.",
  "Choose a JPEG, PNG, or WebP photo.": "Choose a JPEG, PNG, or WebP photo.",
  "This photo type is not supported. Your form is still here.":
    "This photo type is not supported. Your form is still here.",
  "This submission key was already used for different report details. Change the form and submit again.":
    "This submission key was already used for different report details. Change the form and submit again.",
  "Check the fields marked below. Your form data has been kept.":
    "Check the fields marked below. Your form data has been kept.",
  "We could not submit the report. Check your connection and try again; your form data has been kept.":
    "We could not submit the report. Check your connection and try again; your form data has been kept.",
  "Wait for the selected local draft to finish opening.":
    "Wait for the selected local draft to finish opening.",
  "Check the fields marked below before submitting.":
    "Check the fields marked below before submitting.",
  "Checking whether this account is still active…":
    "Checking whether this account is still active…",
  "This account changed in another tab. Reload this page or sign in again to continue.":
    "This account changed in another tab. Reload this page or sign in again to continue.",
  "Sign in again": "Sign in again",
  "Opening your local draft…": "Opening your local draft…",
  "Could not save or open this local draft on this device.":
    "Could not save or open this local draft on this device.",
  Photo: "Photo",
  "One JPEG, PNG, or WebP image. Maximum size 10 MiB. Your selected photo is sent privately with your report.":
    "One JPEG, PNG, or WebP image. Maximum size 10 MiB. Your selected photo is sent privately with your report.",
  "Preview of the photo selected for this report":
    "Preview of the photo selected for this report",
  "Replace photo": "Replace photo",
  "Date and time observed": "Date and time observed",
  "Observation location": "Observation location",
  "Choose whether to request one-time GPS or enter WGS84 coordinates. Mvuvi does not read photo metadata. When submitted, coordinates, source, and browser-estimated GPS accuracy are stored with your private report.":
    "Choose whether to request one-time GPS or enter WGS84 coordinates. Mvuvi does not read photo metadata. When submitted, coordinates, source, and browser-estimated GPS accuracy are stored with your private report.",
  "Use my current location": "Use my current location",
  "Getting location…": "Getting location…",
  "Approximate GPS accuracy": "Approximate GPS accuracy",
  "Check the coordinates against the place you observed before confirming.":
    "Check the coordinates against the place you observed before confirming.",
  "I confirm that the displayed WGS84 coordinates are correct for this observation.":
    "I confirm that the displayed WGS84 coordinates are correct for this observation.",
  "This browser does not support location. Enter coordinates manually.":
    "This browser does not support location. Enter coordinates manually.",
  "Location permission was denied. You can enter coordinates manually.":
    "Location permission was denied. You can enter coordinates manually.",
  "The location is temporarily unavailable. Enter coordinates manually.":
    "The location is temporarily unavailable. Enter coordinates manually.",
  "Getting location took too long. Try again or enter coordinates manually.":
    "Getting location took too long. Try again or enter coordinates manually.",
  "The browser returned an invalid location. Enter coordinates manually.":
    "The browser returned an invalid location. Enter coordinates manually.",
  "Location source": "Location source",
  "Browser geolocation": "Browser geolocation",
  "Manually entered": "Manually entered",
  Latitude: "Latitude",
  "WGS84, from −90 to 90": "WGS84, from −90 to 90",
  Longitude: "Longitude",
  "WGS84, from −180 to 180": "WGS84, from −180 to 180",

  "(optional)": "(optional)",
  "What did you notice about the waste?":
    "What did you notice about the waste?",
  "Maximum 1,000 Unicode code points.": "Maximum 1,000 Unicode code points.",
  "Saving draft…": "Saving draft…",
  "Save draft on this device": "Save draft on this device",
  "Submitting…": "Submitting…",
  "Draft submitted": "Draft submitted",
  "Submit this draft": "Submit this draft",
  "Submit correction": "Submit correction",
  "Submit report": "Submit report",
  "Your report and photo are private to your account. Submission is always explicit; this form does not submit in the background.":
    "Your report and photo are private to your account. Submission is always explicit; this form does not submit in the background.",
  "Your report was submitted.": "Your report was submitted.",
  "These are separate report states.": "These are separate report states.",
  "View this report": "View this report",
  "View report history": "View report history",
  "Choose one JPEG, PNG, or WebP photo.":
    "Choose one JPEG, PNG, or WebP photo.",
  "Enter the date and time you observed this.":
    "Enter the date and time you observed this.",
  "Enter a latitude between −90 and 90.":
    "Enter a latitude between −90 and 90.",
  "Enter a longitude between −180 and 180.":
    "Enter a longitude between −180 and 180.",
  "Confirm that these coordinates are correct for this observation.":
    "Confirm that these coordinates are correct for this observation.",
  "Provide an RFC 3339 timestamp with an offset.":
    "Provide an RFC 3339 timestamp with an offset.",
  "Provide a valid RFC 3339 timestamp with an offset.":
    "Provide a valid RFC 3339 timestamp with an offset.",
  "Provide confirmed latitude and longitude.":
    "Provide confirmed latitude and longitude.",
  "Latitude must be between -90 and 90.":
    "Latitude must be between -90 and 90.",
  "Longitude must be between -180 and 180.":
    "Longitude must be between -180 and 180.",
  "Confirm the reported coordinates.": "Confirm the reported coordinates.",
  "Description must be text.": "Description must be text.",
  "Description must be at most 1,000 characters.":
    "Description must be at most 1,000 characters.",
  "Provide one photo file.": "Provide one photo file.",
  "Description must be 1,000 Unicode code points or fewer.":
    "Description must be 1,000 Unicode code points or fewer.",
  "Please check this field and try again.":
    "Please check this field and try again.",
  "This local draft is unavailable for the signed-in account.":
    "This local draft is unavailable for the signed-in account.",
  "Could not open local draft storage.": "Could not open local draft storage.",
  "The draft could not be saved on this device.":
    "The draft could not be saved on this device.",
  "The local draft is not ready to submit.":
    "The local draft is not ready to submit.",
  "Could not read local drafts.": "Could not read local drafts.",
  "Could not open this local draft.": "Could not open this local draft.",
  "Could not save this local draft.": "Could not save this local draft.",
  "Could not remove this local draft.": "Could not remove this local draft.",
  "Could not remove this account’s local drafts.":
    "Could not remove this account’s local drafts.",
  "Could not safely remove this account’s local drafts.":
    "Could not safely remove this account’s local drafts.",
  "Could not remember the reporter account locally.":
    "Could not remember the reporter account locally.",
  "Could not read the local reporter account.":
    "Could not read the local reporter account.",
  "Saved drafts could not be loaded on this device.":
    "Saved drafts could not be loaded on this device.",
  "This draft could not be deleted from this device.":
    "This draft could not be deleted from this device.",
  "Checking this device for a reporter account…":
    "Checking this device for a reporter account…",
  "Local draft storage could not be opened.":
    "Local draft storage could not be opened.",
  "Offline draft workspace · server reports are not stored here.":
    "Offline draft workspace · server reports are not stored here.",
  "No reporter account is available offline":
    "No reporter account is available offline",
  "Sign in while connected to open this device’s drafts. Mvuvi does not store credentials or private server pages for offline use.":
    "Sign in while connected to open this device’s drafts. Mvuvi does not store credentials or private server pages for offline use.",
  "Sign in when online": "Sign in when online",
  "Offline reporting": "Offline reporting",
  "Create or reopen local drafts below. Submission is only available after you reconnect and choose to submit.":
    "Create or reopen local drafts below. Submission is only available after you reconnect and choose to submit.",
  "Create a local draft": "Create a local draft",
  "Report history and submitted report details need an internet connection.":
    "Report history and submitted report details need an internet connection.",
  "On this device": "On this device",
  "Saved local drafts": "Saved local drafts",
  "Local drafts have not been received by Mvuvi. Only this signed-in account can open them.":
    "Local drafts have not been received by Mvuvi. Only this signed-in account can open them.",
  "Open offline workspace": "Open offline workspace",
  "Create draft": "Create draft",
  "Loading local drafts…": "Loading local drafts…",
  "No unsent local drafts.": "No unsent local drafts.",
  "Incomplete waste observation": "Incomplete waste observation",
  "Local draft · not submitted": "Local draft · not submitted",
  " · photo not added": " · photo not added",
  "Last saved {date}": "Last saved {date}",
  Reopen: "Reopen",
  Delete: "Delete",
  recently: "recently",
  "Loading report…": "Loading report…",
  "We could not load this report.": "We could not load this report.",
  "Report status": "Report status",
  "Could not load the original report.": "Could not load the original report.",
  "The session has expired. Sign in again.":
    "The session has expired. Sign in again.",
  "Classification is queued. Your report has already been submitted.":
    "Classification is queued. Your report has already been submitted.",
  "Classification is processing. Your report has already been submitted.":
    "Classification is processing. Your report has already been submitted.",
  "An AI suggestion is available below. It is not a verified finding.":
    "An AI suggestion is available below. It is not a verified finding.",
  "The AI result needs review; the report remains submitted.":
    "The AI result needs review; the report remains submitted.",
  "AI classification failed. The accepted report remains available.":
    "AI classification failed. The accepted report remains available.",
  "Private reports for {email}": "Private reports for {email}",
  "Submitted {date}": "Submitted {date}",
  Unknown: "Unknown",
  "date unavailable": "date unavailable",
  Queued: "Queued",
  Processing: "Processing",
  "Result ready": "Result ready",
  "Needs review": "Needs review",
  Failed: "Failed",
  Score: "Score",
  "Loading…": "Loading…",
  "to view this private photo.": "to view this private photo.",
  "No waste was detected above the model threshold. You can still see the photo and description you submitted.":
    "No waste was detected above the model threshold. You can still see the photo and description you submitted.",
  "No waste was detected above the model threshold.":
    "No waste was detected above the model threshold.",
  "Scores are per-detection model confidence, not calibrated probabilities.":
    "Scores are per-detection model confidence, not calibrated probabilities.",
  "Processed in {count} ms.": "Processed in {count} ms.",
  "Suggestion outcome": "Suggestion outcome",
  "Classification complete": "Classification complete",
  "No waste detected": "No waste detected",
  "Classification attempts": "Classification attempts",
  "Classification attempts: {count}.": "Classification attempts: {count}.",
  "Only a failed classification can be retried.":
    "Only a failed classification can be retried.",
  Retryable: "Retryable",
  "Not retryable": "Not retryable",
  Waste: "Waste",
  "{percent}% confidence": "{percent}% confidence",
  "confidence unavailable": "confidence unavailable",
  "{count} region(s)": "{count} region(s)",
  "The classification service is temporarily unavailable.":
    "The classification service is temporarily unavailable.",
  "The classification service is overloaded right now.":
    "The classification service is overloaded right now.",
  "Classification hit an unexpected internal error.":
    "Classification hit an unexpected internal error.",
  "The uploaded photo could not be processed.":
    "The uploaded photo could not be processed.",
  "The classification request timed out.":
    "The classification request timed out.",
  "The classification model could not be loaded.":
    "The classification model could not be loaded.",
  "The report photo was unavailable for processing.":
    "The report photo was unavailable for processing.",
  "Model ID": "Model ID",
  "We could not reach the report service. Please try again.":
    "We could not reach the report service. Please try again.",
  "AI suggestion": "AI suggestion",
  All: "All",
  "Back to review queue": "Back to review queue",
  "Catch & sales": "Catch & sales",
  "Catch log": "Catch log",
  "Catch record saved.": "Catch record saved.",
  "Choose a JPEG, PNG, or WebP photo up to 10 MiB.":
    "Choose a JPEG, PNG, or WebP photo up to 10 MiB.",
  "Choose verified or rejected.": "Choose verified or rejected.",
  "Choose whether to request one-time GPS or enter WGS84 coordinates. Mvuvi does not read photo metadata. When submitted, coordinates, source, and browser-estimated GPS accuracy are stored with your private record.":
    "Choose whether to request one-time GPS or enter WGS84 coordinates. Mvuvi does not read photo metadata. When submitted, coordinates, source, and browser-estimated GPS accuracy are stored with your private record.",
  "Classification must be at most 200 characters.":
    "Classification must be at most 200 characters.",
  "Current decision": "Current decision",
  "Date and time of catch": "Date and time of catch",
  Decision: "Decision",
  "Decision reason must be at least 3 characters.":
    "Decision reason must be at least 3 characters.",
  "Decision reason must be at most 1,000 characters.":
    "Decision reason must be at most 1,000 characters.",
  "Decision saved.": "Decision saved.",
  "Enter a positive quantity.": "Enter a positive quantity.",
  "Enter a valid total value in KES.": "Enter a valid total value in KES.",
  "Enter the date and time of this catch.":
    "Enter the date and time of this catch.",
  "Enter the observed species.": "Enter the observed species.",
  "Enter the species or catch name.": "Enter the species or catch name.",
  "Field observations": "Field observations",
  "Common/local name": "Common or local name",
  "Use the name people use in your area. A scientific name is not needed.":
    "Use the name people use in your area. A scientific name is not needed.",
  "Enter the common/local name used in your area.":
    "Enter the common or local name used in your area.",
  "Local/common name:": "Local/common name:",
  "Fishing area": "Fishing area",
  "GPS accuracy": "GPS accuracy",
  Hazard: "Hazard",
  High: "High",
  "Human verification": "Human verification",
  "Inspect private reports and record a human decision. AI suggestions remain separate from verification.":
    "Inspect private reports and record a human decision. AI suggestions remain separate from verification.",
  "JPEG, PNG, or WebP, up to 10 MiB.": "JPEG, PNG, or WebP, up to 10 MiB.",
  "Keep a voluntary catch and sales record":
    "Keep a voluntary catch and sales record",
  "Load more catch records": "Load more catch records",
  "Load more observations": "Load more observations",
  "Loading catch records…": "Loading catch records…",
  "Loading observations…": "Loading observations…",
  "Loading reports…": "Loading reports…",
  Location: "Location",
  Low: "Low",
  Medium: "Medium",
  "Needs attention": "Needs attention",
  "No catch records yet.": "No catch records yet.",
  "No description provided.": "No description provided.",
  "No field observations yet.": "No field observations yet.",
  "No human decision yet.": "No human decision yet.",
  "No model labels are available.": "No model labels are available.",
  "No photo": "No photo",
  "Not reviewed": "Not reviewed",
  "Not specified": "Not specified",
  Notes: "Notes",
  "Observation saved.": "Observation saved.",
  "Observation type": "Observation type",
  "Observed {date}": "Observed {date}",
  "Only you can view these records.": "Only you can view these records.",
  "Open report": "Open report",
  Other: "Other",
  "Photo attached to this private observation":
    "Photo attached to this private observation",
  Pollution: "Pollution",
  Quantity: "Quantity",
  "Queue filter": "Queue filter",
  "Record an environmental observation": "Record an environmental observation",
  "What did you notice?": "What did you notice?",
  "Choose what you observed, add when and where, and save a private record.":
    "Choose what you observed, add when and where, and save a private record.",
  "Record decision": "Record decision",
  "Record pollution, species sightings, hazards, and other environmental observations during your normal work. These records are private to you.":
    "Record pollution, species sightings, hazards, and other environmental observations during your normal work. These records are private to you.",
  "Record what you caught and sold so the app can accept fisheries and economic data when reporting and analysis are connected. These records are private to you.":
    "Record what you caught and sold so the app can accept fisheries and economic data when reporting and analysis are connected. These records are private to you.",
  Rejected: "Rejected",
  "Report evidence": "Report evidence",
  "Review waste report": "Review waste report",
  "Save catch record": "Save catch record",
  "Save observation": "Save observation",
  "Saving catch record…": "Saving catch record…",
  "Saving decision…": "Saving decision…",
  "Saving observation…": "Saving observation…",
  Severity: "Severity",
  "Species name": "Species name",
  "Species or catch name": "Species or catch name",
  "Species sighting": "Species sighting",
  "The model output is a suggestion, not verification.":
    "The model output is a suggestion, not verification.",
  "Total value": "Total value",
  "Total value (KES)": "Total value (KES)",
  Unit: "Unit",
  Unreviewed: "Unreviewed",
  Verified: "Verified",
  "We could not load the review queue. Please try again.":
    "We could not load the review queue. Please try again.",
  "We could not load this report. Please try again.":
    "We could not load this report. Please try again.",
  "We could not save the catch record. Check the fields and try again.":
    "We could not save the catch record. Check the fields and try again.",
  "We could not save the decision. Check the fields and try again.":
    "We could not save the decision. Check the fields and try again.",
  "We could not save the observation. Check the fields and try again.":
    "We could not save the observation. Check the fields and try again.",
  "Your catch records": "Your catch records",
  "Your observations": "Your observations",
  "Your session has ended. Sign in again to continue.":
    "Your session has ended. Sign in again to continue.",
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
  "Explore coarse monthly aggregates of reviewed waste reports and reporter-submitted environmental observations. Unreviewed data is not verified.":
    "Explore coarse monthly aggregates of reviewed waste reports and reporter-submitted environmental observations. Unreviewed data is not verified.",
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
  "Opening the map sends your IP address and viewed map area to Stadia Maps. Only thresholded aggregate cells are displayed; no report payload is sent to the tile provider.":
    "Opening the map sends your IP address and viewed map area to Stadia Maps. Only thresholded aggregate cells are displayed; no report payload is sent to the tile provider.",
  "Map tiles are unavailable. Use the aggregated cell list below.":
    "Map tiles are unavailable. Use the aggregated cell list below.",
  "Aggregated issue cells": "Aggregated issue cells",
  "Verified waste reports": "Verified waste reports",
  "Waste reports awaiting review": "Waste reports awaiting review",
  "Rejected waste reports": "Rejected waste reports",
  "Reporter pollution observations": "Reporter pollution observations",
  "Reporter hazard observations": "Reporter hazard observations",
  "Reporter species sightings": "Reporter species sightings",
  "Other reporter observations": "Other reporter observations",
  reports: "reports",
  reporters: "reporters",
  Cell: "Cell",
  "Selected issue cell": "Selected issue cell",
  "Selected cell summary": "Selected cell summary",
  "Distinct reporters": "Distinct reporters",
  "Grid cell": "Grid cell",
  "Choose an eligible cell to inspect its aggregate.":
    "Choose an eligible cell to inspect its aggregate.",
  "A verified report is a reviewer decision only. It does not indicate cleanup, enforcement, or incident resolution.":
    "A verified report is a reviewer decision only. It does not indicate cleanup, enforcement, or incident resolution.",
  "Open interactive demo": "Open interactive demo",
  "Try the interactive judge demo": "Try the interactive judge demo",
  "Mvuvi field-to-response demo": "Mvuvi field-to-response demo",
  "Choose a station and try the workflow yourself. Every case, reading, menu response, and map layer here is a local fictional demo; nothing is submitted or sent to a service.":
    "Choose a station and try the workflow yourself. Every case, reading, menu response, and map layer here is a local fictional demo; nothing is submitted or sent to a service.",
  "Prototype boundary: this page does not contact mobile networks, sensors, government offices, satellite providers, or the Mvuvi database. The satellite layer is not connected; no imagery is simulated as real.":
    "Prototype boundary: this page does not contact mobile networks, sensors, government offices, satellite providers, or the Mvuvi database. The satellite layer is not connected; no imagery is simulated as real.",
  "Choose a demo station": "Choose a demo station",
  "Feature-phone USSD": "Feature-phone USSD",
  "Fisheries station": "Fisheries station",
  "Agency workload": "Agency workload",
  "GIS layer explorer": "GIS layer explorer",
  "For account access, ask the Mvuvi team for assistance.":
    "For account access, ask the Mvuvi team for assistance.",
  "Historical catch notes": "Historical catch notes",
  "Historical observations": "Historical observations",
  "Historical records remain available. Ask Mvuvi for help with new records or corrections.":
    "Historical records remain available. Ask Mvuvi for help with new records or corrections.",
  "Ask the Mvuvi team for assistance with a correction.":
    "Ask the Mvuvi team for assistance with a correction.",
  "Online assistance requests and assisted finance updates are not yet available. No message is sent from this screen.":
    "Online assistance requests and assisted finance updates are not yet available. No message is sent from this screen.",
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
  "Species model assistance": "Species model assistance",
  "Species suggestions — not the landing species":
    "Species suggestions — not the landing species",
  "Species recorded on landing": "Species recorded on landing",
  "Suggestions and human selections below are context only; they do not replace this recorded species.":
    "Suggestions and human selections below are context only; they do not replace this recorded species.",
  "Human selection (context only)": "Human selection (context only)",
  "Model suggestions are optional and remain separate from the saved species. The workspace offers a nonfinancial JSON weighing record.":
    "Model suggestions are optional and remain separate from the saved species. The workspace offers a nonfinancial JSON weighing record.",
  "Model suggestions are optional and remain separate from the saved species. A nonfinancial weighing slip is not yet available.":
    "Model suggestions are optional and remain separate from the saved species. A nonfinancial weighing slip is not yet available.",
  "Not run in this preview": "Not run in this preview",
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
  "Human selection": "Human selection",
  "Analysing original image…": "Analysing original image…",
  "Run model again": "Run model again",
  "Analyse original image": "Analyse original image",
  "A model suggestion is not human verification. Review can continue without the model.":
    "A model suggestion is not human verification. Review can continue without the model.",
  "Model analysis was unavailable or could not be saved. Retry or continue human review.":
    "Model analysis was unavailable or could not be saved. Retry or continue human review.",
  "No model match; this does not mean the area is clean.":
    "No model match; this does not mean the area is clean.",
  "Model suggests evidence needs review":
    "Model suggests evidence needs review",
  "Model suggestion available": "Model suggestion available",
  "Maximum detection confidence": "Maximum detection confidence",
  "Top detection score (not a probability)":
    "Top detection score (not a probability)",
  detections: "detections",
  Analysed: "Analysed",
  Landing: "Landing",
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
  "Staff transcription does not independently verify payment.":
    "Staff transcription does not independently verify payment.",
  Received: "Received",
  "Sale amount": "Sale amount",
  "Mvuvi-operated coastal service": "Mvuvi-operated coastal service",
  "Mvuvi supports fishers and assigned teams with landing records, coastal information, and reviewed environmental evidence.":
    "Mvuvi supports fishers and assigned teams with landing records, coastal information, and reviewed environmental evidence.",
  "This preview is fictional and does not access, save, or send real records. Sign in to use an assigned workspace.":
    "This preview is fictional and does not access, save, or send real records. Sign in to use an assigned workspace.",
  "Explore the service": "Explore the service",
  "Assisted landing and separate checking":
    "Assisted landing and separate checking",
  "A Mvuvi attendant records a participant, trip and species weights; a separate authorised checker reviews the record.":
    "A Mvuvi attendant records a participant, trip and species weights; a separate authorised checker reviews the record.",
  "Manual and browser-generated samples are available locally. No physical scale or live simulator connection is claimed.":
    "Manual and browser-generated samples are available locally. No physical scale or live simulator connection is claimed.",
  "Species model linkage and nonfinancial slip are not yet available in this preview.":
    "Species model linkage and nonfinancial slip are not yet available in this preview.",
  "Open an assigned workspace": "Open an assigned workspace",
  "The fisher workspace offers coarse-area weather and wave forecasts with source and update times. Forecasts do not guarantee safe conditions.":
    "The fisher workspace offers coarse-area weather and wave forecasts with source and update times. Forecasts do not guarantee safe conditions.",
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
  "Environmental review walkthrough": "Environmental review walkthrough",
  "Product areas represented here": "Product areas represented here",
  "Fisher records are personal; station weight checks and personal finances stay separate.":
    "Fisher records are personal; station weight checks and personal finances stay separate.",
  "Capture, verification, and correction history are demonstrated separately; simulated readings are not field measurements.":
    "Capture, verification, and correction history are demonstrated separately; simulated readings are not field measurements.",
  "Environmental intake and review are distinct. A prepared referral is not a sent referral.":
    "Environmental intake and review are distinct. A prepared referral is not a sent referral.",
  "Synthetic dashboard preview": "Synthetic dashboard preview",
  "Example landing": "Example landing",
  "Personal landing records": "Personal landing records",
  "Fisher account only": "Fisher account only",
  "BMU weight-check status": "BMU weight-check status",
  "Separate from fisher finances": "Separate from fisher finances",
  "Finance details are private": "Finance details are private",
  "No financial amount is displayed in this public example.":
    "No financial amount is displayed in this public example.",
  "Missing financial details remain unknown; no totals are invented.":
    "Missing financial details remain unknown; no totals are invented.",
  "This is a synthetic interface example, not an account or a saved record.":
    "This is a synthetic interface example, not an account or a saved record.",
  "Environmental workflow preview": "Environmental workflow preview",
  "Evidence source": "Evidence source",
  "Synthetic placeholder": "Synthetic placeholder",
  "Human review": "Human review",
  "Awaiting demo step": "Awaiting demo step",
  "Simulated in this page": "Simulated in this page",
  "Referral status": "Referral status",
  "Not prepared": "Not prepared",
  "Prepared · not sent": "Prepared · not sent",
  "Simulate human review": "Simulate human review",
  "Prepare referral preview": "Prepare referral preview",
  "Reset this example": "Reset this example",
  "These controls update only this local demo state. No model runs, evidence is saved, official decision is made, or referral is dispatched.":
    "These controls update only this local demo state. No model runs, evidence is saved, official decision is made, or referral is dispatched.",
  "Coastal presentation scene": "Coastal presentation scene",
  "Illustrative three-dimensional coastal scene, not a map or field image.":
    "Illustrative three-dimensional coastal scene, not a map or field image.",
  "This scene is decorative and illustrative; it is not live GIS, satellite imagery, or a field measurement.":
    "This scene is decorative and illustrative; it is not live GIS, satellite imagery, or a field measurement.",
  "Pause scene motion": "Pause scene motion",
  "Resume scene motion": "Resume scene motion",
  "Motion is paused by your system preference.":
    "Motion is paused by your system preference.",
  "Scene rendering unavailable; static illustration shown.":
    "Scene rendering unavailable; static illustration shown.",
  "NO SIGN-IN": "NO SIGN-IN",
  "LOCAL ONLY": "LOCAL ONLY",
  "RESET ANYTIME": "RESET ANYTIME",
  "Interactive demo station": "Interactive demo station",
  "All cases and readings are fictional and stay in this browser page. Nothing is submitted, sent, or saved.":
    "All cases and readings are fictional and stay in this browser page. Nothing is submitted, sent, or saved.",
  "Choose a GIS layer": "Choose a GIS layer",
  "Layer overview": "Layer overview",
  "Report cells (demo)": "Report cells (demo)",
  "Forecast context (demo)": "Forecast context (demo)",
  "Satellite access": "Satellite access",
  "Illustrative layer explorer": "Illustrative layer explorer",
  "GIS layers, kept separate": "GIS layers, kept separate",
  "Switch between schematic layers to see the intended workflow. Demo cells and labels are invented; this is not a live map, satellite image, forecast, or report feed.":
    "Switch between schematic layers to see the intended workflow. Demo cells and labels are invented; this is not a live map, satellite image, forecast, or report feed.",
  "Actual satellite scenes need an approved Google Earth Engine project and collection, or a separately approved imagery provider and terms. No scene is drawn here.":
    "Actual satellite scenes need an approved Google Earth Engine project and collection, or a separately approved imagery provider and terms. No scene is drawn here.",
  "Schematic coastal map demo": "Schematic coastal map demo",
  "SCHEMATIC · FICTIONAL DEMO ZONE": "SCHEMATIC · FICTIONAL DEMO ZONE",
  "Not satellite imagery": "Not satellite imagery",
  "Illustrative coastline · no real coordinates":
    "Illustrative coastline · no real coordinates",
  "Satellite layer not connected": "Satellite layer not connected",
  "This control explains the missing integration; it does not show cached, mocked, or substituted imagery. Provide an approved GEE project/source or approve an alternative provider before connecting scenes.":
    "This control explains the missing integration; it does not show cached, mocked, or substituted imagery. Provide an approved GEE project/source or approve an alternative provider before connecting scenes.",
  "One evidence layer at a time": "One evidence layer at a time",
  "Report cells would come only from privacy-thresholded submissions. Forecasts are environmental context. Neither layer proves pollution or changes the other layer's counts.":
    "Report cells would come only from privacy-thresholded submissions. Forecasts are environmental context. Neither layer proves pollution or changes the other layer's counts.",
  "Demo cell A": "Demo cell A",
  "Demo cell B": "Demo cell B",
  "Demo cell C": "Demo cell C",
  "synthetic only": "synthetic only",
  "Environmental context · demo": "Environmental context · demo",
  "Forecasts describe conditions, not waste reports.":
    "Forecasts describe conditions, not waste reports.",
  "Satellite access check": "Satellite access check",
  "No imagery request is made from this demo.":
    "No imagery request is made from this demo.",
  "Layer separation": "Layer separation",
  "Report evidence, forecast context, and imagery are separate layers.":
    "Report evidence, forecast context, and imagery are separate layers.",
  "Agency and government workload": "Agency and government workload",
  "Try a local queue, triage a fictional case, and walk it through acknowledgement, action, and closure. This is not connected to a government office or partner.":
    "Try a local queue, triage a fictional case, and walk it through acknowledgement, action, and closure. This is not connected to a government office or partner.",
  "All three cases and queue counts are invented and live only in this page's memory. Nothing is read from reports or sent to an organization, notification service, or database. Reset or reload to clear the demo.":
    "All three cases and queue counts are invented and live only in this page's memory. Nothing is read from reports or sent to an organization, notification service, or database. Reset or reload to clear the demo.",
  "Simulated workload summary": "Simulated workload summary",
  "Awaiting triage": "Awaiting triage",
  "Active simulations": "Active simulations",
  "Completed in this demo": "Completed in this demo",
  "Agency work queue · simulation": "Agency work queue · simulation",
  "DEMO DATA": "DEMO DATA",
  "Select a fictional case to review its local status.":
    "Select a fictional case to review its local status.",
  "Shoreline debris assessment": "Shoreline debris assessment",
  "Fictional coast sector A": "Fictional coast sector A",
  "Waste observation (synthetic)": "Waste observation (synthetic)",
  "Illustrative report summary. No real photo, report, coordinates, or person is attached.":
    "Illustrative report summary. No real photo, report, coordinates, or person is attached.",
  "Human review is simulated for this case only.":
    "Human review is simulated for this case only.",
  "Drainage outlet follow-up": "Drainage outlet follow-up",
  "Fictional coast sector B": "Fictional coast sector B",
  "Environmental observation (synthetic)":
    "Environmental observation (synthetic)",
  "Invented follow-up example for testing a referral workflow. No agency has received it.":
    "Invented follow-up example for testing a referral workflow. No agency has received it.",
  "No environmental incident has been verified.":
    "No environmental incident has been verified.",
  "Fishing-gear collection check": "Fishing-gear collection check",
  "Fictional coast sector C": "Fictional coast sector C",
  "Community observation (synthetic)": "Community observation (synthetic)",
  "Fictional scenario for demonstrating a monitor-and-follow-up action.":
    "Fictional scenario for demonstrating a monitor-and-follow-up action.",
  "No catch or species data is included.":
    "No catch or species data is included.",
  "FICTIONAL CASE": "FICTIONAL CASE",
  "Area · fictional": "Area · fictional",
  "Case type": "Case type",
  "AI suggestion · simulated": "AI suggestion · simulated",
  "Example only; not a model result.": "Example only; not a model result.",
  "Human review · simulated": "Human review · simulated",
  "Route to (simulation only)": "Route to (simulation only)",
  "Proposed next action": "Proposed next action",
  "Activity for this demo case": "Activity for this demo case",
  "Reset all demo cases": "Reset all demo cases",
  "County environment desk (simulation)":
    "County environment desk (simulation)",
  "Public agency desk (simulation)": "Public agency desk (simulation)",
  "Demo acknowledgement recorded for {organization}.":
    "Demo acknowledgement recorded for {organization}.",
  "Map layers": "Map layers",
  "Generate next synthetic reading": "Generate next synthetic reading",
  "Demo cycle {count}": "Demo cycle {count}",
  "Synthetic scenario A — no sensor/API connected":
    "Synthetic scenario A — no sensor/API connected",
  "Synthetic scenario B — no sensor/API connected":
    "Synthetic scenario B — no sensor/API connected",
  "Synthetic scenario C — no sensor/API connected":
    "Synthetic scenario C — no sensor/API connected",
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
  "Needs correction": "Needs correction",
  "The attendant who entered the record should correct it and resubmit; the checker’s reason remains in history.":
    "The attendant who entered the record should correct it and resubmit; the checker’s reason remains in history.",
  "A Mvuvi account email is optional. Leave it blank for assisted service; the unlinked landing remains site-only and cannot appear in another fisher’s account.":
    "A Mvuvi account email is optional. Leave it blank for assisted service; the unlinked landing remains site-only and cannot appear in another fisher’s account.",
  "Participant link": "Participant link",
  "Unlinked — assisted service": "Unlinked — assisted service",
  "Checker’s reason": "Checker’s reason",
  "Proposed correction — original checked values remain active":
    "Proposed correction — original checked values remain active",
  "Attendant’s reason": "Attendant’s reason",
  "Change and checking history": "Change and checking history",
  "Saved version": "Saved version",
  "Submitted version": "Submitted version",
  Original: "Original",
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
  "Check each species name and weight. Keep net weight or enter both gross and tare.":
    "Check each species name and weight. Keep net weight or enter both gross and tare.",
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
  "Landing entry steps": "Landing entry steps",
  Participant: "Participant",
  Trip: "Trip",
  "Review and save": "Review and save",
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
  "Manual entry is not a connected scale. Device readings are optional and not field-ready here.":
    "Manual entry is not a connected scale. Device readings are optional and not field-ready here.",
  "Review before saving": "Review before saving",
  "manual entry": "manual entry",
  gross: "gross",
  tare: "tare",
  unknown: "unknown",
  "Unknown details remain blank. Weights are manually entered and require a separate check.":
    "Unknown details remain blank. Weights are manually entered and require a separate check.",
  "Unknown details remain blank. A separate checker must verify this landing.":
    "Unknown details remain blank. A separate checker must verify this landing.",
  "Why does this record need correction?":
    "Why does this record need correction?",
  "The checked values remain active until a separate checker approves. This correction is a manual entry, not a new scale reading. The old source and version stay in history.":
    "The checked values remain active until a separate checker approves. This correction is a manual entry, not a new scale reading. The old source and version stay in history.",
  "Not yet confirmed by server. Do not change this draft; retry the same save safely.":
    "Not yet confirmed by server. Do not change this draft; retry the same save safely.",
  Back: "Back",
  "Cancel correction": "Cancel correction",
  "Retry same save": "Retry same save",
  "Resubmit for checking": "Resubmit for checking",
  "Submit correction for checking": "Submit correction for checking",
  "Money you marked received": "Money you marked received",
  "This total uses your own sale and cost entries; Mvuvi has not independently confirmed payment. Net appears only when you mark money received and mark all costs entered.":
    "This total uses your own sale and cost entries; Mvuvi has not independently confirmed payment. Net appears only when you mark money received and mark all costs entered.",
  "BMU weight check: verified": "BMU weight check: verified",
  "Correction awaiting a separate check":
    "Correction awaiting a separate check",
  "BMU returned this for correction": "BMU returned this for correction",
  "BMU weight check: pending": "BMU weight check: pending",
  "Sale/cost record": "Sale/cost record",
  "Complete — fisher entered": "Complete — fisher entered",
  "Incomplete — fisher entries missing": "Incomplete — fisher entries missing",
  "Sale status you report": "Sale status you report",
  "I report money received": "I report money received",
  "Sale amount you report (KES)": "Sale amount you report (KES)",
  "You enter sale and cost details yourself. Payment is not independently confirmed; net is shown only when you report money received and confirm all direct costs are entered.":
    "You enter sale and cost details yourself. Payment is not independently confirmed; net is shown only when you report money received and confirm all direct costs are entered.",
  "Image upload was not confirmed.": "Image upload was not confirmed.",
  "The server response could not be read. Retry the same upload to confirm its saved reference.":
    "The server response could not be read. Retry the same upload to confirm its saved reference.",
  "Image saved on the server as {reference}; awaiting human review.":
    "Image saved on the server as {reference}; awaiting human review.",
  "Connection lost before confirmation. Your original file and details are held; retry the same upload safely.":
    "Connection lost before confirmation. Your original file and details are held; retry the same upload safely.",
  "Manual image import completes this workflow without GPS, AI or a drone service. Unknown location stays unknown; a human reviewer still decides.":
    "Manual image import completes this workflow without GPS, AI or a drone service. Unknown location stays unknown; a human reviewer still decides.",
  "Retry same upload": "Retry same upload",
  "No records are waiting for review.": "No records are waiting for review.",
  "No records in this status yet.": "No records in this status yet.",
  "Prepared—not sent": "Prepared—not sent",
  "Intended recipient": "Intended recipient",
  "Preparing or downloading this package does not contact the selected organisation. Status remains prepared—not sent.":
    "Preparing or downloading this package does not contact the selected organisation. Status remains prepared—not sent.",
  buckets: "buckets",
  crates: "crates",
  kg: "kg",
  pieces: "pieces",
} as const;

const swahiliMessages: Record<keyof typeof englishMessages, string> = {
  ...reviewSwahili,
  ...tripSwahili,
  ...bmuSwahili,
  ...zoneAlertSwahili,
  ...analyticsSwahili,
  ...droneSwahili,
  "Open map": "Fungua ramani",
  "Close map": "Funga ramani",
  "Loading map…": "Inapakia ramani…",
  "Observation location map": "Ramani ya eneo la uchunguzi",
  "Opening the map shares your IP address and viewed map area with Stadia Maps. No photos, account details, report IDs, or descriptions are sent. Manual coordinates and GPS remain available without opening the map.":
    "Kufungua ramani kunashiriki anwani yako ya IP na eneo la ramani unalotazama na Stadia Maps. Hakuna picha, taarifa za akaunti, vitambulisho vya ripoti, au maelezo yanayotumwa. Unaweza kuingiza viwianishi mwenyewe au kutumia GPS bila kufungua ramani.",
  "The map is unavailable. Check your connection or enter coordinates manually. GPS is still available.":
    "Ramani haipatikani. Angalia muunganisho wako au ingiza viwianishi mwenyewe. GPS bado inapatikana.",
  "Click the map to choose a location, or use the latitude and longitude fields below with your keyboard. Confirm the coordinates before submitting.":
    "Bofya ramani kuchagua eneo, au tumia sehemu za latitudo na longitudo hapa chini kwa kibodi yako. Thibitisha viwianishi kabla ya kuwasilisha.",
  "Select language": "Chagua lugha",
  Language: "Lugha",
  "Mvuvi account": "Akaunti ya Mvuvi",
  "Mvuvi reporter": "Mtoa taarifa wa Mvuvi",
  "Please wait…": "Tafadhali subiri…",
  "Mvuvi home": "Ukurasa wa mwanzo wa Mvuvi",
  "Already registered?": "Umesajiliwa tayari?",
  "Sign in": "Ingia",
  "New to Mvuvi?": "Je, wewe ni mgeni kwa Mvuvi?",
  "Create an account": "Fungua akaunti",
  "Forgot password?": "Umesahau nenosiri?",
  "Back to sign in": "Rudi kwenye kuingia",
  "Request another reset link": "Omba kiungo kingine cha kuweka upya nenosiri",
  "Continue to sign in": "Endelea kuingia",
  "Your password has been changed. Sign in with your new password.":
    "Nenosiri lako limebadilishwa. Ingia ukitumia nenosiri lako jipya.",
  "That reset link may have expired. You can request another one below.":
    "Kiungo hicho cha kuweka upya huenda kimeisha muda. Unaweza kuomba kingine hapa chini.",
  "Check your inbox": "Angalia kikasha chako cha barua pepe",
  "Verify your email": "Thibitisha barua pepe yako",
  "Open the one-time link sent to your email address. Once verified, come back here to sign in to your reporter account.":
    "Fungua kiungo cha matumizi ya mara moja kilichotumwa kwa barua pepe yako. Baada ya kuthibitisha, rudi hapa uingie kwenye akaunti yako ya mtoa taarifa.",
  "Join Mvuvi": "Jiunge na Mvuvi",
  "Create an account to keep your community reports linked to you.":
    "Fungua akaunti ili taarifa zako za jamii zihusishwe nawe.",
  "Create reporter account": "Fungua akaunti ya mtoa taarifa",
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
  "Use 8–128 characters.": "Tumia herufi au alama 8–128.",
  "Enter your name and a valid email address. Passwords must be 8–128 characters.":
    "Weka jina lako na anwani sahihi ya barua pepe. Nenosiri lazima liwe na herufi au alama 8–128.",
  "We could not create the account. Check your details and try again.":
    "Hatukuweza kufungua akaunti. Kagua taarifa zako kisha ujaribu tena.",
  "If this email can be registered, a verification link is on its way. Open it to activate your reporter account, then sign in.":
    "Ikiwa anwani hii ya barua pepe inaweza kusajiliwa, kiungo cha uthibitisho kinatumwa. Kifungue ili kuamilisha akaunti yako ya mtoa taarifa, kisha ingia.",
  "We could not create the account. Check your connection and try again.":
    "Hatukuweza kufungua akaunti. Kagua muunganisho wako kisha ujaribu tena.",
  "Create your personal Mvuvi account. BMU and environmental staff access must be assigned separately.":
    "Tengeneza akaunti yako binafsi ya Mvuvi. Ruhusa za wafanyakazi wa BMU au mazingira lazima zitolewe kando.",
  "Create Mvuvi account": "Tengeneza akaunti ya Mvuvi",
  "If this email can be registered, a verification link is on its way. Open it to activate your Mvuvi account, then sign in. BMU or environmental staff access is assigned separately.":
    "Ikiwa barua pepe hii inaweza kusajiliwa, kiungo cha uthibitisho kitatumwa. Fungua kiungo hicho ili uwashe akaunti yako ya Mvuvi, kisha uingie. Ruhusa za wafanyakazi wa BMU au mazingira hutolewa kando.",
  "Sign in to open your fishing, BMU or coastal-waste workspace.":
    "Ingia ili kufungua eneo lako la uvuvi, BMU au ushahidi wa taka za pwani.",
  "Choose a new password for your Mvuvi account.":
    "Chagua nenosiri jipya la akaunti yako ya Mvuvi.",
  "Open the one-time link sent to your email address. Once verified, come back here to sign in to Mvuvi.":
    "Fungua kiungo cha mara moja kilichotumwa kwenye barua pepe yako. Baada ya kuthibitisha, rudi hapa uingie kwenye Mvuvi.",
  "Welcome back": "Karibu tena",
  "Sign in to continue to your private reporter space.":
    "Ingia ili uendelee kwenye sehemu yako ya faragha ya mtoa taarifa.",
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
  "Enter matching passwords between 8 and 128 characters long.":
    "Weka manenosiri yanayolingana yenye herufi au alama 8 hadi 128.",
  "This reset link is invalid or expired. Request a new one.":
    "Kiungo hiki cha kuweka upya si sahihi au muda wake umeisha. Omba kingine.",
  "Choose a new password for your reporter account.":
    "Chagua nenosiri jipya la akaunti yako ya mtoa taarifa.",
  "Save new password": "Hifadhi nenosiri jipya",
  "Choose a new password": "Chagua nenosiri jipya",
  "New password": "Nenosiri jipya",
  "Confirm new password": "Thibitisha nenosiri jipya",
  "We could not change the password. Check your connection and try again.":
    "Hatukuweza kubadilisha nenosiri. Kagua muunganisho wako kisha ujaribu tena.",
  "Your private reports": "Taarifa zako za faragha",
  "Private reports for": "Taarifa za faragha za",
  "Reporter navigation": "Urambazaji wa mtoa taarifa",
  "Primary navigation": "Urambazaji mkuu",
  More: "Zaidi",
  Report: "Ripoti",
  Observe: "Angalia",
  Catch: "Samaki",
  "Close navigation": "Funga urambazaji",
  "Open navigation": "Fungua urambazaji",
  Reports: "Taarifa",
  Home: "Nyumbani",
  "View your report history": "Tazama historia ya taarifa zako",
  "Offline workspace": "Sehemu ya kazi bila mtandao",
  "Fish species demo": "Onyesho la utambuzi wa samaki",
  "Two-model demo": "Onyesho la miundo miwili",
  "Prototype demos": "Maonyesho ya majaribio",
  "Open waste report form": "Fungua fomu ya taarifa za taka",
  "The photo and model results are not carried over; select the photo again and submit it separately.":
    "Picha na matokeo ya muundo havihamishwi; chagua picha tena na uiwasilishe kivyake.",
  "If you independently confirm the sighting, you can record it as a private field observation. This demo does not transfer its suggestion.":
    "Ukithibitisha mwenyewe ulichokiona, unaweza kukirekodi kama uchunguzi wa faragha. Onyesho hili halihamishi pendekezo lake.",
  "Open field observations": "Fungua uchunguzi wa eneo",
  "Local model demo": "Onyesho la miundo ya ndani",
  "Two-model photo demo": "Onyesho la picha la miundo miwili",
  "Send one selected photo to the waste and fish models independently.":
    "Tuma picha moja iliyochaguliwa kwa miundo ya taka na samaki kila mmoja kivyake.",
  "Photo for both models": "Picha ya miundo yote miwili",
  "Demo limits": "Mipaka ya onyesho",
  "Waste output is an AI suggestion, not a verified finding. The fish model classifies the whole image; it does not locate individual fish and is not validated for schools or mixed catches.":
    "Matokeo ya taka ni pendekezo la AI, si uthibitisho. Muundo wa samaki huainisha picha nzima; hautambui mahali pa kila samaki na haujathibitishwa kwa makundi au samaki mchanganyiko.",
  "This demo does not create a report or save the photo or results. Use the waste-report flow to submit an observation for human review.":
    "Onyesho hili haliundi taarifa wala kuhifadhi picha au matokeo. Tumia utaratibu wa kuripoti taka kutuma uchunguzi kwa ukaguzi wa mtu.",
  "This demo does not create a report or save the photo or results.":
    "Onyesho hili haliundi taarifa wala kuhifadhi picha au matokeo.",
  "Selected photo preview": "Onyesho la awali la picha iliyochaguliwa",
  "Running both models…": "Inaendesha miundo yote miwili…",
  "Run both model suggestions": "Pata mapendekezo ya miundo yote miwili",
  "Independent model results": "Matokeo tofauti ya kila muundo",
  "Waste-model suggestion": "Pendekezo la muundo wa taka",
  "Fish-species suggestion": "Pendekezo la aina ya samaki",
  "Both models could not process this photo.":
    "Miundo yote miwili haikuweza kuchakata picha hii.",
  "The model services returned an invalid response.":
    "Huduma za miundo zimerejesha jibu lisilo sahihi.",
  "This model did not return a result.": "Muundo huu haukurejesha matokeo.",
  "Ranking scores are uncalibrated and are not probabilities.":
    "Alama za upangaji hazijakalibishwa na si uwezekano wa uhakika.",
  "Request reference": "Namba ya rejea ya ombi",
  "{count} waste region(s) suggested":
    "Maeneo {count} ya taka yaliyopendekezwa",
  "regions: {count}": "maeneo: {count}",
  "model score": "alama ya muundo",
  "Hackathon demo": "Onyesho la hackathon",
  "Fish species suggestions": "Mapendekezo ya aina za samaki",
  "Use one clear photo with a single visible fish. The model returns up to three candidate species.":
    "Tumia picha moja iliyo wazi yenye samaki mmoja anayeonekana. Muundo utatoa hadi mapendekezo matatu ya aina za samaki.",
  "Fish photo": "Picha ya samaki",
  "The photo is sent to the local demo model for this request and is not saved as a Mvuvi report.":
    "Picha inatumwa kwa muundo wa onyesho kwa ombi hili pekee na haihifadhiwi kama taarifa ya Mvuvi.",
  "Selected fish photo preview":
    "Onyesho la awali la picha ya samaki iliyochaguliwa",
  "Checking the fish photo…": "Inakagua picha ya samaki…",
  "Suggest species": "Pendekeza aina",
  "The fish photo could not be classified. Try again.":
    "Picha ya samaki haikuweza kuainishwa. Jaribu tena.",
  "The fish-species service returned an invalid response.":
    "Huduma ya aina za samaki imerudisha jibu lisilo sahihi.",
  "Candidate species — confirm before relying on the result":
    "Aina za samaki zinazowezekana — thibitisha kabla ya kutegemea matokeo",
  "ranking score": "alama ya upangaji",
  "No reference profile is available for this label.":
    "Hakuna maelezo ya rejea yaliyopo kwa jina hili.",
  "Kiswahili names recorded in source":
    "Majina ya Kiswahili yaliyo kwenye chanzo",
  "No Kiswahili name is recorded in these references.":
    "Hakuna jina la Kiswahili lililorekodiwa katika marejeo haya.",
  "Species facts and sources": "Ukweli kuhusu samaki na vyanzo",
  Family: "Familia",
  "Habitat and depth": "Makazi na kina cha maji",
  "Recorded range summary": "Muhtasari wa eneo la usambazaji lililorekodiwa",
  "Maximum recorded length": "Urefu wa juu uliorekodiwa",
  "total length": "urefu wote kuanzia kichwa hadi mkia",
  "fork length": "urefu kuanzia pua hadi uma wa mkia",
  "standard length": "urefu kuanzia pua hadi mwanzo wa mkia",
  "Names are source-listed for Kenya or Tanzania, not validated by Mombasa landing-site communities; a local name can be shared by different species. Source facts are in English, and maximum lengths are reported records, not typical catch sizes.":
    "Majina haya yameorodheshwa na chanzo kwa Kenya au Tanzania, lakini hayajathibitishwa na jamii za maeneo ya kutua samaki Mombasa; jina la eneo linaweza kutumiwa kwa aina tofauti. Maelezo ya chanzo yako kwa Kiingereza, na urefu wa juu ni rekodi zilizoripotiwa, si ukubwa wa kawaida wa samaki wanaovuliwa.",
  "FishBase species record": "Rekodi ya aina ya samaki katika FishBase",
  "iNaturalist common-name record":
    "Rekodi ya jina la kawaida katika iNaturalist",
  "Reference data snapshot": "Tarehe ya data ya marejeo",
  "Scores are uncalibrated ranking scores, not probabilities. This demo is not validated for schools, mixed catches, or fish outside its trained classes.":
    "Alama hizi hazijarekebishwa kuwa uwezekano. Onyesho hili halijathibitishwa kwa makundi ya samaki, samaki wa aina nyingi kwenye picha moja, au aina ambazo muundo haujafundishwa.",
  "New report": "Taarifa mpya",
  "Sign out": "Toka",
  "Signing out…": "Unatoka…",
  "Your account changed in another tab. Refresh this page before signing out; no drafts were removed.":
    "Akaunti yako imebadilika kwenye kichupo kingine. Pakia upya ukurasa huu kabla ya kutoka; rasimu hazijaondolewa.",
  "Could not check local drafts. Sign-out is paused so unsent work is not removed unexpectedly.":
    "Hatukuweza kukagua rasimu za kwenye kifaa. Kutoa akaunti kumesitishwa ili kazi ambayo haijatumwa isiondolewe bila kutarajia.",
  "Your drafts were discarded, but sign-out failed. Your session is still active.":
    "Rasimu zako zimetupwa, lakini kutoka hakukufaulu. Kipindi chako cha kuingia bado kinaendelea.",
  "Sign-out failed. Check your connection and try again.":
    "Kutoa akaunti hakukufaulu. Kagua muunganisho wako kisha ujaribu tena.",
  "Your drafts may have been discarded, but sign-out could not finish. Check your connection.":
    "Huenda rasimu zako zimetupwa, lakini kutoka hakukukamilika. Kagua muunganisho wako.",
  "Unsent local drafts": "Rasimu za kwenye kifaa ambazo hazijatumwa",
  "You have {count} unsent draft(s) on this device. Cancel keeps your session and drafts. Confirmed discard deletes only this account’s drafts before signing out.":
    "Una rasimu {count} ambazo hazijatumwa kwenye kifaa hiki. Ukighairi, utaendelea kutumia akaunti yako na rasimu zitabaki. Ukithibitisha kuzitupa, rasimu za akaunti hii pekee zitafutwa kabla ya kutoka.",
  Cancel: "Ghairi",
  "Discard drafts and sign out": "Tupa rasimu na utoke",
  "Concept preview": "Muhtasari wa dhana",
  "Blue Economy sandbox": "Mazingira ya majaribio ya Uchumi wa Bahari",
  "Explore the Blue Economy sandbox":
    "Gundua mazingira ya majaribio ya Uchumi wa Bahari",
  "See what the prototype supports today and what needs an approved future integration.":
    "Angalia huduma zinazopatikana kwenye mfano huu na zinazohitaji muunganisho wa baadaye ulioidhinishwa.",
  "Sandbox boundary": "Mipaka ya mazingira ya majaribio",
  "This preview shows capability status only. It contains no live forecast, simulated incident, community metric, or partner dispatch. Do not use it for safety or response decisions.":
    "Muhtasari huu unaonyesha hali ya uwezo pekee. Hauna utabiri wa moja kwa moja, tukio la majaribio, takwimu za jamii, wala kutuma taarifa kwa mshirika. Usiutumie kufanya maamuzi ya usalama au mwitikio.",
  "Connected prototype workflows":
    "Mtiririko wa kazi uliounganishwa kwenye mfano",
  "These links open the existing authenticated app workflows. Available in the prototype does not mean hosted or production accepted.":
    "Viungo hivi hufungua mitiririko iliyopo inayohitaji kuingia. Upatikanaji kwenye mfano huu haumaanishi kuwa umekubaliwa kwa uzalishaji au huduma iliyowekwa mtandaoni.",
  "Future integration points": "Sehemu za miunganisho ya baadaye",
  "These are reserved product capabilities, not active feeds or services.":
    "Hizi ni huduma zilizopangwa, si vyanzo au huduma zinazofanya kazi sasa.",
  "Concept workflow": "Mtiririko wa dhana",
  "Available in prototype": "Inapatikana katika mfano",
  "Beta suggestion": "Pendekezo la beta",
  "Demo only": "Onyesho pekee",
  "Reviewer-only": "Kwa wakaguzi pekee",
  "Not connected": "Haijaunganishwa",
  "Waste reporting": "Kuripoti taka",
  "Submit a private waste photo report and follow its AI suggestion separately from human review.":
    "Wasilisha taarifa ya faragha yenye picha ya taka na ufuatilie pendekezo la AI tofauti na ukaguzi wa mtu.",
  "Environmental observations": "Uchunguzi wa mazingira",
  "Privately record pollution, a species sighting, a hazard, or another observation.":
    "Rekodi kwa faragha uchafuzi, kuonekana kwa aina ya samaki, hatari, au uchunguzi mwingine.",
  "Catch and sales records": "Rekodi za samaki waliovuliwa na mauzo",
  "Keep optional personal records. Analysis and market-price feeds are not connected.":
    "Hifadhi rekodi za hiari za matumizi yako. Uchambuzi na taarifa za bei za soko hazijaunganishwa.",
  "Try a separate whole-image demo. It is not validated for schools or mixed catches.":
    "Jaribu onyesho tofauti linalochambua picha nzima. Halijathibitishwa kwa makundi ya samaki au samaki mchanganyiko.",
  "Same-photo model demo": "Onyesho la miundo miwili kwa picha moja",
  "Compare separate waste and fish suggestions. The photo and results are not saved.":
    "Linganisha mapendekezo tofauti ya taka na samaki. Picha na matokeo hazihifadhiwi.",
  "Illustrative only: rewards are not earned, funded, or redeemable.":
    "Ni mfano tu: zawadi hazijapatikana, hazijafadhiliwa, wala haziwezi kukombolewa.",
  "Illustrative only: rewards are not earned, funded, redeemable, or linked to fishing volume.":
    "Ni mfano tu: zawadi hazipatikani, hazijafadhiliwa, haziwezi kukombolewa, wala hazihusiani na wingi wa samaki waliovuliwa.",
  "Open observations": "Fungua uchunguzi",
  "Open catch log": "Fungua rekodi ya samaki waliovuliwa",
  "Open species demo": "Fungua onyesho la aina za samaki",
  "Open two-model demo": "Fungua onyesho la miundo miwili",
  "Open rewards demo": "Fungua onyesho la zawadi",
  "Weather and marine safety": "Hali ya hewa na usalama baharini",
  "No live marine forecast or safety alert is connected. Check official local guidance before going out.":
    "Hakuna utabiri wa bahari au tahadhari ya usalama ya moja kwa moja iliyounganishwa. Angalia mwongozo rasmi wa eneo lako kabla ya kwenda baharini.",
  "Environmental GIS and hotspots":
    "GIS ya mazingira na maeneo yenye mikusanyiko",
  "An authorized-reviewer issue map is separate; reporter-facing environmental trends and hotspots are not available.":
    "Ramani tofauti ya matukio ipo kwa wakaguzi walioidhinishwa pekee; mwelekeo wa mazingira na maeneo yenye mikusanyiko haupatikani kwa watoa taarifa.",
  "Fisheries trends and resource signals":
    "Mwelekeo wa uvuvi na ishara za hali ya rasilimali",
  "Catch records are not yet effort-normalized or aggregated. The prototype makes no overfishing determination.":
    "Rekodi za samaki waliovuliwa bado hazijahusishwa na juhudi za uvuvi wala kujumlishwa. Mfano huu hautoi hitimisho la uvuvi kupita kiasi.",
  "Institutional partner response": "Mwitikio wa washirika wa taasisi",
  "No partner routing, assignment, notification, cleanup, or incident-resolution workflow is connected.":
    "Hakuna utaratibu uliounganishwa wa kuelekeza matukio kwa washirika, kuyagawa, kutuma arifa, kufanya usafi, au kuyatatua.",
  "No county/agency/NGO partner routing, assignment, notification, cleanup, or incident-resolution workflow is connected.":
    "Hakuna utaratibu wa kuwaelekeza washirika wa kaunti/taasisi/NGO matukio, kuyagawa, kutuma arifa, kufanya usafi au kuyatatua uliounganishwa.",
  "Satellite and IoT context": "Muktadha wa setilaiti na IoT",
  "No satellite, Earth Engine, weather API, or IoT feed is connected to this prototype.":
    "Hakuna chanzo cha setilaiti, Earth Engine, API ya hali ya hewa, au IoT kilichounganishwa na mfano huu.",
  "Synthetic workflow walkthrough": "Mtiririko wa kazi wa majaribio",
  "This is a local UI simulation only. It sends no requests, creates no records, uses no real location or weather data, and does not contact a partner.":
    "Huu ni uigaji wa kiolesura pekee unaofanyika kwenye kifaa hiki. Hautumi ombi, hautengenezi rekodi, hautumii data halisi ya eneo au hali ya hewa, wala hauwasiliani na mshirika.",
  "Step {current} of {total}": "Hatua {current} kati ya {total}",
  "Previous stage": "Hatua iliyotangulia",
  "Next stage": "Hatua inayofuata",
  "Reset walkthrough": "Anza upya maonyesho",
  "Concept workflow stages": "Hatua za mtiririko wa dhana",
  "Report an observation": "Wasilisha uchunguzi",
  "Private reporter routes accept waste reports and field observations.":
    "Kurasa za faragha zinakubali taarifa za taka na uchunguzi wa mazingira.",
  "AI classification suggestion": "Pendekezo la uainishaji wa AI",
  "Waste inference is asynchronous; the separate fish photo tools are demos.":
    "Uchakataji wa taka hufanyika baadaye; zana za picha za samaki ni maonyesho tofauti.",
  "Location and pattern assessment": "Tathmini ya eneo na mwelekeo",
  "No reporter-facing GIS correlation or public hotspot is available.":
    "Hakuna uchanganuzi wa GIS au maeneo yenye mikusanyiko ya umma yanayopatikana kwa watoa taarifa.",
  "Authorized reviewers make separate auditable decisions; verification is not resolution.":
    "Wakaguzi walioidhinishwa hufanya maamuzi tofauti yanayoweza kukaguliwa; uthibitishaji haumaanishi kuwa tukio limetatuliwa.",
  "Potential partner response": "Mwitikio unaowezekana wa mshirika",
  "Future partner handoff needs approved organizations, permissions, and response states.":
    "Kukabidhi kwa mshirika baadaye kunahitaji mashirika, ruhusa na hali za mwitikio zilizoidhinishwa.",
  "Location analysis": "Uchambuzi wa eneo",
  "Private aggregation and environmental correlation rules are not connected.":
    "Sheria za ujumlishaji wa faragha na uhusiano wa mazingira hazijaunganishwa.",
  "Severity and trend assessment": "Tathmini ya ukubwa wa tatizo na mwelekeo",
  "No automated severity assessment or effort-normalized trend analysis is available.":
    "Hakuna tathmini ya kiotomatiki ya ukubwa wa tatizo au uchambuzi wa mwelekeo unaozingatia juhudi za uvuvi.",
  "Hotspot detection": "Utambuzi wa maeneo yenye mikusanyiko",
  "Only a separate authorized-reviewer issue map exists; it is not a public hotspot feed.":
    "Ramani tofauti ya matukio ipo kwa wakaguzi walioidhinishwa pekee; si chanzo cha umma cha maeneo yenye mikusanyiko.",
  "Your coastal workspace": "Pwani yako. Kumbukumbu zako.",
  "Your reports stay private, with official marine guidance one step away.":
    "Taarifa zako hubaki za faragha; mwongozo rasmi wa bahari uko karibu kwa hatua moja.",
  "Your reports stay private, with a coast-area forecast and official KMD guidance at hand.":
    "Taarifa zako hubaki za faragha; utabiri wa eneo la pwani na mwongozo rasmi wa KMD uko karibu.",
  "Official marine information": "Taarifa rasmi za bahari",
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
  "Wave direction": "Mwelekeo wa mawimbi",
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
  "Per forecast hour": "Kwa kila saa ya utabiri",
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
  "Model provider: ECMWF": "Mtoa modeli: ECMWF",
  "Data terms and attribution": "Masharti na chanzo cha taarifa",
  Waves: "Mawimbi",
  Wind: "Upepo",
  "Get the latest nearshore marine guidance for Kenya’s coast directly from the Kenya Meteorological Department.":
    "Pata mwongozo wa hivi karibuni wa hali ya bahari karibu na pwani ya Kenya moja kwa moja kutoka Idara ya Hali ya Hewa ya Kenya.",
  "Kenya Meteorological Department": "Idara ya Hali ya Hewa ya Kenya",
  "Seven-day outlook": "Muhtasari wa siku saba",
  "Marine forecast": "Utabiri wa bahari",
  "Forecasts open on KMD. Check the issue time and local guidance; Mvuvi does not issue safety alerts.":
    "Utabiri hufunguka kwenye KMD. Angalia muda uliotolewa na mwongozo wa eneo lako; Mvuvi haitoi tahadhari za usalama.",
  "Your personal records": "Kumbukumbu zako binafsi",
  "Field operations": "Shughuli za uwanjani",
  "BMU station": "Kituo cha BMU",
  "Waste workspace": "Eneo la kazi la taka",
  "Fisher account": "Akaunti ya mvuvi",
  "BMU operations": "Shughuli za BMU",
  "BMU landing station": "Kituo cha BMU cha kupokea samaki",
  "BMU station sections": "Sehemu za kituo cha BMU",
  "Capture landing": "Rekodi kutua kwa samaki",
  "Recorded at": "Muda wa kurekodi",
  "Pending approvals": "Uhakiki unaosubiri",
  "Records and history": "Rekodi na historia",
  "Record trip context and species weights once at the station. A different authorised checker handles verification; this station does not issue financial receipts.":
    "Rekodi maelezo ya safari na uzito wa kila aina ya samaki mara moja kituoni. Mkaguzi mwingine aliyeidhinishwa huthibitisha rekodi; kituo hiki hakitoi risiti za fedha.",
  "Loading BMU sites…": "Inapakia vituo vya BMU…",
  "Assigned BMU site": "Kituo cha BMU ulipokabidhiwa",
  "No BMU sites are assigned to your account. Ask a site administrator to grant attendant or checker access.":
    "Hakuna kituo cha BMU kilichokabidhiwa akaunti yako. Omba msimamizi wa kituo akupe ufikiaji wa mhudumu au mkaguzi.",
  "BMU station data could not be loaded.":
    "Data ya kituo cha BMU haikuweza kupakiwa.",
  "Assigned BMU sites could not be loaded.":
    "Vituo vya BMU ulivyokabidhiwa havikuweza kupakiwa.",
  "Loading BMU station records…": "Inapakia rekodi za kituo cha BMU…",
  "Fisher participants": "Washiriki wavuvi",
  "Registered participants": "Washiriki waliosajiliwa kwenye kituo",
  "Mvuvi account link": "Kiungo cha akaunti ya Mvuvi",
  Linked: "Imeunganishwa",
  "No account link": "Hakuna akaunti iliyounganishwa",
  Unverified: "Haijathibitishwa",
  "Not recorded": "Haijarekodiwa",
  "Leave missing trip details blank; do not turn unknown values into zero.":
    "Acha maelezo ya safari yasiyojulikana wazi; usiandike sifuri badala yake.",
  "Recent landing records": "Rekodi za hivi karibuni za samaki waliotua",
  "Add fisher participant": "Ongeza mshiriki mvuvi",
  "Participant added. Membership and licence remain unverified.":
    "Mshiriki ameongezwa. Uanachama na leseni bado havijathibitishwa.",
  "Participant could not be added.": "Mshiriki hakuweza kuongezwa.",
  "Fisher participant": "Mshiriki mvuvi",
  "Participant references are recorded as supplied; BMU membership and licence are not verified by this screen.":
    "Marejeleo ya mshiriki yanarekodiwa kama yalivyotolewa; skrini hii haithibitishi uanachama wa BMU wala leseni.",
  "Use manual station entry unless a separately authorised measurement device is connected.":
    "Tumia uingizaji wa kituoni kwa mkono isipokuwa kifaa cha kupima kilichoidhinishwa tofauti kimeunganishwa.",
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
  "Manual entry is not a connected scale. Simulated or physical device readings are not represented as field-ready here.":
    "Uingizaji wa mkono si mizani iliyounganishwa. Vipimo vya kuigiza au kifaa halisi havijaonyeshwa hapa kuwa tayari kutumika kazini.",
  "Save landing for checking": "Hifadhi rekodi ya kutua ikaguliwe",
  "Landing saved as pending verification.":
    "Rekodi imehifadhiwa ikisubiri uthibitisho.",
  "No landings have been recorded for this site yet.":
    "Bado hakuna rekodi za samaki waliotua kwenye kituo hiki.",
  "Checked entries will appear here after a checker acts.":
    "Rekodi zilizokaguliwa zitaonekana hapa baada ya mkaguzi kuchukua hatua.",
  "References and licence details remain unverified until an authorised process checks them.":
    "Marejeleo na maelezo ya leseni hayajathibitishwa hadi yakaguliwe kwa utaratibu ulioidhinishwa.",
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
  "Landing could not be saved.":
    "Rekodi ya kutua kwa samaki haikuweza kuhifadhiwa.",
  "Landing could not be verified.":
    "Rekodi ya kutua kwa samaki haikuweza kuthibitishwa.",
  "Landing verified by a separate checker.":
    "Rekodi ya kutua imethibitishwa na mkaguzi tofauti.",
  "A different authorised checker must verify this landing.":
    "Mkaguzi mwingine aliyeidhinishwa lazima athibitishe rekodi hii.",
  "Verify this landing": "Thibitisha rekodi hii ya kutua",
  "Site landings": "Rekodi za kituo cha kutua",
  "Record a landing": "Rekodi samaki waliotua",
  Participants: "Washiriki",
  "Recent records": "Rekodi za hivi karibuni",
  "New landing": "Rekodi mpya ya kutua",
  "Capture the trip once, add species weights, review, then save for a separate checker.":
    "Rekodi safari mara moja, ongeza uzito wa kila aina ya samaki, kagua, kisha hifadhi ili mkaguzi tofauti athibitishe.",
  "Next action": "Hatua inayofuata",
  "Close capture form": "Funga fomu ya kurekodi",
  "Record a landing to start the next check.":
    "Rekodi kutua ili kuanza ukaguzi unaofuata.",
  "Measurement source": "Chanzo cha kipimo",
  "Simulated reading": "Kipimo cha majaribio",
  "Manual weight": "Uzito uliowekwa kwa mkono",
  "Operator-entered manual value": "Thamani iliyowekwa na mhudumu",
  "Local synthetic sample": "Sampuli ya kubuni ya ndani",
  "Local synthetic sample — not a device reading":
    "Sampuli ya kubuni ya ndani — si kipimo cha kifaa",
  "Entered by operator — scale not connected to Mvuvi":
    "Imeingizwa na mhudumu — mizani haijaunganishwa na Mvuvi",
  "This operator-entered name is saved on the landing. Model suggestions never replace it.":
    "Jina hili lililoingizwa na mhudumu huhifadhiwa kwenye rekodi. Mapendekezo ya modeli hayalibadilishi.",
  "Not measured": "Haijapimwa",
  Saved: "Imehifadhiwa",
  "Manual entry and the local simulator do not connect to a physical scale.":
    "Uingizaji wa mkono na kiigaji cha ndani havijaunganishwa na mizani halisi.",
  "A simulator-only sample is synthetic and must not be treated as a field scale reading.":
    "Kipimo cha kiigaji ni cha kubuni na hakipaswi kuchukuliwa kuwa kipimo cha mizani ya kazini.",
  "Generate simulated reading": "Tengeneza kipimo cha majaribio",
  "Regenerate simulated reading": "Tengeneza kipimo kingine cha majaribio",
  "Sample generated — ready to save":
    "Kipimo cha majaribio kimetengenezwa — tayari kuhifadhiwa",
  "Generate a simulated sample before continuing.":
    "Tengeneza kipimo cha majaribio kabla ya kuendelea.",
  "Gross weight must exceed tare weight.":
    "Uzito ghafi lazima uwe mkubwa kuliko uzito wa chombo tupu.",
  "Local simulator only": "Kiigaji cha ndani pekee",
  "Gear type": "Aina ya zana",
  "Gear count": "Idadi ya zana",
  "Manual entry": "Uingizaji wa mkono",
  Gross: "Ghafi",
  Tare: "Chombo tupu",
  "Mvuvi workspace": "Eneo la kazi la Mvuvi",
  "Mvuvi coastal operations": "Shughuli za pwani za Mvuvi",
  "Mvuvi coastal fisheries and environment":
    "Uvuvi wa pwani na mazingira wa Mvuvi",
  "Landing records and coastal evidence, with separate access.":
    "Rekodi za kutua kwa samaki na ushahidi wa pwani, zikiwa na ruhusa tofauti.",
  "Fishers check their own linked landing and sale details. Assigned teams use separate BMU or coastal-waste workspaces.":
    "Wavuvi huangalia rekodi zao za kutua kwa samaki na mauzo. Timu zilizopewa ruhusa hutumia maeneo tofauti ya BMU au taka za pwani.",
  "Built around Kenya’s coastal fishing communities.":
    "Imejengwa kwa ajili ya jamii za wavuvi wa pwani ya Kenya.",
  "Choose your workspace": "Chagua eneo lako la kazi",
  "Open the work area assigned to you. Each workspace shows only the records and actions you are allowed to use.":
    "Fungua eneo la kazi ulilopewa. Kila eneo linaonyesha rekodi na vitendo unavyoruhusiwa kutumia.",
  "Record fish landings, trip details and weights.":
    "Rekodi kutua kwa samaki, maelezo ya safari na uzito.",
  "Review assigned images and prepare evidence referrals.":
    "Kagua picha ulizopewa na uandae rufaa za ushahidi.",
  "See your linked landings, catch weights and sale details.":
    "Angalia rekodi zako zilizounganishwa za kutua, uzito wa samaki na mauzo.",
  "My fisher records": "Rekodi zangu za uvuvi",
  "View landings linked to your account and your private sale and cost notes.":
    "Tazama rekodi za kutua kwa samaki zilizounganishwa na akaunti yako na maelezo yako ya faragha ya mauzo na gharama.",
  "Open workspace": "Fungua eneo la kazi",
  "BMU membership and KeFS details shown in Mvuvi are not official registration or verification.":
    "Maelezo ya uanachama wa BMU na KeFS katika Mvuvi si usajili wala uthibitisho rasmi.",
  "BMU-assisted fish landings": "Kutua kwa samaki kwa usaidizi wa BMU",
  "Coastal waste evidence": "Ushahidi wa taka za pwani",
  "Coastal waste": "Taka za pwani",
  "My fishing records": "Rekodi zangu za uvuvi",
  "Fisher dashboard": "Dashibodi ya mvuvi",
  "My fishing dashboard": "Dashibodi yangu ya uvuvi",
  "My fishing overview": "Muhtasari wangu wa uvuvi",
  "BMU-checked weights and your own sale and trip-cost notes.":
    "Uzito uliokaguliwa na BMU pamoja na rekodi zako za mauzo na gharama za safari.",
  "Recent landings": "Rekodi za hivi karibuni za kutua kwa samaki",
  "Finances complete": "Taarifa za fedha zimekamilika",
  "Finances incomplete": "Taarifa za fedha hazijakamilika",
  "For Kenya’s coastal fishers": "Kwa wavuvi wa pwani ya Kenya",
  "See the landings your BMU has linked to you, update sale and trip costs, and keep your fisher details together.":
    "Angalia rekodi za kutua ambazo BMU imekuunganisha nazo, sasisha mauzo na gharama za safari, na uhifadhi maelezo yako ya uvuvi pamoja.",
  "Check my landings and money": "Angalia samaki waliotua na fedha zangu",
  "Add a personal catch note": "Ongeza kumbukumbu yangu ya uvuvi",
  "Save your own optional catch note here. BMU station landings are entered separately; this page does not create or change a BMU landing.":
    "Hifadhi kumbukumbu yako ya hiari ya uvuvi hapa. Rekodi za kituo cha BMU huingizwa tofauti; ukurasa huu hautengenezi wala kubadilisha rekodi ya BMU.",
  "Value of this catch (KES)": "Thamani ya samaki hawa (KES)",
  "My fisher details": "Maelezo yangu ya uvuvi",
  "Your BMU, KeFS and licence details are private notes. They are not official registration or verification.":
    "Maelezo yako ya BMU, KeFS na leseni ni taarifa binafsi. Si usajili wala uthibitisho rasmi.",
  "Edit my fisher details": "Badili maelezo yangu ya uvuvi",
  "Fisher profile": "Wasifu wa mvuvi",
  "My details": "Maelezo yangu",
  "My landings": "Rekodi zangu za kutua samaki",
  "More services": "Huduma nyingine",
  "Community reporting": "Kuripoti kwa jamii",
  "My observations": "Uchunguzi wangu",
  "Personal catch notes": "Kumbukumbu zangu za mavuno",
  "Concept simulations": "Majaribio ya dhana",
  "Interactive demo": "Onyesho shirikishi",
  "Assigned workspaces": "Maeneo ya kazi uliyopewa",
  "Choose workspace": "Chagua eneo la kazi",
  "Coastal operations": "Shughuli za pwani",
  "Skip to main content": "Ruka hadi maudhui makuu",
  Attendant: "Mhudumu",
  Checker: "Mkaguzi",
  "Attendant and checker": "Mhudumu na mkaguzi",
  "Recorded {time}": "Ilirekodiwa {time}",
  Operator: "Mwendeshaji",
  Reviewer: "Mkaguzi wa ushahidi",
  "Operator and reviewer": "Mwendeshaji na mkaguzi",
  "Referral prepared": "Rufaa imeandaliwa",
  "Capture time unknown": "Muda wa kupiga picha haujulikani",
  "Not analysed": "Haijachambuliwa",
  "Acknowledged by the receiving organisation":
    "Shirika lililopokea limethibitisha kupokea",
  "Action taken by the receiving organisation":
    "Shirika lililopokea limechukua hatua",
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
  "Download referral package {number}": "Pakua kifurushi cha rufaa {number}",
  "Download weighing record {number}": "Pakua rekodi ya kupima {number}",
  "Each fish name is right": "Kila jina la samaki ni sahihi",
  "Each weight matches what the scale showed":
    "Kila uzito unalingana na kipimo",
  "Entered after the landing day": "Iliingizwa baada ya siku ya kutua",
  "Field reference": "Kumbukumbu ya uwandani",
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
  "Mvuvi does not send referrals. Record each step after you have contacted the organisation yourself.":
    "Mvuvi haitumi rufaa. Rekodi kila hatua baada ya kuwasiliana na shirika wewe mwenyewe.",
  "No sale recorded yet": "Bado hakuna mauzo yaliyorekodiwa",
  "Not linked; served at the station": "Haijaunganishwa; anahudumiwa kituoni",
  "Note for this step (optional)": "Maelezo ya hatua hii (si lazima)",
  "Number not yet issued": "Nambari bado haijatolewa",
  "Observation number": "Nambari ya uchunguzi",
  "Observation {number}": "Uchunguzi {number}",
  "Participant number": "Nambari ya mshiriki",
  "Practice reading, not a real scale": "Kipimo cha mazoezi, si mizani halisi",
  "Prepared, not yet sent": "Imeandaliwa, bado haijatumwa",
  "Record that action was taken": "Rekodi kwamba hatua ilichukuliwa",
  "Record that it was sent": "Rekodi kwamba ilitumwa",
  "Record that it was sent back": "Rekodi kwamba ilirudishwa",
  "Record that they acknowledged it": "Rekodi kwamba walithibitisha kupokea",
  "Referral number": "Nambari ya rufaa",
  "Referral step saved.": "Hatua ya rufaa imehifadhiwa.",
  "Referral {number}": "Rufaa {number}",
  Sale: "Mauzo",
  "Sale agreed, money not yet received":
    "Mauzo yamekubaliwa, pesa bado hazijapokelewa",
  "Sent back by the receiving organisation":
    "Imerudishwa na shirika lililopokea",
  "Sent back for correction": "Imerudishwa kwa marekebisho",
  "Sent by the operator, waiting for a reply":
    "Imetumwa na mwendeshaji, inasubiri jibu",
  "Show details": "Onyesha maelezo",
  "The referral step could not be saved.":
    "Hatua ya rufaa haikuweza kuhifadhiwa.",
  "Trip length": "Muda wa safari",
  "Waiting for a BMU checker": "Inasubiri mkaguzi wa BMU",
  "Weight entered by the BMU clerk": "Uzito umeingizwa na karani wa BMU",
  "fishers registered at this site": "wavuvi waliosajiliwa katika kituo hiki",
  "landings waiting for a checker": "rekodi za kutua zinazosubiri mkaguzi",
  "observations waiting for review": "uchunguzi unaosubiri ukaguzi",
  "recent landings shown": "rekodi za karibuni zinazoonyeshwa",
  "referrals prepared": "rufaa zilizoandaliwa",
  reviewed: "zimekaguliwa",
  "{count} people": "watu {count}",
  "{hours} hours": "saa {hours}",
  "{value} metres": "mita {value}",
  "Signed in as {email}": "Umeingia kama {email}",
  "Your account": "Akaunti yako",
  "Loading fisher details…": "Inapakia maelezo ya mvuvi…",
  "Your BMU and KeFS details": "Maelezo yako ya BMU na KeFS",
  "Keep your BMU membership, fishing licence and vessel references together. These details do not verify or register you with KeFS.":
    "Hifadhi pamoja uanachama wako wa BMU, leseni ya uvuvi na marejeleo ya chombo. Maelezo haya hayathibitishi wala kukuandikisha KeFS.",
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
  "Trip details": "Maelezo ya safari ya uvuvi",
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
  "Your fishing account": "Akaunti yako ya uvuvi",
  "My BMU landings and money": "Rekodi zangu za kutua kwa samaki na fedha",
  "See the landing records your BMU linked to you. Add sale and trip-cost details for your personal running total.":
    "Angalia rekodi ambazo BMU imekuunganisha nazo. Ongeza mauzo na gharama za safari ili kuona jumla yako binafsi.",
  "Landings and finances": "Taarifa za kutua kwa samaki na fedha",
  "Check your BMU and KeFS references, landing weights, sale money, costs and net result. Your records are private to your account.":
    "Angalia marejeleo yako ya BMU na KeFS, uzito wa samaki waliotua, mapato ya mauzo, gharama na matokeo halisi. Rekodi ni za faragha kwenye akaunti yako.",
  "Your catches, sale money, recorded costs and net result—only for landings linked to your fisher account.":
    "Samaki uliovua, mapato ya mauzo, gharama zilizorekodiwa na matokeo halisi—kwa landing zilizounganishwa na akaunti yako pekee.",
  "Catch weight checked by BMU": "Uzito wa samaki uliokaguliwa na BMU",
  "Sale money received": "Pesa za mauzo zilizopokelewa",
  "Costs recorded": "Gharama zilizorekodiwa",
  "Net so far": "Salio hadi sasa",
  "We show net only after you confirm the money came in and all catch costs are entered.":
    "Tunaonyesha salio baada tu ya kuthibitisha kuwa malipo yamepokelewa na gharama zote za samaki zimeingizwa.",
  "{count} catches still need sale or cost details, so net is not shown for them.":
    "Samaki {count} bado wanahitaji maelezo ya mauzo au gharama, kwa hiyo salio lao halijaonyeshwa.",
  "Was this catch sold?": "Samaki hawa wameuzwa?",
  "Money from this catch (KES)": "Pesa za samaki hawa (KES)",
  "Costs for this catch": "Gharama za samaki hawa",
  "I have entered all costs for this catch":
    "Nimeingiza gharama zote za samaki hawa",
  "I have entered all costs I know for this catch":
    "Nimeingiza gharama zote ninazojua za samaki hawa",
  "Save sale and costs": "Hifadhi mauzo na gharama",
  "BMU landing records will appear here when the station links them to your account.":
    "Rekodi za kutua kwa samaki za BMU zitaonekana hapa kituo kitakapounganisha na akaunti yako.",
  "These are your personal records, not an official BMU account or payment receipt. Missing costs are not counted as zero.":
    "Hizi ni rekodi zako binafsi, si hesabu rasmi ya BMU wala risiti ya malipo. Gharama zisizorekodiwa hazihesabiwi kama sifuri.",
  "Verified catch weight": "Uzito wa samaki uliothibitishwa",
  "Sales received": "Mapato ya mauzo yaliyopokelewa",
  "Recorded catch costs": "Gharama za samaki zilizorekodiwa",
  "Net on complete catches":
    "Matokeo halisi ya samaki waliorekodiwa kikamilifu",
  "Not enough data yet": "Bado hakuna data ya kutosha",
  "Calculated only when sale is received and all direct costs are marked complete.":
    "Hesabu hufanywa tu baada ya malipo ya mauzo kupokelewa na gharama zote za moja kwa moja kuonyeshwa kuwa zimekamilika.",
  "{count} catches have incomplete sale or cost details; they are excluded from net totals.":
    "Samaki {count} wana maelezo yasiyokamilika ya mauzo au gharama; hawajajumuishwa kwenye jumla halisi.",
  "Showing your most recent 50 landings; financial totals include all linked catches.":
    "Inaonyesha landing zako 50 za hivi karibuni; jumla za fedha zinajumuisha samaki wote waliounganishwa na akaunti yako.",
  "Money totals use only values you record. Unknown or incomplete costs are not treated as zero; this is not BMU accounting or a payment receipt.":
    "Jumla za fedha hutumia tu thamani ulizorekodi. Gharama zisizojulikana hazihesabiwi kama sifuri; hii si hesabu ya fedha za BMU wala risiti ya malipo.",
  "Sale status": "Hali ya mauzo",
  "Sale amount (KES)": "Kiasi cha mauzo (KES)",
  "Not sold": "Haijauzwa",
  "Sale agreed, not yet received": "Mauzo yamekubaliwa, malipo hayajapokelewa",
  "Money received": "Malipo yamepokelewa",
  "Direct costs for this catch": "Gharama za moja kwa moja za samaki hawa",
  "Cost category": "Aina ya gharama",
  Fuel: "Mafuta",
  Ice: "Barafu",
  Gear: "Zana",
  Transport: "Usafiri",
  "Market fee": "Ada ya soko",
  "Other cost": "Gharama nyingine",
  "Cost amount in KES": "Kiasi cha gharama kwa KES",
  "Cost note": "Maelezo ya gharama",
  "Amount KES": "Kiasi KES",
  "Optional note": "Maelezo ya hiari",
  Remove: "Ondoa",
  "Add a cost": "Ongeza gharama",
  "I have entered all direct costs for this catch":
    "Nimeweka gharama zote za moja kwa moja za samaki hawa",
  "Net is calculated only for money received when you confirm all direct costs are entered.":
    "Matokeo halisi huhesabiwa tu baada ya kupokea malipo na kuthibitisha kuwa gharama zote za moja kwa moja zimeingizwa.",
  "Save catch finances": "Hifadhi fedha za samaki hawa",
  "Could not save this catch's finances.":
    "Fedha za samaki hawa hazikuweza kuhifadhiwa.",
  "Catch finances saved.": "Fedha za samaki zimehifadhiwa.",
  "Net result not complete": "Matokeo halisi hayajakamilika",
  "Measurement source: {source}": "Chanzo cha kipimo: {source}",
  "catch finances": "fedha za samaki",
  Loss: "Hasara",
  Net: "Halisi",
  "Site operations": "Shughuli za eneo",
  "Bring site-level bin readings and reviewed image evidence into one view without treating them as the same observation.":
    "Leta vipimo vya pipa na ushahidi wa picha uliokaguliwa wa eneo moja pamoja bila kuvichukulia kama uchunguzi mmoja.",
  "Recent image evidence": "Ushahidi wa picha wa hivi karibuni",
  "Awaiting human review": "Inasubiri ukaguzi wa binadamu",
  "Prepared referral packages": "Vifurushi vya rufaa vilivyoandaliwa",
  "A site view does not link a sensor reading to an individual fisher, landing, or image. Collection dispatch is not connected.":
    "Mwonekano wa eneo hauunganishi kipimo cha kihisi na mvuvi, samaki waliotua au picha. Kutuma ombi la ukusanyaji hakujauunganishwa.",
  "Bin sensor rehearsal": "Majaribio ya kihisi cha pipa",
  "Paste one line from the Wokwi serial monitor. This local import stores synthetic readings only; it does not contact a collector.":
    "Bandika mstari mmoja kutoka kifuatiliaji cha mfululizo cha Wokwi. Uingizaji huu wa ndani huhifadhi vipimo vya kubuni pekee; hauwasiliani na mkusanyaji.",
  "Synthetic only": "Data ya kubuni pekee",
  "Wokwi telemetry JSON": "JSON ya vipimo vya Wokwi",
  "Bin readings could not be loaded.": "Vipimo vya mapipa havikuweza kupakiwa.",
  "Paste one complete Wokwi JSON event.":
    "Bandika tukio moja kamili la JSON la Wokwi.",
  "Wokwi reading was not saved.": "Kipimo cha Wokwi hakikuhifadhiwa.",
  "This synthetic event was already saved; no duplicate was added.":
    "Tukio hili la kubuni lilikuwa tayari limehifadhiwa; hakuna nakala iliyoongezwa.",
  "Synthetic Wokwi reading saved on the server.":
    "Kipimo cha kubuni cha Wokwi kimehifadhiwa kwenye seva.",
  "Load synthetic sample": "Pakia mfano wa kubuni",
  "Import simulated reading": "Ingiza kipimo cha kuigiza",
  "Recent bin readings": "Vipimo vya hivi karibuni vya pipa",
  Refresh: "Onyesha upya",
  "Loading bin readings…": "Inapakia vipimo vya pipa…",
  "No bin readings have been imported for this site.":
    "Hakuna vipimo vya pipa vilivyoingizwa kwa eneo hili.",
  "Wokwi simulated": "Kimeigizwa na Wokwi",
  "Fill level unknown — insufficient sensor samples":
    "Kiwango cha ujazo hakijulikani — vipimo vya kihisi havitoshi",
  "estimated volume fill": "makadirio ya ujazo uliojaa",
  Device: "Kifaa",
  Event: "Tukio",
  Quality: "Ubora wa kipimo",
  "Estimated fill percentage": "Asilimia ya makadirio ya ujazo",
  "Capture time": "Muda wa kunasa",
  "Fill is an estimate, not waste weight or proof of collection. This site-level reading is not automatically linked to any particular image.":
    "Ujazo ni makadirio, si uzito wa taka wala uthibitisho wa ukusanyaji. Kipimo cha eneo hili hakiunganishwi kiotomatiki na picha yoyote.",
  "Coastal waste workspace": "Eneo la kazi la taka za pwani",
  "Review the original image, preserve unknown location details, and record human decisions. No live drone connection is included; preparing a referral does not send it.":
    "Kagua picha halisi, hifadhi hali ya kutokujulikana kwa eneo, na rekodi maamuzi ya kibinadamu. Hakuna muunganisho wa moja kwa moja wa droni; kuandaa rufaa hakuitumi.",
  "Keep the original coastal image, preserve unknown location details, and route it for human review. No live drone connection is included; preparing a referral does not send it.":
    "Hifadhi picha asili ya pwani, acha maelezo ya eneo yasiyojulikana wazi, na ipeleke kwa ukaguzi wa binadamu. Hakuna muunganisho wa moja kwa moja wa droni; kuandaa rufaa hakuitumi.",
  "Upload evidence image": "Pakia picha ya ushahidi",
  "Choose a coastal evidence image to preview it here.":
    "Chagua picha ya ushahidi wa pwani ili kuitazama hapa.",
  "Preview of the selected coastal evidence image":
    "Onyesho la awali la picha iliyochaguliwa ya ushahidi wa pwani",
  "The original file is stored privately. This preview does not change or enhance the image.":
    "Faili asili huhifadhiwa kwa faragha. Onyesho hili halibadilishi wala kuboresha picha.",
  "Add known time, location, and reference (optional)":
    "Ongeza muda, eneo na nambari inayojulikana (si lazima)",
  "Stored original image unavailable": "Picha asili iliyohifadhiwa haipatikani",
  "The saved metadata remains available for review.":
    "Maelezo yaliyohifadhiwa bado yanapatikana kwa ukaguzi.",
  "Upload an original coastal image from this device, keep known location details, and have an authorised person review it. No live drone connection is included; preparing a referral does not send it.":
    "Pakia picha asili ya pwani kutoka kwenye kifaa hiki, hifadhi maelezo ya eneo yanayojulikana, kisha mtu aliyeidhinishwa aikague. Hakuna muunganisho wa moja kwa moja wa droni; kuandaa rufaa hakuitumi.",
  "Loading environmental records…": "Inapakia rekodi za mazingira…",
  "Partner environmental workspace": "Eneo la kazi la mazingira la mshirika",
  "Coastal evidence review": "Ukaguzi wa ushahidi wa pwani",
  "Import original drone or field images, preserve location provenance, and review evidence. Image export does not send a referral.":
    "Ingiza picha halisi za droni au za eneo, hifadhi chanzo cha taarifa za eneo, na kagua ushahidi. Kuhamisha picha hakutumii rufaa.",
  "Loading assigned sites…": "Inapakia maeneo uliyopewa…",
  "Assigned sites could not be loaded.":
    "Maeneo uliyopewa hayakuweza kupakiwa.",
  "No environmental sites are assigned to your account.":
    "Hakuna maeneo ya mazingira yaliyopewa akaunti yako.",
  "Assigned site": "Eneo ulilopewa",
  "Import original image": "Ingiza picha halisi",
  "Environmental evidence views": "Mwonekano wa ushahidi wa mazingira",
  "Review evidence": "Kagua ushahidi",
  "Evidence records": "Rekodi za ushahidi",
  "Human reviewers make the decision from the original image and known context.":
    "Wakaguzi hufanya uamuzi kwa kutumia picha halisi na taarifa zinazojulikana.",
  "Original images, saved review decisions and referral preparation remain separate records.":
    "Picha halisi, maamuzi ya ukaguzi yaliyohifadhiwa na maandalizi ya rufaa hubaki rekodi tofauti.",
  "No environmental records are available for this site yet.":
    "Bado hakuna rekodi za mazingira za eneo hili.",
  "Open camera": "Fungua kamera",
  "On supported phones, this asks for the rear camera. The original image is kept unchanged.":
    "Kwenye simu zinazotumia kipengele hiki, kamera ya nyuma itafunguliwa. Picha halisi haibadilishwi.",
  "Choose an image or use the camera before saving.":
    "Chagua picha au tumia kamera kabla ya kuhifadhi.",
  "Technical metadata": "Taarifa za kiufundi",
  "Capture and upload details": "Maelezo ya kupiga picha na kupakia",
  Uploaded: "Imepakiwa",
  "Uploader ID": "Kitambulisho cha aliyepakia",
  "Observation accuracy": "Usahihi wa eneo lililozingatiwa",
  "Image file (JPEG, PNG, or WebP; max 10 MiB)":
    "Faili ya picha (JPEG, PNG au WebP; hadi MiB 10)",
  "Survey reference (optional)": "Nambari ya uchunguzi (si lazima)",
  "Capture time (optional)": "Muda wa kupiga picha (si lazima)",
  "Camera GPS (not waste location)": "GPS ya kamera (si eneo la taka)",
  "Camera latitude": "Latitudo ya kamera",
  "Camera longitude": "Longitudo ya kamera",
  "Observed waste position (optional)":
    "Eneo la taka lililoonekana (si lazima)",
  "Observation latitude": "Latitudo ya uchunguzi",
  "Observation longitude": "Longitudo ya uchunguzi",
  "Observation accuracy in metres": "Usahihi wa uchunguzi kwa mita",
  "Accuracy (m)": "Usahihi (m)",
  Estimated: "Imekadiriwa",
  Confirmed: "Imethibitishwa",
  "Saving…": "Inahifadhi…",
  "Save original image": "Hifadhi picha halisi",
  "Environmental records could not be loaded.":
    "Rekodi za mazingira hazikuweza kupakiwa.",
  "Image upload failed; your original file is unchanged.":
    "Upakiaji wa picha umeshindwa; faili yako halisi haijabadilishwa.",
  "Original image saved for human review.":
    "Picha halisi imehifadhiwa kwa ukaguzi wa binadamu.",
  "Review could not be saved.": "Ukaguzi haukuweza kuhifadhiwa.",
  "Human review saved.": "Ukaguzi wa binadamu umehifadhiwa.",
  "Environmental evidence": "Ushahidi wa mazingira",
  "Referral package prepared — not sent":
    "Kifurushi cha rufaa kimetayarishwa — hakijatumwa",
  "Preparing or downloading this package does not contact the selected organisation.":
    "Kutayarisha au kupakua kifurushi hiki hakutawasiliana na shirika lililochaguliwa.",
  "Download prepared referral package":
    "Pakua kifurushi cha rufaa kilichotayarishwa",
  "Prepare referral package": "Tayarisha kifurushi cha rufaa",
  "This is a restricted evidence export only; nothing will be sent.":
    "Huu ni uhamishaji wa ushahidi wenye ufikiaji mdogo pekee; hakuna kitakachotumwa.",
  "Recipient category": "Aina ya mpokeaji",
  "Site partner": "Mshirika wa eneo",
  "Local authority": "Mamlaka ya eneo",
  "Environmental agency": "Shirika la mazingira",
  "Referral summary": "Muhtasari wa rufaa",
  "Preparing…": "Inatayarisha…",
  "Referral package could not be prepared.":
    "Kifurushi cha rufaa hakikuweza kutayarishwa.",
  "Referral package prepared. No message was sent.":
    "Kifurushi cha rufaa kimetayarishwa. Hakuna ujumbe uliotumwa.",
  "No image evidence has been uploaded for this site.":
    "Hakuna ushahidi wa picha uliopakiwa kwa eneo hili.",
  "Original uploaded coastal evidence": "Ushahidi halisi wa pwani uliopakiwa",
  Captured: "Imepigwa",
  "Camera position": "Eneo la kamera",
  "Waste position": "Eneo la taka",
  "Review status": "Hali ya ukaguzi",
  "Pending review": "Inasubiri ukaguzi",
  Reviewed: "Imekaguliwa",
  Dismissed: "Imeondolewa",
  "Human review note": "Maelezo ya ukaguzi wa binadamu",
  "Mark reviewed": "Weka kuwa imekaguliwa",
  Dismiss: "Ondoa",
  "Fisher activity": "Shughuli za mvuvi",
  "Your BMU landings": "Landing zako za BMU",
  "Only landings linked to your fisher account appear here.":
    "Landing zilizounganishwa na akaunti yako pekee ndizo zinaonekana hapa.",
  "Loading your landing records…": "Inapakia rekodi zako za landing…",
  "Your landing records could not be loaded.":
    "Rekodi zako za landing hazikuweza kupakiwa.",
  "No BMU landing records are linked to your account yet.":
    "Bado hakuna rekodi za landing za BMU zilizounganishwa na akaunti yako.",
  "Reported later": "Imeripotiwa baadaye",
  "Pending verification": "Inasubiri uthibitishaji",
  "Personal catch entries are not BMU-verified landings.":
    "Rekodi binafsi za samaki si landing zilizothibitishwa na BMU.",
  "Loading your catch records…": "Inapakia kumbukumbu zako za samaki…",
  "Your catch records could not be loaded.":
    "Kumbukumbu zako za samaki hazikuweza kupakiwa.",
  "Most recent personal catch entry":
    "Rekodi ya hivi karibuni ya samaki binafsi",
  "Recent records shown": "Rekodi za hivi karibuni zinazoonyeshwa: {count}",
  "Add a catch entry": "Ongeza rekodi ya samaki",
  "Field logbook": "Daftari la pwani",
  "Keep your own observations and catch notes together.":
    "Hifadhi pamoja uchunguzi wako na kumbukumbu za samaki uliovua.",
  "Waste, hazards, and species sightings":
    "Taka, hatari na kuonekana kwa viumbe vya baharini",
  "Optional records, private to your account":
    "Kumbukumbu za hiari, za faragha kwenye akaunti yako",
  "Resume saved drafts on this device":
    "Endelea na rasimu zilizohifadhiwa kwenye kifaa hiki",
  "Your submitted reports and exact locations stay private to you and authorized reviewers.":
    "Taarifa ulizowasilisha na maeneo halisi hubaki kuwa ya faragha kwako na kwa wakaguzi walioidhinishwa.",
  "Use this space to share what you observe and keep voluntary records.":
    "Tumia sehemu hii kushiriki unachokiona na kuweka kumbukumbu za hiari.",
  "Quick actions": "Hatua za haraka",
  "Report marine waste": "Ripoti taka za baharini",
  "Share a field observation": "Shiriki uchunguzi wa eneo",
  "Record an observation": "Rekodi uchunguzi",
  "Field observations are voluntary and private to your account.":
    "Uchunguzi wa eneo ni wa hiari na ni wa faragha kwenye akaunti yako.",
  "Log a catch or sale": "Rekodi samaki waliovuliwa au mauzo",
  "Catch and sales entries are optional records for your own reference.":
    "Rekodi za samaki waliovuliwa na mauzo ni za hiari na kwa rejea yako binafsi.",
  "AI results are suggestions, not verified findings.":
    "Matokeo ya AI ni mapendekezo, si taarifa zilizothibitishwa.",
  "Rewards sandbox": "Majaribio ya zawadi",
  "Demo only — there are no real rewards or payouts.":
    "Onyesho pekee — hakuna zawadi au malipo halisi.",
  "Concept simulation": "Uigaji wa dhana",
  "More ways to take part": "Njia zaidi za kushiriki",
  "Try a feature-phone menu and a small fisheries monitoring station. Both are local demonstrations only; nothing is sent, measured, saved, or used to train a model.":
    "Jaribu menyu ya simu ya kawaida na kituo kidogo cha ufuatiliaji wa uvuvi. Haya ni maonyesho ya ndani pekee; hakuna kinachotumwa, kupimwa, kuhifadhiwa, au kutumika kufundisha modeli.",
  "Feature-phone access": "Ufikiaji kwa simu ya kawaida",
  "USSD journey": "Safari ya USSD",
  SIMULATION: "UIGAJI",
  "Mvuvi coastal service": "Huduma ya pwani ya Mvuvi",
  "USSD menu simulation": "Uigaji wa menyu ya USSD",
  "Choose a service": "Chagua huduma",
  "Report pollution": "Ripoti uchafuzi",
  "Report a hazard": "Ripoti hatari",
  "Check demo points": "Angalia pointi za majaribio",
  "A short menu designed for a basic phone.":
    "Menyu fupi iliyoundwa kwa simu ya kawaida.",
  "Example balance · demo only": "Salio la mfano · uigaji pekee",
  "demo points": "pointi za majaribio",
  "Fictional balance. No points are earned, stored, or redeemable.":
    "Salio la kubuni. Hakuna pointi zinazopatikana, kuhifadhiwa, au kukombolewa.",
  "Back to menu": "Rudi kwenye menyu",
  "Choose a broad coast area": "Chagua eneo pana la pwani",
  "No exact GPS location is requested in this mock.":
    "Uigaji huu hauombi eneo halisi la GPS.",
  "Coast area": "Eneo la pwani",
  "Mombasa coast": "Pwani ya Mombasa",
  "Kilifi coast": "Pwani ya Kilifi",
  "Kwale coast": "Pwani ya Kwale",
  "Lamu coast": "Pwani ya Lamu",
  Continue: "Endelea",
  "Review demo signal": "Kagua ishara ya majaribio",
  "Finish simulation": "Maliza uigaji",
  "Demo complete": "Uigaji umekamilika",
  "Nothing was transmitted or saved. No Mvuvi report or reward was created.":
    "Hakuna kilichotumwa au kuhifadhiwa. Hakuna taarifa ya Mvuvi wala zawadi iliyoundwa.",
  "Start again": "Anza tena",
  "illustrative menu only": "menyu ya mfano pekee",
  "Not connected to a mobile network": "Haijaunganishwa na mtandao wa simu",
  "This is a local menu mock. It does not send a USSD request, submit a report, or award points.":
    "Huu ni mfano wa menyu ya ndani. Hautumi ombi la USSD, kuwasilisha taarifa, wala kutoa pointi.",
  "Important reporting boundary": "Mpaka muhimu wa utoaji wa taarifa",
  "The current waste-report flow requires a photo. A photo-free USSD signal would need a separate product and evidence policy; this demo does not change that requirement.":
    "Mtiririko wa sasa wa kuripoti taka unahitaji picha. Ishara ya USSD bila picha itahitaji sera tofauti ya bidhaa na ushahidi; uigaji huu haubadilishi sharti hilo.",
  "Open the separate rewards demo": "Fungua uigaji tofauti wa zawadi",
  "Reset simulation": "Anza upya uigaji",
  "Fisheries concept": "Dhana ya uvuvi",
  "Water and species station": "Kituo cha maji na viumbe",
  "Synthetic sample · not a measurement": "Sampuli ya uigaji · si kipimo",
  "These illustrative values come from a UI fixture. No sensor or water-quality API is connected; do not use them to judge water safety.":
    "Thamani hizi za mfano zinatoka kwenye data ya uigaji wa kiolesura. Hakuna kihisi wala API ya ubora wa maji iliyounganishwa; usizitumie kutathmini usalama wa maji.",
  "Water temperature": "Joto la maji",
  pH: "pH",
  "Dissolved oxygen": "Oksijeni iliyoyeyuka",
  Salinity: "Chumvi kwenye maji",
  "Clear local sample": "Futa sampuli ya ndani",
  "Record sample in simulation": "Rekodi sampuli kwenye uigaji",
  "Demo state only. This sample was not stored or sent.":
    "Hali ya uigaji pekee. Sampuli hii haikuhifadhiwa wala kutumwa.",
  "Species note · local demo only": "Dokezo la spishi · uigaji wa ndani pekee",
  "Try a locally used name. This note stays in this page and is not saved, sent to a model, or used for training.":
    "Jaribu jina linalotumika eneo lako. Dokezo hili hubaki kwenye ukurasa huu; halihifadhiwi, kutumwa kwa modeli, wala kutumika kufundishia.",
  "Enter a local species name": "Weka jina la spishi la eneo lako",
  "Try note": "Jaribu dokezo",
  "Local demo note added; it will clear when you leave or reload.":
    "Dokezo la uigaji limeongezwa; litafutika ukiondoka au kupakia upya.",
  "What a real monitoring flow would need":
    "Mtiririko halisi wa ufuatiliaji ungehitaji nini",
  "A selected, permitted data source; calibrated measurements; collection time and broad area; and consent before any species record could be considered for model research.":
    "Chanzo cha data kilichochaguliwa na kuruhusiwa; vipimo vilivyosawazishwa; muda na eneo pana la ukusanyaji; na ridhaa kabla ya rekodi yoyote ya spishi kuzingatiwa kwa utafiti wa modeli.",
  "No safety threshold, live API, sensor, or model training is connected.":
    "Hakuna kiwango cha usalama, API ya moja kwa moja, kihisi, au mafunzo ya modeli yaliyounganishwa.",
  "Open real field observations": "Fungua uchunguzi halisi wa eneo",
  "Open personal catch log": "Fungua daftari binafsi la samaki waliovuliwa",
  "Fictional points balance — simulation only":
    "Salio la pointi za kubuni — uigaji pekee",
  "Synthetic UI fixture — no sensor/API connected":
    "Data ya uigaji wa kiolesura — hakuna kihisi/API kilichounganishwa",
  "Feature-phone reporting": "Kuripoti kwa simu ya kawaida",
  "The interactive menu below is a demonstration only; no mobile network, real report, or points are connected.":
    "Menyu shirikishi hapa chini ni onyesho pekee; hakuna mtandao wa simu, taarifa halisi, au pointi zilizounganishwa.",
  "Try USSD simulation": "Jaribu uigaji wa USSD",
  "Fisheries and water observations": "Uvuvi na uchunguzi wa maji",
  "A local simulation for species notes and illustrative water readings. No sensor or quality API is connected.":
    "Uigaji wa ndani wa madokezo ya spishi na vipimo vya maji vya mfano. Hakuna kihisi wala API ya ubora wa maji iliyounganishwa.",
  "Open station simulation": "Fungua uigaji wa kituo",
  "Weather and sea conditions": "Hali ya hewa na bahari",
  "Not connected yet": "Bado haijaunganishwa",
  "Community trends and hotspots":
    "Mwelekeo wa jamii na maeneo yenye mikusanyiko",
  "Community-wide trends and hotspot summaries are not available in this prototype. Report details and exact locations remain private.":
    "Muhtasari wa mwenendo wa jamii na maeneo yenye mikusanyiko haupatikani kwenye toleo hili la mfano. Maelezo ya taarifa na maeneo halisi yanabaki kuwa ya faragha.",
  "SIMULATION ONLY — NOT A FORECAST": "UIGAJI PEKEE — SI UTABIRI",
  "Live marine forecasts and safety alerts are not available in this prototype. The values below are invented for a partner-contract demo, not sailing guidance. Check official local guidance before going out.":
    "Utabiri wa bahari na tahadhari za usalama za moja kwa moja hazipatikani. Thamani zilizo hapa chini zimebuniwa kwa ajili ya onyesho la makubaliano na mshirika; si mwongozo wa kusafiri baharini. Angalia mwongozo rasmi wa eneo lako kabla ya kutoka.",
  "Wind speed": "Kasi ya upepo",
  "Wave height": "Urefu wa mawimbi",
  "Illustrative validity window": "Muda wa mfano unaohusika",
  "{value} kn (sample)": "{value} kn (mfano)",
  "{value} m (sample)": "{value} m (mfano)",
  "06:00–12:00 EAT (illustrative test window)":
    "06:00–12:00 EAT (muda wa mfano wa majaribio)",
  "Generated UI fixture — no weather provider connected":
    "Data ya mfano iliyotengenezwa kwa kiolesura — hakuna chanzo cha hali ya hewa kilichounganishwa",
  "Synthetic preview": "Muhtasari wa uigaji",
  "A synthetic trends and hotspot scenario is available in the sandbox. It uses no real accounts, reports, or locations; real community summaries remain unavailable.":
    "Mfano wa uigaji wa mienendo na maeneo yenye mikusanyiko unapatikana kwenye sandbox. Hautumii akaunti, taarifa, au maeneo halisi; muhtasari halisi wa jamii bado haupatikani.",
  "Review data-exchange draft": "Kagua rasimu ya ubadilishanaji wa data",
  "Open official KMD daily marine forecast (external site)":
    "Fungua utabiri rasmi wa kila siku wa bahari wa KMD (tovuti ya nje)",
  "Open official KMD 7-day marine forecast (external site)":
    "Fungua utabiri rasmi wa siku 7 wa bahari wa KMD (tovuti ya nje)",
  "The KMD link opens its external official page; Mvuvi does not ingest its content or imply a partnership.":
    "Kiungo cha KMD hufungua ukurasa wao rasmi wa nje; Mvuvi haipakui maudhui hayo wala kudokeza kuwa kuna ushirikiano.",
  "View synthetic community preview": "Tazama muhtasari wa jamii wa uigaji",
  "A synthetic example is shown below for contract discussion. No live forecast or safety alert is connected; check official local guidance.":
    "Mfano wa uigaji hapa chini ni kwa majadiliano ya makubaliano. Hakuna utabiri wa moja kwa moja au tahadhari ya usalama iliyounganishwa; angalia mwongozo rasmi wa eneo lako.",
  "The reporter-facing preview below uses only synthetic fixtures. The real aggregate issue map remains a separate reviewer-only feature.":
    "Muhtasari hapa chini kwa watoa taarifa hutumia data ya uigaji pekee. Ramani halisi ya matukio yaliyojumlishwa ni huduma tofauti kwa wakaguzi pekee.",
  "A reviewer-only local simulator uses an invented case. There is no real agency account, case routing, notification, cleanup, or partner agreement.":
    "Uigaji wa ndani kwa wakaguzi pekee hutumia tukio la kubuni. Hakuna akaunti halisi ya taasisi, kuelekeza tukio, arifa, usafi, au makubaliano na mshirika.",
  "A synthetic preview demonstrates aggregation and suppression; the real issue map is reviewer-only and is not a public hotspot feed.":
    "Muhtasari wa uigaji unaonyesha ujumlishaji na kuficha data ndogo; ramani halisi ya matukio ni ya wakaguzi pekee na si chanzo cha umma cha maeneo yenye mikusanyiko.",
  "The reviewer workspace has a local-only agency/partner simulation; real handoff needs approved organizations, permissions, and response states.":
    "Sehemu ya wakaguzi ina uigaji wa ndani wa taasisi/mshirika pekee; makabidhiano halisi yanahitaji mashirika, ruhusa na hali za mwitikio zilizoidhinishwa.",
  "Weather, community, USSD, points, and fisheries examples here are simulations only. They make no network requests, use no real user data, create no real records or rewards, and provide no safety guidance.":
    "Mifano ya hali ya hewa, jamii, USSD, pointi na uvuvi hapa ni uigaji pekee. Haitumi maombi ya mtandao, haitumii data halisi ya mtumiaji, haitengenezi rekodi au zawadi halisi, na haitoi mwongozo wa usalama.",
  "Demo-only previews are labeled below; they do not mean that an external provider, partner, or live data feed is connected.":
    "Muhtasari wa maonyesho pekee umewekewa alama hapa chini; haimaanishi kuwa mtoa huduma, mshirika, au chanzo cha data ya moja kwa moja kimeunganishwa.",
  "These invented values only demonstrate fields for a future partner feed. They are not current, historical, or official conditions and must never be used to decide whether it is safe to go to sea.":
    "Thamani hizi zilizobuniwa zinaonyesha sehemu za data zinazoweza kutumiwa na mshirika baadaye pekee. Si hali za sasa, za kihistoria, au rasmi; kamwe usizitumie kuamua kama ni salama kwenda baharini.",
  "Forecast area": "Eneo la utabiri",
  "Synthetic test zone (no real geography)":
    "Eneo la majaribio la uigaji (si eneo halisi)",
  "12 kn (sample)": "12 kn (mfano)",
  "0.8 m (sample)": "0.8 m (mfano)",
  "Discussion draft — not an agreement":
    "Rasimu ya majadiliano — si makubaliano",
  "Two-way partner data exchange":
    "Ubadilishanaji wa data wa pande mbili na mshirika",
  "The intended idea is that Mvuvi shares agreed, privacy-screened information and a partner returns useful information or an explicit response status. No partner or exchange is approved yet.":
    "Wazo ni Mvuvi kushiriki taarifa zilizoidhinishwa na kuchujwa kwa faragha, kisha mshirika arudishe taarifa muhimu au hali ya mwitikio iliyo wazi. Hakuna mshirika au ubadilishanaji ulioidhinishwa bado.",
  "What Mvuvi could provide (only if approved)":
    "Taarifa ambazo Mvuvi inaweza kutoa (kwa idhini pekee)",
  "Privacy-screened aggregate report trends":
    "Mienendo ya taarifa zilizojumlishwa na kuchujwa kwa faragha",
  "Human review state kept separate from AI suggestions":
    "Hali ya uhakiki wa binadamu ibaki tofauti na mapendekezo ya AI",
  "Voluntary fisher records only under agreed consent and use rules":
    "Rekodi za hiari za wavuvi kwa ridhaa na masharti ya matumizi yaliyokubaliwa pekee",
  "What a partner could return (only if agreed)":
    "Taarifa ambazo mshirika anaweza kurudisha (kwa makubaliano pekee)",
  "Attributed marine forecast with issue and validity times":
    "Utabiri wa bahari wenye chanzo kilichotajwa, muda wa kutolewa na muda unaohusika",
  "Source, units, coverage, update cadence, and stale status":
    "Chanzo, vipimo, eneo linalofunikwa, ratiba ya masasisho, na hali ya data iliyopitwa na wakati",
  "Acknowledgement or response status with a defined meaning":
    "Uthibitisho wa kupokea au hali ya mwitikio yenye maana iliyofafanuliwa",
  "Open decisions: partner identity, permitted data fields and use, privacy/consent, delivery method, attribution, update schedule, and response expectations. No exact fisher locations or identities are included by default.":
    "Maamuzi yanayosubiri: utambulisho wa mshirika, sehemu na matumizi ya data yanayoruhusiwa, faragha/ridhaa, njia ya uwasilishaji, kutaja chanzo, ratiba ya masasisho, na matarajio ya mwitikio. Maeneo halisi au utambulisho wa mvuvi haujumuishwi kwa chaguo-msingi.",
  "SYNTHETIC COMMUNITY DATA — NOT REAL REPORTS":
    "DATA YA UIGAJI WA JAMII — SI TAARIFA HALISI",
  "Community trends and hotspot simulation":
    "Uigaji wa mienendo ya jamii na maeneo yenye mikusanyiko",
  "This local-only fixture illustrates submission-volume trends and privacy suppression. It uses no real reports, accounts, locations, or database; real multi-account testing still needs an approved test environment.":
    "Data hii ya mfano inayoonekana hapa pekee inaonyesha mwelekeo wa idadi ya uwasilishaji na kuficha data kwa faragha. Haitumii taarifa, akaunti, maeneo, au hifadhidata halisi; majaribio halisi ya akaunti nyingi bado yanahitaji mazingira yaliyoidhinishwa.",
  "Sample period A": "Kipindi cha mfano A",
  "Sample period B": "Kipindi cha mfano B",
  "Sample period C": "Kipindi cha mfano C",
  "Waste report submissions": "Taarifa za taka zilizowasilishwa",
  "Counts represent submitted records in this fixture, not pollution prevalence, cleanup outcomes, fishing effort, fish stocks, or causation.":
    "Idadi hizi ni rekodi zilizowasilishwa kwenye mfano huu; hazionyeshi kiwango cha uchafuzi, matokeo ya usafi, juhudi za uvuvi, wingi wa samaki, au sababu ya tukio.",
  "Synthetic hotspot cells": "Sehemu za ramani za uigaji zenye mikusanyiko",
  "Fictional 1 km grid A": "Gridi ya kubuni ya kilomita 1 A",
  "Fictional 1 km grid B": "Gridi ya kubuni ya kilomita 1 B",
  "5+ synthetic test accounts":
    "Akaunti 5 au zaidi za majaribio zilizotengenezwa",
  "Suppressed — below the minimum-contributor threshold":
    "Imefichwa — iko chini ya kiwango cha chini cha wachangiaji",
  "{count} synthetic submissions": "Mawasilisho {count} ya uigaji",

  "Your reports": "Taarifa zako",
  "Built for Kenya’s coastal fishing communities":
    "Imetengenezwa kwa jamii za wavuvi wa pwani ya Kenya",
  About: "Kuhusu",
  "Better landing records. Clearer coastal evidence.":
    "Rekodi bora za kutua kwa samaki. Ushahidi wa pwani ulio wazi zaidi.",
  "Two separate workflows": "Mtiririko miwili tofauti ya kazi",
  "Access depends on your account and assigned site. The two workflows do not share private fisher finance or environmental review decisions.":
    "Ufikiaji hutegemea akaunti yako na eneo ulilopewa. Mitiririko hii miwili haishiriki taarifa za faragha za fedha za mvuvi wala maamuzi ya ukaguzi wa mazingira.",
  "Illustrative coastal graphic; not field evidence.":
    "Mchoro wa pwani kwa mfano tu; si ushahidi wa uwandani.",
  "Simpler fish landings. Better coastal waste evidence.":
    "Rekodi rahisi za kutua kwa samaki. Ushahidi bora wa taka za pwani.",
  "Mvuvi connects BMU-assisted landing records for fishers with a separate coastal-waste evidence workflow for environmental teams.":
    "Mvuvi huunganisha rekodi za kutua kwa samaki kwa usaidizi wa BMU na eneo tofauti la kazi la ushahidi wa taka za pwani kwa timu za mazingira.",
  "Sign in to my Mvuvi workspace": "Ingia kwenye eneo langu la kazi la Mvuvi",
  "Report coastal waste": "Ripoti taka za pwani",
  "Fishers can use BMU-assisted landing records without collecting coastal-waste evidence. Staff and partners use separate, assigned workspaces.":
    "Wavuvi wanaweza kutumia rekodi za kutua kwa samaki za BMU bila kukusanya ushahidi wa taka za pwani. Wafanyakazi na washirika hutumia maeneo tofauti waliyopewa.",
  "Two workflows. One coastal focus.":
    "Njia mbili za kazi. Lengo moja la pwani.",
  "A shared station records the fisher, trip and catch weight. The fisher can later check linked landing and sale details.":
    "Kituo cha pamoja hurekodi mvuvi, safari na uzito wa samaki. Baadaye mvuvi anaweza kuangalia rekodi za kutua na mauzo zilizounganishwa.",
  "Assigned teams preserve original images, review observations and prepare referral files. Preparation does not send them.":
    "Timu zilizopewa ruhusa huhifadhi picha asili, hukagua uchunguzi na kuandaa faili za rufaa. Kuandaa hakutumi rufaa.",
  "Mvuvi records support local work; they do not replace KeFS registration, official receipts or field-authority decisions.":
    "Rekodi za Mvuvi husaidia kazi za eneo husika; hazichukui nafasi ya usajili wa KeFS, risiti rasmi au maamuzi ya mamlaka za eneo.",
  "Private community waste reporting": "Taarifa za kibinafsi za taka za jamii",
  "Share what you observe. Keep your reports private.":
    "Shiriki unachokiona. Hifadhi taarifa zako kwa faragha.",
  "A simple way to record what you see along the coast and manage your own reports.":
    "Njia rahisi ya kurekodi unachokiona ufukweni na kusimamia taarifa zako binafsi.",
  "For people and communities living and working by the ocean.":
    "Kwa watu na jamii zinazoishi na kufanya kazi karibu na bahari.",
  "Start a report": "Anza taarifa",
  "You can save a draft when offline.":
    "Unaweza kuhifadhi rasimu ukiwa nje ya mtandao.",
  "Report history": "Historia ya taarifa",
  "Only you can view your reports and their private photos.":
    "Ni wewe pekee unayeweza kuona taarifa zako na picha zake za faragha.",
  "Submit a report": "Wasilisha taarifa",
  "Loading your reports…": "Inapakia taarifa zako…",
  "No reports yet": "Bado hakuna taarifa",
  "Share a photo and the details of a waste observation to get started.":
    "Shiriki picha na maelezo ya uchafu ulioona ili kuanza.",
  "Create your first report": "Tengeneza taarifa yako ya kwanza",
  "Load more reports": "Pakia taarifa zaidi",
  "Waste observation": "Uchunguzi wa taka",
  Submitted: "Imewasilishwa",
  Submission: "Uwasilishaji",
  Classification: "Uainishaji",
  Correction: "Marekebisho",
  "View report →": "Tazama taarifa →",
  "Your session has ended.": "Kipindi chako cha kuingia kimeisha.",
  "to view your reports.": "ili kuona taarifa zako.",
  "Your reports are unchanged; check your connection and try again.":
    "Taarifa zako hazijabadilika; kagua muunganisho wako kisha ujaribu tena.",
  Retry: "Jaribu tena",
  "Could not load your reports. Please try again.":
    "Hatukuweza kupakia taarifa zako. Tafadhali jaribu tena.",
  "Private report": "Taarifa ya faragha",
  "Submit a correction": "Wasilisha marekebisho",
  "The report submission is separate from AI processing.":
    "Uwasilishaji wa taarifa ni tofauti na uchakataji wa AI.",
  "This status describes classification processing only.":
    "Hali hii inaeleza uchakataji wa uainishaji pekee.",
  "This is a correction. The original report remains unchanged.":
    "Haya ni marekebisho. Taarifa ya awali haijabadilishwa.",
  "View original report": "Tazama taarifa ya awali",
  "Report photo": "Picha ya taarifa",
  "Photo unavailable.": "Picha haipatikani.",
  Description: "Maelezo",
  Observed: "Ilionekana",
  "Latitude (WGS84)": "Latitudo (WGS84)",
  "Longitude (WGS84)": "Longitudo (WGS84)",
  "Report ID": "Kitambulisho cha taarifa",
  "← Back to report history": "← Rudi kwenye historia ya taarifa",
  "The private photo is unavailable.": "Picha ya faragha haipatikani.",
  "Your session has ended. Sign in to view this private photo.":
    "Kipindi chako cha kuingia kimeisha. Ingia ili kuona picha hii ya faragha.",
  "The private photo could not be loaded. Check your connection and try again.":
    "Picha ya faragha haikuweza kupakiwa. Kagua muunganisho wako kisha ujaribu tena.",
  "Loading private photo…": "Inapakia picha ya faragha…",
  "Photo attached to this private waste report":
    "Picha iliyoambatanishwa na taarifa hii ya faragha kuhusu taka",
  "Sign in to view this report": "Ingia ili kuona taarifa hii",
  "Report not found": "Taarifa haikupatikana",
  "Could not load this report": "Hatukuweza kupakia taarifa hii",
  "Your session has ended. Sign in to continue.":
    "Kipindi chako cha kuingia kimeisha. Ingia ili uendelee.",
  "This report may not exist or may not be available to your account.":
    "Huenda taarifa hii haipo au haipatikani kwa akaunti yako.",
  "Check your connection and try again.":
    "Kagua muunganisho wako kisha ujaribu tena.",
  "Try again": "Jaribu tena",
  "Back to report history": "Rudi kwenye historia ya taarifa",
  Unavailable: "Haipatikani",
  "Sign in to continue": "Ingia ili uendelee",
  "Original report unavailable": "Taarifa ya awali haipatikani",
  "Your session has ended. Sign in to view your report.":
    "Kipindi chako cha kuingia kimeisha. Ingia ili kuona taarifa yako.",
  "We could not load the original report. Check your connection and try again.":
    "Hatukuweza kupakia taarifa ya awali. Kagua muunganisho wako kisha ujaribu tena.",
  "Loading the original report…": "Inapakia taarifa ya awali…",
  "AI suggestion — not a human verification decision":
    "Pendekezo la AI — si uamuzi wa uthibitishaji wa mtu",
  "Classification details": "Maelezo ya uainishaji",
  "Mock fixture only": "Matokeo ya majaribio pekee",
  "This result needs review. This does not mean a person has reviewed this report.":
    "Matokeo haya yanahitaji kukaguliwa. Hii haimaanishi kuwa mtu amekagua taarifa hii.",
  "Failure code": "Msimbo wa hitilafu",
  "No safe failure code was provided.":
    "Hakuna msimbo salama wa hitilafu uliotolewa.",
  "Your submitted report and photo are unchanged.":
    "Taarifa uliyowasilisha na picha yake hazijabadilika.",
  "If this persists, contact support and share this code.":
    "Tatizo likiendelea, wasiliana na usaidizi na uwape msimbo huu.",
  "Check back later or contact support if classification remains unavailable.":
    "Angalia tena baadaye au wasiliana na usaidizi ikiwa uainishaji bado haupatikani.",
  "AI suggestion predictions": "Utabiri wa pendekezo la AI",
  "No prediction details are available for this suggestion.":
    "Hakuna maelezo ya utabiri yanayopatikana kwa pendekezo hili.",
  Model: "Muundo wa AI",
  "Suggestion returned": "Pendekezo lilipatikana",
  "Technical suggestion details": "Maelezo ya kiufundi ya pendekezo",
  "Contract version": "Toleo la mkataba",
  "Request ID": "Kitambulisho cha ombi",
  "Your session has ended. Sign in again to update classification status.":
    "Kipindi chako cha kuingia kimeisha. Ingia tena ili kusasisha hali ya uainishaji.",
  Checking: "Inakagua",
  "Check status now": "Angalia hali sasa",
  "Automatically checks every 10 seconds for up to 2 minutes.":
    "Hukagua kiotomatiki kila sekunde 10 kwa hadi dakika 2.",
  "Retrying classification…": "Inajaribu tena uainishaji…",
  "Retry AI classification": "Jaribu tena uainishaji wa AI",
  "This retries classification for this existing report; it does not submit another report.":
    "Hii inajaribu tena uainishaji wa taarifa hii; haiwasilishi taarifa nyingine.",
  "Classification is queued. Your report has already been submitted.":
    "Uainishaji uko kwenye foleni. Taarifa yako tayari imewasilishwa.",
  "Classification is processing. Your report has already been submitted.":
    "Uainishaji unachakatwa. Taarifa yako tayari imewasilishwa.",
  "An AI suggestion is available below. It is not a verified finding.":
    "Pendekezo la AI linapatikana hapa chini. Si matokeo yaliyothibitishwa.",
  "The AI result needs review; the report remains submitted.":
    "Matokeo ya AI yanahitaji kukaguliwa; taarifa bado imewasilishwa.",
  "AI classification failed. The accepted report remains available.":
    "Uainishaji wa AI haukufaulu. Taarifa iliyopokelewa bado inapatikana.",
  "Classification status: {status}.": "Hali ya uainishaji: {status}.",
  "We could not update classification status. Please try again.":
    "Hatukuweza kusasisha hali ya uainishaji. Tafadhali jaribu tena.",
  "Correct a report": "Rekebisha taarifa",
  "Community report": "Taarifa ya jamii",
  "Report a waste observation": "Ripoti uchunguzi wa taka",
  "Add one photo, confirm the location coordinates, and tell us when you observed it.":
    "Ongeza picha moja, thibitisha viwianishi vya eneo, na utuambie ulipoiona.",
  "This creates a new report linked to the original. The original report and its photo remain unchanged. A new photo is required.":
    "Hii itatengeneza taarifa mpya iliyounganishwa na ya awali. Taarifa ya awali na picha yake havitabadilika. Picha mpya inahitajika.",
  "Local draft · not sent to Mvuvi":
    "Rasimu ya kwenye kifaa · haijatumwa kwa Mvuvi",
  "Saving this draft on this device…": "Inahifadhi rasimu hii kwenye kifaa…",
  "Saved on this device. You can close the app and reopen it later.":
    "Imehifadhiwa kwenye kifaa hiki. Unaweza kufunga programu na kuifungua tena baadaye.",
  "This draft has not been submitted.": "Rasimu hii haijawasilishwa.",
  "You are offline. Reconnect, then choose Submit this draft.":
    "Huna muunganisho wa intaneti. Unganisha tena, kisha uchague Wasilisha rasimu hii.",
  "Back to saved drafts": "Rudi kwenye rasimu zilizohifadhiwa",
  "The draft remains in this open form; try saving again after freeing device storage.":
    "Rasimu bado iko kwenye fomu hii iliyo wazi; jaribu kuhifadhi tena baada ya kuongeza nafasi kwenye kifaa.",
  "Choose a photo no larger than 10 MiB.": "Chagua picha isiyozidi MiB 10.",
  "The photo is too large. Your form is still here.":
    "Picha ni kubwa mno. Fomu yako bado ipo hapa.",
  "Choose a JPEG, PNG, or WebP photo.": "Chagua picha ya JPEG, PNG au WebP.",
  "This photo type is not supported. Your form is still here.":
    "Aina hii ya picha haitumiki. Fomu yako bado ipo hapa.",
  "This submission key was already used for different report details. Change the form and submit again.":
    "Ufunguo huu wa uwasilishaji umetumika tayari kwa maelezo tofauti. Badilisha fomu kisha uwasilishe tena.",
  "Check the fields marked below. Your form data has been kept.":
    "Kagua sehemu zilizoonyeshwa hapa chini. Taarifa zako kwenye fomu zimehifadhiwa.",
  "We could not submit the report. Check your connection and try again; your form data has been kept.":
    "Hatukuweza kuwasilisha taarifa. Kagua muunganisho wako kisha ujaribu tena; taarifa zako kwenye fomu zimehifadhiwa.",
  "Wait for the selected local draft to finish opening.":
    "Subiri rasimu iliyochaguliwa ifunguke kikamilifu.",
  "Check the fields marked below before submitting.":
    "Kabla ya kuwasilisha, kagua sehemu zilizoonyeshwa hapa chini.",
  "Checking whether this account is still active…":
    "Inakagua ikiwa akaunti hii bado inatumika…",
  "This account changed in another tab. Reload this page or sign in again to continue.":
    "Akaunti hii imebadilika kwenye kichupo kingine. Pakia upya ukurasa huu au ingia tena ili uendelee.",
  "Sign in again": "Ingia tena",
  "Opening your local draft…": "Inafungua rasimu yako ya kwenye kifaa…",
  "Could not save or open this local draft on this device.":
    "Hatukuweza kuhifadhi au kufungua rasimu hii kwenye kifaa.",
  Photo: "Picha",
  "One JPEG, PNG, or WebP image. Maximum size 10 MiB. Your selected photo is sent privately with your report.":
    "Picha moja ya JPEG, PNG au WebP. Ukubwa wa juu ni MiB 10. Picha uliyochagua itatumwa kwa faragha pamoja na taarifa yako.",
  "Preview of the photo selected for this report":
    "Onyesho la awali la picha iliyochaguliwa kwa taarifa hii",
  "Replace photo": "Badilisha picha",
  "Date and time observed": "Tarehe na saa ilipoonekana",
  "Observation location": "Eneo la uchunguzi",
  "Choose whether to request one-time GPS or enter WGS84 coordinates. Mvuvi does not read photo metadata. When submitted, coordinates, source, and browser-estimated GPS accuracy are stored with your private report.":
    "Chagua kuomba GPS mara moja au kuweka viwianishi vya WGS84 mwenyewe. Mvuvi haisomi metadata ya picha. Ukiziwasilisha, viwianishi, chanzo na makadirio ya usahihi wa GPS ya kivinjari huhifadhiwa pamoja na taarifa yako ya faragha.",
  "Use my current location": "Tumia eneo nilipo sasa",
  "Getting location…": "Inapata eneo…",
  "Approximate GPS accuracy": "Usahihi wa makadirio ya GPS",
  "Check the coordinates against the place you observed before confirming.":
    "Linganisha viwianishi na mahali ulipoona kabla ya kuthibitisha.",
  "I confirm that the displayed WGS84 coordinates are correct for this observation.":
    "Ninathibitisha kuwa viwianishi vya WGS84 vinavyoonyeshwa ni sahihi kwa uchunguzi huu.",
  "This browser does not support location. Enter coordinates manually.":
    "Kivinjari hiki hakiwezi kupata eneo. Weka viwianishi mwenyewe.",
  "Location permission was denied. You can enter coordinates manually.":
    "Ruhusa ya eneo imekataliwa. Unaweza kuweka viwianishi mwenyewe.",
  "The location is temporarily unavailable. Enter coordinates manually.":
    "Eneo halipatikani kwa sasa. Weka viwianishi mwenyewe.",
  "Getting location took too long. Try again or enter coordinates manually.":
    "Kupata eneo kumechukua muda mrefu. Jaribu tena au weka viwianishi mwenyewe.",
  "The browser returned an invalid location. Enter coordinates manually.":
    "Kivinjari kimetoa eneo lisilo sahihi. Weka viwianishi mwenyewe.",
  "Location source": "Chanzo cha eneo",
  "Browser geolocation": "Eneo kutoka GPS ya kivinjari",
  "Manually entered": "Limewekwa mwenyewe",
  Latitude: "Latitudo",
  "WGS84, from −90 to 90": "WGS84, kuanzia −90 hadi 90",
  Longitude: "Longitudo",
  "WGS84, from −180 to 180": "WGS84, kuanzia −180 hadi 180",

  "(optional)": "(si lazima)",
  "What did you notice about the waste?": "Umegundua nini kuhusu taka hizi?",
  "Maximum 1,000 Unicode code points.": "Upeo wa alama 1,000 za Unicode.",
  "Saving draft…": "Inahifadhi rasimu…",
  "Save draft on this device": "Hifadhi rasimu kwenye kifaa hiki",
  "Submitting…": "Inawasilisha…",
  "Draft submitted": "Rasimu imewasilishwa",
  "Submit this draft": "Wasilisha rasimu hii",
  "Submit correction": "Wasilisha marekebisho",
  "Submit report": "Wasilisha taarifa",
  "Your report and photo are private to your account. Submission is always explicit; this form does not submit in the background.":
    "Taarifa na picha yako ni za faragha kwa akaunti yako. Uwasilishaji hufanywa kwa hatua yako ya wazi; fomu hii haiwasilishi taarifa chinichini.",
  "Your report was submitted.": "Taarifa yako imewasilishwa.",
  "These are separate report states.": "Hizi ni hali tofauti za taarifa.",
  "View this report": "Tazama taarifa hii",
  "View report history": "Tazama historia ya taarifa",
  "Choose one JPEG, PNG, or WebP photo.":
    "Chagua picha moja ya JPEG, PNG au WebP.",
  "Enter the date and time you observed this.":
    "Weka tarehe na saa ulipoona hili.",
  "Enter a latitude between −90 and 90.": "Weka latitudo kati ya −90 na 90.",
  "Enter a longitude between −180 and 180.":
    "Weka longitudo kati ya −180 na 180.",
  "Confirm that these coordinates are correct for this observation.":
    "Thibitisha kuwa viwianishi hivi ni sahihi kwa uchunguzi huu.",
  "Provide an RFC 3339 timestamp with an offset.":
    "Weka tarehe na saa ya RFC 3339 pamoja na tofauti ya saa za eneo.",
  "Provide a valid RFC 3339 timestamp with an offset.":
    "Weka tarehe na saa sahihi ya RFC 3339 pamoja na tofauti ya saa za eneo.",
  "Provide confirmed latitude and longitude.":
    "Weka latitudo na longitudo zilizothibitishwa.",
  "Latitude must be between -90 and 90.":
    "Latitudo lazima iwe kati ya -90 na 90.",
  "Longitude must be between -180 and 180.":
    "Longitudo lazima iwe kati ya -180 na 180.",
  "Confirm the reported coordinates.":
    "Thibitisha viwianishi vilivyowasilishwa.",
  "Description must be text.": "Maelezo lazima yawe maandishi.",
  "Description must be at most 1,000 characters.":
    "Maelezo hayawezi kuzidi herufi 1,000.",
  "Provide one photo file.": "Weka faili moja la picha.",
  "Description must be 1,000 Unicode code points or fewer.":
    "Maelezo lazima yawe na alama 1,000 za Unicode au chache zaidi.",
  "Please check this field and try again.":
    "Tafadhali kagua sehemu hii kisha ujaribu tena.",
  "This local draft is unavailable for the signed-in account.":
    "Rasimu hii ya kwenye kifaa haipatikani kwa akaunti iliyoingia.",
  "Could not open local draft storage.":
    "Hatukuweza kufungua hifadhi ya rasimu za kifaa.",
  "The draft could not be saved on this device.":
    "Rasimu haikuweza kuhifadhiwa kwenye kifaa hiki.",
  "The local draft is not ready to submit.":
    "Rasimu ya kwenye kifaa haijawa tayari kuwasilishwa.",
  "Could not read local drafts.": "Hatukuweza kusoma rasimu za kwenye kifaa.",
  "Could not open this local draft.":
    "Hatukuweza kufungua rasimu hii ya kwenye kifaa.",
  "Could not save this local draft.":
    "Hatukuweza kuhifadhi rasimu hii ya kwenye kifaa.",
  "Could not remove this local draft.":
    "Hatukuweza kuondoa rasimu hii ya kwenye kifaa.",
  "Could not remove this account’s local drafts.":
    "Hatukuweza kuondoa rasimu za kwenye kifaa za akaunti hii.",
  "Could not safely remove this account’s local drafts.":
    "Hatukuweza kuondoa kwa usalama rasimu za kwenye kifaa za akaunti hii.",
  "Could not remember the reporter account locally.":
    "Hatukuweza kuhifadhi kumbukumbu ya akaunti ya mtoa taarifa kwenye kifaa.",
  "Could not read the local reporter account.":
    "Hatukuweza kusoma akaunti ya mtoa taarifa iliyo kwenye kifaa.",
  "Saved drafts could not be loaded on this device.":
    "Rasimu zilizohifadhiwa hazikuweza kupakiwa kutoka kwenye kifaa hiki.",
  "This draft could not be deleted from this device.":
    "Rasimu hii haikuweza kufutwa kutoka kwenye kifaa hiki.",
  "Checking this device for a reporter account…":
    "Inakagua kifaa hiki kutafuta akaunti ya mtoa taarifa…",
  "Local draft storage could not be opened.":
    "Hifadhi ya rasimu za kwenye kifaa haikuweza kufunguliwa.",
  "Offline draft workspace · server reports are not stored here.":
    "Sehemu ya rasimu bila mtandao · taarifa za seva hazihifadhiwi hapa.",
  "No reporter account is available offline":
    "Hakuna akaunti ya mtoa taarifa inayopatikana bila mtandao",
  "Sign in while connected to open this device’s drafts. Mvuvi does not store credentials or private server pages for offline use.":
    "Ingia ukiwa umeunganishwa ili kufungua rasimu za kifaa hiki. Mvuvi haihifadhi vitambulisho vya kuingia au kurasa za faragha za seva kwa matumizi bila mtandao.",
  "Sign in when online": "Ingia ukiwa mtandaoni",
  "Offline reporting": "Kutoa taarifa bila mtandao",
  "Create or reopen local drafts below. Submission is only available after you reconnect and choose to submit.":
    "Tengeneza au fungua tena rasimu za kwenye kifaa hapa chini. Unaweza kuwasilisha tu baada ya kuunganisha tena na kuchagua kuwasilisha.",
  "Create a local draft": "Tengeneza rasimu kwenye kifaa",
  "Report history and submitted report details need an internet connection.":
    "Historia na maelezo ya taarifa zilizowasilishwa yanahitaji muunganisho wa intaneti.",
  "On this device": "Kwenye kifaa hiki",
  "Saved local drafts": "Rasimu zilizohifadhiwa kwenye kifaa",
  "Local drafts have not been received by Mvuvi. Only this signed-in account can open them.":
    "Rasimu za kwenye kifaa hazijapokelewa na Mvuvi. Akaunti hii iliyoingia pekee ndiyo inaweza kuzifungua.",
  "Open offline workspace": "Fungua sehemu ya kazi bila mtandao",
  "Create draft": "Tengeneza rasimu",
  "Loading local drafts…": "Inapakia rasimu za kwenye kifaa…",
  "No unsent local drafts.":
    "Hakuna rasimu za kwenye kifaa ambazo hazijatumwa.",
  "Incomplete waste observation": "Uchunguzi wa taka ambao haujakamilika",
  "Local draft · not submitted": "Rasimu ya kwenye kifaa · haijawasilishwa",
  " · photo not added": " · picha haijaongezwa",
  "Last saved {date}": "Mara ya mwisho kuhifadhiwa {date}",
  Reopen: "Fungua tena",
  Delete: "Futa",
  recently: "hivi karibuni",
  "Loading report…": "Inapakia taarifa…",
  "We could not load this report.": "Hatukuweza kupakia taarifa hii.",
  "Report status": "Hali ya taarifa",
  "Could not load the original report.": "Hatukuweza kupakia taarifa ya awali.",
  "The session has expired. Sign in again.":
    "Kipindi cha kuingia kimeisha. Ingia tena.",
  "to view this private photo.": "ili kuona picha hii ya faragha.",
  "Private reports for {email}": "Taarifa za faragha za {email}",
  "Submitted {date}": "Iliwasilishwa {date}",
  Unknown: "Haijulikani",
  "date unavailable": "tarehe haipatikani",
  Queued: "Iko kwenye foleni",
  Processing: "Inachakatwa",
  "Result ready": "Matokeo yako tayari",
  "Needs review": "Inahitaji kukaguliwa",
  Failed: "Imeshindwa",
  Score: "Alama",
  "Loading…": "Inapakia…",
  "No waste was detected above the model threshold. You can still see the photo and description you submitted.":
    "Hakuna taka iliyogunduliwa zaidi ya kizingiti cha muundo wa AI. Bado unaweza kuona picha na maelezo uliyowasilisha.",
  "No waste was detected above the model threshold.":
    "Hakuna taka iliyogunduliwa juu ya kiwango cha muundo.",
  "Scores are per-detection model confidence, not calibrated probabilities.":
    "Alama ni uhakika wa utambuzi mmoja mmoja wa muundo wa AI, sio uwezekano uliorekebishwa.",
  "Processed in {count} ms.": "Uchakataji ulichukua milisekunde {count}.",
  "Suggestion outcome": "Matokeo ya pendekezo",
  "Classification complete": "Uainishaji umekamilika",
  "No waste detected": "Taka haikugunduliwa",
  "Classification attempts": "Majaribio ya uainishaji",
  "Classification attempts: {count}.": "Majaribio ya uainishaji: {count}.",
  "Only a failed classification can be retried.":
    "Ni uainishaji uliofaulu pekee unaoweza kujaribiwa tena.",
  Retryable: "Inaweza kujaribiwa tena",
  "Not retryable": "Haiwezi kujaribiwa tena",
  Waste: "Taka",
  "{percent}% confidence": "asilimia {percent} ya uhakika",
  "confidence unavailable": "uhakika haupatikani",
  "{count} region(s)": "eneo {count}",
  "The classification service is temporarily unavailable.":
    "Huduma ya uainishaji haipatikani kwa muda.",
  "The classification service is overloaded right now.":
    "Huduma ya uainishaji imejaa kazi kwa sasa.",
  "Classification hit an unexpected internal error.":
    "Uainishaji umepata hitilafu ya ndani isiyotarajiwa.",
  "The uploaded photo could not be processed.":
    "Picha iliyowasilishwa haikuweza kuchakatwa.",
  "The classification request timed out.":
    "Muda wa ombi la uainishaji uliisha.",
  "The classification model could not be loaded.":
    "Muundo wa uainishaji haukuweza kupakiwa.",
  "The report photo was unavailable for processing.":
    "Picha ya taarifa haipatikani kwa uchakataji.",
  "Model ID": "Kitambulisho cha muundo wa AI",
  "We could not reach the report service. Please try again.":
    "Hatukuweza kufikia huduma ya taarifa. Tafadhali jaribu tena.",
  "AI suggestion": "Pendekezo la AI",
  All: "Zote",
  "Back to review queue": "Rudi kwenye foleni ya ukaguzi",
  "Catch & sales": "Mavuno na mauzo",
  "Catch log": "Kumbukumbu ya mavuno",
  "Catch record saved.": "Rekodi ya mavuno imehifadhiwa.",
  "Choose a JPEG, PNG, or WebP photo up to 10 MiB.":
    "Chagua picha ya JPEG, PNG, au WebP hadi 10 MiB.",
  "Choose verified or rejected.": "Chagua imethibitishwa au imekataliwa.",
  "Choose whether to request one-time GPS or enter WGS84 coordinates. Mvuvi does not read photo metadata. When submitted, coordinates, source, and browser-estimated GPS accuracy are stored with your private record.":
    "Chagua kuomba GPS mara moja au kuweka viwianishi vya WGS84 mwenyewe. Mvuvi haisomi metadata ya picha. Ukiziwasilisha, viwianishi, chanzo na makadirio ya usahihi wa GPS ya kivinjari huhifadhiwa pamoja na rekodi yako ya faragha.",
  "Classification must be at most 200 characters.":
    "Uainishaji lazima uwe na herufi 200 au chini.",
  "Current decision": "Uamuzi wa sasa",
  "Date and time of catch": "Tarehe na saa ya mavuno",
  Decision: "Uamuzi",
  "Decision reason must be at least 3 characters.":
    "Sababu ya uamuzi lazima iwe na herufi 3 au zaidi.",
  "Decision reason must be at most 1,000 characters.":
    "Sababu ya uamuzi lazima iwe na herufi 1,000 au chini.",
  "Decision saved.": "Uamuzi umehifadhiwa.",
  "Enter a positive quantity.": "Ingiza kiasi chanya.",
  "Enter a valid total value in KES.":
    "Ingiza thamani sahihi ya jumla kwa KES.",
  "Enter the date and time of this catch.":
    "Ingiza tarehe na saa ya mavuno haya.",
  "Enter the observed species.": "Ingiza spishi uliyoiona.",
  "Enter the species or catch name.": "Ingiza spishi au jina la mavuno.",
  "Field observations": "Maoni ya uwandani",
  "Common/local name": "Jina la kawaida au la eneo lako",
  "Use the name people use in your area. A scientific name is not needed.":
    "Tumia jina linalotumiwa na watu wa eneo lako; jina la kisayansi halihitajiki.",
  "Enter the common/local name used in your area.":
    "Ingiza jina la kawaida linalotumiwa katika eneo lako.",
  "Local/common name:": "Jina la kawaida/eneo:",
  "Fishing area": "Eneo la uvuvi",
  "GPS accuracy": "Usahihi wa GPS",
  Hazard: "Hatari",
  High: "Juu",
  "Human verification": "Uthibitisho wa mtu",
  "Inspect private reports and record a human decision. AI suggestions remain separate from verification.":
    "Kagua taarifa za faragha na uandike uamuzi wa mtu. Mapendekezo ya AI yanabaki tofauti na uthibitisho.",
  "JPEG, PNG, or WebP, up to 10 MiB.": "JPEG, PNG, au WebP, hadi 10 MiB.",
  "Keep a voluntary catch and sales record":
    "Weka rekodi ya hiari ya mavuno na mauzo",
  "Load more catch records": "Pakia rekodi zaidi za mavuno",
  "Load more observations": "Pakia maoni zaidi",
  "Loading catch records…": "Inapakia rekodi za mavuno…",
  "Loading observations…": "Inapakia maoni…",
  "Loading reports…": "Inapakia taarifa…",
  Location: "Eneo",
  Low: "Chini",
  Medium: "Kati",
  "Needs attention": "Zinahitaji umakini",
  "No catch records yet.": "Bado hakuna rekodi za mavuno.",
  "No description provided.": "Hakuna maelezo yaliyotolewa.",
  "No field observations yet.": "Bado hakuna maoni ya uwandani.",
  "No human decision yet.": "Bado hakuna uamuzi wa mtu.",
  "No model labels are available.": "Hakuna lebo za muundo zinazopatikana.",
  "No photo": "Hakuna picha",
  "Not reviewed": "Haijakaguliwa",
  "Not specified": "Haijabainishwa",
  Notes: "Maelezo",
  "Observation saved.": "Maoni yamehifadhiwa.",
  "Observation type": "Aina ya maoni",
  "Observed {date}": "Ilionekana {date}",
  "Only you can view these records.":
    "Ni wewe pekee unaweza kuona rekodi hizi.",
  "Open report": "Fungua taarifa",
  Other: "Nyingine",
  "Photo attached to this private observation":
    "Picha iliyoambatishwa kwenye maoni haya ya faragha",
  Pollution: "Uchafuzi",
  Quantity: "Kiasi",
  "Queue filter": "Kichujio cha foleni",
  "Record an environmental observation": "Rekodi maoni ya mazingira",
  "What did you notice?": "Umeona nini?",
  "Choose what you observed, add when and where, and save a private record.":
    "Chagua ulichokiona, ongeza muda na mahali, kisha uhifadhi rekodi ya faragha.",
  "Record decision": "Rekodi uamuzi",
  "Record pollution, species sightings, hazards, and other environmental observations during your normal work. These records are private to you.":
    "Rekodi uchafuzi, maono ya spishi, hatari na maoni mengine ya mazingira wakati wa kazi yako ya kawaida. Rekodi hizi ni za faragha kwako.",
  "Record what you caught and sold so the app can accept fisheries and economic data when reporting and analysis are connected. These records are private to you.":
    "Rekodi ulichokamata na kuuza ili programu iweze kupokea data ya uvuvi na uchumi wakati ripoti na uchambuzi vitaunganishwa. Rekodi hizi ni za faragha kwako.",
  Rejected: "Imekataliwa",
  "Report evidence": "Ushahidi wa taarifa",
  "Review waste report": "Kagua taarifa ya taka",
  "Save catch record": "Hifadhi rekodi ya mavuno",
  "Save observation": "Hifadhi maoni",
  "Saving catch record…": "Inahifadhi rekodi ya mavuno…",
  "Saving decision…": "Inahifadhi uamuzi…",
  "Saving observation…": "Inahifadhi maoni…",
  Severity: "Ukali",
  "Species name": "Jina la spishi",
  "Species or catch name": "Spishi au jina la mavuno",
  "Species sighting": "Maono ya spishi",
  "The model output is a suggestion, not verification.":
    "Matokeo ya muundo ni pendekezo, si uthibitisho.",
  "Total value": "Thamani ya jumla",
  "Total value (KES)": "Thamani ya jumla (KES)",
  Unit: "Kipimo",
  Unreviewed: "Hazijakaguliwa",
  Verified: "Imethibitishwa",
  "We could not load the review queue. Please try again.":
    "Hatukuweza kupakia foleni ya ukaguzi. Tafadhali jaribu tena.",
  "We could not load this report. Please try again.":
    "Hatukuweza kupakia taarifa hii. Tafadhali jaribu tena.",
  "We could not save the catch record. Check the fields and try again.":
    "Hatukuweza kuhifadhi rekodi ya mavuno. Angalia sehemu na ujaribu tena.",
  "We could not save the decision. Check the fields and try again.":
    "Hatukuweza kuhifadhi uamuzi. Angalia sehemu na ujaribu tena.",
  "We could not save the observation. Check the fields and try again.":
    "Hatukuweza kuhifadhi maoni. Angalia sehemu na ujaribu tena.",
  "Your catch records": "Rekodi zako za mavuno",
  "Your observations": "Maoni yako",
  "Your session has ended. Sign in again to continue.":
    "Kipindi chako kimeisha. Ingia tena ili kuendelea.",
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
  "Explore coarse monthly aggregates of reviewed waste reports and reporter-submitted environmental observations. Unreviewed data is not verified.":
    "Chunguza muhtasari wa kila mwezi wa ripoti za taka zilizopitiwa na maoni ya mazingira yaliyowasilishwa na wavuvi. Taarifa ambazo hazijapitiwa hazijathibitishwa.",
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
  "Opening the map sends your IP address and viewed map area to Stadia Maps. Only thresholded aggregate cells are displayed; no report payload is sent to the tile provider.":
    "Kufungua ramani hutuma anwani yako ya IP na eneo unaloangalia kwa Stadia Maps. Seli za muhtasari zilizochujwa pekee ndizo zinazoonyeshwa; taarifa za ripoti hazitumwi kwa mtoa huduma wa ramani.",
  "Map tiles are unavailable. Use the aggregated cell list below.":
    "Vigae vya ramani havipatikani. Tumia orodha ya seli za muhtasari hapa chini.",
  "Aggregated issue cells": "Seli za masuala zilizojumlishwa",
  "Verified waste reports": "Ripoti za taka zilizothibitishwa",
  "Waste reports awaiting review": "Ripoti za taka zinazosubiri ukaguzi",
  "Rejected waste reports": "Ripoti za taka zilizokataliwa",
  "Reporter pollution observations": "Maoni ya uchafuzi yaliyowasilishwa",
  "Reporter hazard observations": "Maoni ya hatari yaliyowasilishwa",
  "Reporter species sightings": "Maono ya spishi yaliyowasilishwa",
  "Other reporter observations": "Maoni mengine yaliyowasilishwa",
  reports: "ripoti",
  reporters: "watoa taarifa",
  Cell: "Seli",
  "Selected issue cell": "Seli ya suala iliyochaguliwa",
  "Selected cell summary": "Muhtasari wa seli iliyochaguliwa",
  "Distinct reporters": "Watoa taarifa tofauti",
  "Grid cell": "Seli ya gridi",
  "Choose an eligible cell to inspect its aggregate.":
    "Chagua seli inayostahili ili kuona muhtasari wake.",
  "A verified report is a reviewer decision only. It does not indicate cleanup, enforcement, or incident resolution.":
    "Ripoti iliyothibitishwa ni uamuzi wa mkaguzi pekee. Haionyeshi kuwa usafi, utekelezaji wa sheria au utatuzi wa tukio umefanyika.",
  "Open interactive demo": "Fungua onyesho shirikishi",
  "Try the interactive judge demo": "Jaribu onyesho shirikishi la majaji",
  "Mvuvi field-to-response demo":
    "Onyesho la Mvuvi kutoka taarifa hadi mwitikio",
  "Choose a station and try the workflow yourself. Every case, reading, menu response, and map layer here is a local fictional demo; nothing is submitted or sent to a service.":
    "Chagua kituo na ujaribu mtiririko mwenyewe. Kesi, vipimo, majibu ya menyu na tabaka zote ni mifano ya kubuni iliyo kwenye ukurasa huu; hakuna kinachowasilishwa au kutumwa kwa huduma.",
  "Prototype boundary: this page does not contact mobile networks, sensors, government offices, satellite providers, or the Mvuvi database. The satellite layer is not connected; no imagery is simulated as real.":
    "Kikomo cha mfano: ukurasa huu hauwasiliani na mitandao ya simu, vitambuzi, ofisi za serikali, watoa picha za satelaiti wala hifadhidata ya Mvuvi. Tabaka la satelaiti halijaunganishwa; hakuna picha ya kuigiza inayowasilishwa kama halisi.",
  "Choose a demo station": "Chagua sehemu ya kujaribu",
  "Feature-phone USSD": "USSD ya simu ya kawaida",
  "Fisheries station": "Kituo cha uvuvi",
  "Agency workload": "Kazi za taasisi",
  "GIS layer explorer": "Chunguza tabaka za GIS",
  "For account access, ask the Mvuvi team for assistance.":
    "Kwa ufikiaji wa akaunti, omba msaada kutoka kwa timu ya Mvuvi.",
  "Historical catch notes": "Kumbukumbu za mavuno za awali",
  "Historical observations": "Maoni ya awali",
  "Historical records remain available. Ask Mvuvi for help with new records or corrections.":
    "Rekodi za awali bado zinapatikana. Omba msaada wa Mvuvi kwa rekodi mpya au marekebisho.",
  "Ask the Mvuvi team for assistance with a correction.":
    "Omba msaada wa timu ya Mvuvi kufanya marekebisho.",
  "Online assistance requests and assisted finance updates are not yet available. No message is sent from this screen.":
    "Maombi ya msaada mtandaoni na masasisho ya fedha kwa kusaidiwa bado hayapatikani. Hakuna ujumbe unaotumwa kutoka hapa.",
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
  "Species model assistance": "Msaada wa modeli ya spishi",
  "Species suggestions — not the landing species":
    "Mapendekezo ya spishi — si spishi iliyo kwenye rekodi",
  "Species recorded on landing": "Spishi iliyoandikwa kwenye rekodi",
  "Suggestions and human selections below are context only; they do not replace this recorded species.":
    "Mapendekezo na chaguo za binadamu hapa chini ni muktadha tu; hazibadilishi spishi iliyoandikwa kwenye rekodi.",
  "Human selection (context only)": "Chaguo la binadamu (muktadha tu)",
  "Model suggestions are optional and remain separate from the saved species. The workspace offers a nonfinancial JSON weighing record.":
    "Mapendekezo ya modeli ni ya hiari na hubaki tofauti na spishi iliyohifadhiwa. Sehemu ya kazi hutoa rekodi ya uzito isiyo ya fedha kwa JSON.",
  "Model suggestions are optional and remain separate from the saved species. A nonfinancial weighing slip is not yet available.":
    "Mapendekezo ya modeli ni ya hiari na hubaki tofauti na spishi iliyohifadhiwa. Hati ya uzito isiyo ya fedha bado haipatikani.",
  "Not run in this preview": "Haijaendeshwa katika onyesho hili",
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
  "Human selection": "Chaguo la binadamu",
  "Analysing original image…": "Inachanganua picha ya asili…",
  "Run model again": "Endesha modeli tena",
  "Analyse original image": "Changanua picha ya asili",
  "A model suggestion is not human verification. Review can continue without the model.":
    "Pendekezo la modeli si uthibitisho wa binadamu. Ukaguzi unaweza kuendelea bila modeli.",
  "Model analysis was unavailable or could not be saved. Retry or continue human review.":
    "Uchanganuzi wa modeli haukupatikana au haukuhifadhiwa. Jaribu tena au endelea na ukaguzi wa binadamu.",
  "No model match; this does not mean the area is clean.":
    "Modeli haikupata ulinganifu; hii haimaanishi kuwa eneo ni safi.",
  "Model suggests evidence needs review":
    "Modeli inapendekeza ushahidi ukaguliwe",
  "Model suggestion available": "Pendekezo la modeli linapatikana",
  "Maximum detection confidence": "Kiwango cha juu cha uhakika wa utambuzi",
  "Top detection score (not a probability)":
    "Alama ya juu ya utambuzi (si uwezekano)",
  detections: "vitambuzi",
  Analysed: "Imechanganuliwa",
  Landing: "Rekodi ya samaki waliotua",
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
  "Staff transcription does not independently verify payment.":
    "Kuingiza taarifa kwa mhudumu hakuthibitishi malipo kwa kujitegemea.",
  Received: "Imepokelewa",
  "Sale amount": "Kiasi cha mauzo",
  "Mvuvi-operated coastal service": "Huduma ya pwani inayoendeshwa na Mvuvi",
  "Mvuvi supports fishers and assigned teams with landing records, coastal information, and reviewed environmental evidence.":
    "Mvuvi huwasaidia wavuvi na timu zilizopewa majukumu kwa rekodi za samaki waliotua, taarifa za pwani na ushahidi wa mazingira uliokaguliwa.",
  "This preview is fictional and does not access, save, or send real records. Sign in to use an assigned workspace.":
    "Onyesho hili ni la kubuni na halifungui, kuhifadhi wala kutuma rekodi halisi. Ingia kutumia sehemu uliyopewa.",
  "Explore the service": "Chunguza huduma",
  "Assisted landing and separate checking":
    "Kurekodi samaki kwa kusaidiwa na ukaguzi tofauti",
  "A Mvuvi attendant records a participant, trip and species weights; a separate authorised checker reviews the record.":
    "Mhudumu wa Mvuvi hurekodi mshiriki, safari na uzito wa spishi; mkaguzi mwingine aliyeidhinishwa hukagua rekodi.",
  "Manual and browser-generated samples are available locally. No physical scale or live simulator connection is claimed.":
    "Uingizaji wa mkono na sampuli za kivinjari zinapatikana hapa. Hakuna dai la mizani halisi au muunganisho wa kiigaji cha moja kwa moja.",
  "Species model linkage and nonfinancial slip are not yet available in this preview.":
    "Muunganisho wa modeli ya spishi na hati isiyo ya fedha bado havipatikani katika onyesho hili.",
  "Open an assigned workspace": "Fungua sehemu uliyopewa",
  "The fisher workspace offers coarse-area weather and wave forecasts with source and update times. Forecasts do not guarantee safe conditions.":
    "Sehemu ya mvuvi hutoa utabiri wa hali ya hewa na mawimbi kwa eneo pana, pamoja na chanzo na muda wa kusasishwa. Utabiri hauhakikishi usalama.",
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
  "Environmental review walkthrough": "Mwongozo wa ukaguzi wa mazingira",
  "Product areas represented here": "Sehemu za bidhaa zinazoonyeshwa hapa",
  "Fisher records are personal; station weight checks and personal finances stay separate.":
    "Rekodi za mvuvi ni za binafsi; ukaguzi wa uzito kituoni na fedha binafsi hutenganishwa.",
  "Capture, verification, and correction history are demonstrated separately; simulated readings are not field measurements.":
    "Kuingiza taarifa, uthibitishaji na historia ya marekebisho huonyeshwa kando; vipimo vya uigaji si vipimo vya shambani.",
  "Environmental intake and review are distinct. A prepared referral is not a sent referral.":
    "Kupokea taarifa za mazingira na kuzikagua ni hatua tofauti. Rufaa iliyoandaliwa haijatumwa.",
  "Synthetic dashboard preview": "Muhtasari wa dashibodi ya majaribio",
  "Example landing": "Mfano wa rekodi ya samaki waliotua",
  "Personal landing records": "Rekodi binafsi za samaki waliotua",
  "Fisher account only": "Akaunti ya mvuvi pekee",
  "BMU weight-check status": "Hali ya ukaguzi wa uzito wa BMU",
  "Separate from fisher finances": "Imetenganishwa na fedha za mvuvi",
  "Finance details are private": "Maelezo ya fedha ni ya siri",
  "No financial amount is displayed in this public example.":
    "Kiasi chochote cha fedha hakionyeshwi katika mfano huu wa umma.",
  "Missing financial details remain unknown; no totals are invented.":
    "Maelezo ya fedha yasiyokuwepo hubaki hayajulikani; hakuna jumla zinazobuniwa.",
  "This is a synthetic interface example, not an account or a saved record.":
    "Huu ni mfano wa kiolesura cha majaribio, si akaunti wala rekodi iliyohifadhiwa.",
  "Environmental workflow preview": "Muhtasari wa mtiririko wa mazingira",
  "Evidence source": "Chanzo cha ushahidi",
  "Synthetic placeholder": "Kibadala cha majaribio",
  "Human review": "Uhakiki wa binadamu",
  "Awaiting demo step": "Inasubiri hatua ya onyesho",
  "Simulated in this page": "Imeigizwa kwenye ukurasa huu",
  "Referral status": "Hali ya rufaa",
  "Not prepared": "Haijaandaliwa",
  "Prepared · not sent": "Imeandaliwa · haijatumwa",
  "Simulate human review": "Onyesha ukaguzi wa binadamu wa mfano",
  "Prepare referral preview": "Andaa muhtasari wa rufaa",
  "Reset this example": "Weka mfano huu upya",
  "These controls update only this local demo state. No model runs, evidence is saved, official decision is made, or referral is dispatched.":
    "Vidhibiti hivi hubadilisha hali ya onyesho hili pekee. Hakuna modeli inayoendeshwa, ushahidi unaohifadhiwa, uamuzi rasmi unaofanywa wala rufaa inayotumwa.",
  "Coastal presentation scene": "Mandhari ya pwani kwa uwasilishaji",
  "Illustrative three-dimensional coastal scene, not a map or field image.":
    "Mchoro wa pwani wa pande tatu; si ramani wala picha ya shambani.",
  "This scene is decorative and illustrative; it is not live GIS, satellite imagery, or a field measurement.":
    "Mandhari haya ni ya mapambo na mfano; si GIS ya moja kwa moja, picha ya satelaiti wala kipimo cha shambani.",
  "Pause scene motion": "Sitisha mwendo wa mandhari",
  "Resume scene motion": "Endeleza mwendo wa mandhari",
  "Motion is paused by your system preference.":
    "Mwendo umesitishwa kulingana na mipangilio ya kifaa chako.",
  "Scene rendering unavailable; static illustration shown.":
    "Mandhari hayawezi kuonyeshwa kwa 3D; mchoro tuli unaonyeshwa.",
  "NO SIGN-IN": "HAIhitaji kuingia",
  "LOCAL ONLY": "NDANI YA UKURASA PEKEE",
  "RESET ANYTIME": "WEKA UPYA WAKATI WOWOTE",
  "Interactive demo station": "Kituo cha onyesho shirikishi",
  "All cases and readings are fictional and stay in this browser page. Nothing is submitted, sent, or saved.":
    "Kesi na vipimo vyote ni vya kubuni na hubaki kwenye ukurasa huu. Hakuna kinachowasilishwa, kutumwa au kuhifadhiwa.",
  "Choose a GIS layer": "Chagua tabaka la GIS",
  "Layer overview": "Muhtasari wa tabaka",
  "Report cells (demo)": "Seli za ripoti (onyesho)",
  "Forecast context (demo)": "Muktadha wa utabiri (onyesho)",
  "Satellite access": "Upatikanaji wa satelaiti",
  "Illustrative layer explorer": "Kichunguzi cha tabaka za mfano",
  "GIS layers, kept separate": "Tabaka za GIS zimetenganishwa",
  "Switch between schematic layers to see the intended workflow. Demo cells and labels are invented; this is not a live map, satellite image, forecast, or report feed.":
    "Badilisha tabaka za mchoro ili kuona mtiririko unaokusudiwa. Seli na majina ni ya kubuni; hii si ramani ya moja kwa moja, picha ya satelaiti, utabiri au taarifa za ripoti.",
  "Actual satellite scenes need an approved Google Earth Engine project and collection, or a separately approved imagery provider and terms. No scene is drawn here.":
    "Picha halisi za satelaiti zinahitaji mradi na mkusanyiko wa Google Earth Engine ulioidhinishwa, au mtoa picha na masharti yaliyoidhinishwa kando. Hakuna picha inayoonyeshwa hapa.",
  "Schematic coastal map demo": "Mchoro wa eneo la pwani kwa onyesho",
  "SCHEMATIC · FICTIONAL DEMO ZONE": "MCHORO · ENEO LA ONYESHO LA KUBUNI",
  "Not satellite imagery": "Si picha ya satelaiti",
  "Illustrative coastline · no real coordinates":
    "Mchoro wa pwani · hakuna viwianishi halisi",
  "Satellite layer not connected": "Tabaka la satelaiti halijaunganishwa",
  "This control explains the missing integration; it does not show cached, mocked, or substituted imagery. Provide an approved GEE project/source or approve an alternative provider before connecting scenes.":
    "Kidhibiti hiki kinaeleza muunganisho unaokosekana; hakionyeshi picha zilizohifadhiwa, za kubuni au zilizobadilishwa. Toa mradi/chanzo cha GEE kilichoidhinishwa au uidhinishe mtoa huduma mbadala kabla ya kuunganisha picha.",
  "One evidence layer at a time": "Tabaka moja la ushahidi kwa wakati",
  "Report cells would come only from privacy-thresholded submissions. Forecasts are environmental context. Neither layer proves pollution or changes the other layer's counts.":
    "Seli za ripoti zitatokana na taarifa zilizochujwa kwa faragha pekee. Utabiri ni muktadha wa mazingira. Hakuna tabaka linalothibitisha uchafuzi au kubadilisha hesabu za jingine.",
  "Demo cell A": "Seli ya onyesho A",
  "Demo cell B": "Seli ya onyesho B",
  "Demo cell C": "Seli ya onyesho C",
  "synthetic only": "ya kubuni pekee",
  "Environmental context · demo": "Muktadha wa mazingira · onyesho",
  "Forecasts describe conditions, not waste reports.":
    "Utabiri unaeleza hali, si ripoti za taka.",
  "Satellite access check": "Ukaguzi wa upatikanaji wa satelaiti",
  "No imagery request is made from this demo.":
    "Onyesho hili haliombi picha yoyote.",
  "Layer separation": "Utenganishaji wa tabaka",
  "Report evidence, forecast context, and imagery are separate layers.":
    "Ushahidi wa ripoti, muktadha wa utabiri na picha ni tabaka tofauti.",
  "Agency and government workload": "Kazi za taasisi na serikali",
  "Try a local queue, triage a fictional case, and walk it through acknowledgement, action, and closure. This is not connected to a government office or partner.":
    "Jaribu foleni ya ndani, panga kesi ya kubuni, kisha ifikishe kwenye uthibitisho, hatua na kufungwa. Hii haijaunganishwa na ofisi ya serikali au mshirika.",
  "All three cases and queue counts are invented and live only in this page's memory. Nothing is read from reports or sent to an organization, notification service, or database. Reset or reload to clear the demo.":
    "Kesi zote tatu na hesabu za foleni ni za kubuni na hukaa kwenye kumbukumbu ya ukurasa huu pekee. Hakuna ripoti inayosomwa wala taarifa inayotumwa kwa taasisi, huduma ya arifa au hifadhidata. Weka upya au pakia ukurasa upya kufuta onyesho.",
  "Simulated workload summary": "Muhtasari wa kazi za majaribio",
  "Awaiting triage": "Zinasubiri kupangwa",
  "Active simulations": "Majaribio yanayoendelea",
  "Completed in this demo": "Yaliyokamilika kwenye onyesho",
  "Agency work queue · simulation": "Foleni ya kazi za taasisi · jaribio",
  "DEMO DATA": "TAARIFA ZA ONYESHO",
  "Select a fictional case to review its local status.":
    "Chagua kesi ya kubuni ili kuona hali yake ya ndani.",
  "Shoreline debris assessment": "Tathmini ya vifusi ufukweni",
  "Fictional coast sector A": "Eneo la kubuni la pwani A",
  "Waste observation (synthetic)": "Uchunguzi wa taka (wa kubuni)",
  "Illustrative report summary. No real photo, report, coordinates, or person is attached.":
    "Muhtasari wa mfano. Hakuna picha, ripoti, viwianishi au mtu halisi aliyehusishwa.",
  "Human review is simulated for this case only.":
    "Uhakiki wa binadamu ni wa kuigiza kwa kesi hii pekee.",
  "Drainage outlet follow-up": "Ufuatiliaji wa sehemu ya kutolea maji",
  "Fictional coast sector B": "Eneo la kubuni la pwani B",
  "Environmental observation (synthetic)": "Uchunguzi wa mazingira (wa kubuni)",
  "Invented follow-up example for testing a referral workflow. No agency has received it.":
    "Mfano wa kubuni wa kujaribu rufaa. Hakuna taasisi iliyoupokea.",
  "No environmental incident has been verified.":
    "Hakuna tukio la mazingira lililothibitishwa.",
  "Fishing-gear collection check": "Ukaguzi wa ukusanyaji wa zana za uvuvi",
  "Fictional coast sector C": "Eneo la kubuni la pwani C",
  "Community observation (synthetic)": "Uchunguzi wa jamii (wa kubuni)",
  "Fictional scenario for demonstrating a monitor-and-follow-up action.":
    "Tukio la kubuni la kuonyesha ufuatiliaji na hatua ya baadaye.",
  "No catch or species data is included.":
    "Hakuna taarifa ya mavuno au spishi iliyojumuishwa.",
  "FICTIONAL CASE": "KESI YA KUBUNI",
  "Area · fictional": "Eneo · la kubuni",
  "Case type": "Aina ya kesi",
  "AI suggestion · simulated": "Pendekezo la AI · la kuigiza",
  "Example only; not a model result.": "Mfano pekee; si matokeo ya modeli.",
  "Human review · simulated": "Uhakiki wa binadamu · wa kuigiza",
  "Route to (simulation only)": "Elekeza kwa (jaribio pekee)",
  "Proposed next action": "Hatua inayopendekezwa",
  "Activity for this demo case": "Shughuli za kesi hii ya onyesho",
  "Reset all demo cases": "Weka upya kesi zote za onyesho",
  "County environment desk (simulation)":
    "Dawati la mazingira la kaunti (jaribio)",
  "Public agency desk (simulation)": "Dawati la taasisi ya umma (jaribio)",
  "Demo acknowledgement recorded for {organization}.":
    "Uthibitisho wa jaribio umerekodiwa kwa {organization}.",
  "Map layers": "Tabaka za ramani",
  "Generate next synthetic reading": "Tengeneza kipimo kingine cha kubuni",
  "Demo cycle {count}": "Mzunguko wa onyesho {count}",
  "Synthetic scenario A — no sensor/API connected":
    "Tukio la kubuni A — hakuna kihisi/API iliyounganishwa",
  "Synthetic scenario B — no sensor/API connected":
    "Tukio la kubuni B — hakuna kihisi/API iliyounganishwa",
  "Synthetic scenario C — no sensor/API connected":
    "Tukio la kubuni C — hakuna kihisi/API iliyounganishwa",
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
  "Needs correction": "Inahitaji marekebisho",
  "The attendant who entered the record should correct it and resubmit; the checker’s reason remains in history.":
    "Mhudumu aliyeingiza rekodi airekebishe na kuiwasilisha tena; sababu ya mkaguzi itabaki kwenye historia.",
  "A Mvuvi account email is optional. Leave it blank for assisted service; the unlinked landing remains site-only and cannot appear in another fisher’s account.":
    "Barua pepe ya akaunti ya Mvuvi si lazima. Iache wazi kwa huduma ya kusaidiwa; rekodi isiyounganishwa hubaki kwenye kituo na haitaonekana kwenye akaunti ya mvuvi mwingine.",
  "Participant link": "Muunganisho wa mshiriki",
  "Unlinked — assisted service": "Haijaunganishwa — huduma ya kusaidiwa",
  "Checker’s reason": "Sababu ya mkaguzi",
  "Proposed correction — original checked values remain active":
    "Marekebisho yaliyopendekezwa — thamani za awali zilizokaguliwa bado zinatumika",
  "Attendant’s reason": "Sababu ya mhudumu",
  "Change and checking history": "Historia ya mabadiliko na ukaguzi",
  "Saved version": "Toleo lililohifadhiwa",
  "Submitted version": "Toleo lililowasilishwa",
  Original: "Asili",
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
  "Check each species name and weight. Keep net weight or enter both gross and tare.":
    "Kagua jina la kila aina na uzito. Weka uzito halisi au ingiza uzito ghafi pamoja na wa chombo.",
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
  "Landing entry steps": "Hatua za kuingiza rekodi ya kutua",
  Participant: "Mshiriki",
  Trip: "Safari ya uvuvi",
  "Review and save": "Kagua na uhifadhi",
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
  "Manual entry is not a connected scale. Device readings are optional and not field-ready here.":
    "Uingizaji wa mkono si mizani iliyounganishwa. Vipimo vya kifaa ni vya hiari na bado havijathibitishwa kwa matumizi ya uwandani.",
  "Review before saving": "Kagua kabla ya kuhifadhi",
  "manual entry": "uingizaji wa mkono",
  gross: "ghafi",
  tare: "uzito wa chombo",
  unknown: "haijulikani",
  "Unknown details remain blank. Weights are manually entered and require a separate check.":
    "Maelezo yasiyojulikana hubaki wazi. Uzito huingizwa kwa mkono na unahitaji ukaguzi tofauti.",
  "Unknown details remain blank. A separate checker must verify this landing.":
    "Maelezo yasiyojulikana hubaki wazi. Mkaguzi tofauti lazima athibitishe rekodi hii ya kutua.",
  "Why does this record need correction?":
    "Kwa nini rekodi hii inahitaji kurekebishwa?",
  "The checked values remain active until a separate checker approves. This correction is a manual entry, not a new scale reading. The old source and version stay in history.":
    "Thamani zilizokaguliwa zitaendelea kutumika hadi mkaguzi tofauti aidhinishe. Marekebisho haya ni ingizo la mkono, si usomaji mpya wa mizani. Chanzo na toleo la awali vitabaki kwenye historia.",
  "Not yet confirmed by server. Do not change this draft; retry the same save safely.":
    "Bado seva haijathibitisha. Usibadilishe rasimu hii; jaribu tena kuihifadhi kwa usalama.",
  Back: "Rudi",
  "Cancel correction": "Ghairi marekebisho",
  "Retry same save": "Jaribu kuhifadhi tena",
  "Resubmit for checking": "Wasilisha tena ikaguliwe",
  "Submit correction for checking": "Wasilisha marekebisho yakaguliwe",
  "Money you marked received": "Pesa ulizoweka kuwa zimepokelewa",
  "This total uses your own sale and cost entries; Mvuvi has not independently confirmed payment. Net appears only when you mark money received and mark all costs entered.":
    "Jumla hii hutumia taarifa zako za mauzo na gharama; Mvuvi haijathibitisha malipo kwa kujitegemea. Salio huonyeshwa tu ukisema umepokea pesa na umeingiza gharama zote.",
  "BMU weight check: verified": "Ukaguzi wa uzito wa BMU: umethibitishwa",
  "Correction awaiting a separate check":
    "Marekebisho yanasubiri ukaguzi tofauti",
  "BMU returned this for correction": "BMU imerejesha hii irekebishwe",
  "BMU weight check: pending": "Ukaguzi wa uzito wa BMU: unasubiri",
  "Sale/cost record": "Rekodi ya mauzo/gharama",
  "Complete — fisher entered": "Imekamilika — imeingizwa na mvuvi",
  "Incomplete — fisher entries missing":
    "Haijakamilika — taarifa za mvuvi zinakosekana",
  "Sale status you report": "Hali ya mauzo unayoripoti",
  "I report money received": "Ninaripoti kuwa nimepokea pesa",
  "Sale amount you report (KES)": "Kiasi cha mauzo unachoripoti (KES)",
  "You enter sale and cost details yourself. Payment is not independently confirmed; net is shown only when you report money received and confirm all direct costs are entered.":
    "Unaingiza mwenyewe maelezo ya mauzo na gharama. Malipo hayajathibitishwa kwa kujitegemea; salio huonyeshwa tu ukiripoti kupokea pesa na kuthibitisha kuwa gharama zote zimeingizwa.",
  "Image upload was not confirmed.": "Upakiaji wa picha haujathibitishwa.",
  "The server response could not be read. Retry the same upload to confirm its saved reference.":
    "Jibu la seva halikuweza kusomwa. Jaribu tena upakiaji huohuo ili kuthibitisha kumbukumbu iliyohifadhiwa.",
  "Image saved on the server as {reference}; awaiting human review.":
    "Picha imehifadhiwa kwenye seva kama {reference}; inasubiri ukaguzi wa mtu.",
  "Connection lost before confirmation. Your original file and details are held; retry the same upload safely.":
    "Muunganisho umekatika kabla ya uthibitisho. Faili na maelezo yako ya awali yamehifadhiwa hapa; jaribu tena upakiaji huohuo kwa usalama.",
  "Manual image import completes this workflow without GPS, AI or a drone service. Unknown location stays unknown; a human reviewer still decides.":
    "Kuingiza picha kwa mkono kunakamilisha hatua hii bila GPS, AI au huduma ya ndege isiyo na rubani. Eneo lisilojulikana hubaki hivyo; mkaguzi wa mtu bado ndiye anayeamua.",
  "Retry same upload": "Jaribu kupakia tena",
  "No records are waiting for review.": "Hakuna rekodi inayosubiri ukaguzi.",
  "No records in this status yet.": "Bado hakuna rekodi katika hali hii.",
  "Prepared—not sent": "Imeandaliwa—haijatumwa",
  "Intended recipient": "Mpokeaji aliyekusudiwa",
  "Preparing or downloading this package does not contact the selected organisation. Status remains prepared—not sent.":
    "Kuandaa au kupakua kifurushi hiki hakuwasiliani na shirika lililochaguliwa. Hali hubaki imeandaliwa—haijatumwa.",
  buckets: "ndoo",
  crates: "makreti",
  kg: "kg",
  pieces: "vipande",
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
