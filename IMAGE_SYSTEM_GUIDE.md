# Profile Image System - Developer Guide

## Overview
The profile image system was standardized to use `users.profileImageUrl` as the primary storage field, with legacy `*_profiles.photoUrl` fields maintained for backward compatibility.

## Critical Rule
**Always prioritize `user.profileImageUrl` over legacy profile fields.**

## Correct Implementation Patterns

### ✅ Component Image Display
```javascript
// In any component displaying user images
const imageUrl = user?.profileImageUrl || directorProfile?.photoUrl;

// With debugging (recommended during development)
console.log('Image priority check:', {
  userProfileImageUrl: user?.profileImageUrl,
  profilePhotoUrl: directorProfile?.photoUrl, 
  finalSelected: user?.profileImageUrl || directorProfile?.photoUrl
});
```

### ✅ useProfileImage Hook Usage
```javascript
// The hook already handles priority correctly
const { profileImageUrl } = useProfileImage(user);
```

### ✅ Cache Invalidation After Upload
```javascript
// After successful image upload, invalidate relevant caches
queryClient.removeQueries({ queryKey: ['/api/me'] });
queryClient.removeQueries({ queryKey: ['/api/director/profile/current'] });
```

## Wrong Patterns (Causes Bugs)

### ❌ Incorrect Priority Order
```javascript
// This shows old images instead of new uploads
const imageUrl = directorProfile?.photoUrl || user?.profileImageUrl;
```

### ❌ Only Checking Legacy Field
```javascript
// Misses uploads to the standardized field
if (directorProfile?.photoUrl) {
  setProfileImage(directorProfile.photoUrl);
}
```

## Database Schema

### Primary Storage (Use This)
- `users.profileImageUrl` - Standardized field for all user profile images
- Updated by upload endpoints
- Returned by `/api/me` and role-specific profile endpoints

### Legacy Storage (Backward Compatibility Only)
- `director_profiles.photoUrl` - Old director images
- `photographer_profiles.photoUrl` - Old photographer images  
- `editor_profiles.photoUrl` - Old editor images
- `creator_profiles.photoUrl` - Old creator images

## Files Using Image System

### Core Components ✅ Fixed
- `client/src/hooks/use-profile-image.ts` - Main priority logic
- `client/src/components/layout/app-header.tsx` - Sidebar avatar
- `client/src/pages/director-profile-edit.tsx` - Director edit page
- `client/src/pages/director/portfolio.tsx` - Director portfolio
- `client/src/pages/admin/projects/[id]/curation.tsx` - Admin interface

### Files To Check When Making Changes
- Any new portfolio components
- Admin user management interfaces  
- Profile display components
- Image upload handlers

## Testing Checklist

When implementing image-related features:

1. **Upload Test**: Upload new image and verify it appears immediately
2. **Priority Test**: Ensure new image overrides any old cached image
3. **Fallback Test**: Verify old images still show if no new image exists
4. **Cache Test**: Check that browser refresh shows the latest image
5. **Cross-Component Test**: Verify image appears in sidebar, profile page, and admin interfaces

## Build Requirements

After making image system changes:
1. Run `npm run build` to create fresh frontend build
2. Restart server to serve updated code
3. Force browser refresh (Ctrl+F5) to clear cached JavaScript

## Troubleshooting

**Problem**: New uploads don't appear in UI
**Solution**: Check component priority order and cache invalidation

**Problem**: Browser shows old image after upload  
**Solution**: Rebuild frontend and restart server to clear caches

**Problem**: Some components show new image, others show old
**Solution**: Check all components use correct priority pattern

## August 5, 2025 Resolution

The system-wide image display issue was resolved by:
1. Identifying components using wrong priority order
2. Updating to prioritize `user.profileImageUrl` first
3. Adding comprehensive debugging logs
4. Rebuilding and restarting to clear caches
5. Deprecating backup files to prevent regression

All image displays now work correctly across the application.