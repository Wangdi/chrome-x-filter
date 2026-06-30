import { MESSAGE_TYPES } from '../shared/constants';
import type { ExtensionMessage } from '../shared/messaging';
import { handleBlockMute } from './blockMute';
import { setupContextMenu, handleContextMenuClick } from './contextMenu';

chrome.runtime.onInstalled.addListener(() => {
  setupContextMenu();
});

chrome.runtime.onStartup.addListener(() => {
  setupContextMenu();
});

chrome.contextMenus.onClicked.addListener(handleContextMenuClick);

chrome.runtime.onMessage.addListener(
  (message: ExtensionMessage, _sender, sendResponse) => {
    if (message.type === MESSAGE_TYPES.BLOCK_MUTE) {
      void handleBlockMute(message.payload).then(sendResponse);
      return true;
    }
    return false;
  },
);
