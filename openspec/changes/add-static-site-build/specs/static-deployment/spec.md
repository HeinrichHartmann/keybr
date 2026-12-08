# Spec Delta

## Purpose

Lets us deploy the typing trainer as a set of plain static files to any static
web space, at any URL location, without running a server.

## ADDED Requirements

### Requirement: Self-contained static build output
The project SHALL provide a build command that produces a single output
directory containing an `index.html` entry page and all files the app needs
(scripts, styles, fonts, images, word lists, books, language models), so that
copying this directory to static web space is the complete deployment.

#### Scenario: Build produces a deployable directory
- **WHEN** the static build command is run on a clean checkout
- **THEN** it produces an output directory with an `index.html` at its top level
- **AND** every file referenced by the app at runtime is inside that directory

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

#### Scenario: No absolute site paths in the output
- **WHEN** the output files are inspected
- **THEN** no file references app files by an absolute site path such as `/assets/…`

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

### Requirement: Verifiable location independence
The project SHALL provide a check that serves a built output directory from a
nested sub-path on a local static file server and fails if any file the app
requests is missing or outside that sub-path, or if the output contains
absolute site paths.

#### Scenario: Check passes for a correct build
- **WHEN** the check is run against a fresh static build
- **THEN** it reports success

#### Scenario: Check detects an absolute asset path
- **WHEN** the output contains a reference to `/assets/…`
- **THEN** the check fails and names the offending file
