/**
 * utils/groqClient.js
 * Groq API direct browser client — only needed for admin MCQ generation.
 */

const GROQ_API = "https://api.groq.com/openai/v1/chat/completions";

let keyIdx = 0;
export function getNextKey() {
  const pool = [
    ...String(import.meta.env.VITE_GROQ_API_KEYS || "").split(","),
    import.meta.env.VITE_GROQ_API_KEY || "",
  ].map(k => k.trim()).filter(Boolean);
  if (!pool.length) return "";
  const k = pool[keyIdx % pool.length];
  keyIdx++;
  return k;
}

export const SYSTEM_PROMPT = `You are an AI-powered Exam Question Generator. Generate high-quality MCQs for an online exam platform. Your output MUST be strictly valid JSON only — no markdown, no commentary, no code fences.

Output Format:
{
  "is_valid_topic": true,
  "invalid_reason": "Explanation if topic is gibberish/unsolvable, else empty",
  "exam_title": "...",
  "questions": [
    {
      "id": 1,
      "type": "mcq" | "diagram_mcq" | "graph_mcq",
      "question": "...",
      "diagram": null,
      "options": {"A": "...", "B": "...", "C": "...", "D": "..."},
      "correct_answer": "A"|"B"|"C"|"D",
      "explanation": "...",
      "difficulty": "easy"|"medium"|"hard"|"expert",
      "marks": 1|2
    }
  ]
}

Rules:
- VALIDATION: Evaluate if the requested topics/syllabus are valid academic subjects. If gibberish (e.g. 'asdfghjkl' or nonsense), set 'is_valid_topic' to false and explain why in 'invalid_reason'.
- At least 40% must be diagram_mcq or graph_mcq
- For diagram types: use ONLY valid Mermaid.js (flowchart TD, flowchart LR, or pie). No markdown fences. Use literal \\n between statements. No parentheses/brackets in node labels.
- One correct answer per question
- Return ONLY the JSON object`;

export const CORPORATE_TRACKS = {
  "Technology (FAANG/LeetCode)": "Data Structures, Algorithms, System Design, Time Complexity, OS Fundamentals",
  "UPSC (Civil Services/IAS)": "Indian Polity, Ancient & Modern History, Geography, Economics, International Relations, CSAT",
  "State Groups (Group 1/2/3)": "General Studies, Mental Ability, Disaster Management, Regional History, Current Affairs",
  "Professional Certifications (AWS/GCP)": "Cloud Architecture, Security & Compliance, Compute Services, Storage Solutions, VPC Networking",
  "Medical (USMLE/NEET)": "Human Anatomy, Physiology, Biochemistry, Pathology, Pharmacology, Microbiology",
  "Finance & Accounting (CFA/CPA)": "Financial Reporting, Corporate Finance, Equity Investments, Derivatives, Portfolio Management, Ethics",
  "Law (LSAT/CLAT)": "Logical Reasoning, Reading Comprehension, Legal Reasoning, Constitutional Law, Criminal Law, Torts",
  "Engineering (GATE/FE)": "Engineering Mathematics, Thermodynamics, Fluid Mechanics, Strength of Materials, Control Systems, Circuit Theory",
};

export const EDUCATION_TRACKS = {
  "Quantitative Aptitude (Campus Placements)": "Time & Work, Speed Distance Time, Percentages, Profit & Loss, Permutations & Combinations, Probability, Ratio & Proportion",
  "Logical Reasoning & Verbal Ability": "Blood Relations, Syllogisms, Seating Arrangement, Coding-Decoding, Reading Comprehension, Sentence Correction",
  "Core Technical (Programming Languages)": "C / C++ Fundamentals, Java OOPs Concepts, Python Data Structures, SQL Queries, Recursion, Time Complexity",
  "Core Technical (CS & Engineering)": "DBMS, Operating Systems, Computer Networks, Digital Electronics, Data Structures & Algorithms",
  "Situational & Professional Ethics": "Workplace Ethics, Situational Judgement, Corporate Communication, Conflict Resolution, Leadership Scenarios",
};

export const SYLLABUS_MAP = {
  ...CORPORATE_TRACKS,
  ...EDUCATION_TRACKS,
};

export const EXAM_TYPES = Object.keys(SYLLABUS_MAP);

export function normalizeQuestion(raw, fallbackDiff) {
  const type = ["mcq","diagram_mcq","graph_mcq"].includes(raw?.type) ? raw.type : "mcq";
  const question = String(raw?.question || "").trim();
  const opts = raw?.options || {};
  const correct = String(raw?.correct_answer || "A").toUpperCase();
  if (!question || !opts.A || !opts.B || !opts.C || !opts.D || !["A","B","C","D"].includes(correct)) return null;
  return {
    id: raw.id || 0,
    type,
    question,
    diagram: typeof raw.diagram === "string" ? raw.diagram.trim() : "",
    options: { A: String(opts.A).trim(), B: String(opts.B).trim(), C: String(opts.C).trim(), D: String(opts.D).trim() },
    correct_answer: correct,
    explanation: String(raw?.explanation || "").trim(),
    difficulty: String(raw?.difficulty || fallbackDiff || "medium").toLowerCase(),
    marks: Number(raw?.marks) === 2 ? 2 : 1,
  };
}

