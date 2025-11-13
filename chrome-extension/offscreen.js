// Offscreen document for handling MediaRecorder
let mediaRecorder = null;
let stream = null;

chrome.runtime.onMessage.addListener(async (message) => {
  if (message.target !== 'offscreen') {
    return;
  }

  if (message.type === 'start-recording') {
    const { streamId, meetingTitle } = message.data;

    try {
      // Get media stream using the stream ID
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          mandatory: {
            chromeMediaSource: 'tab',
            chromeMediaSourceId: streamId
          }
        }
      });

      // Create MediaRecorder
      mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          // Send data back to background script
          chrome.runtime.sendMessage({
            type: 'recording-data',
            target: 'background',
            data: event.data
          });
        }
      };

      mediaRecorder.onstop = () => {
        // Clean up
        if (stream) {
          stream.getTracks().forEach(track => track.stop());
          stream = null;
        }

        // Notify background script
        chrome.runtime.sendMessage({
          type: 'recording-stopped',
          target: 'background',
          meetingTitle: meetingTitle
        });
      };

      mediaRecorder.start(1000); // Collect data every second
      console.log('Recording started in offscreen document');
    } catch (error) {
      console.error('Error starting recording:', error);
      chrome.runtime.sendMessage({
        type: 'recording-error',
        target: 'background',
        error: error.message
      });
    }
  }

  if (message.type === 'stop-recording') {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
    }
  }
});

console.log('Offscreen document loaded');
