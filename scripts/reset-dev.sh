#!/bin/bash

# Reset Development Environment Script
# This script resets the development environment to a clean state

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

main() {
    print_header "🔄 Resetting Development Environment"
    
    # Confirm with user
    echo -e "${YELLOW}This will:${NC}"
    echo "  • Stop all Docker containers"
    echo "  • Remove all Docker volumes (DATABASE WILL BE LOST)"
    echo "  • Clean node_modules"
    echo "  • Reset environment files"
    echo ""
    read -p "Are you sure you want to continue? (y/N): " -n 1 -r
    echo
    
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_status "Operation cancelled"
        exit 0
    fi
    
    # Stop and remove all containers and volumes
    print_header "🛑 Stopping Services"
    print_status "Stopping all Docker containers..."
    docker-compose down -v --remove-orphans 2>/dev/null || true
    print_success "All containers stopped and volumes removed"
    
    # Clean Docker images (optional)
    read -p "Remove Docker images as well? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        print_status "Removing Docker images..."
        docker-compose down --rmi all 2>/dev/null || true
        print_success "Docker images removed"
    fi
    
    # Clean node_modules
    print_header "🧹 Cleaning Dependencies"
    print_status "Removing node_modules..."
    rm -rf node_modules
    rm -rf admin-dashboard/node_modules
    print_success "Dependencies cleaned"
    
    # Reset environment files
    print_header "🔧 Resetting Environment Files"
    read -p "Reset environment files? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        print_status "Backing up existing .env files..."
        [ -f .env ] && mv .env .env.backup.$(date +%Y%m%d_%H%M%S)
        [ -f admin-dashboard/.env ] && mv admin-dashboard/.env admin-dashboard/.env.backup.$(date +%Y%m%d_%H%M%S)
        print_success "Environment files backed up and reset"
    fi
    
    # Clean logs
    print_header "📝 Cleaning Logs"
    print_status "Removing log files..."
    rm -rf logs/*.log 2>/dev/null || true
    rm -rf admin-dashboard/.next 2>/dev/null || true
    print_success "Logs cleaned"
    
    print_header "✅ Reset Complete!"
    print_success "Development environment has been reset"
    print_status "Run './scripts/dev-setup.sh' to set up the environment again"
}

# Handle script interruption
cleanup() {
    print_warning "\nReset interrupted."
    exit 1
}

trap cleanup INT TERM

# Run main function
main "$@"