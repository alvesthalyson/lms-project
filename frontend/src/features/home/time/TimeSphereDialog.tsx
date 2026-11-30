import { useCallback, useEffect, useRef, useState } from "react";

import { useT } from "@/lib/i18n/useT";
import * as sfx from "@/lib/sound/engine";

import { ERAS, pickEra, type Era } from "./eras";
import { useEraCounts } from "./useEraCounts";

interface TimeSphereDialogProps {
  onClose: () => void;
  /** An era was chosen: the Home closes the sphere and opens the shelf with that era's books. */
  onPick: (era: Era, range: string) => void;
  /** How long the sphere spins before it chooses, in ms (0 in tests). */
  spinMs?: number;
}

/** The rings of an armillary sphere, drawn in SVG; they turn while the sphere spins. */
function Sphere({ spinning }: { spinning: boolean }) {
  return (
    <svg className={spinning ? "ts-sphere ts-sphere--spin" : "ts-sphere"} viewBox="-100 -100 200 200" aria-hidden focusable="false">
      <circle className="ts-ring" r="92" />
      <ellipse className="ts-ring ts-ring--a" rx="92" ry="30" />
      <ellipse className="ts-ring ts-ring--b" rx="30" ry="92" />
      <ellipse className="ts-ring ts-ring--c" rx="92" ry="60" transform="rotate(35)" />
      <ellipse className="ts-ring ts-ring--d" rx="92" ry="60" transform="rotate(-35)" />
      <circle className="ts-core" r="13" />
      <circle className="ts-core-glow" r="26" />
    </svg>
  );
}

/**
 * The sphere of time: it spins and chooses an era (among those that have books), and offers the shelf of that era.
 * The five eras are also buttons, so the reader can pick one without waiting for the sphere (and keyboards can too).
 * Modal dialog: Esc, the X button and a click outside close it.
 */
export function TimeSphereDialog({ onClose, onPick, spinMs = 2200 }: TimeSphereDialogProps) {
  const { t } = useT();
  const { counts, loading, failed, retry } = useEraCounts();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [spinning, setSpinning] = useState(false);
  const [chosen, setChosen] = useState<Era | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timer.current);
      opener?.focus();
    };
  }, [onClose]);

  const range = useCallback(
    (era: Era): string => {
      if (era.from === undefined) return t("time.until", { y: era.to! });
      if (era.to === undefined) return t("time.since", { y: era.from });
      return `${era.from}–${era.to}`;
    },
    [t],
  );
  const books = (era: Era): string => (counts[era.id] === 1 ? t("time.countOne") : t("time.countMany", { n: counts[era.id] ?? 0 }));

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const spin = (): void => {
    if (spinning || total === 0) return;
    window.clearTimeout(timer.current);
    sfx.globeOpen();
    setSpinning(true);
    const land = (): void => {
      setChosen((previous) => pickEra(counts, Math.random, previous?.id));
      setSpinning(false);
      sfx.chime();
    };
    if (spinMs <= 0) land();
    else timer.current = window.setTimeout(land, spinMs);
  };

  // it spins once on its own when the counts arrive, so the reader sees it at work
  const started = useRef(false);
  useEffect(() => {
    if (!started.current && !loading && !failed && total > 0) {
      started.current = true;
      spin();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, failed, total]);

  return (
    <div className="hm-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="hm-panel ts-panel" role="dialog" aria-modal="true" aria-labelledby="ts-title">
        <button ref={closeRef} type="button" className="hm-close" onClick={onClose} aria-label={t("time.close")}>
          ×
        </button>
        <div className="gl-body ts-body">
          <header>
            <p className="hm-kicker">{t("time.kicker")}</p>
            <h2 id="ts-title">{t("time.title")}</h2>
            <p className="gl-hint">{t("time.hint")}</p>
          </header>

          <Sphere spinning={spinning} />

          {loading && (
            <p className="gl-status" role="status">
              {t("time.loading")}
            </p>
          )}
          {failed && (
            <p className="gl-status" role="alert">
              {t("time.error")}{" "}
              <button type="button" className="hm-pill" onClick={retry}>
                {t("shelf.retry")}
              </button>
            </p>
          )}
          {!loading && !failed && total === 0 && (
            <p className="gl-status" role="status">
              {t("time.empty")}
            </p>
          )}

          <div className="ts-result" role="status" aria-live="polite">
            {spinning && <p className="ts-spinning">{t("time.spinning")}</p>}
            {!spinning && chosen && (
              <>
                <p className="ts-era">{range(chosen)}</p>
                <p className="ts-count">{books(chosen)}</p>
                <div className="ts-actions">
                  <button type="button" className="hm-pill hm-pill--portal" onClick={() => onPick(chosen, range(chosen))}>
                    {t("time.open")}
                  </button>
                  <button type="button" className="hm-pill hm-pill--ghost" onClick={spin}>
                    {t("time.again")}
                  </button>
                </div>
              </>
            )}
            {!spinning && !chosen && total > 0 && (
              <button type="button" className="hm-pill hm-pill--portal" onClick={spin}>
                {t("time.spin")}
              </button>
            )}
          </div>

          {total > 0 && (
            <ul className="gl-chips ts-eras" aria-label={t("time.eras")}>
              {ERAS.map((era) => (
                <li key={era.id}>
                  <button type="button" className="hm-pill gl-chip" disabled={(counts[era.id] ?? 0) === 0} onClick={() => onPick(era, range(era))}>
                    {range(era)} · {books(era)}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
