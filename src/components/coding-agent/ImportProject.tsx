import { useRef, useState } from "react";
import { FolderUp, Github } from "lucide-react";
import { toast } from "sonner";
import { unzipProject } from "@/lib/appgen/unzip";
import { importName, parsePastedFiles, readTextFiles } from "@/lib/coding-agent/import-files";
import { cn } from "@/lib/utils";
import { Modal, inputClass, primaryButton } from "./primitives";

// Bring an existing project in: a public or connected GitHub repository
// (through the workspace import), a folder, a zip unpacked in the browser,
// or code pasted as one or more files.

export type ImportTab = "github" | "upload" | "paste";

const TABS: { id: ImportTab; label: string }[] = [
  { id: "github", label: "GitHub" },
  { id: "upload", label: "Folder or zip" },
  { id: "paste", label: "Paste code" },
];

export function ImportProject({
  tab,
  onTab,
  onClose,
  onFiles,
  onGithub,
  busy,
}: {
  tab: ImportTab;
  onTab: (tab: ImportTab) => void;
  onClose: () => void;
  onFiles: (name: string, files: Record<string, string>) => void;
  onGithub: (repo: string) => void;
  busy?: boolean;
}) {
  const [repo, setRepo] = useState("");
  const [path, setPath] = useState("src/Contract.sol");
  const [text, setText] = useState("");
  const [extras, setExtras] = useState<{ path: string; text: string }[]>([]);
  const folderRef = useRef<HTMLInputElement | null>(null);
  const zipRef = useRef<HTMLInputElement | null>(null);

  const takeFiles = (name: string, files: Record<string, string>, skipped = 0) => {
    if (!Object.keys(files).length) {
      toast.error("None of those files could be read as text.");
      return;
    }
    onFiles(name, files);
    if (skipped) toast.message(`${skipped} files were left out.`);
  };

  const createFromPaste = () => {
    const files: Record<string, string> = {};
    if (text.trim()) {
      const parsed = parsePastedFiles(text, path);
      if (parsed.error) {
        toast.error(parsed.error);
        return;
      }
      Object.assign(files, parsed.files);
    }
    for (const extra of extras) {
      if (!extra.text.trim()) continue;
      const parsed = parsePastedFiles(extra.text, extra.path);
      if (parsed.error) {
        toast.error(parsed.error);
        return;
      }
      Object.assign(files, parsed.files);
    }
    const first = Object.keys(files)[0];
    if (!first) {
      toast.error("Paste some code first.");
      return;
    }
    const base =
      first
        .split("/")
        .pop()
        ?.replace(/\.[^.]+$/, "") || "Pasted project";
    takeFiles(base, files);
  };

  return (
    <Modal title="Import project" onClose={onClose} wide>
      <div className="mb-3 flex flex-wrap gap-1">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={tab === item.id}
            onClick={() => onTab(item.id)}
            className={cn(
              "rounded-full px-3 py-1.5 text-[13px]",
              tab === item.id
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:bg-surface-2 hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "github" && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) onGithub(repo);
          }}
        >
          <label className="block text-[13px] text-muted-foreground" htmlFor="import-repo">
            Repository
          </label>
          <input
            id="import-repo"
            autoFocus
            value={repo}
            onChange={(e) => setRepo(e.target.value)}
            placeholder="owner/name or https://github.com/owner/name"
            className={cn(inputClass, "w-full rounded-xl px-3 py-2.5 font-mono text-[13px]")}
          />
          <p className="text-[12.5px] leading-5 text-muted-foreground">
            Public repositories are read by the same workspace import as a GitHub link in the
            composer. A private repository needs GitHub connected on this account. Importing the
            files does not spend AI credit.
          </p>
          <button
            type="submit"
            disabled={busy || !repo.trim()}
            className={cn(primaryButton, "h-10 px-4")}
          >
            {busy ? "Importing…" : "Import repository"}
          </button>
        </form>
      )}

      {tab === "upload" && (
        <div className="space-y-3">
          <input
            ref={folderRef}
            type="file"
            multiple
            className="hidden"
            // @ts-expect-error -- non-standard, supported by current browsers
            webkitdirectory=""
            onChange={(e) => {
              const list = e.target.files;
              if (!list?.length) return;
              void readTextFiles(list).then((read) => {
                e.target.value = "";
                takeFiles(
                  importName(read.rootName || "Folder", "Imported folder"),
                  read.files,
                  read.skipped,
                );
              });
            }}
          />
          <input
            ref={zipRef}
            type="file"
            accept=".zip,application/zip"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              void file.arrayBuffer().then(async (buf) => {
                const read = await unzipProject(new Uint8Array(buf));
                if (read.error) {
                  toast.error(read.error);
                  return;
                }
                takeFiles(
                  importName(read.rootName || file.name, "Imported project"),
                  read.files,
                  read.skipped,
                );
              });
            }}
          />
          <button
            type="button"
            onClick={() => folderRef.current?.click()}
            className="flex w-full items-center gap-3 rounded-2xl border border-border px-4 py-3 text-left hover:bg-surface-2"
          >
            <FolderUp className="h-4 w-4 text-muted-foreground" />
            <span>
              <span className="block text-[14px] text-foreground">A folder on this computer</span>
              <span className="block text-[12.5px] text-muted-foreground">
                Text files only. Dependencies and build output are left out.
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={() => zipRef.current?.click()}
            className="flex w-full items-center gap-3 rounded-2xl border border-border px-4 py-3 text-left hover:bg-surface-2"
          >
            <FolderUp className="h-4 w-4 text-muted-foreground" />
            <span>
              <span className="block text-[14px] text-foreground">A .zip archive</span>
              <span className="block text-[12.5px] text-muted-foreground">
                Unpacked in this browser. Nothing is uploaded until you send a message.
              </span>
            </span>
          </button>
        </div>
      )}

      {tab === "paste" && (
        <div className="space-y-3">
          <label className="block text-[13px] text-muted-foreground" htmlFor="paste-path">
            File name
          </label>
          <input
            id="paste-path"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            className={cn(inputClass, "w-full rounded-xl px-3 py-2.5 font-mono text-[13px]")}
          />
          <label className="block text-[13px] text-muted-foreground" htmlFor="paste-code">
            Code
          </label>
          <textarea
            id="paste-code"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={8}
            placeholder={"// file: src/Token.sol\n\n// file: frontend/index.html"}
            className={cn(inputClass, "w-full rounded-xl px-3 py-2.5 font-mono text-[12.5px]")}
          />
          <p className="text-[12.5px] leading-5 text-muted-foreground">
            One snippet uses the file name above. Several files: start each with a line{" "}
            <span className="font-mono">// file: path/to/file</span>.
          </p>
          {extras.map((extra, index) => (
            <div key={index} className="space-y-2 rounded-xl border border-border p-3">
              <input
                value={extra.path}
                aria-label={`Extra file ${index + 1}`}
                onChange={(e) =>
                  setExtras((rows) =>
                    rows.map((row, i) => (i === index ? { ...row, path: e.target.value } : row)),
                  )
                }
                className={cn(inputClass, "w-full rounded-lg px-3 py-2 font-mono text-[12.5px]")}
              />
              <textarea
                value={extra.text}
                aria-label={`Extra code ${index + 1}`}
                rows={4}
                onChange={(e) =>
                  setExtras((rows) =>
                    rows.map((row, i) => (i === index ? { ...row, text: e.target.value } : row)),
                  )
                }
                className={cn(inputClass, "w-full rounded-lg px-3 py-2 font-mono text-[12.5px]")}
              />
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                setExtras((rows) => [...rows, { path: "frontend/index.html", text: "" }])
              }
              className="rounded-full px-3 py-1.5 text-[13px] text-muted-foreground hover:bg-surface-2 hover:text-foreground"
            >
              Add another file
            </button>
            <button
              type="button"
              onClick={createFromPaste}
              className={cn(primaryButton, "h-10 px-4")}
            >
              Create project
            </button>
          </div>
        </div>
      )}

      <p className="mt-4 flex items-start gap-2 text-[12.5px] leading-5 text-muted-foreground">
        <Github className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        After the project opens, Push to GitHub and Download as zip are in the project bar.
      </p>
    </Modal>
  );
}
