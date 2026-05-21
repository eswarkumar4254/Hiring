import api from '../../../services/api';

export const qgsService = {
  // Admin Endpoints
  listQuestions: () => api.get('/qgs/admin/questions'),
  bulkUpload: (qs) => api.post('/qgs/admin/questions/bulk', { questions: qs }),
  uploadCSV: (file) => { 
    const fd = new FormData(); 
    fd.append("file", file); 
    return api.post("/qgs/admin/questions/upload-csv", fd, { headers: { 'Content-Type': 'multipart/form-data' } }); 
  },
  uploadPDF: (file) => { 
    const fd = new FormData(); 
    fd.append("file", file); 
    return api.post("/qgs/admin/questions/upload-pdf", fd, { headers: { 'Content-Type': 'multipart/form-data' } }); 
  },
  listExams: () => api.get('/qgs/admin/exams'),
  createExam: (p) => api.post('/qgs/admin/exams', p),
  autoGenerate: (p) => api.post('/qgs/admin/exams/auto-generate', p),
  previewGenerate: (p) => api.post('/qgs/admin/questions/preview-generate', p),
  autoFillDistractors: (p) => api.post('/qgs/admin/questions/auto-fill-distractors', p),
  terminateExam: (code) => api.post(`/qgs/admin/exams/${code}/terminate`),
  getExamResults: (code) => api.get(`/qgs/admin/exams/${code}/results`),
  getAnalytics: () => api.get('/qgs/admin/analytics'),

  // Candidate Endpoints
  listSessions: () => api.get('/qgs/candidate/sessions'),
  joinExam: (exam_code, verification_code) => api.post('/qgs/candidate/join-exam', { exam_code, verification_code }),
  submitExam: (sid, answers) => api.post(`/qgs/candidate/submit-exam/${sid}`, { answers }),
};

export default qgsService;
