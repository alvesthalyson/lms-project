/**
 * Configuration of the point-and-click Home: the rooms, their pictures and where things are in them.
 *
 * - Replace `public/sua-imagem-de-fundo.jpg` / `public/sala-2.jpg` (or change the URLs) to use other pictures.
 * - If a picture has a different aspect ratio, update its `aspect` and re-measure its hotspots.
 * - The pictures are cover-fitted, so on screens squarer than the picture its left and right edges are
 *   cropped: keep hotspots (and their labels) within roughly 8%..92% horizontally so they stay visible.
 */

/**
 * A clickable area, as fractions (0..1) of the picture.
 * `rotate` / `skewY` tilt its label (degrees) so the text lies in the plane of the shelf it names.
 */
export interface Hotspot {
  /** Short name of the place in the picture, used only for documentation/tests. */
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
  /** Clockwise is positive. */
  rotate: number;
  skewY: number;
  /**
   * For a bookcase with a sign painted in the picture: the category it belongs to (the slug, or the name
   * without accents). Such a hotspot always opens that category, whatever the order of the API list.
   */
  category?: string;
  /** With `category`: the category may already stand on another bookcase (the same shelf painted twice, as the astronomy ones). */
  again?: boolean;
  /**
   * Outline of the clickable area, as [x, y] fractions of the picture, so a plaque, a book or a staircase
   * is clickable (and glows) along its own borders and not as a rectangle. The hotspot box must be the
   * bounding box of these points. Without it the hotspot is a plain rectangle.
   */
  shape?: ReadonlyArray<readonly [number, number]>;
}

/** Pixel size of the pictures, in which the outlines below were traced. */
const LIBRARY_PX = { w: 1850, h: 850 } as const;
const UPSTAIRS_PX = { w: 1672, h: 941 } as const;
const OBSERVATORY_PX = { w: 1760, h: 894 } as const;

/** Turn an outline traced in picture pixels into a hotspot box plus `shape` (fractions of the picture). */
function traced(
  points: ReadonlyArray<readonly [number, number]>,
  px: { readonly w: number; readonly h: number } = LIBRARY_PX,
): Pick<Hotspot, "left" | "top" | "width" | "height" | "shape"> {
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return {
    left: x0 / px.w,
    top: y0 / px.h,
    width: (x1 - x0) / px.w,
    height: (y1 - y0) / px.h,
    shape: points.map(([x, y]) => [x / px.w, y / px.h] as const),
  };
}

/** A box in the picture, as fractions (0..1) of it. */
export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Where the mood of the room (festive lights, sunbeams, weather in the glass) goes in each picture. */
export interface RoomAtmosphere {
  /** A round window, where the festive lights make a ring: centre and radius, as fractions of the picture's width/height/width. */
  rose: { x: number; y: number; r: number };
  /** A string of festive lights hung across the top: start, a point that bends it, end (fractions of the picture). */
  swag: { from: readonly [number, number]; bend: readonly [number, number]; to: readonly [number, number] };
  /** Where the sunbeams fall: the dust of the air shows there. */
  beams: Box;
  /** The round window at the back of the ground floor, where the weather shows (upstairs it is the round `tree` window). */
  glass?: Hotspot;
}

/** A box given in picture pixels. */
function boxOf(px: { readonly w: number; readonly h: number }, x: number, y: number, w: number, h: number): Box {
  return { left: x / px.w, top: y / px.h, width: w / px.w, height: h / px.h };
}

export type RoomId = "library" | "upstairs" | "observatory";

/** A hotspot that takes the visitor to another room (a staircase, a doorway). */
export interface Portal extends Hotspot {
  to: RoomId;
  /** Accessible name, and the text of the label when the portal is not `glow`. */
  label: string;
  /** Show only a soft golden glow (no text) instead of a label. */
  glow?: boolean;
}

