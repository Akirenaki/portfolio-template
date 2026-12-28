import { StrictMode, useEffect } from "react";
import { isBot } from "isbot";
import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration, useLocation, useMatches } from "react-router";
import { CorruptedScreen } from "./components/CorruptedScreen";
import { GlobalLocksProvider } from "./components/GlobalLocks";
import { createVisitQueue, isPrintButtonVisit, landingReferrer, pathToCount } from "./lib/analytics";
import { startVisitGate } from "./lib/visit-gate";
import "./index.css";

// Layout wraps both the page (the default export below) and any error
// boundary, so the <html> shell - and everything in <head> - is present
// even on a route that throws. This is where charSet/viewport live
// directly as plain tags rather than through `meta`, per React Router's
// own recommendation: those two never vary per route, so there's no
// merge-order problem to avoid by keeping them out of the meta export.
export function Layout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        {/* Declared explicitly so the site-root /favicon.ico convention and the
            declared icons agree. Google wants a multiple of 48px (48 and 192 here). */}
        <link rel="icon" href={`${import.meta.env.BASE_URL}favicon.ico`} sizes="48x48" />
        <link rel="icon" type="image/png" sizes="48x48" href={`${import.meta.env.BASE_URL}assets/favicon-48.png`} />
        <link rel="icon" type="image/png" sizes="192x192" href={`${import.meta.env.BASE_URL}assets/favicon-192.png`} />
        <link rel="apple-touch-icon" href={`${import.meta.env.BASE_URL}assets/apple-touch-icon.png`} />

        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400;1,9..144,500&family=Karla:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=IBM+Plex+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />

        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

// GoatCounter analytics (cookieless). The script is loaded once, then each
// route change is counted manually, because React Router navigates without
// full page loads and GoatCounter would otherwise only see the first page.
// Nothing is counted until there is a sign of a person (lib/visit-gate.js).
// TEMPLATE: set to your own GoatCounter endpoint ("https://CODE.goatcounter.com/count") to enable analytics.
const GOATCOUNTER_URL = "";
let gcLoader = null;
let lastCounted = null;

function loadGoatCounter() {
  if (!GOATCOUNTER_URL) return Promise.resolve();
  if (!gcLoader) {
    window.goatcounter = { no_onload: true };
    gcLoader = new Promise((resolve) => {
      const s = document.createElement("script");
      s.async = true;
      s.dataset.goatcounter = GOATCOUNTER_URL;
      s.src = "https://gc.zgo.at/count.js";
      s.onload = resolve;
      s.onerror = resolve; // ad blockers: fail silently
      document.head.appendChild(s);
    });
  }
  return gcLoader;
}

function sendToGoatCounter(hit) {
  loadGoatCounter().then(() => {
    window.goatcounter?.count?.(hit);
  });
}

// One queue per page load. There is none while the pages are prerendered.
const visit =
  typeof window === "undefined"
    ? null
    : createVisitQueue({
        send: sendToGoatCounter,
        referrer: landingReferrer(window.location.search, document.referrer),
      });

// Self-identified bots and browsers under automation are never counted.
function isAutomated() {
  return isBot(navigator.userAgent) || navigator.webdriver;
}

function Analytics() {
  const { pathname } = useLocation();
  const routeId = useMatches().at(-1)?.id;

  useEffect(() => {
    if (isAutomated()) return;

    // Avoid counting the same route more than once in a row.
    if (lastCounted === pathname) return;
    lastCounted = pathname;

    visit.page(pathToCount(pathname, routeId), document.title);
  }, [pathname, routeId]);

  useEffect(() => {
    if (isAutomated() || visit.isOpen) return undefined;

    // Load the script straight away (this sends nothing), so that
    // #toggle-goatcounter works without waiting for the gate.
    loadGoatCounter();

    if (isPrintButtonVisit(window.location.pathname, window.location.search)) {
      visit.open();
      return undefined;
    }
    return startVisitGate(() => visit.open());
  }, []);

  return null;
}

export default function Root() {
  return (
    <StrictMode>
      <GlobalLocksProvider>
        <Analytics />
        <Outlet />
      </GlobalLocksProvider>
    </StrictMode>
  );
}

// Shown when a page throws while rendering, or a route answers with an error
// status. It replaces the whole page, so it deliberately uses none of the site
// layout (navigation, starfield, companion): after an error none of that can be
// trusted. Unknown addresses never reach this: the "*" route in routes.js
// handles them inside the normal layout. The words are in data/error-screen.js.
export function ErrorBoundary({ error }) {
  const routeError = isRouteErrorResponse(error);
  return (
    <>
      <title>{routeError && error.status === 404 ? "Page not found" : "Something went wrong"} · Your Name</title>
      <meta name="robots" content="noindex" />
      <main className="mx-auto max-w-5xl px-5 py-10 md:px-8 md:py-16">
        <CorruptedScreen variant={routeError && error.status === 404 ? "notFound" : "error"} status={routeError ? error.status : undefined} />
      </main>
    </>
  );
}
