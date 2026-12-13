# Library of typing texts: library/texts/*.md is the committed library,
# library/sources/ (git-ignored) holds the original downloads.
#
#   make fetch    download and verify the sources (library/sources.lock)
#   make texts    regenerate the generated files from library/texts
#   make check    fail if a generated file is out of date

.PHONY: fetch texts check readme

fetch:
	node library/scripts/fetch-sources.mjs

texts:
	npm run build-books -w @keybr/static-site

check:
	npm run check-books -w @keybr/static-site

readme:
	node library/scripts/readme.mjs
