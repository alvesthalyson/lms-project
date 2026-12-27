import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { Toaster } from "@/components/Toaster";
import { useAuth } from "@/features/auth/hooks";
import { useCategories } from "@/features/books/hooks";
import { useMyStories } from "@/features/stories/hooks";
import { taleOf, type Tale } from "@/features/stories/tale";
import type { Category } from "@/features/books/types";
import { FilmGrain } from "@/features/library/components/FilmGrain";
import "@/features/library/library.css";
import { usePrefs } from "@/lib/i18n/store";
import { toast } from "@/lib/toast";
import * as sfx from "@/lib/sound/engine";
import { moodFor } from "@/lib/sound/music";
import { useT } from "@/lib/i18n/useT";

import { forestAssets } from "../components/forestScene";
import { AccountBar } from "../components/AccountBar";
import { PicksReveal, type RevealOrigin } from "../components/PicksReveal";
import { ShelfInspector, type InspectorTarget } from "../components/ShelfInspector";
import { FIRST_ROOM, HOME_ROOMS, ROOM_ORDER, categoryKey, placeCategories, shapePoints, type Hotspot, type RoomId } from "../config";
import { RoomAtmosphereLayer } from "../atmosphere/RoomAtmosphereLayer";
import { useSceneClock } from "../atmosphere/scene";
import { seasonOf } from "../atmosphere/season";
import type { Pointer } from "../atmosphere/simulation";
import { daylightAt } from "../daylight";
import { eraQuery, type Era } from "../time/eras";
import "../home.css";

// The four big dialogs are downloaded the first time they are opened, so that the Home itself starts light.
const ForestWindow = lazy(() => import("../components/ForestWindow").then((m) => ({ default: m.ForestWindow })));
const StoryWriterDialog = lazy(() => import("../components/StoryWriterDialog").then((m) => ({ default: m.StoryWriterDialog })));
const TalePicker = lazy(() => import("../components/TalePicker").then((m) => ({ default: m.TalePicker })));
const SkyDialog = lazy(() => import("../components/SkyDialog").then((m) => ({ default: m.SkyDialog })));
const HourglassDialog = lazy(() => import("../components/HourglassDialog").then((m) => ({ default: m.HourglassDialog })));
const TimeSphereDialog = lazy(() => import("../time/TimeSphereDialog").then((m) => ({ default: m.TimeSphereDialog })));
const GlobeDialog = lazy(() => import("../globe/GlobeDialog").then((m) => ({ default: m.GlobeDialog })));

/** Position and label tilt of a hotspot, as inline style (percentages of the picture). */
function spotStyle(spot: Hotspot): CSSProperties {
  return {
    left: `${spot.left * 100}%`,
    top: `${spot.top * 100}%`,
    width: `${spot.width * 100}%`,
    height: `${spot.height * 100}%`,
    "--rot": `${spot.rotate}deg`,
    "--skew": `${spot.skewY}deg`,
  } as CSSProperties;
}

interface SpotButtonProps {
  spot: Hotspot;
  className: string;
  onClick: (event: MouseEvent<HTMLElement>) => void;
  /** Accessible name, when the button has no visible text. */
  ariaLabel?: string;
  /** Faint breathing contour that hints that the shape is clickable (the staircase). */
  hint?: boolean;
  /** Soft breathing glow of a rectangular portal without text (the staircase down). */
  glow?: boolean;
  haspopup?: boolean;
  children?: ReactNode;
}

/**
 * A clickable place in the picture. With an outline (`shape`) only that shape is clickable and, on hover,
 * glows along its own contour; without one it is a plain rectangle.
 */
