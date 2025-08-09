# Engagement Bot - Production Deployment Guide

Complete guide for deploying the Engagement Bot to production environments with high availability, security, and monitoring.

## 🏗️ Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Load Balancer │    │   Reverse Proxy │    │   Monitoring    │
│    (Nginx)      │───▶│    (Nginx)      │───▶│  (Prometheus)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                       ┌────────┴────────┐
                       │                 │
                ┌──────▼──────┐   ┌──────▼──────┐
                │ Bot Service │   │ Dashboard   │
                │   (Node.js) │   │  (Next.js)  │
                └──────┬──────┘   └──────┬──────┘
                       │                 │
                ┌──────▼─────────────────▼──────┐
                │         Database Cluster      │
                │  ┌─────────┐  ┌─────────┐    │
                │  │ MongoDB │  │  Redis  │    │
                │  │ Replica │  │ Cluster │    │
                │  └─────────┘  └─────────┘    │
                └───────────────────────────────┘
```

## 🚀 Deployment Options

### Option 1: Docker Compose (Recommended)

Best for small to medium deployments with single-server setup.

### Option 2: Kubernetes

Best for large-scale deployments with auto-scaling and high availability.

### Option 3: Cloud Services

Best for managed infrastructure (AWS ECS, Google Cloud Run, Azure Container Instances).

## 📦 Docker Compose Production Setup

### 1. Server Preparation

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify installation
docker --version
docker-compose --version
```

### 2. Application Setup

```bash
# Clone repository
git clone <your-repo-url>
cd engagement-bot

# Create production environment file
cp .env.example .env
cp admin-dashboard/.env.example admin-dashboard/.env

# Edit environment files (see configuration section)
nano .env
nano admin-dashboard/.env
```

### 3. Production Docker Compose

Create `docker-compose.prod.yml`:

```yaml
version: '3.8'

services:
  bot:
    build: 
      context: .
      dockerfile: Dockerfile
    restart: unless-stopped
    env_file: .env
    ports:
      - "3001:3001"
    depends_on:
      - mongo
      - redis
    environment:
      - NODE_ENV=production
    volumes:
      - ./logs:/app/logs
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3001/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    deploy:
      resources:
        limits:
          cpus: '1.0'
          memory: 1G
        reservations:
          cpus: '0.5'
          memory: 512M

  admin-dashboard:
    build:
      context: ./admin-dashboard
      dockerfile: Dockerfile
    restart: unless-stopped
    ports:
      - "3000:3000"
    env_file: ./admin-dashboard/.env
    environment:
      - NODE_ENV=production
    depends_on:
      - mongo
      - redis
      - bot
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    deploy:
      resources:
        limits:
          cpus: '0.5'
          memory: 512M

  mongo:
    image: mongo:7
    restart: unless-stopped
    environment:
      - MONGO_INITDB_ROOT_USERNAME=${MONGO_ROOT_USERNAME}
      - MONGO_INITDB_ROOT_PASSWORD=${MONGO_ROOT_PASSWORD}
      - MONGO_INITDB_DATABASE=engagement_bot
    ports:
      - "27017:27017"
    volumes:
      - mongo_data:/data/db
      - mongo_config:/data/configdb
      - ./mongo-init.js:/docker-entrypoint-initdb.d/mongo-init.js:ro
      - ./backups:/backups
    command: mongod --auth --replSet rs0
    deploy:
      resources:
        limits:
          cpus: '1.0'
          memory: 2G

  redis:
    image: redis:7-alpine
    restart: unless-stopped
    command: redis-server --appendonly yes --requirepass ${REDIS_PASSWORD} --maxmemory 256mb --maxmemory-policy allkeys-lru
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    deploy:
      resources:
        limits:
          cpus: '0.5'
          memory: 256M

  nginx:
    image: nginx:alpine
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/ssl:/etc/nginx/ssl:ro
      - ./logs/nginx:/var/log/nginx
    depends_on:
      - bot
      - admin-dashboard

  # Monitoring
  prometheus:
    image: prom/prometheus:latest
    restart: unless-stopped
    ports:
      - "9090:9090"
    volumes:
      - ./monitoring/prometheus.yml:/etc/prometheus/prometheus.yml:ro
      - prometheus_data:/prometheus

  grafana:
    image: grafana/grafana:latest
    restart: unless-stopped
    ports:
      - "3001:3000"
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=${GRAFANA_ADMIN_PASSWORD}
    volumes:
      - grafana_data:/var/lib/grafana
      - ./monitoring/grafana:/etc/grafana/provisioning

volumes:
  mongo_data:
  mongo_config:
  redis_data:
  prometheus_data:
  grafana_data:

networks:
  default:
    driver: bridge
```

