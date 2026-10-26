import catalog from "./species-catalog.json";

export type SpeciesVernacularName = {
  name: string;
  country: "Kenya" | "Tanzania";
};

export type SpeciesProfile = {
  scientificName: string;
  englishCommonName: string | null;
  swahiliNames: SpeciesVernacularName[];
  family: string | null;
  habitat: string | null;
  distribution: string | null;
  maxLength: { value: number; unit: "cm"; basis: "TL" | "FL" | "SL" } | null;
  fishBaseUrl: string;
  iNaturalistUrl: string | null;
};

export const speciesCatalogVersion = catalog.catalogVersion;
export const speciesProfiles = catalog.species as SpeciesProfile[];

const profilesByScientificName = new Map(
  speciesProfiles.map((profile) => [profile.scientificName, profile]),
);

export function getSpeciesProfile(
  scientificName: string,
): SpeciesProfile | undefined {
  return profilesByScientificName.get(scientificName);
}
