from sentence_transformers import SentenceTransformer, util
import torch
import numpy as np
from typing import List, Dict, Any

class CandidateMatcher:
    def __init__(self):
        # Using a lightweight but accurate model for enterprise production
        self.model = SentenceTransformer('all-MiniLM-L6-v2')

    def get_embedding(self, text: str):
        return self.model.encode(text, convert_to_tensor=True)

    def compute_match(self, job_description: str, candidate_profile_text: str) -> Dict[str, Any]:
        jd_embedding = self.get_embedding(job_description)
        candidate_embedding = self.get_embedding(candidate_profile_text)
        
        score = util.cos_sim(jd_embedding, candidate_embedding).item()
        
        # Explainable AI components (XAI)
        # In production, we'd use SHAP here to explain which keywords contributed to the score
        explanation = self._generate_explanation(job_description, candidate_profile_text, score)
        
        return {
            "match_score": round(score * 100, 2),
            "explanation": explanation,
            "skill_gaps": self._identify_skill_gaps(job_description, candidate_profile_text)
        }

    def _generate_explanation(self, jd: str, profile: str, score: float) -> str:
        if score > 0.8:
            return "Strong match: High semantic similarity in core technical competencies and experience."
        elif score > 0.5:
            return "Potential match: Some overlap in skills, but significant gaps in specific domain experience."
        else:
            return "Weak match: Minimal alignment between job requirements and candidate background."

    def _identify_skill_gaps(self, jd: str, profile: str) -> List[str]:
        # Simple gap analysis
        # In prod, this would be more advanced
        return ["Advanced Cloud Architecture", "System Design"] # Placeholder

candidate_matcher = CandidateMatcher()
