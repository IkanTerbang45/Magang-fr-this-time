/**
 * DASHBOARD ADMIN SCRIPT
 * Handles dashboard-specific functionality
 * Note: Dropdown handling is centralized in public/script.js
 */

// ============================================
// SIDEBAR SECTION SWITCHING
// ============================================

/**
 * Switch active dashboard section
 * @param {string} sectionId - ID of section to activate
 * @param {Event} event - Click event object
 * @returns {boolean} - False to prevent navigation
 */
window.showSection = function(sectionId, event) {
  // Hide all sections
  document.querySelectorAll('.dashboard-section').forEach(section => {
    section.classList.remove('active');
  });

  // Remove active state from all sidebar items
  document.querySelectorAll('.sidebar-item').forEach(item => {
    item.classList.remove('active');
  });

  // Activate selected section
  const targetSection = document.getElementById(sectionId);
  if (targetSection) {
    targetSection.classList.add('active');
  }

  // Highlight sidebar item
  if (event) {
    const el = event.target.closest('.sidebar-item');
    if (el) {
      el.classList.add('active');
    }
  }

  return false;
};

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', function() {
  console.log('✓ Dashboard admin script loaded');
});
