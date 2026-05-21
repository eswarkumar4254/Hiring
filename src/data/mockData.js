// ── Mock Data for TRIVEDA Platform ──

export const candidates = [
  { id:1, name:'Arjun Mehta', role:'Senior ML Engineer', score:94, status:'Interview', skills:['Python','TensorFlow','NLP'], avatar:'AM', color:'#6366f1', location:'Bangalore', exp:'6 yrs', applied:'2d ago' },
  { id:2, name:'Priya Sharma', role:'Full Stack Developer', score:88, status:'Assessment', skills:['React','Node.js','PostgreSQL'], avatar:'PS', color:'#10b981', location:'Mumbai', exp:'4 yrs', applied:'3d ago' },
  { id:3, name:'Rahul Verma', role:'DevOps Engineer', score:91, status:'Screening', skills:['Kubernetes','Docker','AWS'], avatar:'RV', color:'#f59e0b', location:'Hyderabad', exp:'5 yrs', applied:'1d ago' },
  { id:4, name:'Sneha Reddy', role:'Data Scientist', score:85, status:'Offer', skills:['Python','Spark','ML'], avatar:'SR', color:'#8b5cf6', location:'Chennai', exp:'3 yrs', applied:'5d ago' },
  { id:5, name:'Vikram Singh', role:'Backend Engineer', score:79, status:'Screening', skills:['Java','Spring','Kafka'], avatar:'VS', color:'#06b6d4', location:'Pune', exp:'4 yrs', applied:'1d ago' },
  { id:6, name:'Ananya Patel', role:'AI Researcher', score:96, status:'Interview', skills:['PyTorch','Research','LLMs'], avatar:'AP', color:'#f43f5e', location:'Delhi', exp:'7 yrs', applied:'4d ago' },
  { id:7, name:'Karan Nair', role:'Frontend Developer', score:82, status:'Assessment', skills:['Vue.js','TypeScript','CSS'], avatar:'KN', color:'#10b981', location:'Kochi', exp:'3 yrs', applied:'2d ago' },
  { id:8, name:'Deepa Iyer', role:'Product Manager', score:87, status:'Offer', skills:['Strategy','Agile','Analytics'], avatar:'DI', color:'#6366f1', location:'Bangalore', exp:'6 yrs', applied:'6d ago' },
];

export const jobs = [
  { id:1, title:'Senior ML Engineer', dept:'AI/ML', location:'Bangalore / Remote', applicants:142, match:94, posted:'3d ago', salary:'₹40–60 LPA', urgent:true, skills:['Python','TensorFlow','BERT'] },
  { id:2, title:'Full Stack Developer', dept:'Engineering', location:'Mumbai', applicants:98, match:88, posted:'5d ago', salary:'₹25–40 LPA', urgent:false, skills:['React','Node.js','PostgreSQL'] },
  { id:3, title:'DevOps Lead', dept:'Infrastructure', location:'Hyderabad', applicants:67, match:91, posted:'1d ago', salary:'₹35–50 LPA', urgent:true, skills:['Kubernetes','Terraform','AWS'] },
  { id:4, title:'Data Scientist', dept:'Analytics', location:'Remote', applicants:211, match:85, posted:'7d ago', salary:'₹30–45 LPA', urgent:false, skills:['Python','Spark','SQL'] },
  { id:5, title:'Voice AI Engineer', dept:'AI/ML', location:'Bangalore', applicants:44, match:79, posted:'2d ago', salary:'₹45–65 LPA', urgent:true, skills:['Whisper','TTS','NLP'] },
];

export const pipeline = {
  'Sourced':    [candidates[0], candidates[4]],
  'Screening':  [candidates[2], candidates[4]],
  'Assessment': [candidates[1], candidates[6]],
  'Interview':  [candidates[0], candidates[5]],
  'Offer':      [candidates[3], candidates[7]],
  'Hired':      [candidates[5]],
};

export const hiringTrend = [
  { month:'Nov', hired:28, applications:320, time:18 },
  { month:'Dec', hired:34, applications:410, time:16 },
  { month:'Jan', hired:41, applications:490, time:14 },
  { month:'Feb', hired:38, applications:520, time:15 },
  { month:'Mar', hired:52, applications:640, time:12 },
  { month:'Apr', hired:61, applications:780, time:11 },
  { month:'May', hired:74, applications:920, time:9 },
];

export const skillDemand = [
  { skill:'Python', demand:92, supply:78 },
  { skill:'React', demand:88, supply:82 },
  { skill:'ML/AI', demand:96, supply:54 },
  { skill:'DevOps', demand:84, supply:71 },
  { skill:'Node.js', demand:79, supply:85 },
  { skill:'Golang', demand:72, supply:44 },
];

export const departmentData = [
  { name:'Engineering', value:38, color:'#6366f1' },
  { name:'AI/ML', value:24, color:'#8b5cf6' },
  { name:'Product', value:16, color:'#10b981' },
  { name:'Sales', value:12, color:'#f59e0b' },
  { name:'Ops', value:10, color:'#06b6d4' },
];

export const funnel = [
  { stage:'Applications', count:920, pct:100 },
  { stage:'Screened', count:480, pct:52 },
  { stage:'Assessment', count:210, pct:23 },
  { stage:'Interview', count:94, pct:10 },
  { stage:'Offer', count:31, pct:3.4 },
  { stage:'Hired', count:24, pct:2.6 },
];

