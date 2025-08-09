# 🔐 Authentication System

This document explains the authentication system implemented for the Engagement Bot Admin Dashboard.

## 🎯 Overview

The authentication system provides secure access control for both the admin dashboard and bot API endpoints using JWT tokens and role-based permissions.

## 🏗️ Architecture

### Backend (Bot)
- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt with salt rounds for secure password storage
- **Account Security**: Login attempt limiting and account locking
- **Role-Based Access**: Different permission levels for different admin roles

### Frontend (Admin Dashboard)
- **Protected Routes**: Automatic redirection to login for unauthenticated users
- **Permission-Based UI**: Tabs and features shown based on user permissions
- **Session Management**: Automatic token refresh and logout handling

## 👥 User Roles

### Super Admin (`super_admin`)
- Full access to everything
- Can manage other admin accounts
- Bot control permissions
- All settings access

### Admin (`admin`)
- Dashboard access
- User management
- Limited settings access
- No bot control

### Moderator (`moderator`)
- Dashboard access only
- Limited user viewing
- No settings or bot control

## 🔑 Default Credentials

After running the initialization script, you can login with:
- **Username**: `admin`
- **Password**: `admin123`
- **Role**: `super_admin`

⚠️ **Important**: Change the default password immediately after first login!

## 🚀 Getting Started

### 1. Create Initial Admin Account
```bash
# Start MongoDB
docker-compose up -d mongo

# Create default admin account
npm run create-admin
```

### 2. Start All Services
```bash
docker-compose up -d
```

### 3. Access Admin Dashboard
Open your browser and go to: http://localhost:3000/login

## 🛠️ Admin Management

### List All Admins
```bash
npm run manage-admins
# Choose option 1
```

### Create New Admin
```bash
npm run manage-admins
# Choose option 2
```

### Reset Password
```bash
npm run manage-admins
# Choose option 3
```

### Create Custom Admin (Command Line)
```bash
npm run create-admin john john@example.com mypassword admin
```

## 🔒 Security Features

### Password Security
- Minimum 6 characters required
- bcrypt hashing with salt rounds
- Automatic password validation

### Account Protection
- 5 failed login attempts trigger 2-hour account lock
- Account status tracking (active/inactive)
- Last login timestamp tracking

### Token Security
- JWT tokens with 24-hour expiration
- Refresh tokens with 7-day expiration
- Automatic token refresh
- Secure HTTP-only cookies

### API Protection
- All bot API endpoints require authentication
- Permission-based route access
- Request validation and error handling

## 🎛️ Permissions

Each admin account has granular permissions:

```javascript
{
  dashboard: boolean,     // Access to main dashboard
  users: boolean,         // User management access
  settings: boolean,      // Bot settings access
  botControl: boolean,    // Bot control operations
  userManagement: boolean // Admin account management
}
```

## 🔧 Environment Variables

### Bot (.env)
```bash
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=24h
JWT_REFRESH_EXPIRE=7d
```

### Admin Dashboard (admin-dashboard/.env)
```bash
BOT_API_URL=http://bot:3001
```

## 📊 API Endpoints

### Authentication Routes
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `POST /api/auth/refresh` - Refresh token
- `GET /api/auth/me` - Get current user
- `POST /api/auth/change-password` - Change password

### Admin Management (Super Admin Only)
- `GET /api/auth/admins` - List all admins
- `POST /api/auth/admins` - Create new admin
- `PUT /api/auth/admins/:id` - Update admin
- `DELETE /api/auth/admins/:id` - Delete admin

## 🐛 Troubleshooting

### Cannot Login
1. Check if MongoDB is running: `docker ps`
2. Verify admin account exists: `npm run manage-admins` → option 1
3. Reset password if needed: `npm run manage-admins` → option 3

### Account Locked
- Wait 2 hours or reset the account:
```bash
npm run manage-admins
# Choose option 3 to reset password (also unlocks account)
```

### Token Issues
- Clear browser cookies and localStorage
- Restart the bot service: `docker-compose restart bot`

### Permission Errors
- Check user role and permissions
- Super admin can modify permissions via admin management

## 🔄 Password Change

### Via Dashboard
1. Login to admin dashboard
2. Access user menu (top right)
3. Select "Change Password"

### Via Script
```bash
npm run manage-admins
# Choose option 3 - Reset admin password
```

## 📝 Logs

Authentication events are logged with the `[AUTH]` prefix:
- Login attempts (success/failure)
- Account locks/unlocks
- Password changes
- Token refresh operations

Check bot logs for authentication debugging:
```bash
docker-compose logs bot | grep AUTH
```

## 🚨 Security Best Practices

1. **Change Default Credentials**: Never use default admin/admin123 in production
2. **Use Strong Passwords**: Minimum 8 characters with mixed case, numbers, symbols
3. **Regular Password Updates**: Change passwords periodically
4. **Monitor Login Attempts**: Check logs for suspicious activity
5. **Limit Admin Accounts**: Only create necessary admin accounts
6. **Use HTTPS**: Always use HTTPS in production
7. **Environment Variables**: Keep JWT secrets secure and unique

## 🆘 Emergency Access

If you're locked out of all accounts:

1. Stop all services: `docker-compose down`
2. Start only MongoDB: `docker-compose up -d mongo`
3. Delete all admin accounts from database (if necessary)
4. Create new admin: `npm run create-admin`
5. Start all services: `docker-compose up -d`