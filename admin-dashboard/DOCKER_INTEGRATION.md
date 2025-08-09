# Docker Integration Guide

This guide explains how the admin dashboard is integrated with your existing Docker Compose setup.

## 🏗️ Architecture

The admin dashboard is now integrated into your existing Docker Compose setup alongside:
- **Bot**: Your Discord engagement bot
- **MongoDB**: Database for bot data
- **Redis**: Caching and rate limiting
- **Mongo Express**: Database management UI
- **Redis Commander**: Redis management UI
- **Admin Dashboard**: Web interface for bot management

## 📁 File Structure

```
engagement-bot/
├── docker-compose.yaml          # Main Docker Compose file (updated)
├── admin-dashboard/             # Admin dashboard application
│   ├── Dockerfile.dev          # Development Dockerfile
│   ├── Dockerfile              # Production Dockerfile
│   ├── dev.sh                  # Development helper script
│   ├── src/                    # Next.js application
│   └── package.json            # Dependencies
├── mongo-init.js               # MongoDB initialization
└── .env                        # Environment variables
```

## 🚀 Quick Start

### 1. Start All Services
```bash
# From the root directory (engagement-bot/)
docker-compose up -d
```

### 2. Access Services
- **Admin Dashboard**: http://localhost:3000
- **Mongo Express**: http://localhost:8081
- **Redis Commander**: http://localhost:8082
- **Bot**: Running in background

### 3. Development with Hot Reload
```bash
# From admin-dashboard directory
./dev.sh start
```

## 🔧 Development Commands

### Using the Helper Script
```bash
# From admin-dashboard directory
./dev.sh start      # Start admin dashboard
./dev.sh build      # Build admin dashboard
./dev.sh logs       # View logs
./dev.sh stop       # Stop admin dashboard
./dev.sh restart    # Restart admin dashboard
./dev.sh rebuild    # Rebuild and restart
```

### Using Docker Compose Directly
```bash
# From root directory
docker-compose up admin-dashboard          # Start admin dashboard
docker-compose build admin-dashboard       # Build admin dashboard
docker-compose logs -f admin-dashboard     # View logs
docker-compose stop admin-dashboard        # Stop admin dashboard
```

### Using npm Scripts
```bash
# From admin-dashboard directory
npm run docker:dev    # Start admin dashboard
npm run docker:build  # Build admin dashboard
npm run docker:logs   # View logs
```

## 🔄 Hot Reload Development

The admin dashboard is configured with volume mounting for hot reloading:

```yaml
volumes:
  - ./admin-dashboard:/app        # Mount source code
  - /app/node_modules             # Exclude node_modules
```

**Changes to your code will automatically reload in the container!**

## 🌐 Service URLs

| Service | URL | Description |
|---------|-----|-------------|
| Admin Dashboard | http://localhost:3000 | Web interface for bot management |
| Mongo Express | http://localhost:8081 | MongoDB management UI |
| Redis Commander | http://localhost:8082 | Redis management UI |
| Bot | - | Discord bot (background) |

## 🔐 Environment Variables

The admin dashboard uses the same environment variables as your bot:

```env
MONGO_URI=mongodb://mouad:mouad@mongo:27017/engagement_bot?authSource=admin
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=redis_password
```

## 📊 Database Integration

The admin dashboard connects to the same MongoDB instance as your bot:

- **Database**: `engagement_bot`
- **Authentication**: Uses your existing MongoDB credentials
- **Collections**: Accesses the same `Settings` collection as your bot

## 🛠️ Troubleshooting

### Common Issues

1. **Port Conflicts**
   ```bash
   # Check if ports are in use
   lsof -i :3000
   lsof -i :8081
   lsof -i :8082
   ```

2. **Build Issues**
   ```bash
   # Rebuild without cache
   docker-compose build --no-cache admin-dashboard
   ```

3. **Database Connection Issues**
   ```bash
   # Check MongoDB logs
   docker-compose logs mongo
   
   # Check admin dashboard logs
   docker-compose logs admin-dashboard
   ```

4. **Hot Reload Not Working**
   ```bash
   # Restart the admin dashboard
   docker-compose restart admin-dashboard
   ```

### Logs and Debugging

```bash
# View all logs
docker-compose logs

# View specific service logs
docker-compose logs admin-dashboard
docker-compose logs bot
docker-compose logs mongo
docker-compose logs redis

# Follow logs in real-time
docker-compose logs -f admin-dashboard
```

## 🔄 Production Deployment

For production, use the production Dockerfile:

```yaml
# In docker-compose.yaml, change:
build:
  context: ./admin-dashboard
  dockerfile: Dockerfile  # Instead of Dockerfile.dev
```

## 📝 Development Workflow

1. **Start Development Environment**
   ```bash
   docker-compose up -d
   ```

2. **Make Changes**
   - Edit files in `admin-dashboard/src/`
   - Changes auto-reload in container

3. **View Changes**
   - Open http://localhost:3000
   - Check logs: `./dev.sh logs`

4. **Rebuild if Needed**
   ```bash
   ./dev.sh rebuild
   ```

## 🎯 Features Available

- **Real-time Monitoring**: Bot status, system resources
- **User Management**: View and manage bot users
- **Rate Limits**: Monitor and reset rate limits
- **Settings**: Configure bot parameters
- **Activity Log**: Track bot activities
- **Analytics**: Charts and statistics

## 🔗 Integration Points

The admin dashboard integrates with your bot through:

1. **MongoDB**: Shared database for settings and user data
2. **Redis**: Access to rate limiting and cache data
3. **Environment Variables**: Same configuration as bot
4. **Network**: Same Docker network for service communication

## 📈 Monitoring

Access monitoring tools:
- **Admin Dashboard**: http://localhost:3000
- **Mongo Express**: http://localhost:8081 (admin/admin)
- **Redis Commander**: http://localhost:8082 (admin/admin123)

## 🚀 Next Steps

1. Start the integrated setup: `docker-compose up -d`
2. Access the admin dashboard: http://localhost:3000
3. Explore the features and customize as needed
4. Monitor your bot through the web interface

The admin dashboard is now fully integrated with your existing bot infrastructure! 