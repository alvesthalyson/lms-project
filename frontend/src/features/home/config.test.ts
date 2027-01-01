import { describe, expect, it } from "vitest";

import { categoryKey, HOME_ROOMS, placeCategories, shapePoints, ROOM_ORDER, type Hotspot } from "./config";

function everyHotspot(): Array<[string, Hotspot]> {
  return ROOM_ORDER.flatMap((id) => {
    const room = HOME_ROOMS[id];
    return [...room.shelves, ...room.portals, ...(room.picks ? [room.picks] : []), ...(room.globe ? [room.globe] : []), ...(room.hourglass ? [room.hourglass] : []), ...(room.favorites ? [room.favorites] : []), ...(room.tree ? [room.tree] : []), ...(room.armillary ? [room.armillary] : []), ...(room.telescope ? [room.telescope] : []), ...(room.writing ? [room.writing] : [])].map((h): [string, Hotspot] => [id, h]);
  });
}

type Shape = ReadonlyArray<readonly [number, number]>;

function inside([x, y]: readonly [number, number], shape: Shape): boolean {
  let result = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [xi, yi] = shape[i]!;
    const [xj, yj] = shape[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) result = !result;
  }
  return result;
}

/** Whether two outlines meet: a corner of one lies inside the other. */
function shapesOverlap(a: Shape, b: Shape): boolean {
  return a.some((point) => inside(point, b)) || b.some((point) => inside(point, a));
}

