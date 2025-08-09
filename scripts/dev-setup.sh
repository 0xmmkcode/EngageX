#!/bin/bash

# Development Setup Script for Engagement Bot
# This script sets up the complete development environment

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_header() {
    echo -e "\n${BLUE}================================================${NC}"
    echo -e "${BLUE} $1${NC}"
    echo -e "${BLUE}================================================${NC}\n"
}

# Check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Wait for service to be ready
wait_for_service() {
    local service_name=$1
    local port=$2
    local max_attempts=30
    local attempt=0

    print_status "Waiting for $service_name to be ready on port $port..."
    
    while [ $attempt -lt $max_attempts ]; do
        if nc -z localhost $port 2>/dev/null; then
            print_success "$service_name is ready!"
            return 0
        fi
        
        attempt=$((attempt + 1))
        echo -n "."
        sleep 2
    done
    
    print_error "$service_name failed to start within expected time"
    return 1
}

# Main setup function
main() {
    print_header "🚀 Engagement Bot Development Setup"
    
    # Check prerequisites
    print_header "📋 Checking Prerequisites"
    
    if ! command_exists node; then
        print_error "Node.js is not installed. Please install Node.js v20+ first."
        exit 1
    fi
    
    NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 20 ]; then
        print_error "Node.js version must be 20 or higher. Current version: $(node --version)"
        exit 1
    fi
    print_success "Node.js $(node --version) ✓"
    
    if ! command_exists npm; then
        print_error "npm is not installed. Please install npm first."
        exit 1
    fi
    print_success "npm $(npm --version) ✓"
    
    if ! command_exists docker; then
        print_error "Docker is not installed. Please install Docker first."
        exit 1
    fi
    print_success "Docker $(docker --version | cut -d' ' -f3 | cut -d',' -f1) ✓"
    
    if ! command_exists docker-compose; then
        print_error "Docker Compose is not installed. Please install Docker Compose first."
        exit 1
    fi
    print_success "Docker Compose $(docker-compose --version | cut -d' ' -f4 | cut -d',' -f1) ✓"

    # Check if we're in the right directory
    if [ ! -f "package.json" ] || [ ! -d "admin-dashboard" ]; then
        print_error "Please run this script from the engagement-bot root directory"
        exit 1
    fi

    # Install dependencies
    print_header "📦 Installing Dependencies"
    
    print_status "Installing root dependencies..."
    npm install
    print_success "Root dependencies installed"
    
    print_status "Installing admin dashboard dependencies..."
    cd admin-dashboard
    npm install
    cd ..
    print_success "Admin dashboard dependencies installed"

    # Create environment files
    print_header "🔧 Setting up Environment Files"
    
    # Create root .env file
    if [ ! -f ".env" ]; then
        print_status "Creating root .env file..."
        if [ -f "env.example" ]; then
            cp env.example .env
            print_success "Root .env file created from template"
        else
            cat > .env << 'EOF'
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

# Internal Communication
INTERNAL_BOT_PORT=3002

# Environment
NODE_ENV=development
EOF
            print_success "Root .env file created"
        fi
    else
        print_warning "Root .env file already exists, skipping..."
    fi

    # Create admin dashboard .env file
    if [ ! -f "admin-dashboard/.env" ]; then
        print_status "Creating admin dashboard .env file..."
        if [ -f "admin-dashboard/env.example" ]; then
            cp admin-dashboard/env.example admin-dashboard/.env
            print_success "Admin dashboard .env file created from template"
        else
            cat > admin-dashboard/.env << 'EOF'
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
EOF
            print_success "Admin dashboard .env file created"
        fi
    else
        print_warning "Admin dashboard .env file already exists, skipping..."
    fi

    # Start infrastructure services
    print_header "🏗️ Starting Infrastructure Services"
    
    print_status "Starting MongoDB, Redis, and management tools..."
    docker-compose up -d mongo redis redis-commander mongo-express
    
    # Wait for services to be ready
    wait_for_service "MongoDB" 27019
    wait_for_service "Redis" 6379
    
    print_success "Infrastructure services are running!"
    
    # Initialize database
    print_header "🗄️ Initializing Database"
    
    print_status "Waiting a bit more for MongoDB to fully initialize..."
    sleep 10
    
    print_status "Creating default settings..."
    if node scripts/initializeSettings.js; then
        print_success "Default settings created successfully!"
    else
        print_warning "Settings initialization completed (may already exist)"
    fi
    
    print_status "Creating default admin user..."
    if node scripts/create-admin.js; then
        print_success "Default admin user created successfully!"
    else
        print_warning "Admin user creation completed (may already exist)"
    fi

    # Verify setup
    print_header "✅ Verifying Setup"
    
    print_status "Verifying database settings..."
    if node scripts/verifySettings.js; then
        print_success "Database settings verified!"
    else
        print_error "Database verification failed"
        exit 1
    fi

    # Display final information
    print_header "🎉 Setup Complete!"
    
    echo -e "${GREEN}Your development environment is ready!${NC}\n"
    
    echo -e "${BLUE}📊 Service URLs:${NC}"
    echo -e "  • Bot API:          http://localhost:3001"
    echo -e "  • Admin Dashboard:  http://localhost:3000"
    echo -e "  • MongoDB Express:  http://localhost:8081 (mouad/mouad)"
    echo -e "  • Redis Commander:  http://localhost:8082 (admin/admin123)"
    
    echo -e "\n${BLUE}🔑 Default Admin Credentials:${NC}"
    echo -e "  • Username: ${GREEN}admin${NC}"
    echo -e "  • Password: ${GREEN}admin123${NC}"
    echo -e "  • ${YELLOW}⚠️  Change password after first login!${NC}"
    
    echo -e "\n${BLUE}🚀 Next Steps:${NC}"
    echo -e "  1. Update Discord bot token in .env file"
    echo -e "  2. Set your Discord server ID and channel ID"
    echo -e "  3. Start the bot: ${GREEN}npm run dev${NC}"
    echo -e "  4. Start the dashboard: ${GREEN}cd admin-dashboard && npm run dev${NC}"
    echo -e "  5. Access admin dashboard and change default password"
    
    echo -e "\n${BLUE}📚 Documentation:${NC}"
    echo -e "  • Development Guide: README-DEV.md"
    echo -e "  • Production Guide:  README-PROD.md"
    
    echo -e "\n${BLUE}🛠️ Development Commands:${NC}"
    echo -e "  • ${GREEN}npm run dev${NC}          - Start API server"
    echo -e "  • ${GREEN}npm run bot-only${NC}     - Start bot only"
    echo -e "  • ${GREEN}npm run create-admin${NC} - Create admin user"
    echo -e "  • ${GREEN}docker-compose logs${NC}  - View service logs"
    
    print_success "Happy coding! 🎉"
}

# Handle script interruption
cleanup() {
    print_warning "\nSetup interrupted. Cleaning up..."
    docker-compose down 2>/dev/null || true
    exit 1
}

trap cleanup INT TERM

# Run main function
main "$@"