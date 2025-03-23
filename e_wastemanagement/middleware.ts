import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

export async function middleware(request: NextRequest) {
  const protectedRoutes = ["/dashboard", "/profile"];
  
  const isProtectedRoute = protectedRoutes.some(route =>
    request.nextUrl.pathname.startsWith(route)
  );

  if (isProtectedRoute) {
    // Get token from cookies
    const token = request.cookies.get("accessToken")?.value;

    if (!token) {
      // Redirect to login page
      return NextResponse.redirect(new URL("/auth", request.url));
    }

    try {
      // Get the secret from environment variables
      const secret = process.env.JWT_SECRET;
      
      // If secret is not available, redirect to login
      if (!secret) {
        console.error("JWT_SECRET is not defined in environment variables");
        return NextResponse.redirect(new URL("/auth", request.url));
      }
      
      // Verify token with jose instead of jsonwebtoken
      await jwtVerify(
        token, 
        new TextEncoder().encode(secret)
      );
      
      return NextResponse.next();
    } catch (error) {
      console.error("Token verification failed:", error);
      return NextResponse.redirect(new URL("/auth", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};