import { describe, it, expect } from 'vitest';
import { routeForPushTap, DEFAULT_PUSH_ROUTE } from './pushTapRoute';

describe('routeForPushTap', () => {
  it('lands on Today by default', () => {
    expect(DEFAULT_PUSH_ROUTE).toBe('/today');
    expect(routeForPushTap(undefined)).toBe('/today');
    expect(routeForPushTap(null)).toBe('/today');
    expect(routeForPushTap({})).toBe('/today');
    expect(routeForPushTap({ aps: { alert: 'x' } })).toBe('/today');
  });

  it('honours an in-app route from the payload', () => {
    expect(routeForPushTap({ route: '/today' })).toBe('/today');
    expect(routeForPushTap({ route: '/noms/abc-123' })).toBe('/noms/abc-123');
    expect(routeForPushTap({ route: '/partner?x=1' })).toBe('/partner?x=1');
  });

  it('refuses anything that is not an in-app path', () => {
    expect(routeForPushTap({ route: 'https://evil.example' })).toBe('/today');
    expect(routeForPushTap({ route: '//evil.example' })).toBe('/today');
    expect(routeForPushTap({ route: 'today' })).toBe('/today');
    expect(routeForPushTap({ route: 42 })).toBe('/today');
    expect(routeForPushTap({ route: '/a b' })).toBe('/today');
  });
});
