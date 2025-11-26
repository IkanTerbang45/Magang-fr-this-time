function toggleDropdown() {
    const dropdown = document.getElementById('dropdown-menu');
    dropdown.classList.toggle('active');
}

// Close dropdown when clicking outside
document.addEventListener('click', function(event) {
    const userProfile = document.querySelector('.user-profile');
    const dropdown = document.getElementById('dropdown-menu');
    
    if (userProfile && !userProfile.contains(event.target)) {
        dropdown.classList.remove('active');
    }
});

// Show section
function showSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.dashboard-section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Remove active from all sidebar items
    document.querySelectorAll('.sidebar-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Show selected section
    document.getElementById(sectionId).classList.add('active');
    
    // Add active to clicked sidebar item
    event.target.closest('.sidebar-item').classList.add('active');
    
    return false;
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    console.log('Dashboard loaded');
});