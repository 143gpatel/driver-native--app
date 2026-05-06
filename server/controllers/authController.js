const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: 'Please provide username and password' });
    }

    console.log(`[Auth] Login attempt for username: ${username}`);
    const user = await User.findByUsername(username);

    if (!user) {
      console.log(`[Auth] User not found: ${username}`);
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    console.log(`[Auth] User found: ${user.username}, Role: ${user.role}, Active: ${user.is_active}`);

    if (!user.is_active) {
      console.log(`[Auth] Account is inactive: ${username}`);
      return res.status(403).json({ message: 'Account is inactive' });
    }

    // Verify password
    let isMatch = false;
    if (user.password.startsWith('$2')) {
      isMatch = await bcrypt.compare(password, user.password);
      console.log(`[Auth] Bcrypt comparison result: ${isMatch}`);
    } else {
      isMatch = password === user.password;
      console.log(`[Auth] Plain text comparison result: ${isMatch}`);
    }

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Role check: Only drivers allowed to login to the mobile app
    const allowedRoles = ['driver', 'bus-driver', 'bus_driver'];
    if (!allowedRoles.includes(user.role)) {
      console.log(`[Auth] Access denied for role: ${user.role}`);
      return res.status(403).json({ message: 'Access denied. Only drivers can log in to this app.' });
    }

    // Create token
    const token = jwt.sign(
      { 
        id: user.id, 
        role: user.role, 
        school_id: user.school_id,
        name: user.name,
        email: user.email,
        username: user.username
      },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    await User.updateLastLogin(user.id);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
        school_id: user.school_id
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
const logout = async (req, res) => {
  res.json({ message: 'Logged out successfully' });
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  login,
  logout,
  getMe
};
