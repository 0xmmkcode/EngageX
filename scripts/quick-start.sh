#!/bin/bash

# Quick Start Script for Engagement Bot Development
# This script starts the development environment quickly

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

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

# Check if setup has been run
check_setup() {
    if [ ! -f ".env" ] || [ ! -f "admin-dashboard/.env" ]; then
        print_error "Environment not set up. Please run './scripts/dev-setup.sh' first."
        exit 1
    fi
    
    if [ ! -d "node_modules" ] || [ ! -d "admin-dashboard/node_modules" ]; then
        print_error "Dependencies not installed. Please run './scripts/dev-setup.sh' first."
        exit 1
    fi
}

# Start services
start_services() {
    print_header "🚀 Starting Development Services"
    
    print_status "Starting infrastructure services..."
    docker-compose up -d mongo redis redis-commander mongo-express
    
    print_success "Infrastructure services started!"
    
    echo -e "\n${GREEN}✅ Development environment is ready!${NC}\n"
    
    echo -e "${BLUE}📊 Service URLs:${NC}"
    echo -e "  • Bot API:          http://localhost:3001 (run: ${GREEN}npm run dev${NC})"
    echo -e "  • Admin Dashboard:  http://localhost:3000 (run: ${GREEN}cd admin-dashboard && npm run dev${NC})"
    echo -e "  • MongoDB Express:  http://localhost:8081 (mouad/mouad)"
    echo -e "  • Redis Commander:  http://localhost:8082 (admin/admin123)"
    
    echo -e "\n${BLUE}🚀 Next Steps:${NC}"
    echo -e "  1. Start bot API:       ${GREEN}npm run dev${NC}"
    echo -e "  2. Start dashboard:     ${GREEN}cd admin-dashboard && npm run dev${NC}"
    echo -e "  3. Configure Discord bot token in .env"
    
    echo -e "\n${BLUE}🛠️ Useful Commands:${NC}"
    echo -e "  • View logs:           ${GREEN}docker-compose logs -f${NC}"
    echo -e "  • Stop services:       ${GREEN}docker-compose down${NC}"
    echo -e "  • Reset environment:   ${GREEN}./scripts/reset-dev.sh${NC}"
    echo -e "  • Create admin:        ${GREEN}npm run create-admin${NC}"
}

# Stop services
stop_services() {
    print_header "🛑 Stopping Development Services"
    docker-compose down
    print_success "All services stopped!"
}

# Show status
show_status() {
    print_header "📊 Service Status"
    docker-compose ps
}

# Show logs
show_logs() {
    print_header "📝 Service Logs"
    docker-compose logs -f
}

# Main function
main() {
    case "${1:-start}" in
        "start")
            check_setup
            start_services
            ;;
        "stop")
            stop_services
            ;;
        "status")
            show_status
            ;;
        "logs")
            show_logs
            ;;
        "restart")
            stop_services
            check_setup
            start_services
            ;;
        *)
            echo -e "${BLUE}Engagement Bot Quick Start${NC}\n"
            echo "Usage: $0 {start|stop|status|logs|restart}"
            echo ""
            echo "Commands:"
            echo "  start   - Start development services (default)"
            echo "  stop    - Stop all services"
            echo "  status  - Show service status"
            echo "  logs    - Show service logs"
            echo "  restart - Restart all services"
            echo ""
            echo "Note: Run './scripts/dev-setup.sh' first if this is your first time."
            exit 1
            ;;
    esac
}

# Run main function
main "$@"