export const services = [
  { name:'Resume Intelligence', status:'online', latency:'42ms', uptime:'99.9%', requests:1240 },
  { name:'Matching Engine', status:'online', latency:'88ms', uptime:'99.7%', requests:890 },
  { name:'ConversatTRIVEDAl AI', status:'online', latency:'120ms', uptime:'99.5%', requests:654 },
  { name:'ATS Workflow', status:'online', latency:'31ms', uptime:'100%', requests:2100 },
  { name:'Assessment Engine', status:'warning', latency:'240ms', uptime:'98.2%', requests:320 },
  { name:'Fraud Detection', status:'online', latency:'65ms', uptime:'99.8%', requests:445 },
  { name:'Voice Hiring Agent', status:'online', latency:'180ms', uptime:'99.1%', requests:87 },
  { name:'Talent Graph', status:'online', latency:'55ms', uptime:'99.6%', requests:560 },
  { name:'Career Intelligence', status:'online', latency:'77ms', uptime:'99.4%', requests:390 },
  { name:'Analytics Engine', status:'online', latency:'95ms', uptime:'99.7%', requests:710 },
  { name:'Offer Management', status:'online', latency:'28ms', uptime:'100%', requests:140 },
  { name:'Onboarding Intel', status:'online', latency:'44ms', uptime:'99.8%', requests:98 },
  { name:'Notification Svc', status:'online', latency:'22ms', uptime:'100%', requests:3200 },
  { name:'Explainable AI', status:'warning', latency:'310ms', uptime:'97.9%', requests:210 },
  { name:'Candidate KG Svc', status:'online', latency:'68ms', uptime:'99.5%', requests:480 },
];

export const kafkaTopics = [
  { topic:'resume.parsed', throughput:'1.2k/min', lag:0 },
  { topic:'candidates.ranked', throughput:'890/min', lag:12 },
  { topic:'interview.completed', throughput:'87/min', lag:0 },
  { topic:'assessment.submitted', throughput:'320/min', lag:2 },
  { topic:'offer.accepted', throughput:'31/min', lag:0 },
  { topic:'onboarding.complete', throughput:'18/min', lag:0 },
];

export const recentActivity = [
  { id:1, icon:'📄', text:'Arjun Mehta\'s resume parsed — 94% match for ML Engineer', time:'2m ago', type:'match' },
  { id:2, icon:'🎙️', text:'Voice interview completed with Ananya Patel — Score: 91/100', time:'8m ago', type:'voice' },
  { id:3, icon:'🛡️', text:'Fraud check passed for Vikram Singh', time:'15m ago', type:'fraud' },
  { id:4, icon:'📋', text:'Offer letter generated for Deepa Iyer', time:'22m ago', type:'offer' },
  { id:5, icon:'🎯', text:'Priya Sharma completed assessment — 88%', time:'34m ago', type:'assessment' },
  { id:6, icon:'🤖', text:'AI recommended 6 candidates for DevOps Lead role', time:'41m ago', type:'ai' },
  { id:7, icon:'📊', text:'Talent graph updated — 12 new skill nodes added', time:'55m ago', type:'graph' },
];

export const myApplications = [
  { id:1, job:'Senior ML Engineer', company:'TRIVEDA Platform', status:'Interview', date:'Apr 28', score:94, stage:4 },
  { id:2, job:'AI Research Lead', company:'TechCorp India', status:'Assessment', date:'Apr 25', score:88, stage:3 },
  { id:3, job:'NLP Engineer', company:'StartupAI', status:'Screening', date:'Apr 22', score:82, stage:2 },
];

export const careerSuggestions = [
  { skill:'Large Language Models', priority:'High', timeEst:'3 months', match:'+18% salary' },
  { skill:'MLOps & Model Serving', priority:'High', timeEst:'2 months', match:'+12% match rate' },
  { skill:'System Design', priority:'Medium', timeEst:'1 month', match:'+9% roles' },
  { skill:'Kubernetes', priority:'Medium', timeEst:'6 weeks', match:'+7% roles' },
];

export const voiceInterviews = [
  { id:1, candidate:'Ananya Patel', role:'AI Researcher', duration:'18 min', score:91, sentiment:'Positive', date:'Today 10:30 AM' },
  { id:2, candidate:'Arjun Mehta', role:'ML Engineer', duration:'22 min', score:87, sentiment:'Positive', date:'Today 09:15 AM' },
  { id:3, candidate:'Rahul Verma', role:'DevOps Lead', duration:'15 min', score:79, sentiment:'Neutral', date:'Yesterday 4:00 PM' },
];

export const timeToHireByDept = [
  { dept:'Engineering', days:11 },
  { dept:'AI/ML', days:14 },
  { dept:'Product', days:9 },
  { dept:'Sales', days:7 },
  { dept:'Ops', days:8 },
];

export const diversityData = [
  { category:'Gender - Female', pct:41 },
  { category:'Gender - Male', pct:57 },
  { category:'Gender - Other', pct:2 },
  { category:'Tier 1 Colleges', pct:34 },
  { category:'Tier 2 Colleges', pct:48 },
  { category:'Career Changers', pct:18 },
];
