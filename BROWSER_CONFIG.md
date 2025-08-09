# Browser Configuration Guide

This guide explains how to change browser configurations in the Twitter scraper.

## 🚀 Quick Start

### 1. View Available Configurations
```bash
npm run configs
```

### 2. Test Browser Configurations
```bash
npm run browser-examples
```

### 3. Run Diagnostic Tests
```bash
npm run diagnostic
```

## 📋 Available Configurations

### Default Configuration
- **Use case**: General scraping
- **Features**: Mobile simulation, headless mode
- **Best for**: Most scraping tasks

```javascript
const scraper = new TwitterScraper('default');
```

### Minimal Configuration
- **Use case**: Quick testing
- **Features**: Fewer arguments, faster startup
- **Best for**: Development and testing

```javascript
const scraper = new TwitterScraper('minimal');
```

### Desktop Configuration
- **Use case**: Desktop browser simulation
- **Features**: Desktop viewport, desktop user agent
- **Best for**: When you need desktop behavior

```javascript
const scraper = new TwitterScraper('desktop');
```

### Performance Configuration
- **Use case**: High-volume scraping
- **Features**: Optimized for speed, disabled images/CSS/JS
- **Best for**: Large-scale scraping operations

```javascript
const scraper = new TwitterScraper('performance');
```

### Stealth Configuration
- **Use case**: Anti-detection scraping
- **Features**: Maximum stealth settings, desktop simulation
- **Best for**: Avoiding bot detection

```javascript
const scraper = new TwitterScraper('stealth');
```

### Debug Configuration
- **Use case**: Debugging issues
- **Features**: Non-headless mode for visual debugging
- **Best for**: Troubleshooting scraping issues

```javascript
const scraper = new TwitterScraper('debug');
```

## 🔧 How to Change Browser Configuration

### Method 1: Constructor Parameter
```javascript
import TwitterScraper from './src/twitterScraper.js';

// Use different configurations
const defaultScraper = new TwitterScraper('default');
const performanceScraper = new TwitterScraper('performance');
const stealthScraper = new TwitterScraper('stealth');
```

### Method 2: Runtime Configuration Change
```javascript
const scraper = new TwitterScraper('default');
scraper.setBrowserConfig('performance');
scraper.setBrowserConfig('stealth');
```

### Method 3: Custom Configuration
```javascript
const scraper = new TwitterScraper();

// Set custom configuration
scraper.setBrowserConfig({
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  ],
  defaultViewport: {
    width: 1920,
    height: 1080,
    isMobile: false,
    hasTouch: false
  },
  ignoreHTTPSErrors: true,
  timeout: 45000
});
```

### Method 4: Per-Scrape Configuration
```javascript
const scraper = new TwitterScraper('default');

// Use different config for each scrape
const result1 = await scraper.scrapeTweet(tweetUrl, 'performance');
const result2 = await scraper.scrapeTweet(tweetUrl, 'stealth');
const result3 = await scraper.scrapeTweet(tweetUrl, 'desktop');
```

## 🎯 Configuration Examples

### Example 1: Quick Testing
```javascript
import TwitterScraper from './src/twitterScraper.js';

const scraper = new TwitterScraper('minimal');
const result = await scraper.scrapeTweet(tweetUrl);
```

### Example 2: Production Scraping
```javascript
import TwitterScraper from './src/twitterScraper.js';

const scraper = new TwitterScraper('default');
const result = await scraper.scrapeTweet(tweetUrl);
```

### Example 3: High-Volume Scraping
```javascript
import TwitterScraper from './src/twitterScraper.js';

const scraper = new TwitterScraper('performance');
const result = await scraper.scrapeTweet(tweetUrl);
```

### Example 4: Anti-Detection Scraping
```javascript
import TwitterScraper from './src/twitterScraper.js';

const scraper = new TwitterScraper('stealth');
const result = await scraper.scrapeTweet(tweetUrl);
```

### Example 5: Desktop Simulation
```javascript
import TwitterScraper from './src/twitterScraper.js';

const scraper = new TwitterScraper('desktop');
const result = await scraper.scrapeTweet(tweetUrl);
```

## 🔍 Customizing Configurations

### Changing User Agent
```javascript
import { USER_AGENTS } from './src/browserConfig.js';

const scraper = new TwitterScraper();
scraper.setBrowserConfig({
  ...scraper.getBrowserConfig('default'),
  userAgent: USER_AGENTS.chrome // or USER_AGENTS.firefox, USER_AGENTS.safari
});
```

