---
name: abapgit-rap-validate
description: >-
  Validates abapGit XML/JSON integrity, RAP companion file pairings, strict(2)
  behavior rules, and OData service definition exposures in zbackend. Use after
  any edit to zbackend/src/ or before completing a backend task.
---

# abapGit & RAP Static Validation

Run this deterministic check after editing any file in `zbackend/src/`:

## Steps

1. Execute the zero-dependency Node.js validator from the `zbackend` root:
   ```powershell
   node .agents/plugins/aquaflightz-backend/skills/abapgit-rap-validate/scripts/validate-abapgit.mjs
   ```
2. Inspect the JSON/text output. A passing run exits with code `0` and verifies:
   - All `*.xml` files are well-formed XML.
   - All `*.json` and `*.baseinfo` files are valid JSON.
   - All `.ddls.asddls`, `.bdef.asbdef`, `.clas.abap`, `.dcls.asdcls`, and `.srvd.srvdsrv` files have their required abapGit companion `.xml` / `.baseinfo` files.
   - Behavior definitions declare `strict ( 2 );` and CDS views declare `@AccessControl.authorizationCheck`.
   - Entities exposed in `*.srvd.srvdsrv` exist in `src/`.
3. If any check fails, classify whether the root cause is a missing companion file, malformed XML/JSON, or RAP rule violation, fix it, and re-run.

> **Planned Enhancement**: When `@abaplint/cli` is added later to `zbackend`, run `npx abaplint` as an additional step in this skill for full ABAP Cloud AST linting.
