# Engagement Bot - Development Guide

A Discord bot that tracks and rewards Twitter engagement with points system, admin dashboard, and comprehensive analytics.

## 🚀 Quick Start

### Prerequisites

- **Node.js**: v20.0.0 or higher
- **Docker & Docker Compose**: Latest version
- **Git**: For version control
- **Discord Bot Token**: From Discord Developer Portal
- **Twitter API Access**: RapidAPI subscription

### 1. Clone & Setup

```bash
# Clone the repository
git clone <your-repo-url>
cd engagement-bot

# Install dependencies
npm install
cd admin-dashboard && npm install && cd ..

# Make setup script executable
chmod +x scripts/dev-setup.sh

# Run development setup (creates database, admin user, and default settings)
./scripts/dev-setup.sh
```

### 2. Environment Configuration

Create `.env` file in project root:

```bash
# Discord Configuration
DISCORD_TOKEN=your_discord_bot_token
CLIENT_ID=your_discord_client_id
GUILD_ID=your_discord_server_id

# Database Configuration
MONGO_URI=mongodb://mouad:mouad@localhost:27019/engagement_bot?authSource=admin

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redis_password

# API Configuration
API_PORT=3001
BOT_API_URL=http://localhost:3001
ADMIN_DASHBOARD_URL=http://localhost:3000

# Environment
NODE_ENV=development
```

Create `admin-dashboard/.env` file:

```bash
# Next.js Configuration
NEXT_PUBLIC_BOT_API_URL=http://localhost:3001
BOT_API_URL=http://localhost:3001

# Database Configuration
MONGO_URI=mongodb://mouad:mouad@localhost:27019/engagement_bot?authSource=admin

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redis_password

# Environment
NODE_ENV=development
```

### 3. Start Development Environment

```bash
# Start all services with Docker Compose
docker-compose up -d

# Or start individual services:
docker-compose up -d mongo redis redis-commander mongo-express  # Infrastructure
npm run dev        # Bot API server
cd admin-dashboard && npm run dev  # Admin dashboard
```

### 4. Verify Setup

- **Bot API**: http://localhost:3001
- **Admin Dashboard**: http://localhost:3000
- **MongoDB Express**: http://localhost:8081 (admin/mouad)
- **Redis Commander**: http://localhost:8082 (admin/admin123)

**Default Admin Credentials:**
- Username: `admin`
- Password: `admin123`
- **⚠️ Change password after first login!**

## 🏗️ Project Structure

```
engagement-bot/
├── 📁 admin-dashboard/          # Next.js admin dashboard
│   ├── src/app/                 # Next.js app router
│   ├── src/components/          # React components
│   ├── src/hooks/               # Custom hooks
│   └── src/lib/                 # Utilities and models
├── 📁 api/                      # Express API routes
├── 📁 commands/                 # Discord slash commands
├── 📁 events/                   # Discord event handlers
├── 📁 models/                   # MongoDB schemas
├── 📁 scripts/                  # Setup and utility scripts
├── 📁 utils/                    # Shared utilities
├── api-server.js                # Main API server
├── bot-process.js               # Discord bot process
├── index.js                     # Combined bot + API server
└── config.js                    # Configuration loader
```

## 🛠️ Development Workflow

### Running the Bot

```bash
# Development mode (with auto-reload)
npm run dev          # API server only
npm run dev-old      # Combined bot + API (legacy)
npm run bot-only     # Bot process only

# Production mode
npm start            # Combined bot + API server
```

### Database Management

```bash
# Initialize default settings
node scripts/initializeSettings.js

# Create admin user
node scripts/create-admin.js

# Create custom admin
node scripts/create-admin.js username email password role

# Manage admins
node scripts/manage-admins.js

# Update settings
node scripts/updateSettings.js

# Verify settings
node scripts/verifySettings.js
```

### Discord Bot Commands

- `/verify` - Link Twitter account
- `/status` - Check verification status
- `/unlink` - Unlink Twitter account
- `/ping` - Bot health check
- `/settings` - View bot settings (admin)
- `/cache` - Cache management (admin)
- `/ratelimit` - Rate limit info (admin)

### Admin Dashboard Features

- **Dashboard Overview**: Real-time statistics and metrics
- **User Management**: View and manage Discord users
- **Bot Control**: Start/stop bot, view logs
- **Settings**: Configure bot parameters
- **Analytics**: Engagement trends and performance
- **Rate Limits**: Monitor and reset rate limits

