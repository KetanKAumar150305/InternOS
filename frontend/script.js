let internOSData = {
    applications: 0,
    OAs: 0,
    problemsSolved: 0,
    averageScore: 0
};

async function fetchDashboardData() {
    try {
        const response = await fetch('http://localhost:3000/api/dashboard');
        const data = await response.json();
        internOSData = data;
        updateDashboard();
        console.log('✅ Data from database:', internOSData);
    } catch (error) {
        console.error('❌ Error fetching:', error);
    }
}

function updateDashboard() {
    document.getElementById("applications-count").textContent = internOSData.applications;
    document.getElementById("oas-count").textContent = internOSData.OAs;
    document.getElementById("problems-count").textContent = internOSData.problemsSolved;
    document.getElementById("average-score").textContent = internOSData.averageScore;
}

// Get the button
const updateButton = document.getElementById("update-data-btn");

// Add click event
updateButton.addEventListener("click", function() {
    console.log("🔘 Button clicked!");
    
    // Update data
    internOSData.applications = 150;
    internOSData.OAs = 35;
    internOSData.problemsSolved = 300;
    internOSData.averageScore = 78;
    
    // Update UI
    updateDashboard();
    console.log("📊 Data updated locally:", internOSData);
    
    // Send to server
    fetch('http://localhost:3000/api/dashboard', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(internOSData)
    })
    .then(response => {
        console.log("📥 Response status:", response.status);
        return response.json();
    })
    .then(data => {
        console.log("✅ Server response:", data);
        if (data.success) {
            alert("✅ Data saved to MongoDB successfully!");
        }
    })
    .catch(error => {
        console.error("❌ Error:", error);
        alert("❌ Failed to save data!");
    });
});

// Load data when page loads
fetchDashboardData();