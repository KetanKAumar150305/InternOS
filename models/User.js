const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    dashboardData: {
        applications: { type: Number, default: 0 },
        OAs: { type: Number, default: 0 },
        problemsSolved: { type: Number, default: 0 },
        averageScore: { type: Number, default: 0 }
    },
    createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema);
module.exports = User;