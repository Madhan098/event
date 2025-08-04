from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
 
 
 
import random
import string
from datetime import datetime, timedelta
from utils import generate_otp
import json

app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key-here-change-in-production'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///database/eventcraft.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

db = SQLAlchemy(app)

# Database Models
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    mobile = db.Column(db.String(15), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(200), nullable=False)
    is_verified = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
class OTP(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), nullable=False)
    otp_code = db.Column(db.String(6), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    expires_at = db.Column(db.DateTime, nullable=False)
    is_used = db.Column(db.Boolean, default=False)

class Invitation(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    event_type = db.Column(db.String(50), nullable=False)
    event_data = db.Column(db.Text, nullable=False)  # JSON string
    template_id = db.Column(db.String(50), nullable=False)
    share_url = db.Column(db.String(100), unique=True, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    user = db.relationship('User', backref=db.backref('invitations', lazy=True))

# Routes
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/auth')
def auth():
    return render_template('auth/login.html')

@app.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    
    # Check if user already exists
    if User.query.filter_by(email=data['email']).first():
        return jsonify({'success': False, 'message': 'Email already registered'})
    
    if User.query.filter_by(mobile=data['mobile']).first():
        return jsonify({'success': False, 'message': 'Mobile number already registered'})
    
    # Create new user
    user = User(
        name=data['name'],
        mobile=data['mobile'],
        email=data['email'],
        password_hash=generate_password_hash(data['password'])
    )
    db.session.add(user)
    db.session.commit()
    
    # Generate and send OTP
    otp_code = generate_otp()
    otp = OTP(
        email=data['email'],
        otp_code=otp_code,
        expires_at=datetime.utcnow() + timedelta(minutes=10)
    )
    db.session.add(otp)
    db.session.commit()
    
    # In production, send actual email
    # send_otp_email(data['email'], otp_code)
    
    session['temp_email'] = data['email']
    return jsonify({'success': True, 'message': 'OTP sent to your email', 'otp': otp_code})

@app.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    user = User.query.filter_by(email=data['email']).first()
    
    if user and check_password_hash(user.password_hash, data['password']):
        if not user.is_verified:
            # Generate and send OTP for verification
            otp_code = generate_otp()
            otp = OTP(
                email=data['email'],
                otp_code=otp_code,
                expires_at=datetime.utcnow() + timedelta(minutes=10)
            )
            db.session.add(otp)
            db.session.commit()
            
            session['temp_email'] = data['email']
            return jsonify({'success': True, 'need_verification': True, 'message': 'OTP sent for verification', 'otp': otp_code})
        else:
            session['user_id'] = user.id
            return jsonify({'success': True, 'verified': True})
    else:
        return jsonify({'success': False, 'message': 'Invalid credentials'})

@app.route('/verify-otp', methods=['POST'])
def verify_otp():
    data = request.get_json()
    email = session.get('temp_email')
    
    if not email:
        return jsonify({'success': False, 'message': 'Session expired'})
    
    otp = OTP.query.filter_by(
        email=email,
        otp_code=data['otp'],
        is_used=False
    ).first()
    
    if otp and otp.expires_at > datetime.utcnow():
        # Mark OTP as used
        otp.is_used = True
        
        # Mark user as verified
        user = User.query.filter_by(email=email).first()
        user.is_verified = True
        
        db.session.commit()
        
        session['user_id'] = user.id
        session.pop('temp_email', None)
        
        return jsonify({'success': True})
    else:
        return jsonify({'success': False, 'message': 'Invalid or expired OTP'})

@app.route('/create-invitation')
def create_invitation():
    if 'user_id' not in session:
        return redirect(url_for('auth'))
    return render_template('forms/event_form.html')

@app.route('/submit-event', methods=['POST'])
def submit_event():
    if 'user_id' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'})
    
    data = request.get_json()
    
    # Store event data in session for template selection
    session['event_data'] = data
    
    return jsonify({'success': True})

@app.route('/select-template')
def select_template():
    if 'user_id' not in session or 'event_data' not in session:
        return redirect(url_for('index'))
    
    event_type = session['event_data']['eventType']
    return render_template('templates/template_selection.html', event_type=event_type)

@app.route('/preview-invitation/<template_id>')
def preview_invitation(template_id):
    if 'user_id' not in session or 'event_data' not in session:
        return redirect(url_for('index'))
    
    event_data = session['event_data']
    return render_template('templates/preview.html', 
                         event_data=event_data, 
                         template_id=template_id)

@app.route('/save-invitation', methods=['POST'])
def save_invitation():
    if 'user_id' not in session or 'event_data' not in session:
        return jsonify({'success': False, 'message': 'Not authenticated'})
    
    data = request.get_json()
    template_id = data['template_id']
    
    # Generate unique share URL
    share_url = ''.join(random.choices(string.ascii_letters + string.digits, k=20))
    
    invitation = Invitation(
        user_id=session['user_id'],
        event_type=session['event_data']['eventType'],
        event_data=json.dumps(session['event_data']),
        template_id=template_id,
        share_url=share_url
    )
    
    db.session.add(invitation)
    db.session.commit()
    
    # Clear session data
    session.pop('event_data', None)
    
    return jsonify({
        'success': True, 
        'share_url': url_for('view_invitation', share_url=share_url, _external=True)
    })

@app.route('/invitation/<share_url>')
def view_invitation(share_url):
    invitation = Invitation.query.filter_by(share_url=share_url).first_or_404()
    event_data = json.loads(invitation.event_data)
    
    return render_template('shared/invitation_view.html',
                         event_data=event_data,
                         template_id=invitation.template_id,
                         event_type=invitation.event_type)

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('index'))



if __name__ == '__main__':
    app.run(debug=True)