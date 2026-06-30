import { MESSAGE_TYPES, X_HOSTS } from './constants';
import type { BlockMuteRequest, BlockMuteResult, FilterSettings } from './types';

export interface BlockMuteMessage {
  type: typeof MESSAGE_TYPES.BLOCK_MUTE;
  payload: BlockMuteRequest;
}

export interface SettingsUpdatedMessage {
  type: typeof MESSAGE_TYPES.SETTINGS_UPDATED;
  payload: FilterSettings;
}

export type ExtensionMessage = BlockMuteMessage | SettingsUpdatedMessage;

export function sendBlockMuteRequest(request: BlockMuteRequest): Promise<BlockMuteResult> {
  return chrome.runtime.sendMessage({ type: MESSAGE_TYPES.BLOCK_MUTE, payload: request });
}

export async function broadcastSettingsUpdated(settings: FilterSettings): Promise<void> {
  const tabs = await chrome.tabs.query({ url: [...X_HOSTS] });
  await Promise.all(
    tabs.map((tab) =>
      tab.id
        ? chrome.tabs
            .sendMessage(tab.id, {
              type: MESSAGE_TYPES.SETTINGS_UPDATED,
              payload: settings,
            })
            .catch(() => undefined)
        : Promise.resolve(),
    ),
  );
}