function SpotButton({ spot, className, onClick, ariaLabel, hint, glow, haspopup, children }: SpotButtonProps) {
  const points = shapePoints(spot);
  const classes = points ? `${className} hm-shaped${hint ? " hm-shaped--hint" : ""}` : className;
  return (
    <button type="button" className={classes} style={spotStyle(spot)} onClick={onClick} aria-label={ariaLabel} data-glow={glow && !points ? "" : undefined} aria-haspopup={haspopup ? "dialog" : undefined}>
      {points && (
        <svg className="hm-shaped-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden focusable="false">
          <polygon className="hm-shaped-poly" points={points} />
        </svg>
      )}
      {children}
    </button>
  );
}

/**
 * Home: a point-and-click map of the library. The picture of the current room is the background;
 * each bookcase in it is an invisible button positioned in percentages of the picture, so it stays
 * on its bookcase at any window size. Clicking one opens that category's books in a dialog, without
 * leaving the page. The staircase is a portal to another room with more shelves.
 */
export function HomePage() {
  const { data } = useCategories();
  const categories = useMemo(() => data?.results ?? [], [data]);
  const [roomId, setRoomId] = useState<RoomId>(FIRST_ROOM);
  const [open, setOpen] = useState<InspectorTarget | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const { t, catName, lang } = useT();
  const { user } = useAuth();
  const [reveal, setReveal] = useState<RevealOrigin | null>(null);
  const closeReveal = useCallback(() => setReveal(null), []);
  const [globeOpen, setGlobeOpen] = useState(false);
  const closeGlobe = useCallback(() => setGlobeOpen(false), []);
  const [forestOpen, setForestOpen] = useState(false);
  const closeForest = useCallback(() => setForestOpen(false), []);
  const [timeOpen, setTimeOpen] = useState(false);
  const closeTime = useCallback(() => setTimeOpen(false), []);
  const [hourglassOpen, setHourglassOpen] = useState(false);
  const closeHourglass = useCallback(() => setHourglassOpen(false), []);
  const [skyOpen, setSkyOpen] = useState(false);
  const closeSky = useCallback(() => setSkyOpen(false), []);
  const [writerOpen, setWriterOpen] = useState(false);
  const closeWriter = useCallback(() => setWriterOpen(false), []);
  // The reader's own tales that are ready in this language can be chosen before entering the forest.
  const [pickerOpen, setPickerOpen] = useState(false);
  const closePicker = useCallback(() => setPickerOpen(false), []);
  const [tale, setTale] = useState<Tale | null>(null);
  const myStories = useMyStories(!!user);
  const myTales = useMemo(() => (myStories.data ?? []).map((story) => taleOf(story, lang)).filter((item): item is Tale => item !== null), [myStories.data, lang]);
  // A country was chosen on the globe: close it and open the shelf with that country's books.
  const pickCountry = useCallback(
    (code: string, name: string) => {
      sfx.pickCountry();
      setGlobeOpen(false);
      setOpen({ title: name, kicker: t("globe.kicker"), query: { author_country: code, page_size: 50, ordering: "title" } });
    },
    [t],
  );

  // Room tone and a crackling fire while the Home is open (only when the reader has sound on).
  useEffect(() => {
    sfx.startAmbient();
    return () => sfx.stopAmbient();
  }, []);

  // The window's pictures are fetched as soon as the room that has the window is shown, so that the journey does not stall.
  const hasWindow = HOME_ROOMS[roomId].tree !== undefined;
  useEffect(() => {
    if (!hasWindow) return;
    const { images, video } = forestAssets();
    for (const src of images) new Image().src = src;
    // The film is big (several MB): fetched when the browser is idle, and not at all on a data-saving connection.
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
    if (saving || typeof fetch !== "function") return;
    const load = (): void => void fetch(video).catch(() => undefined);
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(load, { timeout: 4000 });
      return () => window.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(load, 1500);
    return () => window.clearTimeout(id);
  }, [hasWindow]);

  const theme = usePrefs((s) => s.theme);
  const daylightOn = usePrefs((s) => s.daylight);
  const clock = useSceneClock(); // the date, hour and weather the room dresses itself for (the real ones unless the presenter chose)
  const light = daylightOn ? daylightAt(clock.hour, theme) : null;
  // Rain outside: its hush joins the room tone (not while the tale is told in the forest).
  const raining = clock.weather === "rain" && !forestOpen;
  useEffect(() => {
    sfx.setRain(raining);
    return () => sfx.setRain(false);
  }, [raining]);
  // The tune of the library follows the season and the hour; in August, fireworks sound far away (not while the tale is told in the forest).
  const season = seasonOf(clock.event);
  const musicHour = Math.floor(clock.hour * 2) / 2; // it changes with the half hour, not with every tick of the clock
  useEffect(() => {
    sfx.setMusic(forestOpen ? null : moodFor(season, musicHour));
    return () => sfx.setMusic(null);
  }, [season, musicHour, forestOpen]);
  const fireworksSound = clock.event === "hanabi" && clock.weather !== "rain" && !forestOpen;
  useEffect(() => {
    sfx.setFireworks(fireworksSound);
    return () => sfx.setFireworks(false);
  }, [fireworksSound]);
  // Where the cursor is over the room (0..1), for the fireflies; kept in a ref so that moving the mouse never re-renders.
  const pointerRef = useRef<Pointer | null>(null);
  const trackPointer = (event: PointerEvent<HTMLElement>): void => {
    const box = event.currentTarget.getBoundingClientRect();
    pointerRef.current = box.width > 0 ? { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height } : null;
  };
  const forgetPointer = (): void => {
    pointerRef.current = null;
  };
  const room = HOME_ROOMS[roomId];
  const portalLabel = (to: RoomId): string => {
    if (ROOM_ORDER.indexOf(to) < ROOM_ORDER.indexOf(roomId)) return t("home.down");
    return t(to === "observatory" ? "home.upThird" : "home.up");
  };
  const base = theme === "dark" && room.backgroundDark ? room.backgroundDark : room.background;
  const inLang = theme === "dark" ? (room.backgroundDarkByLang ?? room.backgroundByLang) : room.backgroundByLang;
  const background = inLang?.[lang] ?? base; // painted plaques in the reader's language
  // Which category stands on which bookcase: by painted sign where the picture has one, else in list order.
  const { byRoom, placed } = useMemo(() => placeCategories(categories), [categories]);
  const placements = byRoom[roomId];
  const signs = room.signs === true;
  const shelfClass = signs ? "hm-shelf hm-shelf--sign" : "hm-shelf";
  const labelClass = signs ? "hm-label hm-label--painted" : "hm-label";

  const openCategory = (category: Category): void => {
    sfx.openShelf();
    setOpen({ title: catName(category), kicker: t("home.shelfKicker"), query: { category: category.id, page_size: 50, ordering: "title" } });
  };
  // The sphere of time chose an era: close it and open the shelf with the books published then.
  const pickEraShelf = (era: Era, range: string): void => {
    setTimeOpen(false);
    sfx.openShelf();
    setOpen({ title: t("time.shelfTitle", { range }), kicker: t("time.kicker"), query: { ...eraQuery(era), page_size: 50, ordering: "title" } });
  };
  const openTime = (): void => {
    sfx.globeOpen();
    setTimeOpen(true);
  };
  const openGlobe = (): void => {
    sfx.globeOpen();
    setGlobeOpen(true);
  };
  // The reader's favourites: the shelf inspector with the wish-list filter. A visitor has none, so they are told to sign in.
  const openFavorites = (): void => {
    if (!user) {
      toast.info(t("favorites.signIn"));
      return;
    }
    sfx.openShelf();
    setOpen({ title: t("favorites.title"), kicker: t("favorites.kicker"), query: { favorite: true, page_size: 50, ordering: "title" } });
  };
  // The stained-glass window: the camera goes through it into a forest where the tale of the day is told.
  const openForest = (): void => {
    if (myTales.length > 0) {
      setPickerOpen(true); // the reader chooses between the tale of the day and their own
      return;
    }
    setTale(null);
    setForestOpen(true); // the film brings its own sound
  };
  const pickTale = (picked: Tale | null): void => {
    setPickerOpen(false);
    setTale(picked);
    setForestOpen(true);
  };
  const openWriter = (): void => {
    sfx.openShelf();
    setWriterOpen(true);
  };
  const continueTale = (category: Category): void => {
    setForestOpen(false);
    openCategory(category);
  };
  const openHourglass = (): void => {
    sfx.sand();
    setHourglassOpen(true);
  };
  const openSky = (): void => {
    sfx.globeOpen();
    setSkyOpen(true);
  };
  // From the telescope to the Science shelf (the category is found by its painted-sign key).
  const science = categories.find((c) => categoryKey(c.slug) === "ciencia" || categoryKey(c.name) === "ciencia");
  const skyToScience = (): void => {
    setSkyOpen(false);
    if (science) openCategory(science);
  };
  const goTo = (to: RoomId): void => {
    sfx.stairs();
    setRoomId(to);
  };
  // The flight starts from whatever was clicked (the painted book, or the dock pill).
  const openPicks = (event: MouseEvent<HTMLElement>): void => {
    const box = event.currentTarget.getBoundingClientRect();
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    setReveal({ x: (box.left + box.width / 2) / w, y: (box.top + box.height / 2) / h });
  };

  return (
    <main className={signs ? "hm-root hm-root--signs" : "hm-root"}>
      {/* The "cover" box: as large as needed to fill the screen, centred, same aspect as the picture.
          `key` restarts the fade-in when the visitor changes room. */}
      <div
        key={room.id}
        className="hm-room"
        style={{ backgroundImage: `url(${background})`, "--hm-aspect": room.aspect } as CSSProperties}
        onPointerMove={trackPointer}
        onPointerLeave={forgetPointer}
      >
        {light && <div className="hm-daylight" data-phase={light.phase} style={{ backgroundColor: light.color }} aria-hidden />}
        <RoomAtmosphereLayer room={room} clock={clock} pointerRef={pointerRef} />
        {placements.map(({ spot, category }) => (
          <SpotButton key={spot.id} spot={spot} className={shelfClass} onClick={() => openCategory(category)} haspopup>
            <span className={labelClass}>{catName(category)}</span>
          </SpotButton>
        ))}

        {room.picks && (
          <SpotButton spot={room.picks} className={shelfClass} onClick={openPicks} haspopup>
            <span className={labelClass}>{t("home.picks")}</span>
          </SpotButton>
        )}

        {room.globe && (
          <SpotButton spot={room.globe} className={shelfClass} onClick={openGlobe} ariaLabel={t("globe.open")} haspopup />
        )}

        {room.armillary && (
          <SpotButton spot={room.armillary} className={shelfClass} onClick={openTime} ariaLabel={t("armillary.open")} haspopup />
        )}

        {room.tree && <SpotButton spot={room.tree} className={shelfClass} onClick={openForest} ariaLabel={t("forest.open")} haspopup />}

        {room.favorites && (
          <SpotButton spot={room.favorites} className={shelfClass} onClick={openFavorites} ariaLabel={t("favorites.open")} haspopup />
        )}

        {room.hourglass && (
          <SpotButton spot={room.hourglass} className={shelfClass} onClick={openHourglass} ariaLabel={t("hourglass.open")} haspopup />
        )}

        {room.telescope && (
          <SpotButton spot={room.telescope} className={shelfClass} onClick={openSky} ariaLabel={t("sky.open")} haspopup />
        )}

        {room.writing && (
          <SpotButton spot={room.writing} className={shelfClass} onClick={openWriter} ariaLabel={t("writing.open")} haspopup />
        )}

        {room.portals.map((portal) => (
          <SpotButton
            key={portal.id}
            spot={portal}
            className="hm-shelf hm-portal"
            onClick={() => goTo(portal.to)}
            ariaLabel={portalLabel(portal.to)}
            hint={portal.glow}
            glow={portal.glow}
          >
            {!portal.glow && <span className="hm-label">{portalLabel(portal.to)}</span>}
          </SpotButton>
        ))}

        {roomId !== FIRST_ROOM && placements.length === 0 && (
          <p className="hm-empty" role="status">
            {t("home.emptyRoom")}
          </p>
        )}
      </div>

      <div className="hm-shade" aria-hidden />
      <div className="hm-vignette" aria-hidden />
      <FilmGrain />

      {/* Categories that did not fit a bookcase (all of them on narrow screens, where the picture is cropped), plus the portals. */}
      <nav className="hm-dock" aria-label={t("home.allShelves")}>
        {categories.map((category) => (
          <button key={category.id} type="button" className="hm-pill" data-overflow={placed.has(category.id) ? undefined : ""} onClick={() => openCategory(category)}>
            {catName(category)}
          </button>
        ))}
        {room.picks && (
          <button type="button" className="hm-pill" onClick={openPicks}>
            {t("home.picks")}
          </button>
        )}
        {room.globe && (
          <button type="button" className="hm-pill" onClick={openGlobe} aria-haspopup="dialog">
            🌍 {t("globe.open")}
          </button>
        )}
        {room.armillary && (
          <button type="button" className="hm-pill" onClick={openTime} aria-haspopup="dialog">
            🔭 {t("time.kicker")}
          </button>
        )}
        {room.tree && (
          <button type="button" className="hm-pill" onClick={openForest} aria-haspopup="dialog">
            🌲 {t("forest.title")}
          </button>
        )}
        {room.favorites && (
          <button type="button" className="hm-pill" onClick={openFavorites} aria-haspopup="dialog">
            ⭐ {t("favorites.title")}
          </button>
        )}
        {room.hourglass && (
          <button type="button" className="hm-pill" onClick={openHourglass} aria-haspopup="dialog">
            ⏳ {t("hourglass.title")}
          </button>
        )}
        {room.telescope && (
          <button type="button" className="hm-pill" onClick={openSky} aria-haspopup="dialog">
            🔭 {t("sky.title")}
          </button>
        )}
        {room.writing && (
          <button type="button" className="hm-pill" onClick={openWriter} aria-haspopup="dialog">
            ✒️ {t("writing.title")}
          </button>
        )}
        {room.portals.map((portal) => (
          <button key={portal.id} type="button" className="hm-pill hm-pill--portal" onClick={() => goTo(portal.to)}>
            {portalLabel(portal.to)}
          </button>
        ))}
        <Link to="/books" className="hm-pill hm-pill--ghost">
          {t("home.counter")}
        </Link>
      </nav>

      <AccountBar />

      {reveal && <PicksReveal origin={reveal} onClose={closeReveal} />}
      {open && <ShelfInspector target={open} onClose={close} />}
      <Suspense fallback={null}>
        {forestOpen && <ForestWindow categories={categories} onOpenCategory={continueTale} onClose={closeForest} tale={tale ?? undefined} />}
        {writerOpen && <StoryWriterDialog onClose={closeWriter} />}
        {pickerOpen && <TalePicker tales={myTales} onPick={pickTale} onClose={closePicker} />}
        {skyOpen && <SkyDialog date={clock.date} weather={clock.weather} onScience={science ? skyToScience : undefined} onClose={closeSky} />}
        {hourglassOpen && <HourglassDialog onClose={closeHourglass} />}
        {timeOpen && <TimeSphereDialog onClose={closeTime} onPick={pickEraShelf} />}
        {globeOpen && <GlobeDialog onClose={closeGlobe} onPick={pickCountry} />}
      </Suspense>
      {/* The Home lives outside AppLayout, so it brings its own toasts (reservation results, errors). */}
      <Toaster />
    </main>
  );
}
