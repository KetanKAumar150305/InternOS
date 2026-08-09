const express = require('express');
const cors = require('cors');
const connectDB = require('./db');
const DashboardData = require('./models/DashboardData');

// Import routes
const authRoutes = require('./routes/auth');
const applicationRoutes = require('./routes/applications');

const app = express();
const port = 3000;

console.log('🔧 Starting server...');

// MIDDLEWARE
app.use(cors());
app.use(express.json());
app.use(express.static('frontend'));

console.log('✅ Middleware loaded');

// CONNECT TO DATABASE
connectDB();

// ============================================
// ROUTES
// ============================================

// Auth routes
app.use('/api/auth', authRoutes);

// Application routes
app.use('/api/applications', applicationRoutes);

// Dashboard routes (public)
app.get('/api/dashboard', async (req, res) => {
    try {
        let data = await DashboardData.findOne().sort({ updatedAt: -1 });
        if (!data) {
            data = await DashboardData.create({
                applications: 125,
                OAs: 31,
                problemsSolved: 286,
                averageScore: 74
            });
        }
        res.json({
            applications: data.applications,
            OAs: data.OAs,
            problemsSolved: data.problemsSolved,
            averageScore: data.averageScore
        });
    } catch (error) {
        console.error('❌ GET Error:', error);
        res.status(500).json({ error: 'Failed to fetch data' });
    }
});

app.post('/api/dashboard', async (req, res) => {
    try {
        console.log('📥 POST Received:', req.body);
        const { applications, OAs, problemsSolved, averageScore } = req.body;
        let data = await DashboardData.findOne();
        if (!data) data = new DashboardData();
        data.applications = applications;
        data.OAs = OAs;
        data.problemsSolved = problemsSolved;
        data.averageScore = averageScore;
        data.updatedAt = Date.now();
        await data.save();
        res.json({ success: true, message: 'Data updated successfully' });
    } catch (error) {
        console.error('❌ POST Error:', error);
        res.status(500).json({ error: 'Failed to update data' });
    }
});

// Test route
app.get('/api/test', (req, res) => {
    res.json({ message: 'Server is working!' });
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'Server is running!',
        timestamp: new Date().toISOString()
    });
});

// ============================================
// START SERVER
// ============================================
app.listen(port, () => {
    console.log(`🚀 Server running on http://localhost:${port}`);
    console.log(`📡 Auth: http://localhost:${port}/api/auth`);
    console.log(`📡 Applications: http://localhost:${port}/api/applications`);
    console.log(`📡 Dashboard: http://localhost:${port}/api/dashboard`);
    console.log(`📡 Test: http://localhost:${port}/api/test`);
    console.log(`📡 Health: http://localhost:${port}/api/health`);
});