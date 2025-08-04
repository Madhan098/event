// Authentication JavaScript for EventCraftPro
document.addEventListener('DOMContentLoaded', function() {
    initAuth();
});

function initAuth() {
    setupFormToggle();
    setupFormValidation();
    setupOTPInput();
    setupPasswordStrength();
    setupFormSubmissions();
}

// Form Toggle between Login and Register
function setupFormToggle() {
    const authToggle = document.getElementById('authToggle');
    const authTitle = document.getElementById('authTitle');
    const authSubtitle = document.getElementById('authSubtitle');
    const authToggleText = document.getElementById('authToggleText');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    let isLoginMode = true;

    authToggle.addEventListener('click', function() {
        isLoginMode = !isLoginMode;

        if (isLoginMode) {
            // Switch to login mode
            loginForm.style.display = 'block';
            registerForm.style.display = 'none';
            authTitle.textContent = 'Welcome Back!';
            authSubtitle.textContent = 'Sign in to create beautiful invitations';
            authToggle.textContent = 'Sign up here';
            authToggleText.childNodes[0].textContent = "Don't have an account? ";
        } else {
            // Switch to register mode
            loginForm.style.display = 'none';
            registerForm.style.display = 'block';
            authTitle.textContent = 'Join EventCraftPro!';
            authSubtitle.textContent = 'Create your account to get started';
            authToggle.textContent = 'Sign in here';
            authToggleText.childNodes[0].textContent = 'Already have an account? ';
        }

        // Clear form errors
        clearFormErrors();

        // Reset forms
        loginForm.reset();
        registerForm.reset();
    });
}

// Form Validation
function setupFormValidation() {
    // Real-time validation for register form
    const registerName = document.getElementById('registerName');
    const registerMobile = document.getElementById('registerMobile');
    const registerEmail = document.getElementById('registerEmail');
    const registerPassword = document.getElementById('registerPassword');
    const confirmPassword = document.getElementById('confirmPassword');

    if (registerName) {
        registerName.addEventListener('blur', function() {
            validateField(this, this.value.trim().length >= 2, 'Name must be at least 2 characters');
        });
    }

    if (registerMobile) {
        registerMobile.addEventListener('blur', function() {
            validateField(this, /^\d{10}$/.test(this.value.trim()), 'Mobile must be a 10-digit number');
        });
    }

    if (registerEmail) {
        registerEmail.addEventListener('blur', function() {
            validateField(this, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.value.trim()), 'Invalid email address');
        });
    }

    if (registerPassword) {
        registerPassword.addEventListener('blur', function() {
            validateField(this, this.value.length >= 8, 'Password must be at least 8 characters');
        });
    }

    if (confirmPassword) {
        confirmPassword.addEventListener('blur', function() {
            const password = document.getElementById('registerPassword').value;
            validateField(this, this.value === password, 'Passwords do not match');
        });
    }

    function validateField(input, isValid, message) {
        const errorId = input.id + 'Error';
        let errorSpan = document.getElementById(errorId);

        if (!isValid) {
            input.classList.add('is-invalid');
            if (!errorSpan) {
                errorSpan = document.createElement('div');
                errorSpan.id = errorId;
                errorSpan.className = 'invalid-feedback';
                errorSpan.textContent = message;
                input.parentNode.appendChild(errorSpan);
            }
        } else {
            input.classList.remove('is-invalid');
            if (errorSpan) {
                errorSpan.remove();
            }
        }
    }
}

// OTP Input
function setupOTPInput() {
    const otpInputs = document.querySelectorAll('.otp-input');

    otpInputs.forEach((input, index) => {
        input.addEventListener('input', function(e) {
            const value = e.target.value;

            if (isNaN(value)) {
                e.target.value = ''; // Clear non-numeric input
                return;
            }

            if (value.length > 1) {
                e.target.value = value.charAt(0); // Limit to one digit
            }

            if (value.length === 1 && index < otpInputs.length - 1) {
                otpInputs[index + 1].focus();
            }
        });

        input.addEventListener('keydown', function(e) {
            if (e.key === 'Backspace' && index > 0 && e.target.value === '') {
                otpInputs[index - 1].focus();
            }
        });
    });
}