### 4. Nginx Configuration

Create `nginx/nginx.conf`:

```nginx
events {
    worker_connections 1024;
}

http {
    upstream bot_backend {
        server bot:3001;
    }

    upstream dashboard_backend {
        server admin-dashboard:3000;
    }

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=dashboard:10m rate=5r/s;

    # SSL Configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;

    # Dashboard
    server {
        listen 80;
        listen 443 ssl http2;
        server_name your-dashboard-domain.com;

        ssl_certificate /etc/nginx/ssl/dashboard.crt;
        ssl_certificate_key /etc/nginx/ssl/dashboard.key;

        # Redirect HTTP to HTTPS
        if ($scheme != "https") {
            return 301 https://$server_name$request_uri;
        }

        location / {
            limit_req zone=dashboard burst=20 nodelay;
            proxy_pass http://dashboard_backend;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }

    # API
    server {
        listen 80;
        listen 443 ssl http2;
        server_name your-api-domain.com;

        ssl_certificate /etc/nginx/ssl/api.crt;
        ssl_certificate_key /etc/nginx/ssl/api.key;

        # Redirect HTTP to HTTPS
        if ($scheme != "https") {
            return 301 https://$server_name$request_uri;
        }

        location / {
            limit_req zone=api burst=50 nodelay;
            proxy_pass http://bot_backend;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }
    }
}
```

## 🔐 Security Configuration

### 1. Environment Variables

Production `.env`:

```bash
# Discord Configuration
DISCORD_TOKEN=your_production_discord_token
CLIENT_ID=your_discord_client_id
GUILD_ID=your_discord_server_id

# Database Configuration (Use strong credentials!)
MONGO_ROOT_USERNAME=admin_user
MONGO_ROOT_PASSWORD=super_secure_password_123!
MONGO_URI=mongodb://admin_user:super_secure_password_123!@mongo:27017/engagement_bot?authSource=admin

# Redis Configuration
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=redis_super_secure_password_456!

# API Configuration
API_PORT=3001
BOT_API_URL=https://your-api-domain.com
ADMIN_DASHBOARD_URL=https://your-dashboard-domain.com

# Security
JWT_SECRET=your_super_secure_jwt_secret_789!
SESSION_SECRET=your_session_secret_abc!

# Environment
NODE_ENV=production

# Monitoring
GRAFANA_ADMIN_PASSWORD=grafana_admin_password_def!
```

### 2. SSL Certificates

```bash
# Create SSL certificates directory
mkdir -p nginx/ssl

# Generate self-signed certificates (for testing)
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout nginx/ssl/dashboard.key \
  -out nginx/ssl/dashboard.crt

openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout nginx/ssl/api.key \
  -out nginx/ssl/api.crt

# Or use Let's Encrypt (recommended)
# Install certbot and get certificates
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-dashboard-domain.com -d your-api-domain.com
```

### 3. Firewall Configuration

```bash
# Configure UFW firewall
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow ssh
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable

# Optional: Allow specific monitoring ports
sudo ufw allow 9090/tcp  # Prometheus
sudo ufw allow 3001/tcp  # Grafana
```

## 🚀 Deployment Process

### 1. Initial Deployment

```bash
# Build and start services
docker-compose -f docker-compose.prod.yml up -d --build

# Initialize database and create admin
docker-compose -f docker-compose.prod.yml exec bot node scripts/initializeSettings.js
docker-compose -f docker-compose.prod.yml exec bot node scripts/create-admin.js

# Check service health
docker-compose -f docker-compose.prod.yml ps
docker-compose -f docker-compose.prod.yml logs
```

