import { MESSAGE_TYPES } from '../shared/constants';
import { loadSettings } from '../shared/storage';
import type { ExtensionMessage } from '../shared/messaging';
import { handleBlockMute } from './blockMute';
import { setupContextMenu } from './contextMenu';

chrome.runtime.onInstalled.addListener(() => {
  setupContextMenu();
});

chrome.runtime.onStartup.addListener(() => {
  setupContextMenu();
});

chrome.runtime.onMessage.addListener(
  (message: ExtensionMessage, _sender, sendResponse) => {
    switch (message.type) {
      case MESSAGE_TYPES.BLOCK_MUTE:
        void handleBlockMute(message.payload).then(sendResponse);
        return true;
      case MESSAGE_TYPES.GET_SETTINGS:
        void loadSettings().then(sendResponse);
        return true;
      default:
        return false;
    }
  },
);
