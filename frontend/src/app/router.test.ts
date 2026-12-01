import type { RouteObject } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { router } from "./router";

/** Every route of the table, however deep. */
function flat(routes: readonly RouteObject[]): RouteObject[] {
  return routes.flatMap((r) => [r, ...flat(r.children ?? [])]);
}

describe("route table", () => {
  const routes = flat(router.routes);

  it("keeps the Home in the first download, because it is the front door", () => {
    const home = routes.find((r) => r.path === "/")!;
    expect(home.element).toBeDefined();
    expect(home.lazy).toBeUndefined();
  });

  it("downloads every other screen only when someone goes there", () => {
    for (const path of ["entrada", "hall", "shelf/:slug", "login", "register", "books", "loans", "reservations", "fines", "dashboard"]) {
      const route = routes.find((r) => r.path === path || r.path === `/${path}`); // the front doors are written with a leading slash
      expect(route, path).toBeDefined();
      expect(typeof route!.lazy, path).toBe("function");
    }
  });
});
