#!/bin/bash

# Development script for admin dashboard

echo "🚀 Admin Dashboard Development Script"
echo "====================================="

case "$1" in
  "start")
    echo "Starting admin dashboard with Docker Compose..."
    docker-compose -f ../docker-compose.yaml up admin-dashboard
    ;;
  "build")
    echo "Building admin dashboard..."
    docker-compose -f ../docker-compose.yaml build admin-dashboard
    ;;
  "logs")
    echo "Showing admin dashboard logs..."
    docker-compose -f ../docker-compose.yaml logs -f admin-dashboard
    ;;
  "stop")
    echo "Stopping admin dashboard..."
    docker-compose -f ../docker-compose.yaml stop admin-dashboard
    ;;
  "restart")
    echo "Restarting admin dashboard..."
    docker-compose -f ../docker-compose.yaml restart admin-dashboard
    ;;
  "rebuild")
    echo "Rebuilding admin dashboard..."
    docker-compose -f ../docker-compose.yaml build --no-cache admin-dashboard
    docker-compose -f ../docker-compose.yaml up -d admin-dashboard
    ;;
  *)
    echo "Usage: $0 {start|build|logs|stop|restart|rebuild}"
    echo ""
    echo "Commands:"
    echo "  start   - Start the admin dashboard"
    echo "  build   - Build the admin dashboard"
    echo "  logs    - Show admin dashboard logs"
    echo "  stop    - Stop the admin dashboard"
    echo "  restart - Restart the admin dashboard"
    echo "  rebuild - Rebuild and restart the admin dashboard"
    exit 1
    ;;
esac 