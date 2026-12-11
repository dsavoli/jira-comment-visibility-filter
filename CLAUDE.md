# CLAUDE.md

Tampermonkey userscript for **Jira Server / Data Center** that filters issue comments (and the
Word / Printable / XML exports) by restriction: public, role, group. Public-only by default.
Public repository: `github.com/dsavoli/jira-comment-visibility-filter`, MIT.

## Layout

| Path | What |
|---|---|
| `jira-comment-visibility-filter.user.js` | The whole product: one IIFE, no dependencies, no build |
| `tests/export-filter.test.js` | Unit tests of `stripComments` (cut out of the script source) |
| `tests/meta.test.js` | Version-consistency and metadata guard |
| `tests/mock/` | Mock Jira issue page + fake REST response for manual testing |
| `docs/ARCHITECTURE.md` | Flow, state, UI, export filtering, design decisions |
| `docs/JIRA-NOTES.md` | Jira DOM / REST / export facts the script relies on |
| `docs/TESTING.md` | Test layers, real-Jira inspection recipe, release checklist |
| `CHANGELOG.md`, `CONTRIBUTING.md` | Versioning rules and history |
| `.claude/skills/`, `.claude/agents/` | Project skills and agents (below) |

Read `docs/ARCHITECTURE.md` before changing behaviour and `docs/JIRA-NOTES.md` before touching
a selector.

## Commands

```powershell
npm test         # node --test on tests/*.test.js (Node 21+, no install step)
npm run check    # node --check on the userscript
python -m http.server 8765   # mock page: http://localhost:8765/tests/mock/index.html
```

## Versioning is mandatory

Semantic Versioning. Tampermonkey updates a script only when `@version` grows, so **every
change to the `.user.js` file bumps the version**, in the same commit:

1. `// @version` in `jira-comment-visibility-filter.user.js`
2. `"version"` in `package.json`
3. new `## [x.y.z] - date` section at the top of `CHANGELOG.md` (+ link at the bottom)

`npm test` fails when they disagree. Patch = fix, minor = backwards-compatible feature, major =
stored settings change shape or a feature is dropped. After merge: tag `vX.Y.Z`, create the
release from the changelog. The `release` skill does this; never tag or push without the
user's yes. Docs-, test- and CI-only changes need no bump.

## Rules for the script

- **One file, no dependencies, no network except the user's own Jira** (REST + export URLs,
  same origin, `credentials: 'same-origin'`). No analytics, no remote code, no `@require`.
- **Grants stay minimal:** `GM_getValue`, `GM_setValue`, `GM_registerMenuCommand`. Adding a
  grant (especially `GM_xmlhttpRequest`, `unsafeWindow`) needs a reason in the changelog.
- **`@include` stays four plain globs** (`http(s)://*jira*/*` for "jira" in the host,
  `http(s)://*/*jira*` for "jira" in the path). Both forms are needed: Tampermonkey reads
  `https://*jira*` as a host pattern. No regex include (lint `avoid-regexp-include`, flagged
  regexes are unreliable). The Jira meta guard stays the first thing the script does.
- **Hidden means a CSS class** (`.jcf-hidden`), never removing nodes: Jira re-renders them.
- **A label missing from `defaultVisible` is hidden.** Unknown restrictions fail closed.
- **Avoid mutation loops:** the `MutationObserver` watches the whole body. New DOM writes must
  be idempotent (set only when changed) or be inside `#jcf-btn` / `#jcf-panel`.
- **Exports are edited as strings**, never parsed and re-serialised (Office namespaces).
  `stripComments` must stay a pure function with a unit test for every new case.
- **Stored keys** `defaultVisible`, `knownLabels` must stay readable across versions.
- The filter is a convenience, not a security control; keep that wording in the README.

## Privacy (public repository)

Never commit real issue keys, comment text, host names, user names, e-mail addresses, tokens,
screenshots of real tickets or fixtures derived from a real instance. Use `TEST-1`,
`jira.example.com`, invented text. When investigating a real Jira, keep the findings generic
before they enter `docs/`. Commit as the noreply identity configured in this clone
(`git config user.email`); never put a work e-mail into the history.

## Testing a change

1. `npm test` and `npm run check`.
2. Mock page for the UI logic (`docs/TESTING.md`, layer 2).
3. For anything touching selectors, REST or exports: the real-Jira recipe (layer 3), read-only.
   The `test-in-jira` skill does it with the browser tools.

## Skills and agents in this repo

| Name | Use it when |
|---|---|
| skill `test-in-jira` | verify the script against a real, signed-in Jira page without installing it |
| skill `release` | cut a version: bump three places, test, tag, release notes |
| skill `fix-jira-selectors` | the icon vanished or comments are no longer hidden after a Jira upgrade, or the script does not load on some URL |
| agent `userscript-reviewer` | review a diff of the userscript against the rules above |
| agent `release-checker` | read-only pre-release audit (versions, changelog, privacy scan, metadata) |

## Working style

Chat with the maintainer may be in any language; everything committed (code, comments, docs,
commit messages) is English. Commit messages: imperative, short subject, a body when the why is
not obvious. Do not push, tag or publish without being asked.

## Git object format: SHA-256

This repository uses the **SHA-256** object format (`git rev-parse --show-object-format`;
commit ids are 64 hex characters). `actions/checkout` cannot fetch such a repository
("couldn't find remote ref"), so `.github/workflows/ci.yml` checks out with a manual
`git init --object-format=sha256` + `git fetch`. Keep that step; do not "simplify" it back to
`actions/checkout`. Clones made with an old git may need `--object-format=sha256` support
(git 2.29+).
