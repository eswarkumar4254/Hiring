from app.db.session import engine
from sqlalchemy import inspect, text

def check_schema():
    inspector = inspect(engine)
    columns = [c['name'] for c in inspector.get_columns('user')]
    print(f"User columns: {columns}")
    
    if 'credits' not in columns:
        print("Adding credits column...")
        with engine.connect() as conn:
            conn.execute(text("ALTER TABLE \"user\" ADD COLUMN credits FLOAT DEFAULT 100.0"))
            conn.commit()
            
    if 'active_features' not in columns:
        print("Adding active_features column...")
        with engine.connect() as conn:
            conn.execute(text("ALTER TABLE \"user\" ADD COLUMN active_features JSON DEFAULT '[]'"))
            conn.commit()
    
    print("Schema check complete.")

if __name__ == "__main__":
    check_schema()
