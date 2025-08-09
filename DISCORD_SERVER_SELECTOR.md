# Discord Server Selector Feature

## Overview

The admin dashboard now includes a new Discord Server Selector feature that allows administrators to easily configure Discord channels and roles by selecting them from dropdown menus instead of manually entering IDs.

## Features

### 🔍 **Server Information Display**
- Shows all Discord servers the bot is connected to
- Displays server statistics (channels, roles, members, owner)
- Real-time server information fetching

### 📋 **Channel Selection**
- **Engagement Channel**: Select which channel the bot posts engagement opportunities in
- **Response Channel**: Select which channel the bot responds to commands in (optional)
- Dropdown menus show all available text channels
- Visual feedback showing selected channels

### 🛡️ **Role Selection**
- **Admin Role**: Select which role has administrative privileges
- Dropdown menu shows all available roles (excluding @everyone)
- Visual feedback showing selected role

### 🔄 **Real-time Updates**
- Automatic refresh of server information
- Live updates when selections are made
- Error handling for connection issues

## How to Use

### 1. Access the Feature
1. Go to the Admin Dashboard
2. Navigate to the **Settings** tab
3. Find the **Discord Settings** section

### 2. Select a Server
- Choose from the dropdown list of servers the bot is connected to
- Server information will load automatically

### 3. Configure Channels
- **Engagement Channel**: Select where engagement posts will appear
- **Response Channel**: Select where bot commands will work (leave empty for any channel)

### 4. Configure Roles
- **Admin Role**: Select which role has admin privileges

### 5. Save Settings
- Click **Save Settings** to apply your changes
- Settings are automatically saved to the database

## Technical Implementation

### API Endpoints
- `/api/discord-server-info` - Fetches server information from bot API
- `/api/settings` - Updates Discord settings in database

### Components
- `DiscordServerInfo.tsx` - Main component for server selection
- `SettingsTab.tsx` - Updated to use the new selector

### Data Flow
1. Admin Dashboard fetches server info from bot API
2. User selects channels/roles from dropdowns
3. Selections are immediately saved to database
4. Bot uses updated settings for all operations

## Benefits

### ✅ **User-Friendly**
- No need to manually copy/paste channel or role IDs
- Visual confirmation of selections
- Clear error messages if bot is not connected

### ✅ **Error Prevention**
- Only shows valid channels and roles
- Prevents invalid ID entries
- Automatic validation

### ✅ **Real-time Feedback**
- Immediate visual feedback on selections
- Server statistics display
- Connection status indicators

### ✅ **Backward Compatible**
- Existing manual ID entries still work
- Graceful fallback if server info is unavailable
- Maintains all existing functionality

## Troubleshooting

### Bot Not Connected
- Ensure the bot is running and connected to Discord
- Check bot permissions in the server
- Verify the bot token is correct

### No Servers Showing
- Bot may not be connected to any servers
- Bot may not have proper permissions
- Check bot logs for connection errors

### Channels/Roles Not Loading
- Bot may not have permission to view channels/roles
- Server may have restricted bot permissions
- Try refreshing the server information

### Settings Not Saving
- Check database connection
- Verify admin dashboard can connect to bot API
- Check browser console for errors

## Security Considerations

- Only displays servers the bot has access to
- Respects Discord permissions and role hierarchies
- No sensitive information is exposed
- All selections are validated before saving

## Future Enhancements

- **Multi-server Support**: Configure different settings per server
- **Permission Validation**: Check if bot has required permissions
- **Channel Categories**: Group channels by category
- **Role Hierarchy**: Show role hierarchy and permissions
- **Bulk Operations**: Apply settings to multiple servers at once 