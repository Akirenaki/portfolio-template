import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// False while prerendering and hydrating, true afterwards (and at once on a
// client-side navigation). Pages are prerendered without a query string, so they
// read their URL parameters only when this is true.
export const useHydrated = () => useSyncExternalStore(subscribe, () => true, () => false);
