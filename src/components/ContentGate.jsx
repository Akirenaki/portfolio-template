import { isContentOpen } from "../lib/content-locks";
import { useGlobalLocks } from "./useGlobalLocks";
import { LockedContent } from "./LockChecklist";

export function ContentGate({ item, title, children, className = "", id }) {
  const { progress, onRead } = useGlobalLocks();
  if (isContentOpen(item, progress)) return children;
  return (
    <LockedContent
      item={item}
      title={title}
      progress={progress}
      onRead={onRead}
      className={className}
      id={id}
    />
  );
}
