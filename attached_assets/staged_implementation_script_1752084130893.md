# Staged Implementation Test Script for Location Preferences

## Overview
This script breaks down the location preferences implementation into validated stages. After each stage, ask Replit AI to confirm completion and test functionality before proceeding.

---

## STAGE 1: Database Schema & Migration
**Objective**: Add new location preference fields to existing profile tables

### Step 1A: Schema Updates
```
Add the new location preference fields to the existing profile tables in schema.ts:
- director_profiles
- photographer_profiles  
- editor_profiles
- creator_profiles
- projects (production location fields)

Include proper TypeScript types and validation schemas.

CHECKPOINT: Please confirm the schema changes are complete and show me the updated type definitions for one profile table (director_profiles).
```

### Step 1B: Create Migration
```
Create a Drizzle migration file that:
1. Adds the new columns to all four profile tables
2. Adds the new columns to the projects table
3. Creates the necessary database indexes for performance
4. Sets appropriate default values

CHECKPOINT: Please show me the migration file and confirm it will run without conflicts with the existing schema.
```

### Step 1C: Test Database Changes
```
Run the migration in a test environment and verify:
1. All new columns are created successfully
2. Existing data is preserved
3. Indexes are created properly
4. No foreign key constraints are violated

CHECKPOINT: Confirm the migration ran successfully and show me a sample query that demonstrates the new fields exist.
```

---

## STAGE 2: Core Utility Functions
**Objective**: Create location calculation and validation utilities

### Step 2A: Location Utilities
```
Create /lib/locationUtils.ts with these functions:
- calculateDistance(lat1, lng1, lat2, lng2): Calculate distance between two points
- canTalentWorkInLocation(): Check if talent can work in a location based on their strategy
- calculateLocationCompatibility(): Generate 0-1 compatibility score for AI matching
- validateLocationStrategy(): Ensure location data is consistent

CHECKPOINT: Please test each utility function with sample data and show me the results.
```

### Step 2B: Geocoding Service
```
Create /lib/geocoding.ts that:
- Converts city names to coordinates using a geocoding API
- Caches results to avoid repeated API calls
- Handles errors gracefully
- Provides fallback coordinates for major cities

CHECKPOINT: Test the geocoding service with a few sample cities (New York, London, Tokyo) and show me the coordinate results.
```

### Step 2C: Country Data Management
```
Set up country data source that:
- Provides GeoJSON data for the world map
- Includes ISO country codes mapping
- Loads efficiently (cached or CDN-hosted)
- Handles country name variations and aliases

CHECKPOINT: Load the country data and show me that you can access both the GeoJSON and country code mapping.
```

---

## STAGE 3: API Endpoints
**Objective**: Create backend API routes for location preferences

### Step 3A: Profile Location Endpoints
```
Create API routes that integrate with your existing profile system:
- GET /api/profiles/:profileType/:userId/location-preferences
- PUT /api/profiles/:profileType/:userId/location-preferences
- Ensure proper authentication and authorization
- Follow existing API response patterns

CHECKPOINT: Test both endpoints with sample data for at least one profile type. Show me the request/response examples.
```

### Step 3B: Location Utility Endpoints
```
Create supporting API routes:
- GET /api/location/countries (country list for map)
- POST /api/location/geocode (city to coordinates)
- POST /api/location/check-availability (talent availability check)

CHECKPOINT: Test each endpoint and show me sample request/response data.
```

### Step 3C: API Integration Testing
```
Test the complete API workflow:
1. Fetch a talent profile's current location preferences
2. Update their location preferences via PUT
3. Verify the changes were saved correctly
4. Test location availability checking

CHECKPOINT: Show me a complete workflow test that demonstrates all APIs working together.
```

---

## STAGE 4: React Components
**Objective**: Build the location preference selector UI

### Step 4A: Strategy Selection Component
```
Create LocationStrategySelector component:
- Radio buttons for the four strategies (anywhere, inclusive, exclusive, home-base-only)
- Clear descriptions for each option
- Conditional UI that shows/hides map based on selection
- Integration with existing form patterns

CHECKPOINT: Show me the component rendering all four strategy options with proper conditional logic.
```

