/**
 * Home Assistant edge — sets the car's navigation through a single-purpose HA
 * webhook automation ("jpc-noms: send destination to Robit"), which calls the
 * official Tesla Fleet integration's `tesla_fleet.navigate_to_destination`.
 * The webhook can ONLY set navigation — no HA token (which could also open the
 * garage or unlock the house) ever leaves the house.
 *
 * The webhook URL is the credential, so it lives in Secrets Manager at the ARN
 * in NAV_SECRET_ARN, as JSON { HA_NAV_WEBHOOK_URL }. Fetched once per warm
 * container and cached. No-op when the secret is unset/unreadable so the
 * pipeline is inert-safe (sandboxes never get the ARN). Mocked in the handler test.
 */
import { SecretsManagerClient, GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';

const sm = new SecretsManagerClient({});
let cached: string | null = null;

async function webhookUrl(): Promise<string | null> {
  if (cached) return cached;
  const arn = process.env.NAV_SECRET_ARN;
  if (!arn) return null;
  const res = await sm.send(new GetSecretValueCommand({ SecretId: arn }));
  if (!res.SecretString) return null;
  const parsed = JSON.parse(res.SecretString) as { HA_NAV_WEBHOOK_URL?: string };
  const url = parsed.HA_NAV_WEBHOOK_URL;
  if (!url || !url.startsWith('https://')) return null;
  cached = url;
  return cached;
}

/** Send a navigation destination to the car. No-op when the secret is unconfigured. */
export async function sendNavigation(address: string): Promise<void> {
  const url = await webhookUrl();
  if (!url) {
    console.log('NAV_SECRET_ARN unset/unreadable — skipping Tesla nav (inert).');
    return;
  }
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ destination: address }),
  });
  console.log(`Sent "${address}" to Tesla via Home Assistant:`, res.status);
}
