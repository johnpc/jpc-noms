/**
 * Pure: where a tapped push notification should land. The APNs payload may
 * carry a `route` (set by amplify/notify/shared/apns.ts); anything missing,
 * malformed or not an in-app path falls back to Today's nom — every
 * notification we send (option added, nom picked, poke, paired) is about the
 * shared nom, so Today is always the right place to be.
 */
export const DEFAULT_PUSH_ROUTE = '/today';

/** In-app absolute path only: starts with a single `/`, no scheme/host. */
const isAppPath = (v: unknown): v is string =>
  typeof v === 'string' && /^\/(?!\/)[\w\-./?=&%]*$/.test(v);

/** The route for a tapped notification's `data` (Capacitor's `notification.data`). */
export function routeForPushTap(data: unknown): string {
  const route = (data as { route?: unknown } | null | undefined)?.route;
  return isAppPath(route) ? route : DEFAULT_PUSH_ROUTE;
}
