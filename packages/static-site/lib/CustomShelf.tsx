import { Icon } from "@keybr/widget";
import { mdiArrowRight, mdiFolderOutline } from "@mdi/js";
import { type ChangeEvent, useCallback, useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { useLocation, useNavigate } from "react-router";
import {
  addText,
  type CustomText,
  deleteText,
  listTexts,
  migrateHistory,
  updateText,
} from "./custom-library.ts";
import * as styles from "./CustomShelf.module.less";
import { getShellStrings, type ShellStrings } from "./strings.ts";
import {
  fromFile,
  type ImportedText,
  ImportError,
  importFromLink,
} from "./text-import.ts";

/**
 * The Custom shelf at the bottom of the library: the user's own texts, saved
 * from the scratch pad or imported from a file or a link.
 */
export function CustomShelf({
  confirm = (message: string) => window.confirm(message),
  fetcher,
}: {
  readonly confirm?: (message: string) => boolean;
  readonly fetcher?: (url: string) => Promise<Response>;
}) {
  const strings = getShellStrings(useIntl().locale);
  const navigate = useNavigate();
  const [texts, setTexts] = useState<CustomText[] | null>(null);
  const [importing, setImporting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");
  const { state } = useLocation();
  const [message, setMessage] = useState<string | null>(
    state?.saved != null ? strings.savedToLibrary : null,
  );
  const reload = useCallback(async () => {
    setTexts(await listTexts());
  }, []);
  useEffect(() => {
    void (async () => {
      await migrateHistory();
      await reload();
    })();
  }, [reload]);

  const add = async (imported: readonly ImportedText[]) => {
    for (const text of imported) {
      await addText(text);
    }
    await reload();
    setMessage(strings.imported.replace("{count}", String(imported.length)));
    setLink("");
  };

  const importLink = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await add(await importFromLink(link, fetcher));
    } catch (error) {
      setMessage(importFailure(error, strings));
    } finally {
      setBusy(false);
    }
  };

  const importFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.currentTarget.files ?? [])];
    event.currentTarget.value = "";
    if (files.length === 0) return;
    setBusy(true);
    setMessage(null);
    try {
      await add(
        await Promise.all(
          files.map(async (file) => fromFile(file.name, await file.text(), "")),
        ),
      );
    } catch (error) {
      setMessage(importFailure(error, strings));
    } finally {
      setBusy(false);
    }
  };

  const update = async (text: CustomText) => {
    setBusy(true);
    setMessage(null);
    try {
      const fresh = (await importFromLink(text.origin!, fetcher)).find(
        ({ origin }, _, all) => all.length === 1 || origin === text.origin,
      );
      if (fresh == null) throw new ImportError("empty", text.origin!);
      await updateText({ ...text, source: fresh.source });
      await reload();
      setMessage(strings.updated.replace("{name}", text.title));
    } catch (error) {
      setMessage(importFailure(error, strings));
    } finally {
      setBusy(false);
    }
  };

  /** The whole source, to paste into another profile or elsewhere. */
  const copy = async (text: CustomText) => {
    try {
      await navigator.clipboard.writeText(text.source);
      setMessage(strings.copiedText.replace("{name}", text.title));
    } catch {
      setMessage(strings.copyFailed);
    }
  };

  const remove = async (text: CustomText) => {
    if (confirm(strings.confirmDeleteText.replace("{name}", text.title))) {
      await deleteText(text.id);
      await reload();
    }
  };

  return (
    <section className={styles.shelf} aria-labelledby="custom-shelf">
      <header className={styles.heading}>
        <h2 id="custom-shelf">
          <Icon shape={mdiFolderOutline} />
          {strings.customShelf}
          {texts != null && (
            <span className={styles.count}>{texts.length}</span>
          )}
        </h2>
        <button
          type="button"
          aria-expanded={importing}
          onClick={() => setImporting(!importing)}
        >
          {strings.importTexts}
        </button>
      </header>
      <p className={styles.note}>{strings.customShelfNote}</p>
      {importing && (
        <div className={styles.importPanel}>
          <label className={styles.row}>
            <span>{strings.importFile}</span>
            <input
              type="file"
              accept=".md,.markdown,.txt,.text,text/plain,text/markdown"
              multiple={true}
              disabled={busy}
              onChange={(event) => void importFiles(event)}
            />
          </label>
          <form
            className={styles.row}
            onSubmit={(event) => {
              event.preventDefault();
              void importLink();
            }}
          >
            <label htmlFor="custom-import-link">{strings.importLink}</label>
            <input
              id="custom-import-link"
              type="url"
              className={styles.link}
              placeholder={strings.linkPlaceholder}
              value={link}
              disabled={busy}
              onChange={(event) => setLink(event.currentTarget.value)}
            />
            <button type="submit" disabled={busy || link.trim() === ""}>
              {busy ? strings.importing : strings.importAction}
            </button>
          </form>
          <details className={styles.help}>
            <summary>{strings.formatHelp}</summary>
            <p>{strings.formatHelpText}</p>
            <pre>
              {
                "---\ntitle: My text\n---\n\n# Chapter one\n\nFirst paragraph.\n\nSecond paragraph."
              }
            </pre>
          </details>
        </div>
      )}
      {message != null && (
        <p className={styles.message} role="status">
          {message}
        </p>
      )}
      {texts != null && texts.length === 0 && (
        <p className={styles.note}>{strings.noCustomTexts}</p>
      )}
      {texts != null && texts.length > 0 && (
        <ul className={styles.list}>
          {texts.map((text) => (
            <li key={text.id}>
              <button
                type="button"
                className={styles.open}
                onClick={() => navigate(`/custom/${text.id}`)}
              >
                <span className={styles.title}>{text.title}</span>
                {text.origin && (
                  <small className={styles.origin}>{text.origin}</small>
                )}
                <Icon shape={mdiArrowRight} />
              </button>
              {text.origin && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void update(text)}
                >
                  {strings.updateText}
                </button>
              )}
              <button type="button" onClick={() => void copy(text)}>
                {strings.copyText}
              </button>
              <button type="button" onClick={() => void remove(text)}>
                {strings.removeText}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function importFailure(error: unknown, strings: ShellStrings): string {
  if (error instanceof ImportError && error.reason === "blocked") {
    return strings.importBlocked;
  }
  return strings.importFailed.replace(
    "{message}",
    error instanceof Error ? error.message : String(error),
  );
}
