#!/usr/bin/env node

import mongoose from 'mongoose';
import Admin from '../models/admin.js';
import Logger from '../utils/logger.js';

async function createInitialAdmin() {
  try {
    // Connect to MongoDB (use localhost for local script execution)
    const mongoUri = process.env.MONGO_URI || 'mongodb://mouad:mouad@localhost:27019/engagement_bot?authSource=admin';
    await mongoose.connect(mongoUri);
    Logger.info('Connected to MongoDB');

    // Check if any admin exists
    const existingAdminCount = await Admin.countDocuments();
    
    if (existingAdminCount > 0) {
      Logger.info('Admin accounts already exist. Current admin accounts:');
      
      const admins = await Admin.find({}).select('username email role isActive createdAt');
      admins.forEach(admin => {
        Logger.info(`- ${admin.username} (${admin.email}) - Role: ${admin.role} - Active: ${admin.isActive} - Created: ${admin.createdAt}`);
      });
      
      return;
    }

    // Create default super admin
    const defaultAdmin = new Admin({
      username: 'admin',
      email: 'admin@localhost',
      password: 'admin123', // Will be hashed automatically
      role: 'super_admin',
      isActive: true,
      permissions: {
        dashboard: true,
        users: true,
        settings: true,
        botControl: true,
        userManagement: true
      }
    });

    await defaultAdmin.save();
    
    Logger.success('✅ Default admin account created successfully!');
    Logger.info('📋 Login credentials:');
    Logger.info('   Username: admin');
    Logger.info('   Password: admin123');
    Logger.info('   Role: super_admin');
    Logger.info('');
    Logger.info('🔒 Please change the default password after first login!');
    Logger.info('🌐 Access the admin dashboard at: http://localhost:3000/login');

  } catch (error) {
    Logger.error('❌ Error creating admin account:', error);
    
    if (error.code === 11000) {
      Logger.warn('Admin account already exists with this username or email');
    }
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

// Allow creating additional admin accounts
async function createCustomAdmin() {
  const args = process.argv.slice(2);
  
  if (args.length < 3) {
    Logger.info('Usage: node create-admin.js <username> <email> <password> [role]');
    Logger.info('Example: node create-admin.js john john@example.com mypassword admin');
    Logger.info('Available roles: super_admin, admin, moderator');
    process.exit(1);
  }

  const [username, email, password, role = 'admin'] = args;

  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://mouad:mouad@localhost:27019/engagement_bot?authSource=admin';
    await mongoose.connect(mongoUri);
    Logger.info('Connected to MongoDB');

    const newAdmin = new Admin({
      username,
      email,
      password, // Will be hashed automatically
      role,
      isActive: true,
      permissions: {
        dashboard: true,
        users: role !== 'moderator',
        settings: role === 'super_admin',
        botControl: role === 'super_admin',
        userManagement: role === 'super_admin'
      }
    });

    await newAdmin.save();
    
    Logger.success(`✅ Admin account created successfully!`);
    Logger.info('📋 Account details:');
    Logger.info(`   Username: ${username}`);
    Logger.info(`   Email: ${email}`);
    Logger.info(`   Role: ${role}`);
    Logger.info('');
    Logger.info('🌐 They can now login at: http://localhost:3000/login');

  } catch (error) {
    Logger.error('❌ Error creating admin account:', error);
    
    if (error.code === 11000) {
      Logger.error('❌ Admin account already exists with this username or email');
    }
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

// Check if custom arguments provided
const args = process.argv.slice(2);
if (args.length >= 3) {
  createCustomAdmin();
} else {
  createInitialAdmin();
}