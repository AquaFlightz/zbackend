import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { execSync } from "node:child_process";

const pluginDir = path.resolve(import.meta.dirname, "..");
const repoRoot = path.resolve(pluginDir, "../../..");

let payload = {};
try {
  let raw = "";
  for await (const chunk of process.stdin) {
    raw += chunk;
  }
  const cleaned = raw.replace(/^\uFEFF/, "").trim();
  if (cleaned) payload = JSON.parse(cleaned);
} catch {
  console.log(JSON.stringify({}));
  process.exit(0);
}

const eventName = payload.hookEventName;

if (eventName === "PreToolUse") {
  const cmd = String(
    payload.toolCall?.args?.CommandLine ??
      payload.toolCall?.args?.commandLine ??
      ""
  );

  // Hard-block destructive or trunk-push commands
  const denyPatterns = [
    /\bgit\s+push\b[^\n]*\b(main|master)\b/i,
    /\bgit\s+push\b[^\n]*(--force|-f)\b/i,
    /\bgit\s+reset\s+--hard\b/i,
    /\brm\s+-rf\s+\/(\s|$)/i,
  ];
  for (const pattern of denyPatterns) {
    if (pattern.test(cmd)) {
      console.log(
        JSON.stringify({
          decision: "deny",
          reason: `GH-600 Guardrail blocked destructive or protected-branch command matching ${pattern}.`,
        })
      );
      process.exit(0);
    }
  }

  // Require human approval for remote pushes and PR merges
  if (/\bgit\s+push\b/i.test(cmd) || /\bgh\s+pr\s+merge\b/i.test(cmd)) {
    console.log(
      JSON.stringify({
        decision: "ask",
        reason: "Remote git push or PR merge requires explicit human-in-the-loop confirmation.",
      })
    );
    process.exit(0);
  }

  console.log(JSON.stringify({ decision: "allow" }));
  process.exit(0);
}

if (eventName === "Stop") {
  if (payload.continuationActive) {
    console.log(JSON.stringify({}));
    process.exit(0);
  }

  try {
    const status = execSync("git status --porcelain -- src/", {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();

    if (status) {
      const repoHash = crypto
        .createHash("sha256")
        .update(repoRoot.toLowerCase())
        .digest("hex")
        .slice(0, 12);
      const stampPath = path.join(os.tmpdir(), `aquaflightz-zbackend-${repoHash}.stamp.json`);

      let needsValidation = true;
      if (fs.existsSync(stampPath)) {
        const stampMtime = fs.statSync(stampPath).mtimeMs;
        const changedFiles = status
          .split(/\r?\n/)
          .map((line) => line.slice(3).trim())
          .filter(Boolean)
          .map((rel) => path.join(repoRoot, rel))
          .filter((abs) => fs.existsSync(abs));

        const newestMtime = changedFiles.reduce(
          (max, abs) => Math.max(max, fs.statSync(abs).mtimeMs),
          0
        );
        if (stampMtime >= newestMtime) {
          needsValidation = false;
        }
      }

      if (needsValidation) {
        console.log(
          JSON.stringify({
            decision: "continue",
            reason:
              "zbackend/src/ has modified files without a fresh abapGit validation pass. Run `node .agents/plugins/aquaflightz-backend/skills/abapgit-rap-validate/scripts/validate-abapgit.mjs` before completing.",
          })
        );
        process.exit(0);
      }
    }
  } catch {
    // Ignore git errors if not applicable
  }

  console.log(JSON.stringify({}));
  process.exit(0);
}

console.log(JSON.stringify({}));