### 2. Updates and Rollbacks

```bash
# Update application
git pull origin main

# Rebuild and restart services
docker-compose -f docker-compose.prod.yml build --no-cache
docker-compose -f docker-compose.prod.yml up -d

# Rollback if needed
git checkout previous_commit_hash
docker-compose -f docker-compose.prod.yml up -d --build
```

### 3. Zero-Downtime Deployment

```bash
# Create deployment script
cat > deploy.sh << 'EOF'
#!/bin/bash
set -e

echo "Starting deployment..."

# Pull latest changes
git pull origin main

# Build new images
docker-compose -f docker-compose.prod.yml build --no-cache

# Rolling update
docker-compose -f docker-compose.prod.yml up -d --no-deps bot
sleep 30
docker-compose -f docker-compose.prod.yml up -d --no-deps admin-dashboard

echo "Deployment completed!"
EOF

chmod +x deploy.sh
```

## 📊 Monitoring and Logging

### 1. Prometheus Configuration

Create `monitoring/prometheus.yml`:

```yaml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'bot-api'
    static_configs:
      - targets: ['bot:3001']
    metrics_path: '/metrics'

  - job_name: 'admin-dashboard'
    static_configs:
      - targets: ['admin-dashboard:3000']
    metrics_path: '/api/metrics'

  - job_name: 'nginx'
    static_configs:
      - targets: ['nginx:9113']

  - job_name: 'mongodb'
    static_configs:
      - targets: ['mongo:9216']

  - job_name: 'redis'
    static_configs:
      - targets: ['redis:9121']
```

### 2. Log Management

```bash
# Create log rotation configuration
sudo cat > /etc/logrotate.d/engagement-bot << 'EOF'
/path/to/engagement-bot/logs/*.log {
    daily
    missingok
    rotate 52
    compress
    delaycompress
    notifempty
    create 644 root root
    postrotate
        docker-compose -f /path/to/engagement-bot/docker-compose.prod.yml restart nginx
    endscript
}
EOF
```

### 3. Health Checks

Create health check endpoints and monitoring scripts:

```bash
# Health check script
cat > health-check.sh << 'EOF'
#!/bin/bash

# Check bot API
if ! curl -f http://localhost:3001/health > /dev/null 2>&1; then
    echo "Bot API is down!" | mail -s "Alert: Bot API Down" admin@yourdomain.com
    docker-compose -f docker-compose.prod.yml restart bot
fi

# Check dashboard
if ! curl -f http://localhost:3000 > /dev/null 2>&1; then
    echo "Dashboard is down!" | mail -s "Alert: Dashboard Down" admin@yourdomain.com
    docker-compose -f docker-compose.prod.yml restart admin-dashboard
fi
EOF

# Add to crontab
echo "*/5 * * * * /path/to/engagement-bot/health-check.sh" | crontab -
```

## 💾 Backup and Recovery

### 1. Database Backup

```bash
# Create backup script
cat > backup.sh << 'EOF'
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups"

# MongoDB backup
docker exec engagement-bot-mongo-1 mongodump --authenticationDatabase admin -u admin_user -p super_secure_password_123! --out /backups/mongo_$DATE

# Redis backup
docker exec engagement-bot-redis-1 redis-cli -a redis_super_secure_password_456! --rdb /data/dump_$DATE.rdb

# Compress backups
tar -czf $BACKUP_DIR/engagement-bot-backup-$DATE.tar.gz $BACKUP_DIR/mongo_$DATE $BACKUP_DIR/dump_$DATE.rdb

# Clean old backups (keep 30 days)
find $BACKUP_DIR -name "engagement-bot-backup-*.tar.gz" -mtime +30 -delete

echo "Backup completed: engagement-bot-backup-$DATE.tar.gz"
EOF

# Schedule daily backups
echo "0 2 * * * /path/to/engagement-bot/backup.sh" | crontab -
```

### 2. Recovery Process

