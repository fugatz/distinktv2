# Replit AI Prompt: Interactive World Map for Talent Location Selection

## Context
I have an existing talent platform built with React/TypeScript frontend, Node.js/Express backend, and PostgreSQL with Drizzle ORM. The platform has four talent types: directors, editors, photographers, and creators. I need to add an interactive world map where talents can select countries (and optionally cities) they're willing to work in during signup and profile editing.

## Requirements

### 1. Install Dependencies
Install the following packages:
```bash
npm install leaflet react-leaflet @types/leaflet
npm install --save-dev @types/geojson
```

### 2. Database Schema Updates

**IMPORTANT**: You already have location-related fields in your talent profile tables. This update will enhance and optimize your existing location system rather than replacing it entirely.

**Current location fields to leverage:**
- `location`: text field (keep as general location description)
- `territories`: jsonb array in director profiles (migrate to new system)
- `availableRegions`: jsonb array in director/creator profiles (migrate to new system)
- `travelWillingness`: text field (enhance with new structured approach)
- `nationality`: text field (keep for citizenship/contract purposes)
- `passports`: jsonb array (keep for work authorization)
- `immigrationStatus`: text field (keep for work authorization)
- `visaDetails`: jsonb array (keep for work authorization)
- `workRestrictions`: text field (keep for legal restrictions)

**New fields to add to all talent profile tables** (directorProfiles, photographerProfiles, editorProfiles, creatorProfiles):

```typescript
// Add these fields to existing profile tables:
locationStrategy: text("location_strategy").$type<"anywhere" | "inclusive" | "exclusive" | "home_base_only">().default("anywhere"),
preferredCountries: jsonb("preferred_countries").$type<string[]>().default([]), // Only for 'inclusive' strategy
excludedCountries: jsonb("excluded_countries").$type<string[]>().default([]),   // Only for 'exclusive' strategy
homeBaseCountry: text("home_base_country"), // Always required - for contracts & distance calc
homeBaseCity: text("home_base_city"),       // Always required - for contracts & distance calc  
homeBaseLat: real("home_base_lat"),         // For distance calculations
homeBaseLng: real("home_base_lng"),         // For distance calculations
maxTravelDistance: integer("max_travel_distance"), // Only for 'home_base_only' strategy (km)
remoteWorkAvailable: boolean("remote_work_available").default(false), // Standardize across all profiles
locationNotes: text("location_notes"), // Free text for complex cases
```

**For projects table, add:**
```typescript
// Production location fields
shootCountry: text("shoot_country"),
shootCity: text("shoot_city"),  
shootLat: real("shoot_lat"),
shootLng: real("shoot_lng"),
allowRemote: boolean("allow_remote").default(false),
localTalentPreferred: boolean("local_talent_preferred").default(false),
```

**Database Indexes for Performance:**
```sql
-- Add these indexes for efficient location-based queries
CREATE INDEX idx_talent_location_strategy ON director_profiles(location_strategy);
CREATE INDEX idx_talent_home_country ON director_profiles(home_base_country);
CREATE INDEX idx_talent_location_coords ON director_profiles(home_base_lat, home_base_lng);
CREATE GIN INDEX idx_talent_preferred_countries ON director_profiles USING gin(preferred_countries);
CREATE GIN INDEX idx_talent_excluded_countries ON director_profiles USING gin(excluded_countries);

-- Repeat similar indexes for photographer_profiles, editor_profiles, creator_profiles
```

**Migration Strategy for Existing Data:**
1. **territories/availableRegions** → Parse and convert to new locationStrategy system
2. **travelWillingness** → Map to maxTravelDistance and locationStrategy  
3. **location** → Use to geocode homeBaseCountry, homeBaseCity, coordinates
4. Keep existing work authorization fields separate from location preferences

Create the migration file using Drizzle ORM syntax compatible with our existing schema.

### 3. Interactive Location Preference Component
Create a React component called `LocationPreferenceSelector` that handles the smart location logic:

