import { Language } from "@keybr/keyboard";
import { Enum, type EnumItem } from "@keybr/lang";
import { libraryCovers, libraryEntries } from "./library.generated.ts";
import { type LibraryEntry } from "./library.ts";

// The title, author, language and cover of every book come from the generated
// library catalog, see `packages/static-site/texts`. The constants below only
// name the books that existed before the catalog; every other book of the
// catalog is added to `Book.ALL` automatically.
export class Book implements EnumItem {
  static readonly EN_ALICE_WONDERLAND = Book.#fromLibrary(
    "en-alice-wonderland",
  );
  static readonly EN_JEKYLL_HYDE = Book.#fromLibrary("en-jekyll-hyde");
  static readonly EN_CALL_WILD = Book.#fromLibrary("en-call-wild");
  static readonly EN_DHAMMAPADA = Book.#fromLibrary("en-dhammapada");
  static readonly EN_WIZARD_OF_OZ = Book.#fromLibrary("en-wizard-of-oz");
  static readonly EN_PETER_PAN = Book.#fromLibrary("en-peter-pan");
  static readonly EN_WIND_IN_THE_WILLOWS = Book.#fromLibrary(
    "en-wind-in-the-willows",
  );
  static readonly EN_LOOKING_GLASS = Book.#fromLibrary("en-looking-glass");
  static readonly EN_TREASURE_ISLAND = Book.#fromLibrary("en-treasure-island");
  static readonly EN_GOSPEL_OF_BUDDHA = Book.#fromLibrary(
    "en-gospel-of-buddha",
  );
  static readonly EN_TAO_TE_CHING = Book.#fromLibrary("en-tao-te-ching");
  static readonly EN_MEDITATIONS = Book.#fromLibrary("en-meditations");
  static readonly EN_MATTHEW = Book.#fromLibrary("en-matthew");
  static readonly EN_MARK = Book.#fromLibrary("en-mark");
  static readonly EN_LUKE = Book.#fromLibrary("en-luke");
  static readonly EN_JOHN = Book.#fromLibrary("en-john");
  static readonly DE_MATTHEW = Book.#fromLibrary("de-matthew");
  static readonly DE_MARK = Book.#fromLibrary("de-mark");
  static readonly DE_LUKE = Book.#fromLibrary("de-luke");
  static readonly DE_JOHN = Book.#fromLibrary("de-john");
  static readonly ES_MARIANELA = Book.#fromLibrary("es-marianela");
  static readonly DE_ALICE_WONDERLAND = Book.#fromLibrary(
    "de-alice-wonderland",
  );
  static readonly FR_ALICE_WONDERLAND = Book.#fromLibrary(
    "fr-alice-wonderland",
  );

  // Fork: see docs/fork.md.
  static readonly DE_WEIHNACHTSLIEDER = Book.#fromLibrary(
    "de-weihnachtslieder",
  );
  static readonly DE_GOETHE_GEDICHTE = Book.#fromLibrary("de-goethe-gedichte");

  // The order of the books before the catalog, new books follow it.
  static readonly #named: readonly Book[] = [
    Book.EN_ALICE_WONDERLAND,
    Book.EN_JEKYLL_HYDE,
    Book.EN_CALL_WILD,
    Book.EN_DHAMMAPADA,
    Book.EN_WIZARD_OF_OZ,
    Book.EN_PETER_PAN,
    Book.EN_WIND_IN_THE_WILLOWS,
    Book.EN_LOOKING_GLASS,
    Book.EN_TREASURE_ISLAND,
    Book.EN_GOSPEL_OF_BUDDHA,
    Book.EN_TAO_TE_CHING,
    Book.EN_MEDITATIONS,
    Book.ES_MARIANELA,
    Book.DE_ALICE_WONDERLAND,
    Book.FR_ALICE_WONDERLAND,
    Book.DE_WEIHNACHTSLIEDER,
    Book.DE_GOETHE_GEDICHTE,
    Book.EN_MATTHEW,
    Book.EN_MARK,
    Book.EN_LUKE,
    Book.EN_JOHN,
    Book.DE_MATTHEW,
    Book.DE_MARK,
    Book.DE_LUKE,
    Book.DE_JOHN,
  ];

  static readonly ALL = new Enum<Book>(
    ...Book.#named,
    ...libraryEntries
      .filter(({ id }) => !Book.#named.some((book) => book.id === id))
      .map(({ id }) => Book.#fromLibrary(id)),
  );

  static #fromLibrary(id: string): Book {
    const entry = libraryEntries.find((entry) => entry.id === id);
    const coverImage = libraryCovers[id];
    if (entry == null || coverImage == null) {
      throw new Error(`Unknown library entry "${id}"`);
    }
    return new Book(
      entry.id,
      Language.ALL.get(entry.language),
      entry.title,
      entry.author,
      coverImage,
      entry.collection.split("/")[0] === "poetry",
      entry,
    );
  }

  private constructor(
    readonly id: string,
    readonly language: Language,
    readonly title: string,
    readonly author: string,
    readonly coverImage: string,
    readonly isPoetry: boolean,
    readonly entry: LibraryEntry,
  ) {
    Object.freeze(this);
  }

  toString() {
    return this.id;
  }

  get onePassageAtATime() {
    return (
      this.isPoetry ||
      this.entry.verseRefs != null ||
      this.entry.lineBreaks === "preserve"
    );
  }

  get preserveLines() {
    return this.entry.lineBreaks != null
      ? this.entry.lineBreaks === "preserve"
      : this.isPoetry;
  }

  toJSON() {
    return this.id;
  }
}
