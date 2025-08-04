# models.py - Updated with all necessary tables
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import secrets

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    mobile = db.Column(db.String(15), nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    is_verified = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    invitations = db.relationship('Invitation', backref='user', lazy=True, cascade='all, delete-orphan')
    otps = db.relationship('OTP', backref='user', lazy=True, cascade='all, delete-orphan')

class OTP(db.Model):
    __tablename__ = 'otps'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    otp_code = db.Column(db.String(6), nullable=False)
    purpose = db.Column(db.String(20), nullable=False)  # 'registration', 'login', 'password_reset'
    is_used = db.Column(db.Boolean, default=False)
    expires_at = db.Column(db.DateTime, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class Invitation(db.Model):
    __tablename__ = 'invitations'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    event_type = db.Column(db.String(50), nullable=False)  # wedding, birthday, anniversary, etc.
    template_id = db.Column(db.Integer, db.ForeignKey('templates.id'), nullable=False)
    share_token = db.Column(db.String(32), unique=True, nullable=False, default=lambda: secrets.token_urlsafe(24))
    
    # Event details (JSON field for flexibility)
    event_data = db.Column(db.JSON, nullable=False)
    
    # Status and sharing
    is_active = db.Column(db.Boolean, default=True)
    is_public = db.Column(db.Boolean, default=True)
    view_count = db.Column(db.Integer, default=0)
    share_count = db.Column(db.Integer, default=0)
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    event_date = db.Column(db.DateTime)  # Extracted from event_data for easier querying
    
    # Relationships
    template = db.relationship('Template', backref='invitations')
    rsvps = db.relationship('RSVP', backref='invitation', lazy=True, cascade='all, delete-orphan')
    views = db.relationship('InvitationView', backref='invitation', lazy=True, cascade='all, delete-orphan')

class Template(db.Model):
    __tablename__ = 'templates'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    event_type = db.Column(db.String(50), nullable=False)  # wedding, birthday, anniversary, etc.
    category = db.Column(db.String(50))  # elegant, modern, classic, fun, minimal
    
    # Template styling
    style = db.Column(db.String(50))  # elegant, modern, classic, fun, minimal
    color_scheme = db.Column(db.String(50))  # gold, rose, blue, green, purple, pink
    
    # Template files
    template_file = db.Column(db.String(255), nullable=False)  # Path to template file
    preview_image = db.Column(db.String(255))  # Preview image path
    thumbnail = db.Column(db.String(255))  # Thumbnail image path
    
    # Metadata
    is_active = db.Column(db.Boolean, default=True)
    is_premium = db.Column(db.Boolean, default=False)
    usage_count = db.Column(db.Integer, default=0)
    
    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class RSVP(db.Model):
    __tablename__ = 'rsvps'
    
    id = db.Column(db.Integer, primary_key=True)
    invitation_id = db.Column(db.Integer, db.ForeignKey('invitations.id'), nullable=False)
    
    # Guest information
    guest_name = db.Column(db.String(100))
    guest_email = db.Column(db.String(120))
    guest_phone = db.Column(db.String(15))
    
    # RSVP details
    response = db.Column(db.String(20), nullable=False)  # 'yes', 'no', 'maybe'
    guest_count = db.Column(db.Integer, default=1)
    dietary_requirements = db.Column(db.Text)
    special_requests = db.Column(db.Text)
    message = db.Column(db.Text)
    
    # Tracking
    ip_address = db.Column(db.String(45))
    user_agent = db.Column(db.Text)
    responded_at = db.Column(db.DateTime, default=datetime.utcnow)

class InvitationView(db.Model):
    __tablename__ = 'invitation_views'
    
    id = db.Column(db.Integer, primary_key=True)
    invitation_id = db.Column(db.Integer, db.ForeignKey('invitations.id'), nullable=False)
    
    # Visitor tracking
    ip_address = db.Column(db.String(45))
    user_agent = db.Column(db.Text)
    referrer = db.Column(db.String(255))
    country = db.Column(db.String(100))
    city = db.Column(db.String(100))
    
    # Visit details
    viewed_at = db.Column(db.DateTime, default=datetime.utcnow)
    session_duration = db.Column(db.Integer)  # in seconds
    
class EventType(db.Model):
    __tablename__ = 'event_types'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), unique=True, nullable=False)
    display_name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    icon = db.Column(db.String(50))  # Font Awesome icon class
    color = db.Column(db.String(7))  # Hex color code
    is_active = db.Column(db.Boolean, default=True)
    sort_order = db.Column(db.Integer, default=0)
    
    # Form configuration
    form_fields = db.Column(db.JSON)  # Configuration for form fields
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class UserSession(db.Model):
    __tablename__ = 'user_sessions'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    session_token = db.Column(db.String(255), unique=True, nullable=False)
    ip_address = db.Column(db.String(45))
    user_agent = db.Column(db.Text)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    last_activity = db.Column(db.DateTime, default=datetime.utcnow)
    expires_at = db.Column(db.DateTime, nullable=False)
    
    user = db.relationship('User', backref='sessions')

class ShareLink(db.Model):
    __tablename__ = 'share_links'
    
    id = db.Column(db.Integer, primary_key=True)
    invitation_id = db.Column(db.Integer, db.ForeignKey('invitations.id'), nullable=False)
    share_token = db.Column(db.String(32), unique=True, nullable=False)
    share_method = db.Column(db.String(50))  # whatsapp, email, sms, direct
    shared_by_ip = db.Column(db.String(45))
    click_count = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    expires_at = db.Column(db.DateTime)
    
    invitation = db.relationship('Invitation', backref='share_links')

