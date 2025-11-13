// Content Script - Injected into Google Meet pages
console.log('Meeting Minute Maker: Content script loaded');

// Detect when user joins a meeting
let meetingDetected = false;

function detectMeeting() {
  // Check if we're in an active meeting
  const meetingCode = window.location.pathname.split('/').pop();
  const isMeeting = meetingCode && meetingCode.length > 5;
  
  if (isMeeting && !meetingDetected) {
    meetingDetected = true;
    showRecordingBanner();
  }
}

function showRecordingBanner() {
  // Create a banner to inform participants that recording is available
  const banner = document.createElement('div');
  banner.id = 'mmm-recording-banner';
  banner.style.cssText = `
    position: fixed;
    top: 16px;
    right: 16px;
    background: linear-gradient(135deg, #1e3a8a, #1e40af);
    color: white;
    padding: 12px 20px;
    border-radius: 12px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    z-index: 10000;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 14px;
    display: flex;
    align-items: center;
    gap: 12px;
    max-width: 350px;
  `;
  
  banner.innerHTML = `
    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
      <path fill-rule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clip-rule="evenodd" />
    </svg>
    <div>
      <div style="font-weight: 600; margin-bottom: 2px;">Meeting Recorder Ready</div>
      <div style="font-size: 12px; opacity: 0.9;">Click the extension icon to start recording</div>
    </div>
    <button id="mmm-dismiss-banner" style="
      background: rgba(255, 255, 255, 0.2);
      border: none;
      color: white;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      line-height: 1;
    ">×</button>
  `;
  
  document.body.appendChild(banner);
  
  // Dismiss button
  document.getElementById('mmm-dismiss-banner').addEventListener('click', () => {
    banner.remove();
  });
  
  // Auto-dismiss after 10 seconds
  setTimeout(() => {
    if (banner.parentElement) {
      banner.style.transition = 'opacity 0.3s ease-out';
      banner.style.opacity = '0';
      setTimeout(() => banner.remove(), 300);
    }
  }, 10000);
}

// Listen for recording state changes from background
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'recordingStarted') {
    showRecordingIndicator();
  } else if (request.action === 'recordingStopped') {
    hideRecordingIndicator();
  }
});

function showRecordingIndicator() {
  const indicator = document.createElement('div');
  indicator.id = 'mmm-recording-indicator';
  indicator.style.cssText = `
    position: fixed;
    top: 16px;
    left: 50%;
    transform: translateX(-50%);
    background: #dc2626;
    color: white;
    padding: 10px 20px;
    border-radius: 24px;
    box-shadow: 0 4px 12px rgba(220, 38, 38, 0.4);
    z-index: 10000;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 14px;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: 8px;
  `;
  
  indicator.innerHTML = `
    <div style="
      width: 8px;
      height: 8px;
      background: white;
      border-radius: 50%;
      animation: pulse 2s infinite;
    "></div>
    RECORDING
  `;
  
  // Add pulse animation
  const style = document.createElement('style');
  style.textContent = `
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
  `;
  document.head.appendChild(style);
  
  document.body.appendChild(indicator);
}

function hideRecordingIndicator() {
  const indicator = document.getElementById('mmm-recording-indicator');
  if (indicator) {
    indicator.remove();
  }
}

// Check for meeting on load and URL changes
detectMeeting();

// Listen for navigation changes (Google Meet is a SPA)
let lastUrl = location.href;
new MutationObserver(() => {
  const url = location.href;
  if (url !== lastUrl) {
    lastUrl = url;
    meetingDetected = false;
    detectMeeting();
  }
}).observe(document, { subtree: true, childList: true });
