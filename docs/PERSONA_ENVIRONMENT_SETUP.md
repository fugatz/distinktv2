# Persona Identity Verification - Environment Configuration

## Overview
The Persona integration supports both **sandbox** and **production** environments with automatic detection and validation.

## Current Status
**Environment:** SANDBOX  
**API Key:** `persona_sandbox_...`  
**Detection:** Automatic (based on API key prefix)

## How It Works

### Automatic Detection
The system automatically detects the environment based on your API key:
- Keys starting with `persona_sandbox_` → **Sandbox environment**
- All other keys (e.g., `persona_production_...`) → **Production environment**

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `PERSONA_API_KEY` | Yes | Your Persona API key (sandbox or production) |
| `PERSONA_ENVIRONMENT_ID` | Yes | Your Persona environment ID |
| `PERSONA_TEMPLATE_ID` | Yes | Your verification template ID |
| `PERSONA_ENVIRONMENT` | No | Manual override: `sandbox` or `production` |

## Switching to Production

### Step 1: Get Production Credentials
1. Log into your Persona dashboard
2. Navigate to **API Keys** section
3. Copy your **production API key** (starts with `persona_production_...`)
4. Copy your **production environment ID**
5. Copy your **production template ID**

### Step 2: Update Secrets
In your Replit project:
1. Go to **Secrets** (lock icon in sidebar)
2. Update these values:
   ```
   PERSONA_API_KEY=persona_production_YOUR_KEY_HERE
   PERSONA_ENVIRONMENT_ID=itmpl_YOUR_ENVIRONMENT_ID
   PERSONA_TEMPLATE_ID=itmpl_YOUR_TEMPLATE_ID
   ```
3. Save and restart your application

### Step 3: Verify Configuration
Check your application logs on startup for:
```
🔐 [PERSONA] Environment: PRODUCTION
🔐 [PERSONA] API URL: https://api.withpersona.com/api/v1
🔐 [PERSONA] API Key prefix: persona_production_...
```

## Manual Override (Optional)

If you need to explicitly set the environment (not recommended):

Add this secret:
```
PERSONA_ENVIRONMENT=production
```

**Warning:** This will override automatic detection. Make sure your API key matches!

## Environment Mismatch Warnings

The system validates your configuration and warns about mismatches:

```
⚠️  [PERSONA] WARNING: Production environment selected but API key appears to be sandbox!
```

This warning means you need to update either:
- Your `PERSONA_API_KEY` to match the environment, OR
- Your `PERSONA_ENVIRONMENT` setting

## API Endpoints

Both sandbox and production use the same base URL:
```
https://api.withpersona.com/api/v1
```

The API key determines which environment you're accessing.

## Testing Strategy

### Recommended Approach
1. **Development/Staging:** Use sandbox credentials
   - Test verification flows
   - Test webhook handling
   - No real ID verification

2. **Production:** Use production credentials
   - Real identity verification
   - Production webhooks
   - Real compliance data

### Key Differences

| Feature | Sandbox | Production |
|---------|---------|------------|
| ID Verification | Mock/Test | Real documents |
| Webhook Events | Test events | Real events |
| Data Storage | Sandbox database | Production database |
| Compliance | Testing only | Legal compliance |

## Troubleshooting

### Issue: Verification fails immediately
**Cause:** Environment mismatch or wrong credentials  
**Solution:** Check logs for environment detection and verify credentials match

### Issue: Webhooks not received
**Cause:** Webhook URL configured in wrong environment  
**Solution:** Ensure webhook URL is configured in the same environment (sandbox/production) as your API key

### Issue: Template not found error
**Cause:** Template ID from different environment  
**Solution:** Use template ID from the same environment as your API key

## Security Best Practices

1. **Never commit API keys** - Use Replit Secrets
2. **Separate environments** - Use sandbox keys in development
3. **Validate webhooks** - Always verify webhook signatures (already implemented)
4. **Monitor logs** - Check startup logs to confirm correct environment

## Migration Checklist

When moving from sandbox to production:

- [ ] Obtain production API key from Persona dashboard
- [ ] Obtain production environment ID
- [ ] Obtain production template ID
- [ ] Update `PERSONA_API_KEY` secret
- [ ] Update `PERSONA_ENVIRONMENT_ID` secret
- [ ] Update `PERSONA_TEMPLATE_ID` secret
- [ ] Configure production webhook URL in Persona dashboard
- [ ] Restart application
- [ ] Verify logs show "Environment: PRODUCTION"
- [ ] Test verification flow end-to-end
- [ ] Verify webhook delivery
- [ ] Monitor for any errors

## Support

If you encounter issues:
1. Check application startup logs for `[PERSONA]` entries
2. Verify all three credentials (key, environment ID, template ID) are from the same Persona environment
3. Test with sandbox first before production
4. Contact Persona support if verification fails with production credentials
