// Template Selection JavaScript
class TemplateManager {
    constructor() {
        this.currentEventType = null;
        this.selectedTemplate = null;
        this.templates = [];
        this.previewModal = null;
        this.init();
    }

    init() {
        this.loadTemplates();
        this.setupEventListeners();
        this.createPreviewModal();
    }

    async loadTemplates() {
        try {
            // Get event type from URL or session
            const urlParams = new URLSearchParams(window.location.search);
            this.currentEventType = urlParams.get('event_type') || localStorage.getItem('selectedEventType');
            
            if (!this.currentEventType) {
                window.location.href = '/form';
                return;
            }

            const response = await fetch(`/api/templates/${this.currentEventType}`);
            if (response.ok) {
                this.templates = await response.json();
                this.renderTemplates();
                this.setupFilters();
            } else {
                throw new Error('Failed to load templates');
            }
        } catch (error) {
            console.error('Error loading templates:', error);
            this.showError('Failed to load templates. Please try again.');
        }
    }

    setupEventListeners() {
        // Filter buttons
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('filter-btn')) {
                this.handleFilterClick(e.target);
            }
            
            if (e.target.classList.contains('preview-btn')) {
                e.stopPropagation();
                const templateId = e.target.closest('.template-card').dataset.templateId;
                this.previewTemplate(templateId);
            }
            
            if (e.target.classList.contains('select-template-btn') || 
                e.target.closest('.template-card') && !e.target.classList.contains('preview-btn')) {
                const templateId = e.target.closest('.template-card').dataset.templateId;
                this.selectTemplate(templateId);
            }
            
            if (e.target.classList.contains('close-preview') || 
                e.target.classList.contains('cancel-btn')) {
                this.closePreview();
            }
            
