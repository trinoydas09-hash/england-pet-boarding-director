import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      }
    }
  });

  const { data, error } = await supabase.auth.getClaims();
  const claims = !error ? data?.claims : undefined;
  const isAuthenticated = Boolean(claims);
  const isAdmin = claims?.app_metadata?.role === "admin";
  const aal = claims?.aal ?? "aal1";
  const pathname = request.nextUrl.pathname;
  const isAdminLogin = pathname === "/admin/login";
  const isMfaSetup = pathname === "/admin/mfa";

  if (pathname.startsWith("/admin")) {
    if (isAdminLogin) {
      if (isAdmin) return NextResponse.redirect(new URL(aal === "aal2" ? "/admin" : "/admin/mfa", request.url));
      return response;
    }
    if (!isAuthenticated || !isAdmin) {
      const destination = new URL("/admin/login", request.url);
      destination.searchParams.set("error", isAuthenticated ? "not-admin" : "session");
      return NextResponse.redirect(destination);
    }
    if (!isMfaSetup && aal !== "aal2") {
      return NextResponse.redirect(new URL("/admin/mfa", request.url));
    }
  }

  if (pathname.startsWith("/dashboard") && !isAuthenticated) {
    const destination = new URL("/auth", request.url);
    destination.searchParams.set("next", pathname);
    return NextResponse.redirect(destination);
  }

  if (pathname === "/auth" && isAuthenticated) {
    const destination = isAdmin ? (aal === "aal2" ? "/admin" : "/admin/mfa") : "/dashboard";
    return NextResponse.redirect(new URL(destination, request.url));
  }

  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/auth"]
};
