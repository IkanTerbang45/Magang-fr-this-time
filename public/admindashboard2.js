// Dropdown toggle (GLOBAL)
window.toggleDropdown = function(event) {
    event.stopPropagation();

    const menu = document.getElementById('dropdown-menu');
    if (menu) menu.classList.toggle('show');
};

// Close dropdown when clicking outside
document.addEventListener('click', function(event) {
    const userProfile = document.querySelector('.user-profile');
    const dropdown = document.getElementById('dropdown-menu');
    if (!userProfile || !dropdown) return;
    if (!userProfile.contains(event.target)) {
        dropdown.classList.remove('show');
    }
});

// Prevent dropdown from closing when clicked inside
document.addEventListener('DOMContentLoaded', function(){
    const dropdownMenu = document.getElementById('dropdown-menu');
    if (dropdownMenu) {
        dropdownMenu.addEventListener('click', function(event) {
            event.stopPropagation();
        });
    }
});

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
