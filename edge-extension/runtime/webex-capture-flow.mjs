import { parseResponseBody } from "../lib/webex-recording.mjs";
import { isCandidateResponse, isWebexPlaybackUrl } from "../lib/webex-url.mjs";
import { makeAudioFilename } from "../lib/filename-utils.mjs";
import {
  errorMessage,
  forgetCapture,
  getCapture,
  getDownloadId,
  getPendingDownload,
  removeDownloadId,
  removePendingDownload,
  saveCapture,
  setDownloadId,
  setPendingDownload,
  setStatus,
} from "./service-worker-state.mjs";

const CAPTURE_TIMEOUT_MS = 90_000;
const ALARM_PREFIX = "webex-audio-timeout-";

/** Start monitoring the active Webex playback tab */
export async function startCapture(tab) {
  const tabId = tab.id;
  if (tabId === undefined || !isWebexPlaybackUrl(tab.url)) {
    await setStatus(
      tabId,
      "!",
      "#b91c1c",
      "Open a Webex playback recording before downloading audio"
    );
    return;
  }

  if (await getCapture(tabId)) {
    await setStatus(tabId, "...", "#2563eb", "Webex audio scan already running");
    return;
  }

  const capture = {
    tabId,
    title: tab.title || "webex_audio",
    candidateRequestIds: [],
  };
  await saveCapture(capture);
  await setStatus(tabId, "...", "#2563eb", "Reloading Webex and looking for audio");

  try {
    await chrome.debugger.attach({ tabId }, "1.3");
    await chrome.debugger.sendCommand({ tabId }, "Network.enable");
    await chrome.alarms.create(`${ALARM_PREFIX}${tabId}`, {
      when: Date.now() + CAPTURE_TIMEOUT_MS,
    });
    await chrome.tabs.reload(tabId);
  } catch (error) {
    await failCapture(tabId, `Could not monitor the Webex page: ${errorMessage(error)}`);
  }
}

/** Remember a response that may contain recording metadata */
export async function rememberCandidate(tabId, params) {
  if (!isCandidateResponse(params)) {
    return;
  }

  const capture = await getCapture(tabId);
  if (!capture || capture.candidateRequestIds.includes(params.requestId)) {
    return;
  }

  capture.candidateRequestIds.push(params.requestId);
  await saveCapture(capture);
}

/** Inspect a candidate response body for download metadata */
export async function inspectCandidate(tabId, requestId) {
  const capture = await getCapture(tabId);
  if (!capture || !capture.candidateRequestIds.includes(requestId)) {
    return;
  }

  capture.candidateRequestIds = capture.candidateRequestIds.filter((id) => id !== requestId);
  await saveCapture(capture);

  try {
    const responseBody = await chrome.debugger.sendCommand(
      { tabId },
      "Network.getResponseBody",
      { requestId }
    );
    const recordingDownload = parseResponseBody(responseBody);
    if (recordingDownload) {
      await beginDownload(tabId, recordingDownload.audioUrl, capture.title);
    }
  } catch (error) {
    console.debug("Could not read a Webex response body", error);
  }
}

/** Start the audio download for a discovered recording */
export async function beginDownload(tabId, audioUrl, title) {
  const capture = await getCapture(tabId);
  if (!capture) {
    return;
  }

  await releaseCapture(tabId);
  await setPendingDownload(audioUrl, { tabId, title });

  try {
    const downloadId = await chrome.downloads.download({
      url: audioUrl,
      saveAs: false,
      conflictAction: "uniquify",
    });
    await setDownloadId(downloadId, tabId);
    await setStatus(tabId, "->", "#2563eb", "Downloading Webex audio");
  } catch (error) {
    await removePendingDownload(audioUrl);
    await setStatus(
      tabId,
      "!",
      "#b91c1c",
      `Audio download failed: ${errorMessage(error)}`
    );
  }
}

/** Suggest a clean filename for the pending Webex download */
export async function suggestLessonFilename(item, suggest) {
  const details = await getPendingDownload(item.url);
  if (!details) {
    suggest();
    return;
  }

  suggest({
    filename: makeAudioFilename(details.title, item.filename, item.url),
    conflictAction: "uniquify",
  });
  await removePendingDownload(item.url);
}

/** Update the badge when a download finishes */
export async function markDownloadComplete(downloadId) {
  const tabId = await getDownloadId(downloadId);
  if (tabId === undefined) {
    return;
  }

  await removeDownloadId(downloadId);
  await setStatus(tabId, "done", "#15803d", "Webex audio downloaded");
}

/** Update the badge when a download fails */
export async function markDownloadFailed(downloadId, reason) {
  const tabId = await getDownloadId(downloadId);
  if (tabId === undefined) {
    return;
  }

  await removeDownloadId(downloadId);
  await setStatus(tabId, "!", "#b91c1c", `Audio download failed: ${reason}`);
}

/** Handle a debugger detach that happened outside the normal flow */
export async function handleUnexpectedDetach(tabId, reason) {
  const capture = await getCapture(tabId);
  if (!capture) {
    return;
  }

  await forgetCapture(tabId);
  await setStatus(
    tabId,
    "!",
    "#b91c1c",
    `Webex monitoring stopped (${reason}) Try again`
  );
}

/** Fail the current capture and show the error state */
export async function failCapture(tabId, message) {
  const capture = await getCapture(tabId);
  if (capture) {
    await releaseCapture(tabId);
  }
  await setStatus(tabId, "!", "#b91c1c", message);
}

/** Stop monitoring the tab and clear local capture state */
async function releaseCapture(tabId) {
  await forgetCapture(tabId);
  try {
    await chrome.debugger.detach({ tabId });
  } catch (error) {
    console.debug("Could not detach the Webex debugger", error);
  }
}