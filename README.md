# Twitter Scraper

Advanced Twitter scraper using Puppeteer with stealth mode, proxy rotation, and retry logic. Scrapes likes and replies from tweet URLs.

## Features

- 🕵️ **Stealth Mode**: Uses `puppeteer-extra-plugin-stealth` to avoid detection
- 🔄 **Retry Logic**: Automatic retry on failures with exponential backoff
- 🌐 **Proxy Rotation**: Random proxy selection from `proxies.txt`
- 🍪 **Session Management**: Save/load cookies for persistent login
- 📱 **Mobile Simulation**: Uses mobile Twitter interface for better scraping
- 🎯 **Headless Toggle**: Run with or without browser UI for debugging
- ⚡ **Modern ES Modules**: Compatible with Node.js 20+

## Installation

```bash
# Install dependencies
npm install

# Or install manually
npm install puppeteer puppeteer-extra puppeteer-extra-plugin-stealth
```

## Setup

### 1. First Login (Required)

Before scraping, you need to log in to Twitter and save your session:

```bash
# Run the login helper
npm run login
```

This will:
- Open a browser window
- Navigate to mobile.twitter.com
- Wait for you to log in manually
- Save your session cookies to `cookies.json`

### 2. Optional: Add Proxies

Create a `proxies.txt` file with one proxy per line:

```txt
http://proxy1:port
http://proxy2:port
socks5://proxy3:port
```

## Usage

### Basic Usage

```javascript
import TwitterScraper from './src/twitterScraper.js';

const scraper = new TwitterScraper();

// Scrape a tweet
const result = await scraper.scrapeTweet('https://twitter.com/username/status/123456789');

console.log('Likes:', result.likes);
console.log('Replies:', result.replies);
```

### Advanced Usage

```javascript
import TwitterScraper from './src/twitterScraper.js';

const scraper = new TwitterScraper();

// Custom configuration
const result = await scraper.scrapeTweet(
  'https://twitter.com/username/status/123456789',
  false,  // headless = false (show browser)
  5       // maxRetries = 5
);

if (result.success) {
  console.log(`Found ${result.likes.length} likes and ${result.replies.length} replies`);
} else {
  console.log('Scraping failed:', result.error);
}
```

### Test the Scraper

```bash
# Run the test script
npm test

# Run the example
npm run example

# Or run directly
node src/test.js
node example.js
```

## API Reference

### TwitterScraper Class

#### Constructor
```javascript
const scraper = new TwitterScraper();
```

#### Methods

##### `scrapeTweet(tweetUrl, headless = true, maxRetries = 3)`
Main scraping function.

**Parameters:**
- `tweetUrl` (string): URL of the tweet to scrape
- `headless` (boolean): Whether to run in headless mode
- `maxRetries` (number): Maximum number of retry attempts

**Returns:**
```javascript
{
  likes: string[],      // Array of usernames who liked
  replies: string[],    // Array of usernames who replied
  success: boolean,     // Whether scraping succeeded
  retryCount: number,   // Number of attempts made
  error?: string        // Error message if failed
}
```

##### `saveCurrentCookies()`
Save current browser cookies to `cookies.json`.

##### `loadCookies()`
Load cookies from `cookies.json`.

##### `saveCookies(cookies)`
Save cookies to `cookies.json`.

##### `getRandomProxy()`
Get a random proxy from `proxies.txt`.

## File Structure

```
twitter-scraper/
├── src/
│   ├── twitterScraper.js    # Main scraper module
│   ├── test.js             # Test and example usage
│   └── proxies.txt         # Proxy list (optional)
├── example.js              # Example usage from root directory
├── package.json            # Dependencies and scripts
├── README.md              # This file
├── cookies.json           # Saved session cookies (auto-generated)
└── .gitignore            # Git ignore file
```

## Configuration Files

### cookies.json
Automatically generated after first login. Contains your Twitter session cookies.

### proxies.txt
Optional file with one proxy per line:
```txt
http://proxy1.example.com:8080
http://proxy2.example.com:8080
socks5://proxy3.example.com:1080
```

## Error Handling

The scraper includes comprehensive error handling:

- **Network errors**: Automatic retry with exponential backoff
- **Rate limiting**: Proxy rotation and retry logic
- **Login issues**: Manual login fallback
- **Element not found**: Graceful degradation

## Troubleshooting

### Common Issues

1. **"No cookies file found"**
   - Run `npm run login` to create initial session

2. **"Scraping failed"**
   - Check if the tweet URL is valid
   - Try running in non-headless mode for debugging
   - Verify your internet connection

3. **"Element not found"**
   - Twitter may have updated their UI
   - Try updating the selectors in the code

4. **Rate limiting**
   - Add more proxies to `proxies.txt`
   - Increase delays between requests
   - Use different IP addresses

### Debug Mode

Run with `headless = false` to see what's happening:

```javascript
const result = await scraper.scrapeTweet(tweetUrl, false);
```

## Legal Considerations

⚠️ **Important**: Web scraping may violate Twitter's Terms of Service. Use responsibly and consider:

- Rate limiting your requests
- Respecting robots.txt
- Not overwhelming Twitter's servers
- Using for educational/research purposes only

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

For issues and questions:
- Create an issue on GitHub
- Check the troubleshooting section
- Review the error messages in the console 