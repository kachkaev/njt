import { resolveDestination } from "../shared/destinations.ts";

export async function GET(request: Request): Promise<Response> {
  let destinationUrl = "/";

  const to = new URL(request.url).searchParams.get("to") ?? "";

  const [rawPackageName, rawDestination] = to
    .split(" ")
    .filter((chunk) => chunk.length);

  if (rawPackageName) {
    destinationUrl = await resolveDestination(rawPackageName, rawDestination);
  }

  // `NextResponse.redirect()` is avoided because it only accepts absolute URLs,
  // whereas the fallback destination is the relative `/`
  return new Response(undefined, {
    status: 302,
    headers: { location: destinationUrl },
  });
}
