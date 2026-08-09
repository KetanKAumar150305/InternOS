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
            internOSData = user.dashboardData || { applications: 0, OAs: 0, problemsSolved: 0, averageScore: 0 };
            updateDashboard();
            console.log('✅ User data loaded:', user);
            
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
// UPDATE USER DASHBOARD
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
// UPDATE DATA BUTTON
// ============================================
const updateButton = document.getElementById("update-data-btn");

if (updateButton) {
    updateButton.addEventListener("click", async function() {
        internOSData.applications = 150;
        internOSData.OAs = 35;
        internOSData.problemsSolved = 300;
        internOSData.averageScore = 78;
        
        updateDashboard();
        console.log("📊 Data updated locally:", internOSData);
        
        await updateDataInDatabase();
        await updateUserDashboard();
    });
}

// ============================================
// SIDEBAR NAVIGATION - FIXED
// ============================================

// Get all nav links and pages
const navLinks = document.querySelectorAll('.nav-link');
const pageContents = document.querySelectorAll('.page-content');

// Function to switch pages
function switchPage(pageId) {
    // Remove active class from all links
    navLinks.forEach(link => link.classList.remove('active'));
    
    // Add active class to the clicked link
    const activeLink = document.querySelector(`.nav-link[data-page="${pageId}"]`);
    if (activeLink) activeLink.classList.add('active');
    
    // Hide all pages
    pageContents.forEach(page => page.classList.remove('active'));
    
    // Show the selected page
    const targetPage = document.getElementById(`page-${pageId}`);
    if (targetPage) {
        targetPage.classList.add('active');
        console.log(`📄 Navigated to: ${pageId}`);
    }
}

// Add click event to each nav link
navLinks.forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        const pageId = this.dataset.page;
        if (pageId) {
            switchPage(pageId);
        }
    });
});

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

// ============================================
// ADD APPLICATION
// ============================================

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
                loadApplications();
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
// ADD OA
// ============================================

const addOaBtn = document.getElementById('add-oa-btn');

if (addOaBtn) {
    addOaBtn.addEventListener('click', function() {
        const oaName = prompt('Enter OA name:');
        if (!oaName) return;
        
        const date = prompt('Enter date (YYYY-MM-DD):');
        if (!date) return;
        
        const list = document.getElementById('oas-list');
        if (list) {
            const item = document.createElement('div');
            item.className = 'application-item';
            item.innerHTML = `
                <h4>${oaName}</h4>
                <p>Date: ${date}</p>
                <p>Status: <span class="status applied">Scheduled</span></p>
            `;
            list.appendChild(item);
            // Remove the "No OAs" message if it exists
            const noOaMsg = list.querySelector('p');
            if (noOaMsg && !noOaMsg.querySelector('h4')) {
                noOaMsg.remove();
            }
        }
        alert('✅ OA added successfully!');
    });
}

// ============================================
// ADD DSA PROBLEM
// ============================================

const addDsaBtn = document.getElementById('add-dsa-btn');

if (addDsaBtn) {
    addDsaBtn.addEventListener('click', function() {
        const problemName = prompt('Enter problem name:');
        if (!problemName) return;
        
        const platform = prompt('Enter platform (LeetCode/HackerRank/CodeChef):') || 'LeetCode';
        
        const list = document.getElementById('dsa-list');
        if (list) {
            const item = document.createElement('div');
            item.className = 'application-item';
            item.innerHTML = `
                <h4>${problemName}</h4>
                <p>Platform: ${platform}</p>
                <p>Status: <span class="status applied">Not Started</span></p>
            `;
            list.appendChild(item);
            const noDsaMsg = list.querySelector('p');
            if (noDsaMsg && !noDsaMsg.querySelector('h4')) {
                noDsaMsg.remove();
            }
        }
        alert('✅ DSA problem added successfully!');
    });
}

// ============================================
// ADD INTERVIEW
// ============================================

const addInterviewBtn = document.getElementById('add-interview-btn');

if (addInterviewBtn) {
    addInterviewBtn.addEventListener('click', function() {
        const company = prompt('Enter company name:');
        if (!company) return;
        
        const date = prompt('Enter interview date (YYYY-MM-DD):');
        if (!date) return;
        
        const type = prompt('Enter interview type (Phone/Screen/Technical/Onsite):') || 'Technical';
        
        const list = document.getElementById('interviews-list');
        if (list) {
            const item = document.createElement('div');
            item.className = 'application-item';
            item.innerHTML = `
                <h4>${company}</h4>
                <p>Date: ${date}</p>
                <p>Type: ${type}</p>
                <p>Status: <span class="status interview">Scheduled</span></p>
            `;
            list.appendChild(item);
            const noInterviewMsg = list.querySelector('p');
            if (noInterviewMsg && !noInterviewMsg.querySelector('h4')) {
                noInterviewMsg.remove();
            }
        }
        alert('✅ Interview added successfully!');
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
// ADD LOGOUT BUTTON
// ============================================
function addLogoutButton() {
    if (document.getElementById('logout-btn')) return;
    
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
// LOAD DATA ON START
// ============================================
fetchUserData();
addLogoutButton();
loadApplications();

console.log('✅ InternOS frontend loaded successfully!');
console.log(`🔗 API URL: ${API_URL}`);
console.log(`👤 User logged in: ${localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')).name : 'Unknown'}`);

// ========== SIDEBAR NAVIGATION ==========
document.addEventListener('DOMContentLoaded', function() {
    const links = document.querySelectorAll('.nav-link');
    const pages = document.querySelectorAll('.page-content');

    links.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();

            // Remove active class from all links and pages
            links.forEach(l => l.classList.remove('active'));
            pages.forEach(p => p.classList.remove('active'));

            // Activate clicked link
            this.classList.add('active');

            // Show corresponding page
            const pageId = this.dataset.page;
            const target = document.getElementById('page-' + pageId);
            if (target) target.classList.add('active');
        });
    });
});