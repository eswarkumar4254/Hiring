import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Landing from './pages/Landing'
import Login from './pages/Login'
import PasswordReset from './pages/PasswordReset'

// Recruiter portal
import RecruiterLayout from './layouts/RecruiterLayout'
import RecruiterDashboard from './pages/recruiter/RecruiterDashboard'
import InterviewPortal from './pages/recruiter/InterviewPortal'

// Candidate portal
import CandidateLayout from './layouts/CandidateLayout'
import CandidatePortal from './pages/candidate/CandidatePortal'
import ProfileDashboard from './pages/candidate/ProfileDashboard'
import LSRWModule from './modules/lsrw/LSRWModule'

// Admin portal
import Reports from './pages/admin/Reports'

// Iframe components
import ResumeViewer from './pages/ResumeViewer'
import SimulationLab from './pages/SimulationLab'

// Billing & CMS
import Pricing from './pages/Pricing'
import TenantAdminPortal from './pages/admin/TenantAdminPortal'
import AdminLogin from './pages/admin/AdminLogin'
import AdminConsole from './pages/admin/AdminConsole'
import AdminLayout from './layouts/AdminLayout'

// QGS Admin Pages
import QGSGenerate from './modules/qgs/pages/admin/GeneratePage'
import QGSQuestions from './modules/qgs/pages/admin/QuestionsPage'
import QGSExams from './modules/qgs/pages/admin/ExamsPage'
import QGSDesign from './modules/qgs/pages/admin/DesignPage'
import QGSResults from './modules/qgs/pages/admin/ResultsPage'

// QGS Student Pages
import QGSDashboard from './modules/qgs/pages/student/DashboardPage'
import QGSExamJoin from './modules/qgs/pages/student/ExamJoinPage'
import QGSExamTaking from './modules/qgs/pages/student/ExamPage'

import { AuthProvider, useAuth } from './context/AuthContext'

function AppContent() {
  const { user } = useAuth()

  // FORCE RESET GUARD (Candidates Only)
  if (user && user.must_reset_password && user.role === 'candidate') {
    return (
      <Routes>
        <Route path="/reset-password" element={<PasswordReset />} />
        <Route path="*" element={<Navigate to="/reset-password" replace />} />
      </Routes>
    )
  }

  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/reset-password" element={<PasswordReset />} />

      {/* Recruiter Portal — /recruiter/* */}
      <Route path="/recruiter" element={<RecruiterLayout />}>
        <Route index element={<RecruiterDashboard />} />
        <Route path="interviews" element={<InterviewPortal />} />
      </Route>

      {/* Candidate Portal — /candidate/* */}
      <Route path="/candidate" element={<CandidateLayout />}>
        <Route index element={<CandidatePortal />} />
        <Route path="profile" element={<ProfileDashboard />} />
        <Route path="lsrw" element={<LSRWModule />} />
        <Route path="qgs/dashboard" element={<QGSDashboard />} />
        <Route path="qgs/exam-join" element={<QGSExamJoin />} />
        <Route path="qgs/exam-taking" element={<QGSExamTaking />} />
      </Route>

      {/* Platform Level — Super Admin */}
      <Route path="/superadmin" element={<AdminConsole />} />

      {/* Tenant Level — Company Admin */}
      <Route path="/admin" element={<AdminLogin />} />
      <Route path="/admin/*" element={
        <AdminLayout>
          <Routes>
            <Route path="dashboard" element={<TenantAdminPortal />} />
            <Route path="reports" element={<Reports />} />
            <Route path="qgs/generate" element={<QGSGenerate />} />
            <Route path="qgs/questions" element={<QGSQuestions />} />
            <Route path="qgs/exams" element={<QGSExams />} />
            <Route path="qgs/design" element={<QGSDesign />} />
            <Route path="qgs/exams/:code/results" element={<QGSResults />} />
            <Route path="*" element={<Navigate to="dashboard" replace />} />
          </Routes>
        </AdminLayout>
      } />

      {/* Shared Workspace */}
      <Route path="/workspace/:sessionId" element={<InterviewPortal />} />

      {/* Iframe Ready Views */}
      <Route path="/resume/:sessionId" element={<ResumeViewer />} />
      <Route path="/simulation" element={<SimulationLab />} />
      <Route path="/pricing" element={<Pricing />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AuthProvider>
  )
}
