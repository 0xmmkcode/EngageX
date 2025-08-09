export function generateVerificationCode(length = 6) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `discord-${result}`;
}

// Re-export from the new twitterApi module for backward compatibility
export { getUserDetails, extractVerificationCode } from './twitterApi.js';