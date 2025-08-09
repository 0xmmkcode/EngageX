# 🔴 Redis Setup & Monitoring

Complete Redis integration with rate limiting, health monitoring, and web-based UI visualization.

## 🏗️ Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Discord Bot   │    │     Redis       │    │ Redis Commander │
│                 │◄──►│   (Rate Limiting)│◄──►│   (Web UI)      │
│  - Rate Limiter │    │  - Sorted Sets  │    │  - Key Browser  │
│  - Health Check │    │  - Sets         │    │  - Statistics   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🚀 Quick Start

### 1. Start All Services
```bash
docker-compose up -d
```

### 2. Access Web Interfaces
- **Redis Commander**: http://localhost:8082
  - Username: `admin`
  - Password: `admin123`
- **Mongo Express**: http://localhost:8081

### 3. Check Bot Status
```bash
# Check if all services are running
docker-compose ps

# View logs
docker-compose logs -f bot
```

## 📊 Services Overview

| Service | Port | Purpose | Access |
|---------|------|---------|--------|
| **Bot** | - | Discord bot with rate limiting | Discord |
| **Redis** | 6379 | Rate limiting & caching | Internal |
| **Redis Commander** | 8082 | Redis web UI | http://localhost:8082 |
| **MongoDB** | 27018 | Database | Internal |
| **Mongo Express** | 8081 | MongoDB web UI | http://localhost:8081 |

## 🔧 Redis Configuration

### Environment Variables
```bash
# Redis Connection
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=redis_password

# Bot Environment
NODE_ENV=production
```

### Redis Security
- **Password Protected**: `redis_password`
- **Network Isolation**: Only accessible within Docker network
- **Persistent Data**: Volume mounted for data persistence

## 🖥️ Redis Commander UI

### Features
- **Key Browser**: Browse all Redis keys
- **Value Editor**: View and edit Redis values
- **Statistics**: Monitor Redis performance
- **Real-time Updates**: Live key monitoring

### Access
1. Open http://localhost:8082
2. Login with `admin` / `admin123`
3. Browse rate limiting keys

### Key Patterns to Monitor
```
# Rate limiting keys
verify_rate_limit:userId:tweetUrl
general_rate_limit:userId:
api_rate_limit:userId:

# Verified tweets
verified_tweets:userId
```

## 📈 Monitoring & Health Checks

### Bot Commands
```bash
# Check Redis status
/redis status

# Get Redis statistics
/redis stats

# Perform health check
/redis health
```

### Docker Health Checks
```bash
# Check Redis container health
docker-compose exec redis redis-cli ping

# Check Redis memory usage
docker-compose exec redis redis-cli info memory

# Monitor Redis commands
docker-compose exec redis redis-cli monitor
```

## 🔍 Debugging Redis

### Common Issues

#### 1. Redis Connection Failed
```bash
# Check if Redis is running
docker-compose ps redis

# Check Redis logs
docker-compose logs redis

# Test Redis connection
docker-compose exec redis redis-cli ping
```

#### 2. Rate Limiting Not Working
```bash
# Check rate limit keys
docker-compose exec redis redis-cli KEYS "*rate_limit*"

# View specific user's rate limits
docker-compose exec redis redis-cli KEYS "*:USER_ID:*"

# Check verified tweets
docker-compose exec redis redis-cli SMEMBERS verified_tweets:USER_ID
```

#### 3. Redis Commander Not Accessible
```bash
# Check if port is exposed
docker-compose ps redis-commander

# Check Redis Commander logs
docker-compose logs redis-commander

# Verify network connectivity
docker-compose exec redis-commander ping redis
```

### Useful Redis Commands

#### Rate Limiting Debug
```bash
# List all rate limit keys
KEYS "*rate_limit*"

# View rate limit data for a user
ZRANGE verify_rate_limit:USER_ID: 0 -1 WITHSCORES

# Check verified tweets
SMEMBERS verified_tweets:USER_ID

# Get key expiration
TTL verify_rate_limit:USER_ID:
```

#### Performance Monitoring
```bash
# Redis info
INFO

# Memory usage
INFO memory

# Connected clients
INFO clients

# Database size
DBSIZE
```

## 🛠️ Advanced Configuration

