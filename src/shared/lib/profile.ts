export type Gender = 'men' | 'women';

const PROFILE_KEY = 'cc-profile';

export interface UserProfile {
  gender: Gender;
}

export function loadProfile(): UserProfile {
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}');
    return { gender: saved.gender === 'women' ? 'women' : 'men' };
  } catch {
    return { gender: 'men' };
  }
}

export function saveProfile(p: UserProfile) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
}
