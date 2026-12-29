import { useEffect } from 'react';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { useIonRouter } from '@ionic/react';
import { routeForPushTap } from './pushTapRoute';

/**
 * Tapping a push notification (poke, option added, nom picked, paired) jumps
 * straight to the screen it is about — Today's nom — instead of landing on
 * Home. Listens for Capacitor's `pushNotificationActionPerformed`, which iOS
 * also raises on a cold start (the plugin retains it until a listener attaches,
 * so mounting after the auth gate resolves is fine). Must render inside the
 * Ionic router. No-op on web.
 */
export function usePushTapNavigation(): void {
  const router = useIonRouter();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let handle: PluginListenerHandle | undefined;
    let cancelled = false;
    void PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      // 'root' resets the nav stack so Back does not return to wherever the
      // app happened to be before the tap.
      router.push(routeForPushTap(action.notification.data), 'root', 'replace');
    }).then((h) => {
      if (cancelled) void h?.remove();
      else handle = h;
    });
    return () => {
      cancelled = true;
      void handle?.remove();
    };
  }, [router]);
}
