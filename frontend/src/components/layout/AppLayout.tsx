import { BookOpen, LogOut, Moon, Sun } from "lucide-react";
import { NavLink, Outlet, Link } from "react-router-dom";

import { Toaster } from "@/components/Toaster";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { isStaff } from "@/features/auth/access";
import { useAuth } from "@/features/auth/hooks";
import { cn } from "@/lib/cn";
import { usePrefs } from "@/lib/i18n/store";
import { useT } from "@/lib/i18n/useT";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-accent",
    isActive ? "bg-accent text-accent-foreground" : "text-muted-foreground",
  );

export function AppLayout() {
  const { status, user, logout } = useAuth();
  const { t } = useT();
  const theme = usePrefs((s) => s.theme);
  const setTheme = usePrefs((s) => s.setTheme);

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main"
        className="sr-only rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {t("nav.skip")}
      </a>
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2 font-semibold">
              <BookOpen className="h-5 w-5" aria-hidden />
              {t("nav.library")}
            </Link>
            <nav aria-label={t("nav.main")} className="flex gap-1">
              <NavLink to="/hall" className={navLinkClass}>
                {t("nav.shelves")}
              </NavLink>
              <NavLink to="/books" className={navLinkClass}>
                {t("nav.books")}
              </NavLink>
              {user && (
                <>
                  <NavLink to="/loans" className={navLinkClass}>
                    {t("nav.loans")}
                  </NavLink>
                  <NavLink to="/reservations" className={navLinkClass}>
                    {t("nav.reservations")}
                  </NavLink>
                  <NavLink to="/fines" className={navLinkClass}>
                    {t("nav.fines")}
                  </NavLink>
                </>
              )}
              {isStaff(user) && (
                <NavLink to="/dashboard" className={navLinkClass}>
                  {t("nav.dashboard")}
                </NavLink>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" aria-label={theme === "dark" ? t("prefs.toLight") : t("prefs.toDark")} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
              {theme === "dark" ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
              <span className="hidden sm:inline">{theme === "dark" ? t("prefs.toLight") : t("prefs.toDark")}</span>
            </Button>
            {user ? (
              <>
                <span className="hidden text-sm sm:inline">{user.first_name || user.email}</span>
                <Badge variant="secondary">{user.role}</Badge>
                <Button variant="ghost" size="sm" onClick={() => void logout()}>
                  <LogOut className="h-4 w-4" aria-hidden />
                  {t("account.signOut")}
                </Button>
              </>
            ) : (
              status !== "loading" && (
                <Button asChild size="sm">
                  <Link to="/login">{t("account.signIn")}</Link>
                </Button>
              )
            )}
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-6 focus:outline-none">
        <Outlet />
      </main>

      <Toaster />
    </div>
  );
}
