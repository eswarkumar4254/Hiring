import boto3
import os
from dotenv import load_dotenv

load_dotenv()

def test_upload():
    bucket = os.getenv('AWS_S3_BUCKET')
    s3 = boto3.client(
        's3',
        aws_access_key_id=os.getenv('AWS_ACCESS_KEY_ID'),
        aws_secret_access_key=os.getenv('AWS_SECRET_ACCESS_KEY'),
        region_name=os.getenv('AWS_REGION', 'us-east-1')
    )
    
    try:
        s3.put_object(
            Bucket=bucket,
            Key='test_public.txt',
            Body='hello world',
            ACL='public-read'
        )
        print("Upload with public-read SUCCESS!")
        region = os.getenv('AWS_REGION', 'us-east-1')
        url = f"https://{bucket}.s3.{region}.amazonaws.com/test_public.txt"
        print(f"Test URL: {url}")
    except Exception as e:
        print(f"Upload with public-read FAILED: {e}")

if __name__ == "__main__":
    test_upload()
