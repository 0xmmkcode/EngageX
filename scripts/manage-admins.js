#!/usr/bin/env node

import mongoose from 'mongoose';
import Admin from '../models/admin.js';
import Logger from '../utils/logger.js';
import readline from 'readline';

const mongoUri = process.env.MONGO_URI || 'mongodb://mouad:mouad@localhost:27019/engagement_bot?authSource=admin';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

async function listAdmins() {
  try {
    await mongoose.connect(mongoUri);
    Logger.info('Connected to MongoDB');

    const admins = await Admin.find({}).select('username email role isActive lastLogin createdAt');
    
    if (admins.length === 0) {
      Logger.info('No admin accounts found.');
      return;
    }

    Logger.info('\n📋 Current Admin Accounts:');
    Logger.info('=' .repeat(80));
    
    admins.forEach((admin, index) => {
      const status = admin.isActive ? '🟢 Active' : '🔴 Inactive';
      const lastLogin = admin.lastLogin ? new Date(admin.lastLogin).toLocaleString() : 'Never';
      
      Logger.info(`${index + 1}. ${admin.username} (${admin.email})`);
      Logger.info(`   Role: ${admin.role} | Status: ${status}`);
      Logger.info(`   Created: ${new Date(admin.createdAt).toLocaleString()}`);
      Logger.info(`   Last Login: ${lastLogin}`);
      Logger.info('');
    });

  } catch (error) {
    Logger.error('Error listing admins:', error);
  } finally {
    await mongoose.disconnect();
  }
}

async function createAdmin() {
  try {
    await mongoose.connect(mongoUri);
    Logger.info('Connected to MongoDB');

    Logger.info('\n🆕 Create New Admin Account');
    Logger.info('=' .repeat(40));

    const username = await askQuestion('Username: ');
    const email = await askQuestion('Email: ');
    const password = await askQuestion('Password: ');
    
    Logger.info('\nAvailable roles:');
    Logger.info('1. super_admin - Full access to everything');
    Logger.info('2. admin - Access to dashboard, users, some settings');
    Logger.info('3. moderator - Limited access to dashboard and users');
    
    const roleChoice = await askQuestion('Choose role (1-3): ');
    const roles = ['super_admin', 'admin', 'moderator'];
    const role = roles[parseInt(roleChoice) - 1] || 'admin';

    const permissions = {
      dashboard: true,
      users: role !== 'moderator',
      settings: role === 'super_admin',
      botControl: role === 'super_admin',
      userManagement: role === 'super_admin'
    };

    const newAdmin = new Admin({
      username,
      email,
      password,
      role,
      isActive: true,
      permissions
    });

    await newAdmin.save();
    
    Logger.success('\n✅ Admin account created successfully!');
    Logger.info(`Username: ${username}`);
    Logger.info(`Email: ${email}`);
    Logger.info(`Role: ${role}`);

  } catch (error) {
    Logger.error('Error creating admin:', error);
    
    if (error.code === 11000) {
      Logger.error('❌ Username or email already exists');
    }
  } finally {
    await mongoose.disconnect();
  }
}

async function resetPassword() {
  try {
    await mongoose.connect(mongoUri);
    Logger.info('Connected to MongoDB');

    Logger.info('\n🔐 Reset Admin Password');
    Logger.info('=' .repeat(40));

    const username = await askQuestion('Username to reset: ');
    const newPassword = await askQuestion('New password: ');

    const admin = await Admin.findOne({ username });
    
    if (!admin) {
      Logger.error('❌ Admin not found');
      return;
    }

    admin.password = newPassword; // Will be hashed automatically
    admin.loginAttempts = 0; // Reset login attempts
    admin.lockUntil = undefined; // Remove any locks
    
    await admin.save();
    
    Logger.success('\n✅ Password reset successfully!');
    Logger.info(`Username: ${admin.username}`);
    Logger.info(`Email: ${admin.email}`);

  } catch (error) {
    Logger.error('Error resetting password:', error);
  } finally {
    await mongoose.disconnect();
  }
}

async function toggleAdminStatus() {
  try {
    await mongoose.connect(mongoUri);
    Logger.info('Connected to MongoDB');

    Logger.info('\n🔄 Toggle Admin Status');
    Logger.info('=' .repeat(40));

    const username = await askQuestion('Username to toggle: ');

    const admin = await Admin.findOne({ username });
    
    if (!admin) {
      Logger.error('❌ Admin not found');
      return;
    }

    admin.isActive = !admin.isActive;
    await admin.save();
    
    const status = admin.isActive ? 'activated' : 'deactivated';
    Logger.success(`\n✅ Admin account ${status} successfully!`);
    Logger.info(`Username: ${admin.username}`);
    Logger.info(`Status: ${admin.isActive ? 'Active' : 'Inactive'}`);

  } catch (error) {
    Logger.error('Error toggling admin status:', error);
  } finally {
    await mongoose.disconnect();
  }
}

async function deleteAdmin() {
  try {
    await mongoose.connect(mongoUri);
    Logger.info('Connected to MongoDB');

    Logger.info('\n🗑️  Delete Admin Account');
    Logger.info('=' .repeat(40));

    const username = await askQuestion('Username to delete: ');

    const admin = await Admin.findOne({ username });
    
    if (!admin) {
      Logger.error('❌ Admin not found');
      return;
    }

    if (admin.role === 'super_admin') {
      const superAdminCount = await Admin.countDocuments({ role: 'super_admin' });
      if (superAdminCount <= 1) {
        Logger.error('❌ Cannot delete the last super admin account');
        return;
      }
    }

    const confirm = await askQuestion(`Are you sure you want to delete "${username}"? (yes/no): `);
    
    if (confirm.toLowerCase() !== 'yes') {
      Logger.info('Operation cancelled');
      return;
    }

    await Admin.findByIdAndDelete(admin._id);
    
    Logger.success('\n✅ Admin account deleted successfully!');
    Logger.info(`Deleted: ${admin.username} (${admin.email})`);

  } catch (error) {
    Logger.error('Error deleting admin:', error);
  } finally {
    await mongoose.disconnect();
  }
}

async function main() {
  Logger.info('🛠️  Admin Account Management Tool');
  Logger.info('=' .repeat(50));
  Logger.info('1. List all admins');
  Logger.info('2. Create new admin');
  Logger.info('3. Reset admin password');
  Logger.info('4. Toggle admin status (active/inactive)');
  Logger.info('5. Delete admin');
  Logger.info('6. Exit');
  Logger.info('');

  const choice = await askQuestion('Choose an option (1-6): ');

  switch (choice) {
    case '1':
      await listAdmins();
      break;
    case '2':
      await createAdmin();
      break;
    case '3':
      await resetPassword();
      break;
    case '4':
      await toggleAdminStatus();
      break;
    case '5':
      await deleteAdmin();
      break;
    case '6':
      Logger.info('Goodbye!');
      process.exit(0);
      break;
    default:
      Logger.info('Invalid choice. Please try again.');
      break;
  }

  rl.close();
  process.exit(0);
}

// Handle process termination
process.on('SIGINT', () => {
  Logger.info('\nOperation cancelled');
  rl.close();
  process.exit(0);
});

main().catch(error => {
  Logger.error('Application error:', error);
  rl.close();
  process.exit(1);
});