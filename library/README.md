# Library

The texts of the typing library, one Markdown file per text in `texts/`
(front matter: `id`, `title`, `language`, `author`, `collection`, `source`,
optional `edition`, `numberedVerses`, `lineBreaks`, `cover`). A blank line
separates paragraphs, `# Heading` lines start chapters. With
`numberedVerses: true` every paragraph is one verse and starts with its
reference, for example `3. In ipso vita erat`.

All texts are public domain or original. The original sources are not part of
the repository: `make fetch` downloads them into `sources/` (git-ignored)
and checks them against `sources.lock`. `scripts/` holds the converters that
turn a source into a text, for example `books-gospels.mjs`.

    make fetch    # download the sources
    make texts    # regenerate the generated files from texts/
    make check    # fail if the generated files are out of date
    make readme   # regenerate this list

`make texts` and `make check` also lint the layout and print warnings, never
errors: every paragraph should fit a box of 10 lines of 80 characters. Prose
is word-wrapped to the box; a poem, song or gospel passage keeps its own lines.
To accept a long paragraph, write `<!-- lint: long -->` on the line above it.
The box is `lintBox` in `packages/static-site/scripts/texts.js`.

## Texts (73)

Id | Title | Author | Lang | Collection | Size | Source
--- | --- | --- | --- | --- | --- | ---
`de-matthew` | Das Evangelium nach Matthäus | Martin Luther (Lutherbibel 1912) | de | bible/new-testament | 132k | [source](https://ebible.org/Scriptures/deu1912_usfm.zip)
`de-mark` | Das Evangelium nach Markus | Martin Luther (Lutherbibel 1912) | de | bible/new-testament | 83k | [source](https://ebible.org/Scriptures/deu1912_usfm.zip)
`de-luke` | Das Evangelium nach Lukas | Martin Luther (Lutherbibel 1912) | de | bible/new-testament | 141k | [source](https://ebible.org/Scriptures/deu1912_usfm.zip)
`de-john` | Das Evangelium nach Johannes | Martin Luther (Lutherbibel 1912) | de | bible/new-testament | 105k | [source](https://ebible.org/Scriptures/deu1912_usfm.zip)
`de-psalms` | Die Psalmen | Lutherbibel 1912 | de | bible/old-testament | 228k | [source](https://ebible.org/Scriptures/deu1912_usfm.zip)
`de-alice-wonderland` | Alice’s Abenteuer im Wunderland | Lewis Carroll, Antonie Zimmermann | de | fiction | 147k | [source](https://www.gutenberg.org/ebooks/19778)
`de-goethe-heidenroeslein` | Heidenröslein | Johann Wolfgang von Goethe | de | poetry | 1k | [source](https://de.wikisource.org/wiki/Heidenröslein)
`de-goethe-gefunden` | Gefunden | Johann Wolfgang von Goethe | de | poetry | 0k | [source](https://de.wikisource.org/wiki/Gefunden)
`de-goethe-mailied` | Mailied (Erstdruck 1775 als Mayfest) | Johann Wolfgang von Goethe | de | poetry | 1k | [source](https://de.wikisource.org/wiki/Mayfest_(Johann_Wolfgang_von_Goethe))
`de-goethe-der-fischer` | Der Fischer | Johann Wolfgang von Goethe | de | poetry | 1k | [source](https://de.wikisource.org/wiki/Der_Fischer)
`de-goethe-wandrers-nachtlied` | Wandrers Nachtlied (Der du von dem Himmel bist) | Johann Wolfgang von Goethe | de | poetry | 0k | [source](https://de.wikisource.org/wiki/Wandrers_Nachtlied)
`de-goethe-ein-gleiches` | Ein Gleiches (Über allen Gipfeln) | Johann Wolfgang von Goethe | de | poetry | 0k | [source](https://de.wikisource.org/wiki/Ein_Gleiches)
`de-goethe-erlkoenig` | Erlkönig | Johann Wolfgang von Goethe | de | poetry | 1k | [source](https://de.wikisource.org/wiki/Erlkönig)
`de-goethe-der-zauberlehrling` | Der Zauberlehrling | Johann Wolfgang von Goethe | de | poetry | 2k | [source](https://de.wikisource.org/wiki/Der_Zauberlehrling_(1827))
`de-goethe-meeresstille` | Meeresstille | Johann Wolfgang von Goethe | de | poetry | 0k | [source](https://de.wikisource.org/wiki/Meeresstille_–_Glückliche_Fahrt)
`de-goethe-glueckliche-fahrt` | Glückliche Fahrt | Johann Wolfgang von Goethe | de | poetry | 0k | [source](https://de.wikisource.org/wiki/Meeresstille_–_Glückliche_Fahrt)
`de-goethe-der-koenig-in-thule` | Der König in Thule | Johann Wolfgang von Goethe | de | poetry | 1k | [source](https://de.wikisource.org/wiki/Allgemeines_Deutsches_Kommersbuch:217)
`de-goethe-gedichte` | Gedichte | Johann Wolfgang von Goethe | de | poetry | 0k | 
`de-song-o-du-froehliche` | O du fröhliche | Johannes Daniel Falk, Heinrich Holzschuher | de | songs/christmas | 0k | [source](https://de.wikipedia.org/wiki/O_du_fr%C3%B6hliche (heutige Textfassung))
`de-song-stille-nacht` | Stille Nacht, heilige Nacht | Joseph Mohr | de | songs/christmas | 1k | [source](https://de.wikipedia.org/wiki/Stille_Nacht,_heilige_Nacht (heutige Textfassung, drei Strophen))
`de-song-morgen-kinder` | Morgen, Kinder, wird's was geben | Karl Friedrich Splittegarb | de | songs/christmas | 1k | [source](https://de.wikisource.org/wiki/Morgen,_Kinder,_wird%E2%80%99s_was_geben)
`de-song-leise-rieselt-der-schnee` | Leise rieselt der Schnee | Eduard Ebel | de | songs/christmas | 0k | [source](https://de.wikisource.org/wiki/Weihnachtsgru%C3%9F)
`de-song-es-ist-ein-ros-entsprungen` | Es ist ein Ros entsprungen | Friedrich Layriz (Textfassung von 1844), 16. Jahrhundert | de | songs/christmas | 1k | [source](https://de.wikipedia.org/wiki/Es_ist_ein_Ros_entsprungen)
`de-weihnachtslieder` | Weihnachtslieder | Joseph Mohr, Johannes Daniel Falk u. a. | de | songs/christmas | 0k | 
`en-matthew` | The Gospel According to Matthew | World English Bible | en | bible/new-testament | 125k | [source](https://ebible.org/Scriptures/eng-web_usfm.zip)
`en-mark` | The Gospel According to Mark | World English Bible | en | bible/new-testament | 78k | [source](https://ebible.org/Scriptures/eng-web_usfm.zip)
`en-luke` | The Gospel According to Luke | World English Bible | en | bible/new-testament | 133k | [source](https://ebible.org/Scriptures/eng-web_usfm.zip)
`en-john` | The Gospel According to John | World English Bible | en | bible/new-testament | 100k | [source](https://ebible.org/Scriptures/eng-web_usfm.zip)
`en-psalms` | The Psalms | World English Bible Classic | en | bible/old-testament | 227k | [source](https://ebible.org/Scriptures/eng-web_usfm.zip)
`en-alice-wonderland` | Alice’s Adventures in Wonderland | Lewis Carroll | en | fiction | 142k | [source](https://www.gutenberg.org/ebooks/11)
`en-call-wild` | The Call of the Wild | Jack London | en | fiction | 175k | [source](https://www.gutenberg.org/ebooks/215)
`en-jekyll-hyde` | The Strange Case Of Dr. Jekyll And Mr. Hyde | Robert Louis Stevenson | en | fiction | 138k | [source](https://www.gutenberg.org/ebooks/43)
`en-looking-glass` | Through the Looking-Glass | Lewis Carroll | en | fiction | 159k | [source](https://www.gutenberg.org/ebooks/12)
`en-peter-pan` | Peter Pan | J. M. Barrie | en | fiction | 254k | [source](https://www.gutenberg.org/ebooks/16)
`en-treasure-island` | Treasure Island | Robert Louis Stevenson | en | fiction | 360k | [source](https://www.gutenberg.org/ebooks/120)
`en-wind-in-the-willows` | The Wind in the Willows | Kenneth Grahame | en | fiction | 325k | [source](https://www.gutenberg.org/ebooks/289)
`en-wizard-of-oz` | The Wonderful Wizard of Oz | L. Frank Baum | en | fiction | 205k | [source](https://www.gutenberg.org/ebooks/55)
`en-blake-a-poison-tree` | A Poison Tree | William Blake | en | poetry | 1k | [source](https://www.gutenberg.org/ebooks/1934)
`en-blake-the-lamb` | The Lamb | William Blake | en | poetry | 1k | [source](https://www.gutenberg.org/ebooks/1934)
`en-blake-the-tiger` | The Tiger | William Blake | en | poetry | 1k | [source](https://www.gutenberg.org/ebooks/1934)
`en-burns-a-red-red-rose` | A Red, Red Rose | Robert Burns | en | poetry | 1k | [source](https://www.gutenberg.org/ebooks/19221)
`en-keats-ode-to-autumn` | Ode to Autumn | John Keats | en | poetry | 1k | [source](https://www.gutenberg.org/ebooks/19221)
`en-shakespeare-sonnet-18` | Sonnet 18: Shall I compare thee to a summer’s day? | William Shakespeare | en | poetry | 1k | [source](https://www.gutenberg.org/ebooks/1041)
`en-shakespeare-sonnet-30` | Sonnet 30: When to the sessions of sweet silent thought | William Shakespeare | en | poetry | 1k | [source](https://www.gutenberg.org/ebooks/1041)
`en-shakespeare-sonnet-73` | Sonnet 73: That time of year thou mayst in me behold | William Shakespeare | en | poetry | 1k | [source](https://www.gutenberg.org/ebooks/1041)
`en-shelley-ozymandias` | Ozymandias of Egypt | Percy Bysshe Shelley | en | poetry | 1k | [source](https://www.gutenberg.org/ebooks/19221)
`en-stevenson-at-the-sea-side` | At the Sea-Side | Robert Louis Stevenson | en | poetry | 0k | [source](https://www.gutenberg.org/ebooks/25609)
`en-stevenson-rain` | Rain | Robert Louis Stevenson | en | poetry | 0k | [source](https://www.gutenberg.org/ebooks/25609)
`en-stevenson-the-swing` | The Swing | Robert Louis Stevenson | en | poetry | 0k | [source](https://www.gutenberg.org/ebooks/25609)
`en-wordsworth-the-daffodils` | The Daffodils | William Wordsworth | en | poetry | 1k | [source](https://www.gutenberg.org/ebooks/19221)
`en-dhammapada` | The Dhammapada | F. Max Müller (translator) | en | wisdom | 65k | [source](https://www.gutenberg.org/ebooks/2017)
`en-gospel-of-buddha` | The Gospel of Buddha | Paul Carus | en | wisdom | 377k | [source](https://www.gutenberg.org/ebooks/35895)
`en-meditations` | Meditations | Marcus Aurelius, Meric Casaubon (translator) | en | wisdom | 313k | [source](https://www.gutenberg.org/ebooks/2680)
`en-tao-te-ching` | Tao Te Ching | Lao Tzu, James Legge (translator) | en | wisdom | 58k | [source](https://www.gutenberg.org/ebooks/216)
`es-marianela` | Marianela | Benito Pérez Galdós | es | fiction | 290k | [source](https://www.gutenberg.org/ebooks/17340)
`fr-alice-wonderland` | Aventures D’Alice Au Pays Des Merveilles | Lewis Carroll, Henri Bué | fr | fiction | 150k | [source](https://www.gutenberg.org/ebooks/55456)
`la-vulgate-iohannes` | Evangelium secundum Iohannem | Vulgata Clementina (1598) | la | bible/new-testament | 90k | [source](https://ebible.org/Scriptures/latVUC_usfm.zip)
`la-vulgate-lucas` | Evangelium secundum Lucam | Vulgata Clementina (1598) | la | bible/new-testament | 121k | [source](https://ebible.org/Scriptures/latVUC_usfm.zip)
`la-vulgate-marcus` | Evangelium secundum Marcum | Vulgata Clementina (1598) | la | bible/new-testament | 70k | [source](https://ebible.org/Scriptures/latVUC_usfm.zip)
`la-vulgate-matthaeus` | Evangelium secundum Matthaeum | Vulgata Clementina (1598) | la | bible/new-testament | 112k | [source](https://ebible.org/Scriptures/latVUC_usfm.zip)
`la-psalms` | Liber Psalmorum | Vulgata Clementina (1598) | la | bible/old-testament | 209k | [source](https://ebible.org/Scriptures/latVUC_usfm.zip)
`la-caesar-de-bello-civili` | De bello civili | Gaius Iulius Caesar | la | classics | 239k | [source](https://www.thelatinlibrary.com/caesar/civil.html)
`la-caesar-de-bello-gallico` | De bello Gallico | Gaius Iulius Caesar | la | classics | 377k | [source](https://www.gutenberg.org/ebooks/218)
`la-cicero-de-amicitia` | De amicitia | Marcus Tullius Cicero | la | classics | 63k | [source](https://www.thelatinlibrary.com/cicero/amic.shtml)
`la-cicero-de-senectute` | De senectute | Marcus Tullius Cicero | la | classics | 57k | [source](https://www.thelatinlibrary.com/cicero/senectute.shtml)
`la-horace-carmina` | Carmina (Odes) | Quintus Horatius Flaccus | la | classics | 95k | [source](https://www.thelatinlibrary.com/horace/carm1.shtml)
`la-ovid-metamorphoses` | Metamorphoses | Publius Ovidius Naso | la | classics | 543k | [source](http://www.thelatinlibrary.com/ovid/ovid.met1.shtml)
`la-sallust-bellum-catilinae` | Bellum Catilinae | Gaius Sallustius Crispus | la | classics | 76k | [source](https://www.thelatinlibrary.com/sall.1.html)
`la-seneca-de-brevitate-vitae` | De brevitate vitae | Lucius Annaeus Seneca | la | classics | 43k | [source](https://www.thelatinlibrary.com/sen/sen.brevita.shtml)
`la-seneca-epistulae-morales` | Epistulae morales (Books I-IV) | Lucius Annaeus Seneca | la | classics | 160k | [source](https://www.thelatinlibrary.com/sen.html)
`la-tacitus-germania` | Germania | Publius Cornelius Tacitus | la | classics | 40k | [source](https://www.thelatinlibrary.com/tacitus/tac.ger.shtml)
`la-vergil-aeneis` | Aeneis | Publius Vergilius Maro | la | classics | 433k | [source](https://www.thelatinlibrary.com/verg.html)
`la-newton-principia` | Principia mathematica (selections) | Isaac Newton | la | science | 14k | [source](https://www.thelatinlibrary.com/newton.html)
