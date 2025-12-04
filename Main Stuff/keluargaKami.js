// ============================================
// DEVELOPMENT SCRIPT (Main Stuff/keluargaKami.js)
// NOTE: This file is for development only. The public one at `public/script.js` is used in production and contains merged, production-ready functionality.
// ============================================

document.addEventListener('DOMContentLoaded', function() {
    initKeluargaKami();
});

function initKeluargaKami() {
    initMobileMenu();
    initProfileCards();
    initSubscribeForm();
    initSmoothScroll();
    initSearchFunctionality();
    initLoginRedirect();
}

// ============================================
// MOBILE MENU TOGGLE
// ============================================
function initMobileMenu() {
    const hamburgerMenu = document.querySelector('.hamburger-menu');
    const navRight = document.querySelector('.nav-right');
    
    if (hamburgerMenu && navRight) {
        hamburgerMenu.addEventListener('click', function() {
            navRight.classList.toggle('mobile-menu-active');
            hamburgerMenu.classList.toggle('active');
        });
    }
}

// ============================================
// PROFILE CARDS INTERACTION
// ============================================
function initProfileCards() {
    const profileCards = document.querySelectorAll('.profile-card');
    
    profileCards.forEach(card => {
        // Add click event for card interaction
        card.addEventListener('click', function() {
            const name = this.querySelector('.profile-name').textContent;
            const role = this.querySelector('.profile-role').textContent;
            
            // You can add a modal or navigation here
            console.log(`Clicked on ${name} - ${role}`);
            
            // Add a subtle animation on click
            this.style.transform = 'scale(0.98)';
            setTimeout(() => {
                this.style.transform = '';
            }, 150);
        });

        // Add hover effect for social icons
        const socialIcons = card.querySelectorAll('.social-icon');
        socialIcons.forEach(icon => {
            icon.addEventListener('mouseenter', function() {
                this.style.transform = 'scale(1.15) rotate(5deg)';
            });
            
            icon.addEventListener('mouseleave', function() {
                this.style.transform = 'scale(1) rotate(0deg)';
            });
        });
    });
}

// ============================================
// SUBSCRIBE FORM HANDLING
// ============================================
function initSubscribeForm() {
    const subscribeForm = document.getElementById('subscribeForm');
    
    if (subscribeForm) {
        subscribeForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const emailInput = this.querySelector('input[type="email"]');
            const email = emailInput.value.trim();
            
            if (validateEmail(email)) {
                // Here you would typically send the email to your server
                console.log('Subscribing email:', email);
                
                // Show success message
                showNotification('Terima kasih! Email Anda telah berhasil didaftarkan.', 'success');
                
                // Reset form
                emailInput.value = '';
            } else {
                showNotification('Mohon masukkan email yang valid.', 'error');
            }
        });
    }
}

