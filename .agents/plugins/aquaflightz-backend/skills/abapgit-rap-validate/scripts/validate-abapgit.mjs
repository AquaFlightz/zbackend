import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";

const pluginDir = path.resolve(import.meta.dirname, "../../..");
const repoRoot = path.resolve(pluginDir, "../../..");
const srcDir = path.join(repoRoot, "src");

const errors = [];
const warnings = [];
const checked = {
  xmlFiles: 0,
  jsonFiles: 0,
  cdsFiles: 0,
  bdefFiles: 0,
  clasFiles: 0,
  dclsFiles: 0,
  srvdFiles: 0,
};

function validateXmlWellFormed(filePath) {
  const content = fs.readFileSync(filePath, "utf8");
  if (!content.trim().startsWith("<?xml") && !content.trim().startsWith("<")) {
    errors.push(`XML missing root element: ${path.relative(repoRoot, filePath)}`);
    return;
  }

  // Strip XML declarations, processing instructions, comments, and CDATA
  const stripped = content
    .replace(/<\?[\s\S]*?\?>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "");

  const tagRegex = /<\/?([A-Za-z_][\w:.-]*)(?:\s[^<>]*?)?\/?>/g;
  const stack = [];
  let match;
  while ((match = tagRegex.exec(stripped)) !== null) {
    const full = match[0];
    const name = match[1];
    if (full.endsWith("/>")) continue;
    if (full.startsWith("</")) {
      const top = stack.pop();
      if (top !== name) {
        errors.push(
          `XML tag mismatch in ${path.relative(repoRoot, filePath)}: expected </${top || "EOF"}>, found </${name}>`
        );
        return;
      }
    } else {
      stack.push(name);
    }
  }
  if (stack.length > 0) {
    errors.push(
      `XML unclosed tag(s) in ${path.relative(repoRoot, filePath)}: ${stack.join(", ")}`
    );
  }
}

function validateJson(filePath) {
  try {
    JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (err) {
    errors.push(`Invalid JSON in ${path.relative(repoRoot, filePath)}: ${err.message}`);
  }
}

if (!fs.existsSync(srcDir)) {
  errors.push("Missing src/ directory in zbackend.");
} else {
  const rootAbapGit = path.join(repoRoot, ".abapgit.xml");
  if (fs.existsSync(rootAbapGit)) {
    checked.xmlFiles++;
    validateXmlWellFormed(rootAbapGit);
  } else {
    errors.push("Missing .abapgit.xml at zbackend root.");
  }

  const entries = fs.readdirSync(srcDir, { withFileTypes: true });
  const fileSet = new Set(entries.filter((e) => e.isFile()).map((e) => e.name));

  for (const name of fileSet) {
    const fullPath = path.join(srcDir, name);

    if (name.endsWith(".xml")) {
      checked.xmlFiles++;
      validateXmlWellFormed(fullPath);
    } else if (name.endsWith(".json") || name.endsWith(".ddls.baseinfo")) {
      checked.jsonFiles++;
      validateJson(fullPath);
    } else if (name.endsWith(".ddls.asddls")) {
      checked.cdsFiles++;
      const base = name.slice(0, -".ddls.asddls".length);
      if (!fileSet.has(`${base}.ddls.xml`)) {
        errors.push(`Missing companion ${base}.ddls.xml for ${name}`);
      }
      if (!fileSet.has(`${base}.ddls.baseinfo`)) {
        errors.push(`Missing companion ${base}.ddls.baseinfo for ${name}`);
      }
      const cdsText = fs.readFileSync(fullPath, "utf8");
      if (!/@AccessControl\.authorizationCheck\s*:/.test(cdsText)) {
        errors.push(`CDS entity ${name} missing @AccessControl.authorizationCheck annotation`);
      }
    } else if (name.endsWith(".bdef.asbdef")) {
      checked.bdefFiles++;
      const base = name.slice(0, -".bdef.asbdef".length);
      if (!fileSet.has(`${base}.bdef.xml`)) {
        errors.push(`Missing companion ${base}.bdef.xml for ${name}`);
      }
      const bdefText = fs.readFileSync(fullPath, "utf8");
      if (!/strict\s*\(\s*2\s*\)\s*;/.test(bdefText)) {
        errors.push(`Behavior definition ${name} must declare 'strict ( 2 );'`);
      }
    } else if (name.endsWith(".clas.abap")) {
      checked.clasFiles++;
      const base = name.slice(0, -".clas.abap".length);
      if (!fileSet.has(`${base}.clas.xml`)) {
        errors.push(`Missing companion ${base}.clas.xml for ${name}`);
      }
    } else if (name.endsWith(".dcls.asdcls")) {
      checked.dclsFiles++;
      const base = name.slice(0, -".dcls.asdcls".length);
      if (!fileSet.has(`${base}.dcls.xml`)) {
        errors.push(`Missing companion ${base}.dcls.xml for ${name}`);
      }
    } else if (name.endsWith(".srvd.srvdsrv")) {
      checked.srvdFiles++;
      const base = name.slice(0, -".srvd.srvdsrv".length);
      if (!fileSet.has(`${base}.srvd.xml`)) {
        errors.push(`Missing companion ${base}.srvd.xml for ${name}`);
      }
      const srvdText = fs.readFileSync(fullPath, "utf8");
      const exposeMatches = [...srvdText.matchAll(/expose\s+([A-Za-z0-9_]+)(?:\s+as\s+[A-Za-z0-9_]+)?\s*;/gi)];
      for (const m of exposeMatches) {
        const entity = m[1].toLowerCase();
        if (!fileSet.has(`${entity}.ddls.asddls`)) {
          errors.push(`Service definition ${name} exposes ${m[1]}, but src/${entity}.ddls.asddls was not found`);
        }
      }
    }
  }
}

const repoHash = crypto.createHash("sha256").update(repoRoot.toLowerCase()).digest("hex").slice(0, 12);
const stampPath = path.join(os.tmpdir(), `aquaflightz-zbackend-${repoHash}.stamp.json`);

const result = {
  repo: "zbackend",
  passed: errors.length === 0,
  timestamp: new Date().toISOString(),
  checked,
  warnings,
  errors,
};

if (result.passed) {
  fs.writeFileSync(stampPath, JSON.stringify(result, null, 2), "utf8");
}

console.log(JSON.stringify(result, null, 2));
process.exit(result.passed ? 0 : 1);
