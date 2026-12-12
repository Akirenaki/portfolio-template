import { useContext } from "react";
import { GlobalLocksContext } from "./GlobalLocksContext";

export function useGlobalLocks() {
  const context = useContext(GlobalLocksContext);
  if (!context) throw new Error("useGlobalLocks must be used within GlobalLocksProvider");
  return context;
}
