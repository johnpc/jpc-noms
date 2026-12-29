import type { PluginListenerHandle } from '@capacitor/core';

/**
 * The APNs registration listeners enablePush owns, so re-running it removes
 * exactly those — NOT PushNotifications.removeAllListeners(), which also wiped
 * the tap-to-open listener (usePushTapNavigation) and sent notification taps
 * to Home instead of Today.
 */
let ours: PluginListenerHandle[] = [];

/** Remove every listener we attached earlier (idempotent). */
export async function dropOwnedListeners(): Promise<void> {
  const prev = ours;
  ours = [];
  await Promise.all(prev.map((h) => h?.remove()));
}

/** Remember a listener handle so the next enablePush can remove it. */
export function keepListener(h: PluginListenerHandle | undefined): void {
  if (h) ours.push(h);
}