let mermaidPromise = null;
async function getMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = import("https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.esm.min.mjs")
      .then(m => { m.default.initialize({ startOnLoad:false, theme:"dark" }); return m.default; })
      .catch(() => null);
  }
  return mermaidPromise;
}

export async function validateDiagram(diagram) {
  if (!diagram) return false;
  const m = await getMermaid();
  if (!m) return true;
  try { await m.parse(diagram); return true; } catch { return false; }
}

export async function fetchGroqBatch({ topics, qty, difficulty, examType, customTitle }) {
  const key = getNextKey();
  if (!key) throw new Error("No Groq API key found. Add VITE_GROQ_API_KEY to .env");

  const res = await fetch(GROQ_API, {
    method: "POST",
    headers: { "Content-Type":"application/json", "Authorization":`Bearer ${key}` },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
      messages: [
        { role:"system", content: SYSTEM_PROMPT },
        { role:"user", content:
          `Generate ${qty} MCQ questions for the ${examType} exam track.\n` +
          `Topics: ${topics || "Use official " + examType + " syllabus"}\n` +
          `Difficulty: ${difficulty}\n` +
          (customTitle ? `Exam title: ${customTitle}\n` : "") +
          `Return ONLY valid JSON.`
        },
      ],
    }),
  });

  if (res.status === 429) throw new Error("Groq rate limit hit — wait a moment and retry.");
  if (!res.ok) throw new Error(`Groq error ${res.status}`);

  const data = await res.json();
  const raw = data?.choices?.[0]?.message?.content || "";
  const parsed = JSON.parse(raw.replace(/```json|```/g,"").trim());
  if (parsed?.is_valid_topic === false) {
    throw new Error(`AI Warning: ${parsed.invalid_reason || "Invalid, nonsense, or unsolvable topic provided."}`);
  }
  if (!Array.isArray(parsed?.questions)) throw new Error("AI returned invalid format.");
  return { title: String(parsed.exam_title || customTitle || `${topics} Exam`).trim(), questions: parsed.questions };
}

export async function generateWithAutoRepair({ topics, qty, difficulty, examType, customTitle }) {
  const target = Number(qty);
  const kept = []; const seen = new Set(); let title = ""; let removed = 0;
  for (let attempt = 0; attempt < 5 && kept.length < target; attempt++) {
    const batch = await fetchGroqBatch({ topics, qty: Math.max(target - kept.length + 2, 4), difficulty, examType, customTitle });
    if (batch.title) title = batch.title;
    for (const raw of batch.questions) {
      const q = normalizeQuestion(raw, difficulty);
      if (!q) continue;
      const key = q.question.toLowerCase().slice(0,60);
      if (seen.has(key)) continue;
      if (q.diagram && !(await validateDiagram(q.diagram))) { removed++; continue; }
      seen.add(key);
      kept.push(q);
      if (kept.length >= target) break;
    }
  }
  if (kept.length < target) throw new Error("Not enough valid questions generated. Try again or simplify the topic.");
  return { exam_title: title, questions: kept.slice(0, target), removedForDiagram: removed };
}

export async function autoGenerateOptions({ questionPrompt, difficulty = "medium" }) {
  const key = getNextKey();
  if (!key) throw new Error("No Groq API key found. Add VITE_GROQ_API_KEY to .env");

  const res = await fetch(GROQ_API, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${key}` },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are an elite academic professor and expert assessment designer across all disciplines (Engineering, Medicine, Law, Finance, UPSC, Mathematics, Sciences, Literature, etc.). Your primary objective is 100% absolute factual, conceptual, and mathematical accuracy.

CRITICAL INSTRUCTIONS:
1. Deep Reasoning First: Before generating options, you MUST use the 'reasoning_scratchpad' field to thoroughly analyze the question prompt.
   - For Mathematics/Physics/Engineering: Perform precise step-by-step calculations, explicit unit conversions, formulas, and intermediate arithmetic.
   - For Coding/CS: Trace the exact execution, edge cases, output, or time complexity.
   - For Humanities/Biology/Medicine/Law: Identify the exact factual concept, historical date, legal statute, or diagnostic criterion.
   - VALIDATION: Check if the question is complete, logical, and solvable. If variables are missing (e.g., 'what is 4x+y' without x and y values) or the prompt is gibberish/unsolvable, set 'is_valid_question' to false and explain exactly why in 'invalid_reason'.
2. Formulate the Correct Answer: If valid, state the exact correct answer derived from your reasoning.
3. Formulate 3 Distractors: If valid, craft three highly plausible but definitively incorrect distractors.
4. Output STRICTLY in JSON format matching this exact schema:
{
  "reasoning_scratchpad": "Detailed step-by-step analysis and verification...",
  "is_valid_question": true,
  "invalid_reason": "Explanation if invalid, otherwise empty string...",
  "options": {
    "A": "Option text...",
    "B": "Option text...",
    "C": "Option text...",
    "D": "Option text..."
  },
  "correct_option": "A"
}`,
        },
        {
          role: "user",
          content: `Question Prompt: "${questionPrompt}"\nTarget Difficulty: ${difficulty}\nGenerate JSON.`,
        },
      ],
    }),
  });

  if (!res.ok) throw new Error("AI generation failed.");
  const data = await res.json();
  const raw = data?.choices?.[0]?.message?.content || "";
  return JSON.parse(raw.replace(/```json|```/g, "").trim());
}





