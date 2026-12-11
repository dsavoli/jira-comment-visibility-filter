# Changelog

All notable changes are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/). The newest entry must match `@version` in the
userscript and `version` in `package.json` (a test checks this).

## [1.2.1] - 2026-12-11

### Changed
- `github.com` and `raw.githubusercontent.com` are excluded: this repository's own URL contains
  "jira" and the script was loaded there for nothing.
- No console message on pages that are not Jira Server / Data Center; only the
  `active on …` line on real Jira pages remains.

## [1.2.0] - 2026-12-11

First public release. The versions below were developed privately and are listed so the
history makes sense.

### Added
- The panel lists **every** role and group a user can pick when commenting, not only the ones
  already used on comments. They come from Jira's own comment-visibility list
  (`select#commentLevel`), with a REST fallback (`/myself?expand=groups` and the project's
  roles). Restrictions used on the open issue are listed first; the rest sit in a collapsible,
  searchable, scrollable "Other available restrictions" section (instances can have hundreds
  of groups).
- Console diagnostics (`[jira-comment-filter] active on …`) to see whether the userscript
  manager loaded the script.
- Auto-update metadata (`@updateURL`, `@downloadURL`, `@homepageURL`, `@supportURL`,
  `@license`, `@author`).
- Unit tests for the export filter, a version-consistency test, a mock Jira page for manual
  testing, CI, documentation and Claude Code project files.

### Changed
- `@include` is now four plain globs instead of a regular expression (Tampermonkey lint:
  `avoid-regexp-include`): `http(s)://*jira*/*` for "jira" in the host and `http(s)://*/*jira*`
  for "jira" in the path. A single `https://*jira*` is read as a host pattern by Tampermonkey
  and did not match `https://host.example.com/jira/browse/KEY-1`.

## [1.1.0] - 2026-12-11

### Added
- Word, Printable and XML exports honour the filter: hidden comments are cut out of the file.

### Changed
- The filter icon only changes colour (blue = something is hidden, grey = nothing hidden);
  the "N hidden" counter is gone.
- The script no longer has any site built in. It runs on URLs containing `jira` and checks
  the `application-name` meta tag to make sure the page is Jira Server / Data Center.
- The icon is floated right in the Activity header: the header title overflows its own
  `<h3>`, so placing the icon beside it overlapped the text.

### Removed
- The custom list of Jira URLs and its settings dialog (Tampermonkey's *User includes* does
  the same job natively).

## [1.0.0] - 2026-12-11

### Added
- Filter icon and panel in the Activity header with one checkbox per restriction.
- Public-only default, configurable with **Save as default**.
- Comment visibility read from the Jira REST API and matched to `#comment-<id>` blocks.

[1.2.1]: https://github.com/dsavoli/jira-comment-visibility-filter/releases/tag/v1.2.1
[1.2.0]: https://github.com/dsavoli/jira-comment-visibility-filter/releases/tag/v1.2.0
