import { getCachedLocation, saveLocation } from '../shared/storage';
import { getProfileLocationFromPage, getProfileUsernameFromUrl } from './domUtils';

export async function fetchCachedLocation(username: string): Promise<string | null> {
  if (!username) return null;
  return getCachedLocation(username);
}

export async function cacheProfileLocationIfAvailable(): Promise<void> {
  const username = getProfileUsernameFromUrl();
  if (!username) return;
  const location = getProfileLocationFromPage();
  if (location) {
    await saveLocation(username, location);
  }
}
