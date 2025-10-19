import { Request, Response } from "express";
import { storage } from "../storage";
import { eq } from "drizzle-orm";
import {
  insertDirectorCreativeStyleSchema,
  insertDirectorProjectPreferenceSchema,
  insertDirectorWorkingStyleSchema,
  insertDirectorCareerFocusSchema,
  insertDirectorOpenEndedResponseSchema,
  insertDirectorQuestionnaireSchema,
  insertDirectorProfileSchema,
  insertDirectorBasicInfoSchema,
  directorBasicInfo,
  directorQuestionnaires,
} from "../../shared/schema";
import { z } from "zod";

// Initialize editor profile if it doesn't exist
export async function initEditorProfile(req: Request, res: Response) {
  try {
    const editorUserId = parseInt(req.params.editorId);
    if (isNaN(editorUserId)) {
      return res.status(400).json({ message: "Invalid editor user ID" });
    }
    
    console.log(`Checking for existing editor profile for user ID ${editorUserId}`);
    
    // First, check if a profile already exists for this user
    const existingProfile = await storage.getEditorProfileByUserId(editorUserId);
    if (existingProfile) {
      console.log(`Found existing editor profile with ID ${existingProfile.id} for user ID ${editorUserId}`);
      return res.status(200).json({ 
        message: "Editor profile already exists", 
        profile: existingProfile,
        editorId: existingProfile.id // Return the actual editor profile ID
      });
    }
    
    // Find the user associated with this user ID
    const user = await storage.getUser(editorUserId);
    if (!user) {
      return res.status(404).json({ message: "No user found with this ID", userId: editorUserId });
    }
    
    if (user.role !== "editor") {
      return res.status(403).json({ 
        message: "This user is not an editor and cannot have an editor profile", 
        userId: editorUserId,
        userRole: user.role
      });
    }
    
    console.log(`Creating new editor profile for user ${editorUserId}`);
    
    // Create the editor profile with default values
    const newProfile = await storage.createEditorProfile({
      userId: editorUserId,
      bio: "",
      location: "",
      website: "",
      experienceLevel: "emerging",
      editingStyle: "",
      remoteCapable: true,
      availableForWork: true,
      portfolioUrls: [],
      languages: ["English"],
      locationStrategy: "anywhere",
      remoteWorkAvailable: true
    });
    
    console.log(`Successfully created editor profile with ID ${newProfile.id} for user ${editorUserId}`);
    
    return res.status(201).json({ 
      message: "Editor profile created successfully", 
      profile: newProfile,
      editorId: newProfile.id
    });
    
  } catch (error) {
    console.error("Error in initEditorProfile:", error);
    return res.status(500).json({ 
      message: "Internal server error", 
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Initialize director profile if it doesn't exist
export async function initDirectorProfile(req: Request, res: Response) {
  try {
    const directorUserId = parseInt(req.params.directorId);
    if (isNaN(directorUserId)) {
      return res.status(400).json({ message: "Invalid director user ID" });
    }
    
    console.log(`Checking for existing profile for user ID ${directorUserId}`);
    
    // First, check if a profile already exists for this user
    const existingProfile = await storage.getDirectorProfileByUserId(directorUserId);
    if (existingProfile) {
      console.log(`Found existing profile with ID ${existingProfile.id} for user ID ${directorUserId}`);
      return res.status(200).json({ 
        message: "Director profile already exists", 
        profile: existingProfile,
        directorId: existingProfile.id // Return the actual director profile ID
      });
    }
    
    // Find the user associated with this user ID
    const user = await storage.getUser(directorUserId);
    if (!user) {
      return res.status(404).json({ message: "No user found with this ID", userId: directorUserId });
    }
    
    if (user.role !== "director") {
      return res.status(403).json({ 
        message: "This user is not a director and cannot have a director profile", 
        userId: directorUserId,
        userRole: user.role
      });
    }
    
    // Double-check for any existing profiles with this user's email to prevent duplicates
    const email = user.email;
    const allUsers = await storage.getAllUsers();
    
    // Get all users with the same email
    const usersWithSameEmail = allUsers.filter(u => u.email === email);
    
    if (usersWithSameEmail.length > 1) {
      console.log(`Found ${usersWithSameEmail.length} users with the same email ${email}`);
      
      // Check if any of these users already have a director profile
      for (const userWithSameEmail of usersWithSameEmail) {
        if (userWithSameEmail.id !== directorUserId) { // Skip the current user
          const existingProfileForEmail = await storage.getDirectorProfileByUserId(userWithSameEmail.id);
          if (existingProfileForEmail) {
            console.log(`Found existing profile with ID ${existingProfileForEmail.id} for another user ID ${userWithSameEmail.id} with the same email ${email}`);
            return res.status(409).json({ 
              message: "A director profile with this email already exists", 
              existingProfileId: existingProfileForEmail.id,
              email
            });
          }
        }
      }
    }
    
    console.log(`Creating director profile for user ID ${directorUserId}`);
    
    // Create a minimal director profile with only required fields
    const profile = await storage.createDirectorProfile({
      userId: directorUserId,
      bio: "",
      location: "",
      experienceLevel: "",
      availableForWork: true
    });
    
    console.log(`Successfully created director profile:`, profile);
    
    return res.status(201).json({ 
      message: "Director profile created", 
      profile: profile,
      directorId: profile.id // Return the actual director profile ID 
    });
  } catch (error) {
    console.error("Error initializing director profile:", error);
    // Send more detailed error info for debugging
    return res.status(500).json({ 
      message: "Failed to initialize director profile", 
      error: error instanceof Error ? error.message : String(error),
      directorUserId: req.params.directorId
    });
  }
}

// Get a director's full questionnaire
export async function getDirectorQuestionnaire(req: Request, res: Response) {
  try {
    const directorProfileId = parseInt(req.params.directorId);
    if (isNaN(directorProfileId)) {
      return res.status(400).json({ message: "Invalid director profile ID" });
    }



    // Set cache-control headers to prevent browser caching
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');

    // Get director profile by ID to get the user ID
    const directorProfile = await storage.getDirectorProfileById(directorProfileId);
    if (!directorProfile) {

      return res.status(200).json({
        questionnaire: null,
        creativeStyle: null,
        projectPreference: null,
        workingStyle: null,
        careerFocus: null,
        openEndedResponses: null
      });
    }

    const questionnaire = await storage.getCompleteQuestionnaireData(directorProfile.userId);
    
    // Include the director profile ID in the response for frontend navigation
    const responseData = {
      ...questionnaire,
      directorId: directorProfile.id
    };
    
    return res.status(200).json(responseData);
  } catch (error) {
    console.error("Error fetching director questionnaire:", error);
    return res.status(500).json({ message: "Failed to fetch questionnaire data" });
  }
}

// Get a photographer's full questionnaire
export async function getPhotographerQuestionnaire(req: Request, res: Response) {
  try {
    const photographerProfileId = parseInt(req.params.photographerId);
    if (isNaN(photographerProfileId)) {
      return res.status(400).json({ message: "Invalid photographer profile ID" });
    }

    // Set cache-control headers to prevent browser caching
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');

    // Get photographer profile by ID to get the user ID
    const photographerProfile = await storage.getPhotographerProfileById(photographerProfileId);
    if (!photographerProfile) {
      return res.status(200).json({
        questionnaire: null,
        basicInfo: null,
        creativeStyle: null,
        projectPreference: null,
        workingStyle: null,
        careerFocus: null,
        openEndedResponses: null,
        photographerId: null
      });
    }

    const questionnaire = await storage.getCompletePhotographerQuestionnaireData(photographerProfile.userId);
    
    // Include the photographer profile ID in the response for frontend navigation
    const responseData = {
      ...questionnaire,
      photographerId: photographerProfile.id
    };
    
    return res.status(200).json(responseData);
  } catch (error) {
    console.error("Error fetching photographer questionnaire:", error);
    return res.status(500).json({ message: "Failed to fetch questionnaire data" });
  }
}

// Save or update creative style section
// Save director creative style using director ID parameter  
export async function saveDirectorCreativeStyle(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.directorId);
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }


    
    // Validate request body against schema
    const validationResult = insertDirectorCreativeStyleSchema.safeParse({
      ...req.body,
      directorId
    });
    
    if (!validationResult.success) {

      return res.status(400).json({ errors: validationResult.error.format() });
    }
    


    // Check if entry already exists
    const existingStyle = await storage.getDirectorCreativeStyle(directorId);
    
    let result;
    if (existingStyle) {
      console.log(`🔍 Updating existing creative style record ID: ${existingStyle.id}`);
      // Update existing record
      result = await storage.updateDirectorCreativeStyle(existingStyle.id, validationResult.data);
    } else {
      console.log(`🔍 Creating new creative style record for director ${directorId}`);
      // Create new record
      result = await storage.createDirectorCreativeStyle(validationResult.data);
    }

    console.log("🔍 Final storage result:", JSON.stringify(result, null, 2));

    // Update the questionnaire record to link to this section
    await updateQuestionnaireRecord(directorId, { creativeStyleId: result.id });

    return res.status(200).json({
      ...result,
      success: true,
      message: "Creative style saved successfully"
    });
  } catch (error) {
    console.error("🔍 Error saving director creative style:", error);
    return res.status(500).json({ 
      message: "Failed to save creative style", 
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

export async function saveCreativeStyle(req: Request, res: Response) {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    // Get user to determine role and profile
    const user = await storage.getUserById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    console.log(`🔍 Creative style save request for user ${userId} (${user.email}), role: ${user.role}`);

    // Support creative style for all talent types
    if (!['director', 'editor', 'photographer', 'creator'].includes(user.role)) {
      return res.status(400).json({ message: "Creative style section not supported for this role" });
    }

    const creativeStyleData = req.body;
    console.log('🔍 Creative style data to save:', creativeStyleData);

    // Handle different roles with their respective questionnaire systems
    if (user.role === 'director') {
      const directorUserId = userId;

      // First ensure the director profile exists
      let directorProfileId;
      try {
        const profileReq = { params: { directorId: directorUserId.toString() } } as unknown as Request;
        const profileRes = {
          status: () => ({ 
            json: (data: any) => {
              // Capture the director profile ID from the response
              if (data && data.profile && data.profile.id) {
                directorProfileId = data.profile.id;
              } else if (data && data.directorId) {
                directorProfileId = data.directorId;
              }
            } 
          })
        } as unknown as Response;
        
        await initDirectorProfile(profileReq, profileRes);
        
        // If no profile was found or created, get it directly
        if (!directorProfileId) {
          const profile = await storage.getDirectorProfileByUserId(directorUserId);
          if (profile) {
            directorProfileId = profile.id;
          } else {
            throw new Error("Failed to get director profile ID");
          }
        }
      } catch (profileError) {
        console.error("Profile init error:", profileError);
        return res.status(500).json({ 
          message: "Failed to initialize or retrieve director profile", 
          error: profileError instanceof Error ? profileError.message : String(profileError)
        });
      }

      // Update the directorId in the request body to use the profile ID, not user ID
      req.body.directorId = directorProfileId;
      
      console.log(`🔍 Using director profile ID: ${directorProfileId} for user ${userId}`);
      console.log("Creative style submission body:", JSON.stringify(req.body, null, 2));
      
      const validationResult = insertDirectorCreativeStyleSchema.safeParse(req.body);
      if (!validationResult.success) {
        console.error("Creative style validation error:", validationResult.error.format());
        return res.status(400).json({ errors: validationResult.error.format() });
      }
      
      console.log("Validated creative style data:", JSON.stringify(validationResult.data, null, 2));

      // Check if entry already exists
      const existingStyle = await storage.getDirectorCreativeStyle(directorProfileId);
      
      let result;
      if (existingStyle) {
        // Update existing record
        result = await storage.updateDirectorCreativeStyle(existingStyle.id, validationResult.data);
      } else {
        // Create new record
        result = await storage.createDirectorCreativeStyle(validationResult.data);
      }

      // Update the questionnaire record to link to this section
      await updateQuestionnaireRecord(directorProfileId, { creativeStyleId: result.id });
      
      // Automatically update completion percentage
      await updateCompletionStatus(directorProfileId);
      
      return res.status(200).json({
        ...result,
        success: true,
        message: "Creative style saved successfully"
      });
    }

    // For editors, photographers, creators - save to their respective questionnaire systems
    if (user.role === 'editor') {
      const editorProfile = await storage.getEditorProfileByUserId(parseInt(userId, 10));
      if (!editorProfile) {
        return res.status(404).json({ error: "Editor profile not found" });
      }
      
      const result = await storage.updateEditorQuestionnaire(editorProfile.id, {
        creativeStyleData: creativeStyleData
      });
      
      console.log('✅ Editor creative style saved for editor profile', editorProfile.id, 'user', userId);
      return res.status(200).json({
        ...result,
        success: true,
        message: "Creative style saved successfully"
      });
    }

    if (user.role === 'photographer') {
      const photographerProfile = await storage.getPhotographerProfileByUserId(parseInt(userId, 10));
      if (!photographerProfile) {
        return res.status(404).json({ error: "Photographer profile not found" });
      }
      
      const result = await storage.updatePhotographerQuestionnaire(photographerProfile.id, {
        creativeStyleData: creativeStyleData
      });
      
      console.log('✅ Photographer creative style saved for photographer profile', photographerProfile.id, 'user', userId);
      return res.status(200).json({
        ...result,
        success: true,
        message: "Creative style saved successfully"
      });
    }

    if (user.role === 'creator') {
      const creatorProfile = await storage.getCreatorProfileByUserId(parseInt(userId, 10));
      if (!creatorProfile) {
        return res.status(404).json({ error: "Creator profile not found" });
      }
      
      const result = await storage.updateCreatorQuestionnaire(creatorProfile.id, {
        creativeStyleData: creativeStyleData
      });
      
      console.log('✅ Creator creative style saved for creator profile', creatorProfile.id, 'user', userId);
      return res.status(200).json({
        ...result,
        success: true,
        message: "Creative style saved successfully"
      });
    }

    // If we get here, something went wrong
    return res.status(500).json({
      success: false,
      message: "Unknown error processing creative style"
    });
  } catch (error) {
    console.error("Error saving creative style:", error);
    return res.status(500).json({ 
      message: "Failed to save creative style data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save or update project preferences section  
export async function saveProjectPreferences(req: Request, res: Response) {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    // Get user to determine role and profile
    const user = await storage.getUserById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    console.log(`🔍 Project preferences save request for user ${userId} (${user.email}), role: ${user.role}`);

    // Support project preferences for all talent types
    if (!['director', 'photographer', 'editor', 'creator'].includes(user.role)) {
      return res.status(400).json({ message: "Project preferences not supported for this user role" });
    }

    // Handle different talent types
    let profileId;
    let updateQuestionnaireMethod;

    if (user.role === 'director') {
      const directorUserId = userId;
      
      // First ensure the director profile exists
      try {
        const profileReq = { params: { directorId: directorUserId.toString() } } as unknown as Request;
        const profileRes = {
          status: () => ({ 
            json: (data: any) => {
              if (data && data.profile && data.profile.id) {
                profileId = data.profile.id;
              } else if (data && data.directorId) {
                profileId = data.directorId;
              }
            } 
          })
        } as unknown as Response;
        
        await initDirectorProfile(profileReq, profileRes);
        
        if (!profileId) {
          const profile = await storage.getDirectorProfileByUserId(directorUserId);
          if (profile) {
            profileId = profile.id;
          } else {
            throw new Error("Failed to get director profile ID");
          }
        }
      } catch (profileError) {
        console.error("Director profile init error:", profileError);
        return res.status(500).json({ 
          message: "Failed to initialize or retrieve director profile", 
          error: profileError instanceof Error ? profileError.message : String(profileError)
        });
      }
      
      req.body.directorId = profileId;
      updateQuestionnaireMethod = updateQuestionnaireRecord;
      
    } else if (user.role === 'editor') {
      // Get editor profile
      const profile = await storage.getEditorProfileByUserId(userId);
      if (!profile) {
        return res.status(404).json({ message: "Editor profile not found" });
      }
      profileId = profile.id;
      
      // For editors, save to questionnaire JSONB data instead
      const projectPreferencesData = {
        projectTypes: req.body.projectTypes || [],
        preferredGenres: req.body.preferredGenres || [],
        industries: req.body.industries || [],
        budgetRange: req.body.budgetRange || {},
        projectDuration: req.body.projectDuration || '',
        workingSchedule: req.body.workingSchedule || '',
        clientTypes: req.body.clientTypes || [],
        additionalNotes: req.body.additionalNotes || ''
      };
      
      // Update editor questionnaire with project preferences
      await storage.updateEditorQuestionnaire(profileId, {
        projectPreferencesData: projectPreferencesData
      });
      
      return res.status(200).json({
        success: true,
        message: "Editor project preferences saved successfully",
        data: projectPreferencesData
      });
      
    } else if (user.role === 'photographer') {
      // Get photographer profile
      const profile = await storage.getPhotographerProfileByUserId(userId);
      if (!profile) {
        return res.status(404).json({ message: "Photographer profile not found" });
      }
      profileId = profile.id;
      
      // For photographers, save to questionnaire JSONB data
      const projectPreferencesData = {
        projectTypes: req.body.projectTypes || [],
        preferredGenres: req.body.preferredGenres || [],
        industries: req.body.industries || [],
        budgetRange: req.body.budgetRange || {},
        projectDuration: req.body.projectDuration || '',
        workingSchedule: req.body.workingSchedule || '',
        clientTypes: req.body.clientTypes || [],
        additionalNotes: req.body.additionalNotes || ''
      };
      
      await storage.updatePhotographerQuestionnaire(profileId, {
        projectPreferencesData: projectPreferencesData
      });
      
      return res.status(200).json({
        success: true,
        message: "Photographer project preferences saved successfully",
        data: projectPreferencesData
      });
      
    } else if (user.role === 'creator') {
      // Get creator profile
      const profile = await storage.getCreatorProfileByUserId(userId);
      if (!profile) {
        return res.status(404).json({ message: "Creator profile not found" });
      }
      profileId = profile.id;
      
      // For creators, save to questionnaire JSONB data
      const projectPreferencesData = {
        projectTypes: req.body.projectTypes || [],
        preferredGenres: req.body.preferredGenres || [],
        industries: req.body.industries || [],
        budgetRange: req.body.budgetRange || {},
        projectDuration: req.body.projectDuration || '',
        workingSchedule: req.body.workingSchedule || '',
        clientTypes: req.body.clientTypes || [],
        additionalNotes: req.body.additionalNotes || ''
      };
      
      await storage.updateCreatorQuestionnaire(profileId, {
        projectPreferencesData: projectPreferencesData
      });
      
      return res.status(200).json({
        success: true,
        message: "Creator project preferences saved successfully", 
        data: projectPreferencesData
      });
    }

    // Only continue with director-specific logic if it's a director
    if (user.role !== 'director') {
      return res.status(500).json({ message: "Unexpected role handling error" });
    }

    // Validate request body against schema for directors
    const validationResult = insertDirectorProjectPreferenceSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ errors: validationResult.error.format() });
    }

    // Check if entry already exists for directors
    const existingPrefs = await storage.getDirectorProjectPreference(profileId);
    
    let result;
    if (existingPrefs) {
      // Update existing record
      result = await storage.updateDirectorProjectPreference(existingPrefs.id, validationResult.data);
    } else {
      // Create new record
      result = await storage.createDirectorProjectPreference(validationResult.data);
    }

    // Update the questionnaire record to link to this section
    await updateQuestionnaireRecord(profileId, { projectPreferenceId: result.id });

    return res.status(200).json({
      ...result,
      success: true,
      message: "Project preferences saved successfully"
    });
  } catch (error) {
    console.error("Error saving project preferences:", error);
    return res.status(500).json({ 
      message: "Failed to save project preferences data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save or update working style section
export async function saveWorkingStyle(req: Request, res: Response) {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    // Get user to determine role and profile
    const user = await storage.getUserById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    console.log(`🔍 Working style save request for user ${userId} (${user.email}), role: ${user.role}`);

    // Only directors support working style for now
    if (user.role !== 'director') {
      return res.status(400).json({ message: "Working style section only supported for directors" });
    }

    const directorUserId = userId;

    // First ensure the director profile exists
    let directorProfileId;
    try {
      const profileReq = { params: { directorId: directorUserId.toString() } } as unknown as Request;
      const profileRes = {
        status: () => ({ 
          json: (data: any) => {
            // Capture the director profile ID from the response
            if (data && data.profile && data.profile.id) {
              directorProfileId = data.profile.id;
            } else if (data && data.directorId) {
              directorProfileId = data.directorId;
            }
          } 
        })
      } as unknown as Response;
      
      await initDirectorProfile(profileReq, profileRes);
      
      // If no profile was found or created, get it directly
      if (!directorProfileId) {
        const profile = await storage.getDirectorProfileByUserId(directorUserId);
        if (profile) {
          directorProfileId = profile.id;
        } else {
          throw new Error("Failed to get director profile ID");
        }
      }
    } catch (profileError) {
      console.error("Profile init error:", profileError);
      return res.status(500).json({ 
        message: "Failed to initialize or retrieve director profile", 
        error: profileError instanceof Error ? profileError.message : String(profileError)
      });
    }

    // Update the directorId in the request body to use the profile ID, not user ID
    req.body.directorId = directorProfileId;

    // Validate request body against schema
    const validationResult = insertDirectorWorkingStyleSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ errors: validationResult.error.format() });
    }

    // Check if entry already exists
    const existingStyle = await storage.getDirectorWorkingStyle(directorProfileId);
    
    let result;
    if (existingStyle) {
      // Update existing record
      result = await storage.updateDirectorWorkingStyle(existingStyle.id, validationResult.data);
    } else {
      // Create new record
      result = await storage.createDirectorWorkingStyle(validationResult.data);
    }

    // Update the questionnaire record to link to this section
    await updateQuestionnaireRecord(directorProfileId, { workingStyleId: result.id });

    return res.status(200).json({
      ...result,
      success: true,
      message: "Working style saved successfully"
    });
  } catch (error) {
    console.error("Error saving working style:", error);
    return res.status(500).json({ 
      message: "Failed to save working style data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save director working style (modern schema)
export async function saveDirectorWorkingStyle(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.directorId);
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }

    console.log(`🔍 Director working style save request for director ${directorId}`);
    console.log(`📝 Request body:`, req.body);

    // Store working style data in JSONB field like other sections
    const workingStyleData = {
      communicationStyle: req.body.communicationStyle,
      feedbackPreference: req.body.feedbackPreference,
      teamCollaboration: req.body.teamCollaboration || [],
      workingHours: req.body.workingHours,
      timeZone: req.body.timeZone,
      remoteWork: req.body.remoteWork,
      creativeFreedom: req.body.creativeFreedom,
      additionalNotes: req.body.additionalNotes
    };

    // Save to director_questionnaires JSONB field
    const result = await storage.updateDirectorQuestionnaire(directorId, {
      workingStyleData: workingStyleData
    });

    console.log(`✅ Working style data saved for director ${directorId}`);
    
    // Automatically update completion percentage
    await updateCompletionStatus(directorId);

    return res.status(200).json({
      success: true,
      message: "Working style saved successfully",
      data: workingStyleData
    });
  } catch (error) {
    console.error("Error saving director working style:", error);
    return res.status(500).json({ 
      message: "Failed to save working style data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}



// Legacy handler for career-development endpoint (redirects to career focus)
export async function saveCareerDevelopment(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.directorId);
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }

    console.log(`🔄 Legacy career-development endpoint called, redirecting to career focus for director ${directorId}`);
    console.log(`📝 Received career development data:`, req.body);
    
    // Map career development data to career focus format
    // CareerDevelopmentForm sends: careerGoals, skillsToImprove, dreamProjects, networkingInterests, mentorshipInterests
    // CareerFocusForm expects: developmentAreas, projectScalePreference
    const careerFocusData = {
      // Map the text fields to development areas and project scale
      careerGoals: req.body.careerGoals || "",
      skillsToImprove: req.body.skillsToImprove || "",
      dreamProjects: req.body.dreamProjects || "",
      networkingInterests: req.body.networkingInterests || "",
      mentorshipInterests: req.body.mentorshipInterests || "",
      // Also include the expected career focus fields if they exist
      developmentAreas: req.body.developmentAreas || [],
      projectScalePreference: req.body.projectScalePreference || ""
    };

    // Save to director_questionnaires JSONB field
    const result = await storage.updateDirectorQuestionnaire(directorId, {
      careerFocusData: careerFocusData
    });

    console.log(`✅ Career focus data saved via legacy endpoint for director ${directorId}`);

    return res.status(200).json({
      success: true,
      message: "Career focus saved successfully",
      data: careerFocusData
    });
  } catch (error) {
    console.error("Error saving career development:", error);
    return res.status(500).json({ 
      message: "Failed to save career focus data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save director career focus (modern JSONB schema)
export async function saveDirectorCareerFocus(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.directorId);
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }

    console.log(`🔍 Director career focus save request for director ${directorId}`);
    console.log(`📝 Request body:`, req.body);

    // Store career focus data in JSONB field like other sections
    const careerFocusData = {
      developmentAreas: req.body.developmentAreas || [],
      projectScalePreference: req.body.projectScalePreference || ""
    };

    // Save to director_questionnaires JSONB field
    const result = await storage.updateDirectorQuestionnaire(directorId, {
      careerFocusData: careerFocusData
    });

    console.log(`✅ Career focus data saved for director ${directorId}`);
    
    // Automatically update completion percentage
    await updateCompletionStatus(directorId);

    return res.status(200).json({
      success: true,
      message: "Career focus saved successfully",
      data: careerFocusData
    });
  } catch (error) {
    console.error("Error saving director career focus:", error);
    return res.status(500).json({ 
      message: "Failed to save career focus data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save or update open-ended responses section
export async function saveOpenEndedResponses(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.directorId);
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }

    const openEndedData = req.body;
    console.log(`🔍 Open-ended questionnaire save request for director ${directorId}:`, openEndedData);

    // Validate that we have open-ended data
    if (!openEndedData || typeof openEndedData !== 'object') {
      return res.status(400).json({ message: "Open-ended data is required" });
    }

    // Get director profile to ensure it exists
    const directorProfile = await storage.getDirectorProfile(directorId);
    if (!directorProfile) {
      return res.status(404).json({ message: "Director profile not found" });
    }

    // Update questionnaire record with open-ended data using JSONB storage
    const result = await updateQuestionnaireRecord(directorId, {
      openEndedData: openEndedData
    });

    console.log('✅ Open-ended questionnaire data saved successfully');
    
    // Automatically update completion percentage
    await updateCompletionStatus(directorId);
    
    return res.status(200).json({
      ...result,
      success: true,
      message: "Open-ended responses saved successfully"
    });
  } catch (error) {
    console.error("Error saving open-ended questionnaire:", error);
    return res.status(500).json({ 
      message: "Failed to save open-ended responses data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save or update director portfolio questionnaire section
export async function saveDirectorPortfolio(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.directorId);
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }

    const portfolioData = req.body;
    console.log(`🔍 Portfolio questionnaire save request for director ${directorId}:`, portfolioData);

    // Validate that we have portfolio data
    if (!portfolioData || typeof portfolioData !== 'object') {
      return res.status(400).json({ message: "Portfolio data is required" });
    }

    // Get director profile to ensure it exists
    const directorProfile = await storage.getDirectorProfile(directorId);
    if (!directorProfile) {
      return res.status(404).json({ message: "Director profile not found" });
    }

    // Update questionnaire record with portfolio data
    const result = await updateQuestionnaireRecord(directorId, {
      portfolioData: portfolioData
    });

    console.log('✅ Portfolio questionnaire data saved successfully');
    return res.status(200).json({
      ...result,
      success: true,
      message: "Portfolio saved successfully"
    });
  } catch (error) {
    console.error("Error saving portfolio questionnaire:", error);
    return res.status(500).json({ 
      message: "Failed to save portfolio data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save or update director professional links questionnaire section
export async function saveDirectorProfessionalLinks(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.directorId);
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }

    const professionalLinksData = req.body;
    console.log(`🔍 Professional links questionnaire save request for director ${directorId}:`, professionalLinksData);

    // Validate that we have professional links data
    if (!professionalLinksData || typeof professionalLinksData !== 'object') {
      return res.status(400).json({ message: "Professional links data is required" });
    }

    // Get director profile to ensure it exists
    const directorProfile = await storage.getDirectorProfile(directorId);
    if (!directorProfile) {
      return res.status(404).json({ message: "Director profile not found" });
    }

    // Update questionnaire record with professional links data
    const result = await updateQuestionnaireRecord(directorId, {
      professionalLinksData: professionalLinksData
    });
    
    console.log('✅ Professional links questionnaire data successfully processed:', result);

    // Sync website to profile for consistency (handles both updates and deliberate clears)
    try {
      const websiteValue = professionalLinksData.website?.trim() || null;
      await storage.db
        .update(directorProfiles)
        .set({
          website: websiteValue,
          updatedAt: new Date()
        })
        .where(eq(directorProfiles.id, directorId));
      console.log(`✅ Synced website to profile: ${websiteValue ? websiteValue : '(cleared)'}`);
    } catch (syncError) {
      console.error("⚠️ Error syncing website to profile:", syncError);
      // Don't fail - professional links were saved successfully
    }

    console.log('✅ Professional links questionnaire data saved successfully');
    
    // Automatically update completion percentage
    await updateCompletionStatus(directorId);
    
    return res.status(200).json({
      ...result,
      success: true,
      message: "Professional links saved successfully"
    });
  } catch (error) {
    console.error("Error saving professional links questionnaire:", error);
    return res.status(500).json({ 
      message: "Failed to save professional links data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save or update director project preferences questionnaire section
export async function saveDirectorProjectPreferences(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.directorId);
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }

    const projectPreferencesData = req.body;
    console.log(`🔍 Project preferences questionnaire save request for director ${directorId}:`, projectPreferencesData);

    // Validate that we have project preferences data
    if (!projectPreferencesData || typeof projectPreferencesData !== 'object') {
      return res.status(400).json({ message: "Project preferences data is required" });
    }

    // Get director profile to ensure it exists
    const directorProfile = await storage.getDirectorProfile(directorId);
    if (!directorProfile) {
      return res.status(404).json({ message: "Director profile not found" });
    }

    // Update questionnaire record with project preferences data
    const result = await updateQuestionnaireRecord(directorId, {
      projectPreferencesData: projectPreferencesData
    });
    
    console.log('✅ Project preferences questionnaire data successfully processed:', result);

    console.log('✅ Project preferences questionnaire data saved successfully');
    
    // Automatically update completion percentage
    await updateCompletionStatus(directorId);
    
    return res.status(200).json({
      ...result,
      success: true,
      message: "Project preferences saved successfully"
    });
  } catch (error) {
    console.error("Error saving project preferences questionnaire:", error);
    return res.status(500).json({ 
      message: "Failed to save project preferences data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save director availability (modern JSONB schema) 
export async function saveDirectorAvailability(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.directorId);
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }

    console.log(`🔍 Director availability save request for director ${directorId}`);
    console.log(`📝 Request body:`, req.body);

    // Store availability data in JSONB field like other sections
    const availabilityData = {
      currentAvailability: req.body.currentAvailability,
      preferredProjectLength: req.body.preferredProjectLength,
      willingToTravel: req.body.willingToTravel,
      dayRate: req.body.dayRate,
      additionalNotes: req.body.additionalNotes
    };

    // Save to director_questionnaires JSONB field
    const result = await storage.updateDirectorQuestionnaire(directorId, {
      availabilityData: availabilityData
    });

    console.log(`✅ Availability data saved for director ${directorId}`);
    
    // Sync day rate to director profile if provided
    if (req.body.dayRate) {
      const dayRateString = req.body.dayRate.replace(/[$,]/g, '').trim();
      const dayRateNumber = parseInt(dayRateString);
      if (!isNaN(dayRateNumber)) {
        await storage.updateDirectorProfile(directorId, {
          dayRate: dayRateNumber
        });
        console.log(`✅ Synced day rate (${dayRateNumber}) to director profile ${directorId}`);
      }
    }
    
    // Automatically update completion percentage
    await updateCompletionStatus(directorId);

    return res.status(200).json({
      success: true,
      message: "Availability saved successfully",
      data: availabilityData
    });
  } catch (error) {
    console.error("Error saving director availability:", error);
    return res.status(500).json({ 
      message: "Failed to save availability data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save photographer availability (modern JSONB schema)
export async function savePhotographerAvailability(req: Request, res: Response) {
  try {
    const photographerId = parseInt(req.params.photographerId);
    if (isNaN(photographerId)) {
      return res.status(400).json({ message: "Invalid photographer ID" });
    }

    console.log(`🔍 Photographer availability save request for photographer ${photographerId}`);
    console.log(`📝 Request body:`, req.body);

    // Store availability data in JSONB field like other sections
    const availabilityData = {
      currentAvailability: req.body.currentAvailability,
      preferredProjectLength: req.body.preferredProjectLength,
      willingToTravel: req.body.willingToTravel,
      dayRate: req.body.dayRate,
      additionalNotes: req.body.additionalNotes
    };

    // Save to photographer_questionnaires JSONB field
    const result = await storage.updatePhotographerQuestionnaire(photographerId, {
      availabilityData: availabilityData
    });

    console.log(`✅ Availability data saved for photographer ${photographerId}`);
    
    // Sync day rate to photographer profile if provided
    if (req.body.dayRate) {
      const dayRateString = req.body.dayRate.replace(/[$,]/g, '').trim();
      const dayRateNumber = parseInt(dayRateString);
      if (!isNaN(dayRateNumber)) {
        await storage.updatePhotographerProfile(photographerId, {
          dayRate: dayRateNumber
        });
        console.log(`✅ Synced day rate (${dayRateNumber}) to photographer profile ${photographerId}`);
      }
    }
    
    // Automatically update completion percentage
    await updatePhotographerCompletionStatus(photographerId);

    return res.status(200).json({
      success: true,
      message: "Availability saved successfully",
      data: availabilityData
    });
  } catch (error) {
    console.error("Error saving photographer availability:", error);
    return res.status(500).json({ 
      message: "Failed to save availability data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save creator availability (modern JSONB schema)
export async function saveCreatorAvailability(req: Request, res: Response) {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ message: "Invalid creator ID" });
    }

    console.log(`🔍 Creator availability save request for creator ${creatorId}`);
    console.log(`📝 Request body:`, req.body);

    // Store availability data in JSONB field like other sections
    const availabilityData = {
      currentAvailability: req.body.currentAvailability,
      preferredProjectLength: req.body.preferredProjectLength,
      willingToTravel: req.body.willingToTravel,
      dayRate: req.body.dayRate,
      additionalNotes: req.body.additionalNotes
    };

    // Save to creator_questionnaires JSONB field
    const result = await storage.updateCreatorQuestionnaire(creatorId, {
      availabilityData: availabilityData
    });

    console.log(`✅ Availability data saved for creator ${creatorId}`);
    
    // Sync day rate to creator profile if provided
    if (req.body.dayRate) {
      const dayRateString = req.body.dayRate.replace(/[$,]/g, '').trim();
      const dayRateNumber = parseInt(dayRateString);
      if (!isNaN(dayRateNumber)) {
        await storage.updateCreatorProfile(creatorId, {
          dayRate: dayRateNumber
        });
        console.log(`✅ Synced day rate (${dayRateNumber}) to creator profile ${creatorId}`);
      }
    }
    
    // Automatically update completion percentage
    await updateCreatorCompletionStatus(creatorId);

    return res.status(200).json({
      success: true,
      message: "Availability saved successfully",
      data: availabilityData
    });
  } catch (error) {
    console.error("Error saving creator availability:", error);
    return res.status(500).json({ 
      message: "Failed to save availability data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save or update availability section
export async function saveAvailability(req: Request, res: Response) {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    // Get user to determine role and profile
    const user = await storage.getUserById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    console.log(`🔍 Availability save request for user ${userId} (${user.email}), role: ${user.role}`);

    const availabilityData = req.body;
    console.log('🔍 Availability data to save:', availabilityData);

    // For directors, save to director questionnaire
    if (user.role === 'director') {
      const directorProfile = await storage.getDirectorProfileByUserId(userId);
      if (!directorProfile) {
        return res.status(404).json({ message: "Director profile not found" });
      }

      // Update questionnaire record with availability data
      const result = await updateQuestionnaireRecord(directorProfile.id, {
        availabilityData: availabilityData
      });
      
      console.log('✅ Availability questionnaire data successfully processed:', result);
      
      // Automatically update completion percentage
      await updateCompletionStatus(directorProfile.id);

      return res.status(200).json({
        ...result,
        success: true,
        message: "Availability saved successfully"
      });
    }

    // For other roles, implement as needed
    return res.status(200).json({
      success: true,
      message: "Availability saved successfully"
    });
  } catch (error) {
    console.error("Error saving availability:", error);
    return res.status(500).json({ 
      message: "Failed to save availability data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save or update integrations section
export async function saveIntegrations(req: Request, res: Response) {
  try {
    const userId = parseInt(req.params.userId);
    if (isNaN(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    // Get user to determine role and profile
    const user = await storage.getUserById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    console.log(`🔍 Integrations save request for user ${userId} (${user.email}), role: ${user.role}`);

    // For now, just return success as this section is not fully implemented
    return res.status(200).json({
      success: true,
      message: "Integrations saved successfully (placeholder)"
    });
  } catch (error) {
    console.error("Error saving integrations:", error);
    return res.status(500).json({ 
      message: "Failed to save integrations data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Mark questionnaire as complete
export async function completeQuestionnaire(req: Request, res: Response) {
  try {
    const directorUserId = parseInt(req.params.directorId);
    if (isNaN(directorUserId)) {
      return res.status(400).json({ message: "Invalid director user ID" });
    }

    // Get the director profile ID first
    let directorProfileId;
    try {
      const profile = await storage.getDirectorProfileByUserId(directorUserId);
      if (profile) {
        directorProfileId = profile.id;
      } else {
        return res.status(404).json({ message: "Director profile not found. Please complete your profile first." });
      }
    } catch (profileError) {
      console.error("Profile lookup error:", profileError);
      return res.status(500).json({ 
        message: "Failed to retrieve director profile", 
        error: profileError instanceof Error ? profileError.message : String(profileError)
      });
    }

    // Get the current questionnaire
    const questionnaire = await storage.getDirectorQuestionnaire(directorProfileId);
    if (!questionnaire) {
      return res.status(404).json({ message: "Questionnaire not found" });
    }

    // Check if all sections are complete
    if (!questionnaire.creativeStyleId || 
        !questionnaire.projectPreferenceId || 
        !questionnaire.workingStyleId || 
        !questionnaire.careerFocusId || 
        !questionnaire.openEndedResponseId) {
      return res.status(400).json({ 
        message: "Cannot mark as complete - some sections are missing",
        completedSections: {
          creativeStyle: !!questionnaire.creativeStyleId,
          projectPreference: !!questionnaire.projectPreferenceId,
          workingStyle: !!questionnaire.workingStyleId,
          careerFocus: !!questionnaire.careerFocusId,
          openEndedResponses: !!questionnaire.openEndedResponseId
        }
      });
    }

    // Update the questionnaire with completion status
    const updatedQuestionnaire = await storage.updateDirectorQuestionnaire(questionnaire.id, { 
      completedAt: new Date(),
      completionPercentage: 100
    });

    return res.status(200).json({
      ...updatedQuestionnaire,
      success: true,
      message: "Questionnaire marked as complete"
    });
  } catch (error) {
    console.error("Error completing questionnaire:", error);
    return res.status(500).json({ message: "Failed to complete questionnaire" });
  }
}

// Calculate completion percentage
export async function calculateCompletionPercentage(req: Request, res: Response) {
  try {
    const directorUserId = parseInt(req.params.directorId);
    if (isNaN(directorUserId)) {
      return res.status(400).json({ message: "Invalid director user ID" });
    }

    // Get the director profile ID first
    let directorProfileId;
    try {
      const profile = await storage.getDirectorProfileByUserId(directorUserId);
      if (profile) {
        directorProfileId = profile.id;
      } else {
        return res.status(404).json({ message: "Director profile not found. Please complete your profile first." });
      }
    } catch (profileError) {
      console.error("Profile lookup error:", profileError);
      return res.status(500).json({ 
        message: "Failed to retrieve director profile", 
        error: profileError instanceof Error ? profileError.message : String(profileError)
      });
    }

    // Get the full questionnaire data
    const questionnaireData = await storage.getCompleteQuestionnaireData(directorProfileId);
    
    // Calculate percentage based on completed sections
    let completedSections = 0;
    const totalSections = 7; // Seven sections: basic info, creative style, project prefs, working style, career focus, availability, open-ended
    
    if (questionnaireData.basicInfo) completedSections++;
    if (questionnaireData.creativeStyle) completedSections++;
    if (questionnaireData.projectPreference || questionnaireData.projectPreferences) completedSections++;
    if (questionnaireData.workingStyle) completedSections++;
    // Check for career development data in both JSONB and legacy formats
    if (questionnaireData.careerFocus || questionnaireData.careerDevelopment) completedSections++;
    if (questionnaireData.availability) completedSections++;
    // Check for new JSONB openEndedData field OR legacy openEndedResponses
    if (questionnaireData.openended || questionnaireData.openEndedResponses) completedSections++;
    
    const completionPercentage = Math.round((completedSections / totalSections) * 100);
    
    // Update the questionnaire record with the new percentage
    if (questionnaireData.questionnaire) {
      await storage.updateDirectorQuestionnaire(questionnaireData.questionnaire.id, { 
        completionPercentage 
      });
    }
    
    return res.status(200).json({ 
      completionPercentage,
      completedSections: {
        basicInfo: !!questionnaireData.basicInfo,
        creativeStyle: !!questionnaireData.creativeStyle,
        projectPreferences: !!(questionnaireData.projectPreference || questionnaireData.projectPreferences),
        workingStyle: !!questionnaireData.workingStyle,
        careerFocus: !!(questionnaireData.careerFocus || questionnaireData.careerDevelopment),
        availability: !!questionnaireData.availability,
        openEnded: !!(questionnaireData.openended || questionnaireData.openEndedResponses)
      }
    });
  } catch (error) {
    console.error("Error calculating completion percentage:", error);
    return res.status(500).json({ message: "Failed to calculate completion percentage" });
  }
}

// Helper function to automatically calculate and update completion percentage
async function updateCompletionStatus(directorId: number) {
  try {
    console.log(`🔍 Auto-calculating completion for director ${directorId}`);
    
    // First get the user ID for this director profile
    const directorProfile = await storage.getDirectorProfileById(directorId);
    if (!directorProfile) {
      console.log(`⚠️ Director profile not found for director ${directorId}`);
      return;
    }
    
    // Get the full questionnaire data using user ID, not director ID
    const questionnaireData = await storage.getCompleteQuestionnaireData(directorProfile.userId);
    
    if (!questionnaireData) {
      console.log(`⚠️ No questionnaire data found for director ${directorId}`);
      return;
    }
    
    // Calculate percentage based on completed sections
    let completedSections = 0;
    const totalSections = 7; // Seven sections: basic info, creative style, project prefs, working style, career focus, availability, open-ended
    
    if (questionnaireData.basicInfo) completedSections++;
    if (questionnaireData.creativeStyle) completedSections++;
    if (questionnaireData.projectPreference || questionnaireData.projectPreferences) completedSections++;
    if (questionnaireData.workingStyle) completedSections++;
    // Check for career development data in both JSONB and legacy formats
    if (questionnaireData.careerFocus || questionnaireData.careerDevelopment) completedSections++;
    if (questionnaireData.availability) completedSections++;
    // Check for new JSONB openEndedData field OR legacy openEndedResponses
    if (questionnaireData.openended || questionnaireData.openEndedResponses) completedSections++;
    
    const completionPercentage = Math.round((completedSections / totalSections) * 100);
    const isComplete = completionPercentage === 100;
    
    console.log(`🔍 Completion calculation: ${completedSections}/${totalSections} = ${completionPercentage}%`);
    
    // Update the questionnaire record with the new percentage and completion status
    // Use director ID, not questionnaire ID for the update function
    await storage.updateDirectorQuestionnaire(directorId, { 
      completionPercentage,
      completedAt: isComplete ? new Date() : null,
      updatedAt: new Date()
    });
    console.log(`✅ Updated questionnaire for director ${directorId} completion: ${completionPercentage}%${isComplete ? ' (COMPLETE)' : ''}`);
    
    return { completionPercentage, isComplete };
  } catch (error) {
    console.error("Error auto-calculating completion status:", error);
    // Don't throw - this is a background operation
  }
}

// Helper function to create or update the main questionnaire record
async function updateQuestionnaireRecord(directorId: number, data: any) {
  try {
    console.log(`Updating questionnaire record for director ID ${directorId} with data:`, JSON.stringify(data, null, 2));
    
    // First ensure the director profile exists
    const directorProfile = await storage.getDirectorProfileById(directorId);
    
    if (!directorProfile) {
      console.log(`No director profile found for ID ${directorId}, creating one...`);
      
      // Try initializing through the proper endpoint
      try {
        // Construct a mock request and response
        const mockReq = { params: { directorId: directorId.toString() } } as unknown as Request;
        let responseData: any = null;
        
        const mockRes = {
          status: (code: number) => ({
            json: (data: any) => {
              responseData = data;
              return mockRes;
            }
          })
        } as unknown as Response;
        
        // Call the init function directly
        await initDirectorProfile(mockReq, mockRes);
        
        if (!responseData || (responseData.error && !responseData.profile)) {
          throw new Error(responseData?.error || "Failed to create director profile");
        }
        
        console.log(`Successfully created director profile through init endpoint`);
      } catch (initError) {
        console.error(`Error initializing through endpoint:`, initError);
        
        // Fallback to direct creation
        // We need to find the director's user ID to create a profile
        // This assumes we have an API where userId = directorId
        const user = await storage.getUser(directorId);
        
        if (user && user.role === "director") {
          console.log(`Creating director profile for user ${user.id} (fallback method)`);
          // Create a minimal director profile
          await storage.createDirectorProfile({
            userId: directorId, // In our system, userId = directorId for director users
            bio: "",
            location: "",
            experienceLevel: "",
            availableForWork: true
          });
        } else {
          console.error(`No user found for directorId ${directorId} or user is not a director`);
          throw new Error(`Could not create director profile for ID ${directorId}`);
        }
      }
    }
  
    // Check if a questionnaire record already exists
    const existingQuestionnaire = await storage.getDirectorQuestionnaire(directorId);
    
    if (existingQuestionnaire) {
      // Update existing record
      return await storage.updateDirectorQuestionnaire(directorId, {
        ...data,
        updatedAt: new Date()
      });
    } else {
      // Create new record
      return await storage.createDirectorQuestionnaire({
        directorId,
        ...data,
        updatedAt: new Date(),
        completionPercentage: 0
      });
    }
  } catch (error) {
    console.error("Error updating questionnaire record:", error);
    throw error;
  }
}

// Enhanced questionnaire controller methods for multi-role support
// Director-specific basic info save endpoint  
export async function saveDirectorBasicInfo(req: Request, res: Response) {
  try {
    const directorId = parseInt(req.params.directorId);
    if (isNaN(directorId)) {
      return res.status(400).json({ message: "Invalid director ID" });
    }

    console.log(`🔍 Director basic info save request for director ${directorId}`);
    console.log(`🔍 Request body:`, JSON.stringify(req.body, null, 2));

    // Add directorId to the request body before validation
    const dataWithDirectorId = { ...req.body, directorId };

    // Validate the data
    const validationResult = insertDirectorBasicInfoSchema.safeParse(dataWithDirectorId);
    if (!validationResult.success) {
      console.log("🔍 Validation error:", validationResult.error.format());
      return res.status(400).json({ errors: validationResult.error.format() });
    }

    // Save the basic info
    const basicInfoData = validationResult.data;
    
    // Check if entry already exists
    const existingBasicInfo = await storage.getDirectorBasicInfo(directorId);
    
    let result;
    if (existingBasicInfo) {
      // Update existing record
      result = await storage.updateDirectorBasicInfo(existingBasicInfo.id, basicInfoData);
    } else {
      // Create new record
      result = await storage.createDirectorBasicInfo(basicInfoData);
    }

    // Sync yearsExperience to profile's experienceLevel for AI matching
    console.log(`🔄 Attempting to sync yearsExperience: "${basicInfoData.yearsExperience}" to directorProfile ${directorId}`);
    if (basicInfoData.yearsExperience) {
      try {
        const updateResult = await storage.db
          .update(directorProfiles)
          .set({
            experienceLevel: basicInfoData.yearsExperience,
            updatedAt: new Date()
          })
          .where(eq(directorProfiles.id, directorId));
        console.log("✅ Synced yearsExperience to profile experienceLevel for AI matching", updateResult);
      } catch (syncError) {
        console.error("⚠️ Error syncing experience level to profile:", syncError);
        // Don't fail - basic info was saved successfully
      }
    } else {
      console.log("⚠️ yearsExperience is empty, skipping sync");
    }

    // Update the questionnaire record to link to this basic info
    await updateQuestionnaireRecord(directorId, { basicInfoId: result.id });

    // Auto-calculate completion percentage
    await updateCompletionStatus(directorId);

    return res.status(200).json({
      ...result,
      success: true,
      message: "Basic info saved successfully"
    });
  } catch (error) {
    console.error("Error saving director basic info:", error);
    return res.status(500).json({ 
      message: "Failed to save basic info data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

export async function saveBasicInfo(req: Request, res: Response) {
  try {
    const { userId } = req.params;
    const data = req.body;

    console.log("🔍 Basic info save request:", {
      userId,
      data: JSON.stringify(data, null, 2)
    });

    // Get user role to determine which profile to update
    const user = await storage.getUserById(parseInt(userId));
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Save to the appropriate basic_info table based on user role
    if (user.role === "director") {
      const directorProfile = await storage.getDirectorProfileByUserId(parseInt(userId));
      if (!directorProfile) {
        return res.status(404).json({ error: "Director profile not found" });
      }

      // Prepare basic info data for director_basic_info table using Drizzle camelCase field names
      const basicInfoData = {
        directorId: directorProfile.id,
        fullName: data.fullName || data.name,
        email: data.email,
        phone: data.phone || data.phoneNumber,
        city: data.city,
        country: data.country,
        eligibleUS: data.eligibleToWorkInUS || data.eligibleUS,
        eligibilityDetails: data.eligibilityDetails,
        yearsExperience: data.yearsExperience,
        currentlyRepresented: data.currentlyRepresented,
        representationDetails: data.representationDetails,
        unionAffiliations: data.unionAffiliations,
        updatedAt: new Date()
      };

      console.log("📝 Saving to director_basic_info:", basicInfoData);

      // Check if basic info already exists using Drizzle ORM
      const existingBasicInfo = await storage.db
        .select()
        .from(directorBasicInfo)
        .where(eq(directorBasicInfo.directorId, directorProfile.id))
        .limit(1);

      if (existingBasicInfo.length > 0) {
        // Update existing record using Drizzle ORM with correct field names
        await storage.db
          .update(directorBasicInfo)
          .set({
            fullName: data.fullName || data.name,
            email: data.email,
            phone: data.phone || data.phoneNumber,
            city: data.city,
            country: data.country,
            eligibleUS: data.eligibleToWorkInUS || data.eligibleUS,
            eligibilityDetails: data.eligibilityDetails,
            yearsExperience: data.yearsExperience,
            currentlyRepresented: data.currentlyRepresented,
            representationDetails: data.representationDetails,
            unionAffiliations: data.unionAffiliations,
            updatedAt: new Date()
          })
          .where(eq(directorBasicInfo.directorId, directorProfile.id));
        console.log("✅ Updated existing director basic info");
      } else {
        // Insert new record using Drizzle ORM with correct field names
        await storage.db
          .insert(directorBasicInfo)
          .values({
            directorId: directorProfile.id,
            fullName: data.fullName || data.name,
            email: data.email,
            phone: data.phone || data.phoneNumber,
            city: data.city,
            country: data.country,
            eligibleUS: data.eligibleToWorkInUS || data.eligibleUS,
            eligibilityDetails: data.eligibilityDetails,
            yearsExperience: data.yearsExperience,
            currentlyRepresented: data.currentlyRepresented,
            representationDetails: data.representationDetails,
            unionAffiliations: data.unionAffiliations
          });

      }

      // Sync yearsExperience to profile's experienceLevel for AI matching
      if (data.yearsExperience) {
        try {
          await storage.db
            .update(directorProfiles)
            .set({
              experienceLevel: data.yearsExperience,
              updatedAt: new Date()
            })
            .where(eq(directorProfiles.id, directorProfile.id));
          console.log("✅ Synced yearsExperience to profile experienceLevel for AI matching");
        } catch (syncError) {
          console.error("⚠️ Error syncing experience level to profile:", syncError);
          // Don't fail - basic info was saved successfully
        }
      }

      // Ensure the main questionnaire record exists and link the basic info
      try {
        const existingQuestionnaire = await storage.db
          .select()
          .from(directorQuestionnaires)
          .where(eq(directorQuestionnaires.directorId, directorProfile.id))
          .limit(1);

        if (existingQuestionnaire.length === 0) {
          // Create the main questionnaire record
          const basicInfoRecord = await storage.db
            .select()
            .from(directorBasicInfo)
            .where(eq(directorBasicInfo.directorId, directorProfile.id))
            .limit(1);

          await storage.db
            .insert(directorQuestionnaires)
            .values({
              directorId: directorProfile.id,
              basicInfoId: basicInfoRecord[0]?.id || null,
              completionPercentage: 15
            });

        } else {
          // Update existing questionnaire to link basic info
          const basicInfoRecord = await storage.db
            .select()
            .from(directorBasicInfo)
            .where(eq(directorBasicInfo.directorId, directorProfile.id))
            .limit(1);

          await storage.db
            .update(directorQuestionnaires)
            .set({
              basicInfoId: basicInfoRecord[0]?.id || null,
              completionPercentage: 15,
              updatedAt: new Date()
            })
            .where(eq(directorQuestionnaires.directorId, directorProfile.id));
          console.log("✅ Updated main questionnaire record with basic info");
        }
      } catch (questError) {
        console.error("⚠️ Error managing questionnaire record:", questError);
        // Don't fail the request - basic info was saved successfully
      }
    }
    // Handle editor basic info
    if (user.role === 'editor') {
      const editorProfile = await storage.getEditorProfileByUserId(parseInt(userId));
      if (!editorProfile) {
        return res.status(404).json({ error: "Editor profile not found" });
      }

      const basicInfoData = {
        editorId: editorProfile.id,
        fullName: data.fullName || data.name,
        email: data.email,
        phone: data.phone || data.phoneNumber,
        city: data.city,
        country: data.country,
        eligibleUS: data.eligibleToWorkInUS || data.eligibleUS,
        eligibilityDetails: data.eligibilityDetails,
        yearsExperience: data.yearsExperience,
        currentlyRepresented: data.currentlyRepresented,
        representationDetails: data.representationDetails,
        unionAffiliations: data.unionAffiliations
      };

      console.log("📝 Saving to editor_basic_info:", basicInfoData);

      // Check if basic info already exists
      const existingBasicInfo = await storage.getEditorBasicInfo(editorProfile.id);
      
      if (existingBasicInfo) {
        // Update existing record
        await storage.updateEditorBasicInfo(existingBasicInfo.id, basicInfoData);
        console.log("✅ Updated existing editor basic info");
      } else {
        // Create new record
        await storage.createEditorBasicInfo(basicInfoData);
        console.log("✅ Created new editor basic info");
      }

      // Ensure the main questionnaire record exists
      await storage.updateEditorQuestionnaire(editorProfile.id, {
        completionPercentage: 15,
        updatedAt: new Date()
      });

      console.log(`✅ Editor basic info saved for user ${userId}`);
    }
    
    // TODO: Add support for other roles (photographer, creator) when needed
    
    // Automatically update completion percentage for directors
    if (user.role === 'director') {
      const directorProfile = await storage.getDirectorProfileByUserId(parseInt(userId, 10));
      if (directorProfile) {
        await updateCompletionStatus(directorProfile.id);
      }
    }

    res.json({ success: true, message: "Basic info saved successfully" });
  } catch (error) {
    console.error("❌ Error saving basic info:", error);
    res.status(500).json({ error: "Failed to save basic info" });
  }
}

export async function saveProfessionalLinks(req: Request, res: Response) {
  try {
    const { userId } = req.params;
    const data = req.body;
    const { role } = data; // Get role from request body

    console.log(`🔍 Professional links save request for user ${userId}, role: ${role}`);

    // Get user to verify identity
    const user = await storage.getUserById(parseInt(userId));
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    // Handle each role type with proper questionnaire integration
    if (user.role === "director") {
      const directorProfile = await storage.getDirectorProfileByUserId(parseInt(userId));
      if (directorProfile) {
        // Prepare update data with only defined values
        const updateData: any = {};
        
        if (data.website !== undefined && data.website !== null) updateData.website = data.website;
        if (data.portfolioUrl !== undefined && data.portfolioUrl !== null) updateData.portfolioUrl = data.portfolioUrl;
        if (data.linkedinUrl !== undefined && data.linkedinUrl !== null) updateData.linkedinUrl = data.linkedinUrl;
        if (data.instagramUrl !== undefined && data.instagramUrl !== null) updateData.instagramUrl = data.instagramUrl;

        // Only update if we have data to update
        if (Object.keys(updateData).length > 0) {
          await storage.updateDirectorProfile(directorProfile.id, updateData);
        }
      }
    } else if (user.role === "editor") {
      // Handle editor professional links through questionnaire system
      const editorProfile = await storage.getEditorProfileByUserId(parseInt(userId));
      if (!editorProfile) {
        return res.status(404).json({ error: "Editor profile not found" });
      }

      // Save professional links data to editor questionnaire system
      const professionalLinksData = {
        website: data.website || "",
        instagram: data.instagram || "",
        tiktok: data.tiktok || "",
        youtube: data.youtube || "",
        linkedin: data.linkedin || "",
        notableBrands: data.notableBrands || "",
        awardsRecognition: data.awardsRecognition || ""
      };

      // Update questionnaire with professional links data (creates if doesn't exist)
      await storage.updateEditorQuestionnaire(editorProfile.id, {
        professionalLinksData: professionalLinksData
      });

      // Auto-update completion status after saving professional links
      await updateEditorCompletionStatus(editorProfile.id);

      console.log(`✅ Editor professional links saved for user ${userId}`);
    } else if (user.role === "photographer") {
      // Handle photographer professional links
      const photographerProfile = await storage.getPhotographerProfileByUserId(parseInt(userId));
      if (!photographerProfile) {
        return res.status(404).json({ error: "Photographer profile not found" });
      }

      const professionalLinksData = {
        website: data.website || "",
        instagram: data.instagram || "",
        tiktok: data.tiktok || "",
        youtube: data.youtube || "",
        linkedin: data.linkedin || "",
        notableBrands: data.notableBrands || "",
        awardsRecognition: data.awardsRecognition || ""
      };

      // Update questionnaire with professional links data (creates if doesn't exist)
      await storage.updatePhotographerQuestionnaire(photographerProfile.id, {
        professionalLinksData: professionalLinksData
      });

      // Auto-update completion status after saving professional links
      await updatePhotographerCompletionStatus(photographerProfile.id);

      console.log(`✅ Photographer professional links saved for user ${userId}`);
    } else if (user.role === "creator") {
      // Handle creator professional links
      const creatorProfile = await storage.getCreatorProfileByUserId(parseInt(userId));
      if (!creatorProfile) {
        return res.status(404).json({ error: "Creator profile not found" });
      }

      const professionalLinksData = {
        website: data.website || "",
        instagram: data.instagram || "",
        tiktok: data.tiktok || "",
        youtube: data.youtube || "",
        linkedin: data.linkedin || "",
        notableBrands: data.notableBrands || "",
        awardsRecognition: data.awardsRecognition || ""
      };

      // Update questionnaire with professional links data (creates if doesn't exist)
      await storage.updateCreatorQuestionnaire(creatorProfile.id, {
        professionalLinksData: professionalLinksData
      });

      // Auto-update completion status after saving professional links
      await updateCreatorCompletionStatus(creatorProfile.id);

      console.log(`✅ Creator professional links saved for user ${userId}`);
    }

    res.json({ success: true, message: "Professional links saved successfully" });
  } catch (error) {
    console.error("Error saving professional links:", error);
    res.status(500).json({ error: "Failed to save professional links" });
  }
}

// =============================================================================
// EDITOR QUESTIONNAIRE SPECIFIC CONTROLLERS (matching director pattern)
// =============================================================================

// Get complete editor questionnaire data
export async function getEditorQuestionnaire(req: Request, res: Response) {
  try {
    const editorProfileId = parseInt(req.params.editorId);
    if (isNaN(editorProfileId)) {
      return res.status(400).json({ message: "Invalid editor profile ID" });
    }

    console.log(`🔍 Editor questionnaire requested for profile ID: ${editorProfileId}`);

    // Set cache-control headers to prevent browser caching
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');

    // Get editor profile by ID to get the user ID
    const editorProfile = await storage.getEditorProfileById(editorProfileId);
    if (!editorProfile) {
      console.log(`No editor profile found for profile ID ${editorProfileId}`);
      return res.status(200).json({
        questionnaire: null,
        creativeStyle: null,
        projectPreference: null,
        workingStyle: null,
        careerFocus: null,
        openEndedResponses: null
      });
    }

    console.log(`Found editor profile, user ID: ${editorProfile.userId} for profile ID ${editorProfileId}`);
    const questionnaire = await storage.getCompleteEditorQuestionnaireData(editorProfile.userId);
    
    console.log('🔍 Raw editor questionnaire data from storage:', JSON.stringify(questionnaire, null, 2));
    
    // Include the editor profile ID in the response for frontend navigation
    const responseData = {
      ...questionnaire,
      editorId: editorProfile.id
    };
    
    console.log('🔍 Final editor response data structure:', JSON.stringify(responseData, null, 2));
    
    return res.status(200).json(responseData);
  } catch (error) {
    console.error("Error fetching editor questionnaire:", error);
    return res.status(500).json({ message: "Failed to fetch questionnaire data" });
  }
}

// Save editor basic info using editor ID parameter
export async function saveEditorBasicInfo(req: Request, res: Response) {
  try {
    const editorId = parseInt(req.params.editorId);
    if (isNaN(editorId)) {
      return res.status(400).json({ message: "Invalid editor ID" });
    }

    console.log(`🔍 Editor basic info save request for editor ${editorId}`);

    // Add editorId to the request body before validation
    const dataWithEditorId = { ...req.body, editorId };

    // Save the basic info
    const basicInfoData = dataWithEditorId;
    
    // Check if entry already exists
    const existingBasicInfo = await storage.getEditorBasicInfo(editorId);
    
    let result;
    if (existingBasicInfo) {
      // Update existing record
      result = await storage.updateEditorBasicInfo(existingBasicInfo.id, basicInfoData);
    } else {
      // Create new record
      result = await storage.createEditorBasicInfo(basicInfoData);
    }

    // Update the questionnaire record to link to this basic info
    await updateEditorQuestionnaireRecord(editorId, { basicInfoId: result.id });

    // Auto-calculate completion percentage
    await updateEditorCompletionStatus(editorId);

    return res.status(200).json({
      ...result,
      success: true,
      message: "Basic info saved successfully"
    });
  } catch (error) {
    console.error("Error saving editor basic info:", error);
    return res.status(500).json({ 
      message: "Failed to save basic info data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save editor creative style using editor ID parameter  
export async function saveEditorCreativeStyle(req: Request, res: Response) {
  try {
    const editorId = parseInt(req.params.editorId);
    if (isNaN(editorId)) {
      return res.status(400).json({ message: "Invalid editor ID" });
    }

    console.log(`🔍 Editor Creative style save request for editorId ${editorId}`);
    console.log("🔍 Request body:", JSON.stringify(req.body, null, 2));
    
    // Store creative style data in JSONB field like other sections
    const creativeStyleData = {
      styleDescription: req.body.styleDescription,
      influences: req.body.influences,
      visualStyles: req.body.visualStyles || [],
      editingStyles: req.body.editingStyles || [],
      specialties: req.body.specialties || []
    };

    // Save to editor_questionnaires JSONB field
    const result = await storage.updateEditorQuestionnaire(editorId, {
      creativeStyleData: creativeStyleData
    });

    console.log(`✅ Creative style data saved for editor ${editorId}`);
    
    // Automatically update completion percentage
    await updateEditorCompletionStatus(editorId);

    return res.status(200).json({
      success: true,
      message: "Creative style saved successfully",
      data: creativeStyleData
    });
  } catch (error) {
    console.error("🔍 Error saving editor creative style:", error);
    return res.status(500).json({ 
      message: "Failed to save creative style", 
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save editor project preferences using editor ID parameter
export async function saveEditorProjectPreferences(req: Request, res: Response) {
  try {
    const editorId = parseInt(req.params.editorId);
    if (isNaN(editorId)) {
      return res.status(400).json({ message: "Invalid editor ID" });
    }

    console.log(`🔍 Editor project preferences save request for editor ${editorId}`);

    // Store project preferences data in JSONB field
    const projectPreferencesData = req.body;

    // Save to editor_questionnaires JSONB field
    const result = await storage.updateEditorQuestionnaire(editorId, {
      projectPreferencesData: projectPreferencesData
    });

    console.log(`✅ Project preferences data saved for editor ${editorId}`);
    
    // Automatically update completion percentage
    await updateEditorCompletionStatus(editorId);

    return res.status(200).json({
      success: true,
      message: "Project preferences saved successfully",
      data: projectPreferencesData
    });
  } catch (error) {
    console.error("Error saving editor project preferences:", error);
    return res.status(500).json({ 
      message: "Failed to save project preferences data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save editor working style using editor ID parameter
export async function saveEditorWorkingStyle(req: Request, res: Response) {
  try {
    const editorId = parseInt(req.params.editorId);
    if (isNaN(editorId)) {
      return res.status(400).json({ message: "Invalid editor ID" });
    }

    console.log(`🔍 Editor working style save request for editor ${editorId}`);
    console.log(`📝 Request body:`, req.body);

    // Store working style data in JSONB field like other sections
    const workingStyleData = {
      communicationStyle: req.body.communicationStyle,
      feedbackPreference: req.body.feedbackPreference,
      teamCollaboration: req.body.teamCollaboration || [],
      workingHours: req.body.workingHours,
      timeZone: req.body.timeZone,
      remoteWork: req.body.remoteWork,
      creativeFreedom: req.body.creativeFreedom,
      additionalNotes: req.body.additionalNotes
    };

    // Save to editor_questionnaires JSONB field
    const result = await storage.updateEditorQuestionnaire(editorId, {
      workingStyleData: workingStyleData
    });

    console.log(`✅ Working style data saved for editor ${editorId}`);
    
    // Automatically update completion percentage
    await updateEditorCompletionStatus(editorId);

    return res.status(200).json({
      success: true,
      message: "Working style saved successfully",
      data: workingStyleData
    });
  } catch (error) {
    console.error("Error saving editor working style:", error);
    return res.status(500).json({ 
      message: "Failed to save working style data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save editor professional links using editor ID parameter
export async function saveEditorProfessionalLinks(req: Request, res: Response) {
  try {
    const editorId = parseInt(req.params.editorId);
    if (isNaN(editorId)) {
      return res.status(400).json({ message: "Invalid editor ID" });
    }

    console.log(`🔍 Editor professional links save request for editor ${editorId}`);

    // Store professional links data in JSONB field
    const professionalLinksData = {
      website: req.body.website || "",
      instagram: req.body.instagram || "",
      tiktok: req.body.tiktok || "",
      youtube: req.body.youtube || "",
      linkedin: req.body.linkedin || "",
      notableBrands: req.body.notableBrands || "",
      awardsRecognition: req.body.awardsRecognition || ""
    };

    // Save to editor_questionnaires JSONB field
    const result = await storage.updateEditorQuestionnaire(editorId, {
      professionalLinksData: professionalLinksData
    });

    console.log(`✅ Professional links data saved for editor ${editorId}`);
    
    // Sync website to profile for consistency (handles both updates and deliberate clears)
    try {
      const websiteValue = req.body.website?.trim() || null;
      await storage.db
        .update(editorProfiles)
        .set({
          website: websiteValue,
          updatedAt: new Date()
        })
        .where(eq(editorProfiles.id, editorId));
      console.log(`✅ Synced website to editor profile: ${websiteValue ? websiteValue : '(cleared)'}`);
    } catch (syncError) {
      console.error("⚠️ Error syncing website to editor profile:", syncError);
      // Don't fail - professional links were saved successfully
    }
    
    // Automatically update completion percentage
    await updateEditorCompletionStatus(editorId);

    return res.status(200).json({
      success: true,
      message: "Professional links saved successfully",
      data: professionalLinksData
    });
  } catch (error) {
    console.error("Error saving editor professional links:", error);
    return res.status(500).json({ 
      message: "Failed to save professional links data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save editor availability using editor ID parameter
export async function saveEditorAvailability(req: Request, res: Response) {
  try {
    const editorId = parseInt(req.params.editorId);
    if (isNaN(editorId)) {
      return res.status(400).json({ message: "Invalid editor ID" });
    }

    console.log(`🔍 Editor availability save request for editor ${editorId}`);

    // Store availability data in JSONB field
    const availabilityData = req.body;

    // Save to editor_questionnaires JSONB field
    const result = await storage.updateEditorQuestionnaire(editorId, {
      availabilityData: availabilityData
    });

    console.log(`✅ Availability data saved for editor ${editorId}`);
    
    // Sync day rate to editor profile if provided
    if (req.body.dayRate || availabilityData.dayRate) {
      const dayRateValue = req.body.dayRate || availabilityData.dayRate;
      const dayRateString = dayRateValue.replace(/[$,]/g, '').trim();
      const dayRateNumber = parseInt(dayRateString);
      if (!isNaN(dayRateNumber)) {
        await storage.updateEditorProfile(editorId, {
          dayRate: dayRateNumber
        });
        console.log(`✅ Synced day rate (${dayRateNumber}) to editor profile ${editorId}`);
      }
    }
    
    // Automatically update completion percentage
    await updateEditorCompletionStatus(editorId);

    return res.status(200).json({
      success: true,
      message: "Availability saved successfully",
      data: availabilityData
    });
  } catch (error) {
    console.error("Error saving editor availability:", error);
    return res.status(500).json({ 
      message: "Failed to save availability data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save editor career development using editor ID parameter
export async function saveEditorCareerDevelopment(req: Request, res: Response) {
  try {
    const editorId = parseInt(req.params.editorId);
    if (isNaN(editorId)) {
      return res.status(400).json({ message: "Invalid editor ID" });
    }

    console.log(`🔍 Editor career development save request for editor ${editorId}`);

    // Store career development data in JSONB field
    const careerDevelopmentData = req.body;

    // Save to editor_questionnaires JSONB field
    const result = await storage.updateEditorQuestionnaire(editorId, {
      careerFocusData: careerDevelopmentData
    });

    console.log(`✅ Career development data saved for editor ${editorId}`);
    
    // Automatically update completion percentage
    await updateEditorCompletionStatus(editorId);

    return res.status(200).json({
      success: true,
      message: "Career development saved successfully",
      data: careerDevelopmentData
    });
  } catch (error) {
    console.error("Error saving editor career development:", error);
    return res.status(500).json({ 
      message: "Failed to save career development data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Save editor open-ended responses using editor ID parameter
export async function saveEditorOpenEndedResponses(req: Request, res: Response) {
  try {
    const editorId = parseInt(req.params.editorId);
    if (isNaN(editorId)) {
      return res.status(400).json({ message: "Invalid editor ID" });
    }

    console.log(`🔍 Editor open-ended responses save request for editor ${editorId}`);

    // Store open-ended responses data in JSONB field
    const openEndedData = req.body;

    // Save to editor_questionnaires JSONB field
    const result = await storage.updateEditorQuestionnaire(editorId, {
      openEndedData: openEndedData
    });

    console.log(`✅ Open-ended responses data saved for editor ${editorId}`);
    
    // Automatically update completion percentage
    await updateEditorCompletionStatus(editorId);

    return res.status(200).json({
      success: true,
      message: "Open-ended responses saved successfully",
      data: openEndedData
    });
  } catch (error) {
    console.error("Error saving editor open-ended responses:", error);
    return res.status(500).json({ 
      message: "Failed to save open-ended responses data",
      error: error instanceof Error ? error.message : String(error)
    });
  }
}

// Helper function to update editor questionnaire record (like updateQuestionnaireRecord for directors)
async function updateEditorQuestionnaireRecord(editorId: number, data: any) {
  try {
    console.log(`Updating editor questionnaire record for editor ID ${editorId} with data:`, JSON.stringify(data, null, 2));
    
    // First ensure the editor profile exists
    const editorProfile = await storage.getEditorProfileById(editorId);
    
    if (!editorProfile) {
      console.log(`No editor profile found for ID ${editorId}`);
      throw new Error(`Could not find editor profile for ID ${editorId}`);
    }
  
    // Check if a questionnaire record already exists
    const existingQuestionnaire = await storage.getEditorQuestionnaire(editorId);
    
    if (existingQuestionnaire) {
      // Update existing record
      return await storage.updateEditorQuestionnaire(editorId, {
        ...data,
        updatedAt: new Date()
      });
    } else {
      // Create new record
      return await storage.createEditorQuestionnaire({
        editorId,
        ...data,
        updatedAt: new Date(),
        completionPercentage: 0
      });
    }
  } catch (error) {
    console.error("Error updating editor questionnaire record:", error);
    throw error;
  }
}

// Helper function to automatically calculate and update editor completion percentage
async function updateEditorCompletionStatus(editorId: number) {
  try {
    console.log(`🔍 Auto-calculating completion for editor ${editorId}`);
    
    // First get the user ID for this editor profile
    const editorProfile = await storage.getEditorProfileById(editorId);
    if (!editorProfile) {
      console.log(`⚠️ Editor profile not found for editor ${editorId}`);
      return;
    }
    
    // Get the full questionnaire data using user ID, not editor ID
    const questionnaireData = await storage.getCompleteEditorQuestionnaireData(editorProfile.userId);
    
    if (!questionnaireData) {
      console.log(`⚠️ No questionnaire data found for editor ${editorId}`);
      return;
    }
    
    // Calculate percentage based on completed sections
    let completedSections = 0;
    const totalSections = 7; // Seven sections: basic info, creative style, project prefs, working style, career focus, availability, open-ended
    
    if (questionnaireData.basicInfo) completedSections++;
    if (questionnaireData.creativeStyle) completedSections++;
    if (questionnaireData.projectPreference || questionnaireData.projectPreferences || questionnaireData.questionnaire?.projectPreferencesData) completedSections++;
    if (questionnaireData.workingStyle) completedSections++;
    // Check for career development data in both JSONB and legacy formats
    if (questionnaireData.careerFocus || questionnaireData.careerDevelopment) completedSections++;
    if (questionnaireData.availability) completedSections++;
    // Check for new JSONB openEndedData field OR legacy openEndedResponses
    if (questionnaireData.openended || questionnaireData.openEndedResponses) completedSections++;
    
    const completionPercentage = Math.round((completedSections / totalSections) * 100);
    const isComplete = completionPercentage === 100;
    
    console.log(`🔍 Editor completion calculation: ${completedSections}/${totalSections} = ${completionPercentage}%`);
    
    // Update the questionnaire record with the new percentage and completion status
    // Use editor ID, not questionnaire ID for the update function
    await storage.updateEditorQuestionnaire(editorId, { 
      completionPercentage,
      completedAt: isComplete ? new Date() : null,
      updatedAt: new Date()
    });
    console.log(`✅ Updated questionnaire for editor ${editorId} completion: ${completionPercentage}%${isComplete ? ' (COMPLETE)' : ''}`);
    
    return { completionPercentage, isComplete };
  } catch (error) {
    console.error("Error auto-calculating editor completion status:", error);
    // Don't throw - this is a background operation
  }
}

// Helper function to automatically calculate and update photographer completion percentage
async function updatePhotographerCompletionStatus(photographerId: number) {
  try {
    console.log(`🔍 Auto-calculating completion for photographer ${photographerId}`);
    
    // First get the user ID for this photographer profile
    const photographerProfile = await storage.getPhotographerProfileById(photographerId);
    if (!photographerProfile) {
      console.log(`⚠️ Photographer profile not found for photographer ${photographerId}`);
      return;
    }
    
    // Get the full questionnaire data using user ID, not photographer ID
    const questionnaireData = await storage.getCompletePhotographerQuestionnaireData(photographerProfile.userId);
    
    if (!questionnaireData) {
      console.log(`⚠️ No questionnaire data found for photographer ${photographerId}`);
      return;
    }
    
    // Calculate percentage based on completed sections
    let completedSections = 0;
    const totalSections = 7; // Seven sections: basic info, creative style, project prefs, working style, career focus, availability, open-ended
    
    if (questionnaireData.basicInfo) completedSections++;
    if (questionnaireData.creativeStyle) completedSections++;
    if (questionnaireData.projectPreference || questionnaireData.projectPreferences || questionnaireData.questionnaire?.projectPreferencesData) completedSections++;
    if (questionnaireData.workingStyle) completedSections++;
    // Check for career development data in both JSONB and legacy formats
    if (questionnaireData.careerFocus || questionnaireData.careerDevelopment) completedSections++;
    if (questionnaireData.availability) completedSections++;
    // Check for new JSONB openEndedData field OR legacy openEndedResponses
    if (questionnaireData.openended || questionnaireData.openEndedResponses) completedSections++;
    
    const completionPercentage = Math.round((completedSections / totalSections) * 100);
    const isComplete = completionPercentage === 100;
    
    console.log(`🔍 Photographer completion calculation: ${completedSections}/${totalSections} = ${completionPercentage}%`);
    
    // Update the questionnaire record with the new percentage and completion status
    // Use photographer ID, not questionnaire ID for the update function
    await storage.updatePhotographerQuestionnaire(photographerId, { 
      completionPercentage,
      completedAt: isComplete ? new Date() : null,
      updatedAt: new Date()
    });
    console.log(`✅ Updated questionnaire for photographer ${photographerId} completion: ${completionPercentage}%${isComplete ? ' (COMPLETE)' : ''}`);
    
    return { completionPercentage, isComplete };
  } catch (error) {
    console.error("Error auto-calculating photographer completion status:", error);
    // Don't throw - this is a background operation
  }
}

// Helper function to automatically calculate and update creator completion percentage
async function updateCreatorCompletionStatus(creatorId: number) {
  try {
    console.log(`🔍 Auto-calculating completion for creator ${creatorId}`);
    
    // First get the user ID for this creator profile
    const creatorProfile = await storage.getCreatorProfileById(creatorId);
    if (!creatorProfile) {
      console.log(`⚠️ Creator profile not found for creator ${creatorId}`);
      return;
    }
    
    // Get the full questionnaire data using user ID, not creator ID
    const questionnaireData = await storage.getCompleteCreatorQuestionnaireData(creatorProfile.userId);
    
    if (!questionnaireData) {
      console.log(`⚠️ No questionnaire data found for creator ${creatorId}`);
      return;
    }
    
    // Calculate percentage based on completed sections
    let completedSections = 0;
    const totalSections = 7; // Seven sections: basic info, creative style, project prefs, working style, career focus, availability, open-ended
    
    if (questionnaireData.basicInfo) completedSections++;
    if (questionnaireData.creativeStyle) completedSections++;
    if (questionnaireData.projectPreference || questionnaireData.projectPreferences || questionnaireData.questionnaire?.projectPreferencesData) completedSections++;
    if (questionnaireData.workingStyle) completedSections++;
    // Check for career development data in both JSONB and legacy formats
    if (questionnaireData.careerFocus || questionnaireData.careerDevelopment) completedSections++;
    if (questionnaireData.availability) completedSections++;
    // Check for new JSONB openEndedData field OR legacy openEndedResponses
    if (questionnaireData.openended || questionnaireData.openEndedResponses) completedSections++;
    
    const completionPercentage = Math.round((completedSections / totalSections) * 100);
    const isComplete = completionPercentage === 100;
    
    console.log(`🔍 Creator completion calculation: ${completedSections}/${totalSections} = ${completionPercentage}%`);
    
    // Update the questionnaire record with the new percentage and completion status
    // Use creator ID, not questionnaire ID for the update function
    await storage.updateCreatorQuestionnaire(creatorId, { 
      completionPercentage,
      completedAt: isComplete ? new Date() : null,
      updatedAt: new Date()
    });
    console.log(`✅ Updated questionnaire for creator ${creatorId} completion: ${completionPercentage}%${isComplete ? ' (COMPLETE)' : ''}`);
    
    return { completionPercentage, isComplete };
  } catch (error) {
    console.error("Error auto-calculating creator completion status:", error);
    // Don't throw - this is a background operation
  }
}

// Creator questionnaire controller methods
export async function getCreatorQuestionnaire(req: Request, res: Response) {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ message: "Invalid creator ID" });
    }

    // Get creator profile to find userId
    const creatorProfile = await storage.getCreatorProfile(creatorId);
    if (!creatorProfile) {
      return res.status(404).json({ message: "Creator profile not found" });
    }

    // Get complete questionnaire data including profile for pre-population
    const data = await storage.getCompleteCreatorQuestionnaireData(creatorProfile.userId);
    
    // Always return data (even if no questionnaire exists yet)
    // The frontend needs the profile data to pre-populate forms
    res.json(data);
  } catch (error) {
    console.error("Error fetching creator questionnaire:", error);
    res.status(500).json({ message: "Failed to fetch creator questionnaire" });
  }
}

export async function saveCreatorBasicInfo(req: Request, res: Response) {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ message: "Invalid creator ID" });
    }

    const data = req.body;
    await storage.saveCreatorBasicInfo(creatorId, data);
    await updateCreatorCompletionStatus(creatorId);

    res.json({ success: true, message: "Basic info saved successfully" });
  } catch (error) {
    console.error("Error saving creator basic info:", error);
    res.status(500).json({ message: "Failed to save basic info" });
  }
}

export async function saveCreatorCreativeStyle(req: Request, res: Response) {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ message: "Invalid creator ID" });
    }

    const data = req.body;
    await storage.saveCreatorCreativeStyle(creatorId, data);
    await updateCreatorCompletionStatus(creatorId);

    res.json({ success: true, message: "Creative style saved successfully" });
  } catch (error) {
    console.error("Error saving creator creative style:", error);
    res.status(500).json({ message: "Failed to save creative style" });
  }
}

export async function saveCreatorProjectPreferences(req: Request, res: Response) {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ message: "Invalid creator ID" });
    }

    const data = req.body;
    await storage.saveCreatorProjectPreferences(creatorId, data);
    await updateCreatorCompletionStatus(creatorId);

    res.json({ success: true, message: "Project preferences saved successfully" });
  } catch (error) {
    console.error("Error saving creator project preferences:", error);
    res.status(500).json({ message: "Failed to save project preferences" });
  }
}

export async function saveCreatorWorkingStyle(req: Request, res: Response) {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ message: "Invalid creator ID" });
    }

    const data = req.body;
    await storage.saveCreatorWorkingStyle(creatorId, data);
    await updateCreatorCompletionStatus(creatorId);

    res.json({ success: true, message: "Working style saved successfully" });
  } catch (error) {
    console.error("Error saving creator working style:", error);
    res.status(500).json({ message: "Failed to save working style" });
  }
}

export async function saveCreatorCareerDevelopment(req: Request, res: Response) {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ message: "Invalid creator ID" });
    }

    const data = req.body;
    await storage.saveCreatorCareerDevelopment(creatorId, data);
    await updateCreatorCompletionStatus(creatorId);

    res.json({ success: true, message: "Career development saved successfully" });
  } catch (error) {
    console.error("Error saving creator career development:", error);
    res.status(500).json({ message: "Failed to save career development" });
  }
}

export async function saveCreatorOpenEndedResponses(req: Request, res: Response) {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ message: "Invalid creator ID" });
    }

    const data = req.body;
    await storage.saveCreatorOpenEndedResponses(creatorId, data);
    await updateCreatorCompletionStatus(creatorId);

    res.json({ success: true, message: "Open-ended responses saved successfully" });
  } catch (error) {
    console.error("Error saving creator open-ended responses:", error);
    res.status(500).json({ message: "Failed to save open-ended responses" });
  }
}

export async function saveCreatorProfessionalLinks(req: Request, res: Response) {
  try {
    const creatorId = parseInt(req.params.creatorId);
    if (isNaN(creatorId)) {
      return res.status(400).json({ message: "Invalid creator ID" });
    }

    const data = req.body;
    await storage.saveCreatorProfessionalLinks(creatorId, data);
    await updateCreatorCompletionStatus(creatorId);

    res.json({ success: true, message: "Professional links saved successfully" });
  } catch (error) {
    console.error("Error saving creator professional links:", error);
    res.status(500).json({ message: "Failed to save professional links" });
  }
}



