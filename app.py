from flask import Flask, render_template, request, jsonify, session, redirect, url_for, flash
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
import os
import uuid
import random
import string
from datetime import datetime, timedelta
from utils import send_otp_email, generate_otp
import json

app = Flask(__name__)
app.config['SECRET_KEY'] = 'eventcraftpro-secret-key-2024-unique'
# Get absolute path for database directory
db_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), 'database'))
db_file = os.path.join(db_dir, 'eventcraft.db')

# Configure Flask app
app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{db_file}'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['UPLOAD_FOLDER'] = os.path.abspath(os.path.join(os.path.dirname(__file__), 'uploads'))
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

# Ensure directories exist with proper permissions
os.makedirs(db_dir, exist_ok=True)
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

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

    user = db.relationship('User',
                           backref=db.backref('invitations', lazy=True))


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
        return jsonify({
            'success': False,
            'message': 'Email already registered'
        })

    if User.query.filter_by(mobile=data['mobile']).first():
        return jsonify({
            'success': False,
            'message': 'Mobile number already registered'
        })

    # Create new user
    user = User(name=data['name'],
                mobile=data['mobile'],
                email=data['email'],
                password_hash=generate_password_hash(data['password']))
    db.session.add(user)
    db.session.commit()

    # Generate and send OTP
    otp_code = generate_otp()
    otp = OTP(email=data['email'],
              otp_code=otp_code,
              expires_at=datetime.utcnow() + timedelta(minutes=10))
    db.session.add(otp)
    db.session.commit()

    # In development, this will print to console
    send_otp_email(data['email'], otp_code)

    session['temp_email'] = data['email']
    return jsonify({
        'success': True,
        'message': 'OTP sent to your email',
        'otp': otp_code
    })


@app.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    user = User.query.filter_by(email=data['email']).first()

    if user and check_password_hash(user.password_hash, data['password']):
        if not user.is_verified:
            # Generate and send OTP for verification
            otp_code = generate_otp()
            otp = OTP(email=data['email'],
                      otp_code=otp_code,
                      expires_at=datetime.utcnow() + timedelta(minutes=10))
            db.session.add(otp)
            db.session.commit()

            # In development, this will print to console
            send_otp_email(data['email'], otp_code)

            session['temp_email'] = data['email']
            return jsonify({
                'success': True,
                'need_verification': True,
                'message': 'OTP sent for verification',
                'otp': otp_code
            })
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

    otp = OTP.query.filter_by(email=email, otp_code=data['otp'],
                              is_used=False).first()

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
    try:
        if 'user_id' not in session:
            return jsonify({'success': False, 'message': 'Not authenticated'})

        data = request.get_json()
        
        if not data:
            return jsonify({'success': False, 'message': 'No data received'})
        
        # Validate required fields
        if 'eventType' not in data:
            return jsonify({'success': False, 'message': 'Event type is required'})
        
        print(f"Received event data: {data}")  # Debug logging
        
        # Store event data in session for template selection
        session['event_data'] = data
        session.permanent = True  # Make session persistent
        
        print(f"Stored in session: {session.get('event_data')}")  # Debug logging

        return jsonify({'success': True})
        
    except Exception as e:
        print(f"Error in submit_event: {str(e)}")
        return jsonify({'success': False, 'message': f'Server error: {str(e)}'})


