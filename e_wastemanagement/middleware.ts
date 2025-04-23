import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

export async function middleware(request: NextRequest) {
  
  // Define route configurations with their required roles
  const routeRoles = {
    "/dashboard/admin": ["admin"],
    "/dashboard": ["user", "admin"],
    "/coupon": ["admin"],
    "/estimate": ["admin","user"],
    "/profile": ["user", "admin"],
    "/sell": ["user", "admin"],
    "/buy": ["user", "admin"],
    "/api/auth/me": ["user", "admin"],
    // Remove protection for register route - we'll handle auth inside the route itself
    // "/api/auth/register": ["admin"]  <-- REMOVE THIS LINE
  };

  const currentPath = request.nextUrl.pathname;

  // Special case for API routes that need to be excluded from protection
  const publicApiRoutes = [
    "/api/auth/login", // Keep login accessible to everyone
    "/api/auth/register" // Add register to public API routes
  ];
  
  // Allow public access to routes explicitly marked as public
  if (publicApiRoutes.includes(currentPath)) {
    return NextResponse.next();
  }

  // Check if the current path is protected
  const matchedRoute = Object.entries(routeRoles).find(([route]) =>
    currentPath.startsWith(route)
  );

  if (!matchedRoute) {
    // ✅ Allow public access to routes not explicitly mentioned
    return NextResponse.next();
  }

  // Extract the required roles
  const [, allowedRoles] = matchedRoute;

  // Get token from cookies
  const token = request.cookies.get("accessToken")?.value || 
  request.headers.get('Authorization')?.replace('Bearer ', '');
  
  if (!token) {
    // For API routes, return 401 Unauthorized
    if (currentPath.startsWith("/api/")) {
      return NextResponse.json(
        { success: false, message: "Authentication required" },
        { status: 401 }
      );
    }
    // For web routes, redirect to login page
    return NextResponse.redirect(new URL("/auth", request.url));
  }

  try {
    // Get the secret from environment variables
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      console.error("JWT_SECRET is not defined in environment variables");
      return NextResponse.redirect(new URL("/auth", request.url));
    }

    // Verify token
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));

    const userRole = payload.role as string;

    // Check if the user has the required role
    if (!allowedRoles.includes(userRole)) {
      // For API routes, return 403 Forbidden
      if (currentPath.startsWith("/api/")) {
        return NextResponse.json(
          { success: false, message: "Insufficient permissions" },
          { status: 403 }
        );
      }
      // For web routes, redirect to unauthorized page
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }

    return NextResponse.next();
  } catch (error) {
    console.error("Token verification failed:", error);
    // For API routes, return 401 Unauthorized
    if (currentPath.startsWith("/api/")) {
      return NextResponse.json(
        { success: false, message: "Invalid or expired token" },
        { status: 401 }
      );
    }
    // For web routes, redirect to login page
    return NextResponse.redirect(new URL("/auth", request.url));
  }
}

export const config = {
  matcher: [
    // Include all pages
    "/((?!_next/static|_next/image|favicon.ico).*)",
    // Include API routes we want to protect
    // "/api/auth/register", <-- REMOVE THIS LINE
    "/api/auth/me"
    // Add any other API routes that need protection
  ]
};