**Features:**
- **Strategy Selection**: Radio buttons for "Anywhere", "Only specific countries", "Anywhere except...", "Home base region only"
- **Conditional UI**: Show map/country selection only when relevant to chosen strategy
- **Smart Defaults**: Start with "Anywhere" selected (most common case)
- **Exclusion Mode**: When "Anywhere except..." is selected, show map with "click to exclude" messaging
- **Inclusion Mode**: When "Only specific countries" is selected, show "click to include" messaging
- **Home Base**: Always collect home base city for distance calculations and contract purposes
- **Visual Feedback**: Clear visual distinction between included/excluded/neutral countries
- **Efficiency**: Only store meaningful data (don't store 180 countries when someone selects "anywhere")

**Props Interface:**
```typescript
interface LocationPreferenceSelectorProps {
  strategy: 'anywhere' | 'inclusive' | 'exclusive' | 'home-base-only';
  preferredCountries: string[];
  excludedCountries: string[];
  homeBaseCountry: string;
  homeBaseCity: string;
  maxTravelDistance?: number;
  remoteWorkAvailable: boolean;
  onStrategyChange: (strategy: string) => void;
  onCountriesChange: (preferred: string[], excluded: string[]) => void;
  onHomeBaseChange: (country: string, city: string) => void;
  onRemoteWorkChange: (available: boolean) => void;
  className?: string;
}
```

**UI Flow:**
1. **Step 1**: "Where is your home base?" (Always required - needed for contracts and distance calculations)
2. **Step 2**: "Where can you work?"
   - 🌍 Anywhere in the world
   - 📍 Only in specific countries [Shows map for selection]
   - 🚫 Anywhere except certain countries [Shows map for exclusions] 
   - 🏠 Only within [X] km of my home base [Shows distance slider]
3. **Step 3**: "Do you offer remote work services?" (Always asked regardless of location strategy)

### 4. Integration Points

**Signup Flow Integration:**
- Add the LocationSelector component to the existing talent signup process
- Make it a required step after basic profile information
- Show different messaging based on talent type ("Where do you shoot?" for photographers, "Where do you create content?" for creators, etc.)

**Profile Edit Integration:**  
- Add to existing profile editing interface
- Should load current selections from database
- Save changes via existing profile update API

### 5. API Endpoints
Update existing and create new endpoints that integrate with your current profile system:

```typescript
// GET /api/profiles/:profileType/:userId/location-preferences  
// Works with director_profiles, photographer_profiles, editor_profiles, creator_profiles
// Returns current location strategy and preferences

// PUT /api/profiles/:profileType/:userId/location-preferences
// Updates location preferences using your existing profile update patterns
// Body: {
//   locationStrategy: 'anywhere' | 'inclusive' | 'exclusive' | 'home_base_only',
//   preferredCountries?: string[], 
//   excludedCountries?: string[],
//   homeBaseCountry: string,
//   homeBaseCity: string,
//   homeBaseLat?: number,
//   homeBaseLng?: number,
//   maxTravelDistance?: number,
//   remoteWorkAvailable: boolean,
//   locationNotes?: string
// }

// GET /api/profiles/:profileType/:userId/work-authorization
// Returns existing fields: nationality, passports, immigrationStatus, visaDetails, workRestrictions

// GET /api/location/geocode
// Geocode city names to coordinates for distance calculations
// Body: { city: string, country: string }
// Returns: { lat: number, lng: number, formatted_address: string }

// POST /api/location/check-availability
// Check if talent can work in specific location using new efficient system
// Body: { userId: string, profileType: string, targetCountry: string, targetCity?: string }
// Returns: { canWork: boolean, reasoning: string, workType: 'local'|'travel'|'remote' }

// GET /api/location/countries
// Returns list of all countries with codes and names (for the map component)
```

### 6. AI Matching Database Preparation

**Efficient Location Matching Functions:**
Create utility functions that handle the different location strategies:

```typescript
// Check if talent can work in specific location based on their strategy
function canTalentWorkInLocation(
  talentStrategy: string,
  talentPreferred: string[],
  talentExcluded: string[],
  talentHomeLat: number,
  talentHomeLng: number,
  talentMaxDistance: number,
  targetCountry: string,
  targetLat?: number,
  targetLng?: number
): boolean {
  switch (talentStrategy) {
    case 'anywhere': return true;
    case 'inclusive': return talentPreferred.includes(targetCountry);
    case 'exclusive': return !talentExcluded.includes(targetCountry);
    case 'home-base-only': 
      if (!targetLat || !targetLng) return false;
      return calculateDistance(talentHomeLat, talentHomeLng, targetLat, targetLng) <= talentMaxDistance;
  }
}

// Calculate location compatibility score (0-1) for AI matching
function calculateLocationCompatibility(
  talent: TalentLocationData, 
  production: ProductionLocationData
): number {
  // Returns higher scores for better matches:
  // 1.0 = Perfect (local or strongly preferred)
  // 0.8 = Good (within strategy, travel required)
  // 0.6 = Acceptable (remote work option)
  // 0.0 = Cannot work
}
```

**Optimized Database Queries:**
Prepare efficient queries that don't scan through 180+ country arrays:

```sql
-- Find talents available for specific country (efficient for all strategies)
SELECT t.* FROM talent t WHERE
  (t.locationStrategy = 'anywhere') OR
  (t.locationStrategy = 'inclusive' AND t.preferredCountries @> '["US"]') OR  
  (t.locationStrategy = 'exclusive' AND NOT t.excludedCountries @> '["US"]') OR
  (t.locationStrategy = 'home-base-only' AND t.homeBaseCountry = 'US')

-- Find talents within distance of production location
SELECT t.*, 
  calculate_distance(t.homeBaseLat, t.homeBaseLng, $prodLat, $prodLng) as distance
FROM talent t 
WHERE 
  t.locationStrategy = 'home-base-only' AND
  calculate_distance(t.homeBaseLat, t.homeBaseLng, $prodLat, $prodLng) <= t.maxTravelDistance

-- Find remote-capable talents (when location isn't suitable)
SELECT t.* FROM talent t 
WHERE t.remoteWorkAvailable = true
  AND (/* talent can't work in production location but offers remote */)

-- Combined efficiency query for AI matching
SELECT t.*,
  CASE 
    WHEN t.locationStrategy = 'anywhere' THEN 1.0
    WHEN t.locationStrategy = 'inclusive' AND t.preferredCountries @> $targetCountryArray THEN 0.9
    WHEN t.locationStrategy = 'exclusive' AND NOT t.excludedCountries @> $targetCountryArray THEN 0.8
    WHEN t.locationStrategy = 'home-base-only' AND calculate_distance(t.homeBaseLat, t.homeBaseLng, $prodLat, $prodLng) <= t.maxTravelDistance THEN 0.9
    WHEN t.remoteWorkAvailable = true THEN 0.6
    ELSE 0.0 
  END as location_score
FROM talent t 
WHERE /* location_score > 0 AND other skill filters */
```

### 7. Country Data
Use Natural Earth country data. Either:
- Include a static GeoJSON file in the project, OR
- Fetch from a CDN like: `https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson`

Include country code mapping (ISO 3166-1 alpha-2) to ensure consistency.

### 7. Styling Requirements
- Match the existing platform design system
- Use consistent colors, fonts, and spacing
- Ensure accessibility (keyboard navigation, proper contrast)
- Mobile-responsive with touch-friendly controls
- Loading states and error handling

### 9. TypeScript Types
Create proper TypeScript interfaces for the efficient location model:
```typescript
interface TalentLocationData {
  locationStrategy: 'anywhere' | 'inclusive' | 'exclusive' | 'home-base-only';
  preferredCountries: string[]; // Only populated for 'inclusive' strategy
  excludedCountries: string[];  // Only populated for 'exclusive' strategy
  homeBaseCountry: string;      // Always required
  homeBaseCity: string;         // Always required
  homeBaseLat: number;          // Always required for distance calculations
  homeBaseLng: number;          // Always required for distance calculations  
  maxTravelDistance?: number;   // Only for 'home-base-only' strategy (km)
  remoteWorkAvailable: boolean; // Always collected
  locationNotes?: string;       // Free text for complex cases
}

interface TalentWorkAuthorization {
  citizenship: string;                    // For contract purposes
  workAuthorization: string[];           // Countries where legally authorized
  requiresVisa: Record<string, string>;  // Countries requiring visas and types
}

interface ProductionLocationData {
  shootCountry: string;
  shootCity?: string;
  shootLat?: number;
  shootLng?: number;
  allowRemote: boolean;
  localTalentPreferred: boolean;
  estimatedShootDates?: Date[];
}

interface LocationCompatibilityResult {
  canWork: boolean;
  score: number; // 0-1 for AI matching
  distance?: number; // km if applicable
  workType: 'local' | 'travel' | 'remote';
  reasoning: string; // "Lives in target country", "Within travel radius", "Remote work available", etc.
  legallyAuthorized?: boolean; // Based on work authorization data
}

// For AI matching system integration
interface LocationMatchingCriteria {
  maxDistance?: number;
  preferLocal?: boolean;
  allowRemote?: boolean;
  budgetForTravel?: boolean;
  urgency?: 'low' | 'medium' | 'high';
}
```

### 10. Additional Features
- **Smart defaults**: Default to "Anywhere" strategy (most common case)
- **Country search**: Type-ahead search for countries when using inclusion/exclusion modes
- **Validation**: Prevent illogical selections (e.g., excluding more countries than including)
- **Visual clarity**: Clear messaging like "Click countries to EXCLUDE" vs "Click countries to INCLUDE"
- **Bulk actions**: "Exclude all EU", "Include only North America" shortcuts for common patterns
- **Save state**: Don't lose strategy/selections if user navigates away
- **Migration helper**: For existing talents, provide easy conversion from current "where can you legally work" data
- **Efficiency warnings**: Show message like "You've selected 150+ countries. Consider using 'Anywhere except...' instead"

## Relationship to Existing Location/Work Authorization Fields

**Current fields in your schema that will be preserved:**
- `nationality`: Keep for citizenship/contract purposes
- `passports`: Keep for legal work authorization
- `immigrationStatus`: Keep for legal work authorization  
- `visaDetails`: Keep for complex visa situations
- `workRestrictions`: Keep for legal restrictions
- `location`: Keep as general location description field

**Current fields that will be migrated to the new system:**
- `territories`: jsonb array in director profiles → migrate to new locationStrategy system
- `availableRegions`: jsonb array in director/creator profiles → migrate to new locationStrategy system  
- `travelWillingness`: text field → enhance with structured maxTravelDistance + locationStrategy

**Migration Script Needed:**
Create a migration script that:
1. Analyzes existing `territories`/`availableRegions` arrays
2. If array has 150+ countries → set `locationStrategy = "anywhere"`
3. If array has <10 countries → set `locationStrategy = "inclusive"` with `preferredCountries`
4. Parse `location` field to extract `homeBaseCountry`, `homeBaseCity`  
5. Geocode home base cities to get coordinates for distance calculations
6. Map `travelWillingness` text to appropriate `locationStrategy` and `maxTravelDistance`

**Benefits of this approach:**
- Separates legal work capability from willingness to travel
- More efficient database storage and queries
- Better data for AI matching algorithms
- Maintains all existing legal/compliance data
- Provides much better UX for talent during profile setup

## File Structure Expected
Integrate with your existing project structure:

```
/components/
  /LocationPreferenceSelector/
    - LocationPreferenceSelector.tsx (main component)
    - LocationStrategySelector.tsx (radio button strategy selection)
    - InteractiveMap.tsx (Leaflet map component)
    - CountrySearch.tsx (search/autocomplete)
    - SelectedCountriesList.tsx (list with remove buttons)
    - LocationPreferenceSelector.module.css
    
/lib/
  - locationUtils.ts (country codes, distance calculations, validation)
  - geocoding.ts (city to coordinates conversion)
  
/api/routes/
  - locationRoutes.ts (new location endpoints)
  - Update existing profile routes to handle new location fields
  
/types/
  - Update existing profile types with new location fields
  - location.ts (new location-specific types)
  
/data/
  - countries.geojson (or fetch from CDN)
  - countryCodes.json (ISO codes mapping)

/migrations/ (using your existing Drizzle migration pattern)
  - YYYY-MM-DD-add-location-preferences.ts
  - YYYY-MM-DD-migrate-existing-location-data.ts
```

**Integration with Existing Profile Components:**
- Add LocationPreferenceSelector to your existing talent signup flows
- Add to existing profile editing components for directors, photographers, editors, creators
- Use your existing form validation patterns and UI component library
- Follow your existing API response patterns and error handling

## AI Matching Integration Preparation

### Location-Based Matching Algorithm Setup
Prepare the foundation for AI matching by implementing:

**Scoring Functions:**
```typescript
// Calculate location compatibility score for AI system
function calculateLocationScore(
  talent: TalentLocationData, 
  production: ProductionLocationData,
  criteria: LocationMatchingCriteria
): LocationCompatibilityResult {
  // Perfect match: talent works in production country
  // Good match: talent within travel radius  
  // Acceptable match: remote work available
  // Return 0-1 score for AI weighting
}
```

**Database Query Builders:**
Create query builder functions that the AI matching system can call:
- `findTalentByLocation(country, city?, radius?)`
- `findTalentWithRemoteCapability(skills)`  
- `calculateLocationScores(talentIds, productionLocation)`

**Caching Layer:**
Implement location data caching for performance:
- Cache country/city coordinate lookups
- Cache distance calculations for common routes
- Pre-calculate travel time estimates for major city pairs

### Future AI Integration Points
Document these integration hooks for when AI matching is updated:

1. **Location Weight in AI Algorithm**: How much location compatibility affects overall match score
2. **Travel Cost Estimation**: Factor estimated travel costs into recommendations  
3. **Time Zone Considerations**: For remote work scheduling
4. **Visa/Work Authorization**: Check work eligibility by country
5. **Cultural/Language Matching**: Prefer talents familiar with shoot location culture

## Implementation Notes
- **Database Integration**: Use your existing Drizzle ORM patterns and migration system
- **Profile Updates**: Integrate with your existing profile update workflows that handle director_profiles, photographer_profiles, editor_profiles, creator_profiles tables
- **API Patterns**: Follow your existing API route patterns and response formats
- **Component Integration**: Use your existing UI component library and styling patterns
- **Form Validation**: Integrate with your existing createInsertSchema validation patterns
- **Migration Strategy**: Create Drizzle migrations to add new fields and migrate existing territories/availableRegions data
- **Performance**: Ensure the map component is lazy-loaded to not affect initial page load
- **Error Handling**: Handle edge cases like invalid country codes using your existing error patterns
- **Caching**: Consider caching country data in localStorage for better performance
- **Multi-talent Support**: Component should work for all four talent types (directors, photographers, editors, creators) with appropriate messaging
- **Backward Compatibility**: Maintain existing location-related fields during transition period
- **Testing**: Test migration scripts thoroughly with your existing data before deploying

## Success Criteria
1. Talents can easily select multiple countries during signup
2. Existing talent profiles can be updated with location preferences  
3. Data is properly stored and retrieved from PostgreSQL with optimized indexes
4. Component integrates seamlessly with existing UI/UX
5. Performance remains optimal (no significant load time impact)
6. Mobile experience is fully functional
7. **Database structure supports efficient AI matching queries**
8. **Geographical utility functions are ready for AI system integration**
9. **Location compatibility scoring system is implemented**
10. **Query performance is optimized for matching thousands of talents against productions**

## Post-Implementation: AI Matching Integration
Once this location system is complete, you'll be able to enhance your AI matching by:
- Adding location compatibility as a weighted factor in talent recommendations
- Implementing distance-based talent filtering  
- Supporting remote vs. on-location project matching
- Calculating travel cost estimates for budget considerations
- Optimizing talent suggestions based on production location and timing

Please implement this step by step, starting with the database schema, then the map component, followed by API integration, and finally the UI integration points.