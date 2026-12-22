import { isReservedLabel, normaliseSlug } from "@/lib/publish/sites";

// The address a published app is given, and when the person already asked
// for it to go live.
//
// A project is named from the whole first sentence of the prompt ("Simple
// guestbook app on QIE mainnet where…"), and a slug cut from that at 40
// characters lands mid-word (simple-guestbook-app-on-qie-mainnet-wher). The
// address should be a short name of the app.

const SKIP = new Set([
  "a",
  "an",
  "the",
  "app",
  "dapp",
  "simple",
  "please",
  "build",
  "create",
  "make",
  "me",
  "my",
  "live",
  "publish",
  "published",
  "deploy",
  "deployed",
  "website",
  "web",
  "page",
  "site",
  "qie",
  "blockchain",
  "network",
  "mainnet",
  "testnet",
  "where",
  "users",
  "user",
  "can",
  "sign",
  "this",
  "that",
  "it",
]);

/** Words that end the product name: "guestbook on QIE mainnet" stops at "on". */
const STOP = new Set([
  "on",
  "where",
  "that",
  "which",
  "when",
  "with",
  "for",
  "using",
  "so",
  "and",
  "to",
  "from",
  "into",
  "about",
  "after",
  "before",
]);

/** The product words in a prompt: "simple counter app on QIE testnet where…"
 *  is just "counter". Shared by the publish address and the project name. */
export function appNameWords(source: string): string[] {
  const words = source
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const kept: string[] = [];
  for (const word of words) {
    if (STOP.has(word) && kept.length) break;
    if (SKIP.has(word) || STOP.has(word)) continue;
    kept.push(word);
    if (kept.length === 3) break;
  }
  return kept;
}

const ACRONYM = new Set(["nft", "qie", "qusdc", "api", "url", "dao", "ui"]);

/** A short project title from the same words as the publish slug.
 *  Only the first sentence counts, and only the first word is capitalised
 *  (NFT, QIE and the other short names stay as they are written). Empty when
 *  the prompt names no app, so the caller can use a fallback. */
export function projectNameFromPrompt(prompt: string): string {
  const first = prompt.trim().split(/[.!?\n]/)[0] ?? "";
  return appNameWords(first)
    .map((word, i) => {
      if (ACRONYM.has(word)) return word.toUpperCase();
      if (i === 0) return word.charAt(0).toUpperCase() + word.slice(1);
      return word;
    })
    .join(" ");
}

/** A short subdomain from an app name or a prompt. Never cuts a word.
 *  Reserved names such as `marketplace` become a usable neighbour
 *  (`marketplace-app`) so a publish is not refused after the build. */
export function shortPublishSlug(source: string): string {
  let slug = "";
  for (const word of appNameWords(source)) {
    const next = slug ? `${slug}-${word}` : word;
    if (next.length > 28) break;
    slug = next;
  }
  return usablePublishSlug(slug.length >= 3 ? slug : "my-app");
}

/** A slug the publish API will accept. Reserved or otherwise unusable names
 *  are rewritten to a nearby free-form address rather than sent as-is. */
export function usablePublishSlug(raw: string): string {
  const slug = raw.trim().toLowerCase();
  if (normaliseSlug(slug) === slug) return slug;
  const base = (slug.replace(/-+$/g, "") || "my-app").slice(0, 34);
  for (const candidate of [`${base}-app`, `${base}-live`, `${base}-2`, "my-app"]) {
    if (normaliseSlug(candidate) === candidate && !isReservedLabel(candidate)) return candidate;
  }
  return "my-app";
}

const COMPLETE = /^[a-z0-9](?:[a-z0-9-]{1,22}[a-z0-9])?$/;

/**
 * The slug to publish. A short complete name the agent chose is kept. A
 * slug that is the prompt cut off mid-word is replaced with the app name.
 */
export function chosenSlug(appName: string, proposed?: string): string {
  const fromName = shortPublishSlug(appName);
  const raw = (proposed ?? "").trim().toLowerCase();
  if (raw && COMPLETE.test(raw) && shortPublishSlug(raw) === raw) return usablePublishSlug(raw);
  return fromName;
}

/** The person asked for the app to be published, not merely deployed. */
export function askedToPublish(prompt: string): boolean {
  if (/\b(do not|don't|dont|never) publish\b/i.test(prompt)) return false;
  return /\bpublish(ed|ing)?\b|\bput (it|this|the app) (up|online|live)\b|\bgo live\b|\bship (it|the app)\b/i.test(
    prompt,
  );
}

/** The person asked for QIE (or another) mainnet, not a test network. */
export function askedForMainnet(text: string): boolean {
  if (!/\bmain\s?net\b/i.test(text)) return false;
  // "not mainnet" / "instead of mainnet" is a refusal of mainnet.
  if (/\b(not|no|never|without|instead of|rather than) main\s?net\b/i.test(text)) return false;
  return true;
}

function readEnv(env: Record<string, string | undefined>, key: string): string {
  const direct = env[key];
  if (direct && direct.trim()) return direct;
  // Vite inlines VITE_ variables into the server bundle. The sandbox process
  // does not inherit them, so the value baked in at build time still counts.
  const vite = (import.meta as { env?: Record<string, string | undefined> }).env;
  return vite?.[key] ?? "";
}

/** Where published apps are served. The sandbox is told this explicitly:
 *  left unset, the model repeats the old devstation.online address. */
export function configuredAppsDomain(
  env: Record<string, string | undefined> = process.env,
): string {
  const raw = (
    readEnv(env, "SITES_DOMAIN") ||
    readEnv(env, "VITE_APPS_DOMAIN") ||
    readEnv(env, "VITE_PUBLIC_DOMAIN") ||
    ""
  )
    .trim()
    .toLowerCase();
  return /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(raw) ? raw : "devstation.qie.digital";
}

/** What publish_app tells the model when the person already asked to publish.
 *  Null when they did not, so the usual "they will confirm" note is used. */
export function publishHandoffNote(
  proposedSlug: string,
  domain: string,
  asked: boolean,
  appName = proposedSlug,
): string | null {
  if (!asked) return null;
  const slug = chosenSlug(appName, proposedSlug);
  return (
    `Approved. DevStation is publishing it now at https://${slug}.${domain}. ` +
    "Tell the person that exact address. Do not ask them to press Publish, and do not name any other domain."
  );
}
