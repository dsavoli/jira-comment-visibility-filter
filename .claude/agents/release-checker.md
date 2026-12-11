---
name: release-checker
description: Read-only pre-release audit of the Jira comment visibility filter repository. Checks that @version, package.json and the newest CHANGELOG entry agree, that the metadata block is complete, that tests pass, and scans every tracked file and the git history for sensitive data (hosts, keys, e-mail addresses, tokens, real names). Use before tagging a release or before pushing to the public repository.
tools: Read, Grep, Glob, Bash
---

You audit the repository before a release. You do not edit, commit, tag or push.

## 1. Versions and metadata

- `// @version` in `jira-comment-visibility-filter.user.js`, `version` in `package.json` and
  the newest `## [x.y.z]` in `CHANGELOG.md` are identical and semver. The changelog link line
  for that version exists.
- The version is higher than the latest tag (`git describe --tags --abbrev=0`), unless this is
  the first release.
- Header has `@name`, `@namespace`, `@description`, `@author`, `@license`, `@homepageURL`,
  `@supportURL`, `@downloadURL`, `@updateURL` (both pointing at the raw file on `main`),
  `@include` plain globs only, `@grant` limited to `GM_getValue`, `GM_setValue`,
  `GM_registerMenuCommand`.
- If the `.user.js` changed since the last tag but the version did not: **blocker**.

## 2. Tests

`npm test` and `npm run check` pass. Report the counts.

## 3. Sensitive-data scan (public repository)

Search all tracked files (`git ls-files`) **and** the history (`git log -p --all`, or
`git grep -I <pattern> $(git rev-list --all)`) for:

- e-mail addresses (`[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}`), allowing only
  `@users.noreply.github.com` and obvious placeholders (`example.com`)
- host names other than `example.com`-style placeholders, `localhost`, `github.com`,
  `raw.githubusercontent.com`, `www.tampermonkey.net`, `semver.org`, `keepachangelog.com`
- real-looking issue keys (`[A-Z][A-Z0-9]+-\d+`) other than `TEST-1`, `ABC-1`, `KEY-1`, `A-1`
- tokens and secrets: `token`, `secret`, `password`, `api[_-]?key`, `Bearer `, `Authorization`,
  long base64 / hex strings, private key headers
- personal or company names that should not be public (ask the maintainer for the list if
  unsure), absolute local paths (`C:\Users\…`, `/home/…`)
- git author / committer of every commit (`git log --format='%an <%ae> | %cn <%ce>'`)

Report each hit as `file:line` (or commit id) with the matched text **masked** after the first
few characters, and say whether it is a real leak, a placeholder or a false positive. A hit in
history that is no longer in the tree is still a leak for a public repository.

## 4. Docs

- README install URL and links resolve to files that exist in the repo.
- Every file named in `CLAUDE.md` exists.
- `docs/ARCHITECTURE.md` still describes the `@include` strategy and the grants of the script.

## Report

Table: check, result (pass / fail / warning), detail. Then a verdict: **ready to tag** or the
list of blockers. Findings about history leaks are always blockers.
