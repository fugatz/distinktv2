# AI Matching Database Fields Inventory
## Comprehensive Field Mapping for OpenAI Prompt Development
*Generated: January 29, 2025*

This document provides a complete inventory of all database fields available for AI talent matching across directors, photographers, editors, and creators. Use this for developing comprehensive OpenAI prompting for the AI matching algorithm.

---

## 🎯 **DIRECTOR DATA FIELDS**

### **Core Profile Information** (`director_profiles`)
- **bio** (text) - Professional biography and overview
- **location** (text) - Primary working location
- **website** (text) - Professional website URL
- **availableForWork** (boolean) - Current availability status
- **experienceLevel** (text) - Career level classification
- **reelUrl** (text) - Demo reel video URL
- **reelThumbnailUrl** (text) - Demo reel thumbnail image
- **photoUrl** (text) - Profile photo URL
- **gender** (text) - Gender identity
- **nationality** (text) - Nationality/citizenship
- **dayRate** (integer) - Daily rate for projects
- **phoneNumber** (text) - Contact phone number
- **immigrationStatus** (text) - Work authorization status
- **instagramUrl** (text) - Instagram profile
- **snapchatUrl** (text) - Snapchat profile

### **Geographic & Location Data** (`director_profiles`)
- **locationStrategy** (text) - "anywhere", "inclusive", "exclusive", "home_base_only"
- **preferredCountries** (text[]) - Countries willing to work in
- **excludedCountries** (text[]) - Countries not willing to work in
- **homeBaseCountry** (text) - Primary residence country
- **homeBaseCity** (text) - Primary residence city
- **homeBaseLat** (real) - Home base latitude for distance calculations
- **homeBaseLng** (real) - Home base longitude for distance calculations
- **maxTravelDistance** (integer) - Maximum travel distance in km
- **remoteWorkAvailable** (boolean) - Available for remote work
- **locationNotes** (text) - Additional location preferences

### **Portfolio & Work Data** (`portfolio_items`)
- **title** (text) - Project title
- **description** (text) - Project description
- **category** (text) - Project category/type
- **clientName** (text) - Client name
- **year** (integer) - Project year
- **creativeIntent** (text) - Creative goals and vision
- **technicalApproach** (text) - Technical execution details
- **clientContext** (text) - Client background and needs
- **directorRole** (text) - Director's specific role/contribution
- **budgetTier** (text) - Budget range classification
- **productionChallenges** (text) - Challenges faced and overcome
- **creativeCategories** (jsonb) - Structured creative classifications
- **visualStyles** (jsonb) - Visual style tags and attributes

### **Questionnaire Data** (`director_questionnaires` + related tables)

#### **Basic Information** (`director_basic_info`)
- **fullName** (varchar) - Full legal name
- **email** (varchar) - Email address
- **phone** (varchar) - Phone number
- **city** (varchar) - Current city
- **country** (varchar) - Current country
- **eligibleUS** (varchar) - US work eligibility
- **eligibilityDetails** (text) - Work authorization details
- **yearsExperience** (varchar) - Years of experience
- **currentlyRepresented** (varchar) - Representation status
- **representationDetails** (text) - Agency/management details
- **unionAffiliations** (text) - Union memberships

#### **Creative Style Data** (`director_creative_styles`)
- **visualStyles** (jsonb) - Visual style preferences and strengths
- **influencingDirectors** (jsonb) - Directors who influence their work
- **influenceAspects** (jsonb) - Specific aspects of influence
- **styleDescription** (text) - Written description of creative style
- **influences** (text) - Additional creative influences

#### **Open-Ended Responses** (`director_open_ended_responses`)
- **directorMotivation** (text) - What drives them as a director
- **commercialSuccessDefinition** (text) - How they define success
- **reelSelectionCriteria** (text) - How they choose reel content
- **problemSolvingExample** (text) - Problem-solving examples
- **preferredBriefType** (text) - Preferred project brief styles
- **visualStorytellingApproach** (text) - Approach to visual storytelling
- **uniqueDirectorialQuality** (text) - What makes them unique

#### **JSONB Questionnaire Fields** (`director_questionnaires`)
- **professionalLinksData** (jsonb) - Website, social media, awards, notable brands
- **projectPreferencesData** (jsonb) - Industry preferences, project types, budget ranges
- **workingStyleData** (jsonb) - Communication style, team preferences, working hours
- **careerFocusData** (jsonb) - Career goals, skills development, mentorship interests
- **availabilityData** (jsonb) - Current availability, project length preferences, travel willingness, day rate
- **openEndedData** (jsonb) - Personal story, unique qualities, passion projects

### **Spotify Integration** (`director_profiles`)
- **spotifyUsername** (text) - Spotify username
- **allowPlaylistAnalysis** (boolean) - Permission for music analysis
- **spotifyConnected** (boolean) - Connection status
- **spotifyAccessToken** (text) - API access token
- **spotifyRefreshToken** (text) - API refresh token