export interface Room {
  id: RoomId;
  background: string;
  /** Picture for the dark theme (a night version of the same scene, so every hotspot stays in place). Defaults to `background`. */
  backgroundDark?: string;
  /** Pictures for other languages (key: language code), for rooms whose painted plaques carry text. Falls back to `background`. */
  backgroundByLang?: Readonly<Record<string, string>>;
  /** The same for the dark theme (night picture). */
  backgroundDarkByLang?: Readonly<Record<string, string>>;
  /** Width / height of the picture. */
  aspect: number;
  /** Bookcases. Categories from the API are assigned to them in order, across rooms. */
  shelves: readonly Hotspot[];
  portals: readonly Portal[];
  /** The "Indicação" book, if this room has one. */
  picks?: Hotspot;
  /** The old globe of the ground floor: opens the globe ("Literary journey"). */
  globe?: Hotspot;
  /** The armillary sphere: lets the reader travel to an era of books. */
  armillary?: Hotspot;
  /** The hourglass: opens the reader's loans and when each is due. */
  hourglass?: Hotspot;
  /** The great telescope: opens the sky of today (moon, constellation, weather). */
  telescope?: Hotspot;
  /** The star chart with the quill and the inkwell: opens the writing desk, where readers write their own tales. */
  writing?: Hotspot;
  /** The stained-glass tree at the back: opens the oak of categories. */
  tree?: Hotspot;
  /** The great open book on the desk: the reader's favourites (wish list). */
  favorites?: Hotspot;
  /** Where the lights, the dust of the sunbeams and the weather in the window go in this picture. */
  atmosphere?: RoomAtmosphere;
  /** The names are painted in the picture (signs, the open book): the text labels stay invisible (screen readers only). */
  signs?: boolean;
}

