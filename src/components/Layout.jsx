import { useCallback, useState } from "react";
import { Outlet } from "react-router";
import { Nav } from "./Nav";
import { SearchDialog } from "./SearchDialog";
import { Footer } from "./Footer";
import { ConstellationField } from "./ConstellationField";
import { HeimarmeneCompanion } from "./companion/HeimarmeneCompanion";
import { useCompanionPrefs } from "./companion/useCompanionPrefs";

export function Layout() {
  const { prefs } = useCompanionPrefs();
  const [searchOpen, setSearchOpen] = useState(false);
  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  return (
    <div className="relative flex min-h-screen flex-col">
      <div className="star-field pointer-events-none fixed inset-0 z-0 print:hidden">
        <ConstellationField className="h-full w-full" speed={prefs.starfieldSpeed} />
      </div>
      <div className="relative z-10 flex min-h-screen flex-col">
        <Nav onOpenSearch={openSearch} />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />
      </div>
      <HeimarmeneCompanion onOpenSearch={openSearch} />
      <SearchDialog open={searchOpen} onOpen={openSearch} onClose={closeSearch} />
    </div>
  );
}

// Framework-mode route modules (see src/routes.js's layout() call) are
// resolved by their default export.
export default Layout;
