import { NextResponse, type NextRequest } from "next/server";
import { getCourseDetails } from "@/lib/uniandes";

// GET /api/course-details?term=202710&ptrm=1&nrc=10703 -> { prereq, restr }
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const term = params.get("term") ?? "";
  const ptrm = params.get("ptrm") ?? "";
  const nrc = params.get("nrc") ?? "";
  if (!/^\d{6}$/.test(term) || !/^[0-9A-Z]{1,3}$/.test(ptrm) || !/^\d{1,7}$/.test(nrc)) {
    return NextResponse.json({ error: "Expected term, ptrm and nrc" }, { status: 400 });
  }
  try {
    return NextResponse.json(await getCourseDetails(term, ptrm, nrc));
  } catch (error) {
    console.error("Course details fetch failed:", error);
    return NextResponse.json({ error: "Upstream catalog error" }, { status: 502 });
  }
}