// The ground floor. The picture has the category names painted on wooden signs, so each hotspot sits on
// its sign and is tied to its category by name (see `category`). Outlines are traced on the 1850x850 picture.
const LIBRARY: Room = {
  id: "library",
  background: "/biblioteca.jpg", // light theme: the warm, bright picture
  backgroundDark: "/biblioteca-noite.jpg", // dark theme: the same room at night, recoloured
  // the painted plaques of the eight shelves in English and Japanese (the book "Indicação" stays as painted)
  backgroundByLang: { en: "/biblioteca-en.jpg", ja: "/biblioteca-ja.jpg" },
  backgroundDarkByLang: { en: "/biblioteca-noite-en.jpg", ja: "/biblioteca-noite-ja.jpg" },
  aspect: 1850 / 850,
  atmosphere: {
    rose: { x: 1050 / 1850, y: 307 / 850, r: 60 / 1850 },
    swag: { from: [-10 / 1850, 20 / 850], bend: [925 / 1850, 190 / 850], to: [1860 / 1850, 20 / 850] },
    beams: boxOf(LIBRARY_PX, 870, 190, 420, 400),
    glass: { id: "back-window", rotate: 0, skewY: 0, ...traced([[1105, 307], [1103, 321], [1098, 334], [1089, 346], [1078, 355], [1064, 360], [1050, 362], [1036, 360], [1022, 355], [1011, 346], [1002, 334], [997, 321], [995, 307], [997, 293], [1002, 280], [1011, 268], [1022, 259], [1036, 254], [1050, 252], [1064, 254], [1078, 259], [1089, 268], [1098, 280], [1103, 293]], LIBRARY_PX) },
  },
  signs: true,
  shelves: [
    { id: "sign-poesia", category: "poesia", rotate: 0, skewY: 0, ...traced([[152, 175], [239, 199], [239, 278], [152, 260]]) },
    { id: "sign-arte", category: "arte", rotate: 0, skewY: 0, ...traced([[120, 321], [241, 341], [241, 384], [122, 364]]) },
    { id: "sign-programacao", category: "programacao", rotate: 0, skewY: 0, ...traced([[1661, 90], [1843, 27], [1843, 84], [1663, 143]]) },
    { id: "sign-ficcao", category: "ficcao", rotate: 0, skewY: 0, ...traced([[1622, 355], [1743, 333], [1743, 386], [1623, 401]]) },
    { id: "sign-ciencia", category: "ciencia", rotate: 0, skewY: 0, ...traced([[1346, 373], [1436, 364], [1437, 396], [1348, 403]]) },
    { id: "sign-historia", category: "historia", rotate: 0, skewY: 0, ...traced([[1158, 413], [1238, 411], [1238, 432], [1158, 434]]) },
    { id: "sign-filosofia", category: "filosofia", rotate: 0, skewY: 0, ...traced([[714, 420], [819, 426], [820, 449], [716, 449]]) },
    { id: "sign-romance", category: "romance", rotate: 0, skewY: 0, ...traced([[1597, 601], [1707, 608], [1708, 651], [1593, 637]]) },
  ],
  portals: [
    // the spiral staircase, clickable along its own outline (it follows the two handrails that go down and the steps, ignoring the lamp posts): no text, just a golden glow
    { id: "spiral-staircase", to: "upstairs", label: "Subir ao segundo andar", glow: true, rotate: 0, skewY: 0, ...traced([
        [560, 210], [600, 226], [640, 243], [666, 257], [689, 276], [700, 294],
        [702, 308], [690, 321], [675, 329], [655, 343], [639, 356], [620, 364],
        [603, 372], [585, 380], [570, 388], [556, 398], [556, 450], [557, 520],
        [557, 545], [557, 584], [567, 598], [594, 614], [627, 637], [621, 656],
        [599, 668], [571, 677], [520, 681], [420, 682], [330, 682], [294, 675],
        [306, 586], [306, 490], [318, 480], [337, 474], [346, 459], [361, 446],
        [378, 434], [396, 426], [414, 417], [431, 409], [449, 403], [466, 396],
        [484, 389], [502, 381], [519, 373], [534, 362], [546, 351], [555, 339],
        [559, 291], [560, 250],
    ]) },
  ],
  // the open book on the foreground desk, with "Indicação" written on its pages. It is not a category.
  picks: { id: "open-book", rotate: 0, skewY: 0, ...traced([
        [200, 706], [212, 702], [228, 700], [250, 696], [275, 694], [300, 693],
        [318, 698], [330, 706], [345, 700], [365, 697], [385, 697], [405, 702],
        [425, 710], [445, 720], [465, 730], [485, 741], [505, 754], [520, 766],
        [532, 775], [530, 781], [515, 782], [485, 783], [450, 785], [420, 792],
        [405, 797], [380, 797], [350, 798], [320, 800], [290, 803], [270, 810],
        [255, 818], [248, 816], [235, 800], [220, 780], [208, 760], [202, 740],
        [200, 720],
  ]) },
  // the old terrestrial globe on its brass stand at the left of the foreground: the globe of the literary journey
  globe: { id: "library-globe", rotate: 0, skewY: 0, ...traced([
        [0, 404], [30, 400], [60, 398], [82, 403], [100, 413], [115, 427], [127, 441], [136, 457],
        [142, 473], [144, 490], [152, 498], [162, 501], [164, 506], [160, 512], [143, 517], [135, 530],
        [130, 545], [121, 560], [110, 574], [98, 580], [80, 587], [76, 597], [79, 607], [88, 616],
        [98, 624], [108, 633], [115, 642], [117, 649], [100, 653], [50, 654], [0, 654],
  ]) },
};

