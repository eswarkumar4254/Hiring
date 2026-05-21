import boto3
import os
from fastapi import UploadFile
from typing import Optional

class S3Service:
    def __init__(self):
        self.s3_client = boto3.client(
            's3',
            aws_access_key_id=os.getenv('AWS_ACCESS_KEY_ID'),
            aws_secret_access_key=os.getenv('AWS_SECRET_ACCESS_KEY'),
            region_name=os.getenv('AWS_REGION', 'us-east-1')
        )
        self.bucket_name = os.getenv('AWS_S3_BUCKET')
        self.region = os.getenv('AWS_REGION', 'us-east-1')

    async def upload_profile_pic(self, file: UploadFile, email: str) -> Optional[str]:
        if not self.bucket_name:
            print(f"DEBUG: S3 bucket not configured. AWS_S3_BUCKET is {os.getenv('AWS_S3_BUCKET')}")
            return None
        
        # Get extension
        ext = os.path.splitext(file.filename)[1] if file.filename else ".jpg"
        if not ext:
            ext = ".jpg"
            
        # Naming convention: emailname (using full email for uniqueness)
        file_key = f"profile_pics/{email}{ext}"
        print(f"DEBUG: Attempting upload to {self.bucket_name}/{file_key}")
        
        try:
            # Reset file pointer to start
            await file.seek(0)
            file_content = await file.read()
            
            self.s3_client.put_object(
                Bucket=self.bucket_name,
                Key=file_key,
                Body=file_content,
                ContentType=file.content_type or 'image/jpeg'
            )
            
            # Since we set a bucket policy for public read, we use plain URLs
            url = f"https://{self.bucket_name}.s3.{self.region}.amazonaws.com/{file_key}"
            print(f"DEBUG: Upload successful: {url}")
            return url
        except Exception as e:
            print(f"DEBUG: Error uploading to S3: {str(e)}")
            import traceback
            traceback.print_exc()
            return None

    def get_download_url(self, file_key: str, expires_in: int = 3600) -> Optional[str]:
        """Generate a presigned URL for an S3 object"""
        if not self.bucket_name or not file_key:
            return None
        try:
            url = self.s3_client.generate_presigned_url(
                'get_object',
                Params={'Bucket': self.bucket_name, 'Key': file_key},
                ExpiresIn=expires_in
            )
            return url
        except Exception as e:
            print(f"DEBUG: Error generating presigned URL: {str(e)}")
            return None

s3_service = S3Service()
