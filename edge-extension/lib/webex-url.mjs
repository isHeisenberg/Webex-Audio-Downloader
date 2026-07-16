/** Check whether a URL points to a Webex playback page */
export function isWebexPlaybackUrl(value) {
  try {
    const url = new URL(value);
    const hostname = url.hostname.toLowerCase();
    const isWebexHost = hostname === "webex.com" || hostname.endsWith(".webex.com");
    return isWebexHost && url.pathname.toLowerCase().includes("/playback");
  } catch {
    return false;
  }
}

/** Check whether a network response may contain recording metadata */
export function isCandidateResponse(params) {
  const url = params?.response?.url ?? "";
  const mimeType = params?.response?.mimeType?.toLowerCase() ?? "";
  const requestType = params?.type ?? "";

  if (mimeType.includes("json")) {
    return true;
  }

  return (
    (requestType === "XHR" || requestType === "Fetch") &&
    /(?:stream|recording)/i.test(url)
  );
}