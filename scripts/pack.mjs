// Builds a versioned tarball into releases/ so the package travels with the repo.
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
mkdirSync(join(ROOT, "releases"), { recursive: true });
const out = execFileSync("npm", ["pack", "-w", "@iq/iqons", "--pack-destination", "releases"], { cwd: ROOT, encoding: "utf8", shell: true });
console.log(`Created releases/${out.trim().split("\n").pop()}`);
