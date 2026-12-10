import { NextResponse, type NextRequest } from "next/server";
import { FIT_ATTRS } from "@/lib/fit-sources";
import { getCoursesBy } from "@/lib/uniandes";

// GET /api/courses/fit?attr=ECUR | ?department=IIND -> courses with sections
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const attr = params.get("attr") ?? "";
  const department = (params.get("department") ?? "").toUpperCase();

  let filter: { attr: string } | { department: string };
  if (FIT_ATTRS.some((a) => a.code === attr)) filter = { attr };
  else if (/^[A-Z]{3,5}$/.test(department)) filter = { department };
  else return NextResponse.json({ error: "Expected attr or department" }, { status: 400 });

  try {
    const { courses, truncated } = await getCoursesBy(filter);
    return NextResponse.json(courses, { headers: { "X-Results-Truncated": truncated ? "1" : "0" } });
  } catch (error) {
    console.error("Fit source fetch failed:", error);
    return NextResponse.json({ error: "Upstream catalog error" }, { status: 502 });
  }
}