class GuestList(db.Model):
    __tablename__ = 'guest_lists'
    
    id = db.Column(db.Integer, primary_key=True)
    invitation_id = db.Column(db.Integer, db.ForeignKey('invitations.id'), nullable=False)
    
    # Guest details
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120))
    phone = db.Column(db.String(15))
    relationship = db.Column(db.String(50))  # family, friend, colleague, etc.
    
    # Invitation status
    invitation_sent = db.Column(db.Boolean, default=False)
    sent_at = db.Column(db.DateTime)
    delivery_status = db.Column(db.String(20))  # sent, delivered, failed, bounced
    
    # RSVP status
    has_responded = db.Column(db.Boolean, default=False)
    rsvp_response = db.Column(db.String(20))  # yes, no, maybe
    response_date = db.Column(db.DateTime)
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    invitation = db.relationship('Invitation', backref='guest_list')

# Initialize database with sample data
def init_sample_data():
    """Initialize the database with sample templates and event types"""
    
    # Sample Event Types
    event_types = [
        {
            'name': 'wedding',
            'display_name': 'Wedding',
            'description': 'Celebrate the union of two hearts',
            'icon': 'fas fa-heart',
            'color': '#e91e63',
            'sort_order': 1
        },
        {
            'name': 'birthday',
            'display_name': 'Birthday Party',
            'description': 'Celebrate another year of life',
            'icon': 'fas fa-birthday-cake',
            'color': '#ff9800',
            'sort_order': 2
        },
        {
            'name': 'anniversary',
            'display_name': 'Anniversary',
            'description': 'Celebrate years of togetherness',
            'icon': 'fas fa-heart-circle',
            'color': '#9c27b0',
            'sort_order': 3
        },
        {
            'name': 'babyshower',
            'display_name': 'Baby Shower',
            'description': 'Welcome the new arrival',
            'icon': 'fas fa-baby',
            'color': '#2196f3',
            'sort_order': 4
        },
        {
            'name': 'graduation',
            'display_name': 'Graduation Party',
            'description': 'Celebrate academic achievements',
            'icon': 'fas fa-graduation-cap',
            'color': '#4caf50',
            'sort_order': 5
        },
        {
            'name': 'retirement',
            'display_name': 'Retirement Party',
            'description': 'Honor years of dedicated service',
            'icon': 'fas fa-chair',
            'color': '#795548',
            'sort_order': 6
        }
    ]
    
    for event_type_data in event_types:
        if not EventType.query.filter_by(name=event_type_data['name']).first():
            event_type = EventType(**event_type_data)
            db.session.add(event_type)
    
    # Sample Templates
    templates = [
        # Wedding Templates
        {
            'name': 'Elegant Rose Gold',
            'description': 'Beautiful rose gold themed wedding invitation',
            'event_type': 'wedding',
            'category': 'elegant',
            'style': 'elegant',
            'color_scheme': 'rose',
            'template_file': 'wedding_templates/elegant_rose_gold.html',
            'preview_image': '/static/images/template-previews/wedding-elegant-rose.jpg'
        },
        {
            'name': 'Classic White',
            'description': 'Timeless classic white wedding invitation',
            'event_type': 'wedding',
            'category': 'classic',
            'style': 'classic',
            'color_scheme': 'gold',
            'template_file': 'wedding_templates/classic_white.html',
            'preview_image': '/static/images/template-previews/wedding-classic-white.jpg'
        },
        
        # Birthday Templates
        {
            'name': 'Fun & Colorful',
            'description': 'Vibrant and playful birthday invitation',
            'event_type': 'birthday',
            'category': 'fun',
            'style': 'fun',
            'color_scheme': 'rainbow',
            'template_file': 'birthday_templates/fun_colorful.html',
            'preview_image': '/static/images/template-previews/birthday-fun-colorful.jpg'
        },
        {
            'name': 'Elegant Birthday',
            'description': 'Sophisticated birthday celebration invitation',
            'event_type': 'birthday',
            'category': 'elegant',
            'style': 'elegant',
            'color_scheme': 'gold',
            'template_file': 'birthday_templates/elegant_birthday.html',
            'preview_image': '/static/images/template-previews/birthday-elegant.jpg'
        },
        
        # Anniversary Templates
        {
            'name': 'Golden Years',
            'description': 'Perfect for milestone anniversaries',
            'event_type': 'anniversary',
            'category': 'elegant',
            'style': 'elegant',
            'color_scheme': 'gold',
            'template_file': 'anniversary_templates/golden_years.html',
            'preview_image': '/static/images/template-previews/anniversary-golden.jpg'
        },
        
        # Other Templates
        {
            'name': 'Sweet Baby Shower',
            'description': 'Adorable baby shower invitation',
            'event_type': 'babyshower',
            'category': 'cute',
            'style': 'fun',
            'color_scheme': 'pink',
            'template_file': 'other_templates/sweet_babyshower.html',
            'preview_image': '/static/images/template-previews/babyshower-sweet.jpg'
        },
        {
            'name': 'Graduation Success',
            'description': 'Celebrate academic achievements',
            'event_type': 'graduation',
            'category': 'modern',
            'style': 'modern',
            'color_scheme': 'blue',
            'template_file': 'other_templates/graduation_success.html',
            'preview_image': '/static/images/template-previews/graduation-success.jpg'
        },
        {
            'name': 'Retirement Celebration',
            'description': 'Honor years of dedicated service',
            'event_type': 'retirement',
            'category': 'classic',
            'style': 'classic',
            'color_scheme': 'gold',
            'template_file': 'other_templates/retirement_celebration.html',
            'preview_image': '/static/images/template-previews/retirement-celebration.jpg'
        }
    ]
    
    for template_data in templates:
        if not Template.query.filter_by(name=template_data['name']).first():
            template = Template(**template_data)
            db.session.add(template)
    
    db.session.commit()
    print("Sample data initialized successfully!")