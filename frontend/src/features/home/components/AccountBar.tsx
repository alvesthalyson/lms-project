import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { isStaff } from "@/features/auth/access";
import { useAuth } from "@/features/auth/hooks";
import { LANGUAGES, LANGUAGE_NAMES, type Lang } from "@/lib/i18n/dictionaries";
import { usePrefs } from "@/lib/i18n/store";
import { useT } from "@/lib/i18n/useT";

import { AtmospherePanel } from "../atmosphere/AtmospherePanel";

/** After signing in or registering on the account pages, come back to the library. */
const BACK_TO_HOME = { from: { pathname: "/" } };

/**
 * Small glass bar in the top-right corner of the Home: sign in / join for visitors, and for members
 * the shortcuts to their loans, reservations and fines (staff also get the dashboard).
 */
/** Custom listbox instead of a native <select>: the browser's own popup cannot be centred or themed. */
function LanguagePicker({ lang, label, onPick }: { lang: Lang; label: string; onPick: (l: Lang) => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const choose = (l: Lang) => {
    onPick(l);
    setOpen(false);
  };

  return (
    <div className="hm-langbox" ref={root} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
      <button
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="hm-lang-list"
        className="hm-pill hm-pill--ghost hm-lang"
        onClick={() => setOpen((o) => !o)}
      >
        {LANGUAGE_NAMES[lang]}
      </button>
      {open && (
        <ul id="hm-lang-list" role="listbox" aria-label={label} className="hm-langlist">
          {LANGUAGES.map((l) => (
            <li key={l} role="option" aria-selected={l === lang}>
              <button type="button" className="hm-langopt" lang={l} onClick={() => choose(l)} autoFocus={l === lang}>
                {LANGUAGE_NAMES[l]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Language picker and light/dark switch. They also work for visitors, so they sit in every state of the bar. */
function Preferences() {
  const { t, lang } = useT();
  const theme = usePrefs((s) => s.theme);
  const setLang = usePrefs((s) => s.setLang);
  const setTheme = usePrefs((s) => s.setTheme);
  const sound = usePrefs((s) => s.sound);
  const setSound = usePrefs((s) => s.setSound);
  const daylight = usePrefs((s) => s.daylight);
  const setDaylight = usePrefs((s) => s.setDaylight);
  return (
    <>
      <LanguagePicker lang={lang} label={t("prefs.language")} onPick={setLang} />
      <button type="button" className="hm-pill hm-pill--ghost" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
        {theme === "dark" ? t("prefs.toLight") : t("prefs.toDark")}
      </button>
      <AtmospherePanel />
      <button
        type="button"
        className="hm-pill hm-pill--ghost hm-sound"
        aria-label={t("prefs.daylight")}
        title={t("prefs.daylight")}
        aria-pressed={daylight}
        onClick={() => setDaylight(!daylight)}
      >
        <span aria-hidden>{daylight ? "🌇" : "🌑"}</span>
      </button>
      <button
        type="button"
        className="hm-pill hm-pill--ghost hm-sound"
        aria-label={sound ? t("prefs.soundOff") : t("prefs.soundOn")}
        title={sound ? t("prefs.soundOff") : t("prefs.soundOn")}
        onClick={() => setSound(!sound)}
      >
        <span aria-hidden>{sound ? "🔊" : "🔇"}</span>
      </button>
    </>
  );
}

export function AccountBar() {
  const { status, user, logout } = useAuth();
  const { t } = useT();

  if (status === "loading") return null;

  if (!user) {
    return (
      <nav className="hm-account" aria-label={t("account.label")}>
        <Link to="/login" state={BACK_TO_HOME} className="hm-pill">
          {t("account.signIn")}
        </Link>
        <Link to="/register" state={BACK_TO_HOME} className="hm-pill hm-pill--portal">
          {t("account.signUp")}
        </Link>
        <Preferences />
      </nav>
    );
  }

  return (
    <nav className="hm-account" aria-label={t("account.label")}>
      <span className="hm-hello">{t("account.hello", { name: user.first_name || user.email })}</span>
      <Link to="/loans" className="hm-pill">
        {t("account.loans")}
      </Link>
      <Link to="/reservations" className="hm-pill">
        {t("account.reservations")}
      </Link>
      <Link to="/fines" className="hm-pill">
        {t("account.fines")}
      </Link>
      {isStaff(user) && (
        <Link to="/dashboard" className="hm-pill hm-pill--portal">
          {t("account.dashboard")}
        </Link>
      )}
      <button type="button" className="hm-pill hm-pill--ghost" onClick={() => void logout()}>
        {t("account.signOut")}
      </button>
      <Preferences />
    </nav>
  );
}
