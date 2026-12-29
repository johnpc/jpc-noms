import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const h = vi.hoisted(() => ({
  isNative: vi.fn(),
  addListener: vi.fn(),
  remove: vi.fn(),
  push: vi.fn(),
}));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: h.isNative } }));
vi.mock('@capacitor/push-notifications', () => ({
  PushNotifications: { addListener: h.addListener },
}));
vi.mock('@ionic/react', () => ({ useIonRouter: () => ({ push: h.push }) }));

import { usePushTapNavigation } from './usePushTapNavigation';

type Cb = (action: { notification: { data?: unknown } }) => void;
const tapCallback = (): Cb =>
  h.addListener.mock.calls.find((c) => c[0] === 'pushNotificationActionPerformed')?.[1] as Cb;

describe('usePushTapNavigation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    h.isNative.mockReturnValue(true);
    h.addListener.mockResolvedValue({ remove: h.remove });
  });

  it('does nothing on web', () => {
    h.isNative.mockReturnValue(false);
    renderHook(() => usePushTapNavigation());
    expect(h.addListener).not.toHaveBeenCalled();
  });

  it('a tapped notification lands on Today (root, replace)', () => {
    renderHook(() => usePushTapNavigation());
    expect(h.addListener).toHaveBeenCalledWith(
      'pushNotificationActionPerformed',
      expect.any(Function),
    );
    tapCallback()({ notification: { data: { aps: { alert: { title: 'jpc.noms' } } } } });
    expect(h.push).toHaveBeenCalledWith('/today', 'root', 'replace');
  });

  it('follows an in-app route carried by the payload', () => {
    renderHook(() => usePushTapNavigation());
    tapCallback()({ notification: { data: { route: '/noms/abc' } } });
    expect(h.push).toHaveBeenCalledWith('/noms/abc', 'root', 'replace');
  });

  it('removes its listener on unmount', async () => {
    const { unmount } = renderHook(() => usePushTapNavigation());
    await vi.waitFor(() => expect(h.addListener).toHaveBeenCalled());
    unmount();
    await vi.waitFor(() => expect(h.remove).toHaveBeenCalled());
  });

  it('removes the listener if it attaches after unmount', async () => {
    let resolve!: (v: { remove: typeof h.remove }) => void;
    h.addListener.mockReturnValue(new Promise((r) => (resolve = r)));
    const { unmount } = renderHook(() => usePushTapNavigation());
    unmount();
    resolve({ remove: h.remove });
    await vi.waitFor(() => expect(h.remove).toHaveBeenCalled());
  });
});