### Redis Persistence
```yaml
redis:
  command: redis-server --appendonly yes --requirepass redis_password
  volumes:
    - redis_data:/data
```

### Redis Commander Configuration
```yaml
redis-commander:
  environment:
    - REDIS_HOSTS=local:redis:6379:0:redis_password
    - HTTP_USER=admin
    - HTTP_PASSWORD=admin123
```

### Custom Redis Configuration
Create `redis.conf` for advanced settings:
```bash
# Memory limits
maxmemory 256mb
maxmemory-policy allkeys-lru

# Persistence
save 900 1
save 300 10
save 60 10000

# Security
requirepass redis_password
```

## 📊 Performance Monitoring

### Key Metrics to Watch
- **Memory Usage**: Monitor Redis memory consumption
- **Connection Count**: Track active connections
- **Command Rate**: Monitor Redis operations per second
- **Key Count**: Track number of rate limit keys

### Alerting
```bash
# Set up monitoring script
#!/bin/bash
REDIS_MEMORY=$(docker-compose exec redis redis-cli info memory | grep used_memory_human)
REDIS_KEYS=$(docker-compose exec redis redis-cli dbsize)

echo "Redis Memory: $REDIS_MEMORY"
echo "Total Keys: $REDIS_KEYS"
```

## 🔒 Security Considerations

### Network Security
- Redis only accessible within Docker network
- Password authentication enabled
- No direct external access

### Data Security
- Rate limit data automatically expires
- No sensitive user data stored in Redis
- Encrypted connections in production

### Access Control
- Redis Commander requires authentication
- Admin-only Discord commands
- Audit logging for all operations

## 🚀 Production Deployment

### Environment Variables
```bash
# Production Redis settings
REDIS_HOST=your-redis-host
REDIS_PORT=6379
REDIS_PASSWORD=your-secure-password

# Bot settings
NODE_ENV=production
DISCORD_TOKEN=your-bot-token
```

### Health Checks
```bash
# Add to your monitoring
curl -f http://localhost:8082/health || exit 1
docker-compose exec redis redis-cli ping || exit 1
```

### Backup Strategy
```bash
# Backup Redis data
docker-compose exec redis redis-cli BGSAVE

# Backup volume
docker run --rm -v engagement-bot_redis_data:/data -v $(pwd):/backup alpine tar czf /backup/redis-backup.tar.gz -C /data .
```

## 📝 Troubleshooting Guide

### Redis Won't Start
```bash
# Check port conflicts
netstat -tulpn | grep 6379

# Check Docker logs
docker-compose logs redis

# Reset Redis volume
docker-compose down
docker volume rm engagement-bot_redis_data
docker-compose up -d
```

### Rate Limiting Issues
```bash
# Check Redis connection in bot
docker-compose logs bot | grep REDIS

# Verify rate limit keys
docker-compose exec redis redis-cli KEYS "*"

# Reset all rate limits (emergency)
docker-compose exec redis redis-cli FLUSHDB
```

### Performance Issues
```bash
# Check Redis memory
docker-compose exec redis redis-cli info memory

# Monitor slow queries
docker-compose exec redis redis-cli SLOWLOG GET 10

# Check key expiration
docker-compose exec redis redis-cli KEYS "*" | xargs -I {} docker-compose exec redis redis-cli TTL {}
```

## 🎯 Best Practices

1. **Monitor Memory Usage**: Set up alerts for Redis memory
2. **Regular Backups**: Backup Redis data regularly
3. **Key Expiration**: Ensure rate limit keys expire properly
4. **Health Checks**: Monitor Redis health continuously
5. **Logging**: Keep detailed logs for debugging
6. **Security**: Use strong passwords and network isolation
7. **Performance**: Monitor Redis performance metrics
8. **Documentation**: Keep this guide updated

## 🔄 Maintenance

### Regular Tasks
- [ ] Monitor Redis memory usage
- [ ] Check for expired keys
- [ ] Review rate limit effectiveness
- [ ] Update Redis Commander if needed
- [ ] Backup Redis data
- [ ] Review security settings

### Emergency Procedures
- [ ] Reset rate limits if needed
- [ ] Restart Redis if unresponsive
- [ ] Clear all data if corrupted
- [ ] Check network connectivity
- [ ] Verify Docker configuration 