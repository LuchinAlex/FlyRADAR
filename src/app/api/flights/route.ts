import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getFlights } from "@/lib/opensky";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const querySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  radiusKm: z.coerce.number().min(1).max(250).default(150),
});

export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_query", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const forwardedFor = request.headers.get("x-forwarded-for");
  const clientKey = forwardedFor?.split(",")[0]?.trim() || "local";
  const limit = checkRateLimit(clientKey);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "rate_limited" },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  const { flights, source, fetchedAt } = await getFlights(parsed.data);

  return NextResponse.json(
    { source, fetchedAt, flights },
    {
      headers: {
        "Cache-Control": "no-store",
        "X-Data-Source": source,
        "X-RateLimit-Remaining": String(limit.remaining),
      },
    },
  );
}
