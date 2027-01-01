import { useEffect, useRef } from "react";

import type { Tale } from "@/features/stories/tale";
import { useT } from "@/lib/i18n/useT";

interface TalePickerProps {
  /** The tales the reader wrote, each in the language it was written in. */
  tales: readonly Tale[];
  /** Null means the tale of the day. */
  onPick: (tale: Tale | null) => void;
  onClose: () => void;
}

/** Before the forest: the tale of the day or one of the reader's own. Modal: Esc and the X button close it. */
export function TalePicker({ tales, onPick, onClose }: TalePickerProps) {
  const { t } = useT();
  const firstRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    firstRef.current?.focus();
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [onClose]);

  return (
    <div className="hm-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="hm-panel sw-panel tp-panel" role="dialog" aria-modal="true" aria-labelledby="tp-title">
        <button type="button" className="hm-close" onClick={onClose} aria-label={t("tale.close")}>
          ×
        </button>
        <div className="sw-body">
          <header>
            <p className="hm-kicker">{t("tale.kicker")}</p>
            <h2 id="tp-title">{t("tale.title")}</h2>
          </header>
          <ul className="tp-list">
            <li>
              <button ref={firstRef} type="button" className="hm-pill tp-item" onClick={() => onPick(null)}>
                🌙 {t("tale.today")}
              </button>
            </li>
            {tales.map((tale) => (
              <li key={tale.id}>
                <button type="button" className="hm-pill tp-item" onClick={() => onPick(tale)}>
                  📖 {tale.title} <span className="tp-lang">{tale.lang.toUpperCase()}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
