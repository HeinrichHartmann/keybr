import { LoadingProgress, ScreenFrame } from "@keybr/pages-shared";
import { type ComponentType, useEffect, useState } from "react";
import { useIntl } from "react-intl";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from "react-router";
import {
  addText,
  type CustomText,
  getText,
  positionKey,
} from "./custom-library.ts";
import { titleOf } from "./custom-text.ts";
import { type CustomPracticeProps } from "./pages/custom-text.tsx";
import { getShellStrings } from "./strings.ts";
import { TextPractice } from "./TextPractice.tsx";

/** The pasted text of the scratch pad, kept for the session of this tab. */
export const scratchKey = "static-site.scratch";

export function readScratch(): string | null {
  try {
    return sessionStorage.getItem(scratchKey);
  } catch {
    return null;
  }
}

export function writeScratch(text: string): void {
  try {
    sessionStorage.setItem(scratchKey, text);
  } catch {
    // Storage can be disabled; the text is lost on reload then.
  }
}

/**
 * Whether a paste goes into a real text field (search, names, links) and
 * should stay there. The hidden input of the trainer is not one: pasting
 * while typing opens the scratch pad like a paste anywhere else.
 */
export function isTextField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target instanceof HTMLSelectElement) {
    return true;
  }
  if (target instanceof HTMLInputElement) {
    return !["button", "checkbox", "file", "radio", "range", "submit"].includes(
      target.type,
    );
  }
  if (target instanceof HTMLTextAreaElement) {
    // The trainer's input sits in a zero-size box (see TextEvents.tsx).
    const box = target.parentElement?.style;
    return !(box?.overflow === "hidden" && box.inlineSize === "0px");
  }
  return false;
}

/**
 * Pasting text anywhere in the app, except into a text field, leaves the
 * current page and opens the scratch pad with that text.
 */
export function PasteAnywhere() {
  const navigate = useNavigate();
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      if (isTextField(event.target)) return;
      const text = event.clipboardData?.getData("text/plain") ?? "";
      if (text.trim() === "") return;
      event.preventDefault();
      event.stopPropagation();
      writeScratch(text);
      navigate("/scratch", { state: { pasted: Date.now() } });
    };
    document.addEventListener("paste", onPaste, true);
    return () => {
      document.removeEventListener("paste", onPaste, true);
    };
  }, [navigate]);
  return null;
}

/** Types the last pasted text, one paragraph at a time; can save it. */
export function ScratchPage({
  practice,
}: {
  readonly practice: ComponentType<CustomPracticeProps>;
}) {
  const strings = getShellStrings(useIntl().locale);
  const location = useLocation();
  const navigate = useNavigate();
  const text = readScratch();
  if (text == null || text.trim() === "") {
    return (
      <ScreenFrame title={strings.scratchPad}>
        <p>{strings.scratchEmpty}</p>
      </ScreenFrame>
    );
  }
  // Back to the page where the text was pasted.
  const back = (
    <button
      type="button"
      onClick={() =>
        location.key !== "default" ? navigate(-1) : navigate("/")
      }
    >
      {strings.back}
    </button>
  );
  return (
    <TextPractice
      key={location.key}
      source={text}
      context={strings.scratchPad}
      practice={practice}
      actions={<SaveToLibrary text={text} />}
      doneActions={
        <>
          {back}
          <SaveToLibrary text={text} />
        </>
      }
    />
  );
}

/** Names the scratch text and puts it on the Custom shelf of the library. */
function SaveToLibrary({ text }: { readonly text: string }) {
  const strings = getShellStrings(useIntl().locale);
  const navigate = useNavigate();
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const save = async () => {
    const title = name.trim() || titleOf(text);
    await addText({ title, source: text, origin: null });
    navigate("/books/pick", { state: { saved: title } });
  };
  if (!naming) {
    return (
      <button
        type="button"
        onClick={() => {
          setName(titleOf(text));
          setNaming(true);
        }}
      >
        {strings.saveToLibrary}
      </button>
    );
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <input
        aria-label={strings.textName}
        placeholder={strings.textName}
        value={name}
        autoFocus={true}
        onKeyDown={(event) => event.stopPropagation()}
        onChange={(event) => setName(event.currentTarget.value)}
      />
      <button type="submit">{strings.saveName}</button>
      <button type="button" onClick={() => setNaming(false)}>
        {strings.cancel}
      </button>
    </form>
  );
}

/** A text of the Custom shelf, with its reading position. */
export function CustomTextRoute({
  practice,
}: {
  readonly practice: ComponentType<CustomPracticeProps>;
}) {
  const strings = getShellStrings(useIntl().locale);
  const navigate = useNavigate();
  const { id = "" } = useParams();
  const [text, setText] = useState<CustomText | null | undefined>(undefined);
  useEffect(() => {
    let active = true;
    setText(undefined);
    void getText(id).then((value) => {
      if (active) setText(value);
    });
    return () => {
      active = false;
    };
  }, [id]);
  if (text === undefined) return <LoadingProgress />;
  if (text == null) return <Navigate to="/books/pick" replace={true} />;
  return (
    <TextPractice
      key={text.id}
      source={text.source}
      title={text.title}
      context={<Link to="/books/pick">{strings.customShelf}</Link>}
      practice={practice}
      positionKey={positionKey(text.id)}
      doneActions={
        <button type="button" onClick={() => navigate("/books/pick")}>
          {strings.backToLibrary}
        </button>
      }
    />
  );
}
