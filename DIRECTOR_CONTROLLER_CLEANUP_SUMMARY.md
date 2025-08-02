# Director Controller Cleanup - Removed Redundant Photo Update Function

## What Was Removed
- **Function**: `updateDirectorPhoto()` in `server/controllers/directors.ts`
- **Route**: `PATCH /api/directors/:id/photo` in `server/routes.ts`
- **Frontend Dependencies**: References to the PATCH endpoint in admin components

## Why This Was Redundant
The director photo upload workflow was unnecessarily complex:

### Before (Redundant):
1. `POST /api/directors/:id/photo` - Upload file ✅ (Updates both tables)
2. `PATCH /api/directors/:id/photo` - Update URL ❌ (Redundant step)

### After (Streamlined):
1. `POST /api/directors/:id/photo` - Upload file ✅ (Updates both tables)

## Benefits of This Cleanup
1. **Simplified Workflow**: Single upload endpoint handles everything
2. **Reduced Complexity**: No separate "update photo URL" step needed
3. **Consistent with Other Talent Types**: Photographers, editors, and creators use the generic upload system
4. **Better Maintainability**: Less code to maintain and debug

## Workflow Now
1. User selects photo file
2. Frontend calls `POST /api/directors/:id/photo` with file
3. Server uploads file and updates both database tables:
   - `director_profiles.photo_url`
   - `users.profile_image_url`
4. Frontend receives new photo URL and updates UI

This matches the streamlined workflow used by other talent types through the generic profile image upload system.