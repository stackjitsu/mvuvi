import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mvuvi | Coastal fisheries",
    short_name: "Mvuvi",
    description:
      "BMU fish landing records, trips and SOS alerts, and sea conditions for Kenya’s coast.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    lang: "en",
    background_color: "#f4f6f3",
    theme_color: "#0e3a45",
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
