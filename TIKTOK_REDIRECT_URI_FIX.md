# TikTok OAuth Redirect URI Configuration Issue

## Problem
Getting "Unsupported path(Janus)" error when trying to authenticate with TikTok OAuth.

## Current Configuration
- **Current Redirect URI**: `https://9782f7cc-02a3-47b1-a6c1-30c1928d89ee-00-1jebm5xwo1yui.picard.replit.dev/api/tiktok/oauth/callback`
- **Domain**: `9782f7cc-02a3-47b1-a6c1-30c1928d89ee-00-1jebm5xwo1yui.picard.replit.dev`

## Solution Options

### Option 1: Update TikTok App Configuration (Recommended)
1. Go to your TikTok Developer Portal
2. Navigate to your app settings
3. Add the exact redirect URI to the allowed redirect URIs list:
   ```
   https://9782f7cc-02a3-47b1-a6c1-30c1928d89ee-00-1jebm5xwo1yui.picard.replit.dev/api/tiktok/oauth/callback
   ```

### Option 2: Use Alternative Redirect URI
If you have a custom domain or previously registered URI, update the code to use that instead.

### Option 3: Development/Testing Workaround
For development, you might need to use a localhost URI if that's what was registered:
```
http://localhost:5000/api/tiktok/oauth/callback
```

## Next Steps
1. Check your TikTok Developer Portal to see what redirect URIs are currently registered
2. Either add the current Replit domain or update the code to use the registered URI
3. Test the OAuth flow again

## Code Location
The redirect URI is generated in:
- `server/controllers/tiktokController.ts` (lines 30 and 70)
- Uses `REPLIT_DOMAINS` environment variable to construct the URI