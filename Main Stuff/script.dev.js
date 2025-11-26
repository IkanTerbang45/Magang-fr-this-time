// Development copy: DO NOT serve directly. Use the public/script.js for production.
// This file is a dev build and can be used as a working source. The public script is the canonical production file.
// --- Copied from script.js ---
// ============================================
// SMOOTH SCROLLING FOR ANCHOR LINKS
// ============================================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});

function initMobileMenu() { console.log('Mobile menu ready (dev)'); }

// Dev search placeholder
document.querySelectorAll('.icon-btn[aria-label="Search"]').forEach(btn => {
    btn.addEventListener('click', function() { alert('Dev search - not for production'); });
});

// login placeholder
document.querySelectorAll('.icon-btn[aria-label="Login"]').forEach(btn => {
    btn.addEventListener('click', function() { alert('Dev login - not for production'); });
});

// Intersection observer for dev
const observerOptions = { threshold: 0.1, rootMargin: '0px 0px -50px 0px' };
const observer = new IntersectionObserver(function(entries) { entries.forEach(entry => { if (entry.isIntersecting) { entry.target.style.opacity = '1'; entry.target.style.transform = 'translateY(0)'; } }); }, observerOptions);

document.addEventListener('DOMContentLoaded', function() {
    const animatedElements = document.querySelectorAll('.stat-card, .news-card, .team-member, .video-card');
    animatedElements.forEach(el => { el.style.opacity = '0'; el.style.transform = 'translateY(20px)'; el.style.transition = 'opacity 0.6s, transform 0.6s'; observer.observe(el); });
});

document.addEventListener('DOMContentLoaded', function() { initMobileMenu(); console.log('Dev script loaded'); });
