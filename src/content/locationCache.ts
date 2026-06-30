import { getCachedLocationsBatch, saveLocation } from '../shared/storage';
import { getProfileLocationFromPage, getProfileUsernameFromUrl } from './domUtils';

export async function fetchCachedLocationsBatch(
  usernames: string[],
): Promise<Record<string, string>> {
  return getCachedLocationsBatch(usernames);
}

export async function cacheProfileLocationIfAvailable(): Promise<void> {
  const username = getProfileUsernameFromUrl();
  if (!username) return;
  const location = getProfileLocationFromPage();
  if (location) {
    await saveLocation(username, location);
  }
}
