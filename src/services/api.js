import axios from 'axios';

const API_URL = `http://${window.location.hostname}:5000/api/v1`;

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add a request interceptor for JWT
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('triveda_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const authService = {
  login: (credentials) => api.post('/auth/login', credentials),
  signup: (userData) => api.post('/auth/signup', userData),
  changePassword: (data) => api.post('/auth/change-password', data),
  uploadProfilePic: (formData) => api.post('/auth/profile-pic', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
};

export const jobService = {
  getAll: () => api.get('/jobs/'),
  getById: (id) => api.get(`/jobs/${id}`),
  create: (jobData) => api.post('/jobs/', jobData),
};

export const candidateService = {
  getProfile: (id) => api.get(`/candidates/${id}`),
  uploadResume: (formData) => api.post('/candidates/upload-resume', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
};

export const applicationService = {
  apply: (jobId, candidateId) => api.post('/applications/', { job_id: jobId, candidate_id: candidateId }),
  updateStatus: (id, status) => api.patch(`/applications/${id}/status?new_status=${status}`),
};

export const aiService = {
  generateJD: (title, requirements) => api.post('/ai/generate-jd', { title, requirements }),
  summarizeCandidate: (id) => api.get(`/ai/summarize-candidate/${id}`),
};

export const lsrwService = {
  startTest: (data) => api.post('/lsrw/start-test', data),
  submitResponse: (data) => api.post('/lsrw/submit-response', data),
  completeTest: (attemptId, results) => api.post(`/lsrw/complete-test/${attemptId}`, results),
  getHistory: () => api.get('/lsrw/history'),
  getAchievements: () => api.get('/lsrw/achievements'),
};

export default api;
