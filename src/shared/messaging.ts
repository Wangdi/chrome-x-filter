import { MESSAGE_TYPES } from './constants';
import type { BlockMuteRequest, BlockMuteResult, FilterSettings } from './types';

export interface BlockMuteMessage {
  type: typeof MESSAGE_TYPES.BLOCK_MUTE;
  payload: BlockMuteRequest;
}

export interface GetSettingsMessage {
  type: typeof MESSAGE_TYPES.GET_SETTINGS;
}

export interface SettingsUpdatedMessage {
  type: typeof MESSAGE_TYPES.SETTINGS_UPDATED;
  payload: FilterSettings;
}

export type ExtensionMessage = BlockMuteMessage | GetSettingsMessage | SettingsUpdatedMessage;

export function sendBlockMuteRequest(request: BlockMuteRequest): Promise<BlockMuteResult> {
  return chrome.runtime.sendMessage({ type: MESSAGE_TYPES.BLOCK_MUTE, payload: request });
}

export function sendSettingsUpdated(settings: FilterSettings): void {
  chrome.runtime.sendMessage({ type: MESSAGE_TYPES.SETTINGS_UPDATED, payload: settings });
}
