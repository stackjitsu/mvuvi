import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mvuvi | Coastal fisheries",
    short_name: "Mvuvi",
    description:
      "BMU-assisted fish landing records and coastal evidence workflows for Kenya’s coast.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    lang: "en",
    background_color: "#f6f2e8",
    theme_color: "#176943",
    icons: [
      {
        src: "/icons/mvuvi-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/mvuvi-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/mvuvi-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
