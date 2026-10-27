export type Locale = "en" | "sw";

const englishMessages = {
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
  "Close navigation": "Close navigation",
  "Open navigation": "Open navigation",
  Reports: "Reports",
  "Offline workspace": "Offline workspace",
  "Fish species demo": "Fish species demo",
  "Two-model demo": "Two-model demo",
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
  "Your reports": "Your reports",
  "Private community waste reporting": "Private community waste reporting",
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
  "Fishing area": "Fishing area",
  "GPS accuracy": "GPS accuracy",
  Hazard: "Hazard",
  High: "High",
  "Human classification": "Human classification",
  "Human decision": "Human decision",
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
  "No reports in this queue.": "No reports in this queue.",
  "Not reviewed": "Not reviewed",
  "Not specified": "Not specified",
  Notes: "Notes",
  "Observation saved.": "Observation saved.",
  "Observation type": "Observation type",
  "Observed {date}": "Observed {date}",
  "Only you can view these records.": "Only you can view these records.",
  "Open report": "Open report",
  Other: "Other",
  Outcome: "Outcome",
  "Photo attached to this private observation":
    "Photo attached to this private observation",
  Pollution: "Pollution",
  Quantity: "Quantity",
  "Queue filter": "Queue filter",
  Reason: "Reason",
  "Record an environmental observation": "Record an environmental observation",
  "Record decision": "Record decision",
  "Record pollution, species sightings, hazards, and other environmental observations during your normal work. These records are private to you.":
    "Record pollution, species sightings, hazards, and other environmental observations during your normal work. These records are private to you.",
  "Record what you caught and sold so the app can accept fisheries and economic data when reporting and analysis are connected. These records are private to you.":
    "Record what you caught and sold so the app can accept fisheries and economic data when reporting and analysis are connected. These records are private to you.",
  Rejected: "Rejected",
  "Report evidence": "Report evidence",
  "Review queue": "Review queue",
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
  buckets: "buckets",
  crates: "crates",
  kg: "kg",
  pieces: "pieces",
} as const;

const swahiliMessages: Record<keyof typeof englishMessages, string> = {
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
  "Close navigation": "Funga urambazaji",
  "Open navigation": "Fungua urambazaji",
  Reports: "Taarifa",
  "Offline workspace": "Sehemu ya kazi bila mtandao",
  "Fish species demo": "Onyesho la utambuzi wa samaki",
  "Two-model demo": "Onyesho la miundo miwili",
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
  "Your reports": "Taarifa zako",
  "Private community waste reporting": "Taarifa za kibinafsi za taka za jamii",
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
  "Fishing area": "Eneo la uvuvi",
  "GPS accuracy": "Usahihi wa GPS",
  Hazard: "Hatari",
  High: "Juu",
  "Human classification": "Uainishaji wa mtu",
  "Human decision": "Uamuzi wa mtu",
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
  "No reports in this queue.": "Hakuna taarifa kwenye foleni hii.",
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
  Outcome: "Matokeo",
  "Photo attached to this private observation":
    "Picha iliyoambatishwa kwenye maoni haya ya faragha",
  Pollution: "Uchafuzi",
  Quantity: "Kiasi",
  "Queue filter": "Kichujio cha foleni",
  Reason: "Sababu",
  "Record an environmental observation": "Rekodi maoni ya mazingira",
  "Record decision": "Rekodi uamuzi",
  "Record pollution, species sightings, hazards, and other environmental observations during your normal work. These records are private to you.":
    "Rekodi uchafuzi, maono ya spishi, hatari na maoni mengine ya mazingira wakati wa kazi yako ya kawaida. Rekodi hizi ni za faragha kwako.",
  "Record what you caught and sold so the app can accept fisheries and economic data when reporting and analysis are connected. These records are private to you.":
    "Rekodi ulichokamata na kuuza ili programu iweze kupokea data ya uvuvi na uchumi wakati ripoti na uchambuzi vitaunganishwa. Rekodi hizi ni za faragha kwako.",
  Rejected: "Imekataliwa",
  "Report evidence": "Ushahidi wa taarifa",
  "Review queue": "Foleni ya ukaguzi",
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
