/**
 * VideoClient - A reusable WebRTC 1-to-1 video API service client
 */
class VideoClient {
  constructor(config) {
    this.socketUrl = config.socketUrl || 'http://localhost:4000';
    
    // Support STUN/TURN configuration
    this.iceServers = config.iceServers || [
      { urls: 'stun:stun.l.google.com:19302' }
    ];

    this.socket = null;
    this.peerConnection = null;
    this.localStream = null;
    this.remoteStream = null;
    this.sessionId = null;
    this.role = null; // 'caller' or 'callee'

    // Callbacks
    this.onLocalTrack = config.onLocalTrack || (() => {});
    this.onRemoteTrack = config.onRemoteTrack || (() => {});
    this.onPeerDisconnected = config.onPeerDisconnected || (() => {});
    this.onLog = config.onLog || console.log;
  }

  /**
   * Initializes local camera and microphone
   */
  async initMedia() {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      this.onLocalTrack(this.localStream);
      this.onLog('Local media initialized');
    } catch (err) {
      this.onLog(`Failed to get local media: ${err.message}`);
      throw err;
    }
  }

  /**
   * Toggles local audio track
   */
  toggleAudio() {
    if (this.localStream) {
      const audioTrack = this.localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        return audioTrack.enabled;
      }
    }
    return false;
  }

  /**
   * Toggles local video track
   */
  toggleVideo() {
    if (this.localStream) {
      const videoTrack = this.localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        return videoTrack.enabled;
      }
    }
    return false;
  }

  /**
   * Connects to the signaling server and joins a session
   */
  joinSession(sessionId) {
    this.sessionId = sessionId;
    
    // 1. Connect Socket
    this.socket = io(this.socketUrl);
    
    this.socket.on('connect', () => {
      this.onLog(`Connected to signaling server as ${this.socket.id}`);
      this.socket.emit('join-session', this.sessionId);
    });

    this.socket.on('session-error', (err) => {
      this.onLog(`Session Error: ${err}`);
      this.disconnect();
    });

    this.socket.on('session-joined', (data) => {
      this.role = data.role;
      this.onLog(`Joined session ${this.sessionId} as ${this.role}`);
    });

    // 2. Peer Ready event triggers WebRTC connection
    this.socket.on('peer-ready', async () => {
      this.onLog('Peer is ready. Initializing WebRTC connection...');
      this.initPeerConnection();

      // Only the 'caller' initiates the offer to prevent collision
      if (this.role === 'caller') {
        this.onLog('Role is caller. Creating offer...');
        try {
          const offer = await this.peerConnection.createOffer();
          await this.peerConnection.setLocalDescription(offer);
          this.socket.emit('offer', { sessionId: this.sessionId, sdp: offer });
        } catch (err) {
          this.onLog(`Error creating offer: ${err}`);
        }
      }
    });

    // 3. WebRTC Signaling Events
    this.socket.on('offer', async (sdp) => {
      if (this.role === 'callee') {
        this.onLog('Received offer. Creating answer...');
        if (!this.peerConnection) this.initPeerConnection();
        
        try {
          await this.peerConnection.setRemoteDescription(new RTCSessionDescription(sdp));
          const answer = await this.peerConnection.createAnswer();
          await this.peerConnection.setLocalDescription(answer);
          this.socket.emit('answer', { sessionId: this.sessionId, sdp: answer });
        } catch (err) {
          this.onLog(`Error handling offer: ${err}`);
        }
      }
    });

    this.socket.on('answer', async (sdp) => {
      this.onLog('Received answer');
      try {
        await this.peerConnection.setRemoteDescription(new RTCSessionDescription(sdp));
      } catch (err) {
        this.onLog(`Error setting remote answer: ${err}`);
      }
    });

    this.socket.on('ice-candidate', async (candidate) => {
      if (this.peerConnection) {
        try {
          await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          this.onLog(`Error adding ICE candidate: ${err}`);
        }
      }
    });

    this.socket.on('peer-disconnected', () => {
      this.onLog('Peer disconnected');
      if (this.peerConnection) {
        this.peerConnection.close();
        this.peerConnection = null;
      }
      this.remoteStream = null;
      this.onPeerDisconnected();
    });
  }

  /**
   * Internal method to set up the RTCPeerConnection
   */
  initPeerConnection() {
    this.peerConnection = new RTCPeerConnection({
      iceServers: this.iceServers
    });

    // Add local tracks to the connection
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        this.peerConnection.addTrack(track, this.localStream);
      });
    }

    // Handle remote tracks
    this.peerConnection.ontrack = (event) => {
      this.onLog(`Received remote track: ${event.track.kind}`);
      if (!this.remoteStream) {
        this.remoteStream = new MediaStream();
        this.onRemoteTrack(this.remoteStream);
      }
      this.remoteStream.addTrack(event.track);
    };

    // Send ICE candidates to the signaling server
    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        this.socket.emit('ice-candidate', {
          sessionId: this.sessionId,
          candidate: event.candidate
        });
      }
    };

    this.peerConnection.onconnectionstatechange = () => {
      this.onLog(`WebRTC Connection State: ${this.peerConnection.connectionState}`);
    };
  }

  /**
   * Disconnects everything
   */
  disconnect() {
    if (this.localStream) {
      this.localStream.getTracks().forEach(t => t.stop());
    }
    if (this.peerConnection) {
      this.peerConnection.close();
    }
    if (this.socket) {
      this.socket.disconnect();
    }
    this.onLog('Disconnected completely.');
  }
}

// Attach to window for the browser tag usage
window.VideoClient = VideoClient;
