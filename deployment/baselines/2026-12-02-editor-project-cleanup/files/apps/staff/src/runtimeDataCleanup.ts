export interface RuntimeCleanupSummary {
  removedSnapshots: number;
  quarantinedEntries: number;
  blockedOutboxes: number;
}
const blockedOutboxIdentities = new Set<string>();
let summary: RuntimeCleanupSummary = { removedSnapshots: 0, quarantinedEntries: 0, blockedOutboxes: 0 };

/** If quarantine cannot be saved, matching old identities must not auto-submit queued work. */
export function isRetiredPreviewOutboxIdentity(panelId: string, userId: number | string): boolean {
  return blockedOutboxIdentities.has(`${panelId}:${userId}`);
}
export function hasBlockedPreviewOutbox(panelId: string): boolean {
  return [...blockedOutboxIdentities].some(identity => identity.startsWith(`${panelId}:`));
}
export function getRuntimeCleanupSummary(): RuntimeCleanupSummary { return { ...summary }; }

/** Reserved test domains and explicit fixture UIDs positively identify retired preview users. */
export function isSyntheticOfflineIdentity(user: unknown): boolean {
  if (!user || typeof user !== 'object') return false;
  const identity = user as Record<string, unknown>;
  return [identity.username, identity.email].some(value =>
    typeof value === 'string' && /^[^@\s]+@[^@\s]+\.(?:invalid|test)$/i.test(value.trim()),
  ) || [identity.uid, identity.firebaseUid, identity.id].some(value =>
    typeof value === 'string' && /^(?:fictional|fixture|preview)[-_:]/i.test(value),
  );
}

/** Discard only positively marked fixture identities from retired preview snapshots. */
export function clearSyntheticOfflineSnapshots(storage?: Storage): number {
  summary = { removedSnapshots: 0, quarantinedEntries: 0, blockedOutboxes: 0 };
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return 0;
    const prefix = 'attaie_staff_offline_v1_';
    const keys: string[] = [];
    for (let index = 0; index < store.length; index++) {
      const key = store.key(index);
      if (key?.startsWith(prefix)) keys.push(key);
    }
    for (const key of keys) {
      try {
        const snapshot = JSON.parse(store.getItem(key) || 'null');
        const user = snapshot?.user;
        if (!user || typeof user !== 'object') continue;
        if (!isSyntheticOfflineIdentity(user)) continue;
        const panelId = key.slice(prefix.length);
        const identity = `${panelId}:${user.id}`;
        // Numeric preview IDs can collide with later real staff IDs. Keep matching
        // queued work outside the automatic sync namespace rather than discarding it.
        if (user.id !== undefined && user.id !== null) {
          blockedOutboxIdentities.add(identity);
          const outboxKey = `attaie_staff_outbox_v1_${panelId}`;
          const raw = store.getItem(outboxKey);
          if (raw) {
            const entries: unknown = JSON.parse(raw);
            if (!Array.isArray(entries)) continue;
            const matching = entries.filter(entry => String(entry?.userId ?? '') === String(user.id));
            if (matching.length) {
              const retained = entries.filter(entry => String(entry?.userId ?? '') !== String(user.id));
              const quarantineKey = `attaie_staff_quarantined_preview_outbox_v1_${panelId}_${Date.now()}`;
              store.setItem(quarantineKey, JSON.stringify({ reason: 'retired-preview-identity', userId: user.id, entries: matching, quarantinedAt: new Date().toISOString() }));
              if (retained.length) store.setItem(outboxKey, JSON.stringify(retained));
              else store.removeItem(outboxKey);
              summary.quarantinedEntries += matching.length;
            }
          }
          blockedOutboxIdentities.delete(identity);
        }
        store.removeItem(key);
        summary.removedSnapshots++;
      } catch { /* Unrecognized data remains intact; unsafe preview outboxes stay blocked. */ }
    }
    summary.blockedOutboxes = blockedOutboxIdentities.size;
    return summary.removedSnapshots;
  } catch {
    summary.blockedOutboxes = blockedOutboxIdentities.size;
    return summary.removedSnapshots; // Storage can be unavailable or blocked.
  }
}
/** Recheck persisted identity at every cache/replay boundary, including after transient storage failures. */
export function canUseRuntimeOfflineCache(panelId: string, storage?: Storage): boolean {
  if (hasBlockedPreviewOutbox(panelId)) return false;
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return false;
    const raw = store.getItem('attaie_staff_offline_v1_' + panelId);
    if (raw === null) return true;
    const snapshot = JSON.parse(raw);
    return !!snapshot && typeof snapshot === 'object' && !isSyntheticOfflineIdentity(snapshot.user);
  } catch {
    return false;
  }
}
