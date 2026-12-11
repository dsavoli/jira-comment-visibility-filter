# Contributing

Issues and pull requests are welcome. Please keep the script dependency-free and in one file:
a userscript has to be installable from a single URL.

## Versioning (mandatory)

The project uses [Semantic Versioning](https://semver.org/). Tampermonkey only offers an
update when `@version` increases, so **every change to the userscript needs a new version**.

| Change | Bump | Example |
|---|---|---|
| Bug fix, selector fix after a Jira upgrade, wording | patch | 1.2.0 -> 1.2.1 |
| New feature, new export format, new setting, backwards compatible | minor | 1.2.0 -> 1.3.0 |
| Stored settings change shape, a feature is removed, a supported Jira generation is dropped | major | 1.2.0 -> 2.0.0 |

A change counts as a bump-worthy change when it alters `jira-comment-visibility-filter.user.js`.
Documentation, tests and CI only changes do not need one.

For every bump, in the same pull request:

1. `// @version` in `jira-comment-visibility-filter.user.js`
2. `"version"` in `package.json`
3. A new `## [x.y.z] - YYYY-MM-DD` section at the top of `CHANGELOG.md` (Added / Changed /
   Fixed / Removed), and its link at the bottom
4. `npm test`: `tests/meta.test.js` fails if the three disagree

After the pull request is merged, tag the merge commit `vX.Y.Z` and create a GitHub release
from the changelog section. The `release` skill in `.claude/skills/release/` runs the whole
checklist.

## Changing stored settings

The script stores `defaultVisible` (array of labels) and `knownLabels` (array) in the
userscript manager. Keep old values readable; if that is impossible, migrate on load and bump
the **major** version.

## Before you open a pull request

```powershell
npm test
npm run check
```

Then try it on a Jira page, or on the mock page (see [docs/TESTING.md](docs/TESTING.md)).
Describe the Jira version you tested on (the page's `ajs-version-number` meta tag) in the pull
request.

## Privacy

Do not put real issue keys, comment text, host names, user names, e-mail addresses or tokens
in issues, tests, fixtures or screenshots. Use `TEST-1`, `jira.example.com` and invented text.
