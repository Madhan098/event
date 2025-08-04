import random
import string
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

def generate_otp():
    """Generate a 6-digit OTP"""
    return ''.join(random.choices(string.digits, k=6))

def send_otp_email(email, otp_code):
    """Send OTP via email (mock implementation for development)"""
    # In production, you would configure SMTP settings
    print("="*50)
    print(f"🔐 DEVELOPMENT OTP")
    print(f"📧 Email: {email}")
    print(f"🔢 OTP Code: {otp_code}")
    print("="*50)
    return True

def validate_mobile_number(mobile):
    """Validate mobile number format"""
    # Remove any non-digit characters
    mobile = ''.join(filter(str.isdigit, mobile))
    return len(mobile) == 10

def validate_email_format(email):
    """Basic email validation"""
    import re
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None