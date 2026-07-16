import {
  failCapture,
  handleUnexpectedDetach,
  inspectCandidate,
  markDownloadComplete,
  markDownloadFailed,
  rememberCandidate,
  startCapture,
  suggestLessonFilename,
} from "./runtime/index.mjs";

chrome.action.onClicked.addListener((tab) => {
  void startCapture(tab);
});

chrome.debugger.onEvent.addListener((source, method, params) => {
  if (source.tabId === undefined) {
    return;
  }

  if (method === "Network.responseReceived") {
    void rememberCandidate(source.tabId, params);
  }

  if (method === "Network.loadingFinished") {
    void inspectCandidate(source.tabId, params.requestId);
  }
});

chrome.debugger.onDetach.addListener((source, reason) => {
  if (source.tabId !== undefined) {
    void handleUnexpectedDetach(source.tabId, reason);
  }
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name.startsWith(ALARM_PREFIX)) {
    const tabId = Number(alarm.name.slice(ALARM_PREFIX.length));
    if (Number.isInteger(tabId)) {
      void failCapture(tabId, "Timeout: Webex did not expose an audio URL within 90 seconds");
    }
  }
});

chrome.downloads.onDeterminingFilename.addListener((item, suggest) => {
  void suggestLessonFilename(item, suggest);
  return true;
});

chrome.downloads.onChanged.addListener((delta) => {
  if (delta.state?.current === "complete") {
    void markDownloadComplete(delta.id);
  }
  if (delta.error?.current) {
    void markDownloadFailed(delta.id, delta.error.current);
  }
});
