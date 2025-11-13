// Background Service Worker for Chrome Extension
let mediaRecorder = null;
let recordedChunks = [];
let streamId = null;
let isRecording = false;

// Listen for messages from popup and offscreen document
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.target === 'background' || !request.target) {
    if (request.action === 'startRecording') {
      startRecording(request.consent, request.meetingTitle)
        .then(() => sendResponse({ success: true }))
        .catch((error) => sendResponse({ success: false, error: error.message }));
      return true;
    }

    if (request.action === 'stopRecording') {
      // Send stop message to offscreen document
      chrome.runtime.sendMessage({
        type: 'stop-recording',
        target: 'offscreen'
      });
      return true;
    }

    if (request.action === 'getStatus') {
      sendResponse({ isRecording, duration: recordedChunks.length });
      return true;
    }
  }

  // Handle messages from offscreen document
  if (request.type === 'recording-data') {
    recordedChunks.push(request.data);
  }

  if (request.type === 'recording-stopped') {
    isRecording = false;
    chrome.action.setBadgeText({ text: '' });
    
    console.log('Processing recording...');
    processRecording(request.meetingTitle)
      .then((result) => {
        console.log('Recording processed successfully:', result);
        
        // Send success message to popup
        chrome.runtime.sendMessage({
          type: 'recording-complete',
          target: 'popup',
          result: result
        });
      })
      .catch((error) => {
        console.error('Error processing recording:', error);
        
        // Send error to popup
        chrome.runtime.sendMessage({
          type: 'recording-error',
          target: 'popup',
          error: error.message
        });
      });
  }
});

async function startRecording(consentGiven, meetingTitle) {
  if (isRecording) {
    throw new Error('Recording already in progress');
  }

  if (!consentGiven) {
    throw new Error('Recording consent is required');
  }

  try {
    // Get the current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab.url || !tab.url.includes('meet.google.com')) {
      throw new Error('Please open a Google Meet call to start recording');
    }

    // Create or get offscreen document for recording
    await setupOffscreenDocument();

    // Get stream ID for tab capture
    const streamId = await chrome.tabCapture.getMediaStreamId({
      targetTabId: tab.id
    });

    // Send message to offscreen document to start recording
    chrome.runtime.sendMessage({
      type: 'start-recording',
      target: 'offscreen',
      data: { streamId, meetingTitle }
    });

    isRecording = true;

    // Store consent log
    await storeConsentLog(consentGiven, meetingTitle);

    // Update badge
    chrome.action.setBadgeText({ text: 'REC' });
    chrome.action.setBadgeBackgroundColor({ color: '#FF0000' });

    console.log('Recording started successfully');
  } catch (error) {
    console.error('Error starting recording:', error);
    throw error;
  }
}

async function setupOffscreenDocument() {
  const existingContexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT']
  });

  if (existingContexts.length > 0) {
    return;
  }

  await chrome.offscreen.createDocument({
    url: 'offscreen.html',
    reasons: ['USER_MEDIA'],
    justification: 'Recording audio from Google Meet tab'
  });
}

async function stopRecording() {
  if (!isRecording) {
    throw new Error('No recording in progress');
  }

  // Send stop message to offscreen document
  chrome.runtime.sendMessage({
    type: 'stop-recording',
    target: 'offscreen'
  });

  return { success: true };
}

async function processRecording(meetingTitle = 'Untitled Meeting') {
  try {
    // Create blob from recorded chunks
    const blob = new Blob(recordedChunks, { type: 'audio/webm' });
    const duration = recordedChunks.length; // Approximate duration in seconds

    console.log(`Recording completed: ${blob.size} bytes, ~${duration}s`);

    // Get auth token
    const auth = await chrome.storage.sync.get(['authToken', 'userEmail']);
    
    if (!auth.authToken) {
      throw new Error('Not authenticated. Please sign in to the extension.');
    }

    console.log('Creating meeting for user:', auth.userEmail);

    // Create meeting object
    const meeting = {
      id: Date.now().toString(),
      title: meetingTitle,
      status: 'processing',
      created_at: new Date().toISOString(),
      user_email: auth.userEmail,
      duration_seconds: duration,
      size_bytes: blob.size
    };

    // Store in chrome.storage.local (extension storage)
    const { meetings = [] } = await chrome.storage.local.get(['meetings']);
    meetings.unshift(meeting);
    await chrome.storage.local.set({ meetings });
    
    console.log('Stored in extension storage:', meeting);

    // IMPORTANT: Also inject into the website's localStorage
    // Get all tabs with the dashboard open
    const tabs = await chrome.tabs.query({ url: 'http://localhost:5173/*' });
    
    if (tabs.length > 0) {
      for (const tab of tabs) {
        try {
          await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: (meetingData) => {
              const meetings = JSON.parse(localStorage.getItem('meetings') || '[]');
              meetings.unshift(meetingData);
              localStorage.setItem('meetings', JSON.stringify(meetings));
              console.log('Meeting added to website localStorage:', meetingData);
              
              // Trigger storage event
              window.dispatchEvent(new StorageEvent('storage', {
                key: 'meetings',
                newValue: JSON.stringify(meetings),
                url: window.location.href
              }));
            },
            args: [meeting]
          });
          console.log('Injected meeting into tab:', tab.id);
        } catch (err) {
          console.error('Failed to inject into tab:', err);
        }
      }
    } else {
      console.warn('No dashboard tabs open. Meeting stored but not synced to website.');
    }

    // Clear recorded chunks
    recordedChunks = [];

    return {
      meetingId: meeting.id,
      uploadSize: blob.size,
      duration: duration,
      synced: tabs.length > 0
    };
  } catch (error) {
    console.error('Error processing recording:', error);
    throw error;
  }
}

async function storeConsentLog(consentGiven, meetingTitle) {
  const consentLog = {
    timestamp: new Date().toISOString(),
    meetingTitle: meetingTitle,
    consentGiven: consentGiven,
    userAgent: navigator.userAgent
  };

  // Store in chrome.storage
  const logs = await chrome.storage.local.get(['consentLogs']) || { consentLogs: [] };
  logs.consentLogs.push(consentLog);
  await chrome.storage.local.set({ consentLogs: logs.consentLogs });

  // Also send to backend for permanent storage
  try {
    const auth = await chrome.storage.sync.get(['authToken']);
    const apiEndpoint = 'http://localhost:5173/api';

    await fetch(`${apiEndpoint}/consent-logs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${auth.authToken}`
      },
      body: JSON.stringify(consentLog)
    });
  } catch (error) {
    console.error('Failed to store consent log on server:', error);
  }
}
