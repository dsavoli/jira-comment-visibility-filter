---
name: test-in-jira
description: Verify the Jira comment visibility filter against a real, signed-in Jira Server / Data Center page without installing the userscript, by injecting it with a fake Tampermonkey API through a browser tool. Use after changing selectors, the REST handling, the panel or the export filter, or when asked to "try it on a real Jira".
---

# Test the userscript on a real Jira page

Read-only: nothing is posted, edited or transitioned. The injection lives until the page is
reloaded.

## Preconditions

- A browser tool that can run JavaScript in the page (built-in browser pane, Claude in Chrome
  or the DevTools MCP).
- The user is signed in to their Jira in that browser. **Never type or ask for a password**; ask
  the user to sign in on the page, then continue.
- Respect any rule of the user or organisation about opening Jira pages from an agent; if
  there is one, ask first.
- An issue that has restricted comments. Find one from the page itself:
  `fetch('<ctx>/rest/api/2/search?jql=' + encodeURIComponent('issuekey in issueHistory() ORDER BY updated DESC') + '&fields=comment&maxResults=30', {credentials:'same-origin'})`
  and keep the issues whose comments carry a `visibility` field.

## Steps

1. Open `<jira>/browse/<KEY>`.
2. **Selector check** (`docs/TESTING.md`, layer 3, step 2). Expect `jira: "JIRA"`, a key,
   `header: true` and at least one `comment-<id>`.
3. **API check:** count restricted vs total comments for the issue (mind the context path).
4. **Inject.** Run the GM shim, then the full contents of
   `jira-comment-visibility-filter.user.js` (read the file and paste the code, not a summary):
   ```js
   window.GM_getValue = (k, d) => { const s = JSON.parse(localStorage.gmtest || '{}'); return k in s ? s[k] : d; };
   window.GM_setValue = (k, v) => { const s = JSON.parse(localStorage.gmtest || '{}'); s[k] = v; localStorage.gmtest = JSON.stringify(s); };
   window.GM_registerMenuCommand = () => {};
   ```
5. Wait ~1.5 s, then verify:
   ```js
   const all = [...document.querySelectorAll('.activity-comment[id^="comment-"]')];
   ({ btn: !!document.querySelector('#jcf-btn'),
      blue: document.querySelector('#jcf-btn')?.classList.contains('jcf-active'),
      total: all.length,
      hidden: all.filter(e => e.classList.contains('jcf-hidden')).length,
      shown: all.filter(e => e.offsetParent).length })
   ```
   Default state hides every restricted comment and the icon is blue (grey when the issue has
   no restricted comment).
6. Open the panel (click `#jcf-btn`), tick a restriction, re-run the check: those comments are
   visible; tick all: `hidden: 0` and the icon is grey. Take a screenshot to confirm the icon
   does not overlap the "Activity" heading.
7. **Export check, no download:** fetch the three export URLs for the issue, run
   `stripComments` (copy it from the script) with the restricted ids and compare the counts
   before and after (`comment-body-` rows, or `<comment id=` for XML).
8. Report: Jira version (`ajs-version-number`), what passed, what failed. Keep issue keys,
   host names and comment text **out of anything that is committed**.

Injection does not prove that the userscript manager loads the script on that URL; that is the
`@include` job (see `fix-jira-selectors`).

## If something fails

Use the `fix-jira-selectors` skill. Do not change the script just to make one instance pass:
note the Jira version and fix the selector in a way that keeps older versions working.
