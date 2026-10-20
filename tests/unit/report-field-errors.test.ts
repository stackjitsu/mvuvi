import { describe, expect, it } from "vitest";
import { mapReportFieldErrors } from "../../src/features/reports/report-field-errors";
import { translate } from "../../src/features/locale/messages";

describe("report API field error localization", () => {
  it("maps known coordinate range and confirmation messages to Kiswahili", () => {
    const mapped = mapReportFieldErrors({
      "location.latitude": ["Latitude must be between -90 and 90."],
      "location.longitude": ["Longitude must be between -180 and 180."],
      "location.confirmed": ["Confirm the reported coordinates."],
    });

    expect(translate("sw", mapped.latitude!)).toBe(
      "Latitudo lazima iwe kati ya -90 na 90.",
    );
    expect(translate("sw", mapped.longitude!)).toBe(
      "Longitudo lazima iwe kati ya -180 na 180.",
    );
    expect(translate("sw", mapped.locationConfirmation!)).toBe(
      "Thibitisha viwianishi vilivyowasilishwa.",
    );
  });

  it("uses safe localized generic copy rather than exposing unknown server text", () => {
    const mapped = mapReportFieldErrors({
      "location.latitude": ["unexpected private provider detail"],
    });

    expect(mapped.latitude).toBe("Please check this field and try again.");
    expect(translate("sw", mapped.latitude!)).toBe(
      "Tafadhali kagua sehemu hii kisha ujaribu tena.",
    );
    expect(JSON.stringify(mapped)).not.toContain(
      "unexpected private provider detail",
    );
  });
});
