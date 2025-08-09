# Troubleshooting Guide

## Network Issues

### "socket hang up" Error

This error typically indicates network connectivity problems. Here are solutions:

#### 1. Check Internet Connection
```bash
# Test basic connectivity
ping google.com
curl -I https://www.google.com
```

#### 2. Try Different Network
- Switch between WiFi and mobile hotspot
- Try a different network location
- Check if you're behind a corporate firewall

#### 3. DNS Issues
```bash
# Try different DNS servers
nslookup twitter.com 8.8.8.8
nslookup twitter.com 1.1.1.1
```

#### 4. Proxy Configuration
If you're using a proxy, ensure it's working:
```bash
# Test proxy connectivity
curl --proxy your-proxy:port https://www.google.com
```

### Browser Launch Issues

#### 1. Increase Timeouts
The scraper now uses longer timeouts (60 seconds). If still having issues:

```javascript
// In twitterScraper.js, increase timeout further
timeout: 120000 // 2 minutes
```

#### 2. Disable Security Features
If behind corporate firewall, try:
```javascript
// Add these args to browser launch
'--disable-web-security',
'--disable-features=VizDisplayCompositor',
'--disable-extensions',
'--disable-plugins'
```

#### 3. Use Different Browser Arguments
```javascript
// Try these alternative arguments
const args = [
  '--no-sandbox',
  '--disable-setuid-sandbox',
  '--disable-dev-shm-usage',
  '--disable-gpu',
  '--disable-software-rasterizer',
  '--disable-background-timer-throttling',
  '--disable-backgrounding-occluded-windows',
  '--disable-renderer-backgrounding',
  '--disable-features=TranslateUI',
  '--disable-ipc-flooding-protection'
];
```

## Login Issues

### Manual Login Process

1. **Run the improved login helper:**
   ```bash
   npm run login
   ```

2. **If browser doesn't open:**
   - Check if Puppeteer is installed correctly
   - Try reinstalling: `npm install puppeteer`

3. **If Twitter doesn't load:**
   - Try different URLs (mobile.twitter.com, twitter.com, x.com)
   - Check if Twitter is accessible from your location
   - Try using a VPN

4. **If login detection fails:**
   - The script will keep the browser open for manual inspection
   - You can manually save cookies using browser dev tools

### Cookie Issues

#### 1. Clear Old Cookies
```bash
# Remove old cookie file
rm cookies.json
```

#### 2. Manual Cookie Export
If automatic saving fails:
1. Open browser dev tools (F12)
2. Go to Application/Storage tab
3. Copy cookies manually
4. Save to `cookies.json`

#### 3. Check Cookie Format
Cookies should be in this format:
```json
[
  {
    "name": "cookie_name",
    "value": "cookie_value",
    "domain": ".twitter.com",
    "path": "/"
  }
]
```

## Rate Limiting Issues

### 1. Add More Proxies
Update `src/proxies.txt` with more proxy servers:
```txt
http://proxy1.example.com:8080
http://proxy2.example.com:8080
socks5://proxy3.example.com:1080
```

### 2. Increase Delays
Modify the scraper to add delays between requests:
```javascript
// Add delay between actions
await new Promise(resolve => setTimeout(resolve, 2000));
```

### 3. Use Different User Agents
Rotate user agents to avoid detection:
```javascript
const userAgents = [
  'Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) AppleWebKit/605.1.15',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15'
];
```

## Debug Mode

### 1. Run in Non-Headless Mode
```javascript
const result = await scraper.scrapeTweet(tweetUrl, false);
```

### 2. Enable Verbose Logging
Add more console.log statements to track progress:
```javascript
console.log('🔄 Step 1: Initializing browser...');
console.log('🔄 Step 2: Loading cookies...');
console.log('🔄 Step 3: Navigating to Twitter...');
```

### 3. Screenshot Debugging
Take screenshots at each step:
```javascript
await this.page.screenshot({ path: 'debug-step1.png' });
```

## Common Error Messages

### "Failed to launch browser"
- **Solution:** Reinstall Puppeteer
- **Command:** `npm install puppeteer@latest`

### "Navigation timeout"
- **Solution:** Increase timeout values
- **Code:** `timeout: 120000`

### "Element not found"
- **Solution:** Twitter UI may have changed
- **Action:** Update selectors in the code

### "Network error"
- **Solution:** Check internet connection
- **Action:** Try different network

### "Proxy connection failed"
- **Solution:** Check proxy configuration
- **Action:** Update proxies.txt with working proxies

## Performance Optimization

### 1. Disable Images and CSS
```javascript
// Add to browser args
'--disable-images',
'--disable-css'
```

### 2. Use Memory-Efficient Settings
```javascript
// Add to browser launch
defaultViewport: { width: 375, height: 812 },
args: ['--disable-dev-shm-usage', '--no-sandbox']
```

### 3. Limit Concurrent Requests
```javascript
// Add request interception
await this.page.setRequestInterception(true);
this.page.on('request', (req) => {
  if (req.resourceType() === 'image') req.abort();
  else req.continue();
});
```

## Getting Help

### 1. Check Logs
Look for specific error messages in the console output.

### 2. Test Individual Components
```bash
# Test browser launch
node -e "import('puppeteer').then(p => p.launch().then(b => b.close()))"

# Test network connectivity
curl -I https://mobile.twitter.com
```

### 3. Report Issues
When reporting issues, include:
- Error message
- Node.js version
- Operating system
- Network environment (corporate, home, etc.)
- Steps to reproduce

### 4. Alternative Solutions
If all else fails:
- Try using a different scraping library
- Use Twitter's official API (requires developer account)
- Consider using a cloud-based scraping service 