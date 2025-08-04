// Form JavaScript for EventCraftPro
document.addEventListener('DOMContentLoaded', function() {
    initEventForm();
});

let currentStep = 1;
let selectedEventType = null;
let formData = {};

function initEventForm() {
    setupEventTypeSelection();
    setupNavigation();
    setupFormValidation();
    setupProgressTracking();
}

// Event Type Selection
function setupEventTypeSelection() {
    const eventTypeOptions = document.querySelectorAll('.event-type-option');
    const nextBtn = document.getElementById('nextBtn');

    eventTypeOptions.forEach(option => {
        option.addEventListener('click', function() {
            // Remove selection from all options
            eventTypeOptions.forEach(opt => opt.classList.remove('selected'));

            // Add selection to clicked option
            this.classList.add('selected');

            // Store selected event type
            selectedEventType = this.getAttribute('data-event');

            // Show next button
            nextBtn.style.display = 'block';

            // Update selected event type display
            const selectedEventTypeSpan = document.getElementById('selectedEventType');
            if (selectedEventTypeSpan) {
                selectedEventTypeSpan.textContent = this.querySelector('h3').textContent.toLowerCase();
            }

            // Prepare event details form
            prepareEventDetailsForm(selectedEventType);
        });
    });
}

// Prepare Event Details Form
function prepareEventDetailsForm(eventType) {
    const eventDetailsForm = document.getElementById('eventDetailsForm');
    const template = document.getElementById(`${eventType}DetailsTemplate`);

    if (template && eventDetailsForm) {
        // Clear existing content
        eventDetailsForm.innerHTML = '';

        // Clone and insert template content
        const content = template.content.cloneNode(true);
        eventDetailsForm.appendChild(content);

        // Setup form validation for new fields
        setupDynamicValidation();
    }
}

// Dynamic Validation for Event Details
function setupDynamicValidation() {
    const inputs = document.querySelectorAll('#eventDetailsForm input, #eventDetailsForm textarea, #eventDetailsForm select');

    inputs.forEach(input => {
        // Real-time validation
        input.addEventListener('blur', function() {
            validateField(this);
        });

        input.addEventListener('input', function() {
            // Clear error state on input
            const inputGroup = this.closest('.input-group');
            if (inputGroup && inputGroup.classList.contains('error')) {
                clearFieldError(this);
            }
        });

        // Date validation - prevent past dates for events
        if (input.type === 'date') {
            const today = new Date().toISOString().split('T')[0];
            input.setAttribute('min', today);
        }

        // Phone number formatting
        if (input.type === 'tel') {
            input.addEventListener('input', function(e) {
                formatPhoneNumber(e.target);
            });
        }
    });
}

// Navigation Setup
function setupNavigation() {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const submitBtn = document.getElementById('submitBtn');
    const form = document.getElementById('eventForm');

    // Next button
    nextBtn.addEventListener('click', function() {
        if (validateCurrentStep()) {
            nextStep();
        }
    });

    // Previous button
    prevBtn.addEventListener('click', function() {
        prevStep();
    });

    // Form submission
    form.addEventListener('submit', function(e) {
        e.preventDefault();
        if (validateCurrentStep()) {
            submitEventForm();
        }
    });
}

// Step Navigation
function nextStep() {
    const currentStepElement = document.getElementById(`step${currentStep}`);
    const nextStepElement = document.getElementById(`step${currentStep + 1}`);

    if (nextStepElement) {
        // Hide current step
        currentStepElement.classList.remove('active');

        // Show next step
        currentStep++;
        nextStepElement.classList.add('active');

        // Update progress
        updateProgress();

        // Update navigation buttons
        updateNavigation();

        // Scroll to top
        document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });
    }
}

