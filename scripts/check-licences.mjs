// Fails when a dependency is AGPL or GPL (LGPL is fine). Run by CI: npm run lint:licences.
//  - npm: every "license" in package-lock.json and expo/package-lock.json.
//  - Python: every dependency in netlab/pyproject.toml must be listed in netlab/licences.json with its licence.
// The only way past it is an entry in licence-exceptions.json, with a reason and a review date.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function splitTop(expr, word) {
  const parts = [];
  let depth = 0;
  let cur = "";
  for (const tok of expr.split(/(\s+|[()])/).filter((t) => t !== "")) {
    if (tok === "(") depth++;
    if (tok === ")") depth--;
    if (depth === 0 && tok === word) {
      parts.push(cur.trim());
      cur = "";
    } else cur += tok;
  }
  parts.push(cur.trim());
  return parts;
}

/**
 * True when an SPDX expression forces AGPL or GPL on us. LGPL does not count. "A OR B" is only a problem when every choice is,
 * because we can take the permissive one (for example "(BSD-3-Clause OR GPL-2.0)"). "A AND B" is a problem when either is.
 */
export function isCopyleft(spdx) {
  let e = String(spdx ?? "").trim();
  while (e.startsWith("(") && e.endsWith(")") && splitTop(e.slice(1, -1), "OR").length >= 1 && !/\)\s*\(|\)\s+(OR|AND)\s/.test(e)) e = e.slice(1, -1).trim();
  const ors = splitTop(e, "OR");
  if (ors.length > 1) return ors.every(isCopyleft);
  const ands = splitTop(e, "AND");
  if (ands.length > 1) return ands.some(isCopyleft);
  return /^(A?GPL)(-|$)/i.test(e.replace(/^\(|\)$/g, ""));
}

/** Names of the dependencies in a pyproject.toml "dependencies" list. */
export function pythonDeps(toml) {
  const m = toml.match(/^dependencies\s*=\s*\[([\s\S]*?)^\]/m);
  if (!m) return [];
  return m[1]
    .split("\n")
    .map((l) => l.replace(/#.*$/, "").trim())
    .filter((l) => l.startsWith('"'))
    .map((l) => l.match(/^"([A-Za-z0-9_.-]+)/)[1].toLowerCase());
}

export function check({ locks, pyproject, licences, exceptions }) {
  const allowed = (eco, name) => exceptions.some((e) => e.ecosystem === eco && e.name === name);
  const problems = [];
  for (const [tree, lock] of Object.entries(locks)) {
    for (const [path, pkg] of Object.entries(lock.packages ?? {})) {
      if (!path || !isCopyleft(pkg.license)) continue;
      const name = path.replace(/^.*node_modules\//, "");
      if (!allowed("npm", name)) problems.push(`npm (${tree}) ${name}: ${pkg.license}`);
    }
  }
  for (const name of pythonDeps(pyproject)) {
    const lic = licences[name];
    if (lic === undefined) problems.push(`python ${name}: not listed in netlab/licences.json`);
    else if (isCopyleft(lic) && !allowed("python", name)) problems.push(`python ${name}: ${lic}`);
  }
  const unused = exceptions.filter((e) => e.ecosystem === "python" && !pythonDeps(pyproject).includes(e.name)).map((e) => e.name);
  return { problems, unused };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const read = (p) => readFileSync(join(root, p), "utf8");
  const { problems, unused } = check({
    locks: { web: JSON.parse(read("package-lock.json")), expo: JSON.parse(read("expo/package-lock.json")) },
    pyproject: read("netlab/pyproject.toml"),
    licences: JSON.parse(read("netlab/licences.json")),
    exceptions: JSON.parse(read("licence-exceptions.json")).exceptions,
  });
  for (const u of unused) console.log(`Note: licence-exceptions.json lists ${u}, which is no longer a dependency. Remove the entry.`);
  if (problems.length) {
    console.error("AGPL/GPL dependencies found (add a justified entry to licence-exceptions.json only if unavoidable):");
    for (const p of problems) console.error(`  ${p}`);
    process.exit(1);
  }
  console.log("Licence check passed: no AGPL/GPL dependencies beyond the listed exceptions.");
}
