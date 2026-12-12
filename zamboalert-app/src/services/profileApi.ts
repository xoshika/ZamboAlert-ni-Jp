// Own-profile calls for Settings, for citizens (/api/citizens/me) and rescuers
// (/api/rescuers/me): profile, photo, password. Each throws an Error whose
// message can be shown to the user.
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { API_BASE_URL } from '../config';
import { fetchWithTimeout } from './fetchWithTimeout';
import { profilePaths, profilePhotoPath, type ProfileRole } from './profilePaths';
import type { PublicUser } from '../context/AuthContext';

export type { ProfileRole } from './profilePaths';

export type Profile = {
  firstName: string;
  lastName: string;
  email: string;
  contactNumber: string;
  hasPhoto: boolean;
  photoAt: string | null;
};

const OFFLINE_MESSAGE = 'No connection. Try again when you have signal.';

async function call<T>(token: string, path: string, init: RequestInit = {}, timeoutMs?: number): Promise<T> {
  let response: Response;
  try {
    response = await fetchWithTimeout(
      `${API_BASE_URL}${path}`,
      {
        ...init,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
          ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        },
      },
      timeoutMs,
    );
  } catch {
    throw new Error(OFFLINE_MESSAGE);
  }
  const data = await response.json().catch(() => ({} as Record<string, unknown>));
  if (!response.ok) {
    const message = typeof data.message === 'string' && data.message ? data.message : 'Something went wrong. Try again.';
    throw Object.assign(new Error(message), { status: response.status });
  }
  return data as T;
}

export type ProfileApi = ReturnType<typeof createProfileApi>;

export function createProfileApi(role: ProfileRole) {
  const paths = profilePaths(role);
  return {
    fetchProfile(token: string) {
      return call<Profile>(token, paths.profile);
    },

    saveProfile(token: string, body: { firstName: string; lastName: string; contactNumber: string }) {
      return call<Profile & { user: Partial<PublicUser> }>(token, paths.profile, {
        method: 'PUT',
        body: JSON.stringify(body),
      });
    },

    uploadPhoto(token: string, base64: string) {
      return call<{ hasPhoto: true; photoAt: string }>(
        token,
        paths.photo,
        { method: 'PUT', body: JSON.stringify({ photo: base64 }) },
        45_000,
      );
    },

    removePhoto(token: string) {
      return call<{ hasPhoto: false }>(token, paths.photo, { method: 'DELETE' });
    },

    changePassword(token: string, currentPassword: string, newPassword: string) {
      return call<{ message: string }>(token, paths.password, {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
    },

    /** Image source for the signed-in user's photo; `photoAt` busts the cache after a change. */
    photoSource(token: string, photoAt: string | null) {
      return {
        uri: `${API_BASE_URL}${profilePhotoPath(role, photoAt)}`,
        headers: { Authorization: `Bearer ${token}` },
      };
    },
  };
}

/** Picker result (cropped square) to a 512 px wide JPEG, a few dozen KB. */
export async function preparePhoto(uri: string): Promise<{ uri: string; base64: string }> {
  const context = ImageManipulator.manipulate(uri).resize({ width: 512 });
  const image = await context.renderAsync();
  try {
    const saved = await image.saveAsync({ compress: 0.8, format: SaveFormat.JPEG, base64: true });
    if (!saved.base64) throw new Error('Could not read the photo.');
    return { uri: saved.uri, base64: saved.base64 };
  } finally {
    image.release();
    context.release();
  }
}
