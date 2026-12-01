import type { ComponentType } from "react";
import { Navigate, createBrowserRouter } from "react-router-dom";

import { STAFF_ROLES } from "@/features/auth/access";
import { ProtectedRoute } from "@/features/auth/components/ProtectedRoute";
import { HomePage } from "@/features/home/pages/HomePage";

/**
 * A route whose screen is downloaded only when someone goes there, so the Home (the front door) opens without the
 * catalogue, the loans, the dashboard... in its first download.
 */
const screen = <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) => ({
  lazy: async () => ({ Component: (await load())[name] }),
});

/**
 * Route table. `/` is the Library entrance; `/hall` and `/shelf/:slug` are the public browsing experience. The catalogue is public (the API allows anonymous reads); anything
 * that needs a session sits under <ProtectedRoute />. Role-restricted screens would use
 * <ProtectedRoute roles={STAFF_ROLES} /> the same way.
 */
export const router = createBrowserRouter([
  // Home: the point-and-click reading room, full screen, outside every layout.
  { path: "/", element: <HomePage /> },
  // The earlier "lit nook" entrance, kept as an alternative front door.
  { path: "/entrada", ...screen(() => import("@/features/library/components/LibraryEntrance"), "LibraryEntrance") },
  // The hall and the shelves share the photographed backdrop.
  {
    ...screen(() => import("@/features/library/components/LibraryLayout"), "LibraryLayout"),
    children: [
      { path: "hall", ...screen(() => import("@/features/library/pages/HallPage"), "HallPage") },
      { path: "shelf/:slug", ...screen(() => import("@/features/library/pages/ShelfPage"), "ShelfPage") },
    ],
  },
  // The classic screens ("counter mode"): catalogue management, loans, sign-in.
  {
    ...screen(() => import("@/components/layout/AppLayout"), "AppLayout"),
    children: [
      { path: "login", ...screen(() => import("@/features/auth/pages/LoginPage"), "LoginPage") },
      { path: "register", ...screen(() => import("@/features/auth/pages/RegisterPage"), "RegisterPage") },
      { path: "books", ...screen(() => import("@/features/books/pages/BooksListPage"), "BooksListPage") },
      {
        element: <ProtectedRoute />,
        children: [
          { path: "loans", ...screen(() => import("@/features/loans/pages/LoansPage"), "LoansPage") },
          { path: "reservations", ...screen(() => import("@/features/reservations/pages/ReservationsPage"), "ReservationsPage") },
          { path: "fines", ...screen(() => import("@/features/fines/pages/FinesPage"), "FinesPage") },
        ],
      },
      {
        element: <ProtectedRoute roles={STAFF_ROLES} />,
        children: [{ path: "dashboard", ...screen(() => import("@/features/dashboard/pages/DashboardPage"), "DashboardPage") }],
      },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
