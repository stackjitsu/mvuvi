# Mvuvi Glossary

| Term                  | Definition                                                                                                                                                                         |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Report                | A community member's submitted waste observation, including its photo, location, observation time, and optional description.                                                       |
| Draft                 | An editable, locally saved report that has not been submitted to the backend.                                                                                                      |
| Submission            | A report durably stored by the backend and accepted for asynchronous processing.                                                                                                   |
| Classification job    | A durable backend task asking the external ML service to classify a report image.                                                                                                  |
| AI suggestion         | The external model's predicted waste label(s) and associated score metadata; it is not a human verification decision.                                                              |
| Needs review          | A classification outcome indicating the model result is unavailable or uncertain enough to require attention; it does not mean a human has reviewed the report.                    |
| Human classification  | A reviewer's classification recorded separately from the ML output.                                                                                                                |
| Verification decision | A reviewer's reasoned decision to accept (`verified`) or reject a report/classification, with actor and timestamp. It does not mean institutional response or incident resolution. |
| Reporter              | An authenticated community user who creates and tracks their own reports.                                                                                                          |
| Reviewer              | An administrator-provisioned user authorized to inspect reports and make review decisions.                                                                                         |
| ML integration owner  | The Mvuvi owner coordinating the application adapter and versioned boundary with the separate ML team.                                                                             |

## Field operations terms

| Term                    | Definition                                                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Landing                 | Proposed scoped landing operation with species batches and attributable measurement/verification; distinct from personal CatchRecord. |
| Simulated measurement   | Synthetic event testing software transport and validation, not physical-scale accuracy.                                               |
| Membership evidence     | A recorded reference/check, separate from platform access and official licensing.                                                     |
| Referral prepared       | Restricted case package ready for an authorised external handoff; nothing has been sent.                                              |
| External event recorded | An attributed report of external communication/action, not proof of agency integration or cleanup.                                    |
| Survey provenance       | Source and uncertainty of image/time/camera/object-location information.                                                              |

## BMU manual alignment terms

| Term                          | Definition                                                                                                                               |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Weighing slip or landing slip | Nonfinancial record of a landing and its measurements; not a payment receipt, invoice, licence or sustainability certificate.            |
| Financial receipt             | Separate acknowledgement of money actually received by an authorised party; not implemented by the weighing workflow.                    |
| Trip context                  | Reusable vessel, crew, grounds, gear and duration information with units, sources and explicit unknown values.                           |
| Late reported landing         | Catch information recorded after the event, with occurrence/recording times and later checking; not a live scale capture.                |
| Recorded catch value          | Estimate based on recorded weights and prices with disclosed coverage; not automatically realised sales, BMU funds or Mvuvi revenue.     |
| Reporting capability          | Scoped permission to prepare/check/export records; not appointment to an official BMU office or government approval.                     |
| Data governance agreement     | Agreed purposes, access, custody, retention, correction and disclosure; collection alone does not imply unrestricted platform ownership. |
