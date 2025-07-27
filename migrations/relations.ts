import { relations } from "drizzle-orm/relations";
import { directorProfiles, directorProjectPreferences, directorWorkingStyles, projects, curationNotes, users, directorCurationStatus, directorAvailability, aiMatchingResults, matchingAnalytics, directorProjectMatches, shortlists, treatments, treatmentEvaluations, treatmentFeedback, directorBasicInfo, directorQuestionnaires, directorCreativeStyles, directorCareerFocus, directorOpenEndedResponses, directorTags, tags, projectTags, messages, teamMembers, clientProfiles, directorMusicAnalysis, musicCompatibilityScores, portfolioItems, directorUnavailableDates, companyMembers, companies, curationMetrics, directorMusicPreferences, photographerProfiles, photographerPortfolioItems, editorProfiles, editorPortfolioItems, photographerTags, editorTags, photographerQuestionnaireResponses, projectRoleRequirements, projectDocuments, creatorProfiles, creatorSocialAccounts, creatorContentPackages, creatorPortfolioItems, creatorAnalyticsHistory, analyticsDashboardWidgets, packageAnalytics, creatorRevenueAnalytics, creatorPerformanceBenchmarks, userProfiles, userAvailability, userIntegrations, creatorCreativeStyles, creatorBasicInfo, creatorProfessionalLinks, creatorProjectPreferences, creatorWorkingStyles, creatorQuestionnaires, creatorCareerFocus, creatorOpenEndedResponses, editorBasicInfo, editorCreativeStyles, photographerCreativeStyles, photographerQuestionnaires, editorQuestionnaires, creativeAvailabilityChecks, notificationQueue, notificationTemplates, notificationHistory, onesignalPlayers, creatorTags, aiMatchingConfigurations, availabilityChecks, signatureRequests, directorProjectInterests, reelFeedback, photographerUnavailableDates, editorUnavailableDates, projectMetrics, notificationPreferences, projectMusicReferences, creatorProjectMatches, workflowPhases, processNotifications, talentInterests, clientSelections, processMetrics, availabilityCheckAnalytics, aiExtractionAnalytics, adminActionLogs, photographerProjectMatches, editorProjectMatches } from "./schema";

export const directorProjectPreferencesRelations = relations(directorProjectPreferences, ({one, many}) => ({
	directorProfile: one(directorProfiles, {
		fields: [directorProjectPreferences.directorId],
		references: [directorProfiles.id]
	}),
	directorQuestionnaires: many(directorQuestionnaires),
}));

export const directorProfilesRelations = relations(directorProfiles, ({one, many}) => ({
	directorProjectPreferences: many(directorProjectPreferences),
	directorWorkingStyles: many(directorWorkingStyles),
	curationNotes: many(curationNotes),
	directorCurationStatuses: many(directorCurationStatus),
	directorAvailabilities: many(directorAvailability),
	aiMatchingResults: many(aiMatchingResults),
	matchingAnalytics: many(matchingAnalytics),
	directorProjectMatches: many(directorProjectMatches),
	directorBasicInfos: many(directorBasicInfo),
	directorQuestionnaires: many(directorQuestionnaires),
	directorTags: many(directorTags),
	shortlists: many(shortlists),
	directorCareerFoci: many(directorCareerFocus),
	directorCreativeStyles: many(directorCreativeStyles),
	directorOpenEndedResponses: many(directorOpenEndedResponses),
	directorMusicAnalyses: many(directorMusicAnalysis),
	musicCompatibilityScores: many(musicCompatibilityScores),
	portfolioItems: many(portfolioItems),
	directorUnavailableDates: many(directorUnavailableDates),
	directorMusicPreferences: many(directorMusicPreferences),
	user: one(users, {
		fields: [directorProfiles.userId],
		references: [users.id]
	}),
	availabilityChecks_directorId: many(availabilityChecks, {
		relationName: "availabilityChecks_directorId_directorProfiles_id"
	}),
	availabilityChecks_directorId: many(availabilityChecks, {
		relationName: "availabilityChecks_directorId_directorProfiles_id"
	}),
	directorProjectInterests: many(directorProjectInterests),
	reelFeedbacks: many(reelFeedback),
}));

export const directorWorkingStylesRelations = relations(directorWorkingStyles, ({one, many}) => ({
	directorProfile: one(directorProfiles, {
		fields: [directorWorkingStyles.directorId],
		references: [directorProfiles.id]
	}),
	directorQuestionnaires: many(directorQuestionnaires),
}));

export const curationNotesRelations = relations(curationNotes, ({one}) => ({
	project: one(projects, {
		fields: [curationNotes.projectId],
		references: [projects.id]
	}),
	directorProfile: one(directorProfiles, {
		fields: [curationNotes.directorId],
		references: [directorProfiles.id]
	}),
	user: one(users, {
		fields: [curationNotes.curatorId],
		references: [users.id]
	}),
}));

export const projectsRelations = relations(projects, ({one, many}) => ({
	curationNotes: many(curationNotes),
	directorCurationStatuses: many(directorCurationStatus),
	directorAvailabilities: many(directorAvailability),
	aiMatchingResults: many(aiMatchingResults),
	matchingAnalytics: many(matchingAnalytics),
	directorProjectMatches: many(directorProjectMatches),
	projectTags: many(projectTags),
	messages: many(messages),
	shortlists: many(shortlists),
	musicCompatibilityScores: many(musicCompatibilityScores),
	curationMetrics: many(curationMetrics),
	projectRoleRequirements_projectId: many(projectRoleRequirements, {
		relationName: "projectRoleRequirements_projectId_projects_id"
	}),
	projectRoleRequirements_projectId: many(projectRoleRequirements, {
		relationName: "projectRoleRequirements_projectId_projects_id"
	}),
	projectDocuments: many(projectDocuments),
	clientProfile: one(clientProfiles, {
		fields: [projects.clientId],
		references: [clientProfiles.id]
	}),
	creativeAvailabilityChecks_projectId: many(creativeAvailabilityChecks, {
		relationName: "creativeAvailabilityChecks_projectId_projects_id"
	}),
	creativeAvailabilityChecks_projectId: many(creativeAvailabilityChecks, {
		relationName: "creativeAvailabilityChecks_projectId_projects_id"
	}),
	aiMatchingConfigurations_projectId: many(aiMatchingConfigurations, {
		relationName: "aiMatchingConfigurations_projectId_projects_id"
	}),
	aiMatchingConfigurations_projectId: many(aiMatchingConfigurations, {
		relationName: "aiMatchingConfigurations_projectId_projects_id"
	}),
	availabilityChecks_projectId: many(availabilityChecks, {
		relationName: "availabilityChecks_projectId_projects_id"
	}),
	availabilityChecks_projectId: many(availabilityChecks, {
		relationName: "availabilityChecks_projectId_projects_id"
	}),
	directorProjectInterests: many(directorProjectInterests),
	reelFeedbacks: many(reelFeedback),
	projectMetrics: many(projectMetrics),
	projectMusicReferences: many(projectMusicReferences),
	creatorProjectMatches_projectId: many(creatorProjectMatches, {
		relationName: "creatorProjectMatches_projectId_projects_id"
	}),
	creatorProjectMatches_projectId: many(creatorProjectMatches, {
		relationName: "creatorProjectMatches_projectId_projects_id"
	}),
	workflowPhases: many(workflowPhases),
	processNotifications: many(processNotifications),
	talentInterests: many(talentInterests),
	clientSelections: many(clientSelections),
	processMetrics: many(processMetrics),
	availabilityCheckAnalytics: many(availabilityCheckAnalytics),
	aiExtractionAnalytics: many(aiExtractionAnalytics),
	adminActionLogs: many(adminActionLogs),
	photographerProjectMatches: many(photographerProjectMatches),
	editorProjectMatches: many(editorProjectMatches),
}));

