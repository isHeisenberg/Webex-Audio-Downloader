/** Find Webex download metadata in a JSON-like value */
export function findRecordingDownload(value, seen = new WeakSet()) {
  if (value && typeof value === "object") {
    if (seen.has(value)) {
      return null;
    }
    seen.add(value);

    const recordingInfo = value.downloadRecordingInfo;
    const audioUrl = recordingInfo?.downloadInfo?.audioURL;
    if (typeof audioUrl === "string" && audioUrl.trim()) {
      return {
        audioUrl: audioUrl.trim(),
        recordUuid:
          typeof recordingInfo.recordUUID === "string"
            ? recordingInfo.recordUUID
            : null,
      };
    }

    for (const child of Object.values(value)) {
      const found = findRecordingDownload(child, seen);
      if (found) {
        return found;
      }
    }
    return null;
  }

  if (typeof value === "string" && value.includes("downloadRecordingInfo")) {
    try {
      return findRecordingDownload(JSON.parse(value), seen);
    } catch {
      return null;
    }
  }

  return null;
}

/** Parse a response body and extract recording metadata when present */
export function parseResponseBody(responseBody) {
  if (!responseBody || typeof responseBody.body !== "string") {
    return null;
  }

  let body = responseBody.body;
  if (responseBody.base64Encoded) {
    try {
      const bytes = Uint8Array.from(atob(body), (character) => character.charCodeAt(0));
      body = new TextDecoder().decode(bytes);
    } catch {
      return null;
    }
  }

  if (!body.includes("downloadRecordingInfo")) {
    return null;
  }

  try {
    return findRecordingDownload(JSON.parse(body));
  } catch {
    return null;
  }
}