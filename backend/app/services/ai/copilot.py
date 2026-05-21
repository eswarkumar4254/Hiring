import os
from openai import OpenAI
from dotenv import load_dotenv
import random

load_dotenv()

class AICopilot:
    def __init__(self):
        # We'll use one of the Groq keys provided
        keys = os.getenv("GROQ_API_KEYS", "").split(",")
        self.api_key = keys[0].strip() if keys else ""
        self.client = OpenAI(
            base_url="https://api.groq.com/openai/v1",
            api_key=self.api_key
        )
        self.model = os.getenv("DEFAULT_MODEL", "llama3-8b-8192")

    async def generate_job_description(self, title: str, requirements: str) -> str:
        prompt = f"Generate a professional, enterprise-grade job description for the role of '{title}' with the following requirements: {requirements}. Use a modern, engaging tone."
        
        response = self.client.chat.completions.create(
            messages=[{"role": "user", "content": prompt}],
            model=self.model,
        )
        return response.choices[0].message.content

    async def summarize_candidate(self, parsed_data: dict) -> str:
        prompt = f"Summarize this candidate profile for a recruiter. Focus on strengths and potential fit: {parsed_data}"
        
        response = self.client.chat.completions.create(
            messages=[{"role": "user", "content": prompt}],
            model=self.model,
        )
        return response.choices[0].message.content

    async def suggest_hiring_decision(self, match_score: float, analysis: dict) -> str:
        prompt = f"Based on a match score of {match_score} and the following analysis {analysis}, should we move forward with this candidate? Provide a brief justification."
        
        response = self.client.chat.completions.create(
            messages=[{"role": "user", "content": prompt}],
            model=self.model,
        )
        return response.choices[0].message.content
    async def generate_interview_questions(self, title: str, skills: list, experience: float) -> list:
        prompt = f"""
        Generate 5 high-impact, enterprise-level interview questions for a '{title}' role.
        Candidate Profile:
        - Skills: {', '.join(skills)}
        - Experience: {experience} years
        
        The questions should be a mix of deep technical (specific to skills) and leadership/strategic.
        Return the result as a JSON array of objects with keys: 'q' (the question string) and 'category' (e.g., 'Architecture', 'Leadership', 'MLOps').
        Return ONLY the raw JSON array, no other text.
        """
        
        try:
            response = self.client.chat.completions.create(
                messages=[{"role": "user", "content": prompt}],
                model=self.model,
                response_format={ "type": "json_object" } if "gpt-4" in self.model else None # Groq might not support json_object yet depending on model
            )
            content = response.choices[0].message.content
            # Basic cleanup if not pure JSON
            import json
            import re
            match = re.search(r'\[.*\]', content, re.DOTALL)
            if match:
                return json.loads(match.group())
            return json.loads(content)
        except Exception as e:
            print(f"Error generating questions: {e}")
            return [
                {"q": "How do you handle scalability in a distributed AI environment?", "category": "Architecture"},
                {"q": "Describe your experience with model orchestration and MLOps.", "category": "MLOps"}
            ]

    async def generate_growth_roadmap(self, skills: list, experience: float, target_role: str = "Senior Engineer") -> list:
        prompt = f"""
        Generate a 3-step professional growth roadmap for a candidate aiming for '{target_role}'.
        Candidate Profile:
        - Skills: {', '.join(skills) if skills else 'General Technical Skills'}
        - Experience: {experience} years
        
        Return the result as a JSON array of 3 objects with keys:
        - 'title': Short 2-3 word title
        - 'description': One concise sentence action plan
        - 'status': Either 'in-progress' or 'todo' (first one should be 'in-progress')
        - 'icon': A relevant emoji (e.g., 🎓, 📈, 🚀)
        
        Return ONLY the raw JSON array.
        """
        try:
            response = self.client.chat.completions.create(
                messages=[{"role": "user", "content": prompt}],
                model=self.model,
                response_format={ "type": "json_object" } if "gpt-4" in self.model else None
            )
            content = response.choices[0].message.content
            import json
            import re
            match = re.search(r'\[.*\]', content, re.DOTALL)
            if match:
                return json.loads(match.group())
            return json.loads(content)
        except Exception as e:
            print(f"Error generating roadmap: {e}")
            return [
                { "title": "Skill Deepening", "description": "Acquire advanced technical certifications.", "status": "in-progress", "icon": "🎓" },
                { "title": "Impact Metrics", "description": "Update portfolio with verified metrics.", "status": "todo", "icon": "📈" },
                { "title": "Market Alignment", "description": "Align skills with enterprise benchmarks.", "status": "todo", "icon": "🌐" }
            ]

ai_copilot = AICopilot()
