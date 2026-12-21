// Unpack a .zip in the browser into project text files.
//
// Stored entries (method 0) and deflate entries (method 8) are the two kinds
// every normal zip tool writes. Deflate uses the platform's raw inflater, so
// this stays dependency-free next to the zip writer (zip.ts).

import {
  IMPORT_MAX_FILE_BYTES,
  IMPORT_MAX_FILES,
  IMPORT_MAX_TOTAL_BYTES,
  projectPath,
  stripSharedRoot,
  type ImportedFiles,
} from "@/lib/coding-agent/import-files";

function u16(b: Uint8Array, o: number): number {
  return b[o] | (b[o + 1] << 8);
}

function u32(b: Uint8Array, o: number): number {
  return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
}

function findEocd(buf: Uint8Array): number {
  const min = Math.max(0, buf.length - 22 - 0xffff);
  for (let i = buf.length - 22; i >= min; i--) {
    if (buf[i] === 0x50 && buf[i + 1] === 0x4b && buf[i + 2] === 0x05 && buf[i + 3] === 0x06) {
      return i;
    }
  }
  return -1;
}

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("This browser cannot unpack a compressed zip.");
  }
  const copy = new Uint8Array(data);
  const stream = new DecompressionStream("deflate-raw");
  const writer = stream.writable.getWriter();
  void writer.write(copy).then(() => writer.close());
  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const step = await reader.read();
    if (step.done) break;
    chunks.push(step.value);
    total += step.value.length;
    if (total > IMPORT_MAX_FILE_BYTES) throw new Error("A file in that zip is too large.");
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

/** Text files inside a zip. Directories, binaries and refused paths are counted as skipped. */
export async function unzipProject(data: Uint8Array): Promise<ImportedFiles> {
  if (data.length < 22)
    return { files: {}, skipped: 0, rootName: null, error: "That is not a zip." };
  const eocd = findEocd(data);
  if (eocd < 0)
    return { files: {}, skipped: 0, rootName: null, error: "That zip could not be read." };
  const count = u16(data, eocd + 10);
  let cursor = u32(data, eocd + 16);
  const decoder = new TextDecoder("utf-8");
  const files: Record<string, string> = {};
  let skipped = 0;
  let bytes = 0;

  for (let n = 0; n < count; n++) {
    if (cursor + 46 > data.length || u32(data, cursor) !== 0x02014b50) {
      return { files: {}, skipped, rootName: null, error: "That zip could not be read." };
    }
    const flags = u16(data, cursor + 8);
    if (flags & 1) {
      return {
        files: {},
        skipped: 0,
        rootName: null,
        error: "Password-protected zips cannot be imported.",
      };
    }
    const method = u16(data, cursor + 10);
    const compressed = u32(data, cursor + 20);
    const nameLen = u16(data, cursor + 28);
    const extraLen = u16(data, cursor + 30);
    const commentLen = u16(data, cursor + 32);
    const local = u32(data, cursor + 42);
    const name = decoder.decode(data.subarray(cursor + 46, cursor + 46 + nameLen));
    cursor += 46 + nameLen + extraLen + commentLen;

    const rel = projectPath(name);
    if (!rel || compressed === 0xffffffff || compressed > IMPORT_MAX_FILE_BYTES) {
      skipped++;
      continue;
    }
    if (local + 30 > data.length || u32(data, local) !== 0x04034b50) {
      skipped++;
      continue;
    }
    const dataAt = local + 30 + u16(data, local + 26) + u16(data, local + 28);
    const slice = data.subarray(dataAt, dataAt + compressed);
    if (slice.length !== compressed) {
      skipped++;
      continue;
    }
    let raw: Uint8Array;
    try {
      if (method === 0) raw = slice;
      else if (method === 8) raw = await inflateRaw(slice);
      else {
        skipped++;
        continue;
      }
    } catch {
      return {
        files: {},
        skipped,
        rootName: null,
        error: "A file in that zip could not be unpacked.",
      };
    }
    if (raw.length > IMPORT_MAX_FILE_BYTES) {
      skipped++;
      continue;
    }
    const text = decoder.decode(raw);
    if (text.slice(0, 8000).includes("\0")) {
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

  if (!Object.keys(files).length) {
    return {
      files: {},
      skipped,
      rootName: null,
      error: "None of the files in that zip could be read as text.",
    };
  }
  const stripped = stripSharedRoot(files);
  return { files: stripped.files, skipped, rootName: stripped.rootName };
}