@app.route('/select-template')
def select_template():
    if 'user_id' not in session:
        return redirect(url_for('auth'))

    event_data = session.get('event_data')
    if not event_data:
        flash('Please fill out the event form first')
        return redirect(url_for('create_invitation'))

    event_type = event_data.get('eventType', 'wedding')

    # Mock template data with actual placeholder images
    template_data = {
        'wedding': [
            {
                'id': 'wedding_1', 
                'name': 'Royal Wedding', 
                'style': 'elegant', 
                'color': 'gold', 
                'preview_image': 'https://via.placeholder.com/300x400/FFD700/000000?text=Royal+Wedding', 
                'description': 'Elegant royal wedding invitation with golden accents'
            },
            {
                'id': 'wedding_2', 
                'name': 'Floral Wedding', 
                'style': 'romantic', 
                'color': 'pink', 
                'preview_image': 'https://via.placeholder.com/300x400/FFB6C1/000000?text=Floral+Wedding', 
                'description': 'Beautiful floral wedding design with pink roses'
            },
            {
                'id': 'wedding_3', 
                'name': 'Modern Wedding', 
                'style': 'modern', 
                'color': 'blue', 
                'preview_image': 'https://via.placeholder.com/300x400/4169E1/FFFFFF?text=Modern+Wedding', 
                'description': 'Contemporary wedding invitation with clean lines'
            },
            {
                'id': 'wedding_4', 
                'name': 'Classic Wedding', 
                'style': 'classic', 
                'color': 'ivory', 
                'preview_image': 'https://via.placeholder.com/300x400/F5F5DC/000000?text=Classic+Wedding', 
                'description': 'Timeless classic wedding design'
            },
        ],
        'birthday': [
            {
                'id': 'birthday_1', 
                'name': 'Fun Birthday', 
                'style': 'fun', 
                'color': 'rainbow', 
                'preview_image': 'https://via.placeholder.com/300x400/FF69B4/FFFFFF?text=Fun+Birthday', 
                'description': 'Colorful fun birthday party invitation'
            },
            {
                'id': 'birthday_2', 
                'name': 'Elegant Birthday', 
                'style': 'elegant', 
                'color': 'gold', 
                'preview_image': 'https://via.placeholder.com/300x400/FFD700/000000?text=Elegant+Birthday', 
                'description': 'Sophisticated birthday celebration'
            },
        ],
        'anniversary': [
            {
                'id': 'anniversary_1', 
                'name': 'Romantic Anniversary', 
                'style': 'romantic', 
                'color': 'red', 
                'preview_image': 'https://via.placeholder.com/300x400/DC143C/FFFFFF?text=Anniversary', 
                'description': 'Romantic anniversary celebration'
            },
        ],
        'babyshower': [
            {
                'id': 'babyshower_1', 
                'name': 'Sweet Baby', 
                'style': 'cute', 
                'color': 'baby_blue', 
                'preview_image': 'https://via.placeholder.com/300x400/87CEEB/000000?text=Baby+Shower', 
                'description': 'Adorable baby shower invitation'
            },
        ],
        'graduation': [
            {
                'id': 'graduation_1', 
                'name': 'Achievement', 
                'style': 'formal', 
                'color': 'blue', 
                'preview_image': 'https://via.placeholder.com/300x400/4169E1/FFFFFF?text=Graduation', 
                'description': 'Formal graduation ceremony invitation'
            },
        ],
        'retirement': [
            {
                'id': 'retirement_1', 
                'name': 'Golden Years', 
                'style': 'elegant', 
                'color': 'gold', 
                'preview_image': 'https://via.placeholder.com/300x400/FFD700/000000?text=Retirement', 
                'description': 'Elegant retirement celebration'
            },
        ]
    }

    templates = template_data.get(event_type, template_data['wedding'])
    return render_template('templates/template_selection.html', 
                         event_type=event_type, 
                         templates=templates, 
                         event_data=event_data)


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
    share_url = ''.join(
        random.choices(string.ascii_letters + string.digits, k=20))

    invitation = Invitation(user_id=session['user_id'],
                            event_type=session['event_data']['eventType'],
                            event_data=json.dumps(session['event_data']),
                            template_id=template_id,
                            share_url=share_url)

    db.session.add(invitation)
    db.session.commit()

    # Clear session data
    session.pop('event_data', None)

    return jsonify({
        'success':
        True,
        'share_url':
        url_for('view_invitation', share_url=share_url, _external=True)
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


def create_tables():
    try:
        with app.app_context():
            db.create_all()
            print("Database tables created successfully!")
    except Exception as e:
        print(f"Error creating database tables: {e}")
        raise


if __name__ == '__main__':
    create_tables()
    app.run(host='0.0.0.0', port=5000, debug=True)