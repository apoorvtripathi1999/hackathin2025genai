# TESTING INSTRUCTIONS

## Quick Test Steps:

1. **Reload the Extension**
   - Go to `chrome://extensions/`
   - Find "Meeting Minute Maker - Recorder"
   - Click the reload icon (🔄)

2. **Open Test Page**
   - Navigate to `chrome-extension://<YOUR_EXTENSION_ID>/test.html`
   - OR right-click extension icon → Manage Extension → Extension ID
   - Then open: `chrome-extension://[paste-id-here]/test.html`

3. **Test Storage Sync**
   - Open http://localhost:5173/app/dashboard in another tab
   - Login with email: test@example.com
   - On test.html, click "Add Test Meeting"
   - Click "View Website localStorage" 
   - Check if meeting appears in website storage
   - Refresh dashboard - meeting should appear

4. **Test Recording**
   - Join any Google Meet or open any tab
   - Click extension icon
   - Login with: test@example.com
   - Enter meeting title: "My Test Meeting"
   - Check consent box
   - Click "Start Recording"
   - Wait 5 seconds
   - Click "Stop Recording"
   - You should see an alert with success message
   - Check dashboard - meeting should appear immediately

## Debugging:

If it's not working, open Chrome DevTools:

**Extension Background:**
- Go to `chrome://extensions/`
- Click "Service worker" under the extension
- Check Console for errors

**Extension Popup:**
- Right-click extension icon → Inspect popup
- Check Console tab

**Website:**
- Press F12 on dashboard
- Console tab - should see: "Loading meetings from localStorage: X"
- Application tab → Local Storage → http://localhost:5173
- Check if 'meetings' key exists with data

## Common Issues:

1. **"Cannot access chrome.scripting"** → Extension needs reload after manifest change
2. **No meetings appearing** → Check host_permissions includes localhost
3. **Recording fails** → Must be on Google Meet tab when starting
4. **Auth not syncing** → Both extension and website must use same email
