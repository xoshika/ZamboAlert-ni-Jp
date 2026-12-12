// The rescuer's registered pod, cached on the phone (expo-secure-store) so the
// app knows it with no signal, and refreshed from the server when asked.
import { useCallback, useEffect, useRef, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { storeKeyFor } from './logOutbox';
import { MyPodResult, getMyPod, normalizePodId, registerMyPod, removeMyPod } from './rescuerPod';

export interface MyPodState {
  /** The registered pod ID, or null when none. */
  podId: string | null;
  /** The cache or the server has answered. */
  loaded: boolean;
}

async function readCached(key: string): Promise<string | null> {
  try {
    return normalizePodId(await SecureStore.getItemAsync(key));
  } catch {
    return null;
  }
}

function writeCached(key: string, podId: string | null) {
  const task = podId ? SecureStore.setItemAsync(key, podId) : SecureStore.deleteItemAsync(key);
  void task.catch((error) => console.warn('Could not save the registered pod', error));
}

export function useMyPod(token: string | null | undefined, userId: string | null) {
  const key = userId ? storeKeyFor('zamboalert_rescuer_pod', userId) : null;
  const [state, setState] = useState<MyPodState>({ podId: null, loaded: false });
  // Bumped by every server answer and every account change: a slower, older
  // answer (or the cache read) never overwrites a newer one.
  const versionRef = useRef(0);
  const keyRef = useRef(key);
  keyRef.current = key;
  const tokenRef = useRef(token);
  tokenRef.current = token;

  useEffect(() => {
    versionRef.current += 1;
    setState({ podId: null, loaded: false });
    if (!key) return;
    const version = versionRef.current;
    void readCached(key).then((podId) => {
      if (versionRef.current !== version) return;
      setState({ podId, loaded: true });
    });
  }, [key]);

  /**
   * Applies a server answer for the account it was asked for. A read is
   * dropped if anything newer arrived meanwhile; a write (the rescuer's own
   * action) always applies.
   */
  const apply = useCallback((result: MyPodResult, version: number | null, forKey: string | null) => {
    if (result.status !== 'ok' || !forKey || keyRef.current !== forKey) return;
    if (version !== null && versionRef.current !== version) return;
    versionRef.current += 1;
    setState({ podId: result.podId, loaded: true });
    writeCached(forKey, result.podId);
  }, []);

  const refresh = useCallback(async () => {
    const forKey = keyRef.current;
    if (!forKey) return;
    const version = versionRef.current;
    const result = await getMyPod(tokenRef.current);
    apply(result, version, forKey);
  }, [apply]);

  // From the server once per session (the cache covers the wait and no signal).
  useEffect(() => {
    if (!key || !token || token.startsWith('offline-')) return;
    void refresh();
  }, [key, token, refresh]);

  const register = useCallback(async (input: string): Promise<MyPodResult> => {
    const forKey = keyRef.current;
    versionRef.current += 1;
    const result = await registerMyPod(tokenRef.current, input);
    apply(result, null, forKey);
    return result;
  }, [apply]);

  const remove = useCallback(async (): Promise<MyPodResult> => {
    const forKey = keyRef.current;
    versionRef.current += 1;
    const result = await removeMyPod(tokenRef.current);
    apply(result, null, forKey);
    return result;
  }, [apply]);

  return { ...state, refresh, register, remove };
}
