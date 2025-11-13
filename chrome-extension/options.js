// Options page logic
const elements = {
  apiKey: document.getElementById('apiKey'),
  apiEndpoint: document.getElementById('apiEndpoint'),
  autoUpload: document.getElementById('autoUpload'),
  saveBtn: document.getElementById('saveBtn'),
  testBtn: document.getElementById('testBtn'),
  success: document.getElementById('success')
};

// Load saved settings
document.addEventListener('DOMContentLoaded', async () => {
  const settings = await chrome.storage.sync.get(['authToken', 'apiEndpoint', 'autoUpload']);
  
  // Show auth status instead of API key
  if (settings.authToken) {
    elements.apiKey.value = '••••••••••••••••';
    elements.apiKey.disabled = true;
  }
  
  if (settings.apiEndpoint) {
    elements.apiEndpoint.value = settings.apiEndpoint;
  } else {
    elements.apiEndpoint.value = 'http://localhost:5173/api';
  }
  
  if (settings.autoUpload !== undefined) {
    elements.autoUpload.checked = settings.autoUpload;
  }
});

// Save settings
elements.saveBtn.addEventListener('click', async () => {
  const settings = {
    apiEndpoint: elements.apiEndpoint.value.trim() || 'http://localhost:5173/api',
    autoUpload: elements.autoUpload.checked
  };

  await chrome.storage.sync.set(settings);
  
  // Show success message
  elements.success.style.display = 'block';
  setTimeout(() => {
    elements.success.style.display = 'none';
  }, 3000);
});

// Test connection
elements.testBtn.addEventListener('click', async () => {
  const apiEndpoint = elements.apiEndpoint.value.trim() || 'http://localhost:5173/api';
  const auth = await chrome.storage.sync.get(['authToken', 'userEmail']);

  if (!auth.authToken) {
    alert('Please sign in to the extension first');
    return;
  }

  elements.testBtn.disabled = true;
  elements.testBtn.textContent = 'Testing...';

  try {
    const response = await fetch(`${apiEndpoint}/auth/verify`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${auth.authToken}`
      }
    });

    if (response.ok) {
      alert(`✓ Connection successful!\nLogged in as: ${auth.userEmail}`);
    } else {
      alert(`✗ Connection failed\nStatus: ${response.status}\nPlease check the web app is running at http://localhost:5173`);
    }
  } catch (error) {
    alert(`✗ Connection error\n${error.message}\n\nPlease check:\n- Web app is running at http://localhost:5173\n- Network connection`);
  } finally {
    elements.testBtn.disabled = false;
    elements.testBtn.textContent = 'Test Connection';
  }
});
