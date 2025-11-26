// Dropdown toggle (GLOBAL)
window.toggleDropdown = function(event) {
    event.stopPropagation();

    const dropdown = document.getElementById('dropdown-menu');
    dropdown.classList.toggle('active');
};

// Close dropdown when clicking outside
document.addEventListener('click', function(event) {
    const userProfile = document.querySelector('.user-profile');
    const dropdown = document.getElementById('dropdown-menu');

    if (!userProfile.contains(event.target)) {
        dropdown.classList.remove('active');
    }
});

// Prevent dropdown from closing when clicked inside
document.getElementById('dropdown-menu').addEventListener('click', function(event) {
    event.stopPropagation();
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
    document.getElementById(sectionId).classList.add('active');

    // Highlight sidebar item
    if (event) {
        event.target.closest('.sidebar-item').classList.add('active');
    }

    return false;
};

// Debug
document.addEventListener('DOMContentLoaded', function() {
    console.log('Dashboard loaded successfully');
});
