import manifest from "../manifest";

export function GET() {
  return new Response(JSON.stringify(manifest()), {
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}
