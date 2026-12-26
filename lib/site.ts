export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.runeicons.com";

export const GITHUB_REPO = "https://github.com/Runeicons/runeicons";
export const GITHUB_ISSUES_NEW = `${GITHUB_REPO}/issues/new`;
export const X_URL = "https://x.com/nexvyn";
export const PORTFOLIO_URL = "https://nexvyn.dev";

export function githubRepoPath(kind: "tree" | "blob", path: string) {
  return `${GITHUB_REPO}/${kind}/main/${path}`;
}
