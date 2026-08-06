import { useEffect, useRef } from "react";
import { useUser } from "@clerk/react";
import { useGame } from "@/game/useGame";
import { markCloudLoadSettled } from "@/game/GameContext";
import type { GameState } from "@/game/types";

export async function deleteServerSave(): Promise<void> {
  try {
    await fetch("/api/save", { method: "DELETE", credentials: "include" });
  } catch {}
}

export async function adminResetPlayer(username: string): Promise<{ ok: boolean; deleted?: object; error?: string }> {
  try {
    const r = await fetch("/api/save/admin/player", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username }),
    });
    return await r.json();
  } catch {
    return { ok: false, error: "Network error" };
  }
}

export function useServerSave() {
  const { user, isLoaded } = useUser();
  const { dispatch } = useGame();
  const loadedRef = useRef(false);
  const prevUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isLoaded) return;

    // User changed (logout → new login on same page) — reset so we fetch again
    if (user?.id !== prevUserIdRef.current) {
      loadedRef.current = false;
      prevUserIdRef.current = user?.id ?? null;
    }

    if (!user || loadedRef.current) return;
    loadedRef.current = true;

    fetch("/api/save", { credentials: "include" })
      .then(r => (r.ok ? r.json() : null))
      .then((data: { saveData: GameState; updatedAt: string; giftsApplied?: unknown[] } | null) => {
        if (data?.saveData) {
          // If the server applied pending gifts, force-load the server save so the
          // local-save timestamp check cannot silently discard the granted items/levels.
          const type = (data.giftsApplied?.length ?? 0) > 0
            ? "LOAD_SERVER_SAVE_FORCED"
            : "LOAD_SERVER_SAVE";
          dispatch({ type, payload: data.saveData });
        } else {
          // Logged-in user has no server save — wipe the stale localStorage
          // so we don't show a previous account's character
          dispatch({ type: "RESET_TO_FRESH" });
        }
      })
      .catch(() => {})
      .finally(() => {
        // Allow cloud saves to proceed now that we've confirmed what the
        // server holds (or confirmed it's unreachable). This prevents the
        // auto-save / beforeunload flush from overwriting an existing
        // high-level save before the load fetch has settled.
        markCloudLoadSettled();
      });
  }, [isLoaded, user?.id]);
}
