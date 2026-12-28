// What is sent to GoatCounter. Loading the script stays in root.jsx.

// The one event sent per page load. GoatCounter counts it once per session, so
// filtering the dashboard by this name counts each visitor session once,
// however many pages it opened.
export const SITE_VISIT_EVENT = "site-visit";

// Link tags GoatCounter treats as a referrer, in its order of preference.
const REF_PARAMS = ["utm_source", "ref", "src", "source"];

// Where the visitor came from, read on arrival, before navigation drops the
// query string.
export function landingReferrer(search, referrer) {
  const params = new URLSearchParams(search);
  for (const name of REF_PARAMS) {
    const value = params.get(name)?.trim();
    if (value) return value;
  }
  return referrer || "";
}

// Every unknown address is recorded as /404, so typos and probes don't each
// become a path on the dashboard.
export function pathToCount(pathname, routeId) {
  return routeId === "pages/NotFound" ? "/404" : pathname;
}

// The Print CV button opens /print?auto=1. That click already shows a person is
// there, and the print dialog may stop the page before the gate can pass.
export function isPrintButtonVisit(pathname, search) {
  return /\/print\/?$/.test(pathname) && new URLSearchParams(search).get("auto") === "1";
}

// Holds page views until open() is called, then sends them in order. Each keeps
// the title it had when viewed, not the title at the time of sending.
export function createVisitQueue({ send, referrer }) {
  const held = [];
  let opened = false;
  let isLanding = true;
  const flush = () => {
    if (opened) held.splice(0).forEach(send);
  };

  return {
    get isOpen() {
      return opened;
    },
    page(path, title) {
      held.push(isLanding ? { path, title, referrer } : { path, title });
      isLanding = false;
      flush();
    },
    open() {
      if (opened) return;
      opened = true;
      held.push({ path: SITE_VISIT_EVENT, title: "Site visit", event: true, referrer });
      flush();
    },
  };
}
