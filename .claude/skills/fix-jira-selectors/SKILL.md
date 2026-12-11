---
name: fix-jira-selectors
description: Diagnose and fix the Jira comment visibility filter when the script does not load on a URL, the icon is missing, comments are not hidden or exports are not filtered, typically after a Jira upgrade or on another Jira instance. Use when someone reports "the icon does not show up", "nothing is hidden", "No script is running", "export still has restricted comments", or a console error from the script.
---

# Fix loading, selectors and exports

Work from evidence on the failing page, not from memory. Facts the script relies on are in
`docs/JIRA-NOTES.md`; the flow is in `docs/ARCHITECTURE.md`.

## Triage

Ask for (or collect with the `test-in-jira` skill): the Jira version (`ajs-version-number`),
the URL shape (issue view, navigator detail pane, full page), the Tampermonkey toolbar popup
(does it list the script?) and the console output (`[jira-comment-filter] …` lines).

| Symptom | First suspect | Check |
|---|---|---|
| Popup says "No script is running" | `@include` | Is "jira" in the host, in the path, or nowhere? Tampermonkey reads `https://*jira*` as a **host** pattern; the path form `https://*/*jira*` must be present. No "jira" anywhere: user adds *User includes* |
| Console: `loaded, but this is not Jira Server/DC` | guard | `meta[name=application-name]` is not `JIRA` (Jira Cloud, or a custom build). Out of scope unless the meta tag differs on a real DC |
| No icon | header selector | `#activitymodule .mod-header` exists? Activity module collapsed or renamed? |
| Icon, but nothing hidden | comment ids | `.activity-comment[id^="comment-"]` still the markup? Is the id the REST id? Remember: the icon is grey when the issue has no restricted comment |
| `HTTP 4xx` in loadComments | context path / permission | `ajs-context-path` meta; the user can open `<ctx>/rest/api/2/issue/KEY/comment` directly |
| Hidden comments reappear | Jira re-rendered the block | the observer must re-apply: check the mutation-loop guard did not swallow the change |
| Export unfiltered | export markup or link | does the link still match `/si/jira.issueviews:issue-(word\|html\|xml)/KEY/file`? Do rows still look like `<tr id="comment-header-ID">`? |
| Wrong comments hidden | label mapping | print `cache[key].map`; compare with the API `visibility` |

## Fix rules

- Keep older Jira versions working: **add** a selector alternative, do not swap blindly.
- A new export markup needs a new fixture and a failing test in
  `tests/export-filter.test.js` **before** the fix.
- Keep the guard first and the fail-closed behaviour (unknown label = hidden).
- Keep `@include` as plain globs, never a regex.
- Do not put real keys, hosts or comment text into fixtures or docs; reduce the problem to
  invented markup.
- Update `docs/JIRA-NOTES.md` with the new fact and the Jira version it was seen on.
- A fix is a release: use the `release` skill (usually a patch).
