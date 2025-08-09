# 🚀 Engagement Bot - Complete Setup Guide

This guide explains all the new files and scripts created for easy development and production deployment.

## 📁 New Files Created

### Documentation
- **`README-DEV.md`** - Comprehensive development guide
- **`README-PROD.md`** - Production deployment guide
- **`SETUP_GUIDE.md`** - This file - overview of all setup files

### Environment Templates
- **`env.example`** - Root environment variables template
- **`admin-dashboard/env.example`** - Dashboard environment variables template

### Development Scripts
- **`scripts/dev-setup.sh`** - Complete development environment setup
- **`scripts/quick-start.sh`** - Quick start/stop development services
- **`scripts/reset-dev.sh`** - Reset development environment to clean state

### Updated Files
- **`package.json`** - Added new npm scripts for convenience
- **`scripts/initializeSettings.js`** - Fixed MongoDB connection string
- **`scripts/verifySettings.js`** - Fixed MongoDB connection string
- **`scripts/updateSettings.js`** - Fixed MongoDB connection string

## 🎯 Quick Start (New Users)

### Option 1: Using npm scripts
```bash
# Complete setup (first time only)
npm run setup

# Quick start services
npm run quick-start

# Start bot API
npm run dev

# Start dashboard (in another terminal)
cd admin-dashboard && npm run dev
```

### Option 2: Using scripts directly
```bash
# Complete setup (first time only)
./scripts/dev-setup.sh

# Quick start services
./scripts/quick-start.sh

# Start bot API
npm run dev

# Start dashboard (in another terminal)
cd admin-dashboard && npm run dev
```

## 🛠️ Available npm Scripts

### New Scripts Added
```bash
npm run setup          # Run complete development setup
npm run quick-start     # Start/stop development services
npm run reset           # Reset development environment
npm run init-settings   # Initialize database settings only
npm run verify-settings # Verify database settings
```

### Existing Scripts
```bash
npm start              # Production start (combined bot + API)
npm run dev            # Development API server
npm run dev-old        # Development combined bot + API
npm run bot-only       # Bot process only
npm run create-admin   # Create admin user
npm run manage-admins  # Manage admin users
```

## 📋 Development Workflow

### First Time Setup
1. **Clone and setup**:
   ```bash
   git clone <your-repo>
   cd engagement-bot
   npm run setup
   ```

2. **Configure Discord**:
   - Edit `.env` file
   - Add your Discord bot token, client ID, and guild ID

3. **Start development**:
   ```bash
   npm run quick-start    # Start infrastructure
   npm run dev           # Start bot API
   cd admin-dashboard && npm run dev  # Start dashboard
   ```

### Daily Development
```bash
npm run quick-start    # Start services
npm run dev           # Start bot API
# In another terminal:
cd admin-dashboard && npm run dev  # Start dashboard
```

### Stopping Services
```bash
npm run quick-start stop  # Stop all services
# Or:
./scripts/quick-start.sh stop
```

### Resetting Environment
```bash
npm run reset         # Complete reset
npm run setup         # Setup again
```

## 🔧 Script Details

### `dev-setup.sh`
**Purpose**: Complete development environment setup
**What it does**:
- Checks prerequisites (Node.js, Docker, etc.)
- Installs npm dependencies
- Creates environment files from templates
- Starts infrastructure services (MongoDB, Redis)
- Initializes database with default settings
- Creates default admin user
- Verifies setup

**Usage**:
```bash
./scripts/dev-setup.sh
# Or:
npm run setup
```

### `quick-start.sh`
**Purpose**: Quick start/stop development services
**What it does**:
- Start: Launches MongoDB, Redis, and management tools
- Stop: Stops all Docker services
- Status: Shows service status
- Logs: Shows service logs
- Restart: Restarts all services

**Usage**:
```bash
./scripts/quick-start.sh [start|stop|status|logs|restart]
# Or:
npm run quick-start [command]
```

### `reset-dev.sh`
**Purpose**: Reset development environment to clean state
**What it does**:
- Stops all Docker containers
- Removes Docker volumes (⚠️ **DATA LOSS**)
- Cleans node_modules
- Optionally resets environment files
- Cleans logs and cache

**Usage**:
```bash
./scripts/reset-dev.sh
# Or:
npm run reset
```

## 🌐 Service URLs

After running setup, these services will be available:

| Service | URL | Credentials |
|---------|-----|-------------|
| **Bot API** | http://localhost:3001 | - |
| **Admin Dashboard** | http://localhost:3000 | admin/admin123 |
| **MongoDB Express** | http://localhost:8081 | mouad/mouad |
| **Redis Commander** | http://localhost:8082 | admin/admin123 |

## 🔐 Default Credentials

### Admin Dashboard
- **Username**: `admin`
- **Password**: `admin123`
- **⚠️ IMPORTANT**: Change password after first login!

### Database Access
- **MongoDB**: `mouad/mouad`
- **Redis**: Password is `redis_password`

## 📊 Environment Variables

### Root `.env` (created from `env.example`)
```bash
DISCORD_TOKEN=your_discord_bot_token      # Required: Your Discord bot token
CLIENT_ID=your_discord_client_id          # Required: Discord application ID
GUILD_ID=your_discord_server_id           # Required: Discord server ID
MONGO_URI=mongodb://mouad:mouad@localhost:27019/engagement_bot?authSource=admin
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redis_password
API_PORT=3001
BOT_API_URL=http://localhost:3001
ADMIN_DASHBOARD_URL=http://localhost:3000
NODE_ENV=development
```

### Dashboard `.env` (created from `admin-dashboard/env.example`)
```bash
NEXT_PUBLIC_BOT_API_URL=http://localhost:3001
BOT_API_URL=http://localhost:3001
MONGO_URI=mongodb://mouad:mouad@localhost:27019/engagement_bot?authSource=admin
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redis_password
NODE_ENV=development
```

## 🚨 Troubleshooting

### Common Issues

1. **"Permission denied" when running scripts**:
   ```bash
   chmod +x scripts/*.sh
   ```

2. **Docker services not starting**:
   ```bash
   docker-compose down
   docker system prune -f
   npm run quick-start
   ```

3. **Database connection errors**:
   ```bash
   # Wait for MongoDB to fully start
   docker-compose logs mongo
   # Then retry database operations
   ```

4. **Port already in use**:
   ```bash
   # Check what's using the port
   lsof -i :3001
   # Kill the process or change the port in .env
   ```

### Getting Help

1. **Check service status**:
   ```bash
   npm run quick-start status
   ```

2. **View logs**:
   ```bash
   npm run quick-start logs
   ```

3. **Complete reset**:
   ```bash
   npm run reset
   npm run setup
   ```

## 📚 Next Steps

1. **Configure Discord Bot**:
   - Create Discord application
   - Get bot token and add to `.env`
   - Invite bot to your server
   - Set channel IDs in admin dashboard

2. **Customize Settings**:
   - Access admin dashboard
   - Configure engagement settings
   - Set up Discord channels
   - Adjust rate limits

3. **Production Deployment**:
   - Read `README-PROD.md`
   - Set up production environment
   - Configure SSL certificates
   - Set up monitoring

## 🎉 Success!

If you've followed this guide, you should now have:
- ✅ Complete development environment
- ✅ All services running
- ✅ Database initialized with default settings
- ✅ Admin user created
- ✅ Easy scripts for daily development

**Happy coding! 🚀**