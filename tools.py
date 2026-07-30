import os
import smtplib
from email.message import EmailMessage
def send_html_email(to_address: str, subject: str, html_body: str) -> str:
    """
    Integration for Gmail using smtplib to send rich HTML emails.
    """
    sender_email = os.environ.get("GMAIL_ADDRESS")
    app_password = os.environ.get("GMAIL_APP_PASSWORD")
    
    if not sender_email or not app_password or sender_email == "YOUR_EMAIL@gmail.com":
        print("[Gmail Tool] ERROR: Gmail credentials not set in .env.")
        return "ERROR: Missing Gmail credentials."

    print(f"[Gmail Tool] Dispatching HTML email to {to_address} via smtp.gmail.com...")
    
    msg = EmailMessage()
    msg['Subject'] = subject
    msg['From'] = sender_email
    msg['To'] = to_address
    
    # We set a plain text fallback, then add the HTML
    msg.set_content("Please enable HTML to view this visual newsletter.")
    msg.add_alternative(html_body, subtype='html')

    try:
        with smtplib.SMTP_SSL('smtp.gmail.com', 465) as smtp:
            smtp.login(sender_email, app_password)
            smtp.send_message(msg)
            
        print(f"[Gmail Tool] Successfully sent HTML email to {to_address}")
        import time
        print("[System] Throttling for 4 seconds to respect API rate limits...")
        time.sleep(4)
        return "SUCCESS: Email sent."
    except Exception as e:
        print(f"[Gmail Tool] ERROR: {e}")
        return f"ERROR: Gmail SMTP failed: {e}"
