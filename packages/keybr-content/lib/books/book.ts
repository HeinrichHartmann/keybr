import { Language } from "@keybr/keyboard";
import { Enum, type EnumItem } from "@keybr/lang";
import coverImageDeGoetheGedichte from "../../assets/cover-image-de-goethe-gedichte.jpg";
import coverImageDeJohn from "../../assets/cover-image-de-john.jpg";
import coverImageDeLuke from "../../assets/cover-image-de-luke.jpg";
import coverImageDeMark from "../../assets/cover-image-de-mark.jpg";
import coverImageDeMatthew from "../../assets/cover-image-de-matthew.jpg";
import coverImageDeWeihnachtslieder from "../../assets/cover-image-de-weihnachtslieder.jpg";
import coverImageEnAliceWonderland from "../../assets/cover-image-en-alice-wonderland.jpg";
import coverImageEnCallWild from "../../assets/cover-image-en-call-wild.jpg";
import coverImageEnDhammapada from "../../assets/cover-image-en-dhammapada.jpg";
import coverImageEnGospelOfBuddha from "../../assets/cover-image-en-gospel-of-buddha.jpg";
import coverImageEnJekyllHyde from "../../assets/cover-image-en-jekyll-hyde.jpg";
import coverImageEnJohn from "../../assets/cover-image-en-john.jpg";
import coverImageEnLookingGlass from "../../assets/cover-image-en-looking-glass.jpg";
import coverImageEnLuke from "../../assets/cover-image-en-luke.jpg";
import coverImageEnMark from "../../assets/cover-image-en-mark.jpg";
import coverImageEnMatthew from "../../assets/cover-image-en-matthew.jpg";
import coverImageEnMeditations from "../../assets/cover-image-en-meditations.jpg";
import coverImageEnPeterPan from "../../assets/cover-image-en-peter-pan.jpg";
import coverImageEnTaoTeChing from "../../assets/cover-image-en-tao-te-ching.jpg";
import coverImageEnTreasureIsland from "../../assets/cover-image-en-treasure-island.jpg";
import coverImageEnWindInTheWillows from "../../assets/cover-image-en-wind-in-the-willows.jpg";
import coverImageEnWizardOfOz from "../../assets/cover-image-en-wizard-of-oz.jpg";
import coverImageEsMarianela from "../../assets/cover-image-es-marianela.jpg";
import coverImageFrAliceWonderland from "../../assets/cover-image-fr-alice-wonderland.jpg";