export const usersRelations = relations(users, ({many}) => ({
	curationNotes: many(curationNotes),
	directorCurationStatuses: many(directorCurationStatus),
	treatmentEvaluations: many(treatmentEvaluations),
	treatmentFeedbacks: many(treatmentFeedback),
	messages_fromUserId: many(messages, {
		relationName: "messages_fromUserId_users_id"
	}),
	messages_toUserId: many(messages, {
		relationName: "messages_toUserId_users_id"
	}),
	teamMembers_userId: many(teamMembers, {
		relationName: "teamMembers_userId_users_id"
	}),
	teamMembers_invitedBy: many(teamMembers, {
		relationName: "teamMembers_invitedBy_users_id"
	}),
	companyMembers_userId: many(companyMembers, {
		relationName: "companyMembers_userId_users_id"
	}),
	companyMembers_invitedBy: many(companyMembers, {
		relationName: "companyMembers_invitedBy_users_id"
	}),
	companies: many(companies),
	projectDocuments: many(projectDocuments),
	userProfiles_userId: many(userProfiles, {
		relationName: "userProfiles_userId_users_id"
	}),
	userProfiles_userId: many(userProfiles, {
		relationName: "userProfiles_userId_users_id"
	}),
	userAvailabilities_userId: many(userAvailability, {
		relationName: "userAvailability_userId_users_id"
	}),
	userAvailabilities_userId: many(userAvailability, {
		relationName: "userAvailability_userId_users_id"
	}),
	userIntegrations_userId: many(userIntegrations, {
		relationName: "userIntegrations_userId_users_id"
	}),
	userIntegrations_userId: many(userIntegrations, {
		relationName: "userIntegrations_userId_users_id"
	}),
	directorProfiles: many(directorProfiles),
	editorProfiles_userId: many(editorProfiles, {
		relationName: "editorProfiles_userId_users_id"
	}),
	editorProfiles_userId: many(editorProfiles, {
		relationName: "editorProfiles_userId_users_id"
	}),
	creatorProfiles_userId: many(creatorProfiles, {
		relationName: "creatorProfiles_userId_users_id"
	}),
	creatorProfiles_userId: many(creatorProfiles, {
		relationName: "creatorProfiles_userId_users_id"
	}),
	creativeAvailabilityChecks_userId: many(creativeAvailabilityChecks, {
		relationName: "creativeAvailabilityChecks_userId_users_id"
	}),
	creativeAvailabilityChecks_userId: many(creativeAvailabilityChecks, {
		relationName: "creativeAvailabilityChecks_userId_users_id"
	}),
	notificationQueues_userId: many(notificationQueue, {
		relationName: "notificationQueue_userId_users_id"
	}),
	notificationQueues_userId: many(notificationQueue, {
		relationName: "notificationQueue_userId_users_id"
	}),
	notificationHistories_userId: many(notificationHistory, {
		relationName: "notificationHistory_userId_users_id"
	}),
	notificationHistories_userId: many(notificationHistory, {
		relationName: "notificationHistory_userId_users_id"
	}),
	onesignalPlayers_userId: many(onesignalPlayers, {
		relationName: "onesignalPlayers_userId_users_id"
	}),
	onesignalPlayers_userId: many(onesignalPlayers, {
		relationName: "onesignalPlayers_userId_users_id"
	}),
	photographerProfiles_userId: many(photographerProfiles, {
		relationName: "photographerProfiles_userId_users_id"
	}),
	photographerProfiles_userId: many(photographerProfiles, {
		relationName: "photographerProfiles_userId_users_id"
	}),
	aiMatchingConfigurations_createdBy: many(aiMatchingConfigurations, {
		relationName: "aiMatchingConfigurations_createdBy_users_id"
	}),
	aiMatchingConfigurations_createdBy: many(aiMatchingConfigurations, {
		relationName: "aiMatchingConfigurations_createdBy_users_id"
	}),
	signatureRequests: many(signatureRequests),
	reelFeedbacks: many(reelFeedback),
	clientProfiles: many(clientProfiles),
	notificationPreferences_userId: many(notificationPreferences, {
		relationName: "notificationPreferences_userId_users_id"
	}),
	notificationPreferences_userId: many(notificationPreferences, {
		relationName: "notificationPreferences_userId_users_id"
	}),
	workflowPhases: many(workflowPhases),
	processNotifications: many(processNotifications),
	talentInterests: many(talentInterests),
	clientSelections: many(clientSelections),
	adminActionLogs: many(adminActionLogs),
}));

export const directorCurationStatusRelations = relations(directorCurationStatus, ({one}) => ({
	project: one(projects, {
		fields: [directorCurationStatus.projectId],
		references: [projects.id]
	}),
	directorProfile: one(directorProfiles, {
		fields: [directorCurationStatus.directorId],
		references: [directorProfiles.id]
	}),
	user: one(users, {
		fields: [directorCurationStatus.curatorId],
		references: [users.id]
	}),
}));

export const directorAvailabilityRelations = relations(directorAvailability, ({one}) => ({
	project: one(projects, {
		fields: [directorAvailability.projectId],
		references: [projects.id]
	}),
	directorProfile: one(directorProfiles, {
		fields: [directorAvailability.directorId],
		references: [directorProfiles.id]
	}),
}));

export const aiMatchingResultsRelations = relations(aiMatchingResults, ({one}) => ({
	project: one(projects, {
		fields: [aiMatchingResults.projectId],
		references: [projects.id]
	}),
	directorProfile: one(directorProfiles, {
		fields: [aiMatchingResults.directorId],
		references: [directorProfiles.id]
	}),
}));

export const matchingAnalyticsRelations = relations(matchingAnalytics, ({one}) => ({
	project: one(projects, {
		fields: [matchingAnalytics.projectId],
		references: [projects.id]
	}),
	directorProfile: one(directorProfiles, {
		fields: [matchingAnalytics.directorId],
		references: [directorProfiles.id]
	}),
}));

export const directorProjectMatchesRelations = relations(directorProjectMatches, ({one}) => ({
	directorProfile: one(directorProfiles, {
		fields: [directorProjectMatches.directorId],
		references: [directorProfiles.id]
	}),
	project: one(projects, {
		fields: [directorProjectMatches.projectId],
		references: [projects.id]
	}),
}));

export const treatmentsRelations = relations(treatments, ({one, many}) => ({
	shortlist: one(shortlists, {
		fields: [treatments.shortlistId],
		references: [shortlists.id]
	}),
	treatmentEvaluations: many(treatmentEvaluations),
	treatmentFeedbacks: many(treatmentFeedback),
}));

export const shortlistsRelations = relations(shortlists, ({one, many}) => ({
	treatments: many(treatments),
	project: one(projects, {
		fields: [shortlists.projectId],
		references: [projects.id]
	}),
	directorProfile: one(directorProfiles, {
		fields: [shortlists.directorId],
		references: [directorProfiles.id]
	}),
}));

