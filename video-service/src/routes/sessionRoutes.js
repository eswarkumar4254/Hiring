const express = require('express');
const router = express.Router();
const sessionController = require('../controllers/sessionController');

// POST /sessions -> Create a new session
router.post('/', (req, res) => {
  const { sessionId, token } = sessionController.createSession();
  res.status(201).json({ sessionId, token, message: 'Session created successfully' });
});

// GET /sessions/:id -> Get session details
router.get('/:id', (req, res) => {
  const { id } = req.params;
  const session = sessionController.getSession(id);
  
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }
  
  res.status(200).json({ 
    sessionId: session.id, 
    participantCount: session.users.length 
  });
});

// POST /sessions/:id/join -> Validate session for joining
router.post('/:id/join', (req, res) => {
  const { id } = req.params;
  const validation = sessionController.validateSessionForJoin(id);
  
  if (!validation.valid) {
    return res.status(403).json({ error: validation.error });
  }
  
  res.status(200).json({ message: 'Session is valid for joining' });
});

module.exports = router;
