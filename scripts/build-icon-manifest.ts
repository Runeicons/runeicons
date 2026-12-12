#!/usr/bin/env tsx
import { readdirSync, existsSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO = join(SCRIPT_DIR, "..");
const PUBLIC = join(REPO, "public");
const OUT = join(REPO, "lib/icons/manifest.generated.ts");

const FOLDER_TO_CATEGORY: Record<string, string> = {
  arrows: "navigation",
  code: "dev",
  documents: "files",
  gadgets: "hardware",
  identity: "users",
  indicators: "feedback",
  layouts: "layout",
  messaging: "communication",
  metrics: "metrics",
  money: "commerce",
  nature: "weather",
  other: "misc",
  playback: "media",
  schedule: "time",
  senses: "accessibility",
  tools: "action",
};

const FOLDER_TO_TAG: Record<string, string> = {
  arrows: "navigation",
  code: "dev",
  documents: "files",
  gadgets: "hardware",
  identity: "users",
  indicators: "feedback",
  layouts: "layout",
  messaging: "communication",
  metrics: "metrics",
  money: "commerce",
  nature: "weather",
  other: "misc",
  playback: "media",
  schedule: "time",
  senses: "accessibility",
  tools: "actions",
};

const ICON_CATEGORY_OVERRIDES: Record<string, string> = {
  "identity-lock": "security",
  "identity-lock-open": "security",
  "identity-shield": "security",
  "identity-shield-check": "security",
  "identity-shield-x": "security",
  "identity-fingerprint-pattern": "security",
  "tools-map": "location",
  "tools-map-pin": "location",
  "code-compass": "location",
  "other-globe": "location",
  "nature-earth": "location",
  "money-bitcoin": "finance",
  "money-credit-card": "finance",
  "money-dollar-sign": "finance",
  "money-euro": "finance",
  "money-indian-rupee": "finance",
  "money-pound-sterling": "finance",
  "money-receipt": "finance",
  "money-wallet": "finance",
  "tools-house": "navigation",
  "indicators-square-arrow-up-right": "navigation",
  "indicators-square-arrow-out-up-right": "navigation",
  "arrows-skip-forward": "media",
  "arrows-step-back": "media",
  "messaging-contact": "users",
  "indicators-circle-user": "users",
  "other-wifi": "hardware",
  "other-wifi-low": "hardware",
};

const GLASS_CATEGORY_OVERRIDES: Record<string, string> = {
  "credit card": "finance",
  "shopping bag": "commerce",
  "shopping cart": "commerce",
  "price tag": "commerce",
  "chain link": "dev",
  "finger print": "security",
  "magnifying glass": "action",
  "floppy disk": "files",
  bitcoin: "finance",
  wallet: "finance",
  coin: "finance",
  rupee: "finance",
  dollar: "finance",
  euro: "finance",
  pound: "finance",
  receipt: "finance",
  gift: "commerce",
  tag: "commerce",
  calender: "time",
  calendar: "time",
  clock: "time",
  history: "time",
  cloud: "weather",
  sun: "weather",
  sunrise: "weather",
  moon: "weather",
  rain: "weather",
  rainy: "weather",
  plant: "weather",
  mountain: "weather",
  bubble: "communication",
  email: "communication",
  envelope: "communication",
  phone: "communication",
  telephone: "communication",
  mail: "communication",
  whatsapp: "communication",
  send: "communication",
  camera: "media",
  microphone: "media",
  headphone: "media",
  play: "media",
  pause: "media",
  skip: "media",
  stop: "media",
  video: "media",
  volume: "media",
  image: "media",
  chart: "metrics",
  arrow: "navigation",
  back: "navigation",
  chevron: "navigation",
  home: "navigation",
  ear: "accessibility",
  eye: "accessibility",
  hand: "accessibility",
  thumb: "accessibility",
  code: "dev",
  console: "dev",
  esc: "dev",
  branch: "dev",
  server: "dev",
  terminal: "dev",
  tablet: "hardware",
  television: "hardware",
  tv: "hardware",
  wifi: "hardware",
  battery: "hardware",
  printer: "hardware",
  laptop: "hardware",
  lock: "security",
  unlocked: "security",
  shield: "security",
  compass: "location",
  map: "location",
  earth: "location",
  archive: "files",
  file: "files",
  folder: "files",
  import: "files",
  inbox: "files",
  clipboard: "files",
  info: "feedback",
  questionmark: "feedback",
  exclamation: "feedback",
  x: "feedback",
  bell: "feedback",
  check: "feedback",
  alert: "feedback",
  warning: "feedback",
  person: "users",
  user: "users",
  people: "users",
  contact: "users",
  flag: "action",
  filter: "action",
  bookmark: "action",
  heart: "action",
  star: "action",
  trash: "action",
  pencil: "action",
  edit: "action",
  search: "action",
  settings: "action",
};

const NON_GLASS_TYPES = ["normal", "duotone", "fill", "pixelated"] as const;

function titleCaseKebab(s: string): string {
  return s
    .split("-")
    .filter(Boolean)
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

function splitPascal(s: string): string[] {
  const parts: string[] = [];
  let current = "";
  for (const ch of s) {
    const isUpper = ch >= "A" && ch <= "Z";
    const isDigit = ch >= "0" && ch <= "9";
    if (isUpper || (isDigit && current && !/\d$/.test(current))) {
      if (current) parts.push(current);
      current = ch;
    } else {
      current += ch;
    }
  }
  if (current) parts.push(current);
  return parts;
}

function glassName(filename: string): { name: string; idSlug: string; tagWords: string[] } {
  let base = filename.replace(/\.svg$/i, "");
  base = base.trim();
  const spaceSplit = base.split(/\s+/);
  const pieces: string[] = [];
  for (const seg of spaceSplit) {
    for (const p of splitPascal(seg)) pieces.push(p);
  }
  const cleaned = pieces.filter((p) => p.length > 0);
  const name = cleaned.join(" ");
  const idSlug = cleaned.join("-").toLowerCase();
  const tagWords = cleaned
    .flatMap((w) => w.toLowerCase().split("-"))
    .filter((w) => w.length > 0 && !/^\d+$/.test(w));
  return { name, idSlug, tagWords };
}

function glassCategory(tagWords: string[]): string {
  const text = " " + tagWords.join(" ") + " ";
  for (const key of Object.keys(GLASS_CATEGORY_OVERRIDES)) {
    if (text.includes(" " + key + " ") || text.includes(" " + key + "s ")) {
      return GLASS_CATEGORY_OVERRIDES[key];
    }
  }
  return "misc";
}

type NormalEntry = {
  id: string;
  name: string;
  folder: string;
  basename: string;
  category: string;
  tags: string[];
  availability: { normal: boolean; duotone: boolean; fill: boolean; pixelated: boolean };
};

type GlassEntry = {
  id: string;
  name: string;
  filename: string;
  category: string;
  tags: string[];
};

const STYLE_DIRS = ["normal", "duotone", "fill", "pixelated"] as const;

function buildNormal(): NormalEntry[] {
  const entries: NormalEntry[] = [];
  const folderSet = new Set<string>();
  for (const style of STYLE_DIRS) {
    const root = join(PUBLIC, style);
    if (!existsSync(root)) continue;
    for (const d of readdirSync(root, { withFileTypes: true })) {
      if (d.isDirectory() && FOLDER_TO_CATEGORY[d.name]) folderSet.add(d.name);
    }
  }
  const folders = [...folderSet].sort();

  for (const folder of folders) {
    const fileSet = new Set<string>();
    for (const style of STYLE_DIRS) {
      const dir = join(PUBLIC, style, folder);
      if (!existsSync(dir)) continue;
      for (const f of readdirSync(dir)) {
        if (f.endsWith(".svg")) fileSet.add(f);
      }
    }
    const files = [...fileSet].sort();

    for (const file of files) {
      const basename = file.replace(/\.svg$/i, "");
      const id = `${folder}-${basename}`;
      const name = titleCaseKebab(basename);
      const tagPrefix = FOLDER_TO_TAG[folder];
      const tags = [tagPrefix, ...basename.split("-").filter(Boolean)];
      const availability = {
        normal: existsSync(join(PUBLIC, "normal", folder, file)),
        duotone: existsSync(join(PUBLIC, "duotone", folder, file)),
        fill: existsSync(join(PUBLIC, "fill", folder, file)),
        pixelated: existsSync(join(PUBLIC, "pixelated", folder, file)),
      };
      entries.push({
        id,
        name,
        folder,
        basename,
        category: ICON_CATEGORY_OVERRIDES[id] ?? FOLDER_TO_CATEGORY[folder],
        tags,
        availability,
      });
    }
  }

  for (const id of Object.keys(ICON_CATEGORY_OVERRIDES)) {
    if (!entries.some((e) => e.id === id)) {
      throw new Error(`ICON_CATEGORY_OVERRIDES has no icon with id "${id}"`);
    }
  }
  return entries;
}

function buildGlass(): GlassEntry[] {
  const glassRoot = join(PUBLIC, "glass-icons");
  if (!existsSync(glassRoot)) return [];
  const files = readdirSync(glassRoot)
    .filter((f) => f.endsWith(".svg"))
    .sort();
  const seen = new Set<string>();
  const entries: GlassEntry[] = [];
  for (const file of files) {
    const { name, idSlug, tagWords } = glassName(file);
    let id = `glass-${idSlug}`;
    let suffix = 1;
    while (seen.has(id)) {
      suffix += 1;
      id = `glass-${idSlug}-${suffix}`;
    }
    seen.add(id);
    const category = glassCategory(tagWords);
    const tags = ["glass", ...tagWords];
    entries.push({ id, name, filename: file, category, tags });
  }
  return entries;
}

function serializeEntry(e: NormalEntry | GlassEntry): string {
  return "  " + JSON.stringify(e);
}

function main() {
  const normalEntries = buildNormal();
  const glassEntries = buildGlass();

  const totals = {
    normal: normalEntries.length,
    duotone: normalEntries.filter((e) => e.availability.duotone).length,
    fill: normalEntries.filter((e) => e.availability.fill).length,
    pixelated: normalEntries.filter((e) => e.availability.pixelated).length,
    glass: glassEntries.length,
  };

  const header = `// AUTO-GENERATED by scripts/build-icon-manifest.ts
// Do not edit by hand. Run \`pnpm dlx tsx scripts/build-icon-manifest.ts\` to regenerate.
// Counts: normal=${totals.normal}, duotone=${totals.duotone}, fill=${totals.fill}, pixelated=${totals.pixelated}, glass=${totals.glass}

import type { IconCategory } from "@/lib/types";

export type IconType = "normal" | "duotone" | "fill" | "pixelated" | "glass";

export interface NormalIconEntry {
  id: string;
  name: string;
  folder: string;
  basename: string;
  category: IconCategory;
  tags: string[];
  availability: { normal: boolean; duotone: boolean; fill: boolean; pixelated: boolean };
}

export interface GlassIconEntry {
  id: string;
  name: string;
  filename: string;
  category: IconCategory;
  tags: string[];
}

`;

  const normalArr =
    "export const NORMAL_ICONS_MANIFEST: NormalIconEntry[] = [\n" +
    normalEntries.map(serializeEntry).join(",\n") +
    ",\n];\n\n";

  const glassArr =
    "export const GLASS_ICONS_MANIFEST: GlassIconEntry[] = [\n" +
    glassEntries.map(serializeEntry).join(",\n") +
    ",\n];\n";

  const out = header + normalArr + glassArr;

  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, out);

  console.log(`Wrote ${OUT}`);
  console.log(`  normal:    ${totals.normal}`);
  console.log(`  duotone:   ${totals.duotone}`);
  console.log(`  fill:      ${totals.fill}`);
  console.log(`  pixelated: ${totals.pixelated}`);
  console.log(`  glass:     ${totals.glass}`);
}

main();
