# Engagement Bot Admin Dashboard

A modern, responsive admin dashboard built with Next.js for managing your Discord engagement bot.

## Features

### 📊 Dashboard Overview
- Real-time statistics and metrics
- Interactive charts and graphs
- Recent activity feed
- Performance indicators

### 👥 User Management
- View all registered users
- Search and filter users
- Export user data to CSV
- User verification status tracking
- Engagement history

### 🛡️ Rate Limits Management
- Monitor rate limit status for all users
- Reset rate limits for specific users
- View rate limit statistics
- Real-time rate limit tracking

### ⚙️ Bot Settings
- Configure rate limiting parameters
- Manage engagement settings
- Cache configuration
- Discord bot settings
- Twitter API settings

### 📈 Activity Log
- Comprehensive activity tracking
- Filter by status, date, and user
- Export activity logs
- Error tracking and monitoring

### 🔧 Bot Status & Monitoring
- Real-time bot status monitoring
- System resource usage
- Connection status (Discord, Redis, MongoDB)
- Performance metrics
- Error logging

## Tech Stack

- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Headless UI, Lucide React
- **Charts**: Recharts
- **Database**: MongoDB (via Mongoose)
- **Cache**: Redis
- **Icons**: Lucide React

## Getting Started

### Prerequisites

- Node.js 18+ 
- MongoDB instance
- Redis instance
- Your Discord bot running

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd admin-dashboard
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env.local` file:
```env
MONGO_URI=mongodb://localhost:27017/engagement-bot
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=your_redis_password
```

4. Run the development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017/engagement-bot` |
| `REDIS_HOST` | Redis host | `localhost` |
| `REDIS_PORT` | Redis port | `6379` |
| `REDIS_PASSWORD` | Redis password | `redis_password` |

## API Endpoints

### Statistics
- `GET /api/stats` - Get bot statistics

### Users
- `GET /api/users` - Get all users

### Settings
- `GET /api/settings` - Get bot settings
- `PUT /api/settings` - Update bot settings

### Rate Limits
- `GET /api/rate-limits` - Get rate limit data
- `POST /api/rate-limits/reset` - Reset rate limit for user

### Activity Log
- `GET /api/activity-log` - Get activity log

### Bot Status
- `GET /api/bot-status` - Get bot status
- `POST /api/bot-status/restart` - Restart bot

### Engagement Data
- `GET /api/engagement-data` - Get engagement chart data

### Activity
- `GET /api/activity` - Get recent activity

## Project Structure

```
admin-dashboard/
├── src/
│   ├── app/
│   │   ├── api/                 # API routes
│   │   │   ├── stats/
│   │   │   ├── users/
│   │   │   ├── settings/
│   │   │   ├── rate-limits/
│   │   │   ├── activity-log/
│   │   │   ├── bot-status/
│   │   │   ├── engagement-data/
│   │   │   └── activity/
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   └── components/              # React components
│       ├── Sidebar.tsx
│       ├── DashboardOverview.tsx
│       ├── UsersTab.tsx
│       ├── SettingsTab.tsx
│       ├── RateLimitsTab.tsx
│       ├── BotStatusTab.tsx
│       └── ActivityTab.tsx
├── public/
├── package.json
└── README.md
```

## Features in Detail

### Dashboard Overview
- **Statistics Cards**: Total users, verified users, engagements, cache hit rate
- **Charts**: Engagement trends, user verification status
- **Recent Activity**: Latest bot activities
- **Real-time Updates**: Auto-refresh functionality

### User Management
- **User List**: Comprehensive user table with search and filters
- **User Details**: View individual user information
- **Export Functionality**: Export user data to CSV
- **Status Tracking**: Monitor user verification and engagement status

### Rate Limits Management
- **Rate Limit Monitoring**: View all active rate limits
- **User Search**: Find specific users' rate limit status
- **Reset Functionality**: Reset rate limits for users
- **Statistics**: Overview of limited vs active users

### Settings Management
- **Rate Limiting**: Configure verify and engagement rate limits
- **Engagement Settings**: Points, engagement types, verification requirements
- **Cache Settings**: TTL values, cache size, enable/disable
- **Discord Settings**: Channel IDs, embed colors, admin roles
- **Twitter API**: API keys, hosts, retry settings

### Activity Log
- **Comprehensive Logging**: All bot activities with timestamps
- **Advanced Filtering**: By status, date, user, action
- **Export Functionality**: Export filtered logs to CSV
- **Statistics**: Success rates, error counts, warnings

### Bot Status & Monitoring
- **Real-time Status**: Bot online/offline status
- **System Resources**: Memory and CPU usage
- **Connection Monitoring**: Discord, Redis, MongoDB status
- **Performance Metrics**: Uptime, response times, command counts
- **Error Tracking**: Recent errors and warnings

## Customization

### Adding New Features
1. Create new components in `src/components/`
2. Add API routes in `src/app/api/`
3. Update the sidebar navigation in `src/app/page.tsx`
4. Add new tabs and routing logic

### Styling
- Uses Tailwind CSS for styling
- Custom components can be styled using Tailwind classes
- Responsive design for mobile and desktop

### Database Integration
- MongoDB integration via Mongoose
- Redis integration for caching and rate limiting
- Easy to extend with additional data sources

## Deployment

### Vercel (Recommended)
1. Connect your GitHub repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy automatically on push to main branch

### Docker
```bash
docker build -t admin-dashboard .
docker run -p 3000:3000 admin-dashboard
```

### Manual Deployment
1. Build the project: `npm run build`
2. Start production server: `npm start`

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the code examples

## Roadmap

- [ ] Real-time WebSocket updates
- [ ] Advanced analytics and reporting
- [ ] User role management
- [ ] Audit trail functionality
- [ ] Mobile app support
- [ ] Multi-language support
- [ ] Advanced notification system
- [ ] Backup and restore functionality
