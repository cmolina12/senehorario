import { NextResponse, type NextRequest } from "next/server";
import { getDepartments } from "@/lib/uniandes";

// GET /api/departments?term=202710 -> [{ code: "ISIS", name: "INGENIERIA DE SISTEMAS" }, …]
export async function GET(request: NextRequest) {
  const term = request.nextUrl.searchParams.get("term") ?? "";
  if (!/^\d{6}$/.test(term)) return NextResponse.json({ error: "Expected term" }, { status: 400 });
  try {
    return NextResponse.json(await getDepartments(term));
  } catch (error) {
    console.error("Departments fetch failed:", error);
    return NextResponse.json({ error: "Upstream catalog error" }, { status: 502 });
  }
}
