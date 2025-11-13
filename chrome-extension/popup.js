// Popup UI Logic
let isRecording = false;
let startTime = null;
let durationInterval = null;
let currentUser = null;

const elements = {
  startBtn: document.getElementById('startBtn'),
  stopBtn: document.getElementById('stopBtn'),
  optionsBtn: document.getElementById('optionsBtn'),
  logoutBtn: document.getElementById('logoutBtn'),
  meetingTitle: document.getElementById('meetingTitle'),
  consentCheckbox: document.getElementById('consentCheckbox'),
  statusIndicator: document.getElementById('statusIndicator'),
  statusText: document.getElementById('statusText'),
  idleView: document.getElementById('idleView'),
  recordingView: document.getElementById('recordingView'),
  duration: document.getElementById('duration'),
  error: document.getElementById('error'),
  success: document.getElementById('success'),
  loginView: document.getElementById('loginView'),
  mainView: document.getElementById('mainView'),
  loginEmail: document.getElementById('loginEmail'),
  loginPassword: document.getElementById('loginPassword'),
  loginBtn: document.getElementById('loginBtn')
};

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  // Check authentication
  const auth = await chrome.storage.sync.get(['authToken', 'userEmail']);
  
  if (!auth.authToken) {
    showLoginView();
    return;
  }

  currentUser = auth.userEmail;
  showMainView();

  // Check current status
  chrome.runtime.sendMessage({ action: 'getStatus' }, (response) => {
    if (response && response.isRecording) {
      showRecordingState();
    }
  });

  // Load saved meeting title
  const saved = await chrome.storage.local.get(['lastMeetingTitle']);
  if (saved.lastMeetingTitle) {
    elements.meetingTitle.value = saved.lastMeetingTitle;
  }

  // Listen for recording completion
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'recording-complete') {
      showIdleState();
      const syncMsg = message.result.synced 
        ? 'Recording saved and synced to dashboard!' 
        : 'Recording saved! Open the dashboard to view it.';
      alert(`✓ Success!\n\n${syncMsg}\n\nMeeting ID: ${message.result.meetingId}\nSize: ${(message.result.uploadSize / 1024).toFixed(2)} KB`);
      showSuccess(syncMsg);
      
      // Clear form
      elements.consentCheckbox.checked = false;
      elements.meetingTitle.value = '';
      elements.startBtn.disabled = true;
    } else if (message.type === 'recording-error') {
      showIdleState();
      alert(`✗ Recording Error\n\n${message.error}`);
      showError(message.error);
    }
  });
});

function showLoginView() {
  elements.loginView.style.display = 'block';
  elements.mainView.style.display = 'none';
}

function showMainView() {
  elements.loginView.style.display = 'none';
  elements.mainView.style.display = 'block';
}

// Enable start button when consent is checked
elements.consentCheckbox.addEventListener('change', () => {
  elements.startBtn.disabled = !elements.consentCheckbox.checked;
});

// Auto-save meeting title
elements.meetingTitle.addEventListener('input', () => {
  chrome.storage.local.set({ lastMeetingTitle: elements.meetingTitle.value });
});

// Start Recording
elements.startBtn.addEventListener('click', async () => {
  const meetingTitle = elements.meetingTitle.value.trim() || 'Untitled Meeting';
  const consentGiven = elements.consentCheckbox.checked;

  if (!consentGiven) {
    showError('You must confirm participant consent before recording.');
    return;
  }

  hideMessages();
  elements.startBtn.disabled = true;
  elements.startBtn.textContent = 'Starting...';

  try {
    const response = await chrome.runtime.sendMessage({
      action: 'startRecording',
      consent: consentGiven,
      meetingTitle: meetingTitle
    });

    if (response.success) {
      showRecordingState();
      showSuccess('Recording started successfully!');
    } else {
      throw new Error(response.error || 'Failed to start recording');
    }
  } catch (error) {
    showError(error.message);
    elements.startBtn.disabled = false;
    elements.startBtn.textContent = 'Start Recording';
  }
});