export const treatmentEvaluationsRelations = relations(treatmentEvaluations, ({one}) => ({
	treatment: one(treatments, {
		fields: [treatmentEvaluations.treatmentId],
		references: [treatments.id]
	}),
	user: one(users, {
		fields: [treatmentEvaluations.userId],
		references: [users.id]
	}),
}));

export const treatmentFeedbackRelations = relations(treatmentFeedback, ({one}) => ({
	treatment: one(treatments, {
		fields: [treatmentFeedback.treatmentId],
		references: [treatments.id]
	}),
	user: one(users, {
		fields: [treatmentFeedback.userId],
		references: [users.id]
	}),
}));

export const directorBasicInfoRelations = relations(directorBasicInfo, ({one, many}) => ({
	directorProfile: one(directorProfiles, {
		fields: [directorBasicInfo.directorId],
		references: [directorProfiles.id]
	}),
	directorQuestionnaires: many(directorQuestionnaires),
}));

export const directorQuestionnairesRelations = relations(directorQuestionnaires, ({one}) => ({
	directorProfile: one(directorProfiles, {
		fields: [directorQuestionnaires.directorId],
		references: [directorProfiles.id]
	}),
	directorCreativeStyle: one(directorCreativeStyles, {
		fields: [directorQuestionnaires.creativeStyleId],
		references: [directorCreativeStyles.id]
	}),
	directorProjectPreference: one(directorProjectPreferences, {
		fields: [directorQuestionnaires.projectPreferenceId],
		references: [directorProjectPreferences.id]
	}),
	directorWorkingStyle: one(directorWorkingStyles, {
		fields: [directorQuestionnaires.workingStyleId],
		references: [directorWorkingStyles.id]
	}),
	directorCareerFocus: one(directorCareerFocus, {
		fields: [directorQuestionnaires.careerFocusId],
		references: [directorCareerFocus.id]
	}),
	directorOpenEndedResponse: one(directorOpenEndedResponses, {
		fields: [directorQuestionnaires.openEndedResponseId],
		references: [directorOpenEndedResponses.id]
	}),
	directorBasicInfo: one(directorBasicInfo, {
		fields: [directorQuestionnaires.basicInfoId],
		references: [directorBasicInfo.id]
	}),
}));

export const directorCreativeStylesRelations = relations(directorCreativeStyles, ({one, many}) => ({
	directorQuestionnaires: many(directorQuestionnaires),
	directorProfile: one(directorProfiles, {
		fields: [directorCreativeStyles.directorId],
		references: [directorProfiles.id]
	}),
}));

export const directorCareerFocusRelations = relations(directorCareerFocus, ({one, many}) => ({
	directorQuestionnaires: many(directorQuestionnaires),
	directorProfile: one(directorProfiles, {
		fields: [directorCareerFocus.directorId],
		references: [directorProfiles.id]
	}),
}));

export const directorOpenEndedResponsesRelations = relations(directorOpenEndedResponses, ({one, many}) => ({
	directorQuestionnaires: many(directorQuestionnaires),
	directorProfile: one(directorProfiles, {
		fields: [directorOpenEndedResponses.directorId],
		references: [directorProfiles.id]
	}),
}));

export const directorTagsRelations = relations(directorTags, ({one}) => ({
	directorProfile: one(directorProfiles, {
		fields: [directorTags.directorId],
		references: [directorProfiles.id]
	}),
	tag: one(tags, {
		fields: [directorTags.tagId],
		references: [tags.id]
	}),
}));

export const tagsRelations = relations(tags, ({many}) => ({
	directorTags: many(directorTags),
	projectTags: many(projectTags),
	photographerTags_tagId: many(photographerTags, {
		relationName: "photographerTags_tagId_tags_id"
	}),
	photographerTags_tagId: many(photographerTags, {
		relationName: "photographerTags_tagId_tags_id"
	}),
	editorTags_tagId: many(editorTags, {
		relationName: "editorTags_tagId_tags_id"
	}),
	editorTags_tagId: many(editorTags, {
		relationName: "editorTags_tagId_tags_id"
	}),
	creatorTags_tagId: many(creatorTags, {
		relationName: "creatorTags_tagId_tags_id"
	}),
	creatorTags_tagId: many(creatorTags, {
		relationName: "creatorTags_tagId_tags_id"
	}),
}));

export const projectTagsRelations = relations(projectTags, ({one}) => ({
	project: one(projects, {
		fields: [projectTags.projectId],
		references: [projects.id]
	}),
	tag: one(tags, {
		fields: [projectTags.tagId],
		references: [tags.id]
	}),
}));

export const messagesRelations = relations(messages, ({one}) => ({
	user_fromUserId: one(users, {
		fields: [messages.fromUserId],
		references: [users.id],
		relationName: "messages_fromUserId_users_id"
	}),
	user_toUserId: one(users, {
		fields: [messages.toUserId],
		references: [users.id],
		relationName: "messages_toUserId_users_id"
	}),
	project: one(projects, {
		fields: [messages.projectId],
		references: [projects.id]
	}),
}));

export const teamMembersRelations = relations(teamMembers, ({one}) => ({
	user_userId: one(users, {
		fields: [teamMembers.userId],
		references: [users.id],
		relationName: "teamMembers_userId_users_id"
	}),
	clientProfile: one(clientProfiles, {
		fields: [teamMembers.clientProfileId],
		references: [clientProfiles.id]
	}),
	user_invitedBy: one(users, {
		fields: [teamMembers.invitedBy],
		references: [users.id],
		relationName: "teamMembers_invitedBy_users_id"
	}),
}));

export const clientProfilesRelations = relations(clientProfiles, ({one, many}) => ({
	teamMembers: many(teamMembers),
	projects: many(projects),
	user: one(users, {
		fields: [clientProfiles.userId],
		references: [users.id]
	}),
	company: one(companies, {
		fields: [clientProfiles.companyId],
		references: [companies.id]
	}),
}));

export const directorMusicAnalysisRelations = relations(directorMusicAnalysis, ({one}) => ({
	directorProfile: one(directorProfiles, {
		fields: [directorMusicAnalysis.directorId],
		references: [directorProfiles.id]
	}),
}));

export const musicCompatibilityScoresRelations = relations(musicCompatibilityScores, ({one}) => ({
	directorProfile: one(directorProfiles, {
		fields: [musicCompatibilityScores.directorId],
		references: [directorProfiles.id]
	}),
	project: one(projects, {
		fields: [musicCompatibilityScores.projectId],
		references: [projects.id]
	}),
}));

export const portfolioItemsRelations = relations(portfolioItems, ({one}) => ({
	directorProfile: one(directorProfiles, {
		fields: [portfolioItems.directorId],
		references: [directorProfiles.id]
	}),
}));

export const directorUnavailableDatesRelations = relations(directorUnavailableDates, ({one}) => ({
	directorProfile: one(directorProfiles, {
		fields: [directorUnavailableDates.directorId],
		references: [directorProfiles.id]
	}),
}));

export const companyMembersRelations = relations(companyMembers, ({one}) => ({
	user_userId: one(users, {
		fields: [companyMembers.userId],
		references: [users.id],
		relationName: "companyMembers_userId_users_id"
	}),
	company: one(companies, {
		fields: [companyMembers.companyId],
		references: [companies.id]
	}),
	user_invitedBy: one(users, {
		fields: [companyMembers.invitedBy],
		references: [users.id],
		relationName: "companyMembers_invitedBy_users_id"
	}),
}));

