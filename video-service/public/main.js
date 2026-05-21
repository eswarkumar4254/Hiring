const localVideo = document.getElementById('local-video');
const remoteVideo = document.getElementById('remote-video');
const logsDiv = document.getElementById('logs');
const sessionIdInput = document.getElementById('session-id');

function logMsg(msg) {
  const div = document.createElement('div');
  div.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
  logsDiv.appendChild(div);
  logsDiv.scrollTop = logsDiv.scrollHeight;
}

// Initialize Video Client
const videoClient = new VideoClient({
  socketUrl: window.location.origin, // Connect to same origin
  onLog: logMsg,
  onLocalTrack: (stream) => {
    localVideo.srcObject = stream;
  },
  onRemoteTrack: (stream) => {
    remoteVideo.srcObject = stream;
  },
  onPeerDisconnected: () => {
    remoteVideo.srcObject = null;
  }
});

// Auto-initialize camera on load
videoClient.initMedia().catch(console.error);

// UI Event Listeners
document.getElementById('btn-create').addEventListener('click', async () => {
  try {
    const res = await fetch('/sessions', { method: 'POST' });
    const data = await res.json();
    sessionIdInput.value = data.sessionId;
    logMsg(`Created Session: ${data.sessionId}`);
    
    // Auto-join the created session
    videoClient.joinSession(data.sessionId);
  } catch (err) {
    logMsg(`Failed to create session: ${err.message}`);
  }
});

document.getElementById('btn-join').addEventListener('click', async () => {
  const sessionId = sessionIdInput.value.trim();
  if (!sessionId) return alert('Enter a session ID');

  try {
    // Validate first via API
    const res = await fetch(`/sessions/${sessionId}/join`, { method: 'POST' });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Failed to join');
    }
    
    // If valid, connect socket
    videoClient.joinSession(sessionId);
  } catch (err) {
    logMsg(`Join Error: ${err.message}`);
  }
});

document.getElementById('btn-toggle-audio').addEventListener('click', () => {
  const isEnabled = videoClient.toggleAudio();
  logMsg(`Audio is now ${isEnabled ? 'ON' : 'OFF'}`);
});

document.getElementById('btn-toggle-video').addEventListener('click', () => {
  const isEnabled = videoClient.toggleVideo();
  logMsg(`Video is now ${isEnabled ? 'ON' : 'OFF'}`);
});
