import { useCallback, useState } from "react";
import { emptyLockProgress, markRequirementDone } from "../lib/content-locks";
import { GlobalLocksContext } from "./GlobalLocksContext";

export function GlobalLocksProvider({ children }) {
  const [progress, setProgress] = useState(emptyLockProgress);
  const onRead = useCallback((kind, id) => {
    setProgress((current) => markRequirementDone(current, kind, id));
  }, []);

  return (
    <GlobalLocksContext.Provider value={{ progress, onRead }}>
      {children}
    </GlobalLocksContext.Provider>
  );
}
