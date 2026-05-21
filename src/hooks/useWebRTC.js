import { useEffect, useRef, useState } from 'react'
import { io } from 'socket.io-client'

const getVideoBase = () => `http://${window.location.hostname}:4000`

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    // Public TURN for cross-network/NAT traversal
    { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
    { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' },
    { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' },
  ]
}

/**
 * useWebRTC
 * - Immediately starts local camera when isActive becomes true
 * - Separately handles P2P WebRTC signaling via video-service on port 4000
 */
export function useWebRTC({ sessionId, localVideoRef, remoteVideoRef, isActive, onRemoteConnected, onRemoteDisconnected }) {
  const [isCameraReady, setIsCameraReady] = useState(false)
  const socketRef = useRef(null)
  const pcRef = useRef(null)
  const localStreamRef = useRef(null)
  const roleRef = useRef(null)

  // Use refs for callbacks so they are always fresh inside effects
  const onRemoteConnectedRef = useRef(onRemoteConnected)
  const onRemoteDisconnectedRef = useRef(onRemoteDisconnected)
  useEffect(() => { onRemoteConnectedRef.current = onRemoteConnected }, [onRemoteConnected])
  useEffect(() => { onRemoteDisconnectedRef.current = onRemoteDisconnected }, [onRemoteDisconnected])

  // ── Step 1: Start local camera as soon as interview is active ──
  useEffect(() => {
    if (!isActive) {
      setIsCameraReady(false)
      return
    }

    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        console.warn('[WebRTC] MediaDevices API not available. This usually happens on insecure origins (HTTP). Use localhost or HTTPS.');
        // We set ready anyway so signaling can try (even without video)
        setIsCameraReady(true)
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
        localStreamRef.current = stream
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream
        }
        setIsCameraReady(true)
      } catch (err) {
        console.error('[WebRTC] Camera access denied:', err)
        setIsCameraReady(true)
      }
    }

    startCamera()

    return () => {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(t => t.stop())
        localStreamRef.current = null
      }
      if (localVideoRef.current) localVideoRef.current.srcObject = null
      setIsCameraReady(false)
    }
  }, [isActive, localVideoRef])

  // ── Step 2: Connect to signaling server & establish P2P ──
  useEffect(() => {
    if (!isActive || !sessionId || !isCameraReady) return

    const socket = io(getVideoBase(), {
      transports: ['websocket', 'polling'],
      timeout: 10000,
      reconnection: true,
      reconnectTRIVEDAttempts: 5
    })
    socketRef.current = socket

    const createPeerConnection = () => {
      if (pcRef.current) {
        pcRef.current.close()
      }
      const pc = new RTCPeerConnection(ICE_SERVERS)
      pcRef.current = pc

      // Add local tracks to the peer connection
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => {
          pc.addTrack(track, localStreamRef.current)
        })
      }

      // Show remote stream when it arrives
      pc.ontrack = (event) => {
        if (remoteVideoRef.current && event.streams[0]) {
          remoteVideoRef.current.srcObject = event.streams[0]
          if (onRemoteConnectedRef.current) onRemoteConnectedRef.current()
        }
      }

      // Exchange ICE candidates via signaling server
      pc.onicecandidate = (event) => {
        if (event.candidate && socket.connected) {
          socket.emit('ice-candidate', { sessionId, candidate: event.candidate })
        }
      }

      return pc
    }

    socket.on('connect', () => {
      console.log('[WebRTC] Connected to signaling server, joining session:', sessionId)
      socket.emit('join-session', sessionId)
    })

    socket.on('connect_error', (err) => {
      console.warn('[WebRTC] Cannot reach video-service on port 4000:', err.message)
    })

    socket.on('session-joined', (data) => {
      roleRef.current = data.role
      console.log(`[WebRTC] Joined as: ${data.role}`)
    })

    socket.on('session-error', (err) => {
      console.error('[WebRTC] Session error:', err)
    })

    // Both peers in room — caller creates offer
    socket.on('peer-ready', async () => {
      if (roleRef.current !== 'caller') return
      const pc = createPeerConnection()
      const offer = await pc.createOffer()
      await pc.setLocalDescription(offer)
      socket.emit('offer', { sessionId, sdp: offer })
    })

    // Callee receives offer, sends answer
    socket.on('offer', async (sdp) => {
      if (roleRef.current !== 'callee') return
      const pc = createPeerConnection()
      await pc.setRemoteDescription(new RTCSessionDescription(sdp))
      const answer = await pc.createAnswer()
      await pc.setLocalDescription(answer)
      socket.emit('answer', { sessionId, sdp: answer })
    })

    // Caller receives answer
    socket.on('answer', async (sdp) => {
      if (pcRef.current) {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp))
      }
    })

    // Both sides add ICE candidates
    socket.on('ice-candidate', async (candidate) => {
      if (pcRef.current) {
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate))
        } catch (err) {
          console.warn('[WebRTC] ICE candidate error:', err)
        }
      }
    })

    socket.on('peer-disconnected', () => {
      console.log('[WebRTC] Peer disconnected')
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null
      if (onRemoteDisconnectedRef.current) onRemoteDisconnectedRef.current()
      if (pcRef.current) {
        pcRef.current.close()
        pcRef.current = null
      }
    })

    return () => {
      socket.disconnect()
      if (pcRef.current) pcRef.current.close()
    }
  }, [isActive, sessionId, isCameraReady])

  const toggleScreenShare = async () => {
    if (!pcRef.current || !localStreamRef.current) return

    const videoSender = pcRef.current.getSenders().find(s => s.track.kind === 'video')
    
    if (videoSender.track.label.includes('screen') || videoSender.track.label.includes('window')) {
      // Switch back to camera
      const cameraStream = await navigator.mediaDevices.getUserMedia({ video: true })
      const cameraTrack = cameraStream.getVideoTracks()[0]
      videoSender.replaceTrack(cameraTrack)
      
      // Update local view
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = new MediaStream([cameraTrack, localStreamRef.current.getAudioTracks()[0]])
      }
    } else {
      // Switch to screen share
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true })
        const screenTrack = screenStream.getVideoTracks()[0]
        videoSender.replaceTrack(screenTrack)

        // Update local view
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = new MediaStream([screenTrack, localStreamRef.current.getAudioTracks()[0]])
        }

        screenTrack.onended = () => toggleScreenShare() // Auto switch back when sharing stops
      } catch (err) {
        console.error('Screen share failed:', err)
      }
    }
  }

  return { toggleScreenShare }
}