// The second floor: the blue, magical library, with a round stairwell in the floor leading back down.
const UPSTAIRS: Room = {
  id: "upstairs",
  background: "/sala-2.jpg", // Portuguese plaques
  backgroundByLang: { en: "/sala-2-en.jpg", ja: "/sala-2-ja.jpg" }, // the same room with the plaques in English and Japanese
  backgroundDark: "/sala-2-noite.jpg", // counter mode: the same room at night
  backgroundDarkByLang: { en: "/sala-2-noite-en.jpg", ja: "/sala-2-noite-ja.jpg" },
  aspect: 1672 / 941,
  atmosphere: {
    rose: { x: 718 / 1672, y: 240 / 941, r: 88 / 1672 },
    swag: { from: [-10 / 1672, 40 / 941], bend: [836 / 1672, 230 / 941], to: [1682 / 1672, 40 / 941] },
    beams: boxOf(UPSTAIRS_PX, 520, 330, 380, 310),
  },
  signs: true,
  // painted category plaques of the second floor (same look as the ground floor): two on the right bookcases, two at the back
  shelves: [
    { id: "sign-fantasia", category: "fantasia", rotate: 0, skewY: 0, ...traced([[1084, 434], [1178, 414], [1178, 446], [1084, 466]], UPSTAIRS_PX) },
    { id: "sign-aventura", category: "aventura", rotate: 0, skewY: 0, ...traced([[1544, 332], [1664, 298], [1664, 342], [1544, 376]], UPSTAIRS_PX) },
    { id: "sign-misterio", category: "misterio", rotate: 0, skewY: 0, ...traced([[448, 447], [534, 447], [534, 478], [448, 478]], UPSTAIRS_PX) },
    { id: "sign-biografia", category: "biografia", rotate: 0, skewY: 0, ...traced([[890, 442], [962, 442], [962, 470], [890, 470]], UPSTAIRS_PX) },
  ],
  // the hourglass on the desk beside the lamp: time running out, so it shows the loans and their due dates
  hourglass: { id: "hourglass", rotate: 0, skewY: 0, ...traced([[1051, 602], [1087, 602], [1088, 608], [1084, 610], [1084, 650], [1086, 660], [1082, 666], [1055, 667], [1051, 660], [1055, 650], [1055, 610], [1051, 607]], UPSTAIRS_PX) },
  // the open book of constellations on the desk: the reader's own favourites, spread open
  favorites: { id: "favorites-book", rotate: 0, skewY: 0, ...traced([[1080, 728], [1105, 708], [1147, 680], [1180, 665], [1203, 663], [1263, 668], [1287, 665], [1370, 670], [1387, 675], [1403, 692], [1390, 703], [1357, 750], [1348, 755], [1300, 745], [1223, 739], [1193, 736], [1137, 730], [1083, 732]], UPSTAIRS_PX) },
  // the round stained-glass window with the tree of life at the back of the hall: a tree of glass, a leaf for each category
  // the golden armillary sphere on the desk at the right: it picks an era of books (traced on the 1672x941 picture)
  armillary: { id: "armillary-sphere", rotate: 0, skewY: 0, ...traced([[1527, 441], [1550, 446], [1568, 458], [1580, 478], [1584, 500], [1579, 522], [1566, 540], [1550, 552], [1548, 565], [1556, 574], [1560, 582], [1500, 584], [1500, 574], [1507, 565], [1505, 552], [1489, 540], [1476, 522], [1471, 500], [1475, 478], [1487, 458], [1505, 446]], UPSTAIRS_PX) },
  tree: { id: "tree-window", rotate: 0, skewY: 0, ...traced([[800, 240], [797, 261], [789, 281], [776, 298], [759, 311], [739, 319], [718, 322], [697, 319], [677, 311], [660, 298], [647, 281], [639, 261], [636, 240], [639, 219], [647, 199], [660, 182], [677, 169], [697, 161], [718, 158], [739, 161], [759, 169], [776, 182], [789, 199], [797, 219]], UPSTAIRS_PX) },
  portals: [
    // the spiral staircase that climbs into the tree at the left: the way up to the observatory (outline traced on the 1672x941 picture)
    { id: "staircase-up", to: "observatory", label: "Subir ao terceiro andar", glow: true, rotate: 0, skewY: 0, ...traced([
        [21, 454], [50, 397], [114, 369], [193, 351], [286, 327], [304, 276], [336, 219], [386, 158], [464, 147], [532, 183],
        [557, 247], [550, 301], [514, 336], [461, 347], [421, 369], [386, 411], [414, 476], [436, 526], [457, 583], [471, 647],
        [486, 697], [443, 733], [336, 769], [186, 769], [104, 772], [104, 697], [171, 669], [196, 597], [171, 547], [107, 511], [43, 490],
    ], UPSTAIRS_PX) },
    // the steps that go down through the round stairwell in the floor: the way back down (clickable along the outline drawn by hand on the 1672x941 picture)
    { id: "staircase-down", to: "library", label: "Descer ao andar de baixo", glow: true, rotate: 0, skewY: 0, ...traced([
        [543, 676], [542, 738], [544, 759], [548, 762], [551, 771], [551, 789],
        [549, 791], [562, 793], [567, 797], [601, 803], [608, 807], [625, 807],
        [647, 813], [664, 813], [692, 820], [831, 825], [816, 812], [797, 805],
        [790, 806], [783, 801], [783, 783], [768, 770], [736, 750], [687, 727],
        [679, 726], [658, 716], [614, 702], [593, 692], [576, 688], [547, 674],
    ], UPSTAIRS_PX) },
  ],
};