// ============================================
// EMAIL VALIDATION
// ============================================
function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// ============================================
// NOTIFICATION SYSTEM
// ============================================
function showNotification(message, type = 'success') {
    // Remove existing notification if any
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#4CAF50' : '#f44336'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        z-index: 10000;
        animation: slideInRight 0.3s ease-out;
        font-weight: 500;
        max-width: 300px;
    `;
    
    // Add animation keyframes if not already added
    if (!document.querySelector('#notification-styles')) {
        const style = document.createElement('style');
        style.id = 'notification-styles';
        style.textContent = `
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
            @keyframes slideOutRight {
                from {
                    transform: translateX(0);
                    opacity: 1;
                }
                to {
                    transform: translateX(100%);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(notification);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);
}

// ============================================
// SMOOTH SCROLL
// ============================================
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// ============================================
// SEARCH FUNCTIONALITY
// ============================================
function initSearchFunctionality() {
    const searchBtn = document.querySelector('.icon-btn[aria-label="Search"]');
    
    if (searchBtn) {
        searchBtn.addEventListener('click', function() {
            // Create search overlay
            const searchOverlay = document.createElement('div');
            searchOverlay.className = 'search-overlay';
            searchOverlay.innerHTML = `
                <div class="search-modal">
                    <div class="search-header">
                        <h3>Cari</h3>
                        <button class="close-search" aria-label="Close">×</button>
                    </div>
                    <div class="search-input-container">
                        <input type="text" class="search-input" placeholder="Cari nama, peran, atau kategori...">
                        <button class="search-submit" aria-label="Search">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                <circle cx="11" cy="11" r="8"></circle>
                                <path d="m21 21-4.35-4.35"></path>
                            </svg>
                        </button>
                    </div>
                    <div class="search-results"></div>
                </div>
            `;
            
            // Add styles
            if (!document.querySelector('#search-overlay-styles')) {
                const style = document.createElement('style');
                style.id = 'search-overlay-styles';
                style.textContent = `
                    .search-overlay {
                        position: fixed;
                        top: 0;
                        left: 0;
                        width: 100%;
                        height: 100%;
                        background: rgba(0, 0, 0, 0.7);
                        z-index: 10000;
                        display: flex;
                        align-items: flex-start;
                        justify-content: center;
                        padding-top: 100px;
                        animation: fadeIn 0.3s ease-out;
                    }
                    .search-modal {
                        background: white;
                        border-radius: 12px;
                        width: 90%;
                        max-width: 600px;
                        padding: 2rem;
                        box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
                    }
                    .search-header {
                        display: flex;
                        justify-content: space-between;
                        align-items: center;
                        margin-bottom: 1.5rem;
                    }
                    .search-header h3 {
                        font-size: 1.5rem;
                        color: var(--text-dark);
                    }
                    .close-search {
                        background: none;
                        border: none;
                        font-size: 2rem;
                        cursor: pointer;
                        color: var(--text-light);
                        transition: color 0.3s;
                    }
                    .close-search:hover {
                        color: var(--primary-orange);
                    }
                    .search-input-container {
                        display: flex;
                        gap: 0.5rem;
                        margin-bottom: 1rem;
                    }
                    .search-input {
                        flex: 1;
                        padding: 0.75rem 1rem;
                        border: 2px solid var(--border-color);
                        border-radius: 8px;
                        font-size: 1rem;
                    }
                    .search-input:focus {
                        outline: none;
                        border-color: var(--primary-orange);
                    }
                    .search-submit {
                        padding: 0.75rem 1.5rem;
                        background: var(--gradient-red-orange-yellow);
                        border: none;
                        border-radius: 8px;
                        color: white;
                        cursor: pointer;
                        transition: transform 0.3s;
                    }
                    .search-submit:hover {
                        transform: scale(1.05);
                    }
                    @keyframes fadeIn {
                        from { opacity: 0; }
                        to { opacity: 1; }
                    }
                `;
                document.head.appendChild(style);
            }
            
            document.body.appendChild(searchOverlay);
            
            // Focus on input
            const searchInput = searchOverlay.querySelector('.search-input');
            searchInput.focus();
            
            // Close on X click
            searchOverlay.querySelector('.close-search').addEventListener('click', () => {
                searchOverlay.remove();
            });
            
            // Close on overlay click
            searchOverlay.addEventListener('click', (e) => {
                if (e.target === searchOverlay) {
                    searchOverlay.remove();
                }
            });
            
            // Close on Escape key
            document.addEventListener('keydown', function closeOnEscape(e) {
                if (e.key === 'Escape') {
                    searchOverlay.remove();
                    document.removeEventListener('keydown', closeOnEscape);
                }
            });
            
            // Search functionality
            const searchSubmit = searchOverlay.querySelector('.search-submit');
            const searchResults = searchOverlay.querySelector('.search-results');
            
            function performSearch() {
                const query = searchInput.value.toLowerCase().trim();
                const results = [];
                
                if (query) {
                    // Search through profile cards
                    document.querySelectorAll('.profile-card').forEach(card => {
                        const name = card.querySelector('.profile-name').textContent.toLowerCase();
                        const role = card.querySelector('.profile-role').textContent.toLowerCase();
                        
                        if (name.includes(query) || role.includes(query)) {
                            results.push({
                                name: card.querySelector('.profile-name').textContent,
                                role: card.querySelector('.profile-role').textContent,
                                element: card
                            });
                        }
                    });
                }
                
                // Display results
                if (results.length > 0) {
                    searchResults.innerHTML = results.map(result => `
                        <div class="search-result-item">
                            <h4>${result.name}</h4>
                            <p>${result.role}</p>
                        </div>
                    `).join('');
                    
                    // Add click handlers
                    searchResults.querySelectorAll('.search-result-item').forEach((item, index) => {
                        item.style.cursor = 'pointer';
                        item.addEventListener('click', () => {
                            results[index].element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            searchOverlay.remove();
                            // Highlight the card briefly
                            results[index].element.style.boxShadow = '0 0 0 3px var(--primary-orange)';
                            setTimeout(() => {
                                results[index].element.style.boxShadow = '';
                            }, 2000);
                        });
                    });
                } else if (query) {
                    searchResults.innerHTML = '<p style="text-align: center; color: var(--text-light);">Tidak ada hasil ditemukan.</p>';
                } else {
                    searchResults.innerHTML = '';
                }
            }
            
            searchSubmit.addEventListener('click', performSearch);
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    performSearch();
                }
            });
        });
    }
}

// ============================================
// LOGIN REDIRECT
// ============================================
function initLoginRedirect() {
    const loginBtn = document.querySelector('.login-btn');
    
    if (loginBtn) {
        loginBtn.addEventListener('click', function() {
            window.location.href = '/login';
        });
    }
}

// ============================================
// INTERSECTION OBSERVER FOR ANIMATIONS
// ============================================
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver(function(entries) {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// Observe profile cards for scroll animations
document.querySelectorAll('.profile-card').forEach(card => {
    card.style.opacity = '0';
    card.style.transform = 'translateY(20px)';
    card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(card);
});

console.log('Keluarga Kami page loaded successfully!');


