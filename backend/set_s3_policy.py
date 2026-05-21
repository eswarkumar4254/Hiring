import boto3
import os
import json
from dotenv import load_dotenv

load_dotenv()

def set_public_policy():
    bucket = os.getenv('AWS_S3_BUCKET')
    s3 = boto3.client(
        's3',
        aws_access_key_id=os.getenv('AWS_ACCESS_KEY_ID'),
        aws_secret_access_key=os.getenv('AWS_SECRET_ACCESS_KEY'),
        region_name=os.getenv('AWS_REGION', 'us-east-1')
    )
    
    policy = {
        "Version": "2012-10-17",
        "Statement": [
            {
                "Sid": "PublicReadGetObject",
                "Effect": "Allow",
                "Principal": "*",
                "Action": "s3:GetObject",
                "Resource": f"arn:aws:s3:::{bucket}/profile_pics/*"
            }
        ]
    }
    
    try:
        s3.put_bucket_policy(Bucket=bucket, Policy=json.dumps(policy))
        print("Bucket Policy set to PUBLIC for profile_pics SUCCESS!")
    except Exception as e:
        print(f"Failed to set bucket policy: {e}")

if __name__ == "__main__":
    set_public_policy()