            if (e.target.classList.contains('use-template-btn')) {
                this.useSelectedTemplate();
            }
        });

        // Close modal on outside click
        document.addEventListener('click', (e) => {
            if (e.target === this.previewModal) {
                this.closePreview();
            }
        });

        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.previewModal?.classList.contains('active')) {
                this.closePreview();
            }
        });
    }

    setupFilters() {
        const filterContainer = document.querySelector('.templates-filter');
        if (!filterContainer) return;

        const eventTypes = [...new Set(this.templates.map(t => t.event_type))];
        
        filterContainer.innerHTML = `
            <button class="filter-btn active" data-filter="all">All Templates</button>
            ${eventTypes.map(type => 
                `<button class="filter-btn" data-filter="${type}">
                    ${this.formatEventType(type)}
                </button>`
            ).join('')}
        `;
    }

    handleFilterClick(button) {
        // Update active state
        document.querySelectorAll('.filter-btn').forEach(btn => 
            btn.classList.remove('active'));
        button.classList.add('active');

        // Filter templates
        const filter = button.dataset.filter;
        this.filterTemplates(filter);
    }

    filterTemplates(filter) {
        const templateCards = document.querySelectorAll('.template-card');
        
        templateCards.forEach(card => {
            const eventType = card.dataset.eventType;
            if (filter === 'all' || eventType === filter) {
                card.style.display = 'block';
                card.style.animation = 'slideInUp 0.6s ease forwards';
            } else {
                card.style.display = 'none';
            }
        });
    }

    renderTemplates() {
        const container = document.querySelector('.templates-grid');
        if (!container) return;

        if (this.templates.length === 0) {
            container.innerHTML = `
                <div class="templates-empty">
                    <h3>No Templates Available</h3>
                    <p>We're working on adding more templates for ${this.formatEventType(this.currentEventType)} events.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.templates.map((template, index) => `
            <div class="template-card" 
                 data-template-id="${template.id}" 
                 data-event-type="${template.event_type}"
                 style="animation-delay: ${index * 0.1}s">
                
                ${template.is_premium ? '<div class="premium-badge">Premium</div>' : ''}
                
                <div class="template-preview">
                    <img src="/static/images/template-previews/${template.preview_image}" 
                         alt="${template.name}" 
                         onerror="this.src='/static/images/template-default.jpg'">
                    <div class="template-overlay">
                        <button class="preview-btn" aria-label="Preview template">
                            <i class="fas fa-eye"></i> Preview
                        </button>
                    </div>
                </div>
                
                <div class="template-info">
                    <h3 class="template-name">${template.name}</h3>
                    <div class="template-type">${this.formatEventType(template.event_type)}</div>
                    
                    <div class="template-features">
                        <span class="feature-tag">Customizable</span>
                        <span class="feature-tag">High Quality</span>
                        ${template.is_premium ? '<span class="feature-tag">Premium</span>' : ''}
                    </div>
                    
                    <div class="template-actions">
                        <button class="select-template-btn">
                            <i class="fas fa-check"></i> Select Template
                        </button>
                    </div>
                </div>
            </div>
        `).join('');
    }

    createPreviewModal() {
        const modal = document.createElement('div');
        modal.className = 'preview-modal';
        modal.innerHTML = `
            <div class="preview-content">
                <div class="preview-header">
                    <h3>Template Preview</h3>
                    <button class="close-preview" aria-label="Close preview">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="preview-body">
                    <div class="template-loading">
                        <div class="loading-spinner"></div>
                        Loading preview...
                    </div>
                </div>
                <div class="preview-actions">
                    <button class="cancel-btn">Cancel</button>
                    <button class="use-template-btn">Use This Template</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        this.previewModal = modal;
    }

    async previewTemplate(templateId) {
        const template = this.templates.find(t => t.id === templateId);
        if (!template) return;

        this.selectedTemplate = template;
        this.previewModal.classList.add('active');
        
        // Update header
        this.previewModal.querySelector('.preview-header h3').textContent = 
            `Preview: ${template.name}`;

        const previewBody = this.previewModal.querySelector('.preview-body');
        previewBody.innerHTML = `
            <div class="template-loading">
                <div class="loading-spinner"></div>
                Loading preview...
            </div>
        `;

        try {
            // Get event data from session/localStorage
            const eventData = JSON.parse(localStorage.getItem('eventData') || '{}');
            
            const response = await fetch('/api/preview-template', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    template_id: templateId,
                    event_data: eventData
                })
            });

            if (response.ok) {
                const previewHtml = await response.text();
                previewBody.innerHTML = `
                    <div class="preview-invitation">
                        ${previewHtml}
                    </div>
                `;
            } else {
                throw new Error('Failed to generate preview');
            }
        } catch (error) {
            console.error('Error loading preview:', error);
            previewBody.innerHTML = `
                <div class="preview-error">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Unable to load preview. Please try again.</p>
                </div>
            `;
        }
    }

    closePreview() {
        if (this.previewModal) {
            this.previewModal.classList.remove('active');
            this.selectedTemplate = null;
        }
    }

    async selectTemplate(templateId) {
        const template = this.templates.find(t => t.id === templateId);
        if (!template) return;

        if (template.is_premium && !this.isPremiumUser()) {
            this.showPremiumPrompt(template);
            return;
        }

        await this.useTemplate(template);
    }

    async useSelectedTemplate() {
        if (this.selectedTemplate) {
            this.closePreview();
            await this.useTemplate(this.selectedTemplate);
        }
    }

    async useTemplate(template) {
        try {
            // Show loading state
            this.showLoading('Creating your invitation...');

            const eventData = JSON.parse(localStorage.getItem('eventData') || '{}');
            
            const response = await fetch('/api/create-invitation', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    template_id: template.id,
                    event_data: eventData
                })
            });

            if (response.ok) {
                const result = await response.json();
                localStorage.setItem('invitationId', result.invitation_id);
                localStorage.setItem('shareToken', result.share_token);
                
                // Redirect to preview page
                window.location.href = `/preview/${result.invitation_id}`;
            } else {
                throw new Error('Failed to create invitation');
            }
        } catch (error) {
            console.error('Error creating invitation:', error);
            this.showError('Failed to create invitation. Please try again.');
        } finally {
            this.hideLoading();
        }
    }

    showPremiumPrompt(template) {
        const modal = document.createElement('div');
        modal.className = 'preview-modal active';
        modal.innerHTML = `
            <div class="preview-content">
                <div class="preview-header">
                    <h3>Premium Template</h3>
                    <button class="close-preview" onclick="this.closest('.preview-modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="preview-body" style="text-align: center; padding: 40px;">
                    <i class="fas fa-crown" style="font-size: 3rem; color: #ffd700; margin-bottom: 20px;"></i>
                    <h3>Premium Template</h3>
                    <p>This is a premium template. Upgrade to access all premium features and templates.</p>
                    <div style="margin-top: 30px;">
                        <button class="use-template-btn" onclick="alert('Premium feature - Coming soon!')">
                            <i class="fas fa-crown"></i> Upgrade to Premium
                        </button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    isPremiumUser() {
        // Check if user has premium access
        return localStorage.getItem('isPremium') === 'true';
    }

    formatEventType(type) {
        const formats = {
            'wedding': 'Wedding',
            'birthday': 'Birthday',
            'anniversary': 'Anniversary',
            'babyshower': 'Baby Shower',
            'graduation': 'Graduation',
            'retirement': 'Retirement'
        };
        return formats[type] || type.charAt(0).toUpperCase() + type.slice(1);
    }

    showLoading(message = 'Loading...') {
        let loader = document.querySelector('.global-loader');
        if (!loader) {
            loader = document.createElement('div');
            loader.className = 'global-loader';
            loader.innerHTML = `
                <div class="loader-content">
                    <div class="loading-spinner"></div>
                    <p class="loader-message">${message}</p>
                </div>
            `;
            document.body.appendChild(loader);
        } else {
            loader.querySelector('.loader-message').textContent = message;
        }
        loader.style.display = 'flex';
    }

    hideLoading() {
        const loader = document.querySelector('.global-loader');
        if (loader) {
            loader.style.display = 'none';
        }
    }

    showError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-toast';
        errorDiv.innerHTML = `
            <i class="fas fa-exclamation-circle"></i>
            <span>${message}</span>
            <button onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        document.body.appendChild(errorDiv);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.remove();
            }
        }, 5000);
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new TemplateManager();
});

