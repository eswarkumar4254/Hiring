from app.db.session import SessionLocal
from sqlalchemy import text

def inspect_types():
    db = SessionLocal()
    try:
        # Check type of 'role' in 'user' table
        res = db.execute(text("""
            SELECT column_name, data_type, udt_name 
            FROM information_schema.columns 
            WHERE table_name IN ('user', 'tenant', 'application')
            AND column_name IN ('role', 'tenant_type', 'status');
        """))
        for row in res:
            print(f"Table/Column: {row[0]}, Data Type: {row[1]}, UDT Name: {row[2]}")
    finally:
        db.close()

if __name__ == "__main__":
    inspect_types()