// Stop Recording
elements.stopBtn.addEventListener('click', async () => {
  elements.stopBtn.disabled = true;
  elements.stopBtn.textContent = 'Stopping...';

  try {
    await chrome.runtime.sendMessage({ action: 'stopRecording' });
    // Don't change UI here - wait for the recording-complete message
    console.log('Stop recording message sent');
  } catch (error) {
    showError(error.message);
    elements.stopBtn.disabled = false;
    elements.stopBtn.textContent = 'Stop Recording';
  }
});

// Login
elements.loginBtn.addEventListener('click', async () => {
  const email = elements.loginEmail.value.trim();
  const password = elements.loginPassword.value.trim();

  if (!email || !password) {
    showError('Please enter both email and password');
    return;
  }

  elements.loginBtn.disabled = true;
  elements.loginBtn.textContent = 'Signing in...';

  try {
    const authToken = 'ext_token_' + Date.now();
    
    await chrome.storage.sync.set({
      authToken: authToken,
      userEmail: email
    });

    // Also try to sync with website if it's open
    const tabs = await chrome.tabs.query({ url: 'http://localhost:5173/*' });
    if (tabs.length > 0) {
      for (const tab of tabs) {
        try {
          await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: (userEmail, token) => {
              localStorage.setItem('userEmail', userEmail);
              localStorage.setItem('authToken', token);
              localStorage.setItem('isAuthenticated', 'true');
              console.log('Extension synced auth to website:', userEmail);
            },
            args: [email, authToken]
          });
        } catch (err) {
          console.error('Failed to sync auth to website:', err);
        }
      }
    }

    currentUser = email;
    alert(`✓ Signed in successfully as ${email}`);
    showSuccess('Signed in successfully!');
    setTimeout(() => {
      showMainView();
    }, 1000);
  } catch (error) {
    showError('Login failed: ' + error.message);
    elements.loginBtn.disabled = false;
    elements.loginBtn.textContent = 'Sign In';
  }
});

// Logout
elements.logoutBtn.addEventListener('click', async () => {
  await chrome.storage.sync.remove(['authToken', 'userEmail']);
  currentUser = null;
  elements.loginEmail.value = '';
  elements.loginPassword.value = '';
  showLoginView();
});

// Open Options
elements.optionsBtn.addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

// UI State Management
function showRecordingState() {
  isRecording = true;
  elements.idleView.style.display = 'none';
  elements.recordingView.style.display = 'block';
  elements.statusIndicator.classList.add('recording');
  elements.statusText.textContent = 'Recording in progress';
  
  startTime = Date.now();
  updateDuration();
  durationInterval = setInterval(updateDuration, 1000);
}

function showIdleState() {
  isRecording = false;
  elements.idleView.style.display = 'block';
  elements.recordingView.style.display = 'none';
  elements.statusIndicator.classList.remove('recording');
  elements.statusText.textContent = 'Ready to record';
  elements.stopBtn.disabled = false;
  elements.stopBtn.textContent = 'Stop Recording';
  
  if (durationInterval) {
    clearInterval(durationInterval);
    durationInterval = null;
  }
}

function updateDuration() {
  if (!startTime) return;
  
  const elapsed = Math.floor((Date.now() - startTime) / 1000);
  const minutes = Math.floor(elapsed / 60);
  const seconds = elapsed % 60;
  
  elements.duration.textContent = 
    `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function showError(message) {
  elements.error.textContent = message;
  elements.error.style.display = 'block';
  setTimeout(() => {
    elements.error.style.display = 'none';
  }, 5000);
}

function showSuccess(message) {
  elements.success.textContent = message;
  elements.success.style.display = 'block';
  setTimeout(() => {
    elements.success.style.display = 'none';
  }, 5000);
}

function hideMessages() {
  elements.error.style.display = 'none';
  elements.success.style.display = 'none';
}
