import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { envEksikMi } from "./env";

/** Oturumu yeniler ve /admin yollarını korur (login hariç). Hata olursa siteyi çökertmez. */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (envEksikMi()) {
    console.error("[middleware] NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY okunamadı (.env.local kontrol edin, sunucuyu yeniden başlatın).");
    return response;
  }

  const path = request.nextUrl.pathname;
  const url = request.nextUrl.clone();

  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!.trim(),
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!.trim(),
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(list) {
            list.forEach(({ name, value }) => request.cookies.set(name, value));
            response = NextResponse.next({ request });
            list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          },
        },
      }
    );

    const { data: { user }, error } = await supabase.auth.getUser();
    if (error && error.name !== "AuthSessionMissingError") {
      console.error("[middleware] auth.getUser hatası:", error.message);
    }

    if (path.startsWith("/admin") && path !== "/admin/login" && !user) {
      url.pathname = "/admin/login";
      return NextResponse.redirect(url);
    }
    if (path === "/admin/login" && user) {
      url.pathname = "/admin";
      return NextResponse.redirect(url);
    }
  } catch (err) {
    console.error("[middleware] Beklenmeyen hata:", err);
    // Güvenli taraf: admin yolu için giriş sayfasına yönlendir.
    if (path.startsWith("/admin") && path !== "/admin/login") {
      url.pathname = "/admin/login";
      return NextResponse.redirect(url);
    }
  }
  return response;
}