export const companiesRelations = relations(companies, ({one, many}) => ({
	companyMembers: many(companyMembers),
	user: one(users, {
		fields: [companies.createdBy],
		references: [users.id]
	}),
	clientProfiles: many(clientProfiles),
}));

export const curationMetricsRelations = relations(curationMetrics, ({one}) => ({
	project: one(projects, {
		fields: [curationMetrics.projectId],
		references: [projects.id]
	}),
}));

export const directorMusicPreferencesRelations = relations(directorMusicPreferences, ({one}) => ({
	directorProfile: one(directorProfiles, {
		fields: [directorMusicPreferences.directorId],
		references: [directorProfiles.id]
	}),
}));

export const photographerPortfolioItemsRelations = relations(photographerPortfolioItems, ({one}) => ({
	photographerProfile_photographerId: one(photographerProfiles, {
		fields: [photographerPortfolioItems.photographerId],
		references: [photographerProfiles.id],
		relationName: "photographerPortfolioItems_photographerId_photographerProfiles_id"
	}),
	photographerProfile_photographerId: one(photographerProfiles, {
		fields: [photographerPortfolioItems.photographerId],
		references: [photographerProfiles.id],
		relationName: "photographerPortfolioItems_photographerId_photographerProfiles_id"
	}),
}));

export const photographerProfilesRelations = relations(photographerProfiles, ({one, many}) => ({
	photographerPortfolioItems_photographerId: many(photographerPortfolioItems, {
		relationName: "photographerPortfolioItems_photographerId_photographerProfiles_id"
	}),
	photographerPortfolioItems_photographerId: many(photographerPortfolioItems, {
		relationName: "photographerPortfolioItems_photographerId_photographerProfiles_id"
	}),
	photographerTags_photographerId: many(photographerTags, {
		relationName: "photographerTags_photographerId_photographerProfiles_id"
	}),
	photographerTags_photographerId: many(photographerTags, {
		relationName: "photographerTags_photographerId_photographerProfiles_id"
	}),
	photographerQuestionnaireResponses: many(photographerQuestionnaireResponses),
	photographerCreativeStyles_photographerId: many(photographerCreativeStyles, {
		relationName: "photographerCreativeStyles_photographerId_photographerProfiles_id"
	}),
	photographerCreativeStyles_photographerId: many(photographerCreativeStyles, {
		relationName: "photographerCreativeStyles_photographerId_photographerProfiles_id"
	}),
	photographerQuestionnaires_photographerId: many(photographerQuestionnaires, {
		relationName: "photographerQuestionnaires_photographerId_photographerProfiles_id"
	}),
	photographerQuestionnaires_photographerId: many(photographerQuestionnaires, {
		relationName: "photographerQuestionnaires_photographerId_photographerProfiles_id"
	}),
	user_userId: one(users, {
		fields: [photographerProfiles.userId],
		references: [users.id],
		relationName: "photographerProfiles_userId_users_id"
	}),
	user_userId: one(users, {
		fields: [photographerProfiles.userId],
		references: [users.id],
		relationName: "photographerProfiles_userId_users_id"
	}),
	photographerUnavailableDates: many(photographerUnavailableDates),
	photographerProjectMatches: many(photographerProjectMatches),
}));

export const editorPortfolioItemsRelations = relations(editorPortfolioItems, ({one}) => ({
	editorProfile_editorId: one(editorProfiles, {
		fields: [editorPortfolioItems.editorId],
		references: [editorProfiles.id],
		relationName: "editorPortfolioItems_editorId_editorProfiles_id"
	}),
	editorProfile_editorId: one(editorProfiles, {
		fields: [editorPortfolioItems.editorId],
		references: [editorProfiles.id],
		relationName: "editorPortfolioItems_editorId_editorProfiles_id"
	}),
}));

export const editorProfilesRelations = relations(editorProfiles, ({one, many}) => ({
	editorPortfolioItems_editorId: many(editorPortfolioItems, {
		relationName: "editorPortfolioItems_editorId_editorProfiles_id"
	}),
	editorPortfolioItems_editorId: many(editorPortfolioItems, {
		relationName: "editorPortfolioItems_editorId_editorProfiles_id"
	}),
	editorTags_editorId: many(editorTags, {
		relationName: "editorTags_editorId_editorProfiles_id"
	}),
	editorTags_editorId: many(editorTags, {
		relationName: "editorTags_editorId_editorProfiles_id"
	}),
	editorBasicInfos_editorId: many(editorBasicInfo, {
		relationName: "editorBasicInfo_editorId_editorProfiles_id"
	}),
	editorBasicInfos_editorId: many(editorBasicInfo, {
		relationName: "editorBasicInfo_editorId_editorProfiles_id"
	}),
	editorCreativeStyles_editorId: many(editorCreativeStyles, {
		relationName: "editorCreativeStyles_editorId_editorProfiles_id"
	}),
	editorCreativeStyles_editorId: many(editorCreativeStyles, {
		relationName: "editorCreativeStyles_editorId_editorProfiles_id"
	}),
	editorQuestionnaires_editorId: many(editorQuestionnaires, {
		relationName: "editorQuestionnaires_editorId_editorProfiles_id"
	}),
	editorQuestionnaires_editorId: many(editorQuestionnaires, {
		relationName: "editorQuestionnaires_editorId_editorProfiles_id"
	}),
	user_userId: one(users, {
		fields: [editorProfiles.userId],
		references: [users.id],
		relationName: "editorProfiles_userId_users_id"
	}),
	user_userId: one(users, {
		fields: [editorProfiles.userId],
		references: [users.id],
		relationName: "editorProfiles_userId_users_id"
	}),
	editorUnavailableDates: many(editorUnavailableDates),
	editorProjectMatches: many(editorProjectMatches),
}));

export const photographerTagsRelations = relations(photographerTags, ({one}) => ({
	photographerProfile_photographerId: one(photographerProfiles, {
		fields: [photographerTags.photographerId],
		references: [photographerProfiles.id],
		relationName: "photographerTags_photographerId_photographerProfiles_id"
	}),
	tag_tagId: one(tags, {
		fields: [photographerTags.tagId],
		references: [tags.id],
		relationName: "photographerTags_tagId_tags_id"
	}),
	photographerProfile_photographerId: one(photographerProfiles, {
		fields: [photographerTags.photographerId],
		references: [photographerProfiles.id],
		relationName: "photographerTags_photographerId_photographerProfiles_id"
	}),
	tag_tagId: one(tags, {
		fields: [photographerTags.tagId],
		references: [tags.id],
		relationName: "photographerTags_tagId_tags_id"
	}),
}));

export const editorTagsRelations = relations(editorTags, ({one}) => ({
	editorProfile_editorId: one(editorProfiles, {
		fields: [editorTags.editorId],
		references: [editorProfiles.id],
		relationName: "editorTags_editorId_editorProfiles_id"
	}),
	tag_tagId: one(tags, {
		fields: [editorTags.tagId],
		references: [tags.id],
		relationName: "editorTags_tagId_tags_id"
	}),
	editorProfile_editorId: one(editorProfiles, {
		fields: [editorTags.editorId],
		references: [editorProfiles.id],
		relationName: "editorTags_editorId_editorProfiles_id"
	}),
	tag_tagId: one(tags, {
		fields: [editorTags.tagId],
		references: [tags.id],
		relationName: "editorTags_tagId_tags_id"
	}),
}));

