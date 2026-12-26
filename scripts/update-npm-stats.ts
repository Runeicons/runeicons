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

const ICON_URL: Record<string, string> = {
  runeicons: "https://raw.githubusercontent.com/Runeicons/runeicons/main/public/brand/javascript.svg",
  "runeicons-react": "https://raw.githubusercontent.com/Runeicons/runeicons/main/public/brand/react.svg",
  "runeicons-react-native": "https://raw.githubusercontent.com/Runeicons/runeicons/main/public/brand/react.svg",
  "runeicons-vue": "https://raw.githubusercontent.com/Runeicons/runeicons/main/public/brand/vuejs.svg",
  "runeicons-svelte": "https://raw.githubusercontent.com/Runeicons/runeicons/main/public/brand/svelte.svg",
  "runeicons-astro": "https://raw.githubusercontent.com/Runeicons/runeicons/main/public/brand/astro.svg",
  "runeicons-brands": "https://avatars.githubusercontent.com/u/334137457?v=4&s=40",
  "runeicons-mcp": "https://cdn.simpleicons.org/modelcontextprotocol/7c5cff",
};

function iconTag(name: string): string {
  const src = ICON_URL[name];
  if (src === undefined) {
    throw new Error(`no icon URL configured for ${name}`);
  }
  return `<img src="${src}" alt="" width="20" height="20" align="center" />`;
}

interface PackageStats {
  name: string;
  version: string;
  last30: number;
  allTime: number;
}

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) {
    throw new Error(`GET ${url} failed: ${res.status} ${res.statusText}`);
  }
  return res.json();
}

function readNumber(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${label}: expected a number, got ${JSON.stringify(value)}`);
  }
  return value;
}

function readString(value: unknown, label: string): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`${label}: expected a non-empty string, got ${JSON.stringify(value)}`);
  }
  return value;
}

async function fetchStats(name: string, today: string): Promise<PackageStats> {
  const latest = (await getJson(`https://registry.npmjs.org/${name}/latest`)) as Record<string, unknown>;
  const last30 = (await getJson(`https://api.npmjs.org/downloads/point/last-month/${name}`)) as Record<string, unknown>;
  const allTime = (await getJson(`https://api.npmjs.org/downloads/point/2024-01-01:${today}/${name}`)) as Record<string, unknown>;

  return {
    name,
    version: readString(latest.version, `${name} version`),
    last30: readNumber(last30.downloads, `${name} last-month downloads`),
    allTime: readNumber(allTime.downloads, `${name} all-time downloads`),
  };
}

function buildTable(rows: PackageStats[], eol: string): string {
  const fmt = (n: number) => n.toLocaleString("en-US");
  const sumLast30 = rows.reduce((total, row) => total + row.last30, 0);
  const sumAllTime = rows.reduce((total, row) => total + row.allTime, 0);

  const lines = [
    "| Package | Version on npm | Last 30 days | All-time |",
    "| :------ | :------------- | -----------: | -------: |",
    ...rows.map(
      (row) =>
        `| ${iconTag(row.name)} [\`${row.name}\`](https://www.npmjs.com/package/${row.name}) | ${row.version} | ${fmt(row.last30)} | ${fmt(row.allTime)} |`,
    ),
    `| **All ${rows.length} packages** | | **${fmt(sumLast30)}** | **${fmt(sumAllTime)}** |`,
  ];

  return lines.join(eol);
}

async function main(): Promise<void> {
  const today = new Date().toISOString().slice(0, 10);
  const stats = await Promise.all(PACKAGES.map((name) => fetchStats(name, today)));
  console.log(buildTable(stats, "\n"));
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`update-npm-stats: ${message}`);
  process.exit(1);
});