export class Book implements EnumItem {
  static readonly EN_ALICE_WONDERLAND = new Book(
    /* id= */ "en-alice-wonderland",
    /* language= */ Language.EN,
    /* title= */ "Alice’s Adventures in Wonderland",
    /* author= */ "Lewis Carroll",
    /* coverImage= */ coverImageEnAliceWonderland,
  );
  static readonly EN_JEKYLL_HYDE = new Book(
    /* id= */ "en-jekyll-hyde",
    /* language= */ Language.EN,
    /* title= */ "The Strange Case Of Dr. Jekyll And Mr. Hyde",
    /* author= */ "Robert Louis Stevenson",
    /* coverImage= */ coverImageEnJekyllHyde,
  );
  static readonly EN_CALL_WILD = new Book(
    /* id= */ "en-call-wild",
    /* language= */ Language.EN,
    /* title= */ "The Call of the Wild",
    /* author= */ "Jack London",
    /* coverImage= */ coverImageEnCallWild,
  );
  static readonly EN_DHAMMAPADA = new Book(
    /* id= */ "en-dhammapada",
    /* language= */ Language.EN,
    /* title= */ "The Dhammapada",
    /* author= */ "F. Max Müller (translator)",
    /* coverImage= */ coverImageEnDhammapada,
  );
  static readonly EN_WIZARD_OF_OZ = new Book(
    /* id= */ "en-wizard-of-oz",
    /* language= */ Language.EN,
    /* title= */ "The Wonderful Wizard of Oz",
    /* author= */ "L. Frank Baum",
    /* coverImage= */ coverImageEnWizardOfOz,
  );
  static readonly EN_PETER_PAN = new Book(
    /* id= */ "en-peter-pan",
    /* language= */ Language.EN,
    /* title= */ "Peter Pan",
    /* author= */ "J. M. Barrie",
    /* coverImage= */ coverImageEnPeterPan,
  );
  static readonly EN_WIND_IN_THE_WILLOWS = new Book(
    /* id= */ "en-wind-in-the-willows",
    /* language= */ Language.EN,
    /* title= */ "The Wind in the Willows",
    /* author= */ "Kenneth Grahame",
    /* coverImage= */ coverImageEnWindInTheWillows,
  );
  static readonly EN_LOOKING_GLASS = new Book(
    /* id= */ "en-looking-glass",
    /* language= */ Language.EN,
    /* title= */ "Through the Looking-Glass",
    /* author= */ "Lewis Carroll",
    /* coverImage= */ coverImageEnLookingGlass,
  );
  static readonly EN_TREASURE_ISLAND = new Book(
    /* id= */ "en-treasure-island",
    /* language= */ Language.EN,
    /* title= */ "Treasure Island",
    /* author= */ "Robert Louis Stevenson",
    /* coverImage= */ coverImageEnTreasureIsland,
  );
  static readonly EN_GOSPEL_OF_BUDDHA = new Book(
    /* id= */ "en-gospel-of-buddha",
    /* language= */ Language.EN,
    /* title= */ "The Gospel of Buddha",
    /* author= */ "Paul Carus",
    /* coverImage= */ coverImageEnGospelOfBuddha,
  );
  static readonly EN_TAO_TE_CHING = new Book(
    /* id= */ "en-tao-te-ching",
    /* language= */ Language.EN,
    /* title= */ "Tao Te Ching",
    /* author= */ "Lao Tzu, James Legge (translator)",
    /* coverImage= */ coverImageEnTaoTeChing,
  );
  static readonly EN_MEDITATIONS = new Book(
    /* id= */ "en-meditations",
    /* language= */ Language.EN,
    /* title= */ "Meditations",
    /* author= */ "Marcus Aurelius, Meric Casaubon (translator)",
    /* coverImage= */ coverImageEnMeditations,
  );
  static readonly EN_MATTHEW = new Book(
    /* id= */ "en-matthew",
    /* language= */ Language.EN,
    /* title= */ "The Gospel According to Matthew",
    /* author= */ "World English Bible",
    /* coverImage= */ coverImageEnMatthew,
  );
  static readonly EN_MARK = new Book(
    /* id= */ "en-mark",
    /* language= */ Language.EN,
    /* title= */ "The Gospel According to Mark",
    /* author= */ "World English Bible",
    /* coverImage= */ coverImageEnMark,
  );
  static readonly EN_LUKE = new Book(
    /* id= */ "en-luke",
    /* language= */ Language.EN,
    /* title= */ "The Gospel According to Luke",
    /* author= */ "World English Bible",
    /* coverImage= */ coverImageEnLuke,
  );
  static readonly EN_JOHN = new Book(
    /* id= */ "en-john",
    /* language= */ Language.EN,
    /* title= */ "The Gospel According to John",
    /* author= */ "World English Bible",
    /* coverImage= */ coverImageEnJohn,
  );
  static readonly DE_MATTHEW = new Book(
    /* id= */ "de-matthew",
    /* language= */ Language.DE,
    /* title= */ "Das Evangelium nach Matthäus",
    /* author= */ "Martin Luther (Lutherbibel 1912)",
    /* coverImage= */ coverImageDeMatthew,
  );
  static readonly DE_MARK = new Book(
    /* id= */ "de-mark",
    /* language= */ Language.DE,
    /* title= */ "Das Evangelium nach Markus",
    /* author= */ "Martin Luther (Lutherbibel 1912)",
    /* coverImage= */ coverImageDeMark,
  );
  static readonly DE_LUKE = new Book(
    /* id= */ "de-luke",
    /* language= */ Language.DE,
    /* title= */ "Das Evangelium nach Lukas",
    /* author= */ "Martin Luther (Lutherbibel 1912)",
    /* coverImage= */ coverImageDeLuke,
  );
  static readonly DE_JOHN = new Book(
    /* id= */ "de-john",
    /* language= */ Language.DE,
    /* title= */ "Das Evangelium nach Johannes",
    /* author= */ "Martin Luther (Lutherbibel 1912)",
    /* coverImage= */ coverImageDeJohn,
  );
  static readonly ES_MARIANELA = new Book(
    /* id= */ "es-marianela",
    /* language= */ Language.ES,
    /* title= */ "Marianela",
    /* author= */ "Benito Pérez Galdós",
    /* coverImage= */ coverImageEsMarianela,
  );
  static readonly DE_ALICE_WONDERLAND = new Book(
    /* id= */ "de-alice-wonderland",
    /* language= */ Language.DE,
    /* title= */ "Alice’s Abenteuer im Wunderland",
    /* author= */ "Lewis Carroll, Antonie Zimmermann",
    /* coverImage= */ coverImageEnAliceWonderland,
  );
  static readonly FR_ALICE_WONDERLAND = new Book(
    /* id= */ "fr-alice-wonderland",
    /* language= */ Language.FR,
    /* title= */ "Aventures D’Alice Au Pays Des Merveilles",
    /* author= */ "Lewis Carroll, Henri Bué",
    /* coverImage= */ coverImageFrAliceWonderland,
  );

  // Fork: see docs/fork.md.
  static readonly DE_WEIHNACHTSLIEDER = new Book(
    /* id= */ "de-weihnachtslieder",
    /* language= */ Language.DE,
    /* title= */ "Weihnachtslieder",
    /* author= */ "Joseph Mohr, Johannes Daniel Falk u. a.",
    /* coverImage= */ coverImageDeWeihnachtslieder,
  );

  static readonly DE_GOETHE_GEDICHTE = new Book(
    /* id= */ "de-goethe-gedichte",
    /* language= */ Language.DE,
    /* title= */ "Gedichte",
    /* author= */ "Johann Wolfgang von Goethe",
    /* coverImage= */ coverImageDeGoetheGedichte,
  );

  static readonly ALL = new Enum<Book>(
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
  );

  private constructor(
    readonly id: string,
    readonly language: Language,
    readonly title: string,
    readonly author: string,
    readonly coverImage: string,
  ) {
    Object.freeze(this);
  }

  toString() {
    return this.id;
  }

  toJSON() {
    return this.id;
  }
}
