import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  try {
    return await updateSession(request);
  } catch (err) {
    console.error("[middleware] Çöktü:", err);
    return NextResponse.next();
  }
}

export const config = { matcher: ["/admin/:path*"] };
