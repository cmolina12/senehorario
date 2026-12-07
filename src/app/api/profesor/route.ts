import { NextResponse, type NextRequest } from "next/server";
import { PROFESSORS_BASE, professorSearchUrl, professorSlugCandidates } from "@/lib/professors";

const FOUND_TTL = 30 * 24 * 60 * 60;
const MISSING_TTL = 24 * 60 * 60;

/** true if the page exists, false on a 404, null if we couldn't tell. */
async function pageExists(slug: string): Promise<boolean | null> {
  try {
    const res = await fetch(PROFESSORS_BASE + slug, {
      method: "HEAD",
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) return true;
    if (res.status === 404) return false;
    return null;
  } catch {
    return null;
  }
}

function redirect(url: string, ttl: number) {
  return NextResponse.redirect(url, {
    status: 307,
    // The CDN keys on the query string, so each professor is checked about once per TTL.
    headers: { "Cache-Control": ttl ? `public, max-age=0, s-maxage=${ttl}` : "no-store" },
  });
}

// GET /api/profesor?n=<display name> -> redirects to their Los Estudiantes page
export async function GET(request: NextRequest) {
  const name = (request.nextUrl.searchParams.get("n") ?? "").slice(0, 120);
  const candidates = professorSlugCandidates(name);
  if (!candidates.length) return redirect("https://losestudiantes.com/uniandes", 0);

  // Check in parallel, then take the first hit in priority order.
  const results = await Promise.all(candidates.map(pageExists));
  const hit = results.indexOf(true);
  if (hit !== -1) return redirect(PROFESSORS_BASE + candidates[hit], FOUND_TTL);
  // Don't cache a miss we couldn't confirm (timeouts, blocks).
  const confirmed = results.every((r) => r === false);
  return redirect(professorSearchUrl(name), confirmed ? MISSING_TTL : 0);
}
