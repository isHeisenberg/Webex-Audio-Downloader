import assert from "node:assert/strict";
import test from "node:test";

import {
  findRecordingDownload,
  isWebexPlaybackUrl,
  makeAudioFilename,
  sanitizeFilenameBase,
} from "../edge-extension/core.mjs";

test("findRecordingDownload finds standard Webex metadata", () => {
  const result = findRecordingDownload({
    downloadRecordingInfo: {
      recordUUID: "lesson-123",
      downloadInfo: { audioURL: "https://media.webex.com/audio.m4a" },
    },
  });

  assert.deepEqual(result, {
    audioUrl: "https://media.webex.com/audio.m4a",
    recordUuid: "lesson-123",
  });
});

test("findRecordingDownload handles nested serialized JSON", () => {
  const result = findRecordingDownload({
    response: JSON.stringify({
      data: {
        downloadRecordingInfo: {
          downloadInfo: { audioURL: "https://media.webex.com/lesson" },
        },
      },
    }),
  });

  assert.equal(result?.audioUrl, "https://media.webex.com/lesson");
});

test("Webex playback URLs are accepted and other URLs are rejected", () => {
  assert.equal(
    isWebexPlaybackUrl(
      "https://politecnicomilano.webex.com/recordingservice/sites/x/recording/id/playback"
    ),
    true
  );
  assert.equal(isWebexPlaybackUrl("https://example.com/recording/id/playback"), false);
  assert.equal(isWebexPlaybackUrl("https://example.webex.com/meeting"), false);
});

test("audio filenames use a clean lesson title and preserve the server extension", () => {
  assert.equal(sanitizeFilenameBase('Lesson: networks / part 1?'), "Lesson networks part 1");
  assert.equal(
    makeAudioFilename("Lesson: networks / part 1?", "download.mp3", "https://x/audio.m4a"),
    "Lesson networks part 1.mp3"
  );
  assert.equal(
    makeAudioFilename("Lesson", "download", "https://x/audio"),
    "Lesson.m4a"
  );
});