```bash
# Stop services
docker-compose -f docker-compose.prod.yml down

# Restore MongoDB
tar -xzf engagement-bot-backup-YYYYMMDD_HHMMSS.tar.gz
docker-compose -f docker-compose.prod.yml up -d mongo
docker exec engagement-bot-mongo-1 mongorestore --authenticationDatabase admin -u admin_user -p super_secure_password_123! /backups/mongo_YYYYMMDD_HHMMSS

# Restore Redis
docker exec engagement-bot-redis-1 redis-cli -a redis_super_secure_password_456! --rdb /data/dump_YYYYMMDD_HHMMSS.rdb

# Start all services
docker-compose -f docker-compose.prod.yml up -d
```

## 🔧 Performance Optimization

### 1. Resource Limits

Adjust Docker resource limits based on your server capacity:

```yaml
# In docker-compose.prod.yml
deploy:
  resources:
    limits:
      cpus: '2.0'      # Increase for high-traffic
      memory: 4G       # Increase for large datasets
    reservations:
      cpus: '1.0'
      memory: 2G
```

### 2. Database Optimization

```javascript
// MongoDB optimization
// Create indexes for better performance
db.settings.createIndex({ "users.discordId": 1 })
db.settings.createIndex({ "users.twitterHandle": 1 })
db.admins.createIndex({ "username": 1 })
db.admins.createIndex({ "email": 1 })

// Redis optimization
// Configure memory policy
CONFIG SET maxmemory-policy allkeys-lru
CONFIG SET maxmemory 512mb
```

### 3. Application Optimization

- Enable Redis caching for frequent queries
- Use connection pooling for database connections
- Implement rate limiting to prevent abuse
- Optimize Discord API calls with batching
- Use CDN for static assets

## 🚨 Troubleshooting

### Common Production Issues

1. **High Memory Usage**:
   ```bash
   # Check memory usage
   docker stats
   
   # Restart services if needed
   docker-compose -f docker-compose.prod.yml restart
   ```

2. **Database Connection Issues**:
   ```bash
   # Check MongoDB logs
   docker-compose -f docker-compose.prod.yml logs mongo
   
   # Test connection
   docker exec -it engagement-bot-mongo-1 mongosh -u admin_user -p super_secure_password_123! --authenticationDatabase admin
   ```

3. **SSL Certificate Issues**:
   ```bash
   # Renew Let's Encrypt certificates
   sudo certbot renew
   
   # Restart nginx
   docker-compose -f docker-compose.prod.yml restart nginx
   ```

### Emergency Procedures

1. **Complete System Failure**:
   ```bash
   # Stop all services
   docker-compose -f docker-compose.prod.yml down
   
   # Restore from backup
   ./restore.sh backup-date
   
   # Start services
   docker-compose -f docker-compose.prod.yml up -d
   ```

2. **Data Corruption**:
   ```bash
   # Stop affected service
   docker-compose -f docker-compose.prod.yml stop mongo
   
   # Repair MongoDB
   docker run --rm -v engagement-bot_mongo_data:/data/db mongo mongod --repair
   
   # Restart service
   docker-compose -f docker-compose.prod.yml start mongo
   ```

## 📈 Scaling

### Horizontal Scaling

For high-traffic deployments:

1. **Load Balancer Setup**:
   - Use multiple bot instances
   - Implement sticky sessions for dashboard
   - Use external MongoDB cluster
   - Use Redis cluster

2. **Kubernetes Deployment**:
   - Convert to Kubernetes manifests
   - Use Helm charts for management
   - Implement auto-scaling policies
   - Use persistent volumes

### Vertical Scaling

For single-server optimization:

1. **Resource Allocation**:
   - Increase server CPU/RAM
   - Optimize Docker resource limits
   - Use SSD storage for databases
   - Enable swap if needed

## 🔒 Security Checklist

- [ ] Strong passwords for all services
- [ ] SSL certificates properly configured
- [ ] Firewall rules in place
- [ ] Regular security updates
- [ ] Log monitoring enabled
- [ ] Backup system tested
- [ ] Access controls implemented
- [ ] Environment variables secured
- [ ] Network segmentation configured
- [ ] Intrusion detection system

## 📞 Support

For production issues:

1. Check monitoring dashboards
2. Review application logs
3. Verify service health
4. Check resource utilization
5. Contact system administrator

---

**Production deployment requires careful planning and testing. Always test in staging environment first!**