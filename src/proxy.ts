import createIntlMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";
import { routing } from "@/i18n/routing";

const handleI18nRouting = createIntlMiddleware(routing);

export default function proxy(request: NextRequest) {
  // Milestone 4 adds: Supabase session refresh, admin guard, maintenance mode.
  return handleI18nRouting(request);
}

export const config = {
  // Everything except API routes, the admin panel, Next.js internals and files with an extension.
  matcher: ["/((?!api|admin|_next|_vercel|.*\\..*).*)"],
};