function prevStep() {
    const currentStepElement = document.getElementById(`step${currentStep}`);
    const prevStepElement = document.getElementById(`step${currentStep - 1}`);

    if (prevStepElement) {
        // Hide current step
        currentStepElement.classList.remove('active');

        // Show previous step
        currentStep--;
        prevStepElement.classList.add('active');

        // Update progress
        updateProgress();

        // Update navigation buttons
        updateNavigation();

        // Scroll to top
        document.querySelector('.form-section').scrollIntoView({ behavior: 'smooth' });
    }
}

// Progress Tracking
function setupProgressTracking() {
    updateProgress();
    updateNavigation();
}

function updateProgress() {
    const progressSteps = document.querySelectorAll('.progress-step');

    progressSteps.forEach((step, index) => {
        const stepNumber = index + 1;

        if (stepNumber < currentStep) {
            step.classList.add('completed');
            step.classList.remove('active');
        } else if (stepNumber === currentStep) {
            step.classList.add('active');
            step.classList.remove('completed');
        } else {
            step.classList.remove('active', 'completed');
        }
    });
}

function updateNavigation() {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const submitBtn = document.getElementById('submitBtn');

    // Previous button
    if (currentStep > 1) {
        prevBtn.style.display = 'block';
    } else {
        prevBtn.style.display = 'none';
    }

    // Next/Submit button
    if (currentStep === 2) {
        nextBtn.style.display = 'none';
        submitBtn.style.display = 'block';
    } else if (currentStep === 1 && selectedEventType) {
        nextBtn.style.display = 'block';
        submitBtn.style.display = 'none';
    } else {
        nextBtn.style.display = 'none';
        submitBtn.style.display = 'none';
    }
}

// Form Validation
function validateCurrentStep() {
    if (currentStep === 1) {
        // Validate event type selection
        if (!selectedEventType) {
            alert('Please select an event type');
            return false;
        }
        return true;
    } else if (currentStep === 2) {
        // Validate event details form
        return validateEventDetailsForm();
    }
    return true;
}

function validateEventDetailsForm() {
    const requiredFields = document.querySelectorAll('#eventDetailsForm input[required], #eventDetailsForm textarea[required], #eventDetailsForm select[required]');
    let isValid = true;

    requiredFields.forEach(field => {
        if (!validateField(field)) {
            isValid = false;
        }
    });

    // Additional validation
    const dateFields = document.querySelectorAll('#eventDetailsForm input[type="date"]');
    dateFields.forEach(field => {
        if (field.value) {
            const selectedDate = new Date(field.value);
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            if (selectedDate < today) {
                showFieldError(field, 'Event date cannot be in the past');
                isValid = false;
            }
        }
    });

    return isValid;
}

function validateField(field) {
    const value = field.value.trim();
    const fieldType = field.type;
    const fieldName = field.name;
    let isValid = true;
    let errorMessage = '';

    // Required field validation
    if (field.hasAttribute('required') && !value) {
        errorMessage = 'This field is required';
        isValid = false;
    }

    // Type-specific validation
    if (value && isValid) {
        switch (fieldType) {
            case 'email':
                if (!EventCraftPro.validateEmail(value)) {
                    errorMessage = 'Please enter a valid email address';
                    isValid = false;
                }
                break;

            case 'tel':
                if (!EventCraftPro.validateMobile(value.replace(/\D/g, ''))) {
                    errorMessage = 'Please enter a valid phone number';
                    isValid = false;
                }
                break;

            case 'date':
                const selectedDate = new Date(value);
                const today = new Date();
                today.setHours(0, 0, 0, 0);

                if (selectedDate < today) {
                    errorMessage = 'Date cannot be in the past';
                    isValid = false;
                }
                break;

            case 'number':
                const num = parseInt(value);
                if (isNaN(num) || num < 1) {
                    errorMessage = 'Please enter a valid number';
                    isValid = false;
                }
                break;
        }
    }

    // Name validation
    if (fieldName && fieldName.toLowerCase().includes('name') && value && value.length < 2) {
        errorMessage = 'Name must be at least 2 characters long';
        isValid = false;
    }

    // Show/hide error
    if (isValid) {
        showFieldSuccess(field);
    } else {
        showFieldError(field, errorMessage);
    }

    return isValid;
}

