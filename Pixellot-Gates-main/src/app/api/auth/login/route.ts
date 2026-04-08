import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signToken, setAuthCookie } from "@/lib/auth";
import { rateLimit, getClientIP } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  const ip = getClientIP(request);

  // Rate limiting: 10 attempts per 15 minutes per IP
  const ipLimit = rateLimit(`login:ip:${ip}`, {
    windowMs: 15 * 60 * 1000,
    maxRequests: 10,
  });

  if (!ipLimit.success) {
    return NextResponse.json(
      { error: "Too many login attempts. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil((ipLimit.resetAt - Date.now()) / 1000)),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0].message },
      { status: 400 }
    );
  }

  const { email, password } = parsed.data;

  // Per-email rate limiting: 5 attempts per 15 minutes
  const emailLimit = rateLimit(`login:email:${email}`, {
    windowMs: 15 * 60 * 1000,
    maxRequests: 5,
  });

  if (!emailLimit.success) {
    return NextResponse.json(
      { error: "Account temporarily locked. Please try again later." },
      { status: 429 }
    );
  }

  const user = await prisma.user.findUnique({ where: { email } });

  const isValid = user
    ? await bcrypt.compare(password, user.passwordHash)
    : await bcrypt.compare(password, "$2a$12$invalidhashfortimingatttack");

  // Log attempt
  await prisma.loginAttempt.create({
    data: { email, ip, success: !!(user && isValid) },
  });

  if (!user || !isValid) {
    return NextResponse.json(
      { error: "Invalid email or password" },
      { status: 401 }
    );
  }

  if (!user.isActive) {
    return NextResponse.json(
      { error: "Account is deactivated. Contact your administrator." },
      { status: 403 }
    );
  }

  const token = await signToken({
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role as import("@/types").Role,
  });

  const cookie = setAuthCookie(token);
  const response = NextResponse.json({
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        seeAllOpportunities: user.seeAllOpportunities,
      },
    },
  });

  response.cookies.set(cookie.name, cookie.value, cookie.options as Parameters<typeof response.cookies.set>[2]);
  return response;
}
