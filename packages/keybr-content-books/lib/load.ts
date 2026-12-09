import { Book, type Content } from "@keybr/content";

export async function loadContent(book: Book): Promise<Content> {
  switch (book) {
    case Book.EN_ALICE_WONDERLAND:
      return (
        await import(
          /* webpackChunkName: "book-en-alice-wonderland" */
          "./data/en-alice-wonderland.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.EN_JEKYLL_HYDE:
      return (
        await import(
          /* webpackChunkName: "book-en-jekyll-hyde" */
          "./data/en-jekyll-hyde.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.EN_CALL_WILD:
      return (
        await import(
          /* webpackChunkName: "book-en-call-wild" */
          "./data/en-call-wild.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.EN_DHAMMAPADA:
      return (
        await import(
          /* webpackChunkName: "book-en-dhammapada" */
          "./data/en-dhammapada.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.EN_WIZARD_OF_OZ:
      return (
        await import(
          /* webpackChunkName: "book-en-wizard-of-oz" */
          "./data/en-wizard-of-oz.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.EN_PETER_PAN:
      return (
        await import(
          /* webpackChunkName: "book-en-peter-pan" */
          "./data/en-peter-pan.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.EN_WIND_IN_THE_WILLOWS:
      return (
        await import(
          /* webpackChunkName: "book-en-wind-in-the-willows" */
          "./data/en-wind-in-the-willows.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.EN_LOOKING_GLASS:
      return (
        await import(
          /* webpackChunkName: "book-en-looking-glass" */
          "./data/en-looking-glass.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.EN_TREASURE_ISLAND:
      return (
        await import(
          /* webpackChunkName: "book-en-treasure-island" */
          "./data/en-treasure-island.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.EN_GOSPEL_OF_BUDDHA:
      return (
        await import(
          /* webpackChunkName: "book-en-gospel-of-buddha" */
          "./data/en-gospel-of-buddha.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.EN_TAO_TE_CHING:
      return (
        await import(
          /* webpackChunkName: "book-en-tao-te-ching" */
          "./data/en-tao-te-ching.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.EN_MEDITATIONS:
      return (
        await import(
          /* webpackChunkName: "book-en-meditations" */
          "./data/en-meditations.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.ES_MARIANELA:
      return (
        await import(
          /* webpackChunkName: "book-es-marianela" */
          "./data/es-marianela.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.DE_ALICE_WONDERLAND:
      return (
        await import(
          /* webpackChunkName: "book-de-alice-wonderland" */
          "./data/de-alice-wonderland.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.FR_ALICE_WONDERLAND:
      return (
        await import(
          /* webpackChunkName: "book-fr-alice-wonderland" */
          "./data/fr-alice-wonderland.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.DE_WEIHNACHTSLIEDER:
      return (
        await import(
          /* webpackChunkName: "book-de-weihnachtslieder" */
          "./data/de-weihnachtslieder.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.DE_GOETHE_GEDICHTE:
      return (
        await import(
          /* webpackChunkName: "book-de-goethe-gedichte" */
          "./data/de-goethe-gedichte.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.EN_MATTHEW:
      return (
        await import(
          /* webpackChunkName: "book-en-matthew" */
          "./data/en-matthew.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.EN_MARK:
      return (
        await import(
          /* webpackChunkName: "book-en-mark" */
          "./data/en-mark.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.EN_LUKE:
      return (
        await import(
          /* webpackChunkName: "book-en-luke" */
          "./data/en-luke.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.EN_JOHN:
      return (
        await import(
          /* webpackChunkName: "book-en-john" */
          "./data/en-john.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.DE_MATTHEW:
      return (
        await import(
          /* webpackChunkName: "book-de-matthew" */
          "./data/de-matthew.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.DE_MARK:
      return (
        await import(
          /* webpackChunkName: "book-de-mark" */
          "./data/de-mark.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.DE_LUKE:
      return (
        await import(
          /* webpackChunkName: "book-de-luke" */
          "./data/de-luke.json",
          { with: { type: "json" } }
        )
      ).default as any;
    case Book.DE_JOHN:
      return (
        await import(
          /* webpackChunkName: "book-de-john" */
          "./data/de-john.json",
          { with: { type: "json" } }
        )
      ).default as any;
    default:
      throw new Error();
  }
}
