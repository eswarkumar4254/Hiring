from app.db.session import engine
from sqlalchemy import text

def check_su():
    with engine.connect() as conn:
        res = conn.execute(text('SELECT email, is_superuser, role FROM "user" WHERE email = \'admin@iona.core\'')).fetchone()
        if res:
            print(f"EMAIL: {res[0]}, IS_SU: {res[1]}, ROLE: {res[2]}")
        else:
            print("NOT FOUND")

if __name__ == "__main__":
    check_su()
