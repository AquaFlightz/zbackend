# zbackend — SAP ABAP Cloud & RAP Agent Instructions

You are operating on **zbackend**, an **SAP ABAP Cloud (`ABAP_LANGU_VERSION = 5`)** RESTful Application Programming Model (RAP) repository serialized via **abapGit** (`src/`).

## Repository Architecture & Naming Invariants
- **Database Table**: `ZTBL_SUPPL_TEXT` (`src/ztbl_suppl_text.tabl.xml`)
- **Root CDS View Entity**: `ZR_TBL_SUPPL_TEXT` (`src/zr_tbl_suppl_text.ddls.asddls`)
- **Root Behavior Definition & Pool**: `ZR_TBL_SUPPL_TEXT` (`src/zr_tbl_suppl_text.bdef.asbdef`, `src/zbp_r_tbl_suppl_text.clas.abap`, `src/zbp_r_tbl_suppl_text.clas.locals_imp.abap`)
- **Consumption/Projection CDS View**: `ZC_TBL_SUPPL_TEXT` (`src/zc_tbl_suppl_text.ddls.asddls`)
- **Projection Behavior Definition & Pool**: `ZC_TBL_SUPPL_TEXT` (`src/zc_tbl_suppl_text.bdef.asbdef`, `src/zbp_c_tbl_suppl_text.clas.abap`)
- **Access Controls (DCL)**: `src/zr_tbl_suppl_text.dcls.asdcls`, `src/zc_tbl_suppl_text.dcls.asdcls`
- **OData V4 Service Exposure**: `ZAPI_BACKEND_O4` (`src/zapi_backend_o4.srvd.srvdsrv`, `src/zapi_backend_o4.srvb.xml`, `src/zapi_backend_o4_0001_g4ba.sco2.xml`)
- **RAP Object Node/Type**: `src/zbackend.nont.json`, `src/zbackend.ront.json`, `src/package.devc.xml`

## Operating Boundaries (GH-600 Domains 1, 2 & 6)
1. **Offline-First abapGit Mode**: Do not assume live SAP ADT connectivity. Author and refactor abapGit source files locally and validate statically. Never claim live SAP activation occurred.
2. **Branch Isolation**: Never push or commit directly to `main` or `master`. Work on feature branches (`feat/*` or `agent/backend/*`).
3. **Cross-Repo Contract Handoff**: Whenever `ZTBL_*`, `ZR_*`, `ZC_*`, `*.bdef.asbdef`, or `ZAPI_BACKEND_O4.srvd.srvdsrv` changes, update `../orchestrator/.agents/state/odata-contract-handoff.md` (when running in the multi-repo workspace) so `frontend` stays synchronized.
4. **Mandatory Evaluation**: After any edit under `src/`, run:
   ```powershell
   node .agents/plugins/aquaflightz-backend/skills/abapgit-rap-validate/scripts/validate-abapgit.mjs
   ```
5. **Future Linter Enhancement**: `@abaplint/cli` is planned as an optional later enhancement for deeper ABAP Cloud syntax checking; until added, rely on `validate-abapgit.mjs` and the `sap-docs` MCP server (`abap_feature_matrix`, `search`).
