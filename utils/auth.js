import jwt from 'jsonwebtoken';
import Admin from '../models/admin.js';
import Logger from './logger.js';

// JWT Configuration
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production';
const JWT_EXPIRE = process.env.JWT_EXPIRE || '24h';
const JWT_REFRESH_EXPIRE = process.env.JWT_REFRESH_EXPIRE || '7d';

class AuthService {
  // Generate JWT token
  static generateToken(payload) {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRE });
  }

  // Generate refresh token
  static generateRefreshToken(payload) {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_REFRESH_EXPIRE });
  }

  // Verify JWT token
  static verifyToken(token) {
    try {
      return jwt.verify(token, JWT_SECRET);
    } catch (error) {
      Logger.error('[AUTH] Token verification failed:', error.message);
      return null;
    }
  }

  // Login user
  static async login(username, password, ipAddress = null) {
    try {
      Logger.info(`[AUTH] Login attempt for username: ${username}`);

      // Find user by username or email
      const admin = await Admin.findOne({
        $or: [
          { username: username.toLowerCase() },
          { email: username.toLowerCase() }
        ],
        isActive: true
      });

      if (!admin) {
        Logger.warn(`[AUTH] Login failed - user not found: ${username}`);
        return { success: false, message: 'Invalid credentials' };
      }

      // Check if account is locked
      if (admin.isLocked) {
        const unlockTime = Admin.getUnlockTime(admin.lockUntil);
        Logger.warn(`[AUTH] Login failed - account locked: ${username}, unlock in ${unlockTime} minutes`);
        return { 
          success: false, 
          message: `Account locked. Try again in ${unlockTime} minutes.`,
          locked: true,
          unlockTime
        };
      }

      // Verify password
      const isValidPassword = await admin.comparePassword(password);
      
      if (!isValidPassword) {
        Logger.warn(`[AUTH] Login failed - invalid password: ${username}`);
        await admin.incLoginAttempts();
        return { success: false, message: 'Invalid credentials' };
      }

      // Reset login attempts on successful login
      await admin.resetLoginAttempts();

      // Generate tokens
      const tokenPayload = {
        id: admin._id,
        username: admin.username,
        email: admin.email,
        role: admin.role,
        permissions: admin.permissions
      };

      const token = this.generateToken(tokenPayload);
      const refreshToken = this.generateRefreshToken({ id: admin._id });

      Logger.info(`[AUTH] Login successful for user: ${username}`);

      return {
        success: true,
        message: 'Login successful',
        user: {
          id: admin._id,
          username: admin.username,
          email: admin.email,
          role: admin.role,
          permissions: admin.permissions,
          lastLogin: admin.lastLogin
        },
        token,
        refreshToken
      };

    } catch (error) {
      Logger.error('[AUTH] Login error:', error);
      return { success: false, message: 'Login failed. Please try again.' };
    }
  }

  // Refresh token
  static async refreshToken(refreshToken) {
    try {
      const decoded = this.verifyToken(refreshToken);
      if (!decoded) {
        return { success: false, message: 'Invalid refresh token' };
      }

      const admin = await Admin.findById(decoded.id).select('-password');
      if (!admin || !admin.isActive) {
        return { success: false, message: 'User not found or inactive' };
      }

      const tokenPayload = {
        id: admin._id,
        username: admin.username,
        email: admin.email,
        role: admin.role,
        permissions: admin.permissions
      };

      const newToken = this.generateToken(tokenPayload);
      const newRefreshToken = this.generateRefreshToken({ id: admin._id });

      Logger.info(`[AUTH] Token refreshed for user: ${admin.username}`);

      return {
        success: true,
        user: {
          id: admin._id,
          username: admin.username,
          email: admin.email,
          role: admin.role,
          permissions: admin.permissions
        },
        token: newToken,
        refreshToken: newRefreshToken
      };

    } catch (error) {
      Logger.error('[AUTH] Refresh token error:', error);
      return { success: false, message: 'Token refresh failed' };
    }
  }

  // Get user from token
  static async getUserFromToken(token) {
    try {
      const decoded = this.verifyToken(token);
      if (!decoded) return null;

      const admin = await Admin.findById(decoded.id).select('-password');
      if (!admin || !admin.isActive) return null;

      return {
        id: admin._id,
        username: admin.username,
        email: admin.email,
        role: admin.role,
        permissions: admin.permissions
      };
    } catch (error) {
      Logger.error('[AUTH] Get user from token error:', error);
      return null;
    }
  }

  // Middleware to authenticate requests
  static authenticate = async (req, res, next) => {
    try {
      const token = req.headers.authorization?.replace('Bearer ', '') || 
                   req.cookies?.token ||
                   req.headers['x-auth-token'];

      if (!token) {
        return res.status(401).json({ 
          success: false, 
          message: 'Access denied. No token provided.' 
        });
      }

      const user = await this.getUserFromToken(token);
      if (!user) {
        return res.status(401).json({ 
          success: false, 
          message: 'Invalid or expired token.' 
        });
      }

      req.user = user;
      next();
    } catch (error) {
      Logger.error('[AUTH] Authentication middleware error:', error);
      res.status(500).json({ 
        success: false, 
        message: 'Authentication error.' 
      });
    }
  };

  // Middleware to check specific permissions
  static requirePermission = (permission) => {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({ 
          success: false, 
          message: 'Authentication required.' 
        });
      }

      // Super admin has all permissions
      if (req.user.role === 'super_admin') {
        return next();
      }

      if (!req.user.permissions[permission]) {
        return res.status(403).json({ 
          success: false, 
          message: `Access denied. ${permission} permission required.` 
        });
      }

      next();
    };
  };

  // Middleware to check admin role
  static requireAdmin = (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Authentication required.' 
      });
    }

    if (!['admin', 'super_admin'].includes(req.user.role)) {
      return res.status(403).json({ 
        success: false, 
        message: 'Admin access required.' 
      });
    }

    next();
  };

  // Middleware to check super admin role
  static requireSuperAdmin = (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Authentication required.' 
      });
    }

    if (req.user.role !== 'super_admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Super admin access required.' 
      });
    }

    next();
  };

  // Initialize default admin
  static async initializeAuth() {
    try {
      await Admin.createDefaultAdmin();
      Logger.info('[AUTH] Authentication system initialized');
    } catch (error) {
      Logger.error('[AUTH] Failed to initialize authentication:', error);
    }
  }
}

export default AuthService;