export const photographerQuestionnaireResponsesRelations = relations(photographerQuestionnaireResponses, ({one}) => ({
	photographerProfile: one(photographerProfiles, {
		fields: [photographerQuestionnaireResponses.photographerId],
		references: [photographerProfiles.id]
	}),
}));

export const projectRoleRequirementsRelations = relations(projectRoleRequirements, ({one}) => ({
	project_projectId: one(projects, {
		fields: [projectRoleRequirements.projectId],
		references: [projects.id],
		relationName: "projectRoleRequirements_projectId_projects_id"
	}),
	project_projectId: one(projects, {
		fields: [projectRoleRequirements.projectId],
		references: [projects.id],
		relationName: "projectRoleRequirements_projectId_projects_id"
	}),
}));

export const projectDocumentsRelations = relations(projectDocuments, ({one}) => ({
	project: one(projects, {
		fields: [projectDocuments.projectId],
		references: [projects.id]
	}),
	user: one(users, {
		fields: [projectDocuments.uploadedBy],
		references: [users.id]
	}),
}));

export const creatorSocialAccountsRelations = relations(creatorSocialAccounts, ({one}) => ({
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorSocialAccounts.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorSocialAccounts_creatorId_creatorProfiles_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorSocialAccounts.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorSocialAccounts_creatorId_creatorProfiles_id"
	}),
}));

export const creatorProfilesRelations = relations(creatorProfiles, ({one, many}) => ({
	creatorSocialAccounts_creatorId: many(creatorSocialAccounts, {
		relationName: "creatorSocialAccounts_creatorId_creatorProfiles_id"
	}),
	creatorSocialAccounts_creatorId: many(creatorSocialAccounts, {
		relationName: "creatorSocialAccounts_creatorId_creatorProfiles_id"
	}),
	creatorContentPackages_creatorId: many(creatorContentPackages, {
		relationName: "creatorContentPackages_creatorId_creatorProfiles_id"
	}),
	creatorContentPackages_creatorId: many(creatorContentPackages, {
		relationName: "creatorContentPackages_creatorId_creatorProfiles_id"
	}),
	creatorPortfolioItems_creatorId: many(creatorPortfolioItems, {
		relationName: "creatorPortfolioItems_creatorId_creatorProfiles_id"
	}),
	creatorPortfolioItems_creatorId: many(creatorPortfolioItems, {
		relationName: "creatorPortfolioItems_creatorId_creatorProfiles_id"
	}),
	creatorAnalyticsHistories_creatorId: many(creatorAnalyticsHistory, {
		relationName: "creatorAnalyticsHistory_creatorId_creatorProfiles_id"
	}),
	creatorAnalyticsHistories_creatorId: many(creatorAnalyticsHistory, {
		relationName: "creatorAnalyticsHistory_creatorId_creatorProfiles_id"
	}),
	analyticsDashboardWidgets_creatorId: many(analyticsDashboardWidgets, {
		relationName: "analyticsDashboardWidgets_creatorId_creatorProfiles_id"
	}),
	analyticsDashboardWidgets_creatorId: many(analyticsDashboardWidgets, {
		relationName: "analyticsDashboardWidgets_creatorId_creatorProfiles_id"
	}),
	packageAnalytics_creatorId: many(packageAnalytics, {
		relationName: "packageAnalytics_creatorId_creatorProfiles_id"
	}),
	packageAnalytics_creatorId: many(packageAnalytics, {
		relationName: "packageAnalytics_creatorId_creatorProfiles_id"
	}),
	creatorRevenueAnalytics_creatorId: many(creatorRevenueAnalytics, {
		relationName: "creatorRevenueAnalytics_creatorId_creatorProfiles_id"
	}),
	creatorRevenueAnalytics_creatorId: many(creatorRevenueAnalytics, {
		relationName: "creatorRevenueAnalytics_creatorId_creatorProfiles_id"
	}),
	creatorPerformanceBenchmarks_creatorId: many(creatorPerformanceBenchmarks, {
		relationName: "creatorPerformanceBenchmarks_creatorId_creatorProfiles_id"
	}),
	creatorPerformanceBenchmarks_creatorId: many(creatorPerformanceBenchmarks, {
		relationName: "creatorPerformanceBenchmarks_creatorId_creatorProfiles_id"
	}),
	creatorCreativeStyles_creatorId: many(creatorCreativeStyles, {
		relationName: "creatorCreativeStyles_creatorId_creatorProfiles_id"
	}),
	creatorCreativeStyles_creatorId: many(creatorCreativeStyles, {
		relationName: "creatorCreativeStyles_creatorId_creatorProfiles_id"
	}),
	creatorBasicInfos_creatorId: many(creatorBasicInfo, {
		relationName: "creatorBasicInfo_creatorId_creatorProfiles_id"
	}),
	creatorBasicInfos_creatorId: many(creatorBasicInfo, {
		relationName: "creatorBasicInfo_creatorId_creatorProfiles_id"
	}),
	creatorProfessionalLinks_creatorId: many(creatorProfessionalLinks, {
		relationName: "creatorProfessionalLinks_creatorId_creatorProfiles_id"
	}),
	creatorProfessionalLinks_creatorId: many(creatorProfessionalLinks, {
		relationName: "creatorProfessionalLinks_creatorId_creatorProfiles_id"
	}),
	creatorProjectPreferences_creatorId: many(creatorProjectPreferences, {
		relationName: "creatorProjectPreferences_creatorId_creatorProfiles_id"
	}),
	creatorProjectPreferences_creatorId: many(creatorProjectPreferences, {
		relationName: "creatorProjectPreferences_creatorId_creatorProfiles_id"
	}),
	creatorWorkingStyles_creatorId: many(creatorWorkingStyles, {
		relationName: "creatorWorkingStyles_creatorId_creatorProfiles_id"
	}),
	creatorWorkingStyles_creatorId: many(creatorWorkingStyles, {
		relationName: "creatorWorkingStyles_creatorId_creatorProfiles_id"
	}),
	creatorQuestionnaires_creatorId: many(creatorQuestionnaires, {
		relationName: "creatorQuestionnaires_creatorId_creatorProfiles_id"
	}),
	creatorQuestionnaires_creatorId: many(creatorQuestionnaires, {
		relationName: "creatorQuestionnaires_creatorId_creatorProfiles_id"
	}),
	creatorCareerFoci_creatorId: many(creatorCareerFocus, {
		relationName: "creatorCareerFocus_creatorId_creatorProfiles_id"
	}),
	creatorCareerFoci_creatorId: many(creatorCareerFocus, {
		relationName: "creatorCareerFocus_creatorId_creatorProfiles_id"
	}),
	creatorOpenEndedResponses_creatorId: many(creatorOpenEndedResponses, {
		relationName: "creatorOpenEndedResponses_creatorId_creatorProfiles_id"
	}),
	creatorOpenEndedResponses_creatorId: many(creatorOpenEndedResponses, {
		relationName: "creatorOpenEndedResponses_creatorId_creatorProfiles_id"
	}),
	user_userId: one(users, {
		fields: [creatorProfiles.userId],
		references: [users.id],
		relationName: "creatorProfiles_userId_users_id"
	}),
	user_userId: one(users, {
		fields: [creatorProfiles.userId],
		references: [users.id],
		relationName: "creatorProfiles_userId_users_id"
	}),
	creatorTags_creatorId: many(creatorTags, {
		relationName: "creatorTags_creatorId_creatorProfiles_id"
	}),
	creatorTags_creatorId: many(creatorTags, {
		relationName: "creatorTags_creatorId_creatorProfiles_id"
	}),
	creatorProjectMatches_creatorId: many(creatorProjectMatches, {
		relationName: "creatorProjectMatches_creatorId_creatorProfiles_id"
	}),
	creatorProjectMatches_creatorId: many(creatorProjectMatches, {
		relationName: "creatorProjectMatches_creatorId_creatorProfiles_id"
	}),
}));

