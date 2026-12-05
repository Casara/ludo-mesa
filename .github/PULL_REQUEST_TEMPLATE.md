<!-- markdownlint-disable-next-line MD041 -- GitHub PR templates aren't rendered as a titled page, no H1 needed. -->
## What and why

<!-- What changes, and the motivation - link an issue if there is one. -->

## Checklist

- [ ] `make check` passes locally (typecheck + lint + tests + build).
- [ ] `make lint-md` passes, if any Markdown file changed.
- [ ] A rule changed? It has a test in `src/domain/`, and its wording in
      `src/ui/format.ts` (`RULE_GROUPS`) and `docs/regras.md` still says the
      same thing.
- [ ] The saved-game shape changed? `SCHEMA_VERSION` was bumped in
      `src/storage/persistence.ts`.
- [ ] Checked on a phone and on a tablet in landscape, light and dark theme.
- [ ] A visible UI change? Screenshots retaken (`make screenshots`) and the
      FigCraft file rebuilt (`make design`).
- [ ] `README.md` / `README.pt-BR.md` / `AGENTS.md` / `CHANGELOG.md` updated
      if behavior changed.
- [ ] Commit messages follow Conventional Commits.