### Step 4B: Interactive Map Component
```
Create InteractiveMap component using Leaflet:
- Loads country GeoJSON data
- Handles click events for country selection/deselection
- Shows visual feedback for selected/excluded countries
- Responsive design for mobile and desktop
- Different modes for inclusion vs exclusion

CHECKPOINT: Show me the map component working in both inclusion and exclusion modes with visual feedback.
```

### Step 4C: Complete Location Selector
```
Create the main LocationPreferenceSelector component that:
- Combines strategy selection + map + country search
- Manages all state properly
- Handles form validation
- Works for all four talent types with appropriate messaging
- Integrates with existing UI components

CHECKPOINT: Show me the complete component working with state management and form integration.
```

---

## STAGE 5: Profile Integration
**Objective**: Integrate the location selector into existing signup/profile flows

### Step 5A: Signup Flow Integration
```
Add LocationPreferenceSelector to existing talent signup flows:
- Directors, photographers, editors, creators
- Proper step ordering in multi-step forms
- Required field validation
- Save progress functionality

CHECKPOINT: Show me the component integrated into at least one signup flow and demonstrate saving location preferences.
```

### Step 5B: Profile Edit Integration
```
Add location preferences to existing profile editing:
- Load current preferences from database
- Allow updates without affecting other profile data
- Proper success/error messaging
- Maintain existing UI/UX patterns

CHECKPOINT: Demonstrate loading existing preferences, making changes, and saving successfully.
```

### Step 5C: Form Validation & Error Handling
```
Implement comprehensive form validation:
- Required fields (home base always required)
- Logical validation (can't exclude and include same country)
- Error messaging that matches existing patterns
- Handle API errors gracefully

CHECKPOINT: Show me validation working for various error cases and edge scenarios.
```

---

## STAGE 6: AI Matching Integration
**Objective**: Integrate location data with existing AI matching system

### Step 6A: Location Compatibility Scoring
```
Update AI matching to include location compatibility:
- Integrate with existing matching algorithms
- Weight location score appropriately with other factors
- Handle all location strategies efficiently
- Provide clear reasoning for match decisions

CHECKPOINT: Show me location compatibility scoring working with sample talent and project data.
```

### Step 6B: Database Query Optimization
```
Optimize database queries for AI matching:
- Use the new indexes effectively
- Efficient location-based filtering
- Batch processing for large talent pools
- Performance testing with realistic data volumes

CHECKPOINT: Run performance tests and show me query execution times for location-based matching.
```

### Step 6C: Matching Results Integration
```
Update matching results to include location insights:
- Show why talent was or wasn't matched based on location
- Display distance/travel requirements
- Indicate remote work capabilities
- Integrate with existing match result displays

CHECKPOINT: Show me complete matching results that include location factors and reasoning.
```

---

## STAGE 7: Data Migration & Testing
**Objective**: Migrate existing data and comprehensive testing

### Step 7A: Data Migration Script
```
Create migration script for existing location data:
- Analyze current territories/availableRegions arrays
- Convert to new location strategy system
- Geocode existing location text to coordinates
- Preserve all existing work authorization data
- Create backup and rollback procedures

CHECKPOINT: Run migration on test data and show me before/after comparisons.
```

### Step 7B: Comprehensive Testing
```
Run complete system tests:
- All talent types can set location preferences
- AI matching uses location data correctly
- Profile updates work properly
- Performance is acceptable under load
- Edge cases are handled gracefully

CHECKPOINT: Provide a test report showing all functionality working correctly.
```

### Step 7C: Production Deployment Plan
```
Create deployment plan that:
- Minimizes downtime
- Handles rollback scenarios
- Includes monitoring and alerting
- Plans for user communication
- Documents any manual steps required

CHECKPOINT: Review the deployment plan and confirm all risks are mitigated.
```

---

## Usage Instructions

1. **Copy each stage prompt to Replit AI one at a time**
2. **Wait for completion confirmation at each checkpoint**
3. **Test the functionality described before proceeding**
4. **If any stage fails, fix issues before moving to next stage**
5. **Document any deviations or issues encountered**

## Success Criteria
- [ ] All database changes deployed successfully
- [ ] Location preferences can be set for all talent types
- [ ] AI matching incorporates location compatibility
- [ ] Existing data migrated without loss
- [ ] Performance meets requirements
- [ ] UI/UX matches existing platform standards

## Rollback Plan
If any stage fails catastrophically:
1. Revert database migrations
2. Remove new API endpoints
3. Restore previous location field usage
4. Communicate changes to affected users