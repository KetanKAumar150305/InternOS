// ============================================
// API URL - Automatically switches based on environment
// ============================================
const API_URL = window.location.hostname === 'localhost' 
    ? 'http://localhost:3000' 
    : 'https://internos-api.onrender.com';

// ============================================
// CHECK AUTHENTICATION
// ============================================
const token = localStorage.getItem('token');

if (!token) {
    window.location.href = 'login.html';
}

let internOSData = {
    applications: 0,
    OAs: 0,
    problemsSolved: 0,
    averageScore: 0
};

// ============================================
// FETCH USER DATA
// ============================================
async function fetchUserData() {
    try {
        const response = await fetch(`${API_URL}/api/auth/me`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = 'login.html';
            return;
        }
        
        const data = await response.json();
        
        if (data.success) {
            const user = data.user;
            internOSData = user.dashboardData;
            updateDashboard();
            console.log('✅ User data loaded:', user);
            
            // Update welcome message
            const welcomeHeader = document.querySelector('.dashboard-header h1');
            if (welcomeHeader) {
                welcomeHeader.textContent = `Good Evening, ${user.name} 👋`;
            }
        }
    } catch (error) {
        console.error('❌ Error fetching user:', error);
    }
}

// ============================================
// UPDATE DASHBOARD
// ============================================
function updateDashboard() {
    const applicationsCount = document.getElementById("applications-count");
    if (applicationsCount) applicationsCount.textContent = internOSData.applications;

    const oasCount = document.getElementById("oas-count");
    if (oasCount) oasCount.textContent = internOSData.OAs;

    const problemsCount = document.getElementById("problems-count");
    if (problemsCount) problemsCount.textContent = internOSData.problemsSolved;

    const averageScore = document.getElementById("average-score");
    if (averageScore) averageScore.textContent = internOSData.averageScore;
}

// ============================================
// UPDATE DATA IN DATABASE
// ============================================
async function updateDataInDatabase() {
    try {
        const response = await fetch(`${API_URL}/api/dashboard`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(internOSData)
        });
        
        const result = await response.json();
        console.log('✅ Data updated:', result);
        return result;
    } catch (error) {
        console.error('❌ Error updating:', error);
    }
}

// ============================================
// UPDATE DASHBOARD (User-specific)
// ============================================
async function updateUserDashboard() {
    try {
        const response = await fetch(`${API_URL}/api/auth/dashboard`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(internOSData)
        });
        
        const result = await response.json();
        console.log('✅ User dashboard updated:', result);
        return result;
    } catch (error) {
        console.error('❌ Error updating user dashboard:', error);
    }
}

// ============================================
// BUTTON CLICK HANDLER
// ============================================
const updateButton = document.getElementById("update-data-btn");

if (updateButton) {
    updateButton.addEventListener("click", async function() {
        // Update local data
        internOSData.applications = 150;
        internOSData.OAs = 35;
        internOSData.problemsSolved = 300;
        internOSData.averageScore = 78;
        
        // Update UI
        updateDashboard();
        console.log("📊 Data updated locally:", internOSData);
        
        // Save to database
        await updateDataInDatabase();
        await updateUserDashboard();
    });
}

// ============================================
// LOGOUT FUNCTION
// ============================================
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
}

// ============================================
// ADD LOGOUT BUTTON (if not already present)
// ============================================
function addLogoutButton() {
    // Check if logout button already exists
    if (document.getElementById('logout-btn')) {
        return;
    }
    
    const logoutBtn = document.createElement('button');
    logoutBtn.id = 'logout-btn';
    logoutBtn.textContent = 'Logout';
    logoutBtn.style.cssText = `
        position: fixed;
        top: 10px;
        right: 10px;
        padding: 10px 20px;
        background: #ff4444;
        color: white;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        z-index: 999;
        font-size: 14px;
    `;
    logoutBtn.addEventListener('click', logout);
    document.body.appendChild(logoutBtn);
}

// ============================================
// LOAD DATA
// ============================================
fetchUserData();
addLogoutButton();

console.log('✅ InternOS frontend loaded successfully!');
console.log(`🔗 API URL: ${API_URL}`);

// ============================================
// SIDEBAR NAVIGATION
// ============================================

// Get all nav links
const navLinks = document.querySelectorAll('.nav-link');
const pageContents = document.querySelectorAll('.page-content');

// Add click event to each nav link
navLinks.forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        
        // Remove active class from all links
        navLinks.forEach(l => l.classList.remove('active'));
        
        // Add active class to clicked link
        this.classList.add('active');
        
        // Get the page to show
        const pageId = this.dataset.page;
        
        // Hide all pages
        pageContents.forEach(p => p.classList.remove('active'));
        
        // Show the selected page
        const targetPage = document.getElementById(`page-${pageId}`);
        if (targetPage) {
            targetPage.classList.add('active');
        }
        
        console.log(`📄 Navigated to: ${pageId}`);
    });
});

// ============================================
// ADD APPLICATION FUNCTIONALITY
// ============================================

// Add application button
const addAppBtn = document.getElementById('add-application-btn');

if (addAppBtn) {
    addAppBtn.addEventListener('click', async function() {
        const company = prompt('Enter company name:');
        if (!company) return;
        
        const position = prompt('Enter position:');
        if (!position) return;
        
        const status = prompt('Enter status (Applied/OA/Interview/Offer/Rejected):') || 'Applied';
        
        try {
            const response = await fetch(`${API_URL}/api/applications`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ company, position, status })
            });
            
            const data = await response.json();
            
            if (data.success) {
                alert('✅ Application added successfully!');
                loadApplications(); // Refresh the list
            } else {
                alert('❌ Failed to add application: ' + data.message);
            }
        } catch (error) {
            console.error('Error adding application:', error);
            alert('❌ Error adding application');
        }
    });
}

// ============================================
// LOAD APPLICATIONS
// ============================================

async function loadApplications() {
    try {
        const response = await fetch(`${API_URL}/api/applications`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        const data = await response.json();
        const list = document.getElementById('applications-list');
        
        if (!list) return;
        
        if (data.success && data.applications && data.applications.length > 0) {
            list.innerHTML = data.applications.map(app => `
                <div class="application-item">
                    <h4>${app.company} - ${app.position}</h4>
                    <p>Status: <span class="status ${app.status.toLowerCase()}">${app.status}</span></p>
                    <p>Applied: ${new Date(app.appliedDate).toLocaleDateString()}</p>
                    ${app.notes ? `<p>Notes: ${app.notes}</p>` : ''}
                </div>
            `).join('');
        } else {
            list.innerHTML = '<p>No applications yet. Add your first application!</p>';
        }
    } catch (error) {
        console.error('Error loading applications:', error);
    }
}

// Load applications when the page loads
if (document.getElementById('applications-list')) {
    loadApplications();
}

console.log('✅ Sidebar navigation loaded!');