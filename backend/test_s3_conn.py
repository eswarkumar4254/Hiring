import boto3
import os
from dotenv import load_dotenv

load_dotenv()

def test_s3():
    print(f"Bucket: {os.getenv('AWS_S3_BUCKET')}")
    print(f"Region: {os.getenv('AWS_REGION')}")
    print(f"Access Key: {os.getenv('AWS_ACCESS_KEY_ID')}")
    
    s3 = boto3.client(
        's3',
        aws_access_key_id=os.getenv('AWS_ACCESS_KEY_ID'),
        aws_secret_access_key=os.getenv('AWS_SECRET_ACCESS_KEY'),
        region_name=os.getenv('AWS_REGION', 'us-east-1')
    )
    
    try:
        s3.list_objects_v2(Bucket=os.getenv('AWS_S3_BUCKET'), MaxKeys=1)
        print("S3 Connection Successful!")
    except Exception as e:
        print(f"S3 Connection Failed: {e}")

if __name__ == "__main__":
    test_s3()
