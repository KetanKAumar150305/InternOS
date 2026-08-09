const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');  // ← ADD THIS
const User = require('../models/User');

const JWT_SECRET = 'your-secret-key-change-this-in-production';

// ============================================
// REGISTER - Hash password in the route
// ============================================
router.post('/register', async (req, res) => {
    try {
        console.log('📝 Register request:', req.body);
        
        const { name, email, password } = req.body;
        
        // Check if user already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'User already exists with this email'
            });
        }
        
        // ============================================
        // HASH THE PASSWORD HERE (NOT IN MODEL)
        // ============================================
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        
        // Create new user with hashed password
        const user = new User({
            name,
            email,
            password: hashedPassword  // ← SAVE HASHED PASSWORD
        });
        
        await user.save();
        console.log('✅ User created with hashed password:', user.email);
        
        // Create JWT token
        const token = jwt.sign(
            { userId: user._id, email: user.email },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.status(201).json({
            success: true,
            message: 'User registered successfully',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                dashboardData: user.dashboardData
            }
        });
    } catch (error) {
        console.error('❌ Register error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during registration',
            error: error.message
        });
    }
});

// ============================================
// LOGIN - Compare password
// ============================================
router.post('/login', async (req, res) => {
    try {
        console.log('🔑 Login request:', req.body);
        
        const { email, password } = req.body;
        
        // Find user by email
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }
        
        // ============================================
        // COMPARE PASSWORD HERE
        // ============================================
        const isMatch = await bcrypt.compare(password, user.password);
        
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }
        
        console.log('✅ User logged in:', user.email);
        
        // Create JWT token
        const token = jwt.sign(
            { userId: user._id, email: user.email },
            JWT_SECRET,
            { expiresIn: '7d' }
        );
        
        res.json({
            success: true,
            message: 'Login successful',
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                dashboardData: user.dashboardData
            }
        });
    } catch (error) {
        console.error('❌ Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during login',
            error: error.message
        });
    }
});

// ============================================
// GET ME - Get current user data
// ============================================
router.get('/me', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        
        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'No token provided'
            });
        }
        
        const decoded = jwt.verify(token, JWT_SECRET);
        const user = await User.findById(decoded.userId).select('-password');
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        res.json({
            success: true,
            user
        });
    } catch (error) {
        console.error('❌ Get me error:', error);
        res.status(401).json({
            success: false,
            message: 'Invalid token'
        });
    }
});

// ============================================
// UPDATE DASHBOARD - Update user's dashboard data
// ============================================
router.put('/dashboard', async (req, res) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        
        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'No token provided'
            });
        }
        
        const decoded = jwt.verify(token, JWT_SECRET);
        
        const { applications, OAs, problemsSolved, averageScore } = req.body;
        
        const user = await User.findByIdAndUpdate(
            decoded.userId,
            {
                dashboardData: {
                    applications,
                    OAs,
                    problemsSolved,
                    averageScore
                }
            },
            { new: true }
        ).select('-password');
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        res.json({
            success: true,
            message: 'Dashboard updated successfully',
            dashboardData: user.dashboardData
        });
    } catch (error) {
        console.error('❌ Update dashboard error:', error);
        res.status(401).json({
            success: false,
            message: 'Invalid token'
        });
    }
});

module.exports = router;