export const creatorContentPackagesRelations = relations(creatorContentPackages, ({one, many}) => ({
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorContentPackages.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorContentPackages_creatorId_creatorProfiles_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorContentPackages.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorContentPackages_creatorId_creatorProfiles_id"
	}),
	packageAnalytics_packageId: many(packageAnalytics, {
		relationName: "packageAnalytics_packageId_creatorContentPackages_id"
	}),
	packageAnalytics_packageId: many(packageAnalytics, {
		relationName: "packageAnalytics_packageId_creatorContentPackages_id"
	}),
}));

export const creatorPortfolioItemsRelations = relations(creatorPortfolioItems, ({one}) => ({
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorPortfolioItems.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorPortfolioItems_creatorId_creatorProfiles_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorPortfolioItems.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorPortfolioItems_creatorId_creatorProfiles_id"
	}),
}));

export const creatorAnalyticsHistoryRelations = relations(creatorAnalyticsHistory, ({one}) => ({
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorAnalyticsHistory.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorAnalyticsHistory_creatorId_creatorProfiles_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorAnalyticsHistory.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorAnalyticsHistory_creatorId_creatorProfiles_id"
	}),
}));

export const analyticsDashboardWidgetsRelations = relations(analyticsDashboardWidgets, ({one}) => ({
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [analyticsDashboardWidgets.creatorId],
		references: [creatorProfiles.id],
		relationName: "analyticsDashboardWidgets_creatorId_creatorProfiles_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [analyticsDashboardWidgets.creatorId],
		references: [creatorProfiles.id],
		relationName: "analyticsDashboardWidgets_creatorId_creatorProfiles_id"
	}),
}));

export const packageAnalyticsRelations = relations(packageAnalytics, ({one}) => ({
	creatorContentPackage_packageId: one(creatorContentPackages, {
		fields: [packageAnalytics.packageId],
		references: [creatorContentPackages.id],
		relationName: "packageAnalytics_packageId_creatorContentPackages_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [packageAnalytics.creatorId],
		references: [creatorProfiles.id],
		relationName: "packageAnalytics_creatorId_creatorProfiles_id"
	}),
	creatorContentPackage_packageId: one(creatorContentPackages, {
		fields: [packageAnalytics.packageId],
		references: [creatorContentPackages.id],
		relationName: "packageAnalytics_packageId_creatorContentPackages_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [packageAnalytics.creatorId],
		references: [creatorProfiles.id],
		relationName: "packageAnalytics_creatorId_creatorProfiles_id"
	}),
}));

export const creatorRevenueAnalyticsRelations = relations(creatorRevenueAnalytics, ({one}) => ({
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorRevenueAnalytics.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorRevenueAnalytics_creatorId_creatorProfiles_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorRevenueAnalytics.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorRevenueAnalytics_creatorId_creatorProfiles_id"
	}),
}));

export const creatorPerformanceBenchmarksRelations = relations(creatorPerformanceBenchmarks, ({one}) => ({
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorPerformanceBenchmarks.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorPerformanceBenchmarks_creatorId_creatorProfiles_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorPerformanceBenchmarks.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorPerformanceBenchmarks_creatorId_creatorProfiles_id"
	}),
}));

export const userProfilesRelations = relations(userProfiles, ({one}) => ({
	user_userId: one(users, {
		fields: [userProfiles.userId],
		references: [users.id],
		relationName: "userProfiles_userId_users_id"
	}),
	user_userId: one(users, {
		fields: [userProfiles.userId],
		references: [users.id],
		relationName: "userProfiles_userId_users_id"
	}),
}));

export const userAvailabilityRelations = relations(userAvailability, ({one}) => ({
	user_userId: one(users, {
		fields: [userAvailability.userId],
		references: [users.id],
		relationName: "userAvailability_userId_users_id"
	}),
	user_userId: one(users, {
		fields: [userAvailability.userId],
		references: [users.id],
		relationName: "userAvailability_userId_users_id"
	}),
}));

export const userIntegrationsRelations = relations(userIntegrations, ({one}) => ({
	user_userId: one(users, {
		fields: [userIntegrations.userId],
		references: [users.id],
		relationName: "userIntegrations_userId_users_id"
	}),
	user_userId: one(users, {
		fields: [userIntegrations.userId],
		references: [users.id],
		relationName: "userIntegrations_userId_users_id"
	}),
}));

export const creatorCreativeStylesRelations = relations(creatorCreativeStyles, ({one}) => ({
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorCreativeStyles.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorCreativeStyles_creatorId_creatorProfiles_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorCreativeStyles.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorCreativeStyles_creatorId_creatorProfiles_id"
	}),
}));

export const creatorBasicInfoRelations = relations(creatorBasicInfo, ({one}) => ({
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorBasicInfo.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorBasicInfo_creatorId_creatorProfiles_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorBasicInfo.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorBasicInfo_creatorId_creatorProfiles_id"
	}),
}));

export const creatorProfessionalLinksRelations = relations(creatorProfessionalLinks, ({one}) => ({
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorProfessionalLinks.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorProfessionalLinks_creatorId_creatorProfiles_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorProfessionalLinks.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorProfessionalLinks_creatorId_creatorProfiles_id"
	}),
}));

export const creatorProjectPreferencesRelations = relations(creatorProjectPreferences, ({one}) => ({
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorProjectPreferences.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorProjectPreferences_creatorId_creatorProfiles_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorProjectPreferences.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorProjectPreferences_creatorId_creatorProfiles_id"
	}),
}));

export const creatorWorkingStylesRelations = relations(creatorWorkingStyles, ({one}) => ({
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorWorkingStyles.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorWorkingStyles_creatorId_creatorProfiles_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorWorkingStyles.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorWorkingStyles_creatorId_creatorProfiles_id"
	}),
}));

export const creatorQuestionnairesRelations = relations(creatorQuestionnaires, ({one}) => ({
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorQuestionnaires.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorQuestionnaires_creatorId_creatorProfiles_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorQuestionnaires.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorQuestionnaires_creatorId_creatorProfiles_id"
	}),
}));

export const creatorCareerFocusRelations = relations(creatorCareerFocus, ({one}) => ({
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorCareerFocus.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorCareerFocus_creatorId_creatorProfiles_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorCareerFocus.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorCareerFocus_creatorId_creatorProfiles_id"
	}),
}));

export const creatorOpenEndedResponsesRelations = relations(creatorOpenEndedResponses, ({one}) => ({
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorOpenEndedResponses.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorOpenEndedResponses_creatorId_creatorProfiles_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorOpenEndedResponses.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorOpenEndedResponses_creatorId_creatorProfiles_id"
	}),
}));

