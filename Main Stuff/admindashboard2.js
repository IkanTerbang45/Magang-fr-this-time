function toggleDropdown(event) {
    event.stopPropagation(); // FIX: cegah close saat klik avatar/username

    const dropdown = document.getElementById('dropdown-menu');
    dropdown.classList.toggle('active');
}

// Close dropdown when clicking outside
document.addEventListener('click', function(event) {
    const userProfile = document.querySelector('.user-profile');
    const dropdown = document.getElementById('dropdown-menu');

    // If clicking outside user profile, close dropdown
    if (!userProfile.contains(event.target)) {
        dropdown.classList.remove('active');
    }
});

// Prevent click inside dropdown from closing it
document.getElementById('dropdown-menu').addEventListener('click', function(event) {
    event.stopPropagation();
});

// Show section
function showSection(sectionId) {
    document.querySelectorAll('.dashboard-section').forEach(section => {
        section.classList.remove('active');
    });

    document.querySelectorAll('.sidebar-item').forEach(item => {
        item.classList.remove('active');
    });

    document.getElementById(sectionId).classList.add('active');

    event.target.closest('.sidebar-item').classList.add('active');
    
    return false;
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    console.log('Dashboard loaded');
});
