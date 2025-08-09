# 🚦 Rate Limiting System

A comprehensive per-user rate limiting system using Redis to prevent spam and abuse in the Discord bot.

## 🏗️ Architecture

### Core Components

1. **RateLimiter Class** (`utils/rateLimiter.js`)
   - Redis-based rate limiting with sliding windows
   - Per-user, per-action, and per-tweet rate limiting
   - Automatic cleanup of expired data

2. **Rate Limit Middleware** (`utils/rateLimitMiddleware.js`)
   - Discord command middleware for rate limiting
   - Customizable error messages
   - Fail-open design (allows requests if Redis is down)

3. **Admin Commands** (`commands/ratelimit.js`)
   - View rate limit information
   - Reset rate limits for users
   - List all rate limit keys

## 📊 Rate Limit Configurations

| Action | Window | Max Attempts | Description |
|--------|--------|--------------|-------------|
| `verify` | 1 hour | 1 | Verify command per hour per user |
| `general` | 1 minute | 5 | General commands per minute per user |
| `api` | 5 minutes | 10 | API calls per 5 minutes per user |

## 🔧 Implementation Details

### Redis Data Structure

```
verify_rate_limit:userId:tweetUrl -> Sorted Set (timestamp -> attempt_id)
general_rate_limit:userId: -> Sorted Set (timestamp -> attempt_id)
api_rate_limit:userId: -> Sorted Set (timestamp -> attempt_id)
verified_tweets:userId -> Set (tweet_urls)
```

### Key Features

- ✅ **Sliding Window**: Uses Redis sorted sets for accurate time-based limiting
- ✅ **Per-Tweet Limiting**: Prevents multiple verifications of the same tweet
- ✅ **Automatic Cleanup**: Expires old data to prevent memory bloat
- ✅ **Fail-Open**: Allows requests if Redis is unavailable
- ✅ **Admin Controls**: Full admin interface for managing rate limits
- ✅ **Comprehensive Logging**: Detailed logs for debugging

## 🚀 Usage

### For Users

```bash
# Normal verification (rate limited to 1 per hour)
/verify

# If rate limited, user sees:
⏰ Rate Limited! You've reached the maximum attempts for this action.

Try again in: 45 minutes
Reset time: 2:30 PM
```

### For Administrators

```bash
# Check rate limit info for a user
/ratelimit info @username

# Reset rate limits for a user
/ratelimit reset @username

# List all rate limit keys for a user
/ratelimit list @username
```

## 🔒 Security Features

### Anti-Spam Protection
- **Per-User Limits**: Each user has individual rate limits
- **Per-Action Limits**: Different limits for different actions
- **Per-Tweet Limits**: Can't verify the same tweet multiple times
- **Time-Based Windows**: Sliding windows prevent gaming the system

### Admin Controls
- **View Rate Limits**: Admins can see current rate limit status
- **Reset Rate Limits**: Admins can reset limits for legitimate users
- **Audit Trail**: All rate limit actions are logged

## 📈 Monitoring

### Logs to Watch

```bash
# Rate limit checks
[RATE_LIMITER] Checking rate limit for user username (123456789), action: verify

# Rate limit violations
[RATE_LIMITER] User username (123456789) is rate limited for verify. Retry after 45 minutes

# Admin actions
[RATE_LIMIT_ADMIN] Admin admin_username used reset command for user username
```

### Redis Commands for Debugging

```bash
# Check all rate limit keys for a user
redis-cli KEYS "*:123456789:*"

# View rate limit data for verify action
redis-cli ZRANGE verify_rate_limit:123456789: 0 -1 WITHSCORES

# Check verified tweets for a user
redis-cli SMEMBERS verified_tweets:123456789
```

## 🛠️ Configuration

### Environment Variables

```bash
# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password

# Rate Limit Overrides (optional)
VERIFY_RATE_LIMIT_WINDOW=3600
VERIFY_RATE_LIMIT_MAX_ATTEMPTS=1
```

### Docker Configuration

The system includes Redis in the Docker Compose setup:

```yaml
redis:
  image: redis:7-alpine
  restart: always
  ports:
    - "6379:6379"
  volumes:
    - redis_data:/data
  command: redis-server --appendonly yes
```

## 🔄 Rate Limit Flow

1. **User executes command** (e.g., `/verify`)
2. **Middleware checks rate limit** in Redis
3. **If rate limited**: Return error message with retry time
4. **If not rate limited**: Record attempt and continue
5. **Command executes** normally
6. **Success**: Mark tweet as verified (if applicable)

## 🚨 Error Handling

### Redis Connection Failures
- **Fail-Open**: Commands work normally if Redis is down
- **Logging**: All Redis errors are logged for monitoring
- **Graceful Degradation**: System continues to function

### Rate Limit Errors
- **Clear Messages**: Users get specific retry times
- **Admin Notifications**: Admins can see rate limit violations
- **Automatic Recovery**: Limits reset automatically after window

## 📊 Performance Considerations

### Redis Optimization
- **Sorted Sets**: Efficient time-based queries
- **TTL**: Automatic cleanup prevents memory bloat
- **Connection Pooling**: Reuses Redis connections

### Memory Usage
- **Per-User Keys**: Minimal memory per user
- **Automatic Expiration**: Old data is cleaned up
- **Efficient Storage**: Uses Redis data structures optimally

## 🔧 Troubleshooting

### Common Issues

1. **Rate limits not working**
   - Check Redis connection
   - Verify environment variables
   - Check logs for errors

2. **Users getting rate limited too quickly**
   - Adjust rate limit configurations
   - Check for multiple bot instances
   - Verify Redis data integrity

3. **Redis connection errors**
   - Check Redis server status
   - Verify network connectivity
   - Check Redis configuration

### Debug Commands

```bash
# Check Redis connection
redis-cli PING

# View all rate limit keys
redis-cli KEYS "*rate_limit*"

# Monitor Redis commands
redis-cli MONITOR
```

## 🎯 Best Practices

1. **Monitor Rate Limits**: Watch for unusual patterns
2. **Adjust Limits**: Tune based on actual usage
3. **Admin Oversight**: Regularly check rate limit status
4. **Logging**: Keep detailed logs for debugging
5. **Testing**: Test rate limits in development environment

## 📝 Future Enhancements

- [ ] **Dynamic Rate Limits**: Adjust based on user behavior
- [ ] **Whitelist System**: Exempt trusted users
- [ ] **Rate Limit Analytics**: Dashboard for monitoring
- [ ] **Custom Windows**: Configurable time windows
- [ ] **Rate Limit Notifications**: Alert admins of violations 