# static-deployment Specification

## Purpose

Lets us deploy the typing trainer as a set of plain static files to any static
web space, at any URL location, without running a server.

## Requirements

### Requirement: Self-contained static build output
The project SHALL provide a build command that produces a single output
directory containing an `index.html` entry page and all files the app needs
(scripts, styles, fonts, images, favicon, word lists, books, language models),
so that copying this directory to static web space is the complete deployment.

#### Scenario: Build produces a deployable directory
- **WHEN** the static build command is run on a clean checkout
- **THEN** it produces an output directory with an `index.html` at its top level
- **AND** every file referenced by the app at runtime is inside that directory

#### Scenario: Favicon is included
- **WHEN** the built `index.html` is opened in a browser
- **THEN** the browser shows the app's favicon, loaded from inside the output directory

#### Scenario: Upstream build is unaffected
- **WHEN** upstream's existing build and server are used
- **THEN** they behave exactly as before this change

### Requirement: Location-independent output
The static build SHALL work unchanged at any URL location (domain root, any
sub-folder depth, any host name) without rebuilding and without any
build-time base path. All references between files of the build SHALL be
relative to the location of the build itself.

#### Scenario: Served from the domain root
- **WHEN** the output directory is served as `https://example.com/`
- **THEN** the app loads and the practice page works

#### Scenario: Served from a nested sub-folder
- **WHEN** the same, unmodified output directory is served as `https://example.com/a/b/typing/`
- **THEN** the app loads and all its scripts, styles, fonts and data files are fetched from below `https://example.com/a/b/typing/`

### Requirement: Routing without server support
The static app SHALL keep the current page in the URL fragment (e.g.
`…/#/help`), so that every page, reload and bookmark works on static web
space without rewrite, redirect or fallback rules.

#### Scenario: Navigating between pages
- **WHEN** the user opens the help page from the navigation
- **THEN** the URL changes only in its fragment and the help page is shown

#### Scenario: Reloading a deep link
- **WHEN** the user reloads or bookmarks `…/typing/#/typing-test` and opens it again
- **THEN** the typing test page is shown, served by the same `index.html`

#### Scenario: Unknown page
- **WHEN** the user opens a fragment that matches no page
- **THEN** the practice page is shown

### Requirement: No server communication
The static app SHALL NOT send requests to any application server endpoint
(such as `/_/…` sync, account, profile or high-score endpoints) and SHALL NOT
open websocket connections. It only fetches its own static files.

#### Scenario: Practicing makes no server calls
- **WHEN** the user changes settings and completes lessons
- **THEN** the only network requests are for files inside the deployed directory

### Requirement: Data files load on common static hosts
The app's binary data files (language models) SHALL load when served with
the content type `application/octet-stream`, and the deployment
documentation SHALL state how to serve them with that content type on S3,
whose default for unknown file types the app rejects.

#### Scenario: Documented S3 upload
- **WHEN** the output is uploaded to S3 following the documented commands
- **THEN** the language model files are served as `application/octet-stream` and lessons are generated

#### Scenario: Misconfigured content type is detected
- **WHEN** the runtime check serves the language model files as `binary/octet-stream`
- **THEN** the check fails and reports the content type problem for the affected files

### Requirement: Not indexed by search engines
The static app SHALL ask search engines not to index it.

#### Scenario: Robots directive present
- **WHEN** the built `index.html` is inspected
- **THEN** it contains a robots `noindex` directive

### Requirement: Source version traceability
Each static build SHALL record the source commit it was built from, and the
build SHALL warn when that commit is not available on the public fork or the
working tree has uncommitted changes, since the deployed source must be
publicly available.

#### Scenario: Build from a pushed commit
- **WHEN** the static build is run on a clean checkout of a commit that exists on the fork
- **THEN** the build completes without a source warning and records that commit

#### Scenario: Build from an unpushed or modified checkout
- **WHEN** the static build is run on a commit not present on the fork, or with uncommitted changes
- **THEN** the build completes but prints a warning that the deployed source would not be publicly available

### Requirement: Static reference check
The project SHALL provide a check that inspects a built output directory
without running it and fails, naming the file, if an HTML or CSS file
references an app file by an absolute site path (e.g. `/assets/…`), if a
script contains an absolute asset path, or if a statically referenced file
(scripts, stylesheets, CSS `url()`s, favicon) is missing.

#### Scenario: Check passes for a correct build
- **WHEN** the static reference check is run against a fresh static build
- **THEN** it reports success

#### Scenario: Check detects an absolute asset path
- **WHEN** the output contains a reference to `/assets/…` in an HTML, CSS or script file
- **THEN** the check fails and names the offending file

### Requirement: Runtime location check
The project SHALL provide an automated check that serves a built output
directory from a nested sub-path on a local static file server, loads it in
a headless browser, exercises the app (practice lesson, page navigation,
reload of a deep link, UI language switch), and fails on any failed request,
any request outside the sub-path, or any request to an application server
endpoint.

#### Scenario: Runtime check passes for a correct build
- **WHEN** the runtime check is run against a fresh static build served at `/a/b/typing/`
- **THEN** it reports success and lists the pages it exercised

#### Scenario: Runtime check detects a request outside the sub-path
- **WHEN** the app requests any file outside `/a/b/typing/` or any `/_/…` endpoint during the check
- **THEN** the check fails and names the offending request
