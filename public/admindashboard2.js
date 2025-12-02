// Dashboard-specific behaviors only (dropdown handling moved to /script.js)

// Sidebar section switching (GLOBAL)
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
    if (targetSection) targetSection.classList.add('active');

    // Highlight sidebar item
    if (event) {
        const el = event.target.closest('.sidebar-item');
        if (el) el.classList.add('active');
    }

    return false;
};

// Debug
document.addEventListener('DOMContentLoaded', function() {
    console.log('Dashboard dev script loaded');
});