### Changing Viewport
```javascript
import { VIEWPORTS } from './src/browserConfig.js';

const scraper = new TwitterScraper();
scraper.setBrowserConfig({
  ...scraper.getBrowserConfig('default'),
  defaultViewport: VIEWPORTS.desktop // or VIEWPORTS.tablet, VIEWPORTS.small
});
```

### Adding Custom Arguments
```javascript
const scraper = new TwitterScraper();
scraper.setBrowserConfig({
  ...scraper.getBrowserConfig('default'),
  args: [
    ...scraper.getBrowserConfig('default').args,
    '--disable-images',
    '--disable-javascript',
    '--disable-css'
  ]
});
```

## 🛠️ Advanced Configuration

### Creating Custom Configuration
```javascript
import { createCustomConfig } from './src/browserConfig.js';

const customConfig = createCustomConfig({
  headless: true,
  args: [
    '--no-sandbox',
    '--disable-setuid-sandbox',
    '--disable-dev-shm-usage',
    '--disable-gpu',
    '--disable-web-security',
    '--disable-features=VizDisplayCompositor'
  ],
  defaultViewport: {
    width: 1920,
    height: 1080,
    isMobile: false,
    hasTouch: false
  },
  ignoreHTTPSErrors: true,
  timeout: 60000
});

const scraper = new TwitterScraper();
scraper.setBrowserConfig(customConfig);
```

### Task-Specific Configurations
```javascript
const taskConfigs = {
  quickTest: 'minimal',
  production: 'default',
  highVolume: 'performance',
  antiDetection: 'stealth',
  desktopSim: 'desktop'
};

async function scrapeWithConfig(tweetUrl, taskType) {
  const config = taskConfigs[taskType] || 'default';
  const scraper = new TwitterScraper(config);
  return await scraper.scrapeTweet(tweetUrl);
}

// Usage
const result = await scrapeWithConfig(tweetUrl, 'highVolume');
```

## 🔧 Configuration Parameters

### Browser Arguments
- `--no-sandbox`: Disable sandbox (required on some systems)
- `--disable-setuid-sandbox`: Disable setuid sandbox
- `--disable-dev-shm-usage`: Disable shared memory usage
- `--disable-gpu`: Disable GPU acceleration
- `--disable-web-security`: Disable web security
- `--disable-images`: Disable image loading
- `--disable-javascript`: Disable JavaScript
- `--disable-css`: Disable CSS loading
- `--disable-plugins`: Disable plugins
- `--disable-extensions`: Disable extensions

### Viewport Settings
- `width`: Browser width in pixels
- `height`: Browser height in pixels
- `isMobile`: Whether to simulate mobile device
- `hasTouch`: Whether device has touch capability

### User Agents
- `mobile`: iPhone Safari user agent
- `desktop`: Desktop Chrome user agent
- `chrome`: Chrome browser user agent
- `firefox`: Firefox browser user agent
- `safari`: Safari browser user agent

## 🚨 Troubleshooting

### Common Issues

1. **"socket hang up" error**
   - Use `headless: true` instead of `false`
   - Try the `minimal` configuration

2. **Browser won't start**
   - Check system resources
   - Try the `default` configuration
   - Run diagnostic tests

3. **Slow performance**
   - Use the `performance` configuration
   - Disable images, CSS, and JavaScript

4. **Detection issues**
   - Use the `stealth` configuration
   - Rotate user agents
   - Use desktop simulation

### Testing Configurations
```bash
# Test all configurations
npm run browser-examples

# Test specific configuration
npm run browser-test

# Run diagnostics
npm run diagnostic
```

## 📊 Configuration Comparison

| Configuration | Speed | Stealth | Compatibility | Use Case |
|---------------|-------|---------|---------------|----------|
| `default` | Medium | Medium | High | General scraping |
| `minimal` | Fast | Low | High | Quick testing |
| `desktop` | Medium | Medium | High | Desktop simulation |
| `performance` | Very Fast | Low | Medium | High-volume scraping |
| `stealth` | Slow | Very High | Medium | Anti-detection |
| `debug` | Medium | Low | Low | Troubleshooting |

## 💡 Best Practices

1. **Start with `default`** for most use cases
2. **Use `minimal`** for quick testing
3. **Use `performance`** for high-volume scraping
4. **Use `stealth`** when detection is an issue
5. **Use `desktop`** when you need desktop behavior
6. **Test configurations** before production use
7. **Monitor performance** and adjust as needed
8. **Rotate configurations** to avoid patterns 