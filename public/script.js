/**
 * MAIN SITE SCRIPT (Production)
 * Canonical file served from /public/script.js
 * Organizes all client-side functionality with clear separation of concerns
 */

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Validates email format
 * @param {string} email - Email address to validate
 * @returns {boolean} - True if valid email format
 */
function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Shows notification toast
 * @param {string} message - Notification message
 * @param {string} type - 'success' or 'error'
 */
function showNotification(message, type = 'success') {
  // Remove existing notification
  const existingNotification = document.querySelector('.notification');
  if (existingNotification) existingNotification.remove();

  // Create notification
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: ${type === 'success' ? '#4CAF50' : '#f44336'};
    color: white;
    padding: 1rem 1.5rem;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    z-index: 10000;
    animation: slideInRight 0.3s ease-out;
    font-weight: 500;
    max-width: 300px;
  `;

  // Add animations if not already present
  if (!document.querySelector('#notification-styles')) {
    const style = document.createElement('style');
    style.id = 'notification-styles';
    style.textContent = `
      @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
      @keyframes slideOutRight {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }

  document.body.appendChild(notification);

  // Auto dismiss
  setTimeout(() => {
    notification.style.animation = 'slideOutRight 0.3s ease-out';
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

/**
 * Placeholder image generator (stub for future implementation)
 */
function initImagePlaceholders() {
  // TODO: Add image placeholder logic if needed
  // Currently a stub for future image optimization
}

// ============================================
// NAVIGATION & DROPDOWN
// ============================================

/**
 * Toggle user profile dropdown menu
 */
window.toggleDropdown = function(event) {
  if (event && event.stopPropagation) event.stopPropagation();
  const menu = document.getElementById('dropdown-menu');
  if (!menu) return;
  const isOpen = menu.classList.contains('show') || menu.classList.contains('active');
  menu.classList.toggle('show', !isOpen);
  menu.classList.toggle('active', !isOpen);
};

/**
 * Close dropdown when clicking outside
 */
document.addEventListener('click', function(event) {
  const menu = document.getElementById('dropdown-menu');
  const profileEl = document.querySelector('.user-profile');
  if (!menu) return;
  if (!profileEl || !profileEl.contains(event.target)) {
    menu.classList.remove('show');
    menu.classList.remove('active');
  }
});

/**
 * Smooth scroll for anchor links
 */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

/**
 * Mobile menu toggle
 */
function initMobileMenu() {
  const hamburgerMenu = document.querySelector('.hamburger-menu');
  const navRight = document.querySelector('.nav-right');
  if (hamburgerMenu && navRight) {
    hamburgerMenu.addEventListener('click', function () {
      navRight.classList.toggle('mobile-menu-active');
      hamburgerMenu.classList.toggle('active');
    });
  }
}

/**
 * Login button redirect
 */
function initLoginRedirect() {
  const loginBtn = document.querySelector('.login-btn');
  if (loginBtn) loginBtn.addEventListener('click', () => window.location.href = '/login');
}

// ============================================
// SEARCH FUNCTIONALITY
// ============================================

/**
 * Creates search overlay modal
 */
function createSearchOverlay() {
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

  if (!document.querySelector('#search-overlay-styles')) {
    const style = document.createElement('style');
    style.id = 'search-overlay-styles';
    style.textContent = `
      .search-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0, 0, 0, 0.7); z-index: 10000; display: flex; align-items: flex-start; justify-content: center; padding-top: 100px; }
      .search-modal { background: white; border-radius: 12px; width: 90%; max-width: 600px; padding: 2rem; box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2); }
      .search-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; }
      .close-search { background: none; border: none; font-size: 2rem; cursor: pointer; color: var(--text-light); }
      .search-input-container { display: flex; gap: 0.5rem; margin-bottom: 1rem; }
      .search-input { flex: 1; padding: 0.75rem 1rem; border: 2px solid var(--border-color); border-radius: 8px; font-size: 1rem; }
      .search-submit { padding: 0.75rem 1.5rem; background: var(--gradient-red-orange-yellow); border: none; border-radius: 8px; color: white; cursor: pointer; }
    `;
    document.head.appendChild(style);
  }
  document.body.appendChild(searchOverlay);
  return searchOverlay;
}

/**
 * Initialize search functionality
 */
function initSearchFunctionality() {
  const searchBtns = document.querySelectorAll('.icon-btn[aria-label="Search"]');
  searchBtns.forEach(searchBtn => {
    searchBtn.addEventListener('click', function () {
      const overlay = createSearchOverlay();
      const input = overlay.querySelector('.search-input');
      const submit = overlay.querySelector('.search-submit');
      const resultsEl = overlay.querySelector('.search-results');
      input.focus();

      overlay.querySelector('.close-search').addEventListener('click', () => overlay.remove());
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.remove();
      });

      // Close on Escape key
      const closeOnEscape = (e) => {
        if (e.key === 'Escape') {
          overlay.remove();
          document.removeEventListener('keydown', closeOnEscape);
        }
      };
      document.addEventListener('keydown', closeOnEscape);

      // Perform search
      const performSearch = () => {
        const query = input.value.toLowerCase().trim();
        const results = [];

        if (query) {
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
          resultsEl.innerHTML = results.map(r =>
            `<div class="search-result-item"><h4>${r.name}</h4><p>${r.role}</p></div>`
          ).join('');

          resultsEl.querySelectorAll('.search-result-item').forEach((item, index) => {
            item.style.cursor = 'pointer';
            item.addEventListener('click', () => {
              results[index].element.scrollIntoView({ behavior: 'smooth', block: 'center' });
              overlay.remove();
              results[index].element.style.boxShadow = '0 0 0 3px var(--primary-orange)';
              setTimeout(() => {
                results[index].element.style.boxShadow = '';
              }, 2000);
            });
          });
        } else if (query) {
          resultsEl.innerHTML = '<p style="text-align:center;color:var(--text-light);">Tidak ada hasil ditemukan.</p>';
        } else {
          resultsEl.innerHTML = '';
        }
      };

      submit.addEventListener('click', performSearch);
      input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performSearch();
      });
    });
  });
}

