# ADR 0003 — The Git repository uses SHA-256 object names

* **Status:** accepted
* **Date:** 2026-12-04
* **Applies to:** the Git repository itself, local clones and every tool that reads it

## Context

Bozó Placar's GitHub repository was created with SHA-256 as its object format,
and its local repository had to be re-created to match (its ADR 0003). Ludo
Mesa follows the same setup from the first commit, so the two repositories
work the same way.

## Options

1. **SHA-1**, Git's default and the format most tools are tested against.
2. **SHA-256**, as in Bozó Placar.

## Decision

Option 2. The local repository was created with `git init
--object-format=sha256`, and the GitHub repository `Casara/ludo-mesa` must be
created with SHA-256 too: a SHA-1 and a SHA-256 repository cannot exchange
objects.

## Consequences

* **Known to work** (in Bozó Placar): pushing, the CI workflow
  (`actions/checkout`, `actions/setup-node`, `npm ci`), the GitHub Pages
  deployment and Dependabot. Other tools may lack SHA-256 support: check that
  first when one fails.
* **Clones need a Git with SHA-256 support** (the repository was created with
  Git 2.53).
* **Commit hashes are 64 hex characters.**
* **This is hard to reverse:** changing the format rewrites every commit hash.
