import boto3
import base64
import os
from fastapi import HTTPException

class FaceService:
    def __init__(self):
        self.aws_access_key = os.getenv("AWS_ACCESS_KEY_ID")
        self.aws_secret_key = os.getenv("AWS_SECRET_ACCESS_KEY")
        self.aws_region = os.getenv("AWS_REGION", "ap-south-1")
        self.bucket_name = os.getenv("AWS_S3_BUCKET")
        
        # Check if AWS credentials are provided, otherwise skip initialization
        if not self.aws_access_key or not self.aws_secret_key:
            print("WARNING: AWS credentials missing. Face recognition will always fail.")
            self.rekognition = None
        else:
            self.rekognition = boto3.client(
                'rekognition',
                aws_access_key_id=self.aws_access_key,
                aws_secret_access_key=self.aws_secret_key,
                region_name=self.aws_region
            )

    def compare_face(self, image_b64: str, target_image_url: str):
        """Phase 1: Verify identity against stored profile picture."""
        if not self.rekognition:
            return False, "Biometric engine offline"
            
        try:
            if "base64," in image_b64:
                image_b64 = image_b64.split("base64,")[1]
            image_bytes = base64.b64decode(image_b64)

            # Extract S3 key
            search_str = f"{self.bucket_name}.s3.{self.aws_region}.amazonaws.com/"
            if search_str in target_image_url:
                key = target_image_url.split(search_str)[1]
            else:
                parts = target_image_url.split(".amazonaws.com/")
                if len(parts) < 2: return False, "Invalid profile record"
                key = parts[1]

            response = self.rekognition.compare_faces(
                SourceImage={'Bytes': image_bytes},
                TargetImage={'S3Object': {'Bucket': self.bucket_name, 'Name': key}},
                SimilarityThreshold=96
            )

            matches = response.get('FaceMatches', [])
            if matches:
                return True, matches[0]['Similarity']
            
            return False, "Identity mismatch. Please ensure you are the registered user."
        except Exception as e:
            print(f"Phase 1 Error: {str(e)}")
            return False, "Biometric matching failed."

    def detect_liveness(self, frames: list):
        """Phase 2: Active liveness check (blink, multi-person, pose)."""
        if not self.rekognition:
            return False, "Biometric engine offline"
            
        try:
            eyes_open_seen = False
            eyes_closed_seen = False
            
            for frame_b64 in frames:
                if "base64," in frame_b64:
                    frame_b64 = frame_b64.split("base64,")[1]
                frame_bytes = base64.b64decode(frame_b64)
                
                detect_resp = self.rekognition.detect_faces(
                    Image={'Bytes': frame_bytes},
                    Attributes=['ALL']
                )
                
                if not detect_resp.get('FaceDetails'): continue
                
                # Critical Proctoring Check: Multiple Persons
                if len(detect_resp['FaceDetails']) > 1:
                    return False, "Multiple persons detected. Liveness check aborted."
                
                face = detect_resp['FaceDetails'][0]
                
                # Accessories Check
                if face.get('Sunglasses', {}).get('Value'):
                    return False, "Sunglasses detected. Please remove them."
                
                # Quality Check
                if face['Quality']['Sharpness'] < 45:
                    return False, "Image too blurry. Liveness could not be verified."

                # Blink Logic
                if face['EyesOpen']['Value']:
                    eyes_open_seen = True
                else:
                    if face['EyesOpen']['Confidence'] > 85:
                        eyes_closed_seen = True
                
                # Pose Alignment
                pose = face['Pose']
                if abs(pose['Yaw']) > 15 or abs(pose['Pitch']) > 15:
                    return False, "User looked away. Please maintain eye contact."

            if eyes_open_seen and eyes_closed_seen:
                return True, "Liveness verified"
            
            return False, "Liveness check failed: No blink detected. Please try again."
        except Exception as e:
            print(f"Phase 2 Error: {str(e)}")
            return False, "Liveness detection failed."

face_service = FaceService()
