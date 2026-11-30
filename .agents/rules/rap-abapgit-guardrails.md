---
trigger: glob
globs: "**/*.asddls, **/*.asbdef, **/*.abap, **/*.asdcls, **/*.srvdsrv, **/*.xml"
description: ABAP Cloud RAP and abapGit serialization integrity guardrails.
---

# RAP & abapGit Serialization Guardrails

1. **Paired Metadata Integrity**:
   - Every `*.ddls.asddls` must have matching `*.ddls.xml` and `*.ddls.baseinfo`.
   - Every `*.bdef.asbdef` must have matching `*.bdef.xml` and behavior pool `zbp_*.clas.abap` + `*.clas.xml`.
   - Every `*.dcls.asdcls` must have matching `*.dcls.xml`.
   - Every `*.srvd.srvdsrv` must have matching `*.srvd.xml`.
2. **ABAP Cloud (`ABAP_LANGU_VERSION = 5`)**:
   - Use only ABAP Cloud-released syntax and APIs. Consult `sap-docs` (`abap_feature_matrix` or `search`) before introducing unfamiliar statements.
3. **RAP Strictness & Authorization**:
   - Root and projection behavior definitions must declare `strict ( 2 );`.
   - CDS view entities must declare `@AccessControl.authorizationCheck: #MANDATORY` (or `#NOT_REQUIRED`) with matching DCL roles.
4. **Protected Package Files**:
   - Do not modify `.abapgit.xml` or `src/package.devc.xml` unless explicitly instructed in an approved plan.
