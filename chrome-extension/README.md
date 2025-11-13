# Meeting Minute Maker - Chrome Extension

AI-powered meeting recorder for Google Meet with automatic transcription and summarization.

## Features

- 🎙️ **One-Click Recording**: Record Google Meet calls directly from the browser
- 📝 **Auto-Transcription**: Automatic speech-to-text transcription
- 🤖 **AI Summaries**: Get structured meeting summaries with action items and decisions
- 🔒 **Consent Management**: Built-in consent tracking for legal compliance
- ☁️ **Cloud Sync**: Automatic upload and processing via Meeting Minute Maker backend

## Installation

### Development Mode

1. Clone this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked"
5. Select the `chrome-extension` folder

### Configure API Settings

1. Click the extension icon in Chrome toolbar
2. Click "Extension Settings"
3. Enter your API key from [Meeting Minute Maker](http://localhost:5173)
4. Save settings

## Usage

1. **Join a Google Meet call**
2. **Click the extension icon** in your Chrome toolbar
3. **Enter meeting title** and **check the consent box**
4. **Click "Start Recording"** - all participants will see a recording indicator
5. **Click "Stop Recording"** when done - the recording will automatically upload

## Legal Requirements

⚠️ **Important**: Recording laws vary by jurisdiction. You are responsible for:

- Informing all participants before recording
- Obtaining consent where required by law
- Storing consent records (the extension logs this automatically)
- Complying with local recording laws (one-party vs two-party consent)

## Permissions

This extension requires:

- `tabCapture`: To record audio from Google Meet tabs
- `storage`: To save settings and consent logs
- `activeTab`: To detect Google Meet pages
- `scripting`: To show recording indicators

## Privacy

- Recordings are processed using your own API key
- All data is sent to your configured backend endpoint
- Consent logs are stored both locally and on your server
- No data is shared with third parties

## Troubleshooting

### "Failed to capture audio stream"
- Google Meet may block audio capture due to privacy settings
- Try using the system audio recording instead
- Ensure microphone permissions are granted

### "API key not configured"
- Go to Extension Settings and enter your API key
- Get your API key from the Meeting Minute Maker dashboard

### Recording not uploading
- Check your API endpoint is correct and reachable
- Ensure your backend server is running
- Check the browser console for detailed error messages

## Development

### File Structure

```
chrome-extension/
├── manifest.json          # Extension configuration
├── background.js          # Service worker (recording logic)
├── popup.html            # Extension popup UI
├── popup.js              # Popup logic
├── options.html          # Settings page
├── options.js            # Settings logic
├── content.js            # Injected into Google Meet
└── icons/                # Extension icons
```

### Building for Production

1. Update version in `manifest.json`
2. Create icons (16x16, 48x48, 128x128)
3. Zip the extension folder
4. Upload to Chrome Web Store

## License

See LICENSE file for details.

## Support

For issues and feature requests, visit [Meeting Minute Maker Support](http://localhost:5173/contact)
