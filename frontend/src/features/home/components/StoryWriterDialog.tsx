import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "@/features/auth/hooks";
import { useCreateStory, useDeleteStory, useMyStories, useRetranslateStory } from "@/features/stories/hooks";
import type { Story } from "@/features/stories/types";
import type { Key, Lang } from "@/lib/i18n/dictionaries";
import { useT } from "@/lib/i18n/useT";

const TEXT_MAX = 8000;
const LANGUAGES: ReadonlyArray<readonly [Lang, string]> = [
  ["pt", "Português"],
  ["en", "English"],
  ["ja", "日本語"],
];

type Notice = { kind: "ok" | "pending" | "error"; message: string };

function noticeFor(story: Story, t: (key: Key) => string): Notice {
  if (story.complete) return { kind: "ok", message: t("writing.saved") };
  return { kind: "pending", message: t(story.translation_error === "no_key" ? "writing.noKey" : "writing.savedPending") };
}

interface StoryWriterDialogProps {
  onClose: () => void;
}

/**
 * The writing desk of the third floor: the reader writes a tale, which is saved and translated into the other two
 * languages of the site; the tales are then offered to be told in the forest. Modal: Esc and the X button close it.
 */
export function StoryWriterDialog({ onClose }: StoryWriterDialogProps) {
  const { t, lang } = useT();
  const { user } = useAuth();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [language, setLanguage] = useState<Lang>(lang);
  const [notice, setNotice] = useState<Notice | null>(null);
  const stories = useMyStories(!!user);
  const create = useCreateStory();
  const remove = useDeleteStory();
  const retry = useRetranslateStory();

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [onClose]);

  const submit = (event: FormEvent): void => {
    event.preventDefault();
    setNotice(null);
    create.mutate(
      { title: title.trim(), text: text.trim(), language },
      {
        onSuccess: (story) => {
          setTitle("");
          setText("");
          setNotice(noticeFor(story, t));
        },
        onError: () => setNotice({ kind: "error", message: t("writing.error") }),
      },
    );
  };

  const mine = stories.data ?? [];
  const canSave = title.trim().length > 0 && text.trim().length >= 20 && !create.isPending;

  return (
    <div className="hm-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="hm-panel sw-panel" role="dialog" aria-modal="true" aria-labelledby="sw-title">
        <button ref={closeRef} type="button" className="hm-close" onClick={onClose} aria-label={t("writing.close")}>
          ×
        </button>
        <div className="sw-body">
          <header>
            <p className="hm-kicker">{t("writing.kicker")}</p>
            <h2 id="sw-title">{t("writing.title")}</h2>
            <p className="gl-hint">{t("writing.hint")}</p>
          </header>

          {!user ? (
            <p className="gl-status">
              {t("writing.signIn")}{" "}
              <Link to="/login" state={{ from: { pathname: "/" } }} className="hm-pill">
                {t("writing.signInLink")}
              </Link>
            </p>
          ) : (
            <>
              <form className="sw-form" onSubmit={submit}>
                <label>
                  <span>{t("writing.titleLabel")}</span>
                  <input value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} required />
                </label>
                <label>
                  <span>{t("writing.langLabel")}</span>
                  <select value={language} onChange={(event) => setLanguage(event.target.value as Lang)}>
                    {LANGUAGES.map(([code, name]) => (
                      <option key={code} value={code}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>{t("writing.textLabel")}</span>
                  <textarea value={text} maxLength={TEXT_MAX} rows={8} onChange={(event) => setText(event.target.value)} required />
                  <small>{t("writing.count", { n: text.length, max: TEXT_MAX })}</small>
                </label>
                <button type="submit" className="hm-pill sw-save" disabled={!canSave}>
                  {create.isPending ? t("writing.saving") : t("writing.save")}
                </button>
                {notice && (
                  <p className={`gl-status sw-notice sw-notice--${notice.kind}`} role={notice.kind === "error" ? "alert" : "status"}>
                    {notice.message}
                  </p>
                )}
              </form>

              <section aria-label={t("writing.mine")}>
                <h3 className="hg-heading">{t("writing.mine")}</h3>
                {mine.length === 0 && !stories.isLoading && <p className="gl-status">{t("writing.empty")}</p>}
                <ul className="hg-list sw-list">
                  {mine.map((story) => (
                    <li key={story.id} className="hg-row">
                      <span className="hg-book">{story.translations[story.original_lang].title}</span>
                      <span className="hg-when">{story.complete ? t("writing.ready") : t("writing.pending")}</span>
                      <span className="sw-actions">
                        {!story.complete && (
                          <button type="button" className="hm-pill" disabled={retry.isPending} onClick={() => retry.mutate(story.id, { onSuccess: (done) => setNotice(noticeFor(done, t)) })}>
                            {retry.isPending && retry.variables === story.id ? t("writing.saving") : t("writing.translate")}
                          </button>
                        )}
                        <button type="button" className="hm-pill hm-pill--ghost" onClick={() => remove.mutate(story.id)}>
                          {t("writing.delete")}
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
