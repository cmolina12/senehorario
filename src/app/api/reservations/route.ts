import { NextResponse, type NextRequest } from "next/server";
import { getReservations } from "@/lib/uniandes";

// GET /api/reservations?term=202710&nrc=78452 -> seats per program ([] when none are reserved)
export async function GET(request: NextRequest) {
  const term = request.nextUrl.searchParams.get("term") ?? "";
  const nrc = request.nextUrl.searchParams.get("nrc") ?? "";
  if (!/^\d{6}$/.test(term) || !/^\d{1,7}$/.test(nrc)) {
    return NextResponse.json({ error: "Expected term and nrc" }, { status: 400 });
  }
  try {
    return NextResponse.json(await getReservations(term, nrc));
  } catch (error) {
    console.error("Reservations fetch failed:", error);
    return NextResponse.json({ error: "Upstream catalog error" }, { status: 502 });
  }
}
