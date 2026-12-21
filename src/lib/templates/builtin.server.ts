import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { encodeBody } from "@/lib/templates/templates.server";
import {
  BUILTIN_TEMPLATES,
  builtinTemplate,
  type BuiltinTemplate,
} from "@/lib/templates/builtin-catalog";

// The ten apps on disk under templates/<id>, served by /api/agent/templates
// the same way a community template is: a name and a blurb on the list, and
// the files gzipped when one is opened.

const TEMPLATES_ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../../templates");

const SKIP_PARTS = new Set(["out", "cache", "node_modules", ".git"]);

/** Whether a path inside a template is part of the project a person opens. */
export function includeTemplatePath(rel: string): boolean {
  if (!rel || rel.startsWith("/") || rel.includes("\\")) return false;
  const parts = rel.split("/");
  if (parts.some((part) => !part || part === "." || part === "..")) return false;
  if (parts.some((part) => part.startsWith(".") || SKIP_PARTS.has(part))) return false;
  return true;
}

function templateDir(id: string): string | null {
  if (!builtinTemplate(id)) return null;
  const dir = resolve(TEMPLATES_ROOT, id);
  const root = resolve(TEMPLATES_ROOT);
  if (dir !== root && !dir.startsWith(root + sep)) return null;
  return dir;
}

export function readTemplateFiles(id: string): Record<string, string> | null {
  const dir = templateDir(id);
  if (!dir) return null;
  const files: Record<string, string> = {};
  const walk = (current: string, prefix: string) => {
    let entries: { name: string; isDirectory: () => boolean; isFile: () => boolean }[];
    try {
      entries = readdirSync(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const name = entry.name;
      const rel = prefix ? `${prefix}/${name}` : name;
      if (!includeTemplatePath(rel)) continue;
      const abs = join(current, name);
      if (entry.isDirectory()) {
        walk(abs, rel);
        continue;
      }
      if (!entry.isFile()) continue;
      const info = statSync(abs);
      if (info.size > 500_000) continue;
      const buf = readFileSync(abs);
      if (buf.includes(0)) continue;
      files[rel] = buf.toString("utf8");
    }
  };
  walk(dir, "");
  return Object.keys(files).length ? files : null;
}

export function templateVersion(files: Record<string, string>): string {
  const hash = createHash("sha256");
  for (const path of Object.keys(files).sort()) {
    hash.update(path);
    hash.update("\0");
    hash.update(files[path]);
    hash.update("\0");
  }
  return hash.digest("hex").slice(0, 16);
}

export interface BuiltinView {
  id: string;
  name: string;
  blurb: string;
  files: number;
  size: number;
  version: string;
}

interface Cached {
  version: string;
  files: Record<string, string>;
  body: string;
}

const cache = new Map<string, Cached>();

function load(id: string): Cached | null {
  const files = readTemplateFiles(id);
  if (!files) return null;
  const version = templateVersion(files);
  const hit = cache.get(id);
  if (hit?.version === version) return hit;
  const body = encodeBody({ files, dist: null });
  const next = { version, files, body };
  cache.set(id, next);
  return next;
}

export function builtinView(meta: BuiltinTemplate, snap: Cached): BuiltinView {
  const size = Object.values(snap.files).reduce((sum, text) => sum + text.length, 0);
  return {
    id: meta.id,
    name: meta.name,
    blurb: meta.blurb,
    files: Object.keys(snap.files).length,
    size,
    version: snap.version,
  };
}

export function listBuiltinViews(): BuiltinView[] {
  const views: BuiltinView[] = [];
  for (const meta of BUILTIN_TEMPLATES) {
    const snap = load(meta.id);
    if (snap) views.push(builtinView(meta, snap));
  }
  return views;
}

/** Gzipped `{files, dist}` body, the same shape as a community template. */
export function builtinBody(id: string): string | null {
  return load(id)?.body ?? null;
}