// The third floor: an observatory under a glass dome in the crown of the tree (1760x894 picture, night all the time).
// It is the top floor: the only way out is the round stairwell in the floor, at the left.
const OBSERVATORY: Room = {
  id: "observatory",
  background: "/sala-3.jpg",
  aspect: 1760 / 894,
  signs: true,
  // the painted plaques of the observatory, as on the lower floors: each hotspot sits on a plaque, not on the bookcase.
  // (Three desk plaques had garbled lettering and no category: their text was painted out of the picture.)
  shelves: [
    { id: "plaque-astronomia", category: "astronomia", rotate: 0, skewY: 0, ...traced([[80, 282], [173, 305], [172, 334], [80, 308]], OBSERVATORY_PX) },
    { id: "plaque-mapas", category: "mapas-celestes", rotate: 0, skewY: 0, ...traced([[73, 342], [166, 362], [165, 387], [72, 369]], OBSERVATORY_PX) },
    { id: "plaque-astronomia-2", category: "astronomia", again: true, rotate: 0, skewY: 0, ...traced([[1580, 320], [1679, 287], [1693, 297], [1686, 320], [1585, 345], [1575, 333]], OBSERVATORY_PX) },
    { id: "plaque-lunar", category: "registros-lunares", rotate: 0, skewY: 0, ...traced([[1577, 696], [1699, 718], [1703, 745], [1582, 730]], OBSERVATORY_PX) },
  ],
  // the great brass telescope in the middle of the floor
  telescope: { id: "telescope", rotate: 0, skewY: 0, ...traced([
      [993, 312], [1000, 326], [985, 350], [930, 455], [948, 490], [950, 540], [975, 590], [960, 640], [965, 665], [1008, 700],
      [1008, 725], [960, 750], [830, 750], [786, 725], [790, 705], [830, 680], [858, 660], [865, 590], [830, 585], [795, 590],
      [800, 560], [840, 490], [870, 430], [920, 390], [955, 330],
    ], OBSERVATORY_PX) },
  // the unrolled star chart, the quill and the inkwell on the left desk: the writing desk
  writing: { id: "writing", rotate: 0, skewY: 0, ...traced([
      [110, 765], [125, 720], [300, 705], [440, 708], [450, 740], [520, 745], [560, 700], [580, 740], [610, 755], [700, 765],
      [720, 780], [600, 820], [400, 860], [200, 865], [170, 820],
    ], OBSERVATORY_PX) },
  // the orrery with its planet and golden rings on the left desk: it picks an era of books, like the armillary sphere downstairs
  armillary: { id: "orrery", rotate: 0, skewY: 0, ...traced([
      [10, 540], [40, 500], [110, 470], [190, 460], [250, 470], [275, 500], [270, 540], [230, 570], [200, 590], [205, 640],
      [220, 660], [100, 660], [140, 620], [145, 590], [80, 585], [30, 570],
    ], OBSERVATORY_PX) },
  atmosphere: {
    rose: { x: 0.5, y: 0.255, r: 0.12 },
    swag: { from: [0.04, 0.1], bend: [0.5, 0.045], to: [0.96, 0.1] },
    beams: boxOf(OBSERVATORY_PX, 555, 100, 655, 500),
    // the arched dome window: the weather of the day shows in its sky
    glass: { id: "dome-window", rotate: 0, skewY: 0, ...traced([
        [660, 345], [662, 260], [690, 170], [740, 95], [815, 40], [900, 20], [985, 40], [1060, 95], [1110, 170], [1135, 260], [1138, 345],
      ], OBSERVATORY_PX) },
  },
  portals: [
    // the round stairwell in the floor, railed, at the left: the way back down to the second floor
    { id: "stairwell-down", to: "upstairs", label: "Descer ao andar de baixo", glow: true, rotate: 0, skewY: 0, ...traced([
        [345, 625], [400, 585], [500, 565], [620, 563], [700, 570], [730, 600], [728, 655], [700, 690], [600, 705], [480, 705],
        [400, 690], [350, 665],
      ], OBSERVATORY_PX) },
  ],
};

