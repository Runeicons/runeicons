const PACKAGES = [
  "runeicons",
  "runeicons-react",
  "runeicons-react-native",
  "runeicons-vue",
  "runeicons-svelte",
  "runeicons-astro",
  "runeicons-brands",
  "runeicons-mcp",
] as const;

const FIRST_PUBLICATION = "2026-10-11";
const DAY_MS = 86_400_000;
const CACHE_SECONDS = 86_400;

function dateString(value: number): string {
  return new Date(value).toISOString().slice(0, 10);
}

async function downloadCount(range: string): Promise<number> {
  const api = `https://api.npmjs.org/downloads/point/${range}/${PACKAGES.join(",")}`;
  const response = await fetch(api, { next: { revalidate: CACHE_SECONDS } });
  if (!response.ok) throw new Error("npm downloads unavailable");

  const data = (await response.json()) as Record<string, { downloads?: number }>;
  return PACKAGES.reduce((total, name) => {
    const count = data[name]?.downloads;
    if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0) {
      throw new Error("Incomplete npm download data");
    }
    return total + count;
  }, 0);
}

async function allTimeDownloads(): Promise<number> {
  // npm's multi-package endpoint accepts at most 365 calendar days per query.
  const first = Date.parse(FIRST_PUBLICATION);
  const today = Date.parse(dateString(Date.now()));
  let total = 0;
  for (let start = first; start <= today; start += 365 * DAY_MS) {
    const end = Math.min(start + 364 * DAY_MS, today);
    total += await downloadCount(`${dateString(start)}:${dateString(end)}`);
  }
  return total;
}

export async function GET(request: Request) {
  const period = new URL(request.url).searchParams.get("period");
  if (period !== null && period !== "month" && period !== "total") {
    return Response.json({ error: "Invalid period" }, { status: 400 });
  }

  const monthly = period === "month";
  try {
    const total = monthly ? await downloadCount("last-month") : await allTimeDownloads();
    return Response.json(
      {
        schemaVersion: 1,
        label: monthly ? "last 30 days" : "total downloads",
        message: total.toLocaleString("en-US"),
        color: "7c5cff",
        cacheSeconds: CACHE_SECONDS,
      },
      {
        headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400" },
      },
    );
  } catch {
    return Response.json({ error: "Download statistics temporarily unavailable" }, { status: 502 });
  }
}