## 🔧 Configuration

### Bot Settings

Edit via admin dashboard or directly in database:

```javascript
{
  rateLimits: {
    verify: {
      window: 1800,        // 30 minutes
      maxAttempts: 2,
      waitTimes: {
        firstAttempt: 0,   // immediate
        secondAttempt: 300, // 5 minutes
        thirdAttempt: 3600 // 1 hour
      }
    },
    engagement: {
      window: 3600,        // 1 hour
      maxAttempts: 1
    }
  },
  engagement: {
    pointsPerEngagement: 15,
    engagementTypes: {
      likes: true,
      comments: true
    }
  },
  discord: {
    engagementChannelId: "your_channel_id",
    adminRoleId: "your_admin_role_id"
  }
}
```

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DISCORD_TOKEN` | Discord bot token | Required |
| `CLIENT_ID` | Discord application ID | Required |
| `GUILD_ID` | Discord server ID | Required |
| `MONGO_URI` | MongoDB connection string | `mongodb://mouad:mouad@localhost:27019/engagement_bot?authSource=admin` |
| `REDIS_HOST` | Redis server host | `localhost` |
| `REDIS_PORT` | Redis server port | `6379` |
| `REDIS_PASSWORD` | Redis password | `redis_password` |
| `API_PORT` | API server port | `3001` |
| `NODE_ENV` | Environment mode | `development` |

## 🧪 Testing

```bash
# Run tests
npm test

# Performance testing
npm run performance

# Simple functionality test
npm run simple

# Browser testing (for scraping features)
npm run browser-test
```

## 🐛 Debugging

### Common Issues

1. **Bot not responding**:
   ```bash
   # Check bot status
   docker-compose logs bot
   
   # Restart bot
   docker-compose restart bot
   ```

2. **Database connection issues**:
   ```bash
   # Check MongoDB
   docker-compose logs mongo
   
   # Access MongoDB shell
   docker exec -it engagement-bot-mongo-1 mongosh -u mouad -p mouad --authenticationDatabase admin
   ```

3. **Redis connection issues**:
   ```bash
   # Check Redis
   docker-compose logs redis
   
   # Access Redis CLI
   docker exec -it engagement-bot-redis-1 redis-cli -a redis_password
   ```

### Debug Mode

```bash
# Enable debug logging
DEBUG=* npm run dev

# Bot-specific debugging
DEBUG=bot:* npm run dev
```

### Log Files

- Bot logs: Available via admin dashboard or `docker-compose logs bot`
- API logs: Console output in development
- Database logs: `docker-compose logs mongo`
- Redis logs: `docker-compose logs redis`

## 🔄 Development Scripts

```bash
# Package.json scripts
npm run dev          # Start API server with nodemon
npm run dev-old      # Start combined bot+API with nodemon
npm run bot-only     # Start bot process only
npm run start        # Production start
npm run create-admin # Create admin user
npm run manage-admins # Admin management tool

# Custom development scripts
./scripts/dev-setup.sh     # Full development setup
./scripts/reset-dev.sh     # Reset development environment
./admin-dashboard/dev.sh   # Dashboard development commands
```

## 📊 Monitoring

### Health Checks

- **API Health**: `GET http://localhost:3001/health`
- **Bot Status**: Via admin dashboard
- **Database**: MongoDB Express at http://localhost:8081
- **Cache**: Redis Commander at http://localhost:8082

### Metrics

- User engagement statistics
- API response times
- Cache hit/miss rates
- Rate limiting status
- Error rates and logs

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open Pull Request

### Code Style

- Use ESLint configuration
- Follow existing patterns
- Add JSDoc comments for functions
- Write tests for new features

## 📚 Additional Resources

- [Discord.js Guide](https://discordjs.guide/)
- [Next.js Documentation](https://nextjs.org/docs)
- [MongoDB Documentation](https://docs.mongodb.com/)
- [Redis Documentation](https://redis.io/documentation)
- [Docker Compose Reference](https://docs.docker.com/compose/)

## 🆘 Support

If you encounter issues:

1. Check this README and troubleshooting section
2. Review existing documentation files
3. Check Docker logs: `docker-compose logs [service]`
4. Open an issue with detailed error information

---

**Happy Coding! 🎉**