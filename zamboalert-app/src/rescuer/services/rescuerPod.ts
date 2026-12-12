// The LoRa pod a rescuer carries, registered to their account
// (GET/PUT/DELETE /api/rescuers/me/pod). No React Native imports, so it can be
// tested with plain `node --test`; the phone cache is in useMyPod.ts.
import { API_BASE_URL } from '../../config';
import { fetchWithTimeout } from '../../services/fetchWithTimeout';
import { normalizePodId } from './podOwnership';

export { normalizePodId } from './podOwnership';

export const POD_REQUEST_TIMEOUT_MS = 10_000;
export const POD_OFFLINE_MESSAGE = 'No connection — try again when online.';
/** Same text as the backend's 400 answer. */
export const POD_FORMAT_MESSAGE = 'Pod ID must be 8 characters (0-9, A-F).';
export const POD_TAKEN_MESSAGE = 'This pod is registered to another rescuer.';
const POD_ERROR_MESSAGE = 'Could not reach the server — try again.';

/**
 * Outcome of a pod call. Never thrown.
 * - ok:           podId (null = none registered) and whether a gateway heard it in the last 90 s
 * - invalid:      400, or an ID that is not 8 hex characters (not sent)
 * - conflict:     409, the pod is registered to another rescuer
 * - offline:      no network, timeout, or an offline session
 * - unauthorized: 401/403
 * - no_profile:   404, no rescuer profile for this account
 * - error:        any other answer
 */
export type MyPodResult =
  | { status: 'ok'; podId: string | null; seen: boolean }
  | { status: 'invalid' | 'conflict' | 'offline' | 'unauthorized' | 'no_profile' | 'error'; message: string };

const isOfflineToken = (token: string | null | undefined) => !token || token.startsWith('offline-');

async function serverMessage(response: Response, fallback: string): Promise<string> {
  const data: unknown = await response.json().catch(() => null);
  const message = data && typeof (data as { message?: unknown }).message === 'string'
    ? (data as { message: string }).message.trim()
    : '';
  return message || fallback;
}

async function podRequest(token: string | null | undefined, method: 'GET' | 'PUT' | 'DELETE', body?: unknown): Promise<MyPodResult> {
  if (isOfflineToken(token)) return { status: 'offline', message: POD_OFFLINE_MESSAGE };
  let response: Response;
  try {
    response = await fetchWithTimeout(
      `${API_BASE_URL}/api/rescuers/me/pod`,
      {
        method,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      },
      POD_REQUEST_TIMEOUT_MS,
    );
  } catch {
    return { status: 'offline', message: POD_OFFLINE_MESSAGE };
  }
  try {
    if (response.ok) {
      const data: unknown = await response.json().catch(() => null);
      const rawId = data && (data as { podId?: unknown }).podId;
      const podId = rawId === null || rawId === undefined ? null : normalizePodId(rawId);
      if (rawId !== null && rawId !== undefined && podId === null) {
        return { status: 'error', message: POD_ERROR_MESSAGE };
      }
      return { status: 'ok', podId, seen: Boolean(data && (data as { seen?: unknown }).seen === true) };
    }
    if (response.status === 400) return { status: 'invalid', message: await serverMessage(response, POD_FORMAT_MESSAGE) };
    if (response.status === 409) return { status: 'conflict', message: await serverMessage(response, POD_TAKEN_MESSAGE) };
    if (response.status === 401 || response.status === 403) {
      return { status: 'unauthorized', message: await serverMessage(response, 'Your session has ended. Please sign in again.') };
    }
    if (response.status === 404) {
      return { status: 'no_profile', message: await serverMessage(response, 'Rescuer profile not found.') };
    }
    return { status: 'error', message: await serverMessage(response, POD_ERROR_MESSAGE) };
  } catch {
    return { status: 'error', message: POD_ERROR_MESSAGE };
  }
}

/** GET /api/rescuers/me/pod. */
export function getMyPod(token: string | null | undefined): Promise<MyPodResult> {
  return podRequest(token, 'GET');
}

/** PUT /api/rescuers/me/pod. An ID that is not 8 hex characters is not sent. */
export async function registerMyPod(token: string | null | undefined, input: string): Promise<MyPodResult> {
  const podId = normalizePodId(input);
  if (!podId) return { status: 'invalid', message: POD_FORMAT_MESSAGE };
  return podRequest(token, 'PUT', { podId });
}

/** DELETE /api/rescuers/me/pod. */
export function removeMyPod(token: string | null | undefined): Promise<MyPodResult> {
  return podRequest(token, 'DELETE');
}
