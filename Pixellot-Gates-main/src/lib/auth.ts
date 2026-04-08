import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { JWTPayload, Role } from "@/types";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "fallback-secret-change-in-production"
);

const COOKIE_NAME = "px-token";
const TOKEN_EXPIRY = "8h";

export async function signToken(payload: Omit<JWTPayload, "iat" | "exp">): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(TOKEN_EXPIRY)
    .sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as JWTPayload;
  } catch {
    return null;
  }
}

export async function getTokenFromCookies(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(COOKIE_NAME)?.value;
}

export async function getCurrentUser(): Promise<JWTPayload | null> {
  const token = await getTokenFromCookies();
  if (!token) return null;
  return verifyToken(token);
}

export function setAuthCookie(token: string): { name: string; value: string; options: object } {
  return {
    name: COOKIE_NAME,
    value: token,
    options: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      maxAge: 60 * 60 * 8, // 8 hours
      path: "/",
    },
  };
}

export function clearAuthCookie(): { name: string; value: string; options: object } {
  return {
    name: COOKIE_NAME,
    value: "",
    options: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      maxAge: 0,
      path: "/",
    },
  };
}

export function hasPermission(userRole: Role, requiredRoles: Role[]): boolean {
  return requiredRoles.includes(userRole);
}

export function canManageUsers(role: Role): boolean {
  return role === "ADMIN" || role === "SUPER_ADMIN";
}

export function canDeleteOpportunities(role: Role): boolean {
  return role === "ADMIN" || role === "SUPER_ADMIN";
}

export function canUploadOpportunities(role: Role): boolean {
  return role === "SUPER_ADMIN";
}

export function canEditOpportunity(
  role: Role,
  userId: string,
  salesOwnerId: string | null,
  csOwnerId: string | null
): boolean {
  if (role === "SUPER_ADMIN" || role === "ADMIN" || role === "USER") return true;
  // VIEWER cannot edit
  return false;
}

export function canViewOpportunity(
  role: Role,
  userId: string,
  seeAllOpportunities: boolean,
  salesOwnerId: string | null,
  csOwnerId: string | null
): boolean {
  if (role === "ADMIN" || role === "SUPER_ADMIN") return true;
  if (role === "VIEWER") {
    return seeAllOpportunities || userId === salesOwnerId || userId === csOwnerId;
  }
  if (role === "USER") {
    return seeAllOpportunities || userId === salesOwnerId || userId === csOwnerId;
  }
  return false;
}

// Server-side auth helper for API routes
export async function requireAuth(
  request: Request,
  requiredRoles?: Role[]
): Promise<{ user: JWTPayload } | { error: string; status: number }> {
  const cookieHeader = request.headers.get("cookie") || "";
  const tokenMatch = cookieHeader.match(new RegExp(`${COOKIE_NAME}=([^;]+)`));
  const token = tokenMatch?.[1];

  if (!token) {
    return { error: "Unauthorized", status: 401 };
  }

  const user = await verifyToken(token);
  if (!user) {
    return { error: "Invalid or expired token", status: 401 };
  }

  if (requiredRoles && !requiredRoles.includes(user.role)) {
    return { error: "Forbidden", status: 403 };
  }

  return { user };
}