// Password Strength
function setupPasswordStrength() {
    const passwordInput = document.getElementById('registerPassword');
    const passwordStrength = document.getElementById('passwordStrength');

    if (passwordInput) {
        passwordInput.addEventListener('input', function() {
            const strength = checkPasswordStrength(this.value);
            passwordStrength.textContent = `Strength: ${strength}`;

            switch (strength) {
                case 'Weak':
                    passwordStrength.className = 'password-weak';
                    break;
                case 'Medium':
                    passwordStrength.className = 'password-medium';
                    break;
                case 'Strong':
                    passwordStrength.className = 'password-strong';
                    break;
                default:
                    passwordStrength.className = '';
                    break;
            }
        });
    }

    function checkPasswordStrength(password) {
        if (password.length < 8) {
            return 'Weak';
        }

        const hasLetters = /[a-zA-Z]/.test(password);
        const hasNumbers = /\d/.test(password);
        const hasSymbols = /[!@#$%^&*(),.?":{}|<>]/.test(password);

        if (hasLetters && hasNumbers && hasSymbols) {
            return 'Strong';
        } else if ((hasLetters && hasNumbers) || (hasLetters && hasSymbols) || (hasNumbers && hasSymbols)) {
            return 'Medium';
        } else {
            return 'Weak';
        }
    }
}

// Form submission handlers
function setupFormSubmissions() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const otpForm = document.getElementById('otpForm');

    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }

    if (otpForm) {
        otpForm.addEventListener('submit', handleOTPVerification);
    }
}

async function handleRegister(e) {
    e.preventDefault();

    const formData = new FormData(e.target);
    const data = {
        name: formData.get('name'),
        mobile: formData.get('mobile'),
        email: formData.get('email'),
        password: formData.get('password')
    };

    // Validate password confirmation
    const confirmPassword = formData.get('confirmPassword');
    if (data.password !== confirmPassword) {
        showError('Passwords do not match');
        return;
    }

    try {
        showLoading('Creating your account...');

        const response = await fetch('/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();
        hideLoading();

        if (result.success) {
            // Show OTP form
            document.getElementById('registerForm').style.display = 'none';
            document.getElementById('otpForm').style.display = 'block';
            document.getElementById('otpEmail').textContent = data.email;

            // Store OTP for demo purposes (remove in production)
            if (result.otp) {
                console.log('Demo OTP:', result.otp);
                showSuccess(`Account created! OTP sent to ${data.email}. Check console for demo OTP.`);
            } else {
                showSuccess(`Account created! OTP sent to ${data.email}`);
            }

            startOTPTimer();
        } else {
            showError(result.message || 'Registration failed');
        }
    } catch (error) {
        hideLoading();
        showError('Network error. Please try again.');
        console.error('Registration error:', error);
    }
}

async function handleLogin(e) {
    e.preventDefault();

    const formData = new FormData(e.target);
    const data = {
        email: formData.get('email'),
        password: formData.get('password')
    };

    try {
        showLoading('Signing you in...');

        const response = await fetch('/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();
        hideLoading();

        if (result.success) {
            if (result.need_verification) {
                // Show OTP form
                document.getElementById('loginForm').style.display = 'none';
                document.getElementById('otpForm').style.display = 'block';
                document.getElementById('otpEmail').textContent = data.email;

                // Store OTP for demo purposes (remove in production)
                if (result.otp) {
                    console.log('Demo OTP:', result.otp);
                    showSuccess(`OTP sent to ${data.email}. Check console for demo OTP.`);
                } else {
                    showSuccess(`OTP sent to ${data.email}`);
                }

                startOTPTimer();
            } else {
                showSuccess('Login successful!');
                setTimeout(() => {
                    window.location.href = '/create-invitation';
                }, 1000);
            }
        } else {
            showError(result.message || 'Login failed');
        }
    } catch (error) {
        hideLoading();
        showError('Network error. Please try again.');
        console.error('Login error:', error);
    }
}

async function handleOTPVerification(e) {
    e.preventDefault();

    const otpInputs = document.querySelectorAll('.otp-input');
    const otp = Array.from(otpInputs).map(input => input.value).join('');

    if (otp.length !== 6) {
        showError('Please enter the complete 6-digit code');
        return;
    }

    try {
        showLoading('Verifying...');

        const response = await fetch('/verify-otp', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ otp: otp })
        });

        const result = await response.json();
        hideLoading();

        if (result.success) {
            showSuccess('Email verified successfully!');
            setTimeout(() => {
                window.location.href = '/create-invitation';
            }, 1000);
        } else {
            showError(result.message || 'Verification failed');
        }
    } catch (error) {
        hideLoading();
        showError('Network error. Please try again.');
        console.error('OTP verification error:', error);
    }
}

