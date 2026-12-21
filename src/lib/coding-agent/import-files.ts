// Turning a folder, a zip or pasted snippets into the text files a project
// starts from. The same limits as a folder dropped on the agent: skip
// dependencies, build output, secrets and anything binary or oversized.

export const IMPORT_MAX_FILE_BYTES = 1024 * 1024;
export const IMPORT_MAX_TOTAL_BYTES = 5 * 1024 * 1024;
export const IMPORT_MAX_FILES = 3000;

const SKIP =
  /(^|\/)(node_modules|\.git|dist|build|\.next|\.turbo|\.venv|__pycache__|__MACOSX)(\/|$)/i;
const PRIVATE = /(^|\/)\.env($|\.)|(^|\/)\.npmrc$|(^|\/)id_(rsa|ed25519)/i;

/** A project-relative path, or null when it must not be imported. */
export function projectPath(raw: string): string | null {
  const path = raw
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\.\/+/, "")
    .replace(/^\/+/, "");
  if (!path || path.length > 240 || path.endsWith("/")) return null;
  const parts = path.split("/");
  if (parts.some((part) => !part || part === "." || part === "..")) return null;
  if (SKIP.test(path) || PRIVATE.test(path)) return null;
  if (parts.some((part) => part === ".DS_Store")) return null;
  return path;
}

/** Drop a single shared root folder (`my-app/src/A.sol` → `src/A.sol`). */
export function stripSharedRoot(files: Record<string, string>): {
  files: Record<string, string>;
  rootName: string | null;
} {
  const paths = Object.keys(files);
  const first = paths[0]?.split("/")[0];
  if (!first || paths.length === 0 || !paths.every((p) => p.startsWith(`${first}/`))) {
    return { files, rootName: null };
  }
  const out: Record<string, string> = {};
  for (const [path, text] of Object.entries(files)) {
    const rel = path.slice(first.length + 1);
    if (rel) out[rel] = text;
  }
  return { files: Object.keys(out).length ? out : files, rootName: first };
}

export interface ImportedFiles {
  files: Record<string, string>;
  skipped: number;
  rootName: string | null;
  error?: string;
}

function looksBinary(text: string): boolean {
  return text.slice(0, 8000).includes("\0");
}

/** Text files from a file or folder picker. */
export async function readTextFiles(list: ArrayLike<File>): Promise<ImportedFiles> {
  const files: Record<string, string> = {};
  let skipped = 0;
  let bytes = 0;
  const entries = Array.from(list);
  const rootPrefix = (() => {
    const paths = entries.map(
      (file) => (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name,
    );
    const first = paths[0]?.split("/")[0];
    return first && paths.every((p) => p.startsWith(`${first}/`)) ? `${first}/` : "";
  })();
  const rootName = rootPrefix ? rootPrefix.slice(0, -1) : null;
  for (const file of entries) {
    const raw = (
      (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name
    ).slice(rootPrefix.length);
    const rel = projectPath(raw);
    if (!rel || file.size > IMPORT_MAX_FILE_BYTES) {
      skipped++;
      continue;
    }
    const text = await file.text();
    if (looksBinary(text)) {
      skipped++;
      continue;
    }
    bytes += text.length;
    if (bytes > IMPORT_MAX_TOTAL_BYTES || Object.keys(files).length >= IMPORT_MAX_FILES) {
      skipped++;
      continue;
    }
    files[rel] = text;
  }
  return { files, skipped, rootName };
}

const FILE_MARK = /^(?:\/\/|#)\s*file:\s*(\S+)\s*$/;

/**
 * Several snippets in one paste. Each file starts with `// file: path` or
 * `# file: path`. Without a marker, the whole paste is one file at `fallback`.
 */
export function parsePastedFiles(
  text: string,
  fallback: string,
): { files: Record<string, string>; error?: string } {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const marked = lines.some((line) => FILE_MARK.test(line));
  if (!marked) {
    const path = projectPath(fallback);
    if (!path) return { files: {}, error: "Give the file a name, such as src/Contract.sol." };
    if (!text.trim()) return { files: {}, error: "Paste some code first." };
    return { files: { [path]: text.endsWith("\n") ? text : `${text}\n` } };
  }
  const files: Record<string, string> = {};
  let path: string | null = null;
  let buf: string[] = [];
  const flush = () => {
    if (!path) return;
    const body = buf.join("\n");
    files[path] = body.endsWith("\n") || body.length === 0 ? body : `${body}\n`;
  };
  for (const line of lines) {
    const mark = FILE_MARK.exec(line);
    if (mark) {
      flush();
      path = projectPath(mark[1]);
      if (!path) return { files: {}, error: `"${mark[1]}" is not a file this project can hold.` };
      buf = [];
      continue;
    }
    if (path) buf.push(line);
  }
  flush();
  if (!Object.keys(files).length) return { files: {}, error: "No files were found in that paste." };
  return { files };
}

/** A display name from a zip or folder. */
export function importName(filename: string, fallback: string): string {
  const base = filename
    .replace(/\.(zip|tar|gz)$/i, "")
    .replace(/[_-]+/g, " ")
    .trim();
  return (base || fallback).slice(0, 80);
}
