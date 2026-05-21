import spacy
import re
import os
import fitz  # PyMuPDF
from docx import Document
from typing import Dict, List, Any

# Load spaCy model
try:
    nlp = spacy.load("en_core_web_md")
except:
    # If not found, we'll need to download it in production
    # nlp = spacy.blank("en")
    pass

class ResumeParser:
    def __init__(self):
        # In a real production environment, we'd use a more sophisticated model or LLM for parsing
        # For this implementation, we use spaCy + Regex for structured extraction
        pass

    def extract_text(self, file_path: str) -> str:
        """Extract text from PDF, DOCX, or TXT files."""
        ext = os.path.splitext(file_path)[1].lower()
        text = ""
        try:
            if ext == ".pdf":
                with fitz.open(file_path) as doc:
                    for page in doc:
                        text += page.get_text()
            elif ext == ".docx":
                doc = Document(file_path)
                text = "\n".join([para.text for para in doc.paragraphs])
            else:
                # Try reading as plain text
                with open(file_path, "r", encoding="utf-8") as f:
                    text = f.read()
        except Exception as e:
            print(f"Error extracting text from {file_path}: {e}")
        return text.strip()

    def parse(self, text: str) -> Dict[str, Any]:
        doc = nlp(text)
        
        # Simple extraction logic
        skills = self._extract_skills(text)
        experience = self._extract_experience(doc)
        education = self._extract_education(doc)
        
        return {
            "skills": skills,
            "experience": experience,
            "education": education,
            "summary": text[:200] + "..." # Simplified summary
        }

    def _extract_skills(self, text: str) -> List[str]:
        # Predefined skill list or using a specialized NER model
        skill_patterns = ["Python", "Java", "JavaScript", "React", "Node.js", "SQL", "AWS", "Machine Learning", "FastAPI"]
        found_skills = []
        for skill in skill_patterns:
            if re.search(rf"\b{skill}\b", text, re.IGNORECASE):
                found_skills.append(skill)
        return list(set(found_skills))

    def _extract_experience(self, doc) -> List[Dict[str, Any]]:
        # NER for dates and organizations
        exp = []
        for ent in doc.ents:
            if ent.label_ in ["ORG", "DATE"]:
                exp.append({"label": ent.label_, "text": ent.text})
        return exp

    def _extract_education(self, doc) -> List[Dict[str, Any]]:
        # Similar logic for education
        edu = []
        for ent in doc.ents:
            if ent.label_ in ["ORG"]:
                if "University" in ent.text or "College" in ent.text:
                    edu.append({"institution": ent.text})
        return edu

resume_parser = ResumeParser()
