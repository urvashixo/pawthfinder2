# Pawthfinder Deployment Guide

## Overview

This document provides comprehensive deployment instructions for the Pawthfinder word ladder game on the Devvit platform.

## Prerequisites

### Development Environment
- Node.js 18+ 
- npm or yarn package manager
- Devvit CLI installed (`npm install -g devvit`)
- Reddit developer account

### Platform Requirements
- Devvit platform access
- Redis capability enabled
- Network permissions for external API calls

## Configuration Files

### devvit.json
The main Devvit configuration file is properly set up with:
- Redis permissions for session and leaderboard storage
- Network permissions for external API calls
- Webview capability with "tall" height setting

### Environment Variables
Required environment variables (set in Devvit dashboard):
```
SUPABASE_URL=your_supabase_url (optional, for future integration)
SUPABASE_ANON_KEY=your_supabase_key (optional, for future integration)
```

## Build Process

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Tests
```bash
npm run test:all
```

### 3. Build Application
```bash
npm run build
```

## Deployment Steps

### 1. Login to Devvit
```bash
devvit login
```

### 2. Upload Application
```bash
devvit upload
```

### 3. Install on Subreddit
```bash
devvit install <subreddit-name>
```

## Post-Deployment Verification

### 1. Test Game Functionality
- Verify word ladder loading
- Test guess submission
- Check hint system
- Validate scoring calculations
- Confirm leaderboard updates

### 2. Monitor Performance
- Check Redis connection health
- Monitor API response times
- Verify error handling

## Troubleshooting

### Common Issues
1. **Redis Connection Errors**: Verify Redis permissions in devvit.json
2. **Network Timeouts**: Check network permissions and API endpoints
3. **Build Failures**: Ensure all dependencies are installed

### Debug Commands
```bash
devvit logs
devvit status
```

## Maintenance

### Regular Tasks
- Monitor error logs
- Update word ladders
- Review performance metrics
- Update dependencies

### Scaling Considerations
- Redis memory usage monitoring
- API rate limiting
- Concurrent user handling