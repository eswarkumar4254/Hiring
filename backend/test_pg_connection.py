import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, text

load_dotenv()

db_url = os.getenv("DATABASE_URL")
print(f"DATABASE_URL: {db_url}")

if not db_url.startswith("postgresql"):
    print("WARNING: Not using PostgreSQL!")

try:
    engine = create_engine(db_url)
    with engine.connect() as conn:
        result = conn.execute(text("SELECT version()"))
        version = result.scalar()
        print(f"Successfully connected to PostgreSQL! Version: {version}")
        
        # Check tables
        result = conn.execute(text("SELECT table_name FROM information_schema.tables WHERE table_schema='public'"))
        tables = [row[0] for row in result]
        print(f"Tables found: {len(tables)}")
        print(", ".join(tables))
except Exception as e:
    print(f"Connection failed: {e}")
