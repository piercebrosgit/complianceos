import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  const { method } = request;
  const { pathname, search } = request.nextUrl;
  const isApiRoute = pathname.startsWith("/api");

  // Log incoming mutating API requests
  if (isApiRoute && method !== "GET") {
    console.log(
      `\x1b[36m[API]\x1b[0m ${method} ${pathname}${search} — incoming`
    );
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // IMPORTANT: Do NOT use supabase.auth.getSession() in middleware.
  // getUser() sends a request to the Supabase Auth server every time
  // to revalidate the Auth token, while getSession() does not.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // --- Route Protection ---

  // Protected routes: anything under /(app) route group
  // The URL path won't contain the group prefix "(app)" so we check
  // for the actual paths that live inside that group. Since (app) is
  // the main authenticated area, we protect everything that is NOT
  // explicitly public.
  const isAuthRoute =
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password");

  const isAuthCallback = pathname.startsWith("/auth/callback");

  const isPublicRoute =
    pathname === "/" || isAuthRoute || isAuthCallback || isApiRoute;

  // Redirect authenticated users away from auth pages
  if (user && isAuthRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  // Redirect unauthenticated users to login for protected routes
  if (!user && !isPublicRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    // Preserve the originally requested URL so we can redirect back after login
    url.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder assets (images, svgs, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
