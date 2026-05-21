import React, { createContext, useContext, useState, useEffect } from "react";
import { lsrwService } from "../../../services/api";
import { 
  LISTENING_QUESTIONS, 
  SPEAKING_QUESTIONS, 
  READING_PASSAGES, 
  WRITING_TOPICS, 
  GRAMMAR_QUESTIONS 
} from "../data/questions";

const LSRWContext = createContext();

export const SECTIONS = [
  {
    id: "listening",
    name: "Listening",
    questions: 10,
    instructions: "Listen to the audio sentence and repeat it clearly.",
  },
  {
    id: "speaking",
    name: "Speaking",
    questions: 10,
    instructions: "Read the sentence displayed on screen aloud.",
  },
  {
    id: "reading",
    name: "Reading",
    questions: 20,
    instructions: "Read the passages and answer the comprehension questions.",
  },
  {
    id: "writing",
    name: "Writing",
    questions: 1,
    instructions:
      "Write an essay on the given topic and complete the grammar exercises.",
  },
];

export const LSRWProvider = ({ children }) => {
  const [testQuestions, setTestQuestions] = useState({
    listening: LISTENING_QUESTIONS,
    speaking: SPEAKING_QUESTIONS,
    reading: READING_PASSAGES,
    writing: { topics: WRITING_TOPICS, grammar: GRAMMAR_QUESTIONS }
  });

  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);

  const initialState = {
    dbAttemptId: null,
    currentSectionIndex: -1,
    currentQuestionIndex: 0,
    examAttemptId: `EXAM-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
    testDate: new Date().toISOString(),
    responses: {
      listening: [],
      speaking: [],
      reading: [],
      writing: { essay: "", grammar: [] },
    },
    completed: false,
    startTime: null,
    results: null,
    history: [],
    achievements: [],
    isPracticing: false,
    practiceSectionId: null,
    practiceCompleted: false,
    practiceResults: null,
    currentTab: "dashboard",
    selectedHistoryReport: null,
  };

  const [state, setState] = useState(initialState);

  // Fetch history and achievements on load
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [historyRes, achievementsRes] = await Promise.all([
          lsrwService.getHistory(),
          lsrwService.getAchievements()
        ]);
        
        // Normalize history records
        const normalizedHistory = (historyRes.data || []).map(h => ({
          studentInfo: {
            attemptId: h.exam_attempt_id,
            date: h.test_date
          },
          overallScore: h.overall_score,
          sectionScores: h.section_scores,
          feedback: h.feedback?.feedback || {},
          insights: h.feedback?.insights || [],
          is_completed: h.is_completed,
          id: h.id
        }));

        setState(prev => ({
          ...prev,
          history: normalizedHistory,
          achievements: achievementsRes.data || []
        }));
      } catch (err) {
        console.error("Failed to fetch LSRW history:", err);
      }
    };
    fetchData();
  }, []);

  const startTest = async (userName = "Candidate") => {
    setIsLoadingQuestions(true);
    const examAttemptId = `EXAM-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    const testDate = new Date().toISOString();
    
    try {
      // Create attempt in DB
      const attemptRes = await lsrwService.startTest({
        exam_attempt_id: examAttemptId,
        test_date: testDate
      });

      setState((prev) => ({
        ...prev,
        dbAttemptId: attemptRes.data.id,
        currentSectionIndex: 0,
        currentQuestionIndex: 0,
        examAttemptId: examAttemptId,
        testDate: testDate,
        startTime: Date.now(),
        responses: {
          listening: [],
          speaking: [],
          reading: [],
          writing: { essay: "", grammar: {} },
        },
        completed: false,
        results: null,
      }));
    } catch (err) {
      console.error("Failed to start test in backend:", err);
    } finally {
      setIsLoadingQuestions(false);
    }
  };

  const nextQuestion = async (sectionId, response) => {
    // Save to backend
    if (state.dbAttemptId && !state.isPracticing) {
      try {
        await lsrwService.submitResponse({
          attempt_id: state.dbAttemptId,
          section_id: sectionId,
          question_index: state.currentQuestionIndex,
          student_answer: response.student_transcript || response.answer || "",
          score: response.score || 0,
          ai_analysis: response
        });
      } catch (err) {
        console.error("Failed to save response to backend:", err);
      }
    }

    setState((prev) => {
      const newResponses = { ...prev.responses };
      const responseWithContext = {
        ...response,
        exam_attempt_id: prev.examAttemptId,
        timestamp: new Date().toISOString()
      };

      if (Array.isArray(newResponses[sectionId])) {
        newResponses[sectionId][prev.currentQuestionIndex] = responseWithContext;
      } else {
        newResponses[sectionId] = { ...newResponses[sectionId], ...responseWithContext };
      }

      const section = SECTIONS[prev.currentSectionIndex];
      const isLastQuestion = prev.currentQuestionIndex === section.questions - 1;

      if (isLastQuestion) {
        if (prev.isPracticing) {
          const report = generateReport(newResponses);
          return {
            ...prev,
            responses: newResponses,
            practiceCompleted: true,
            practiceResults: report
          };
        }

        return {
          ...prev,
          responses: newResponses,
          currentSectionIndex: prev.currentSectionIndex + 1,
          currentQuestionIndex: 0,
        };
      }

      return {
        ...prev,
        responses: newResponses,
        currentQuestionIndex: prev.currentQuestionIndex + 1,
      };
    });
  };

  const generateReport = (responses) => {
    // ... same logic as before ...
    // [I'll keep the scoring logic the same to maintain functional parity]
    const listeningTotal = 10;
    const listeningScores = (responses.listening || []).map(r => r.score || 0);
    const listeningScore = Math.round(listeningScores.reduce((a, b) => a + b, 0) / listeningTotal);

    const speakingTotal = 10;
    const speakingScores = (responses.speaking || []).map(r => {
      const acc = typeof r.accuracy === 'number' ? r.accuracy : 0;
      const flu = typeof r.fluency === 'number' ? r.fluency : 0;
      return (acc + flu) / 2;
    });
    const speakingScore = Math.round(speakingScores.reduce((a, b) => a + b, 0) / speakingTotal);

    const readingTotal = 20;
    const readingScores = (responses.reading || []).map(r => r.score || 0);
    const readingScore = Math.round(readingScores.reduce((a, b) => a + b, 0) / readingTotal);

    const essayData = responses.writing?.essayScore || { score: 0 };
    const grammarData = responses.writing?.grammarScores || [];
    const essayMark = ((essayData.score || 0) / 100) * 10;
    const grammarMarks = grammarData.reduce((acc, q) => acc + ((q.score || 0) >= 80 ? 1 : 0), 0);
    const combinedWritingScore = essayMark + grammarMarks;
    const writingPercentage = (combinedWritingScore / 20) * 100;

    const overallScore = Math.round((listeningScore + speakingScore + readingScore + writingPercentage) / 4);

    return {
      studentInfo: {
        name: "Candidate",
        attemptId: state.examAttemptId,
        date: state.testDate
      },
      sectionScores: {
        listening: listeningScore,
        speaking: speakingScore,
        reading: readingScore,
        writing: Math.round(writingPercentage) || 0
      },
      overallScore: overallScore || 0,
      is_completed: true,
      feedback: {
        listening: listeningScore < 70 ? "Needs focus" : "Capable",
        speaking: speakingScore < 70 ? "Practice rhythm" : "Natural articulation",
        reading: readingScore < 70 ? "Strengthen vocab" : "Identifies main ideas",
        writing: writingPercentage < 70 ? "Revise structure" : "Highly coherent"
      },
      insights: ["LSRW Evaluation complete."],
      detailedData: responses
    };
  };

  const completeTest = async (finalWritingData) => {
    const updatedResponses = {
      ...state.responses,
      writing: { ...state.responses.writing, ...finalWritingData }
    };
    const report = generateReport(updatedResponses);

    if (!state.isPracticing && state.dbAttemptId) {
      try {
        await lsrwService.completeTest(state.dbAttemptId, report);
        // Refresh history and achievements
        const [historyRes, achievementsRes] = await Promise.all([
          lsrwService.getHistory(),
          lsrwService.getAchievements()
        ]);
        setState(prev => ({
          ...prev,
          history: historyRes.data,
          achievements: achievementsRes.data
        }));
      } catch (err) {
        console.error("Failed to complete test in backend:", err);
      }
    }

    setState(prev => ({
      ...prev,
      responses: updatedResponses,
      completed: true,
      currentSectionIndex: SECTIONS.length,
      results: report
    }));
  };

  const setCurrentTab = (tab) => setState(prev => ({ ...prev, currentTab: tab }));

  const updateWriting = (data) => {
    setState((prev) => ({
      ...prev,
      responses: {
        ...prev.responses,
        writing: { ...prev.responses.writing, ...data },
      },
    }));
  };

  const viewPastReport = (report) => {
    setState(prev => ({
      ...prev,
      selectedHistoryReport: report,
      currentTab: "history" 
    }));
  };

  const resetTest = () => {
    setState(prev => ({
      ...initialState,
      history: prev.history,
      achievements: prev.achievements,
      currentTab: "assessments",
      selectedHistoryReport: null
    }));
  };

  const closeHistoryReport = () => {
    setState(prev => ({
      ...prev,
      selectedHistoryReport: null
    }));
  };

  const value = {
    state,
    startTest,
    nextQuestion,
    completeTest,
    updateWriting,
    setCurrentTab,
    viewPastReport,
    closeHistoryReport,
    resetTest,
    testQuestions,
    isLoadingQuestions,
    currentSection: SECTIONS[state.currentSectionIndex] || null,
    progress: Math.max(0, (state.currentSectionIndex / SECTIONS.length) * 100),
  };

  return <LSRWContext.Provider value={value}>{children}</LSRWContext.Provider>;
};

export const useLSRW = () => {
  const context = useContext(LSRWContext);
  if (!context) throw new Error("useLSRW must be used within a LSRWProvider");
  return context;
};
