const { v4: uuidv4 } = require('uuid');

// In-memory store (Replace with Redis/MongoDB for production scaling)
// Schema: session = { id, users: [socketId1, socketId2], createdAt }
const sessions = new Map();

/**
 * Creates a new session
 * @returns {Object} { sessionId, token }
 */
const createSession = () => {
  const sessionId = uuidv4();
  // We can add an optTRIVEDAl token here for auth if needed later
  const token = uuidv4(); 
  
  sessions.set(sessionId, {
    id: sessionId,
    users: [],
    createdAt: Date.now()
  });

  return { sessionId, token };
};

/**
 * Validates if a session can be joined
 * @param {string} sessionId 
 * @returns {Object} { valid, error }
 */
const validateSessionForJoin = (sessionId) => {
  const session = sessions.get(sessionId);
  if (!session) {
    // Auto-create session if it doesn't exist (it will be created in addUserToSession)
    return { valid: true, error: null };
  }
  if (session.users.length >= 2) {
    return { valid: false, error: 'Session is full (max 2 participants)' };
  }
  return { valid: true, error: null };
};

/**
 * Gets session info
 * @param {string} sessionId 
 * @returns {Object|null}
 */
const getSession = (sessionId) => {
  return sessions.get(sessionId) || null;
};

/**
 * Adds a user to a session
 * @param {string} sessionId 
 * @param {string} socketId 
 * @returns {Object} The updated session
 */
const addUserToSession = (sessionId, socketId) => {
  let session = sessions.get(sessionId);
  if (!session) {
    // Create session on the fly
    session = {
      id: sessionId,
      users: [],
      createdAt: Date.now()
    };
    sessions.set(sessionId, session);
  }
  
  if (session && !session.users.includes(socketId)) {
    session.users.push(socketId);
    sessions.set(sessionId, session);
  }
  return session;
};

/**
 * Removes a user from a session
 * @param {string} sessionId 
 * @param {string} socketId 
 * @returns {Object} The updated session
 */
const removeUserFromSession = (sessionId, socketId) => {
  const session = sessions.get(sessionId);
  if (session) {
    session.users = session.users.filter(id => id !== socketId);
    if (session.users.length === 0) {
      // OptTRIVEDAl: Auto-cleanup empty sessions immediately
      sessions.delete(sessionId);
      return null;
    }
    sessions.set(sessionId, session);
  }
  return session;
};

module.exports = {
  createSession,
  validateSessionForJoin,
  getSession,
  addUserToSession,
  removeUserFromSession
};
