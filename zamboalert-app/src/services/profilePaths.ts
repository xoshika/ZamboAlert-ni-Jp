// Backend paths for the signed-in user's own profile (Settings screen).
// Citizens and rescuers have the same routes under different bases.
export type ProfileRole = 'citizen' | 'rescuer';

export function profileBasePath(role: ProfileRole): string {
  return role === 'rescuer' ? '/api/rescuers/me' : '/api/citizens/me';
}

export function profilePaths(role: ProfileRole) {
  const base = profileBasePath(role);
  return {
    profile: base,
    photo: `${base}/photo`,
    password: `${base}/password`,
  };
}

/** Photo path with a cache-busting `v` (the photo's timestamp). */
export function profilePhotoPath(role: ProfileRole, photoAt: string | null): string {
  return `${profilePaths(role).photo}?v=${encodeURIComponent(photoAt || '')}`;
}

/** Sessions started offline get a local `offline-` token the server never accepts. */
export function isOfflineToken(token: string | null | undefined): boolean {
  return !token || token.startsWith('offline-');
}
