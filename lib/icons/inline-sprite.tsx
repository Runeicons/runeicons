"use client";
import { useEffect, useSyncExternalStore } from "react";
import { getSpriteFile, getSpriteHref, type IconType } from "./index";

const loaded = new Set<IconType>();
const pending = new Map<IconType, Promise<void>>();
const listeners = new Set<() => void>();

function prefixFor(type: IconType) {
  return `rune-sprite-${type}--`;
}

// Prefix every id and every local reference so sprites of different types cannot clash.
function prefixIds(svgText: string, type: IconType): string {
  const p = prefixFor(type);
  return svgText
    .replace(/\bid="([^"]+)"/g, (_m, id) => `id="${p}${id}"`)
    .replace(/url\(#([^)]+)\)/g, (_m, id) => `url(#${p}${id})`)
    .replace(/(\b(?:xlink:)?href=")#([^"]+)"/g, (_m, attr, id) => `${attr}#${p}${id}"`);
}

// #DDDDDD details vanish on the light background. A var() style reaches <use> clones, an attribute selector does not.
function themeDuotoneDetails(doc: Document) {
  for (const el of Array.from(doc.querySelectorAll<SVGElement>("[stroke], [fill]"))) {
    if (el.closest("mask, clipPath")) continue;
    for (const prop of ["stroke", "fill"] as const) {
      if (el.getAttribute(prop)?.toUpperCase() === "#DDDDDD") {
        el.style.setProperty(prop, "var(--rune-duotone-detail, #DDDDDD)");
      }
    }
  }
}

async function loadInlineSprite(type: IconType): Promise<void> {
  const res = await fetch(getSpriteFile(type));
  if (!res.ok) throw new Error(`Failed to load sprite ${type}: ${res.status}`);
  const text = prefixIds(await res.text(), type);
  const doc = new DOMParser().parseFromString(text, "image/svg+xml");
  if (doc.querySelector("parsererror")) throw new Error(`Invalid sprite ${type}`);
  if (type === "duotone") themeDuotoneDetails(doc);

  // display:none would break gradients, so the container is kept out of layout instead.
  const container = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  container.setAttribute("aria-hidden", "true");
  container.setAttribute("focusable", "false");
  container.setAttribute("width", "0");
  container.setAttribute("height", "0");
  container.setAttribute("data-rune-sprite", type);
  container.setAttribute(
    "style",
    "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none",
  );
  for (const node of Array.from(doc.documentElement.childNodes)) {
    container.appendChild(document.importNode(node, true));
  }
  document.body.appendChild(container);
}

export function ensureInlineSprite(type: IconType): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve();
  if (loaded.has(type)) return Promise.resolve();
  const existing = pending.get(type);
  if (existing) return existing;

  const job = loadInlineSprite(type).then(
    () => {
      loaded.add(type);
      pending.delete(type);
      listeners.forEach((cb) => cb());
    },
    () => {
      // The external href keeps working as a fallback; a later call retries.
      pending.delete(type);
    },
  );
  pending.set(type, job);
  return job;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** href for a sprite icon: in-page copy once injected, external file until then. */
export function useSpriteHref(type: IconType, id: string): string {
  const ready = useSyncExternalStore(
    subscribe,
    () => loaded.has(type),
    () => false,
  );
  useEffect(() => {
    void ensureInlineSprite(type);
  }, [type]);
  return ready ? `#${prefixFor(type)}${id}` : getSpriteHref(type, id);
}

export function SpriteUse({ type, id }: { type: IconType; id: string }) {
  return <use href={useSpriteHref(type, id)} />;
}
