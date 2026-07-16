# Webex Audio Downloader for Chromium based browsers

Local extension for downloading the audio from a Webex recording you already have access to

When you click the icon, the browser reloads the open Webex page, finds the audio URL exposed to your session, and starts the download in your configured Downloads folder. It doesn't save any credentials, profiles or personal data.

## Install in your browser

1. Open the Extensions page in your Chromium based browser
2. Turn on **Developer mode**
3. Select **Load unpacked**
4. Choose the `edge-extension` folder in this project
5. Pin **Webex Audio Downloader** to the browser toolbar

The extension only asks to observe the active Webex tab long enough to find the audio link after reload. It does not save or send credentials or recordings

## Use It

1. Sign in to Webex in your browser
2. Open a recording whose URL contains `/playback`
3. Click the extension icon
4. Wait for the page reload and the download to start

The badge shows the current state: `...` while searching, `->` while downloading, `done` when finished, and `err` on failure. The file uses the lesson title as its name and the browser handles duplicates automatically

The extension cannot download a recording if Webex does not expose the audio to the current session or if the account does not have the required permissions

## Verify

With Node.js installed, run:

```powershell
node --test tests
```

Then test a Webex recording you are authorized to access. Clicking the icon should reload the page and download the audio using the lesson title
