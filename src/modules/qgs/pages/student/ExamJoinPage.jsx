import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { qgsService } from "../../services/qgsService";
import { Toast } from "../../components/QGSUI";

export default function ExamJoinPage() {
  const [examCode, setExamCode] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState({ msg: "", type: "" });
  const navigate = useNavigate();

  const handleJoin = async () => {
    if (!examCode.trim() || !otp.trim()) {
      setError("Please enter both exam code and OTP.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await qgsService.joinExam(examCode, otp);
      // Navigate to the actual exam taking page with the session data
      navigate("/candidate/qgs/exam-taking", { 
        state: { 
            session_id: res.data.session_id,
            exam_title: res.data.exam_title,
            questions: res.data.questions
        } 
      });
    } catch (err) {
      setError(err?.response?.data?.detail || "Invalid exam code or OTP.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-wrapper fade-in" style={{ maxWidth: 520, margin: "0 auto", paddingTop: "2rem" }}>
      <Toast {...toast} />
      <div className="card" style={{ padding: "2rem" }}>
        <h2 style={{ marginBottom: "0.3rem" }}>Join Exam</h2>
        <p style={{ fontSize: "0.82rem", marginBottom: "1.5rem", color: "var(--text-muted)" }}>
          Enter your exam code and verification OTP to start.
        </p>

        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div className="form-group">
            <label>Exam Code</label>
            <input 
              value={examCode} 
              onChange={e => setExamCode(e.target.value.toUpperCase())} 
              placeholder="e.g. OS-MID-2026" 
            />
          </div>
          <div className="form-group">
            <label>Verification OTP</label>
            <input 
              value={otp} 
              onChange={e => setOtp(e.target.value)} 
              placeholder="6-digit OTP" 
              maxLength={8} 
            />
          </div>
          {error && <div className="alert alert-error">{error}</div>}
          <button 
            className="btn btn-primary btn-full btn-lg" 
            onClick={handleJoin} 
            disabled={loading}
          >
            {loading ? <><div className="spinner" />Validating…</> : "Join Assessment →"}
          </button>
        </div>
      </div>
    </div>
  );
}
