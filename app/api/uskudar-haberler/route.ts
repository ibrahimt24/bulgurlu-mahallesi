import { NextResponse } from "next/server";
import { uskudarBelediyesiHaberleriniGetir } from "@/lib/uskudarHaberler";

export const runtime = "nodejs";

export async function GET() {
  const haberler = await uskudarBelediyesiHaberleriniGetir(5);
  return NextResponse.json(
    { haberler },
    {
      headers: {
        "Cache-Control": "public, s-maxage=7200, stale-while-revalidate=3600",
      },
    }
  );
}
