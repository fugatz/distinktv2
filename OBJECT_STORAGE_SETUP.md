# Object Storage Setup Guide

## Quick Setup Steps

1. **Navigate to Object Storage**
   - In your Replit workspace, find the "Object Storage" tab in the left sidebar
   - Click on "Object Storage"

2. **Create New Bucket**
   - Click "Create new bucket"
   - Enter bucket name: `distinkt-profile-images` (or any name you prefer)
   - Click "Create bucket"

3. **Get Bucket ID**
   - After creation, click on your bucket
   - Go to "Settings" tab
   - Copy the "Bucket ID" (it will look like: `distinkt-profile-images-abcd1234`)

4. **Set Environment Variable**
   - In your Replit workspace, go to "Secrets" tab (lock icon)
   - Add new secret:
     - Key: `REPLIT_BUCKET_ID`
     - Value: `your-bucket-id-from-step-3`

5. **Deploy**
   - Click the "Deploy" button
   - Your images will now persist permanently across all deployments

## What Happens After Setup

- **Production uploads**: Automatically saved to Object Storage
- **Development uploads**: Continue using filesystem (no change)
- **Image URLs**: Will become `https://bucket-id.replit.app/filename.jpg`
- **Persistence**: Images survive all deployments forever

## Verification

After deployment, test by:
1. Uploading a new director profile image
2. Note the new Object Storage URL format
3. Deploy again - image will still work

The fix is already implemented and waiting for Object Storage configuration.