function showError(message) {
    // Remove existing alerts
    const existingAlert = document.querySelector('.alert');
    if (existingAlert) {
        existingAlert.remove();
    }

    const alert = document.createElement('div');
    alert.className = 'alert alert-error';
    alert.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;

    const authCard = document.querySelector('.auth-card');
    authCard.insertBefore(alert, authCard.firstChild);

    setTimeout(() => {
        alert.remove();
    }, 5000);
}

function showSuccess(message) {
    // Remove existing alerts
    const existingAlert = document.querySelector('.alert');
    if (existingAlert) {
        existingAlert.remove();
    }

    const alert = document.createElement('div');
    alert.className = 'alert alert-success';
    alert.innerHTML = `<i class="fas fa-check-circle"></i> ${message}`;

    const authCard = document.querySelector('.auth-card');
    authCard.insertBefore(alert, authCard.firstChild);

    setTimeout(() => {
        alert.remove();
    }, 5000);
}

function showLoading(message = 'Processing...') {
    // Create loading overlay if it doesn't exist
    let loadingOverlay = document.querySelector('.loading-overlay');
    if (!loadingOverlay) {
        loadingOverlay = document.createElement('div');
        loadingOverlay.className = 'loading-overlay';
        loadingOverlay.innerHTML = `
            <div class="loading-content">
                <div class="loading-spinner"></div>
                <p class="loading-message">${message}</p>
            </div>
        `;
        document.body.appendChild(loadingOverlay);
    } else {
        loadingOverlay.querySelector('.loading-message').textContent = message;
        loadingOverlay.style.display = 'flex';
    }
}

function hideLoading() {
    const loadingOverlay = document.querySelector('.loading-overlay');
    if (loadingOverlay) {
        loadingOverlay.style.display = 'none';
    }
}

// Password toggle function
function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    const toggleBtn = input.parentElement.querySelector('.password-toggle i');

    if (input.type === 'password') {
        input.type = 'text';
        toggleBtn.className = 'fas fa-eye-slash';
    } else {
        input.type = 'password';
        toggleBtn.className = 'fas fa-eye';
    }
}

// OTP Timer function
function startOTPTimer() {
    let timeLeft = 60;
    const timerElement = document.getElementById('otpTimer');
    const resendBtn = document.getElementById('resendOtp');

    const timer = setInterval(() => {
        timeLeft--;
        timerElement.textContent = `Resend code in ${timeLeft}s`;

        if (timeLeft <= 0) {
            clearInterval(timer);
            timerElement.style.display = 'none';
            resendBtn.style.display = 'block';
        }
    }, 1000);
}

// OTP input handling
function setupOTPInputs() {
    const otpInputs = document.querySelectorAll('.otp-input');

    otpInputs.forEach((input, index) => {
        input.addEventListener('input', (e) => {
            if (e.target.value.length === 1 && index < otpInputs.length - 1) {
                otpInputs[index + 1].focus();
            }
        });

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && e.target.value === '' && index > 0) {
                otpInputs[index - 1].focus();
            }
        });
    });
}

// Clear form errors
function clearFormErrors() {
    const alerts = document.querySelectorAll('.alert');
    alerts.forEach(alert => alert.remove());
}

// Initialize everything when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    setupFormToggle();
    setupFormHandlers();
    setupOTPInputs();
    setupPasswordStrength();
});

// Authentication functionality

// Toast notification function
function showToast(message, type = 'info') {
    // Remove existing toasts
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }

    // Create new toast
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="toast-content">
            <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
            <span>${message}</span>
        </div>
    `;

    // Add to body
    document.body.appendChild(toast);

    // Show toast
    setTimeout(() => toast.classList.add('show'), 100);

    // Remove after 5 seconds
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}