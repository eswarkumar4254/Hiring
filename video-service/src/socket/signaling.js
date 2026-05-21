const sessionController = require('../controllers/sessionController');

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Join a session
    socket.on('join-session', (sessionId) => {
      const validation = sessionController.validateSessionForJoin(sessionId);
      
      if (!validation.valid) {
        socket.emit('session-error', validation.error);
        return;
      }

      // Add user to the in-memory session map
      const session = sessionController.addUserToSession(sessionId, socket.id);
      
      // Keep track of the session on the socket object for easy disconnect cleanup
      socket.sessionId = sessionId;
      socket.join(sessionId);

      // Determine Role: caller (1st user) or callee (2nd user)
      const role = session.users.length === 1 ? 'caller' : 'callee';
      socket.emit('session-joined', { sessionId, role });

      console.log(`Socket ${socket.id} joined session ${sessionId} as ${role}`);

      // If the session now has 2 users, both peers are ready
      if (session.users.length === 2) {
        io.to(sessionId).emit('peer-ready');
        console.log(`Session ${sessionId} is now ready (2 users)`);
      }
    });

    // WebRTC Signaling: Offer
    socket.on('offer', (data) => {
      // Relays the offer to everyone else in the room (which is exactly 1 other person)
      socket.to(data.sessionId).emit('offer', data.sdp);
    });

    // WebRTC Signaling: Answer
    socket.on('answer', (data) => {
      socket.to(data.sessionId).emit('answer', data.sdp);
    });

    // WebRTC Signaling: ICE Candidate
    socket.on('ice-candidate', (data) => {
      socket.to(data.sessionId).emit('ice-candidate', data.candidate);
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
      
      if (socket.sessionId) {
        // Remove from session tracking
        sessionController.removeUserFromSession(socket.sessionId, socket.id);
        
        // Notify the remaining peer that the other user disconnected
        socket.to(socket.sessionId).emit('peer-disconnected');
        console.log(`Emitted peer-disconnected to session ${socket.sessionId}`);
      }
    });
  });
};