describe("HOME_ROOMS", () => {
  it("keeps every hotspot inside its picture", () => {
    for (const [, h] of everyHotspot()) {
      expect(h.left).toBeGreaterThanOrEqual(0);
      expect(h.top).toBeGreaterThanOrEqual(0);
      expect(h.left + h.width).toBeLessThanOrEqual(1);
      expect(h.top + h.height).toBeLessThanOrEqual(1);
    }
  });

  it("has unique hotspot ids inside each room", () => {
    for (const id of ROOM_ORDER) {
      const room = HOME_ROOMS[id];
      const ids = [...room.shelves, ...room.portals, ...(room.picks ? [room.picks] : [])].map((h) => h.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("only has portals that lead to an existing room, and every room can be left", () => {
    for (const id of ROOM_ORDER) {
      expect(HOME_ROOMS[id].portals.length).toBeGreaterThan(0);
      for (const portal of HOME_ROOMS[id].portals) expect(HOME_ROOMS[portal.to]).toBeDefined();
    }
  });

  it("ties every bookcase of the signed room to one distinct category name", () => {
    const keys = HOME_ROOMS.library.shelves.map((h) => h.category);
    expect(keys.every(Boolean)).toBe(true);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toEqual(["poesia", "arte", "programacao", "ficcao", "ciencia", "historia", "filosofia", "romance"]);
  });
});

describe("placeCategories", () => {
  const cat = (id: number, name: string, slug = categoryKey(name)) => ({ id, name, slug });

  it("puts each category on the sign with its name, whatever the list order", () => {
    const { byRoom } = placeCategories([cat(1, "Romance"), cat(2, "Poesia"), cat(3, "Programação")]);
    const byId = Object.fromEntries(byRoom.library.map((p) => [p.spot.id, p.category.id]));
    expect(byId).toEqual({ "sign-poesia": 2, "sign-programacao": 3, "sign-romance": 1 });
  });

  it("matches by name without accents when the slug is different", () => {
    const { byRoom } = placeCategories([cat(9, "História", "hist-1")]);
    expect(byRoom.library.map((p) => p.spot.id)).toEqual(["sign-historia"]);
  });

  it("leaves unknown categories for the dock", () => {
    const all = [cat(1, "Poesia"), cat(2, "Culinária"), cat(3, "Viagens"), cat(4, "Mistério")];
    const { byRoom, placed } = placeCategories(all);
    expect(byRoom.library.map((p) => p.category.id)).toEqual([1]);
    expect(byRoom.upstairs.map((p) => p.spot.id)).toEqual(["sign-misterio"]);
    expect(placed.has(2)).toBe(false); // only in the dock
  });
});

describe("the ground floor", () => {
  it("has the plaques painted in English and Japanese, in the light and in the night picture", () => {
    const room = HOME_ROOMS.library;
    expect(room.backgroundByLang).toEqual({ en: "/biblioteca-en.jpg", ja: "/biblioteca-ja.jpg" });
    expect(room.backgroundDarkByLang).toEqual({ en: "/biblioteca-noite-en.jpg", ja: "/biblioteca-noite-ja.jpg" });
  });
});

describe("the second floor", () => {
  it("has the plaques painted in English and Japanese too", () => {
    expect(HOME_ROOMS.upstairs.backgroundByLang).toEqual({ en: "/sala-2-en.jpg", ja: "/sala-2-ja.jpg" });
  });

  it("has a night picture too, in all three languages", () => {
    const room = HOME_ROOMS.upstairs;
    expect(room.backgroundDark).toBe("/sala-2-noite.jpg");
    expect(room.backgroundDarkByLang).toEqual({ en: "/sala-2-noite-en.jpg", ja: "/sala-2-noite-ja.jpg" });
  });

  it("has the stained-glass tree upstairs, round and at the back of the hall, clear of the other objects", () => {
    const tree = HOME_ROOMS.upstairs.tree!;
    expect(tree.shape!.length).toBeGreaterThanOrEqual(16);
    expect(Math.abs(tree.width * 1672 - tree.height * 941)).toBeLessThan(6); // a circle on the 1672x941 picture
    const middle = tree.left + tree.width / 2;
    expect(middle).toBeGreaterThan(0.38);
    expect(middle).toBeLessThan(0.48);
    expect(HOME_ROOMS.upstairs.globe).toBeUndefined();
    expect(HOME_ROOMS.library.tree).toBeUndefined();
  });

  it("has the open book of favourites upstairs, wider than tall and clear of the hourglass", () => {
    const book = HOME_ROOMS.upstairs.favorites!;
    const glass = HOME_ROOMS.upstairs.hourglass!;
    expect(book.shape!.length).toBeGreaterThan(8);
    expect(book.width).toBeGreaterThan(book.height);
    // their boxes touch at a corner, but the shapes themselves do not meet
    expect(shapesOverlap(book.shape!, glass.shape!)).toBe(false);
    expect(book.left + book.width).toBeGreaterThan(glass.left + glass.width);
    expect(HOME_ROOMS.library.favorites).toBeUndefined();
  });

  it("has the hourglass upstairs, outlined along its own shape", () => {
    const hourglass = HOME_ROOMS.upstairs.hourglass!;
    expect(hourglass.shape!.length).toBeGreaterThan(8);
    expect(hourglass.height).toBeGreaterThan(hourglass.width); // taller than wide, like the real one
    expect(HOME_ROOMS.library.hourglass).toBeUndefined();
  });

  it("has the old globe on the ground floor, at the left, outlined along its own shape", () => {
    const globe = HOME_ROOMS.library.globe!;
    expect(globe.shape!.length).toBeGreaterThan(24); // follows the sphere, the ring, the arm, the neck and the base
    expect(globe.left).toBe(0); // it is cut by the left edge of the picture
    expect(globe.left + globe.width).toBeLessThan(0.1); // and stays on the left
    expect(globe.top).toBeGreaterThan(0.4); // in the lower half, on the desk
    expect(HOME_ROOMS.upstairs.globe).toBeUndefined(); // the armillary sphere upstairs is no longer a button
    const book = HOME_ROOMS.library.picks!;
    expect(globe.left + globe.width).toBeLessThan(book.left); // clear of the open book beside it
  });

  it("has two bookcases on the right and two at the back for the four extra categories", () => {
    expect(HOME_ROOMS.upstairs.shelves.map((s) => s.category)).toEqual(["fantasia", "aventura", "misterio", "biografia"]);
    expect(HOME_ROOMS.upstairs.signs).toBe(true);
  });
});

describe("outlines", () => {
  const shaped = (): Array<[string, Hotspot]> => everyHotspot().filter(([, h]) => h.shape);
  const staircase = HOME_ROOMS.library.portals[0]!;

  it("gives every plaque, the open book and the staircase of the signed room their own outline", () => {
    const room = HOME_ROOMS.library;
    for (const h of [...room.shelves, ...room.portals, room.picks!]) expect(h.shape?.length, h.id).toBeGreaterThanOrEqual(4);
    expect(staircase.shape!.length).toBeGreaterThan(8);
    expect(room.picks!.shape!.length).toBeGreaterThan(8);
  });

  it("keeps each outline inside its own box, which is its bounding box", () => {
    for (const [, h] of shaped()) {
      const xs = h.shape!.map(([x]) => x);
      const ys = h.shape!.map(([, y]) => y);
      expect(Math.min(...xs)).toBeCloseTo(h.left, 3);
      expect(Math.max(...xs)).toBeCloseTo(h.left + h.width, 3);
      expect(Math.min(...ys)).toBeCloseTo(h.top, 3);
      expect(Math.max(...ys)).toBeCloseTo(h.top + h.height, 3);
    }
  });

  it("turns an outline into 0..100 points of the box, and leaves plain rectangles alone", () => {
    for (const [, h] of shaped()) {
      const points = shapePoints(h)!.split(" ").map((p) => p.split(",").map(Number) as [number, number]);
      expect(points).toHaveLength(h.shape!.length);
      for (const [x, y] of points) {
        expect(x).toBeGreaterThanOrEqual(-0.5);
        expect(x).toBeLessThanOrEqual(100.5);
        expect(y).toBeGreaterThanOrEqual(-0.5);
        expect(y).toBeLessThanOrEqual(100.5);
      }
    }
    expect(shapePoints({ id: "plain", left: 0.1, top: 0.1, width: 0.1, height: 0.1, rotate: 0, skewY: 0 })).toBeNull();
  });
});

describe("the mood of the rooms", () => {
  const rect = (b: { left: number; top: number; width: number; height: number }): Shape => [
    [b.left, b.top],
    [b.left + b.width, b.top],
    [b.left + b.width, b.top + b.height],
    [b.left, b.top + b.height],
  ];

  it("keeps the sunbeams and the window glass inside the picture", () => {
    for (const id of ROOM_ORDER) {
      const a = HOME_ROOMS[id].atmosphere;
      expect(a, id).toBeDefined();
      for (const box of [a!.beams, ...(a!.glass ? [a!.glass] : [])]) {
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.left + box.width).toBeLessThanOrEqual(1);
        expect(box.top + box.height).toBeLessThanOrEqual(1);
      }
      expect(a!.rose.x).toBeGreaterThan(0);
      expect(a!.rose.x).toBeLessThan(1);
    }
  });

  it("has weather glass on the ground floor, away from every clickable place", () => {
    expect(HOME_ROOMS.upstairs.atmosphere?.glass).toBeUndefined(); // upstairs the weather shows in the round `tree` window
    const glass = HOME_ROOMS.library.atmosphere!.glass!;
    expect(glass.shape!.length).toBeGreaterThan(8);
    for (const [id, hotspot] of everyHotspot()) {
      if (id !== "library" || hotspot === glass) continue;
      const shape = hotspot.shape ?? rect(hotspot);
      expect(shapesOverlap(glass.shape!, shape), hotspot.id).toBe(false);
    }
  });

  it("rings the round window upstairs exactly where the glass is", () => {
    const glass = HOME_ROOMS.upstairs.tree!;
    const rose = HOME_ROOMS.upstairs.atmosphere!.rose;
    expect(rose.x).toBeCloseTo(glass.left + glass.width / 2, 2);
    expect(rose.y).toBeCloseTo(glass.top + glass.height / 2, 2);
  });
});

describe("the armillary sphere", () => {
  it("is upstairs, round-ish, and clear of every other clickable place", () => {
    expect(HOME_ROOMS.library.armillary).toBeUndefined();
    const sphere = HOME_ROOMS.upstairs.armillary!;
    expect(sphere.shape!.length).toBeGreaterThan(8);
    for (const [id, hotspot] of everyHotspot()) {
      if (id !== "upstairs" || hotspot.id === sphere.id) continue;
      expect(shapesOverlap(sphere.shape!, hotspot.shape ?? [[hotspot.left, hotspot.top], [hotspot.left + hotspot.width, hotspot.top], [hotspot.left + hotspot.width, hotspot.top + hotspot.height], [hotspot.left, hotspot.top + hotspot.height]]), hotspot.id).toBe(false);
    }
  });
});

describe("the third floor (observatory)", () => {
  const room = HOME_ROOMS.observatory;

  it("is reached by the spiral staircase of the second floor, and leads back down by its stairwell", () => {
    expect(HOME_ROOMS.upstairs.portals.some((p) => p.to === "observatory")).toBe(true);
    expect(room.portals.map((p) => p.to)).toEqual(["upstairs"]);
    expect(HOME_ROOMS.library.portals.some((p) => p.to === "observatory")).toBe(false);
  });

  it("has a hotspot on each painted plaque, with a category of its own (none of them Science)", () => {
    expect(room.shelves.map((shelf) => shelf.category)).toEqual(["astronomia", "mapas-celestes", "astronomia", "registros-lunares"]);
    const all = [
      { id: 1, name: "Ciência", slug: "ciencia" },
      { id: 2, name: "Astronomia", slug: "astronomia" },
      { id: 3, name: "Mapas Celestes", slug: "mapas-celestes" },
      { id: 4, name: "Registros Lunares", slug: "registros-lunares" },
    ];
    const { byRoom } = placeCategories(all);
    expect(byRoom.observatory.map((p) => p.category.id)).toEqual([2, 3, 2, 4]);
    expect(byRoom.library.some((p) => p.category.id === 1)).toBe(true);
  });

  it("keeps the plaques small, as on the lower floors: no hotspot covers a whole bookcase", () => {
    for (const shelf of room.shelves) expect(shelf.width * shelf.height).toBeLessThan(0.02);
  });

  it("leaves a bookcase empty until its category exists, and never fills it with another one", () => {
    const { byRoom } = placeCategories([{ id: 1, name: "Ciência", slug: "ciencia" }]);
    expect(byRoom.observatory).toEqual([]);
  });

  it("has the telescope only here, outlined along its own shape", () => {
    expect(room.telescope?.shape?.length).toBeGreaterThan(8);
    expect(HOME_ROOMS.library.telescope).toBeUndefined();
    expect(HOME_ROOMS.upstairs.telescope).toBeUndefined();
  });

  it("has the writing desk only here, outlined and clear of the telescope", () => {
    expect(room.writing?.shape?.length).toBeGreaterThan(8);
    expect(HOME_ROOMS.library.writing).toBeUndefined();
    expect(HOME_ROOMS.upstairs.writing).toBeUndefined();
    const box = (h: Hotspot) => [h.left, h.top, h.left + h.width, h.top + h.height] as const;
    const [a, b] = [box(room.writing!), box(room.telescope!)];
    expect(a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1]).toBe(true);
  });

  it("opens the time sphere with the orrery", () => {
    expect(room.armillary?.id).toBe("orrery");
  });
});
