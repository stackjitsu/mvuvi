import { describe, expect, it } from "vitest";
import {
  getSpeciesProfile,
  speciesCatalogVersion,
  speciesProfiles,
} from "../../src/features/species/species-catalog";

describe("fish species fact catalog", () => {
  it("contains one unique profile for every one of the 36 classifier classes", () => {
    const labels = speciesProfiles.map((profile) => profile.scientificName);

    expect(speciesCatalogVersion).toBe("2026-10-26");
    expect(labels).toEqual([
      "Acanthocybium solandri",
      "Acanthurus lineatus",
      "Acanthurus triostegus",
      "Caranx ignobilis",
      "Caranx sexfasciatus",
      "Chlorurus sordidus",
      "Chlorurus strongylocephalus",
      "Coryphaena hippurus",
      "Epinephelus coeruleopunctatus",
      "Epinephelus coioides",
      "Epinephelus fasciatus",
      "Epinephelus malabaricus",
      "Epinephelus merra",
      "Istiophorus platypterus",
      "Katsuwonus pelamis",
      "Lethrinus harak",
      "Lethrinus mahsena",
      "Lethrinus nebulosus",
      "Lutjanus argentimaculatus",
      "Lutjanus bohar",
      "Lutjanus ehrenbergii",
      "Lutjanus fulviflamma",
      "Lutjanus gibbus",
      "Mugil cephalus",
      "Parupeneus barberinus",
      "Parupeneus indicus",
      "Plectorhinchus gaterinus",
      "Pomadasys commersonnii",
      "Rastrelliger kanagurta",
      "Scarus psittacus",
      "Scomberoides commersonnianus",
      "Scomberomorus commerson",
      "Sphyraena barracuda",
      "Sphyraena jello",
      "Thunnus albacares",
      "Xiphias gladius",
    ]);
    expect(new Set(labels).size).toBe(36);
    expect(getSpeciesProfile("Acanthocybium solandri")?.englishCommonName).toBe(
      "Wahoo",
    );
  });

  it("keeps source-recorded Kiswahili names with country attribution", () => {
    const profile = getSpeciesProfile("Acanthurus lineatus");

    expect(profile?.swahiliNames).toEqual([
      { name: "Kingoye", country: "Kenya" },
    ]);
    expect(getSpeciesProfile("Epinephelus coioides")?.swahiliNames).toEqual([]);
  });

  it("does not treat shared vernacular names as unique species identifiers", () => {
    const goatfish = speciesProfiles.filter((profile) =>
      profile.swahiliNames.some((name) => name.name === "Mkundaji"),
    );

    expect(goatfish.map((profile) => profile.scientificName)).toEqual([
      "Parupeneus barberinus",
      "Parupeneus indicus",
    ]);
    expect(getSpeciesProfile("Unknown fish")).toBeUndefined();
  });

  it("provides source links and non-empty reference facts for each profile", () => {
    for (const profile of speciesProfiles) {
      expect(profile.fishBaseUrl).toMatch(/^https:\/\/www\.fishbase\.se\//);
      expect(profile.iNaturalistUrl).toMatch(
        /^https:\/\/www\.inaturalist\.org\/taxa\//,
      );
      expect(profile.family).toBeTruthy();
      expect(profile.habitat).toBeTruthy();
      expect(profile.distribution).toBeTruthy();
    }
  });
});
