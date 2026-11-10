// Historical reads remain available. New personal submissions and edits are
// retired until an authorised assisted workflow is implemented.
export function selfServiceRetired(): boolean {
  return true;
}

export function retiredSelfServiceResponse(): Response {
  return Response.json(
    {
      error: {
        code: "ASSISTED_SERVICE_REQUIRED",
        message:
          "This self-service action is retired. Ask the Mvuvi team for assistance; existing records remain available.",
      },
    },
    { status: 410, headers: { "Cache-Control": "private, no-store" } },
  );
}