export const editorBasicInfoRelations = relations(editorBasicInfo, ({one}) => ({
	editorProfile_editorId: one(editorProfiles, {
		fields: [editorBasicInfo.editorId],
		references: [editorProfiles.id],
		relationName: "editorBasicInfo_editorId_editorProfiles_id"
	}),
	editorProfile_editorId: one(editorProfiles, {
		fields: [editorBasicInfo.editorId],
		references: [editorProfiles.id],
		relationName: "editorBasicInfo_editorId_editorProfiles_id"
	}),
}));

export const editorCreativeStylesRelations = relations(editorCreativeStyles, ({one}) => ({
	editorProfile_editorId: one(editorProfiles, {
		fields: [editorCreativeStyles.editorId],
		references: [editorProfiles.id],
		relationName: "editorCreativeStyles_editorId_editorProfiles_id"
	}),
	editorProfile_editorId: one(editorProfiles, {
		fields: [editorCreativeStyles.editorId],
		references: [editorProfiles.id],
		relationName: "editorCreativeStyles_editorId_editorProfiles_id"
	}),
}));

export const photographerCreativeStylesRelations = relations(photographerCreativeStyles, ({one}) => ({
	photographerProfile_photographerId: one(photographerProfiles, {
		fields: [photographerCreativeStyles.photographerId],
		references: [photographerProfiles.id],
		relationName: "photographerCreativeStyles_photographerId_photographerProfiles_id"
	}),
	photographerProfile_photographerId: one(photographerProfiles, {
		fields: [photographerCreativeStyles.photographerId],
		references: [photographerProfiles.id],
		relationName: "photographerCreativeStyles_photographerId_photographerProfiles_id"
	}),
}));

export const photographerQuestionnairesRelations = relations(photographerQuestionnaires, ({one}) => ({
	photographerProfile_photographerId: one(photographerProfiles, {
		fields: [photographerQuestionnaires.photographerId],
		references: [photographerProfiles.id],
		relationName: "photographerQuestionnaires_photographerId_photographerProfiles_id"
	}),
	photographerProfile_photographerId: one(photographerProfiles, {
		fields: [photographerQuestionnaires.photographerId],
		references: [photographerProfiles.id],
		relationName: "photographerQuestionnaires_photographerId_photographerProfiles_id"
	}),
}));

export const editorQuestionnairesRelations = relations(editorQuestionnaires, ({one}) => ({
	editorProfile_editorId: one(editorProfiles, {
		fields: [editorQuestionnaires.editorId],
		references: [editorProfiles.id],
		relationName: "editorQuestionnaires_editorId_editorProfiles_id"
	}),
	editorProfile_editorId: one(editorProfiles, {
		fields: [editorQuestionnaires.editorId],
		references: [editorProfiles.id],
		relationName: "editorQuestionnaires_editorId_editorProfiles_id"
	}),
}));

export const creativeAvailabilityChecksRelations = relations(creativeAvailabilityChecks, ({one}) => ({
	project_projectId: one(projects, {
		fields: [creativeAvailabilityChecks.projectId],
		references: [projects.id],
		relationName: "creativeAvailabilityChecks_projectId_projects_id"
	}),
	user_userId: one(users, {
		fields: [creativeAvailabilityChecks.userId],
		references: [users.id],
		relationName: "creativeAvailabilityChecks_userId_users_id"
	}),
	project_projectId: one(projects, {
		fields: [creativeAvailabilityChecks.projectId],
		references: [projects.id],
		relationName: "creativeAvailabilityChecks_projectId_projects_id"
	}),
	user_userId: one(users, {
		fields: [creativeAvailabilityChecks.userId],
		references: [users.id],
		relationName: "creativeAvailabilityChecks_userId_users_id"
	}),
}));

export const notificationQueueRelations = relations(notificationQueue, ({one, many}) => ({
	user_userId: one(users, {
		fields: [notificationQueue.userId],
		references: [users.id],
		relationName: "notificationQueue_userId_users_id"
	}),
	notificationTemplate_templateId: one(notificationTemplates, {
		fields: [notificationQueue.templateId],
		references: [notificationTemplates.id],
		relationName: "notificationQueue_templateId_notificationTemplates_id"
	}),
	user_userId: one(users, {
		fields: [notificationQueue.userId],
		references: [users.id],
		relationName: "notificationQueue_userId_users_id"
	}),
	notificationTemplate_templateId: one(notificationTemplates, {
		fields: [notificationQueue.templateId],
		references: [notificationTemplates.id],
		relationName: "notificationQueue_templateId_notificationTemplates_id"
	}),
	notificationHistories_queueId: many(notificationHistory, {
		relationName: "notificationHistory_queueId_notificationQueue_id"
	}),
	notificationHistories_queueId: many(notificationHistory, {
		relationName: "notificationHistory_queueId_notificationQueue_id"
	}),
}));

export const notificationTemplatesRelations = relations(notificationTemplates, ({many}) => ({
	notificationQueues_templateId: many(notificationQueue, {
		relationName: "notificationQueue_templateId_notificationTemplates_id"
	}),
	notificationQueues_templateId: many(notificationQueue, {
		relationName: "notificationQueue_templateId_notificationTemplates_id"
	}),
}));

export const notificationHistoryRelations = relations(notificationHistory, ({one}) => ({
	user_userId: one(users, {
		fields: [notificationHistory.userId],
		references: [users.id],
		relationName: "notificationHistory_userId_users_id"
	}),
	notificationQueue_queueId: one(notificationQueue, {
		fields: [notificationHistory.queueId],
		references: [notificationQueue.id],
		relationName: "notificationHistory_queueId_notificationQueue_id"
	}),
	user_userId: one(users, {
		fields: [notificationHistory.userId],
		references: [users.id],
		relationName: "notificationHistory_userId_users_id"
	}),
	notificationQueue_queueId: one(notificationQueue, {
		fields: [notificationHistory.queueId],
		references: [notificationQueue.id],
		relationName: "notificationHistory_queueId_notificationQueue_id"
	}),
}));

export const onesignalPlayersRelations = relations(onesignalPlayers, ({one}) => ({
	user_userId: one(users, {
		fields: [onesignalPlayers.userId],
		references: [users.id],
		relationName: "onesignalPlayers_userId_users_id"
	}),
	user_userId: one(users, {
		fields: [onesignalPlayers.userId],
		references: [users.id],
		relationName: "onesignalPlayers_userId_users_id"
	}),
}));

export const creatorTagsRelations = relations(creatorTags, ({one}) => ({
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorTags.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorTags_creatorId_creatorProfiles_id"
	}),
	tag_tagId: one(tags, {
		fields: [creatorTags.tagId],
		references: [tags.id],
		relationName: "creatorTags_tagId_tags_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorTags.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorTags_creatorId_creatorProfiles_id"
	}),
	tag_tagId: one(tags, {
		fields: [creatorTags.tagId],
		references: [tags.id],
		relationName: "creatorTags_tagId_tags_id"
	}),
}));

