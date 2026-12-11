# Architecture

Everything lives in one file, `jira-comment-visibility-filter.user.js`, wrapped in a single
IIFE. A userscript must be installable from one URL, so there is no build step and no
dependency.

## Flow

```
page load (URL contains "jira")
  |
  +-- guard: <meta name="application-name" content="JIRA">?  no -> return
  |
  +-- MutationObserver on document.body  --(250 ms debounce)-->  ensureButton() + apply()
        |
        apply():
          issueKey()            #key-val[data-issue-key] > meta ajs-issue-key > /browse/KEY in URL
          new issue?            visible = saved default
          loadComments(key)     GET <ctx>/rest/api/2/issue/<key>/comment?maxResults=1000
                                -> cache[key].map = { commentId: label }
          unknown id on page?   refetch once (at most every 5 s): a comment was just added
          for each .activity-comment[id^=comment-]:
                                toggle class .jcf-hidden when its label is not in `visible`
          updateButton(hidden)  blue when hidden > 0, grey otherwise
```

## Labels

`label(comment)` turns the API `visibility` object into the string used everywhere:

| API | Label |
|---|---|
| no `visibility` | `public` |
| `{type:"role", value:"Developers"}` | `Role: Developers` |
| `{type:"group", value:"staff"}` | `Group: staff` |

`public` is the internal key; the panel shows it as "Public".

## Which restrictions the panel lists

1. `public` (always).
2. **On this issue:** labels from the comment API of the open issue.
3. **Other available restrictions** (collapsed `<details>`, search box, scrollable list):
   `available` (see below), `knownLabels` (everything ever seen), the saved default and the
   current selection.

`available` comes from `loadAvailable(key)`, called when the panel opens:

- primary: `select#commentLevel` in the page (Jira's comment-visibility list; optgroups
  "Project Roles" and "Groups"). Option `role:<id>` -> `Role: <option text>` (the text is the
  role name, which is also what the comment API returns as `visibility.value`); option
  `group:<name>` -> `Group: <name>`; the empty option is "All Users" and is skipped.
- fallback, once per issue, when the select is not in the page:
  `GET <ctx>/rest/api/2/myself?expand=groups` (groups of the current user) and
  `GET <ctx>/rest/api/2/project/<PROJECT>/role` (role names).

Instances can have hundreds of groups, hence the collapsed, searchable section.

## State

| Where | What | Lifetime |
|---|---|---|
| `GM_setValue('defaultVisible')` | array of labels shown by default, factory `["public"]` | permanent |
| `GM_setValue('knownLabels')` | every non-public label ever seen, so the panel can list restrictions that are not on the current issue | permanent |
| `visible` (variable) | the working selection of the open issue | until the issue changes |
| `cache` (variable) | `issueKey -> { map, fetchedAt }` | until page reload |

A label that is not in `defaultVisible` is hidden. A restriction never seen before is
therefore hidden by default, which is the safe direction.

## UI

- `#jcf-btn`: the funnel button. It is appended to `#activitymodule .mod-header` and floated
  right. The header's own title (`h3.toggle-header`) is 5 px wide with overflowing content,
  so inserting next to it overlaps the text.
- `#jcf-panel`: absolutely positioned under the button, rendered on demand by `renderPanel()`.
- `.jcf-hidden { display: none !important }`: the only thing done to a hidden comment.
- Colour: `#jcf-btn` grey, `#jcf-btn.jcf-active` blue.

## Export filtering

A capturing `click` listener on `document` watches `a[href*="/si/jira.issueviews:issue-"]`.

```
click on export link  ->  kind = word|html|xml, key = issue key from the href
  no cached comments for key, or nothing hidden   -> do nothing (normal download)
  otherwise  preventDefault, fetch(a.href), stripComments(text, kind, hiddenIds)
             word / xml -> Blob + <a download=file>.click()
             html       -> Blob URL in a new tab
  on any error -> alert + fall back to the unfiltered export
```

`stripComments` is a pure function (tested in `tests/export-filter.test.js`):

- word / html: remove `<tr id="comment-header-ID">…</tr>` and `<tr id="comment-body-ID">…</tr>`
- xml: remove `<comment id="ID" …>…</comment>`

Matching includes the closing quote of the id (`ID"`), so id `102` never matches `1020`.

## Avoiding mutation loops

The observer watches the whole body, and the script itself changes the DOM. Three rules keep
it from re-triggering itself:

1. Mutations whose target is inside `#jcf-btn` / `#jcf-panel` are ignored.
2. Class toggles with an unchanged value do not mutate the DOM.
3. `updateButton` only toggles a class (no text changes).

## Decisions

- **REST API instead of scraping the lock icon.** The page markup for restricted comments
  differs between Jira versions; the API field is stable.
- **No URL list in the script.** Four `@include` globs (`http(s)://*jira*/*` for the host,
  `http(s)://*/*jira*` for the path) plus the Jira meta guard cover almost every instance;
  the rest is Tampermonkey's own *User includes*. Both forms are needed: Tampermonkey reads
  `https://*jira*` as a host pattern, so "jira" in the path alone did not match.
- **Globs, not a regex, in `@include`.** Regex includes are slower, trip the Tampermonkey
  lint rule `avoid-regexp-include`, and flagged regexes (`/…/i`) were not reliable.
- **String edits for exports, not a DOM parser.** The Word export is HTML with Office
  namespaces; parsing and re-serialising it would rewrite the document. Removing exact row
  ranges leaves everything else byte-identical.
