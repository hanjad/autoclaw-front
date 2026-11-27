import { useMemo, useSyncExternalStore } from "react";
import { getRawUser, subscribeAuth } from "./authStorage";

// The logged-in user (or null). Re-renders when someone logs in or out.
export default function useAuthUser() {
  const raw = useSyncExternalStore(subscribeAuth, getRawUser, () => null);

  return useMemo(() => {
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [raw]);
}