function showFieldError(field, message) {
    const inputGroup = field.closest('.input-group');
    const formGroup = field.closest('.form-group');

    // Remove existing messages
    const existingError = formGroup.querySelector('.error-message');
    const existingSuccess = formGroup.querySelector('.success-message');
    if (existingError) existingError.remove();
    if (existingSuccess) existingSuccess.remove();

    // Add error styling
    inputGroup.classList.remove('success');
    inputGroup.classList.add('error');

    // Add error message
    const errorElement = document.createElement('div');
    errorElement.className = 'error-message';
    errorElement.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
    formGroup.appendChild(errorElement);
}

function showFieldSuccess(field) {
    const inputGroup = field.closest('.input-group');
    const formGroup = field.closest('.form-group');

    // Remove existing messages
    const existingError = formGroup.querySelector('.error-message');
    const existingSuccess = formGroup.querySelector('.success-message');
    if (existingError) existingError.remove();
    if (existingSuccess) existingSuccess.remove();

    // Add success styling
    inputGroup.classList.remove('error');
    inputGroup.classList.add('success');

    // Add success message for important fields
    if (field.hasAttribute('required')) {
        const successElement = document.createElement('div');
        successElement.className = 'success-message';
        successElement.innerHTML = '<i class="fas fa-check"></i> Looks good!';
        formGroup.appendChild(successElement);
    }
}

function clearFieldError(field) {
    const inputGroup = field.closest('.input-group');
    const formGroup = field.closest('.form-group');

    // Remove error styling and message
    inputGroup.classList.remove('error');
    const errorMessage = formGroup.querySelector('.error-message');
    if (errorMessage) errorMessage.remove();
}

// Form Submission
async function submitEventForm() {
    const submitBtn = document.getElementById('submitBtn');

    try {
        // Add loading state
        submitBtn.classList.add('loading');

        // Collect all form data
        const eventDetailsForm = document.getElementById('eventDetailsForm');
        const formData = new FormData(eventDetailsForm);
        const eventData = Object.fromEntries(formData);

        // Add event type
        eventData.eventType = selectedEventType;

        // Submit to backend
        const response = await fetch('/submit-event', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(eventData)
        });

        const result = await response.json();

        if (result.success) {
            // Show success message
            showToast('Event details saved successfully!', 'success');

            // Redirect to template selection
            window.location.href = '/select-template';

        } else {
            showToast(result.message || 'Failed to save event details. Please try again.', 'error');
        }

    } catch (error) {
        console.error('Form submission error:', error);
        showToast('Failed to save event details. Please try again.', 'error');
    } finally {
        // Remove loading state
        submitBtn.classList.remove('loading');
    }
}

