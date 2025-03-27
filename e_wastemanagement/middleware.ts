import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

export async function middleware(request: NextRequest) {
  // Define route configurations with their required roles
  const routeRoles = {
    "/dashboard/admin": ["admin"],
    "/dashboard/user": ["user"],
    "/coupon/manage": ["admin"],
    "/estimate": ["user"],
    "/profile": ["user", "admin"]
  };

  // Check if the current path requires specific roles
  const matchedRoute = Object.entries(routeRoles).find(([route]) => 
    request.nextUrl.pathname.startsWith(route)
  );

  // Protected routes are those that have specific role requirements
  const isProtectedRoute = !!matchedRoute;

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
      
      // Verify token
      const { payload } = await jwtVerify(
        token, 
        new TextEncoder().encode(secret)
      );

      // Extract user role from token payload
      const userRole = payload.role as string;

      // If route has specific role requirements, check user's role
      if (matchedRoute) {
        const [, allowedRoles] = matchedRoute;
        
        if (!allowedRoles.includes(userRole)) {
          // Redirect to unauthorized page if role doesn't match
          return NextResponse.redirect(new URL("/unauthorized", request.url));
        }
      }
      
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