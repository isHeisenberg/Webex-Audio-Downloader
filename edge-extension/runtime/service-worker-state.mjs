const CAPTURE_KEY_PREFIX = "capture-";
const DOWNLOADS_KEY = "pendingDownloads";
const DOWNLOAD_IDS_KEY = "downloadIds";
const ALARM_PREFIX = "webex-audio-timeout-";

const captures = new Map();
const pendingDownloads = new Map();
const downloadIds = new Map();

/** Track a download URL until the browser asks for its filename */
export async function setPendingDownload(url, details) {
  pendingDownloads.set(url, details);
  const stored = await chrome.storage.session.get(DOWNLOADS_KEY);
  await chrome.storage.session.set({
    [DOWNLOADS_KEY]: { ...(stored[DOWNLOADS_KEY] ?? {}), [url]: details },
  });
}

/** Read pending download details for a given URL */
export async function getPendingDownload(url) {
  if (pendingDownloads.has(url)) {
    return pendingDownloads.get(url);
  }

  const stored = await chrome.storage.session.get(DOWNLOADS_KEY);
  const details = stored[DOWNLOADS_KEY]?.[url];
  if (details) {
    pendingDownloads.set(url, details);
  }
  return details;
}

/** Clear pending download details for a given URL */
export async function removePendingDownload(url) {
  pendingDownloads.delete(url);
  const stored = await chrome.storage.session.get(DOWNLOADS_KEY);
  const next = { ...(stored[DOWNLOADS_KEY] ?? {}) };
  delete next[url];
  await chrome.storage.session.set({ [DOWNLOADS_KEY]: next });
}

/** Link a download ID to the originating tab */
export async function setDownloadId(downloadId, tabId) {
  downloadIds.set(downloadId, tabId);
  const stored = await chrome.storage.session.get(DOWNLOAD_IDS_KEY);
  await chrome.storage.session.set({
    [DOWNLOAD_IDS_KEY]: { ...(stored[DOWNLOAD_IDS_KEY] ?? {}), [downloadId]: tabId },
  });
}

/** Resolve a download ID back to its tab */
export async function getDownloadId(downloadId) {
  if (downloadIds.has(downloadId)) {
    return downloadIds.get(downloadId);
  }

  const stored = await chrome.storage.session.get(DOWNLOAD_IDS_KEY);
  const tabId = stored[DOWNLOAD_IDS_KEY]?.[downloadId];
  if (Number.isInteger(tabId)) {
    downloadIds.set(downloadId, tabId);
    return tabId;
  }
  return undefined;
}

/** Remove a tracked download ID */
export async function removeDownloadId(downloadId) {
  downloadIds.delete(downloadId);
  const stored = await chrome.storage.session.get(DOWNLOAD_IDS_KEY);
  const next = { ...(stored[DOWNLOAD_IDS_KEY] ?? {}) };
  delete next[downloadId];
  await chrome.storage.session.set({ [DOWNLOAD_IDS_KEY]: next });
}

/** Store the current capture in memory and session storage */
export async function saveCapture(capture) {
  captures.set(capture.tabId, capture);
  await chrome.storage.session.set({ [`${CAPTURE_KEY_PREFIX}${capture.tabId}`]: capture });
}

/** Load a capture from memory or session storage */
export async function getCapture(tabId) {
  if (captures.has(tabId)) {
    return captures.get(tabId);
  }

  const key = `${CAPTURE_KEY_PREFIX}${tabId}`;
  const stored = await chrome.storage.session.get(key);
  const capture = stored[key];
  if (capture) {
    captures.set(tabId, capture);
  }
  return capture;
}

/** Remove a capture from memory, storage, and alarms */
export async function forgetCapture(tabId) {
  captures.delete(tabId);
  await chrome.storage.session.remove(`${CAPTURE_KEY_PREFIX}${tabId}`);
  await chrome.alarms.clear(`${ALARM_PREFIX}${tabId}`);
}

/** Update the extension badge and title for one tab */
export async function setStatus(tabId, badgeText, color, title) {
  if (tabId === undefined) {
    return;
  }
  await chrome.action.setBadgeBackgroundColor({ tabId, color });
  await chrome.action.setBadgeText({ tabId, text: badgeText });
  await chrome.action.setTitle({ tabId, title });
}

/** Convert any thrown value into a readable message */
export function errorMessage(error) {
  return error instanceof Error && error.message ? error.message : String(error);
}