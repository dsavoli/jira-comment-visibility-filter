# Testing

Three layers, from cheapest to most realistic.

## 1. Automated (no browser)

```powershell
npm test
```

- `tests/export-filter.test.js`: `stripComments` on Word/Printable and XML fixtures, including
  the "id is a prefix of another id" case.
- `tests/meta.test.js`: version consistency (`@version` = `package.json` = newest changelog
  entry), auto-update URLs, no regex `@include`, Jira guard present.

CI runs the same on every push and pull request.

## 2. Mock Jira page (browser, no Jira needed)

```powershell
python -m http.server 8765
```

Open `http://localhost:8765/tests/mock/index.html`. The page imitates the parts of an issue
view the script uses (`#key-val`, `#activitymodule .mod-header`, five `#comment-<id>` blocks)
and serves a fake `/rest/api/2/issue/TEST-1/comment`. It fakes `GM_getValue`,
`GM_setValue` and `GM_registerMenuCommand` with `localStorage`.

Expected result:

- icon is **blue**, only comments 100 and 103 (public) are visible;
- ticking `Role: Developers` shows 101 and 104, `Group: staff` shows 102;
- ticking everything turns the icon **grey**;
- **Save as default**, reload: the saved selection is the starting state
  (clear it with `localStorage.removeItem('mock-gm')` in the console).

The mock proves the logic, not that a real Jira's markup still matches; use layer 3 for that.

## 3. Real Jira, without installing the script

Useful after a Jira upgrade, or when a selector may have changed. Everything is read-only.

1. Sign in to Jira in a browser and open an issue that has at least one restricted comment.
2. Check the selectors the script depends on (console or the DevTools MCP / browser tool):

   ```js
   ({
     jira:  document.querySelector('meta[name="application-name"]')?.content,   // "JIRA"
     key:   document.querySelector('#key-val')?.dataset.issueKey,
     ctx:   document.querySelector('meta[name="ajs-context-path"]')?.content,
     header: !!document.querySelector('#activitymodule .mod-header'),
     comments: [...document.querySelectorAll('.activity-comment[id^="comment-"]')].map(e => e.id)
   })
   ```

3. Check the API and how many comments are restricted:

   ```js
   const k = document.querySelector('#key-val').dataset.issueKey;
   const c = await (await fetch(`/rest/api/2/issue/${k}/comment?maxResults=1000`, {credentials:'same-origin'})).json();
   c.comments.filter(x => x.visibility).length + ' restricted of ' + c.comments.length
   ```

4. Run the script itself: paste a fake GM shim first, then the whole userscript body:

   ```js
   window.GM_getValue = (k, d) => { const s = JSON.parse(localStorage.gmtest || '{}'); return k in s ? s[k] : d; };
   window.GM_setValue = (k, v) => { const s = JSON.parse(localStorage.gmtest || '{}'); s[k] = v; localStorage.gmtest = JSON.stringify(s); };
   window.GM_registerMenuCommand = () => {};
   ```

   The injection lasts until the page is reloaded.

5. Export check without downloading anything: fetch an export URL, run `stripComments` on
   it with the restricted ids and compare the number of `comment-body-` rows before and after.

Record the Jira version (`ajs-version-number`) with the result.

## Manual checklist before a release

- [ ] Icon appears next to "Activity", does not overlap the title
- [ ] Grey with nothing hidden, blue with something hidden
- [ ] Default is public-only on a fresh profile
- [ ] Tick / untick works; Reset to default, Show all, Save as default work
- [ ] A newly posted comment is classified correctly (reload not needed)
- [ ] Switching the Activity tabs keeps the filter
- [ ] Word / Printable / XML export without restricted comments; unfiltered export when nothing is hidden
- [ ] No console errors
- [ ] Version, package.json and changelog agree (`npm test`)