// Toast notification function
function showToast(message, type = 'info') {
    // Remove existing toasts
    const existingToasts = document.querySelectorAll('.toast');
    existingToasts.forEach(toast => toast.remove());

    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="toast-content">
            <i class="fas ${type === 'error' ? 'fa-exclamation-circle' : type === 'success' ? 'fa-check-circle' : 'fa-info-circle'}"></i>
            <span>${message}</span>
        </div>
        <button class="toast-close" onclick="this.parentElement.remove()">×</button>
    `;

    // Add to page
    document.body.appendChild(toast);

    // Auto remove after 5 seconds
    setTimeout(() => {
        if (toast.parentElement) {
            toast.remove();
        }
    }, 5000);
}

// Utility Functions
function formatPhoneNumber(input) {
    // Remove all non-digits
    let value = input.value.replace(/\D/g, '');

    // Limit to 10 digits
    value = value.substring(0, 10);

    // Format as (XXX) XXX-XXXX
    if (value.length >= 6) {
        value = `(${value.substring(0, 3)}) ${value.substring(3, 6)}-${value.substring(6)}`;
    } else if (value.length >= 3) {
        value = `(${value.substring(0, 3)}) ${value.substring(3)}`;
    }

    input.value = value;
}

function setupCharacterCount(textarea, maxLength) {
    const counter = document.createElement('div');
    counter.className = 'char-counter';
    textarea.parentNode.insertBefore(counter, textarea.nextSibling);

    function updateCounter() {
        const remaining = maxLength - textarea.value.length;
        counter.textContent = `${remaining} characters remaining`;

        if (remaining < 20) {
            counter.classList.add('warning');
        } else {
            counter.classList.remove('warning');
        }

        if (remaining < 0) {
            counter.classList.add('error');
            counter.classList.remove('warning');
        } else {
            counter.classList.remove('error');
        }
    }

    textarea.addEventListener('input', updateCounter);
    updateCounter();
}

// Auto-save functionality (saves to localStorage)
function setupAutoSave() {
    const inputs = document.querySelectorAll('#eventDetailsForm input, #eventDetailsForm textarea, #eventDetailsForm select');

    inputs.forEach(input => {
        input.addEventListener('input', EventCraftPro.debounce(function() {
            saveFormDataToStorage();
        }, 1000));
    });
}

function saveFormDataToStorage() {
    if (!selectedEventType) return;

    const eventDetailsForm = document.getElementById('eventDetailsForm');
    if (!eventDetailsForm) return;

    const formData = new FormData(eventDetailsForm);
    const eventData = Object.fromEntries(formData);
    eventData.eventType = selectedEventType;

    EventCraftPro.storage.set('eventFormData', eventData);
}

function loadFormDataFromStorage() {
    const savedData = EventCraftPro.storage.get('eventFormData');
    if (!savedData) return;

    // Restore event type selection
    if (savedData.eventType) {
        selectedEventType = savedData.eventType;
        const eventOption = document.querySelector(`[data-event="${savedData.eventType}"]`);
        if (eventOption) {
            eventOption.click();
        }
    }

    // Restore form field values
    setTimeout(() => {
        Object.keys(savedData).forEach(key => {
            if (key !== 'eventType') {
                const field = document.querySelector(`[name="${key}"]`);
                if (field) {
                    field.value = savedData[key];
                }
            }
        });
    }, 500);
}

// Clear saved data on successful submission
function clearSavedFormData() {
    EventCraftPro.storage.remove('eventFormData');
}

// Initialize auto-save when event details form is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Load saved data
    loadFormDataFromStorage();

    // Setup auto-save after a delay to ensure form is loaded
    setTimeout(() => {
        setupAutoSave();
    }, 1000);
});

// Add character counters to textareas
function initCharacterCounters() {
    const textareas = document.querySelectorAll('#eventDetailsForm textarea');
    textareas.forEach(textarea => {
        const maxLength = textarea.getAttribute('maxlength');
        if (maxLength) {
            setupCharacterCount(textarea, parseInt(maxLength));
        }
    });
}

// Keyboard navigation
document.addEventListener('keydown', function(e) {
    // Enter key on event type options
    if (e.key === 'Enter' && e.target.classList.contains('event-type-option')) {
        e.target.click();
    }

    // Arrow key navigation for event types
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const eventOptions = document.querySelectorAll('.event-type-option');
        const currentIndex = Array.from(eventOptions).findIndex(option => option === document.activeElement);

        if (currentIndex !== -1) {
            e.preventDefault();
            let nextIndex;

            if (e.key === 'ArrowRight') {
                nextIndex = (currentIndex + 1) % eventOptions.length;
            } else {
                nextIndex = (currentIndex - 1 + eventOptions.length) % eventOptions.length;
            }

            eventOptions[nextIndex].focus();
        }
    }
});

// Export functions for testing
window.EventFormHandler = {
    validateField,
    formatPhoneNumber,
    saveFormDataToStorage,
    loadFormDataFromStorage,
    validateCurrentStep
};