// Add global styles for loading and error states
const styles = `
    .global-loader {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.8);
        display: none;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        backdrop-filter: blur(5px);
    }

    .loader-content {
        background: white;
        padding: 40px;
        border-radius: 15px;
        text-align: center;
        box-shadow: 0 20px 40px rgba(0,0,0,0.3);
    }

    .loader-message {
        margin-top: 20px;
        font-size: 1.1rem;
        color: #333;
    }

    .error-toast {
        position: fixed;
        top: 20px;
        right: 20px;
        background: #ff4757;
        color: white;
        padding: 15px 20px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        gap: 10px;
        box-shadow: 0 10px 25px rgba(255,71,87,0.3);
        z-index: 10000;
        animation: slideInRight 0.4s ease;
        max-width: 400px;
    }

    .error-toast button {
        background: none;
        border: none;
        color: white;
        cursor: pointer;
        padding: 5px;
        border-radius: 50%;
        transition: background-color 0.3s ease;
    }

    .error-toast button:hover {
        background: rgba(255,255,255,0.2);
    }

    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }

    .preview-error {
        text-align: center;
        padding: 40px;
        color: #666;
    }

    .preview-error i {
        font-size: 3rem;
        color: #ff4757;
        margin-bottom: 20px;
    }

    .preview-error p {
        font-size: 1.1rem;
    }
`;

// Inject styles
const styleSheet = document.createElement('style');
styleSheet.textContent = styles;
document.head.appendChild(styleSheet);