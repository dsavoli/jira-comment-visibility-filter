---
name: release
description: Cut a new version of the Jira comment visibility filter: choose the semver bump, update @version, package.json and CHANGELOG.md together, run the tests, commit, tag vX.Y.Z and prepare the GitHub release notes. Use when the user says "release", "new version", "bump the version", or after a change to the userscript is finished.
---

# Release procedure

Tampermonkey only updates a script when `@version` increases, so every change to
`jira-comment-visibility-filter.user.js` is a release. Docs / tests / CI only changes are not.

**Nothing is pushed, tagged or published without the user's explicit yes.** Prepare, show,
ask, then act.

## 1. Decide the bump

`git log --oneline <last tag>..HEAD` and `git diff <last tag> -- jira-comment-visibility-filter.user.js`.

- **patch**: bug fix, selector / include fix, wording, no new behaviour
- **minor**: new backwards-compatible feature (new export format, new setting)
- **major**: stored settings (`defaultVisible`, `knownLabels`) change shape, a feature is
  removed, a Jira generation is dropped

Say which and why in one line.

## 2. Change the three places

1. `// @version x.y.z` in `jira-comment-visibility-filter.user.js`
2. `"version": "x.y.z"` in `package.json`
3. `CHANGELOG.md`: new section on top, `## [x.y.z] - YYYY-MM-DD`, with `### Added / Changed /
   Fixed / Removed` (only the ones that apply), written for a user, not a developer. Add the
   link line at the bottom
   (`[x.y.z]: https://github.com/dsavoli/jira-comment-visibility-filter/releases/tag/vx.y.z`).

## 3. Verify

```powershell
npm test
npm run check
```

`tests/meta.test.js` fails if the three versions disagree. Run the privacy scan of the
`release-checker` agent (or delegate the whole audit to it) and fix findings first.

## 4. Commit

One commit: `Release x.y.z`, with the changelog entry as the body. Use the noreply identity of
the clone (`git config user.email` must not be a work address).

## 5. Tag and publish (only after the user's yes)

```powershell
git tag -a vx.y.z -m "x.y.z"
git push origin main
git push origin vx.y.z
```

CI checks that the tag equals `@version`. Then create the GitHub release from the changelog
section (UI, or `gh release create vx.y.z --notes-file <section>`; if `gh` is missing, give the
user the notes text and the URL
`https://github.com/dsavoli/jira-comment-visibility-filter/releases/new?tag=vx.y.z`).

## 6. After

Installed copies pick the update up at Tampermonkey's next update check (or via *Check for
userscript updates*). Tell the user which `@version` they should then see.