---

## 📸 **PHOTOGRAPHER DATA FIELDS**

### **Core Profile Information** (`photographer_profiles`)
- **bio** (text) - Professional biography
- **location** (text) - Primary working location
- **website** (text) - Professional website
- **availableForWork** (boolean) - Current availability
- **experienceLevel** (text) - Career level
- **photoUrl** (text) - Profile photo
- **specialty** (text[]) - Photography specialties array
- **equipmentList** (jsonb) - Camera and equipment details
- **studioAccess** (boolean) - Studio availability
- **studioLocation** (text) - Studio location
- **portfolioWebsite** (text) - Portfolio website
- **publicationCredits** (text[]) - Published work credits
- **shootingStyle** (text) - Photography style description
- **postProductionCapable** (boolean) - Post-processing capabilities

### **Professional Information**
- **gender** (text) - Gender identity
- **nationality** (text) - Nationality
- **territories** (text) - Working territories
- **dayRate** (integer) - Daily rate
- **passports** (jsonb) - Passport/travel documents
- **instagramUrl** (text) - Instagram profile
- **phoneNumber** (text) - Contact number
- **immigrationStatus** (text) - Work authorization

### **Geographic Data** (Same structure as directors)
- **locationStrategy** (text) - Location preferences strategy
- **preferredCountries** (text[]) - Preferred countries
- **excludedCountries** (text[]) - Excluded countries
- **homeBaseCountry** (text) - Home base
- **homeBaseCity** (text) - Home base city
- **maxTravelDistance** (integer) - Travel distance limit
- **remoteWorkAvailable** (boolean) - Remote work availability

### **Questionnaire Data** (`photographer_questionnaires`)
- **professionalLinksData** (jsonb) - Professional links and social media
- **projectPreferencesData** (jsonb) - Project type and industry preferences
- **workingStyleData** (jsonb) - Working style and communication
- **careerFocusData** (jsonb) - Career development goals
- **availabilityData** (jsonb) - Availability and scheduling
- **openEndedData** (jsonb) - Personal story and unique qualities

---

## ✂️ **EDITOR DATA FIELDS**

### **Core Profile Information** (`editor_profiles`)
- **bio** (text) - Professional biography
- **location** (text) - Primary location
- **website** (text) - Professional website
- **availableForWork** (boolean) - Availability status
- **experienceLevel** (text) - Experience level
- **photoUrl** (text) - Profile photo
- **softwareProficiency** (jsonb) - Software skills and proficiency levels
- **editingStyle** (text) - Editing style description
- **specialties** (text[]) - Editing specialties
- **colorGradingCapable** (boolean) - Color grading skills
- **motionGraphicsCapable** (boolean) - Motion graphics skills
- **soundDesignCapable** (boolean) - Sound design capabilities
- **hardwareSetup** (text) - Equipment and hardware
- **remoteCapable** (boolean) - Remote work capability

### **Professional Information**
- **gender** (text) - Gender identity
- **nationality** (text) - Nationality
- **territories** (text) - Working territories
- **dayRate** (integer) - Daily rate
- **passports** (jsonb) - Travel documents
- **instagramUrl** (text) - Instagram profile
- **phoneNumber** (text) - Contact information
- **immigrationStatus** (text) - Work authorization

### **Geographic Data** (Same structure as other roles)
- **locationStrategy** through **locationNotes** - Geographic preferences

### **Questionnaire Data** (`editor_questionnaires`)
- **professionalLinksData** (jsonb) - Professional links
- **projectPreferencesData** (jsonb) - Project preferences
- **workingStyleData** (jsonb) - Working style
- **careerFocusData** (jsonb) - Career focus
- **availabilityData** (jsonb) - Availability
- **openEndedData** (jsonb) - Personal responses

---

## 🎨 **CREATOR DATA FIELDS**

### **Core Profile Information** (`creator_profiles`)
- **displayName** (text) - Creator display name
- **bio** (text) - Creator biography
- **shortBio** (text) - Short biography (150 chars)
- **location** (text) - Location
- **website** (text) - Website
- **availableForWork** (boolean) - Availability
- **experienceLevel** (text) - Experience level
- **creatorType** (text) - Type of creator
- **primaryPlatform** (text) - Main social platform
- **contentNiche** (text[]) - Content niche areas
- **secondaryNiches** (text[]) - Secondary niches
- **totalFollowers** (integer) - Total follower count
- **avgEngagementRate** (numeric) - Average engagement rate
- **audienceDemographics** (jsonb) - Audience breakdown
- **turnaroundTime** (text) - Content delivery time
- **responseTime** (text) - Communication response time
- **preferredBrands** (text[]) - Preferred brand types
- **avoidBrands** (text[]) - Brands to avoid
- **languages** (text[]) - Languages spoken
- **captionLanguages** (text[]) - Caption languages
- **baseContentRate** (integer) - Base content rate
- **preferredDealStructure** (text) - Deal structure preference
- **minProjectBudget** (integer) - Minimum budget
- **hasMediaKit** (boolean) - Media kit availability
- **mediaKitUrl** (text) - Media kit URL
- **hasRateCard** (boolean) - Rate card availability
- **rateCardUrl** (text) - Rate card URL
- **commercialExperience** (boolean) - Commercial work experience
- **traditionalMediaInterest** (boolean) - Traditional media interest
- **completedBrandDeals** (integer) - Number of brand deals completed
- **totalEarnings** (integer) - Total earnings
- **remoteContentCapable** (boolean) - Remote content creation
- **verifiedStatus** (jsonb) - Platform verification status
- **specialAccess** (jsonb) - Special platform access/features

