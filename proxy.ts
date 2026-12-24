import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { respondError } from "@/lib/api/response";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Every admin route needs `Authorization: Bearer <ADMIN_API_TOKEN>`. */
export function proxy(request: NextRequest) {
  const expected = process.env.ADMIN_API_TOKEN;
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";

  // Without a configured token the admin API stays closed.
  if (!expected || !timingSafeEqual(digest(given), digest(expected))) {
    return respondError({ message: "Admin token required.", code: "UNAUTHORIZED" }, 401);
  }
  return NextResponse.next();
}

export const config = { matcher: "/api/admin/:path*" };
