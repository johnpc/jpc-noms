import { describe, it, expect, vi, beforeEach } from 'vitest';

const send = vi.hoisted(() => vi.fn());
vi.mock('@aws-sdk/client-secrets-manager', () => ({
  SecretsManagerClient: vi.fn(() => ({ send })),
  GetSecretValueCommand: vi.fn((input) => ({ input })),
}));

describe('sendNavigation', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.restoreAllMocks();
    delete process.env.NAV_SECRET_ARN;
  });

  it('no-ops when the secret ARN is unset', async () => {
    const { sendNavigation } = await import('./homeAssistant');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await sendNavigation('1 Main St');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it('no-ops when the secret holds a non-https URL', async () => {
    process.env.NAV_SECRET_ARN = 'arn:secret';
    send.mockResolvedValue({
      SecretString: JSON.stringify({ HA_NAV_WEBHOOK_URL: 'http://plain/hook' }),
    });
    const { sendNavigation } = await import('./homeAssistant');
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    await sendNavigation('1 Main St');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('reads the webhook URL from Secrets Manager and POSTs the destination as JSON', async () => {
    process.env.NAV_SECRET_ARN = 'arn:secret';
    send.mockResolvedValue({
      SecretString: JSON.stringify({ HA_NAV_WEBHOOK_URL: 'https://ha.example/api/webhook/abc' }),
    });
    const { sendNavigation } = await import('./homeAssistant');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({ status: 200 } as Response);
    await sendNavigation('1 Main St, Ann Arbor');
    const [url, init] = fetchSpy.mock.calls[0];
    expect(String(url)).toBe('https://ha.example/api/webhook/abc');
    expect((init as RequestInit).method).toBe('POST');
    expect((init as RequestInit).headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(String((init as RequestInit).body))).toEqual({
      destination: '1 Main St, Ann Arbor',
    });
  });
});
