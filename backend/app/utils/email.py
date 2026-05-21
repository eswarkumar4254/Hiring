import emails
import os
from dotenv import load_dotenv

load_dotenv()

def send_credentials_email(to_email, full_name, temp_password):
    """
    Sends a professional email containing the temporary login credentials.
    """
    smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com")
    smtp_port = int(os.getenv("SMTP_PORT", 587))
    smtp_user = os.getenv("SMTP_USER")
    smtp_password = os.getenv("SMTP_PASSWORD")
    smtp_from = os.getenv("SMTP_FROM", "TRIVEDA-support@enterprise.com")

    if not smtp_user or not smtp_password:
        print("SMTP credentials missing. Skipping email.")
        return False

    html_content = f"""
    <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; padding: 40px; border: 1px solid #e2e8f0; border-radius: 24px;">
        <div style="text-align: center; margin-bottom: 40px;">
            <div style="width: 50px; height: 50px; background: #1e293b; border-radius: 12px; display: flex; align-items: center; justify-content: center; color: white; font-size: 24px; font-weight: 900; margin: 0 auto;">I</div>
            <h1 style="color: #0f172a; margin-top: 20px;">Welcome to TRIVEDA</h1>
        </div>
        
        <p style="color: #475569; font-size: 16px; line-height: 1.6;">Hello <b>{full_name}</b>,</p>
        <p style="color: #475569; font-size: 16px; line-height: 1.6;">Your professional intelligence node has been provisioned. You can now access the TRIVEDA platform using the secure credentials below:</p>
        
        <div style="background: #f8fafc; padding: 32px; border-radius: 16px; margin: 32px 0;">
            <div style="margin-bottom: 16px;">
                <label style="font-size: 10px; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px;">Access Identity</label>
                <div style="font-size: 18px; font-weight: 700; color: #1e293b;">{to_email}</div>
            </div>
            <div>
                <label style="font-size: 10px; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px;">Temporary Key</label>
                <div style="font-size: 18px; font-weight: 700; color: #1e293b; letter-spacing: 2px;">{temp_password}</div>
            </div>
        </div>
        
        <p style="color: #64748b; font-size: 13px; line-height: 1.6; font-style: italic;">
            Note: This is a temporary security key. For your protection, please update your password upon your first successful handshake.
        </p>
        
        <div style="text-align: center; margin-top: 40px;">
            <a href="http://localhost:5173" style="background: #1e293b; color: white; padding: 16px 32px; text-decoration: none; border-radius: 12px; font-weight: 800; font-size: 14px;">ENTER PLATFORM</a>
        </div>
    </div>
    """

    message = emails.html(
        html=html_content,
        subject="[TRIVEDA Enterprise] Identity Provisioning Notification",
        mail_from=smtp_from
    )

    try:
        r = message.send(
            to=to_email,
            smtp={
                "host": smtp_host,
                "port": smtp_port,
                "ssl": False,
                "tls": True,
                "user": smtp_user,
                "password": smtp_password
            }
        )
        return r.status_code == 250
    except Exception as e:
        print(f"Failed to send email: {e}")
        return False
