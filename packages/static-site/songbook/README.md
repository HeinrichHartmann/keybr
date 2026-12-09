# Weihnachtslieder (songbook)

Source texts of the book "Weihnachtslieder" in the book picker. Each file is
one song, shown as one chapter. `node scripts/build-books.js` turns the
files into `packages/keybr-content-books/lib/data/de-weihnachtslieder.json`
(commit the result; `--check` verifies it is up to date). The Goethe poems in
`../goethe/` use the same format and script.

## File format

```
Titel: Name of the song
Text: Author (years), year of the text
Quelle: URL of the source of the text

First stanza, all its lines.

Second stanza.
```

The files are read in the order of their numeric prefix. A stanza becomes one
paragraph of the book, its lines are joined by spaces.

## Texts

Only public-domain texts are bundled (authors who died more than 70 years ago),
in modern spelling and in the version that is sung today. The sources are
recorded in the header of every file.

| File                                | Author (died)                   | Source     |
| ----------------------------------- | ------------------------------- | ---------- |
| `01-o-du-froehliche.txt`            | Falk (1826), Holzschuher (1847) | Wikipedia  |
| `02-stille-nacht.txt`               | Mohr (1848)                     | Wikipedia  |
| `03-morgen-kinder.txt`              | Splittegarb (1802)              | Wikisource |
| `04-leise-rieselt-der-schnee.txt`   | Ebel (1905)                     | Wikisource |
| `05-es-ist-ein-ros-entsprungen.txt` | unknown (1599), Layriz (1859)   | Wikipedia  |

## Adding a song

Add a file `NN-name.txt` in the format above and run the build script (`npm run build-books -w @keybr/static-site`). A song
that is still under copyright (the author died less than 70 years ago, for
example Maria Ferschl, "Wir sagen euch an den lieben Advent", text 1954, †1982)
must not be added without permission of the rights holder; this repository and
the deployed site are public.
