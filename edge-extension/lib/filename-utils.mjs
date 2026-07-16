const DEFAULT_AUDIO_EXTENSION = ".m4a";

/** Clean a string so it can be used as a filename base */
export function sanitizeFilenameBase(value) {
  const cleaned = String(value ?? "")
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/[. ]+$/g, "")
    .trim();

  return cleaned || "webex_audio";
}

/** Extract a file extension from a filename */
export function extensionFromFilename(filename) {
  const basename = String(filename ?? "").split(/[\\/]/).pop() ?? "";
  const match = basename.match(/(\.[A-Za-z0-9]{1,8})$/);
  return match ? match[1].toLowerCase() : null;
}

/** Extract a file extension from a URL path */
export function extensionFromUrl(value) {
  try {
    return extensionFromFilename(decodeURIComponent(new URL(value).pathname));
  } catch {
    return null;
  }
}

/** Build the final audio filename for a recording */
export function makeAudioFilename(title, suggestedFilename, audioUrl) {
  const extension =
    extensionFromFilename(suggestedFilename) ??
    extensionFromUrl(audioUrl) ??
    DEFAULT_AUDIO_EXTENSION;
  return `${sanitizeFilenameBase(title)}${extension}`;
}