export const HOME_ROOMS: Readonly<Record<RoomId, Room>> = { library: LIBRARY, upstairs: UPSTAIRS, observatory: OBSERVATORY };
export const FIRST_ROOM: RoomId = "library";

/** Room order, for assigning categories to shelves. */
export const ROOM_ORDER: readonly RoomId[] = ["library", "upstairs", "observatory"];

/** Total number of shelves across all rooms: more categories than this only appear in the bottom buttons. */
export const TOTAL_SHELVES = ROOM_ORDER.reduce((sum, id) => sum + HOME_ROOMS[id].shelves.filter((h) => !h.again).length, 0);

/** Index of the first category shown in a room (the rooms are filled one after the other). */
export function firstCategoryIndex(room: RoomId): number {
  let offset = 0;
  for (const id of ROOM_ORDER) {
    if (id === room) return offset;
    offset += HOME_ROOMS[id].shelves.filter((h) => !h.again).length;
  }
  return offset;
}

/** Lowercase, no accents: "Programação" -> "programacao". */
export function categoryKey(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

interface CategoryLike {
  id: number;
  name: string;
  slug: string;
}

export interface Placement<C extends CategoryLike = CategoryLike> {
  spot: Hotspot;
  category: C;
}

/**
 * Decide which category stands on which bookcase.
 * 1. A bookcase with a painted sign takes the category that has that name.
 * 2. The other bookcases (unsigned rooms) take the remaining categories, room after room, in list order.
 * Categories left over appear only in the bottom dock.
 */
export function placeCategories<C extends CategoryLike>(categories: readonly C[]): { byRoom: Record<RoomId, Placement<C>[]>; placed: Set<number> } {
  const byRoom: Record<RoomId, Placement<C>[]> = { library: [], upstairs: [], observatory: [] };
  const placed = new Set<number>();

  for (const roomId of ROOM_ORDER) {
    for (const spot of HOME_ROOMS[roomId].shelves) {
      if (!spot.category) continue;
      const category = categories.find(
        (c) => (spot.again || !placed.has(c.id)) && (categoryKey(c.slug) === spot.category || categoryKey(c.name) === spot.category),
      );
      if (category) {
        byRoom[roomId].push({ spot, category });
        placed.add(category.id);
      }
    }
  }
  const rest = categories.filter((c) => !placed.has(c.id));
  let next = 0;
  for (const roomId of ROOM_ORDER) {
    for (const spot of HOME_ROOMS[roomId].shelves) {
      if (spot.category) continue;
      const category = rest[next];
      if (!category) return { byRoom, placed };
      next += 1;
      byRoom[roomId].push({ spot, category });
      placed.add(category.id);
    }
  }
  return { byRoom, placed };
}

/** The outline of a hotspot as SVG `points` in its own box (0..100 on both axes), or null for a plain rectangle. */
export function shapePoints(spot: Hotspot): string | null {
  if (!spot.shape || spot.shape.length < 3) return null;
  const pct = (value: number): string => (Math.round(value * 100) / 100).toString();
  return spot.shape
    .map(([x, y]) => `${pct(((x - spot.left) / spot.width) * 100)},${pct(((y - spot.top) / spot.height) * 100)}`)
    .join(" ");
}
