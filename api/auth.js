import express from 'express';
import cors from 'cors';
import AuthService from '../utils/auth.js';
import Admin from '../models/admin.js';
import Logger from '../utils/logger.js';

const router = express.Router();

// Enable CORS for admin dashboard
router.use(cors({
  origin: process.env.ADMIN_DASHBOARD_URL || 'http://localhost:3000',
  credentials: true
}));

// Login endpoint
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    // Validate input
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password are required'
      });
    }

    // Get client IP
    const ipAddress = req.ip || req.connection.remoteAddress;
    
    // Attempt login
    const result = await AuthService.login(username, password, ipAddress);
    
    if (!result.success) {
      return res.status(401).json(result);
    }

    // Set HTTP-only cookie for token
    res.cookie('token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    });

    // Set refresh token cookie
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    Logger.info(`[AUTH_API] User logged in: ${result.user.username}`);

    res.json({
      success: true,
      message: result.message,
      user: result.user,
      token: result.token // Also return token for frontend storage if needed
    });

  } catch (error) {
    Logger.error('[AUTH_API] Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Logout endpoint
router.post('/logout', (req, res) => {
  try {
    // Clear cookies
    res.clearCookie('token');
    res.clearCookie('refreshToken');
    
    Logger.info('[AUTH_API] User logged out');
    
    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    Logger.error('[AUTH_API] Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Logout failed'
    });
  }
});

// Refresh token endpoint
router.post('/refresh', async (req, res) => {
  try {
    const refreshToken = req.cookies?.refreshToken || req.body.refreshToken;
    
    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token not provided'
      });
    }

    const result = await AuthService.refreshToken(refreshToken);
    
    if (!result.success) {
      return res.status(401).json(result);
    }

    // Set new cookies
    res.cookie('token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000
    });

    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    Logger.info(`[AUTH_API] Token refreshed for user: ${result.user.username}`);

    res.json({
      success: true,
      user: result.user,
      token: result.token
    });

  } catch (error) {
    Logger.error('[AUTH_API] Refresh token error:', error);
    res.status(500).json({
      success: false,
      message: 'Token refresh failed'
    });
  }
});

// Get current user endpoint
router.get('/me', AuthService.authenticate, async (req, res) => {
  try {
    res.json({
      success: true,
      user: req.user
    });
  } catch (error) {
    Logger.error('[AUTH_API] Get current user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user information'
    });
  }
});

// Change password endpoint
router.post('/change-password', AuthService.authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Current password and new password are required'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long'
      });
    }

    const admin = await Admin.findById(req.user.id);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify current password
    const isValidPassword = await admin.comparePassword(currentPassword);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Update password
    admin.password = newPassword;
    await admin.save();

    Logger.info(`[AUTH_API] Password changed for user: ${admin.username}`);

    res.json({
      success: true,
      message: 'Password changed successfully'
    });

  } catch (error) {
    Logger.error('[AUTH_API] Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to change password'
    });
  }
});

// Admin management endpoints (super admin only)
router.get('/admins', AuthService.authenticate, AuthService.requireSuperAdmin, async (req, res) => {
  try {
    const admins = await Admin.find({}).select('-password').sort({ createdAt: -1 });
    
    res.json({
      success: true,
      admins
    });
  } catch (error) {
    Logger.error('[AUTH_API] Get admins error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get admin list'
    });
  }
});

router.post('/admins', AuthService.authenticate, AuthService.requireSuperAdmin, async (req, res) => {
  try {
    const { username, email, password, role, permissions } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username, email, and password are required'
      });
    }

    const admin = new Admin({
      username,
      email,
      password,
      role: role || 'admin',
      permissions: permissions || {
        dashboard: true,
        users: true,
        settings: false,
        botControl: false,
        userManagement: false
      },
      createdBy: req.user.id
    });

    await admin.save();

    Logger.info(`[AUTH_API] Admin created: ${username} by ${req.user.username}`);

    res.status(201).json({
      success: true,
      message: 'Admin created successfully',
      admin: {
        id: admin._id,
        username: admin.username,
        email: admin.email,
        role: admin.role,
        permissions: admin.permissions,
        isActive: admin.isActive
      }
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Username or email already exists'
      });
    }
    
    Logger.error('[AUTH_API] Create admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create admin'
    });
  }
});

// Update admin
router.put('/admins/:id', AuthService.authenticate, AuthService.requireSuperAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { role, permissions, isActive } = req.body;

    const admin = await Admin.findById(id);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    // Prevent modifying super admin
    if (admin.role === 'super_admin' && req.user.id !== admin._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Cannot modify super admin'
      });
    }

    // Update fields
    if (role !== undefined) admin.role = role;
    if (permissions !== undefined) admin.permissions = permissions;
    if (isActive !== undefined) admin.isActive = isActive;

    await admin.save();

    Logger.info(`[AUTH_API] Admin updated: ${admin.username} by ${req.user.username}`);

    res.json({
      success: true,
      message: 'Admin updated successfully'
    });

  } catch (error) {
    Logger.error('[AUTH_API] Update admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update admin'
    });
  }
});

// Delete admin
router.delete('/admins/:id', AuthService.authenticate, AuthService.requireSuperAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const admin = await Admin.findById(id);
    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    // Prevent deleting super admin
    if (admin.role === 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Cannot delete super admin'
      });
    }

    // Prevent self-deletion
    if (admin._id.toString() === req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Cannot delete your own account'
      });
    }

    await Admin.findByIdAndDelete(id);

    Logger.info(`[AUTH_API] Admin deleted: ${admin.username} by ${req.user.username}`);

    res.json({
      success: true,
      message: 'Admin deleted successfully'
    });

  } catch (error) {
    Logger.error('[AUTH_API] Delete admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete admin'
    });
  }
});

export default router;