// ============================================
// DEVELOPMENT SCRIPT (Main Stuff/script.js)
// NOTE: This file is for development only. The public one at `public/script.js` is used in production.
// ============================================
// SMOOTH SCROLLING FOR ANCHOR LINKS
// ============================================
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

// ============================================
// MOBILE MENU TOGGLE (if needed in future)
// ============================================
// This can be expanded if you want to add a mobile hamburger menu
function initMobileMenu() {
    // Future implementation for mobile menu
    console.log('Mobile menu ready');
}

// ============================================
// SEARCH FUNCTIONALITY (placeholder)
// ============================================
document.querySelectorAll('.icon-btn[aria-label="Search"]').forEach(btn => {
    btn.addEventListener('click', function() {
        // Future implementation for search functionality
        alert('Fitur pencarian akan segera tersedia!');
    });
});

// ============================================
// LOGIN FUNCTIONALITY (placeholder)
// ============================================
document.querySelectorAll('.icon-btn[aria-label="Login"]').forEach(btn => {
    btn.addEventListener('click', function() {
        // Future implementation for login functionality
        alert('Halaman login akan segera tersedia!');
    });
});

// ============================================
// ANIMATION ON SCROLL (optional enhancement)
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

// Apply animation to cards and sections
document.addEventListener('DOMContentLoaded', function() {
    const animatedElements = document.querySelectorAll('.stat-card, .news-card, .team-member, .video-card');
    
    animatedElements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });
});

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    initMobileMenu();
    console.log('Website loaded successfully!');
});

