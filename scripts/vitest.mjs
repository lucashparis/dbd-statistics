// Vitest 5 loads its runner twice on Windows when the working directory has a
// lowercase drive letter (`c:\`, as VS Code spawns it), and every suite fails
// with "Cannot read properties of undefined (reading 'config')".
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

const upperDrive = (p) => p.replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const require = createRequire(import.meta.url);
const bin = upperDrive(path.join(path.dirname(require.resolve("vitest/package.json")), "vitest.mjs"));
const cwd = upperDrive(process.cwd());

const { status } = spawnSync(process.execPath, [bin, ...process.argv.slice(2)], { cwd, stdio: "inherit" });
process.exit(status ?? 1);
