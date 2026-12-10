const PROBE_KEY = "__db_erd_gen_storage_probe__";

/**
 * Writes and removes a throwaway key.
 *
 * `localStorage` exists in every modern browser but throws on write in private
 * modes, when the quota is exhausted and when storage is disabled by policy.
 * Only a real round trip proves the schema can be saved, which is what the
 * header indicator reports.
 */
export function canPersistLocally(key: string = PROBE_KEY): boolean {
    try {
        if (typeof window === "undefined" || !window.localStorage) {
            return false;
        }

        window.localStorage.setItem(key, "1");
        window.localStorage.removeItem(key);

        return true;
    }
    catch {
        return false;
    }
}