export const aiMatchingConfigurationsRelations = relations(aiMatchingConfigurations, ({one}) => ({
	project_projectId: one(projects, {
		fields: [aiMatchingConfigurations.projectId],
		references: [projects.id],
		relationName: "aiMatchingConfigurations_projectId_projects_id"
	}),
	user_createdBy: one(users, {
		fields: [aiMatchingConfigurations.createdBy],
		references: [users.id],
		relationName: "aiMatchingConfigurations_createdBy_users_id"
	}),
	project_projectId: one(projects, {
		fields: [aiMatchingConfigurations.projectId],
		references: [projects.id],
		relationName: "aiMatchingConfigurations_projectId_projects_id"
	}),
	user_createdBy: one(users, {
		fields: [aiMatchingConfigurations.createdBy],
		references: [users.id],
		relationName: "aiMatchingConfigurations_createdBy_users_id"
	}),
}));

export const availabilityChecksRelations = relations(availabilityChecks, ({one}) => ({
	project_projectId: one(projects, {
		fields: [availabilityChecks.projectId],
		references: [projects.id],
		relationName: "availabilityChecks_projectId_projects_id"
	}),
	directorProfile_directorId: one(directorProfiles, {
		fields: [availabilityChecks.directorId],
		references: [directorProfiles.id],
		relationName: "availabilityChecks_directorId_directorProfiles_id"
	}),
	project_projectId: one(projects, {
		fields: [availabilityChecks.projectId],
		references: [projects.id],
		relationName: "availabilityChecks_projectId_projects_id"
	}),
	directorProfile_directorId: one(directorProfiles, {
		fields: [availabilityChecks.directorId],
		references: [directorProfiles.id],
		relationName: "availabilityChecks_directorId_directorProfiles_id"
	}),
}));

export const signatureRequestsRelations = relations(signatureRequests, ({one}) => ({
	user: one(users, {
		fields: [signatureRequests.userId],
		references: [users.id]
	}),
}));

export const directorProjectInterestsRelations = relations(directorProjectInterests, ({one}) => ({
	project: one(projects, {
		fields: [directorProjectInterests.projectId],
		references: [projects.id]
	}),
	directorProfile: one(directorProfiles, {
		fields: [directorProjectInterests.directorId],
		references: [directorProfiles.id]
	}),
}));

export const reelFeedbackRelations = relations(reelFeedback, ({one}) => ({
	directorProfile: one(directorProfiles, {
		fields: [reelFeedback.directorProfileId],
		references: [directorProfiles.id]
	}),
	user: one(users, {
		fields: [reelFeedback.userId],
		references: [users.id]
	}),
	project: one(projects, {
		fields: [reelFeedback.projectId],
		references: [projects.id]
	}),
}));

export const photographerUnavailableDatesRelations = relations(photographerUnavailableDates, ({one}) => ({
	photographerProfile: one(photographerProfiles, {
		fields: [photographerUnavailableDates.photographerId],
		references: [photographerProfiles.id]
	}),
}));

export const editorUnavailableDatesRelations = relations(editorUnavailableDates, ({one}) => ({
	editorProfile: one(editorProfiles, {
		fields: [editorUnavailableDates.editorId],
		references: [editorProfiles.id]
	}),
}));

export const projectMetricsRelations = relations(projectMetrics, ({one}) => ({
	project: one(projects, {
		fields: [projectMetrics.projectId],
		references: [projects.id]
	}),
}));

export const notificationPreferencesRelations = relations(notificationPreferences, ({one}) => ({
	user_userId: one(users, {
		fields: [notificationPreferences.userId],
		references: [users.id],
		relationName: "notificationPreferences_userId_users_id"
	}),
	user_userId: one(users, {
		fields: [notificationPreferences.userId],
		references: [users.id],
		relationName: "notificationPreferences_userId_users_id"
	}),
}));

export const projectMusicReferencesRelations = relations(projectMusicReferences, ({one}) => ({
	project: one(projects, {
		fields: [projectMusicReferences.projectId],
		references: [projects.id]
	}),
}));

export const creatorProjectMatchesRelations = relations(creatorProjectMatches, ({one}) => ({
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorProjectMatches.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorProjectMatches_creatorId_creatorProfiles_id"
	}),
	project_projectId: one(projects, {
		fields: [creatorProjectMatches.projectId],
		references: [projects.id],
		relationName: "creatorProjectMatches_projectId_projects_id"
	}),
	creatorProfile_creatorId: one(creatorProfiles, {
		fields: [creatorProjectMatches.creatorId],
		references: [creatorProfiles.id],
		relationName: "creatorProjectMatches_creatorId_creatorProfiles_id"
	}),
	project_projectId: one(projects, {
		fields: [creatorProjectMatches.projectId],
		references: [projects.id],
		relationName: "creatorProjectMatches_projectId_projects_id"
	}),
}));

export const workflowPhasesRelations = relations(workflowPhases, ({one}) => ({
	project: one(projects, {
		fields: [workflowPhases.projectId],
		references: [projects.id]
	}),
	user: one(users, {
		fields: [workflowPhases.assignedTo],
		references: [users.id]
	}),
}));

export const processNotificationsRelations = relations(processNotifications, ({one}) => ({
	project: one(projects, {
		fields: [processNotifications.projectId],
		references: [projects.id]
	}),
	user: one(users, {
		fields: [processNotifications.recipientId],
		references: [users.id]
	}),
}));

export const talentInterestsRelations = relations(talentInterests, ({one}) => ({
	project: one(projects, {
		fields: [talentInterests.projectId],
		references: [projects.id]
	}),
	user: one(users, {
		fields: [talentInterests.talentId],
		references: [users.id]
	}),
}));

export const clientSelectionsRelations = relations(clientSelections, ({one}) => ({
	project: one(projects, {
		fields: [clientSelections.projectId],
		references: [projects.id]
	}),
	user: one(users, {
		fields: [clientSelections.talentId],
		references: [users.id]
	}),
}));

export const processMetricsRelations = relations(processMetrics, ({one}) => ({
	project: one(projects, {
		fields: [processMetrics.projectId],
		references: [projects.id]
	}),
}));

export const availabilityCheckAnalyticsRelations = relations(availabilityCheckAnalytics, ({one}) => ({
	project: one(projects, {
		fields: [availabilityCheckAnalytics.projectId],
		references: [projects.id]
	}),
}));

export const aiExtractionAnalyticsRelations = relations(aiExtractionAnalytics, ({one}) => ({
	project: one(projects, {
		fields: [aiExtractionAnalytics.projectId],
		references: [projects.id]
	}),
}));

export const adminActionLogsRelations = relations(adminActionLogs, ({one}) => ({
	user: one(users, {
		fields: [adminActionLogs.userId],
		references: [users.id]
	}),
	project: one(projects, {
		fields: [adminActionLogs.projectId],
		references: [projects.id]
	}),
}));

export const photographerProjectMatchesRelations = relations(photographerProjectMatches, ({one}) => ({
	photographerProfile: one(photographerProfiles, {
		fields: [photographerProjectMatches.photographerId],
		references: [photographerProfiles.id]
	}),
	project: one(projects, {
		fields: [photographerProjectMatches.projectId],
		references: [projects.id]
	}),
}));

export const editorProjectMatchesRelations = relations(editorProjectMatches, ({one}) => ({
	editorProfile: one(editorProfiles, {
		fields: [editorProjectMatches.editorId],
		references: [editorProfiles.id]
	}),
	project: one(projects, {
		fields: [editorProjectMatches.projectId],
		references: [projects.id]
	}),
}));