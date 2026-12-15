/**
 * ADMIN DASHBOARD (Development Reference)
 * NOTE: This is a development reference. The canonical file is at /public/admindashboard2.js
 * For production, use the version in /public directory
 */

// ============================================
// DROPDOWN TOGGLE
// ============================================

window.toggleDropdown = function(event) {
  if (event && event.stopPropagation) event.stopPropagation();
  const menu = document.getElementById('dropdown-menu');
  if (!menu) return;
  menu.classList.toggle('show');
};

// Close dropdown when clicking outside
document.addEventListener('click', function(event) {
  const userProfile = document.querySelector('.user-profile');
  const dropdown = document.getElementById('dropdown-menu');

  if (dropdown && userProfile && !userProfile.contains(event.target)) {
    dropdown.classList.remove('show');
  }
});

// Prevent dropdown from closing when clicked inside
document.addEventListener('DOMContentLoaded', function() {
  const dropdown = document.getElementById('dropdown-menu');
  if (dropdown) {
    dropdown.addEventListener('click', function(event) {
      event.stopPropagation();
    });
  }
});

// ============================================
// SIDEBAR SECTION SWITCHING
// ============================================

window.showSection = function(sectionId, event) {
  // Hide all sections
  document.querySelectorAll('.dashboard-section').forEach(section => {
    section.classList.remove('active');
  });

  // Remove active from sidebar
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
    const item = event.target.closest('.sidebar-item');
    if (item) {
      item.classList.add('active');
    }
  }

  return false;
};

// ============================================
// INITIALIZATION
// ============================================

console.log('✓ Dashboard development reference loaded');