// ============================================
// PROFILE CARDS
// ============================================

/**
 * Initialize profile card interactions
 */
function initProfileCards() {
  const profileCards = document.querySelectorAll('.profile-card');
  profileCards.forEach(card => {
    // Card click animation
    card.addEventListener('click', function () {
      const name = this.querySelector('.profile-name').textContent;
      const role = this.querySelector('.profile-role').textContent;
      console.log(`Clicked on ${name} - ${role}`);
      this.style.transform = 'scale(0.98)';
      setTimeout(() => {
        this.style.transform = '';
      }, 150);
    });

    // Social icon hover effects
    const socialIcons = card.querySelectorAll('.social-icon');
    socialIcons.forEach(icon => {
      icon.addEventListener('mouseenter', function () {
        this.style.transform = 'scale(1.15) rotate(5deg)';
      });
      icon.addEventListener('mouseleave', function () {
        this.style.transform = 'scale(1) rotate(0deg)';
      });
    });
  });
}

/**
 * Intersection Observer animations for cards
 */
function initIntersectionAnimations() {
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };
  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
      }
    });
  }, observerOptions);

  document.querySelectorAll('.profile-card').forEach(card => {
    card.style.opacity = '0';
    card.style.transform = 'translateY(20px)';
    card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(card);
  });
}

// ============================================
// FORMS
// ============================================

/**
 * Initialize newsletter subscribe form
 */
function initSubscribeForm() {
  const subscribeForm = document.getElementById('subscribeForm');
  if (subscribeForm) {
    subscribeForm.addEventListener('submit', function(e) {
      e.preventDefault();
      const emailInput = this.querySelector('input[type="email"]');
      const email = emailInput.value.trim();

      if (validateEmail(email)) {
        console.log('Subscribing email:', email);
        showNotification('Terima kasih! Email Anda telah berhasil didaftarkan.', 'success');
        emailInput.value = '';
      } else {
        showNotification('Mohon masukkan email yang valid.', 'error');
      }
    });
  }
}

/**
 * Initialize donation form
 */
function initDonationForm() {
  const donationForm = document.getElementById('donationForm');
  if (!donationForm) return;

  donationForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const fullname = this.querySelector('#fullname')?.value.trim();
    const email = this.querySelector('#email')?.value.trim();
    const amount = parseFloat(this.querySelector('#amount')?.value || 0);
    const purpose = this.querySelector('#purpose')?.value || 'umum';
    const message = this.querySelector('#message')?.value.trim();

    // Validation
    if (!fullname) {
      showNotification('Nama lengkap harus diisi', 'error');
      return;
    }
    if (!validateEmail(email)) {
      showNotification('Email tidak valid', 'error');
      return;
    }
    if (!amount || amount <= 0 || !isFinite(amount)) {
      showNotification('Masukkan nominal donasi yang valid', 'error');
      return;
    }

    // Submit donation
    const payload = { fullname, email, amount, purpose, message };
    const submitBtn = donationForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;

    fetch('/donasi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(response => response.json())
      .then(json => {
        if (json && json.success) {
          showNotification(json.message || 'Terima kasih atas donasi Anda!', 'success');
          donationForm.reset();

          // Redirect to WhatsApp after success
          setTimeout(() => {
            const phone = '6285330745126';
            const msg = `Halo, saya ${fullname} ingin berdonasi sebesar Rp ${Number(amount).toLocaleString('id-ID')}, tujuan: ${purpose}. ${message ? 'Pesan: ' + message : ''}`;
            const waUrl = `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
            window.location.href = waUrl;
          }, 1200);
        } else {
          showNotification(json.message || 'Terjadi masalah saat memproses donasi', 'error');
        }
      })
      .catch(err => {
        console.error('Donation submit error', err);
        showNotification('Gagal mengirim donasi. Silakan coba lagi.', 'error');
      })
      .finally(() => {
        if (submitBtn) submitBtn.disabled = false;
      });
  });
}

// ============================================
// INITIALIZATION
// ============================================

/**
 * Initialize all components on page load
 */
document.addEventListener('DOMContentLoaded', function () {
  initSmoothScroll();
  initMobileMenu();
  initProfileCards();
  initSearchFunctionality();
  initLoginRedirect();
  initSubscribeForm();
  initDonationForm();
  initIntersectionAnimations();
  initImagePlaceholders();
});

console.log('✓ public/script.js loaded successfully');