### **Geographic Data** (Same structure)
- **locationStrategy** through **locationNotes** - Geographic preferences

### **Questionnaire Data** (`creator_questionnaires`)
- **professionalLinksData** (jsonb) - Professional links
- **projectPreferencesData** (jsonb) - Project preferences
- **workingStyleData** (jsonb) - Working style
- **careerFocusData** (jsonb) - Career focus
- **availabilityData** (jsonb) - Availability
- **openEndedData** (jsonb) - Personal responses

---

## 🏷️ **UNIFIED TAG SYSTEM**

### **Tags Table** (`tags`)
- **id** (integer) - Unique tag ID
- **name** (text) - Tag name
- **category** (text) - Tag category (Industry, Visual Style, Technical, etc.)
- **description** (text) - Tag description
- **isActive** (boolean) - Active status

### **User-Tag Relationships**
- **director_tags** - Director tag assignments
- **photographer_tags** - Photographer tag assignments  
- **editor_tags** - Editor tag assignments
- **creator_tags** - Creator tag assignments

---

## 📊 **USER PROFILE DATA** (`users`)
- **id** (integer) - User ID
- **email** (text) - Email address
- **role** (text) - User role (director, photographer, editor, creator, client)
- **name** (text) - Display name
- **urlSlug** (text) - URL slug for portfolio
- **profileImageUrl** (text) - Profile image
- **verified** (boolean) - Verification status
- **status** (text) - Account status

---

## 🚀 **KEY CHANGES SINCE ORIGINAL AI MATCHING**

### **New Field Categories Added:**
1. **Work Areas/Territories** - Geographic working preferences with strategy-based matching
2. **JSONB Questionnaire Data** - Structured questionnaire responses in JSON format
3. **Open-Ended Responses** - Detailed text responses for deeper insights
4. **Unified Tag System** - Consolidated tag management across all talent types
5. **Professional Links** - Social media, awards, notable brands
6. **Enhanced Location Strategy** - 4 distinct location matching strategies
7. **Multi-Role Support** - Standardized fields across directors, photographers, editors, creators

### **Collapsed/Consolidated Fields:**
1. **Tags** - Previously scattered across multiple tables, now unified in single tags table
2. **Location Preferences** - Simplified from complex geographic arrays to strategy-based system
3. **Questionnaire Storage** - Moved from multiple tables to JSONB fields for flexibility

### **Enhanced Data Structure:**
1. **Portfolio Items** - Rich metadata including creative intent, technical approach, client context
2. **Creative Categories** - Structured categorization for better matching
3. **Visual Styles** - Comprehensive visual style classification
4. **Software Proficiency** - Detailed skill levels for editors
5. **Social Platform Integration** - Creator platform analytics and verification

---

## 💡 **AI MATCHING PROMPT DEVELOPMENT NOTES**

### **Primary Matching Dimensions:**
1. **Creative Compatibility** (40% weight) - Style, influences, creative approach
2. **Technical Compatibility** (30% weight) - Skills, experience, capabilities  
3. **Practical Compatibility** (20% weight) - Location, availability, budget
4. **Personal Compatibility** (10% weight) - Working style, communication preferences

### **Key Matching Fields Priority:**
1. **Creative Style Data** - Visual styles, influences, creative approach
2. **Open-Ended Responses** - Unique qualities, problem-solving examples
3. **Portfolio Metadata** - Creative intent, technical approach, challenges overcome
4. **Professional Experience** - Experience level, specialties, notable work
5. **Geographic Compatibility** - Location strategy, travel willingness
6. **Working Style** - Communication preferences, team collaboration style
7. **Tag Associations** - Industry experience, technical skills, visual styles

### **Multi-Role Considerations:**
- Directors: Focus on visual storytelling, creative vision, directorial style
- Photographers: Emphasize visual aesthetics, shooting style, technical capabilities
- Editors: Prioritize editing style, software proficiency, post-production skills  
- Creators: Weight social platform experience, content creation style, audience engagement

This inventory provides the complete field mapping needed to develop comprehensive AI matching prompts that leverage all available talent data for intelligent project-talent matching.