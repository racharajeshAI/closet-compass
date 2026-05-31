export type Gender = 'men' | 'women';

export interface Profile {
  id: string;
  name: string;
  gender: Gender;
}

const PROFILES_KEY = 'cc_profiles';
const ACTIVE_KEY = 'cc_active_profile';

export function loadProfiles(): Profile[] {
  try {
    return JSON.parse(localStorage.getItem(PROFILES_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveProfiles(profiles: Profile[]) {
  localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
}

export function loadActiveProfileId(): string | null {
  return localStorage.getItem(ACTIVE_KEY);
}

export function saveActiveProfileId(id: string) {
  localStorage.setItem(ACTIVE_KEY, id);
}

export function getActiveProfile(profiles: Profile[]): Profile | null {
  const activeId = loadActiveProfileId();
  if (activeId) {
    const found = profiles.find(p => p.id === activeId);
    if (found) return found;
  }
  return profiles[0] || null;
}

export function createProfile(name: string, gender: Gender): Profile {
  return {
    id: 'p_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    name: name.trim(),
    gender,
  };
}
