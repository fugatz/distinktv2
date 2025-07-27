import { pgTable, foreignKey, serial, integer, jsonb, text, timestamp, index, numeric, real, boolean, varchar, unique, date, uniqueIndex, check, doublePrecision, interval } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const directorProjectPreferences = pgTable("director_project_preferences", {
	id: serial().primaryKey().notNull(),
	directorId: integer("director_id").notNull(),
	projectTypeRankings: jsonb("project_type_rankings").notNull(),
	projectTypesAvoid: jsonb("project_types_avoid").notNull(),
	productionScenarios: jsonb("production_scenarios").notNull(),
}, (table) => {
	return {
		directorProjectPreferencesDirectorIdDirectorProfilesIdF: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "director_project_preferences_director_id_director_profiles_id_f"
		}),
	}
});

export const directorWorkingStyles = pgTable("director_working_styles", {
	id: serial().primaryKey().notNull(),
	directorId: integer("director_id").notNull(),
	directingStyle: text("directing_style").notNull(),
	talentApproach: text("talent_approach").notNull(),
	clientCollaboration: text("client_collaboration").notNull(),
}, (table) => {
	return {
		directorWorkingStylesDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "director_working_styles_director_id_director_profiles_id_fk"
		}),
	}
});

export const curationNotes = pgTable("curation_notes", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	directorId: integer("director_id"),
	note: text().notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	curatorId: integer("curator_id").notNull(),
	curatorName: text("curator_name").notNull(),
}, (table) => {
	return {
		curationNotesProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "curation_notes_project_id_projects_id_fk"
		}),
		curationNotesDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "curation_notes_director_id_director_profiles_id_fk"
		}),
		curationNotesCuratorIdUsersIdFk: foreignKey({
			columns: [table.curatorId],
			foreignColumns: [users.id],
			name: "curation_notes_curator_id_users_id_fk"
		}),
	}
});

export const directorCurationStatus = pgTable("director_curation_status", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	directorId: integer("director_id").notNull(),
	directorName: text("director_name").notNull(),
	status: text().notNull(),
	reason: text().notNull(),
	curatorId: integer("curator_id").notNull(),
	curatedAt: timestamp("curated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		directorCurationStatusProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "director_curation_status_project_id_projects_id_fk"
		}),
		directorCurationStatusDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "director_curation_status_director_id_director_profiles_id_fk"
		}),
		directorCurationStatusCuratorIdUsersIdFk: foreignKey({
			columns: [table.curatorId],
			foreignColumns: [users.id],
			name: "director_curation_status_curator_id_users_id_fk"
		}),
	}
});

export const directorAvailability = pgTable("director_availability", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	directorId: integer("director_id").notNull(),
	status: text().default('pending').notNull(),
	responseDate: timestamp("response_date", { mode: 'string' }),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	notes: text(),
}, (table) => {
	return {
		directorAvailabilityProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "director_availability_project_id_projects_id_fk"
		}),
		directorAvailabilityDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "director_availability_director_id_director_profiles_id_fk"
		}),
	}
});

export const aiMatchingResults = pgTable("ai_matching_results", {
	id: serial().primaryKey().notNull(),
	configurationId: integer("configuration_id").notNull(),
	projectId: integer("project_id").notNull(),
	directorId: integer("director_id").notNull(),
	batchNumber: integer("batch_number").notNull(),
	matchScore: numeric("match_score", { precision: 3, scale:  2 }).notNull(),
	confidenceLevel: text("confidence_level").notNull(),
	reasoning: text(),
	matchFactors: jsonb("match_factors"),
	processingTimeMs: integer("processing_time_ms"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		idxAiMatchingResultsConfiguration: index("idx_ai_matching_results_configuration").using("btree", table.configurationId.asc().nullsLast().op("int4_ops")),
		idxAiMatchingResultsMatchScore: index("idx_ai_matching_results_match_score").using("btree", table.matchScore.asc().nullsLast().op("numeric_ops")),
		idxAiMatchingResultsProjectDirector: index("idx_ai_matching_results_project_director").using("btree", table.projectId.asc().nullsLast().op("int4_ops"), table.directorId.asc().nullsLast().op("int4_ops")),
		aiMatchingResultsProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "ai_matching_results_project_id_projects_id_fk"
		}),
		aiMatchingResultsDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "ai_matching_results_director_id_director_profiles_id_fk"
		}),
	}
});

export const matchingAnalytics = pgTable("matching_analytics", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id"),
	directorId: integer("director_id"),
	compatibilityScore: real("compatibility_score").notNull(),
	matchingFactors: jsonb("matching_factors"),
	selectedForShortlist: boolean("selected_for_shortlist").default(false),
	clientFeedback: text("client_feedback"),
	directorResponse: text("director_response"),
	finalOutcome: text("final_outcome"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		matchingAnalyticsProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "matching_analytics_project_id_projects_id_fk"
		}),
		matchingAnalyticsDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "matching_analytics_director_id_director_profiles_id_fk"
		}),
	}
});

export const directorProjectMatches = pgTable("director_project_matches", {
	id: serial().primaryKey().notNull(),
	directorId: integer("director_id").notNull(),
	projectId: integer("project_id").notNull(),
	matchScore: numeric("match_score", { precision: 5, scale:  2 }).notNull(),
	matchReason: text("match_reason"),
	aiAnalysis: jsonb("ai_analysis"),
	matchStatus: text("match_status").default('pending'),
	directorResponse: text("director_response"),
	clientResponse: text("client_response"),
	initialContactSent: boolean("initial_contact_sent").default(false),
	directorViewed: boolean("director_viewed").default(false),
	directorResponseDate: timestamp("director_response_date", { mode: 'string' }),
	clientViewedDirector: boolean("client_viewed_director").default(false),
	proposalSent: boolean("proposal_sent").default(false),
	proposalAccepted: boolean("proposal_accepted").default(false),
	negotiationNotes: text("negotiation_notes"),
	agreedRate: integer("agreed_rate"),
	predictedDeliverables: jsonb("predicted_deliverables"),
	riskFactors: text("risk_factors").array(),
	matchedAt: timestamp("matched_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		idxDirectorMatchesStatus: index("idx_director_matches_status").using("btree", table.directorId.asc().nullsLast().op("int4_ops"), table.matchStatus.asc().nullsLast().op("text_ops")),
		idxDirectorProjectMatchesScore: index("idx_director_project_matches_score").using("btree", table.projectId.asc().nullsLast().op("numeric_ops"), table.matchScore.asc().nullsLast().op("numeric_ops")),
		idxDirectorProjectUnique: index("idx_director_project_unique").using("btree", table.directorId.asc().nullsLast().op("int4_ops"), table.projectId.asc().nullsLast().op("int4_ops")),
		directorProjectMatchesDirectorIdFkey: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "director_project_matches_director_id_fkey"
		}).onDelete("cascade"),
		directorProjectMatchesProjectIdFkey: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "director_project_matches_project_id_fkey"
		}).onDelete("cascade"),
	}
});

export const treatments = pgTable("treatments", {
	id: serial().primaryKey().notNull(),
	shortlistId: integer("shortlist_id").notNull(),
	content: text().notNull(),
	attachments: jsonb(),
	status: text().default('submitted').notNull(),
	feedback: text(),
	submittedAt: timestamp("submitted_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
	reviewedByClient: boolean("reviewed_by_client").default(false),
	reviewDate: timestamp("review_date", { mode: 'string' }),
	clientNotes: text("client_notes"),
}, (table) => {
	return {
		treatmentsShortlistIdShortlistsIdFk: foreignKey({
			columns: [table.shortlistId],
			foreignColumns: [shortlists.id],
			name: "treatments_shortlist_id_shortlists_id_fk"
		}),
	}
});

export const treatmentEvaluations = pgTable("treatment_evaluations", {
	id: serial().primaryKey().notNull(),
	treatmentId: integer("treatment_id").notNull(),
	userId: integer("user_id").notNull(),
	creativeScore: integer("creative_score"),
	feasibilityScore: integer("feasibility_score"),
	alignmentScore: integer("alignment_score"),
	overallScore: integer("overall_score"),
	comments: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		treatmentEvaluationsTreatmentIdTreatmentsIdFk: foreignKey({
			columns: [table.treatmentId],
			foreignColumns: [treatments.id],
			name: "treatment_evaluations_treatment_id_treatments_id_fk"
		}),
		treatmentEvaluationsUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "treatment_evaluations_user_id_users_id_fk"
		}),
	}
});

export const treatmentFeedback = pgTable("treatment_feedback", {
	id: serial().primaryKey().notNull(),
	treatmentId: integer("treatment_id").notNull(),
	userId: integer("user_id").notNull(),
	feedbackType: text("feedback_type").notNull(),
	notes: text(),
	timestamp: timestamp({ mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		treatmentFeedbackTreatmentIdTreatmentsIdFk: foreignKey({
			columns: [table.treatmentId],
			foreignColumns: [treatments.id],
			name: "treatment_feedback_treatment_id_treatments_id_fk"
		}),
		treatmentFeedbackUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "treatment_feedback_user_id_users_id_fk"
		}),
	}
});

export const directorBasicInfo = pgTable("director_basic_info", {
	id: serial().primaryKey().notNull(),
	directorId: integer("director_id").notNull(),
	fullName: varchar("full_name", { length: 255 }),
	email: varchar({ length: 255 }),
	phone: varchar({ length: 50 }),
	city: varchar({ length: 100 }),
	country: varchar({ length: 100 }),
	profilePhoto: text("profile_photo"),
	eligibleUs: varchar("eligible_us", { length: 10 }),
	eligibilityDetails: text("eligibility_details"),
	yearsExperience: varchar("years_experience", { length: 20 }),
	currentlyRepresented: varchar("currently_represented", { length: 10 }),
	representationDetails: text("representation_details"),
	unionAffiliations: text("union_affiliations"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		directorBasicInfoDirectorIdFkey: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "director_basic_info_director_id_fkey"
		}),
	}
});

export const directorQuestionnaires = pgTable("director_questionnaires", {
	id: serial().primaryKey().notNull(),
	directorId: integer("director_id").notNull(),
	creativeStyleId: integer("creative_style_id"),
	projectPreferenceId: integer("project_preference_id"),
	workingStyleId: integer("working_style_id"),
	careerFocusId: integer("career_focus_id"),
	openEndedResponseId: integer("open_ended_response_id"),
	completedAt: timestamp("completed_at", { mode: 'string' }),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
	completionPercentage: integer("completion_percentage").default(0),
	embeddings: jsonb(),
	basicInfoId: integer("basic_info_id"),
	professionalLinksData: jsonb("professional_links_data"),
	projectPreferencesData: jsonb("project_preferences_data"),
	workingStyleData: jsonb("working_style_data"),
	careerFocusData: jsonb("career_focus_data"),
	availabilityData: jsonb("availability_data"),
	openEndedData: jsonb("open_ended_data"),
}, (table) => {
	return {
		directorQuestionnairesDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "director_questionnaires_director_id_director_profiles_id_fk"
		}),
		directorQuestionnairesCreativeStyleIdDirectorCreativeSty: foreignKey({
			columns: [table.creativeStyleId],
			foreignColumns: [directorCreativeStyles.id],
			name: "director_questionnaires_creative_style_id_director_creative_sty"
		}),
		directorQuestionnairesProjectPreferenceIdDirectorProject: foreignKey({
			columns: [table.projectPreferenceId],
			foreignColumns: [directorProjectPreferences.id],
			name: "director_questionnaires_project_preference_id_director_project_"
		}),
		directorQuestionnairesWorkingStyleIdDirectorWorkingStyle: foreignKey({
			columns: [table.workingStyleId],
			foreignColumns: [directorWorkingStyles.id],
			name: "director_questionnaires_working_style_id_director_working_style"
		}),
		directorQuestionnairesCareerFocusIdDirectorCareerFocusI: foreignKey({
			columns: [table.careerFocusId],
			foreignColumns: [directorCareerFocus.id],
			name: "director_questionnaires_career_focus_id_director_career_focus_i"
		}),
		directorQuestionnairesOpenEndedResponseIdDirectorOpenEn: foreignKey({
			columns: [table.openEndedResponseId],
			foreignColumns: [directorOpenEndedResponses.id],
			name: "director_questionnaires_open_ended_response_id_director_open_en"
		}),
		directorQuestionnairesBasicInfoIdFkey: foreignKey({
			columns: [table.basicInfoId],
			foreignColumns: [directorBasicInfo.id],
			name: "director_questionnaires_basic_info_id_fkey"
		}),
	}
});

export const notificationTemplates = pgTable("notification_templates", {
	id: serial().primaryKey().notNull(),
	name: text().notNull(),
	category: text().notNull(),
	priority: text().notNull(),
	title: text().notNull(),
	message: text().notNull(),
	emailSubject: text("email_subject"),
	emailBody: text("email_body"),
	smsMessage: text("sms_message"),
	icon: text(),
	image: text(),
	url: text(),
	webUrl: text("web_url"),
	appUrl: text("app_url"),
	variables: jsonb().default([]),
	isActive: boolean("is_active").default(true),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
	templateKey: text("template_key").notNull(),
	templateName: text("template_name").default('Default Template').notNull(),
	pushTitle: text("push_title"),
	pushMessage: text("push_message"),
	emailHtml: text("email_html"),
	emailText: text("email_text"),
	inAppTitle: text("in_app_title"),
	inAppMessage: text("in_app_message"),
	supportedChannels: text("supported_channels").array().default([""]),
	onesignalHeadings: jsonb("onesignal_headings"),
	onesignalContents: jsonb("onesignal_contents"),
	onesignalData: jsonb("onesignal_data"),
	onesignalButtons: jsonb("onesignal_buttons"),
	version: text().default('1.0'),
}, (table) => {
	return {
		notificationTemplatesNameKey: unique("notification_templates_name_key").on(table.name),
		notificationTemplatesTemplateKeyUnique: unique("notification_templates_template_key_unique").on(table.templateKey),
	}
});

export const directorTags = pgTable("director_tags", {
	id: serial().primaryKey().notNull(),
	directorId: integer("director_id").notNull(),
	tagId: integer("tag_id").notNull(),
}, (table) => {
	return {
		directorTagsDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "director_tags_director_id_director_profiles_id_fk"
		}),
		directorTagsTagIdTagsIdFk: foreignKey({
			columns: [table.tagId],
			foreignColumns: [tags.id],
			name: "director_tags_tag_id_tags_id_fk"
		}),
	}
});

export const users = pgTable("users", {
	id: serial().primaryKey().notNull(),
	email: text().notNull(),
	password: text().notNull(),
	role: text().default('client').notNull(),
	name: text().notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	profileImageUrl: text("profile_image_url"),
	verified: boolean().default(false),
	status: text().default('active').notNull(),
	onesignalPlayerIds: text("onesignal_player_ids").array(),
	onesignalExternalId: text("onesignal_external_id"),
	pushOptInStatus: boolean("push_opt_in_status").default(false),
	pushOptInDate: timestamp("push_opt_in_date", { mode: 'string' }),
	lastNotificationSentAt: timestamp("last_notification_sent_at", { mode: 'string' }),
}, (table) => {
	return {
		usersEmailUnique: unique("users_email_unique").on(table.email),
	}
});

export const tags = pgTable("tags", {
	id: serial().primaryKey().notNull(),
	name: text().notNull(),
	category: text().notNull(),
	type: text().notNull(),
}, (table) => {
	return {
		tagsNameUnique: unique("tags_name_unique").on(table.name),
	}
});

export const projectTags = pgTable("project_tags", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	tagId: integer("tag_id").notNull(),
}, (table) => {
	return {
		projectTagsProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "project_tags_project_id_projects_id_fk"
		}),
		projectTagsTagIdTagsIdFk: foreignKey({
			columns: [table.tagId],
			foreignColumns: [tags.id],
			name: "project_tags_tag_id_tags_id_fk"
		}),
	}
});

export const messages = pgTable("messages", {
	id: serial().primaryKey().notNull(),
	fromUserId: integer("from_user_id").notNull(),
	toUserId: integer("to_user_id").notNull(),
	projectId: integer("project_id"),
	content: text().notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	read: boolean().default(false),
	flagged: boolean().default(false),
	moderated: boolean().default(false),
	messageType: text("message_type").default('standard'),
	actionUrl: text("action_url"),
	notificationSent: boolean("notification_sent").default(false),
	notificationSentAt: timestamp("notification_sent_at", { mode: 'string' }),
	notificationId: text("notification_id"),
}, (table) => {
	return {
		messagesFromUserIdUsersIdFk: foreignKey({
			columns: [table.fromUserId],
			foreignColumns: [users.id],
			name: "messages_from_user_id_users_id_fk"
		}),
		messagesToUserIdUsersIdFk: foreignKey({
			columns: [table.toUserId],
			foreignColumns: [users.id],
			name: "messages_to_user_id_users_id_fk"
		}),
		messagesProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "messages_project_id_projects_id_fk"
		}),
	}
});

export const shortlists = pgTable("shortlists", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	directorId: integer("director_id").notNull(),
	matchScore: real("match_score"),
	selected: boolean().default(false),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	notificationSentDate: timestamp("notification_sent_date", { mode: 'string' }),
	commitmentConfirmed: boolean("commitment_confirmed").default(false),
	commitmentDate: timestamp("commitment_date", { mode: 'string' }),
	treatmentDeadline: timestamp("treatment_deadline", { mode: 'string' }),
	isWinner: boolean("is_winner").default(false),
	selectionDate: timestamp("selection_date", { mode: 'string' }),
	notifiedOfSelection: boolean("notified_of_selection").default(false),
	notificationDate: timestamp("notification_date", { mode: 'string' }),
	feedbackProvided: boolean("feedback_provided").default(false),
	selectionRationale: text("selection_rationale"),
}, (table) => {
	return {
		shortlistsProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "shortlists_project_id_projects_id_fk"
		}),
		shortlistsDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "shortlists_director_id_director_profiles_id_fk"
		}),
	}
});

export const directorCareerFocus = pgTable("director_career_focus", {
	id: serial().primaryKey().notNull(),
	directorId: integer("director_id").notNull(),
	developmentAreas: jsonb("development_areas").notNull(),
	projectScalePreference: text("project_scale_preference").notNull(),
}, (table) => {
	return {
		directorCareerFocusDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "director_career_focus_director_id_director_profiles_id_fk"
		}),
	}
});

export const directorCreativeStyles = pgTable("director_creative_styles", {
	id: serial().primaryKey().notNull(),
	directorId: integer("director_id").notNull(),
	visualStyles: jsonb("visual_styles").notNull(),
	influencingDirectors: jsonb("influencing_directors").notNull(),
	influenceAspects: jsonb("influence_aspects").notNull(),
	styleDescription: text("style_description"),
	influences: text(),
}, (table) => {
	return {
		directorCreativeStylesDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "director_creative_styles_director_id_director_profiles_id_fk"
		}),
	}
});

export const teamMembers = pgTable("team_members", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id").notNull(),
	clientProfileId: integer("client_profile_id").notNull(),
	role: text().notNull(),
	permissions: jsonb().default([]),
	invitedBy: integer("invited_by"),
	invitedAt: timestamp("invited_at", { mode: 'string' }).defaultNow().notNull(),
	invitationAccepted: boolean("invitation_accepted").default(false),
	invitationAcceptedAt: timestamp("invitation_accepted_at", { mode: 'string' }),
}, (table) => {
	return {
		teamMembersUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "team_members_user_id_users_id_fk"
		}),
		teamMembersClientProfileIdClientProfilesIdFk: foreignKey({
			columns: [table.clientProfileId],
			foreignColumns: [clientProfiles.id],
			name: "team_members_client_profile_id_client_profiles_id_fk"
		}),
		teamMembersInvitedByUsersIdFk: foreignKey({
			columns: [table.invitedBy],
			foreignColumns: [users.id],
			name: "team_members_invited_by_users_id_fk"
		}),
	}
});

export const directorOpenEndedResponses = pgTable("director_open_ended_responses", {
	id: serial().primaryKey().notNull(),
	directorId: integer("director_id").notNull(),
	directorMotivation: text("director_motivation").notNull(),
	commercialSuccessDefinition: text("commercial_success_definition").notNull(),
	reelSelectionCriteria: text("reel_selection_criteria").notNull(),
	problemSolvingExample: text("problem_solving_example").notNull(),
	preferredBriefType: text("preferred_brief_type").notNull(),
	visualStorytellingApproach: text("visual_storytelling_approach").notNull(),
	uniqueDirectorialQuality: text("unique_directorial_quality").notNull(),
}, (table) => {
	return {
		directorOpenEndedResponsesDirectorIdDirectorProfilesId: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "director_open_ended_responses_director_id_director_profiles_id_"
		}),
	}
});

export const featureFlags = pgTable("feature_flags", {
	id: serial().primaryKey().notNull(),
	name: text().notNull(),
	enabled: boolean().default(false),
	description: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		featureFlagsNameUnique: unique("feature_flags_name_unique").on(table.name),
	}
});

export const directorMusicAnalysis = pgTable("director_music_analysis", {
	id: serial().primaryKey().notNull(),
	directorId: integer("director_id").notNull(),
	openness: numeric({ precision: 3, scale:  2 }),
	conscientiousness: numeric({ precision: 3, scale:  2 }),
	extraversion: numeric({ precision: 3, scale:  2 }),
	agreeableness: numeric({ precision: 3, scale:  2 }),
	neuroticism: numeric({ precision: 3, scale:  2 }),
	musicalDimensions: jsonb("musical_dimensions").default([]),
	avgTempo: numeric("avg_tempo", { precision: 5, scale:  2 }),
	avgEnergy: numeric("avg_energy", { precision: 3, scale:  2 }),
	avgValence: numeric("avg_valence", { precision: 3, scale:  2 }),
	avgAcousticness: numeric("avg_acousticness", { precision: 3, scale:  2 }),
	lyricalThemes: jsonb("lyrical_themes").default([]),
	analysisDate: timestamp("analysis_date", { mode: 'string' }).defaultNow().notNull(),
	analysisVersion: text("analysis_version").default('1.0'),
	confidenceScore: numeric("confidence_score", { precision: 3, scale:  2 }),
}, (table) => {
	return {
		directorMusicAnalysisDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "director_music_analysis_director_id_director_profiles_id_fk"
		}),
		directorMusicAnalysisDirectorIdUnique: unique("director_music_analysis_director_id_unique").on(table.directorId),
	}
});

export const musicCompatibilityScores = pgTable("music_compatibility_scores", {
	id: serial().primaryKey().notNull(),
	directorId: integer("director_id").notNull(),
	projectId: integer("project_id").notNull(),
	overallScore: numeric("overall_score", { precision: 3, scale:  2 }),
	personalityMatchScore: numeric("personality_match_score", { precision: 3, scale:  2 }),
	styleMatchScore: numeric("style_match_score", { precision: 3, scale:  2 }),
	moodMatchScore: numeric("mood_match_score", { precision: 3, scale:  2 }),
	compatibilityExplanation: text("compatibility_explanation"),
	calculatedAt: timestamp("calculated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		musicCompatibilityScoresDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "music_compatibility_scores_director_id_director_profiles_id_fk"
		}),
		musicCompatibilityScoresProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "music_compatibility_scores_project_id_projects_id_fk"
		}),
	}
});

export const portfolioItems = pgTable("portfolio_items", {
	id: serial().primaryKey().notNull(),
	directorId: integer("director_id").notNull(),
	title: text().notNull(),
	description: text(),
	category: text().notNull(),
	imageUrl: text("image_url"),
	videoUrl: text("video_url"),
	thumbnailUrl: text("thumbnail_url"),
	clientName: text("client_name"),
	year: integer(),
	sortOrder: integer("sort_order").default(0),
	featured: boolean().default(false),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
	creativeIntent: text("creative_intent"),
	technicalApproach: text("technical_approach"),
	clientContext: text("client_context"),
	directorRole: text("director_role"),
	budgetTier: text("budget_tier"),
	productionChallenges: text("production_challenges"),
	creativeCategories: jsonb("creative_categories"),
	visualStyles: jsonb("visual_styles"),
	adminNotes: text("admin_notes"),
	adminTags: jsonb("admin_tags"),
	adminEdits: jsonb("admin_edits"),
	flaggedForReview: boolean("flagged_for_review").default(false),
	isPublic: boolean("is_public").default(true),
	displayOrder: integer("display_order").default(0),
}, (table) => {
	return {
		portfolioItemsDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "portfolio_items_director_id_director_profiles_id_fk"
		}),
	}
});

export const directorUnavailableDates = pgTable("director_unavailable_dates", {
	id: serial().primaryKey().notNull(),
	directorId: integer("director_id").notNull(),
	startDate: date("start_date").notNull(),
	endDate: date("end_date").notNull(),
	reason: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		directorUnavailableDatesDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "director_unavailable_dates_director_id_director_profiles_id_fk"
		}),
	}
});

export const companyMembers = pgTable("company_members", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id").notNull(),
	companyId: integer("company_id").notNull(),
	role: text().default('member').notNull(),
	joinedAt: timestamp("joined_at", { mode: 'string' }).defaultNow().notNull(),
	invitedBy: integer("invited_by"),
}, (table) => {
	return {
		companyMembersUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "company_members_user_id_users_id_fk"
		}),
		companyMembersCompanyIdCompaniesIdFk: foreignKey({
			columns: [table.companyId],
			foreignColumns: [companies.id],
			name: "company_members_company_id_companies_id_fk"
		}),
		companyMembersInvitedByUsersIdFk: foreignKey({
			columns: [table.invitedBy],
			foreignColumns: [users.id],
			name: "company_members_invited_by_users_id_fk"
		}),
	}
});

export const companies = pgTable("companies", {
	id: serial().primaryKey().notNull(),
	name: text().notNull(),
	industry: text(),
	website: text(),
	companySize: text("company_size"),
	logo: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
	brandHistory: text("brand_history"),
	brandGuidelines: text("brand_guidelines"),
	styleGuide: text("style_guide"),
	previousWork: jsonb("previous_work"),
	createdBy: integer("created_by"),
	clientType: text("client_type"),
}, (table) => {
	return {
		companiesCreatedByUsersIdFk: foreignKey({
			columns: [table.createdBy],
			foreignColumns: [users.id],
			name: "companies_created_by_users_id_fk"
		}),
	}
});

export const curationMetrics = pgTable("curation_metrics", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	total: integer().default(0).notNull(),
	addedCount: integer("added_count").default(0).notNull(),
	removedCount: integer("removed_count").default(0).notNull(),
	lastCuratedAt: timestamp("last_curated_at", { mode: 'string' }),
	curatorName: text("curator_name"),
}, (table) => {
	return {
		curationMetricsProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "curation_metrics_project_id_projects_id_fk"
		}),
		curationMetricsProjectIdUnique: unique("curation_metrics_project_id_unique").on(table.projectId),
	}
});

export const directorMusicPreferences = pgTable("director_music_preferences", {
	id: serial().primaryKey().notNull(),
	directorId: integer("director_id").notNull(),
	spotifyConnected: boolean("spotify_connected").default(false),
	spotifyUserId: text("spotify_user_id"),
	spotifyRefreshToken: text("spotify_refresh_token"),
	genres: jsonb().default([]),
	artists: jsonb().default([]),
	tracks: jsonb().default([]),
	shareMusicProfile: boolean("share_music_profile").default(false),
	allowDataCollection: boolean("allow_data_collection").default(false),
	lastUpdated: timestamp("last_updated", { mode: 'string' }).defaultNow(),
	lastAnalyzed: timestamp("last_analyzed", { mode: 'string' }),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	personalityAnalysis: jsonb("personality_analysis"),
	personalityAnalysisGeneratedAt: timestamp("personality_analysis_generated_at", { mode: 'string' }),
}, (table) => {
	return {
		directorMusicPreferencesDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "director_music_preferences_director_id_director_profiles_id_fk"
		}),
		directorMusicPreferencesDirectorIdUnique: unique("director_music_preferences_director_id_unique").on(table.directorId),
	}
});

export const systemSettings = pgTable("system_settings", {
	id: serial().primaryKey().notNull(),
	key: varchar({ length: 255 }).notNull(),
	value: jsonb(),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
});

export const replitUsers = pgTable("replit_users", {
	id: varchar().primaryKey().notNull(),
	email: varchar(),
	firstName: varchar("first_name"),
	lastName: varchar("last_name"),
	profileImageUrl: varchar("profile_image_url"),
	role: varchar(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		replitUsersEmailUnique: unique("replit_users_email_unique").on(table.email),
	}
});

export const providerUsers = pgTable("provider_users", {
	id: serial().primaryKey().notNull(),
	provider: text().notNull(),
	providerId: text("provider_id").notNull(),
	email: varchar(),
	firstName: varchar("first_name"),
	lastName: varchar("last_name"),
	profileImageUrl: varchar("profile_image_url"),
	role: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		providerUsersEmailKey: unique("provider_users_email_key").on(table.email),
	}
});

export const photographerPortfolioItems = pgTable("photographer_portfolio_items", {
	id: serial().primaryKey().notNull(),
	photographerId: integer("photographer_id").notNull(),
	title: text().notNull(),
	description: text(),
	category: text(),
	clientName: text("client_name"),
	agencyName: text("agency_name"),
	year: integer(),
	mediaType: text("media_type").default('image'),
	mediaUrls: jsonb("media_urls").notNull(),
	platform: text(),
	platformId: text("platform_id"),
	styleTags: jsonb("style_tags").default([]),
	categoryTags: jsonb("category_tags").default([]),
	shootingConditions: text("shooting_conditions").array().default([""]),
	role: text().default('primary photographer'),
	teamCredits: jsonb("team_credits").default({}),
	budgetTier: text("budget_tier"),
	usageRights: text("usage_rights"),
	featured: boolean().default(false),
	displayOrder: integer("display_order").default(0),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => {
	return {
		idxPhotographerPortfolioFeatured: index("idx_photographer_portfolio_featured").using("btree", table.featured.asc().nullsLast().op("bool_ops")),
		idxPhotographerPortfolioPhotographerId: index("idx_photographer_portfolio_photographer_id").using("btree", table.photographerId.asc().nullsLast().op("int4_ops")),
		photographerPortfolioItemsPhotographerIdFkey: foreignKey({
			columns: [table.photographerId],
			foreignColumns: [photographerProfiles.id],
			name: "photographer_portfolio_items_photographer_id_fkey"
		}).onDelete("cascade"),
		photographerPortfolioItemsPhotographerIdPhotographerProfi: foreignKey({
			columns: [table.photographerId],
			foreignColumns: [photographerProfiles.id],
			name: "photographer_portfolio_items_photographer_id_photographer_profi"
		}),
	}
});

export const editorPortfolioItems = pgTable("editor_portfolio_items", {
	id: serial().primaryKey().notNull(),
	editorId: integer("editor_id").notNull(),
	title: text().notNull(),
	description: text(),
	category: text(),
	clientName: text("client_name"),
	agencyName: text("agency_name"),
	year: integer(),
	mediaType: text("media_type").default('video'),
	videoUrl: text("video_url"),
	thumbnailUrl: text("thumbnail_url"),
	vimeoId: text("vimeo_id"),
	youtubeId: text("youtube_id"),
	projectType: text("project_type"),
	durationSeconds: integer("duration_seconds"),
	directorName: text("director_name"),
	role: text().default('editor'),
	softwareUsed: text("software_used").array().default([""]),
	styleTags: jsonb("style_tags").default([]),
	categoryTags: jsonb("category_tags").default([]),
	featured: boolean().default(false),
	displayOrder: integer("display_order").default(0),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => {
	return {
		idxEditorPortfolioEditorId: index("idx_editor_portfolio_editor_id").using("btree", table.editorId.asc().nullsLast().op("int4_ops")),
		idxEditorPortfolioFeatured: index("idx_editor_portfolio_featured").using("btree", table.featured.asc().nullsLast().op("bool_ops")),
		editorPortfolioItemsEditorIdFkey: foreignKey({
			columns: [table.editorId],
			foreignColumns: [editorProfiles.id],
			name: "editor_portfolio_items_editor_id_fkey"
		}).onDelete("cascade"),
		editorPortfolioItemsEditorIdEditorProfilesIdFk: foreignKey({
			columns: [table.editorId],
			foreignColumns: [editorProfiles.id],
			name: "editor_portfolio_items_editor_id_editor_profiles_id_fk"
		}),
	}
});

export const photographerTags = pgTable("photographer_tags", {
	id: serial().primaryKey().notNull(),
	photographerId: integer("photographer_id").notNull(),
	tagId: integer("tag_id").notNull(),
}, (table) => {
	return {
		idxPhotographerTagsPhotographerId: index("idx_photographer_tags_photographer_id").using("btree", table.photographerId.asc().nullsLast().op("int4_ops")),
		idxPhotographerTagsTagId: index("idx_photographer_tags_tag_id").using("btree", table.tagId.asc().nullsLast().op("int4_ops")),
		photographerIdIdx: index("photographer_tags_photographer_id_idx").using("btree", table.photographerId.asc().nullsLast().op("int4_ops")),
		tagIdIdx: index("photographer_tags_tag_id_idx").using("btree", table.tagId.asc().nullsLast().op("int4_ops")),
		unique: uniqueIndex("photographer_tags_unique").using("btree", table.photographerId.asc().nullsLast().op("int4_ops"), table.tagId.asc().nullsLast().op("int4_ops")),
		photographerTagsPhotographerIdFkey: foreignKey({
			columns: [table.photographerId],
			foreignColumns: [photographerProfiles.id],
			name: "photographer_tags_photographer_id_fkey"
		}).onDelete("cascade"),
		photographerTagsTagIdFkey: foreignKey({
			columns: [table.tagId],
			foreignColumns: [tags.id],
			name: "photographer_tags_tag_id_fkey"
		}).onDelete("cascade"),
		photographerTagsPhotographerIdPhotographerProfilesIdFk: foreignKey({
			columns: [table.photographerId],
			foreignColumns: [photographerProfiles.id],
			name: "photographer_tags_photographer_id_photographer_profiles_id_fk"
		}),
		photographerTagsTagIdTagsIdFk: foreignKey({
			columns: [table.tagId],
			foreignColumns: [tags.id],
			name: "photographer_tags_tag_id_tags_id_fk"
		}),
		photographerTagsPhotographerIdTagIdKey: unique("photographer_tags_photographer_id_tag_id_key").on(table.photographerId, table.tagId),
	}
});

export const editorTags = pgTable("editor_tags", {
	id: serial().primaryKey().notNull(),
	editorId: integer("editor_id").notNull(),
	tagId: integer("tag_id").notNull(),
}, (table) => {
	return {
		editorIdIdx: index("editor_tags_editor_id_idx").using("btree", table.editorId.asc().nullsLast().op("int4_ops")),
		tagIdIdx: index("editor_tags_tag_id_idx").using("btree", table.tagId.asc().nullsLast().op("int4_ops")),
		unique: uniqueIndex("editor_tags_unique").using("btree", table.editorId.asc().nullsLast().op("int4_ops"), table.tagId.asc().nullsLast().op("int4_ops")),
		idxEditorTagsEditorId: index("idx_editor_tags_editor_id").using("btree", table.editorId.asc().nullsLast().op("int4_ops")),
		idxEditorTagsTagId: index("idx_editor_tags_tag_id").using("btree", table.tagId.asc().nullsLast().op("int4_ops")),
		editorTagsEditorIdFkey: foreignKey({
			columns: [table.editorId],
			foreignColumns: [editorProfiles.id],
			name: "editor_tags_editor_id_fkey"
		}).onDelete("cascade"),
		editorTagsTagIdFkey: foreignKey({
			columns: [table.tagId],
			foreignColumns: [tags.id],
			name: "editor_tags_tag_id_fkey"
		}).onDelete("cascade"),
		editorTagsEditorIdEditorProfilesIdFk: foreignKey({
			columns: [table.editorId],
			foreignColumns: [editorProfiles.id],
			name: "editor_tags_editor_id_editor_profiles_id_fk"
		}),
		editorTagsTagIdTagsIdFk: foreignKey({
			columns: [table.tagId],
			foreignColumns: [tags.id],
			name: "editor_tags_tag_id_tags_id_fk"
		}),
		editorTagsEditorIdTagIdKey: unique("editor_tags_editor_id_tag_id_key").on(table.editorId, table.tagId),
	}
});

export const photographerQuestionnaireResponses = pgTable("photographer_questionnaire_responses", {
	id: serial().primaryKey().notNull(),
	photographerId: integer("photographer_id"),
	questionnaireType: text("questionnaire_type").notNull(),
	responses: jsonb().notNull(),
	completionStatus: text("completion_status").default('incomplete'),
	startedAt: timestamp("started_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	completedAt: timestamp("completed_at", { mode: 'string' }),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => {
	return {
		photographerQuestionnaireResponsesPhotographerIdFkey: foreignKey({
			columns: [table.photographerId],
			foreignColumns: [photographerProfiles.id],
			name: "photographer_questionnaire_responses_photographer_id_fkey"
		}).onDelete("cascade"),
	}
});

export const projectRoleRequirements = pgTable("project_role_requirements", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	role: text().notNull(),
	quantityNeeded: integer("quantity_needed").default(1),
	specificRequirements: text("specific_requirements"),
	budgetMin: integer("budget_min"),
	budgetMax: integer("budget_max"),
	experienceLevelRequired: text("experience_level_required"),
	requiredSkills: jsonb("required_skills").default([]),
	niceToHaveSkills: jsonb("nice_to_have_skills").default([]),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => {
	return {
		idxProjectRoleRequirementsProjectId: index("idx_project_role_requirements_project_id").using("btree", table.projectId.asc().nullsLast().op("int4_ops")),
		idxProjectRoleRequirementsRole: index("idx_project_role_requirements_role").using("btree", table.role.asc().nullsLast().op("text_ops")),
		projectRoleRequirementsProjectIdFkey: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "project_role_requirements_project_id_fkey"
		}).onDelete("cascade"),
		projectRoleRequirementsProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "project_role_requirements_project_id_projects_id_fk"
		}),
	}
});

export const projectDocuments = pgTable("project_documents", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	fileName: text("file_name").notNull(),
	filePath: text("file_path").notNull(),
	fileSize: integer("file_size").notNull(),
	fileType: text("file_type").notNull(),
	documentType: text("document_type").notNull(),
	description: text(),
	uploadedAt: timestamp("uploaded_at", { mode: 'string' }).defaultNow().notNull(),
	uploadedBy: integer("uploaded_by").notNull(),
	textContent: text("text_content"),
	rawTagInsights: text("raw_tag_insights").array(),
	aiExtractedData: jsonb("ai_extracted_data"),
	extractionConfidence: numeric("extraction_confidence", { precision: 3, scale:  2 }),
	benchmarkData: jsonb("benchmark_data"),
	processingStatus: text("processing_status").default('pending'),
	extractedImages: jsonb("extracted_images"),
	processingStartedAt: timestamp("processing_started_at", { mode: 'string' }),
	processingCompletedAt: timestamp("processing_completed_at", { mode: 'string' }),
}, (table) => {
	return {
		projectDocumentsProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "project_documents_project_id_projects_id_fk"
		}),
		projectDocumentsUploadedByUsersIdFk: foreignKey({
			columns: [table.uploadedBy],
			foreignColumns: [users.id],
			name: "project_documents_uploaded_by_users_id_fk"
		}),
	}
});

export const creatorSocialAccounts = pgTable("creator_social_accounts", {
	id: serial().primaryKey().notNull(),
	creatorId: integer("creator_id").notNull(),
	platform: text().notNull(),
	username: text().notNull(),
	profileUrl: text("profile_url").notNull(),
	profileImageUrl: text("profile_image_url"),
	platformUserId: text("platform_user_id"),
	accessToken: text("access_token"),
	refreshToken: text("refresh_token"),
	tokenExpiry: timestamp("token_expiry", { mode: 'string' }),
	scopesGranted: text("scopes_granted").array().default([""]),
	followers: integer().default(0),
	following: integer().default(0),
	totalPosts: integer("total_posts").default(0),
	avgViews: integer("avg_views").default(0),
	avgLikes: integer("avg_likes").default(0),
	avgComments: integer("avg_comments").default(0),
	avgShares: integer("avg_shares").default(0),
	engagementRate: numeric("engagement_rate", { precision: 5, scale:  2 }).default('0'),
	platformMetrics: jsonb("platform_metrics").default({}),
	audienceGender: jsonb("audience_gender"),
	audienceAge: jsonb("audience_age"),
	audienceLocation: jsonb("audience_location"),
	audienceInterests: text("audience_interests").array().default([""]),
	syncEnabled: boolean("sync_enabled").default(true),
	syncFrequency: text("sync_frequency").default('daily'),
	lastSyncedAt: timestamp("last_synced_at", { mode: 'string' }),
	lastSyncError: text("last_sync_error"),
	syncAttempts: integer("sync_attempts").default(0),
	isVerified: boolean("is_verified").default(false),
	verificationDate: timestamp("verification_date", { mode: 'string' }),
	accountStatus: text("account_status").default('active'),
	addedAt: timestamp("added_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		idxCreatorPlatformUnique: index("idx_creator_platform_unique").using("btree", table.creatorId.asc().nullsLast().op("int4_ops"), table.platform.asc().nullsLast().op("int4_ops")),
		creatorSocialAccountsCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_social_accounts_creator_id_fkey"
		}).onDelete("cascade"),
		creatorSocialAccountsCreatorIdCreatorProfilesIdFk: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_social_accounts_creator_id_creator_profiles_id_fk"
		}).onDelete("cascade"),
	}
});

export const creatorContentPackages = pgTable("creator_content_packages", {
	id: serial().primaryKey().notNull(),
	creatorId: integer("creator_id").notNull(),
	packageName: text("package_name").notNull(),
	packageType: text("package_type").notNull(),
	description: text(),
	shortDescription: text("short_description"),
	contentTypes: text("content_types").array().notNull(),
	platforms: text().array().notNull(),
	deliverableCount: integer("deliverable_count").notNull(),
	revisionRounds: integer("revision_rounds").default(2),
	basePrice: integer("base_price").notNull(),
	currency: text().default('USD'),
	pricePerDeliverable: integer("price_per_deliverable"),
	turnaroundDays: integer("turnaround_days").notNull(),
	rushAvailable: boolean("rush_available").default(false),
	rushUpcharge: integer("rush_upcharge").default(0),
	contentSpecs: jsonb("content_specs"),
	usageRights: jsonb("usage_rights"),
	availableAddons: jsonb("available_addons").default([]),
	minimumFollowers: integer("minimum_followers").default(0),
	targetAudience: text("target_audience").array().default([""]),
	contentCategories: text("content_categories").array().default([""]),
	brandRestrictions: text("brand_restrictions").array().default([""]),
	isActive: boolean("is_active").default(true),
	isPublic: boolean("is_public").default(true),
	isFeatured: boolean("is_featured").default(false),
	displayOrder: integer("display_order").default(0),
	viewCount: integer("view_count").default(0),
	inquiryCount: integer("inquiry_count").default(0),
	bookingCount: integer("booking_count").default(0),
	completionRate: numeric("completion_rate", { precision: 5, scale:  2 }).default('0'),
	averageRating: numeric("average_rating", { precision: 3, scale:  2 }).default('0'),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		idxCreatorPackagesActive: index("idx_creator_packages_active").using("btree", table.creatorId.asc().nullsLast().op("bool_ops"), table.isActive.asc().nullsLast().op("bool_ops")),
		idxPackagesFeatured: index("idx_packages_featured").using("btree", table.isFeatured.asc().nullsLast().op("int4_ops"), table.displayOrder.asc().nullsLast().op("int4_ops")),
		creatorContentPackagesCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_content_packages_creator_id_fkey"
		}).onDelete("cascade"),
		creatorContentPackagesCreatorIdCreatorProfilesIdFk: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_content_packages_creator_id_creator_profiles_id_fk"
		}).onDelete("cascade"),
	}
});

export const creatorPortfolioItems = pgTable("creator_portfolio_items", {
	id: serial().primaryKey().notNull(),
	creatorId: integer("creator_id").notNull(),
	title: text().notNull(),
	description: text(),
	contentType: text("content_type").notNull(),
	platform: text().notNull(),
	contentUrl: text("content_url"),
	thumbnailUrl: text("thumbnail_url"),
	mediaUrls: text("media_urls").array().default([""]),
	embedCode: text("embed_code"),
	views: integer().default(0),
	likes: integer().default(0),
	comments: integer().default(0),
	shares: integer().default(0),
	saves: integer().default(0),
	engagementRate: numeric("engagement_rate", { precision: 5, scale:  2 }).default('0'),
	publishedAt: timestamp("published_at", { mode: 'string' }),
	contentTags: text("content_tags").array().default([""]),
	contentCategory: text("content_category"),
	brandMention: text("brand_mention"),
	isSponsored: boolean("is_sponsored").default(false),
	duration: integer(),
	dimensions: jsonb(),
	fileSize: integer("file_size"),
	format: text(),
	isFeatured: boolean("is_featured").default(false),
	displayOrder: integer("display_order").default(0),
	isPublic: boolean("is_public").default(true),
	portfolioCategory: text("portfolio_category"),
	campaignName: text("campaign_name"),
	brandName: text("brand_name"),
	campaignObjective: text("campaign_objective"),
	targetAudience: text("target_audience").array().default([""]),
	metricsHistory: jsonb("metrics_history").default([]),
	lastSyncedAt: timestamp("last_synced_at", { mode: 'string' }),
	isValid: boolean("is_valid").default(true),
	validationError: text("validation_error"),
	addedAt: timestamp("added_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		idxCreatorPortfolioFeatured: index("idx_creator_portfolio_featured").using("btree", table.creatorId.asc().nullsLast().op("int4_ops"), table.isFeatured.asc().nullsLast().op("bool_ops")),
		idxPortfolioCategory: index("idx_portfolio_category").using("btree", table.creatorId.asc().nullsLast().op("int4_ops"), table.portfolioCategory.asc().nullsLast().op("text_ops")),
		idxPortfolioPerformance: index("idx_portfolio_performance").using("btree", table.creatorId.asc().nullsLast().op("numeric_ops"), table.engagementRate.asc().nullsLast().op("int4_ops")),
		creatorPortfolioItemsCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_portfolio_items_creator_id_fkey"
		}).onDelete("cascade"),
		creatorPortfolioItemsCreatorIdCreatorProfilesIdFk: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_portfolio_items_creator_id_creator_profiles_id_fk"
		}).onDelete("cascade"),
	}
});

export const creatorAnalyticsHistory = pgTable("creator_analytics_history", {
	id: serial().primaryKey().notNull(),
	creatorId: integer("creator_id").notNull(),
	recordDate: timestamp("record_date", { mode: 'string' }).notNull(),
	periodType: text("period_type").notNull(),
	totalFollowers: integer("total_followers").default(0),
	followerGrowth: integer("follower_growth").default(0),
	totalViews: integer("total_views").default(0),
	totalEngagements: integer("total_engagements").default(0),
	avgEngagementRate: numeric("avg_engagement_rate", { precision: 5, scale:  2 }).default('0'),
	platformMetrics: jsonb("platform_metrics").default({}),
	postsPublished: integer("posts_published").default(0),
	topPerformingPost: jsonb("top_performing_post"),
	audienceSnapshot: jsonb("audience_snapshot"),
	campaignsActive: integer("campaigns_active").default(0),
	revenueGenerated: integer("revenue_generated").default(0),
	avgCpm: numeric("avg_cpm", { precision: 8, scale:  2 }),
	avgCpc: numeric("avg_cpc", { precision: 8, scale:  2 }),
	growthMetrics: jsonb("growth_metrics"),
	dataSource: text("data_source").default('platform_api'),
	dataQuality: text("data_quality").default('high'),
	processingNotes: text("processing_notes"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		idxAnalyticsPeriod: index("idx_analytics_period").using("btree", table.periodType.asc().nullsLast().op("text_ops"), table.recordDate.asc().nullsLast().op("timestamp_ops")),
		idxCreatorAnalyticsDate: index("idx_creator_analytics_date").using("btree", table.creatorId.asc().nullsLast().op("timestamp_ops"), table.recordDate.asc().nullsLast().op("int4_ops")),
		creatorAnalyticsHistoryCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_analytics_history_creator_id_fkey"
		}).onDelete("cascade"),
		creatorAnalyticsHistoryCreatorIdCreatorProfilesIdFk: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_analytics_history_creator_id_creator_profiles_id_fk"
		}).onDelete("cascade"),
	}
});

export const analyticsDashboardWidgets = pgTable("analytics_dashboard_widgets", {
	id: serial().primaryKey().notNull(),
	creatorId: integer("creator_id").notNull(),
	widgetType: text("widget_type").notNull(),
	widgetTitle: text("widget_title").notNull(),
	position: integer().notNull(),
	size: text().default('medium'),
	isVisible: boolean("is_visible").default(true),
	widgetConfig: jsonb("widget_config").default({}),
	refreshInterval: integer("refresh_interval").default(3600),
	lastRefreshed: timestamp("last_refreshed", { mode: 'string' }),
	autoRefresh: boolean("auto_refresh").default(true),
	customStyling: jsonb("custom_styling"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		idxCreatorDashboardWidgets: index("idx_creator_dashboard_widgets").using("btree", table.creatorId.asc().nullsLast().op("int4_ops"), table.position.asc().nullsLast().op("int4_ops")),
		idxVisibleWidgets: index("idx_visible_widgets").using("btree", table.creatorId.asc().nullsLast().op("int4_ops"), table.isVisible.asc().nullsLast().op("bool_ops")),
		analyticsDashboardWidgetsCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "analytics_dashboard_widgets_creator_id_fkey"
		}).onDelete("cascade"),
		analyticsDashboardWidgetsCreatorIdCreatorProfilesIdFk: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "analytics_dashboard_widgets_creator_id_creator_profiles_id_fk"
		}).onDelete("cascade"),
		analyticsDashboardWidgetsWidgetTypeCheck: check("analytics_dashboard_widgets_widget_type_check", sql`widget_type = ANY (ARRAY['revenue_chart'::text, 'package_performance'::text, 'engagement_metrics'::text, 'client_analytics'::text, 'growth_trends'::text, 'benchmarks'::text, 'goals'::text, 'calendar'::text])`),
		analyticsDashboardWidgetsSizeCheck: check("analytics_dashboard_widgets_size_check", sql`size = ANY (ARRAY['small'::text, 'medium'::text, 'large'::text, 'full'::text])`),
	}
});

export const packageAnalytics = pgTable("package_analytics", {
	id: serial().primaryKey().notNull(),
	packageId: integer("package_id").notNull(),
	creatorId: integer("creator_id").notNull(),
	recordDate: timestamp("record_date", { mode: 'string' }).notNull(),
	periodType: text("period_type").notNull(),
	viewCount: integer("view_count").default(0),
	inquiryCount: integer("inquiry_count").default(0),
	proposalRequests: integer("proposal_requests").default(0),
	bookingCount: integer("booking_count").default(0),
	conversionRate: numeric("conversion_rate", { precision: 5, scale:  2 }).default('0'),
	totalRevenue: integer("total_revenue").default(0),
	averageBookingValue: integer("average_booking_value").default(0),
	revenueGrowth: numeric("revenue_growth", { precision: 5, scale:  2 }).default('0'),
	clickThroughRate: numeric("click_through_rate", { precision: 5, scale:  2 }).default('0'),
	timeSpentViewing: integer("time_spent_viewing").default(0),
	returnVisitorRate: numeric("return_visitor_rate", { precision: 5, scale:  2 }).default('0'),
	marketPosition: integer("market_position"),
	priceCompetitiveness: numeric("price_competitiveness", { precision: 5, scale:  2 }),
	averageRating: numeric("average_rating", { precision: 3, scale:  2 }).default('0'),
	reviewCount: integer("review_count").default(0),
	clientSatisfactionScore: numeric("client_satisfaction_score", { precision: 5, scale:  2 }),
	optimizationSuggestions: jsonb("optimization_suggestions").default([]),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		idxCreatorPackageAnalytics: index("idx_creator_package_analytics").using("btree", table.creatorId.asc().nullsLast().op("int4_ops"), table.recordDate.asc().nullsLast().op("int4_ops")),
		idxPackageAnalyticsDate: index("idx_package_analytics_date").using("btree", table.packageId.asc().nullsLast().op("int4_ops"), table.recordDate.asc().nullsLast().op("timestamp_ops")),
		idxPackageAnalyticsPerformance: index("idx_package_analytics_performance").using("btree", table.packageId.asc().nullsLast().op("int4_ops"), table.conversionRate.asc().nullsLast().op("int4_ops")),
		packageAnalyticsPackageIdFkey: foreignKey({
			columns: [table.packageId],
			foreignColumns: [creatorContentPackages.id],
			name: "package_analytics_package_id_fkey"
		}).onDelete("cascade"),
		packageAnalyticsCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "package_analytics_creator_id_fkey"
		}).onDelete("cascade"),
		packageAnalyticsPackageIdCreatorContentPackagesIdFk: foreignKey({
			columns: [table.packageId],
			foreignColumns: [creatorContentPackages.id],
			name: "package_analytics_package_id_creator_content_packages_id_fk"
		}).onDelete("cascade"),
		packageAnalyticsCreatorIdCreatorProfilesIdFk: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "package_analytics_creator_id_creator_profiles_id_fk"
		}).onDelete("cascade"),
		packageAnalyticsPeriodTypeCheck: check("package_analytics_period_type_check", sql`period_type = ANY (ARRAY['daily'::text, 'weekly'::text, 'monthly'::text, 'quarterly'::text])`),
	}
});

export const creatorRevenueAnalytics = pgTable("creator_revenue_analytics", {
	id: serial().primaryKey().notNull(),
	creatorId: integer("creator_id").notNull(),
	recordDate: timestamp("record_date", { mode: 'string' }).notNull(),
	periodType: text("period_type").notNull(),
	totalRevenue: integer("total_revenue").default(0),
	packageRevenue: integer("package_revenue").default(0),
	customProjectRevenue: integer("custom_project_revenue").default(0),
	tipRevenue: integer("tip_revenue").default(0),
	revenueByPlatform: jsonb("revenue_by_platform").default({}),
	revenueByPackageType: jsonb("revenue_by_package_type").default({}),
	newClients: integer("new_clients").default(0),
	returningClients: integer("returning_clients").default(0),
	clientRetentionRate: numeric("client_retention_rate", { precision: 5, scale:  2 }).default('0'),
	averageClientValue: integer("average_client_value").default(0),
	revenueGrowthRate: numeric("revenue_growth_rate", { precision: 5, scale:  2 }).default('0'),
	projectedRevenue: integer("projected_revenue").default(0),
	goalProgress: numeric("goal_progress", { precision: 5, scale:  2 }).default('0'),
	seasonalTrends: jsonb("seasonal_trends").default([]),
	platformFees: integer("platform_fees").default(0),
	marketingSpend: integer("marketing_spend").default(0),
	netRevenue: integer("net_revenue").default(0),
	profitMargin: numeric("profit_margin", { precision: 5, scale:  2 }).default('0'),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		idxCreatorRevenueDate: index("idx_creator_revenue_date").using("btree", table.creatorId.asc().nullsLast().op("timestamp_ops"), table.recordDate.asc().nullsLast().op("timestamp_ops")),
		idxRevenueGrowth: index("idx_revenue_growth").using("btree", table.creatorId.asc().nullsLast().op("int4_ops"), table.revenueGrowthRate.asc().nullsLast().op("int4_ops")),
		creatorRevenueAnalyticsCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_revenue_analytics_creator_id_fkey"
		}).onDelete("cascade"),
		creatorRevenueAnalyticsCreatorIdCreatorProfilesIdFk: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_revenue_analytics_creator_id_creator_profiles_id_fk"
		}).onDelete("cascade"),
		creatorRevenueAnalyticsPeriodTypeCheck: check("creator_revenue_analytics_period_type_check", sql`period_type = ANY (ARRAY['daily'::text, 'weekly'::text, 'monthly'::text, 'quarterly'::text, 'yearly'::text])`),
	}
});

export const creatorPerformanceBenchmarks = pgTable("creator_performance_benchmarks", {
	id: serial().primaryKey().notNull(),
	creatorId: integer("creator_id").notNull(),
	category: text().notNull(),
	metric: text().notNull(),
	creatorValue: numeric("creator_value", { precision: 10, scale:  2 }).notNull(),
	industryAverage: numeric("industry_average", { precision: 10, scale:  2 }),
	percentileRank: integer("percentile_rank"),
	comparedToPeers: jsonb("compared_to_peers"),
	trendDirection: text("trend_direction"),
	changeFromLastPeriod: numeric("change_from_last_period", { precision: 5, scale:  2 }),
	personalGoal: numeric("personal_goal", { precision: 10, scale:  2 }),
	goalProgress: numeric("goal_progress", { precision: 5, scale:  2 }).default('0'),
	daysToGoal: integer("days_to_goal"),
	improvementRecommendations: jsonb("improvement_recommendations").default([]),
	recordDate: timestamp("record_date", { mode: 'string' }).notNull(),
	validUntil: timestamp("valid_until", { mode: 'string' }),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		idxBenchmarkPerformance: index("idx_benchmark_performance").using("btree", table.creatorId.asc().nullsLast().op("int4_ops"), table.percentileRank.asc().nullsLast().op("int4_ops")),
		idxCreatorBenchmarks: index("idx_creator_benchmarks").using("btree", table.creatorId.asc().nullsLast().op("text_ops"), table.category.asc().nullsLast().op("text_ops")),
		creatorPerformanceBenchmarksCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_performance_benchmarks_creator_id_fkey"
		}).onDelete("cascade"),
		creatorPerformanceBenchmarksCreatorIdCreatorProfilesIdF: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_performance_benchmarks_creator_id_creator_profiles_id_f"
		}).onDelete("cascade"),
		creatorPerformanceBenchmarksCategoryCheck: check("creator_performance_benchmarks_category_check", sql`category = ANY (ARRAY['engagement'::text, 'revenue'::text, 'client_satisfaction'::text, 'growth'::text, 'efficiency'::text])`),
		creatorPerformanceBenchmarksTrendDirectionCheck: check("creator_performance_benchmarks_trend_direction_check", sql`trend_direction = ANY (ARRAY['improving'::text, 'declining'::text, 'stable'::text])`),
	}
});

export const talentContactInquiries = pgTable("talent_contact_inquiries", {
	id: serial().primaryKey().notNull(),
	talentId: integer("talent_id").notNull(),
	talentName: varchar("talent_name", { length: 255 }).notNull(),
	talentType: varchar("talent_type", { length: 50 }).notNull(),
	name: varchar({ length: 255 }).notNull(),
	email: varchar({ length: 255 }).notNull(),
	company: varchar({ length: 255 }),
	phone: varchar({ length: 50 }),
	inquiryType: varchar("inquiry_type", { length: 100 }).notNull(),
	message: text().notNull(),
	sourceUrl: text("source_url"),
	status: varchar({ length: 50 }).default('new'),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
});

export const userProfiles = pgTable("user_profiles", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id").notNull(),
	role: varchar({ length: 50 }).notNull(),
	completionStatus: integer("completion_status").default(0),
	isActive: boolean("is_active").default(false),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		userProfilesUserIdFkey: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "user_profiles_user_id_fkey"
		}),
		userProfilesUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "user_profiles_user_id_users_id_fk"
		}),
		userProfilesUserIdKey: unique("user_profiles_user_id_key").on(table.userId),
	}
});

export const userAvailability = pgTable("user_availability", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id").notNull(),
	role: varchar({ length: 50 }).notNull(),
	regionalExpertise: text("regional_expertise"),
	marketsExperience: text("markets_experience"),
	territoriesUnavailable: text("territories_unavailable"),
	travelAvailability: boolean("travel_availability").default(true),
	typicalDayRate: varchar("typical_day_rate", { length: 100 }),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		idxUserAvailabilityUnique: index("idx_user_availability_unique").using("btree", table.userId.asc().nullsLast().op("int4_ops"), table.role.asc().nullsLast().op("text_ops")),
		userAvailabilityUserIdFkey: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "user_availability_user_id_fkey"
		}),
		userAvailabilityUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "user_availability_user_id_users_id_fk"
		}),
		userAvailabilityUserIdRoleKey: unique("user_availability_user_id_role_key").on(table.userId, table.role),
	}
});

export const userIntegrations = pgTable("user_integrations", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id").notNull(),
	role: varchar({ length: 50 }).notNull(),
	spotifyConnected: boolean("spotify_connected").default(false),
	spotifyData: jsonb("spotify_data"),
	instagramConnected: boolean("instagram_connected").default(false),
	instagramData: jsonb("instagram_data"),
	tiktokConnected: boolean("tiktok_connected").default(false),
	tiktokData: jsonb("tiktok_data"),
	youtubeConnected: boolean("youtube_connected").default(false),
	youtubeData: jsonb("youtube_data"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		idxUserIntegrationsUnique: index("idx_user_integrations_unique").using("btree", table.userId.asc().nullsLast().op("int4_ops"), table.role.asc().nullsLast().op("text_ops")),
		userIntegrationsUserIdFkey: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "user_integrations_user_id_fkey"
		}),
		userIntegrationsUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "user_integrations_user_id_users_id_fk"
		}),
		userIntegrationsUserIdRoleKey: unique("user_integrations_user_id_role_key").on(table.userId, table.role),
	}
});

export const creatorCreativeStyles = pgTable("creator_creative_styles", {
	id: serial().primaryKey().notNull(),
	creatorId: integer("creator_id").notNull(),
	visualStyles: jsonb("visual_styles").default([]),
	contentNiches: jsonb("content_niches").default([]),
	contentFormats: jsonb("content_formats").default([]),
	colorPalettes: jsonb("color_palettes").default([]),
	visualInfluences: jsonb("visual_influences").default([]),
	influencingCreators: jsonb("influencing_creators").default([]),
	referenceLinks: text("reference_links"),
	styleDescription: text("style_description"),
	audienceDemographics: text("audience_demographics"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		creatorCreativeStylesCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_creative_styles_creator_id_fkey"
		}),
		creatorCreativeStylesCreatorIdCreatorProfilesIdFk: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_creative_styles_creator_id_creator_profiles_id_fk"
		}),
	}
});

export const creatorBasicInfo = pgTable("creator_basic_info", {
	id: serial().primaryKey().notNull(),
	creatorId: integer("creator_id").notNull(),
	fullName: varchar("full_name", { length: 255 }),
	email: varchar({ length: 255 }),
	phone: varchar({ length: 50 }),
	city: varchar({ length: 100 }),
	country: varchar({ length: 100 }),
	profilePhoto: text("profile_photo"),
	eligibleUs: varchar("eligible_us", { length: 10 }),
	eligibilityDetails: text("eligibility_details"),
	yearsExperience: varchar("years_experience", { length: 20 }),
	currentlyRepresented: varchar("currently_represented", { length: 10 }),
	representationDetails: text("representation_details"),
	unionAffiliations: text("union_affiliations"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		creatorBasicInfoCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_basic_info_creator_id_fkey"
		}),
		creatorBasicInfoCreatorIdCreatorProfilesIdFk: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_basic_info_creator_id_creator_profiles_id_fk"
		}),
	}
});

export const creatorProfessionalLinks = pgTable("creator_professional_links", {
	id: serial().primaryKey().notNull(),
	creatorId: integer("creator_id").notNull(),
	website: text(),
	instagram: text(),
	tiktok: text(),
	youtube: text(),
	linkedin: text(),
	otherLinks: jsonb("other_links"),
	notableBrands: text("notable_brands"),
	awardsRecognition: text("awards_recognition"),
	followerMetrics: jsonb("follower_metrics"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		creatorProfessionalLinksCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_professional_links_creator_id_fkey"
		}),
		creatorProfessionalLinksCreatorIdCreatorProfilesIdFk: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_professional_links_creator_id_creator_profiles_id_fk"
		}),
	}
});

export const creatorProjectPreferences = pgTable("creator_project_preferences", {
	id: serial().primaryKey().notNull(),
	creatorId: integer("creator_id").notNull(),
	projectTypeRankings: jsonb("project_type_rankings"),
	brandCollaborationPreferences: jsonb("brand_collaboration_preferences").default([]),
	projectTypesAvoid: jsonb("project_types_avoid").default([]),
	projectScalePreference: text("project_scale_preference"),
	contentExclusivity: text("content_exclusivity"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		creatorProjectPreferencesCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_project_preferences_creator_id_fkey"
		}),
		creatorProjectPreferencesCreatorIdCreatorProfilesIdFk: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_project_preferences_creator_id_creator_profiles_id_fk"
		}),
	}
});

export const creatorWorkingStyles = pgTable("creator_working_styles", {
	id: serial().primaryKey().notNull(),
	creatorId: integer("creator_id").notNull(),
	contentPlanningStyle: text("content_planning_style"),
	brandGuidelinesApproach: text("brand_guidelines_approach"),
	clientCollaboration: text("client_collaboration"),
	revisionApproach: text("revision_approach"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		creatorWorkingStylesCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_working_styles_creator_id_fkey"
		}),
		creatorWorkingStylesCreatorIdCreatorProfilesIdFk: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_working_styles_creator_id_creator_profiles_id_fk"
		}),
	}
});

export const creatorQuestionnaires = pgTable("creator_questionnaires", {
	id: serial().primaryKey().notNull(),
	creatorId: integer("creator_id").notNull(),
	basicInfoId: integer("basic_info_id"),
	professionalLinksId: integer("professional_links_id"),
	creativeStyleId: integer("creative_style_id"),
	projectPreferenceId: integer("project_preference_id"),
	workingStyleId: integer("working_style_id"),
	availabilityId: integer("availability_id"),
	careerFocusId: integer("career_focus_id"),
	openEndedResponseId: integer("open_ended_response_id"),
	integrationsId: integer("integrations_id"),
	completedAt: timestamp("completed_at", { mode: 'string' }),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
	completionPercentage: integer("completion_percentage").default(0),
	embeddings: jsonb(),
}, (table) => {
	return {
		creatorQuestionnairesCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_questionnaires_creator_id_fkey"
		}),
		creatorQuestionnairesCreatorIdCreatorProfilesIdFk: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_questionnaires_creator_id_creator_profiles_id_fk"
		}),
	}
});

export const creatorCareerFocus = pgTable("creator_career_focus", {
	id: serial().primaryKey().notNull(),
	creatorId: integer("creator_id").notNull(),
	developmentAreas: jsonb("development_areas").default([]),
	growthStrategy: text("growth_strategy"),
	monetizationGoals: text("monetization_goals"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		creatorCareerFocusCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_career_focus_creator_id_fkey"
		}),
		creatorCareerFocusCreatorIdCreatorProfilesIdFk: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_career_focus_creator_id_creator_profiles_id_fk"
		}),
	}
});

export const creatorOpenEndedResponses = pgTable("creator_open_ended_responses", {
	id: serial().primaryKey().notNull(),
	creatorId: integer("creator_id").notNull(),
	personalCreativeProcess: text("personal_creative_process"),
	uniqueStrengths: text("unique_strengths"),
	idealProjectDescription: text("ideal_project_description"),
	creativeChallenges: text("creative_challenges"),
	additionalInformation: text("additional_information"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		creatorOpenEndedResponsesCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_open_ended_responses_creator_id_fkey"
		}),
		creatorOpenEndedResponsesCreatorIdCreatorProfilesIdFk: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_open_ended_responses_creator_id_creator_profiles_id_fk"
		}),
	}
});

export const editorBasicInfo = pgTable("editor_basic_info", {
	id: serial().primaryKey().notNull(),
	editorId: integer("editor_id").notNull(),
	fullName: varchar("full_name", { length: 255 }),
	email: varchar({ length: 255 }),
	phone: varchar({ length: 50 }),
	city: varchar({ length: 100 }),
	country: varchar({ length: 100 }),
	profilePhoto: text("profile_photo"),
	eligibleUs: varchar("eligible_us", { length: 10 }),
	eligibilityDetails: text("eligibility_details"),
	yearsExperience: varchar("years_experience", { length: 20 }),
	currentlyRepresented: varchar("currently_represented", { length: 10 }),
	representationDetails: text("representation_details"),
	unionAffiliations: text("union_affiliations"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		editorBasicInfoEditorIdFkey: foreignKey({
			columns: [table.editorId],
			foreignColumns: [editorProfiles.id],
			name: "editor_basic_info_editor_id_fkey"
		}),
		editorBasicInfoEditorIdEditorProfilesIdFk: foreignKey({
			columns: [table.editorId],
			foreignColumns: [editorProfiles.id],
			name: "editor_basic_info_editor_id_editor_profiles_id_fk"
		}),
	}
});

export const editorCreativeStyles = pgTable("editor_creative_styles", {
	id: serial().primaryKey().notNull(),
	editorId: integer("editor_id").notNull(),
	visualStyles: jsonb("visual_styles").default([]),
	editingSpecialties: jsonb("editing_specialties").default([]),
	softwareProficiency: jsonb("software_proficiency").default([]),
	editingPace: jsonb("editing_pace").default([]),
	colorPalettes: jsonb("color_palettes").default([]),
	visualInfluences: jsonb("visual_influences").default([]),
	influencingEditors: jsonb("influencing_editors").default([]),
	referenceLinks: text("reference_links"),
	styleDescription: text("style_description"),
	turnaroundSpeed: text("turnaround_speed"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		editorCreativeStylesEditorIdFkey: foreignKey({
			columns: [table.editorId],
			foreignColumns: [editorProfiles.id],
			name: "editor_creative_styles_editor_id_fkey"
		}),
		editorCreativeStylesEditorIdEditorProfilesIdFk: foreignKey({
			columns: [table.editorId],
			foreignColumns: [editorProfiles.id],
			name: "editor_creative_styles_editor_id_editor_profiles_id_fk"
		}),
	}
});

export const photographerCreativeStyles = pgTable("photographer_creative_styles", {
	id: serial().primaryKey().notNull(),
	photographerId: integer("photographer_id").notNull(),
	visualStyles: jsonb("visual_styles").default([]),
	photographySpecialties: jsonb("photography_specialties").default([]),
	technicalSkills: jsonb("technical_skills").default([]),
	colorPalettes: jsonb("color_palettes").default([]),
	visualInfluences: jsonb("visual_influences").default([]),
	influencingPhotographers: jsonb("influencing_photographers").default([]),
	referenceLinks: text("reference_links"),
	styleDescription: text("style_description"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		photographerCreativeStylesPhotographerIdFkey: foreignKey({
			columns: [table.photographerId],
			foreignColumns: [photographerProfiles.id],
			name: "photographer_creative_styles_photographer_id_fkey"
		}),
		photographerCreativeStylesPhotographerIdPhotographerProfi: foreignKey({
			columns: [table.photographerId],
			foreignColumns: [photographerProfiles.id],
			name: "photographer_creative_styles_photographer_id_photographer_profi"
		}),
	}
});

export const passwordResetTokens = pgTable("password_reset_tokens", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id").notNull(),
	token: text().notNull(),
	expiresAt: timestamp("expires_at", { mode: 'string' }).notNull(),
	used: boolean().default(false),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => {
	return {
		passwordResetTokensTokenKey: unique("password_reset_tokens_token_key").on(table.token),
	}
});

export const photographerQuestionnaires = pgTable("photographer_questionnaires", {
	id: serial().primaryKey().notNull(),
	photographerId: integer("photographer_id").notNull(),
	basicInfoId: integer("basic_info_id"),
	professionalLinksId: integer("professional_links_id"),
	creativeStyleId: integer("creative_style_id"),
	projectPreferenceId: integer("project_preference_id"),
	workingStyleId: integer("working_style_id"),
	availabilityId: integer("availability_id"),
	careerFocusId: integer("career_focus_id"),
	openEndedResponseId: integer("open_ended_response_id"),
	completedAt: timestamp("completed_at", { mode: 'string' }),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
	completionPercentage: integer("completion_percentage").default(0),
	embeddings: jsonb(),
}, (table) => {
	return {
		photographerQuestionnairesPhotographerIdFkey: foreignKey({
			columns: [table.photographerId],
			foreignColumns: [photographerProfiles.id],
			name: "photographer_questionnaires_photographer_id_fkey"
		}),
		photographerQuestionnairesPhotographerIdPhotographerProfil: foreignKey({
			columns: [table.photographerId],
			foreignColumns: [photographerProfiles.id],
			name: "photographer_questionnaires_photographer_id_photographer_profil"
		}),
	}
});

export const editorQuestionnaires = pgTable("editor_questionnaires", {
	id: serial().primaryKey().notNull(),
	editorId: integer("editor_id").notNull(),
	basicInfoId: integer("basic_info_id"),
	professionalLinksId: integer("professional_links_id"),
	creativeStyleId: integer("creative_style_id"),
	projectPreferenceId: integer("project_preference_id"),
	workingStyleId: integer("working_style_id"),
	availabilityId: integer("availability_id"),
	careerFocusId: integer("career_focus_id"),
	openEndedResponseId: integer("open_ended_response_id"),
	completedAt: timestamp("completed_at", { mode: 'string' }),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
	completionPercentage: integer("completion_percentage").default(0),
	embeddings: jsonb(),
}, (table) => {
	return {
		editorQuestionnairesEditorIdFkey: foreignKey({
			columns: [table.editorId],
			foreignColumns: [editorProfiles.id],
			name: "editor_questionnaires_editor_id_fkey"
		}),
		editorQuestionnairesEditorIdEditorProfilesIdFk: foreignKey({
			columns: [table.editorId],
			foreignColumns: [editorProfiles.id],
			name: "editor_questionnaires_editor_id_editor_profiles_id_fk"
		}),
	}
});

export const directorProfiles = pgTable("director_profiles", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id").notNull(),
	bio: text(),
	location: text(),
	website: text(),
	availableForWork: boolean("available_for_work").default(true),
	experienceLevel: text("experience_level"),
	portfolioUrls: jsonb("portfolio_urls"),
	reelUrl: text("reel_url"),
	gender: text(),
	nationality: text(),
	territories: jsonb().default([]),
	dayRate: integer("day_rate"),
	passports: jsonb(),
	instagramUrl: text("instagram_url"),
	snapchatUrl: text("snapchat_url"),
	phoneNumber: text("phone_number"),
	immigrationStatus: text("immigration_status"),
	photoUrl: text("photo_url"),
	agreementAccepted: boolean("agreement_accepted").default(false),
	agreementAcceptedDate: timestamp("agreement_accepted_date", { mode: 'string' }),
	lastAgreementReminderSent: timestamp("last_agreement_reminder_sent", { mode: 'string' }),
	agreementAcceptedByAdmin: boolean("agreement_accepted_by_admin").default(false),
	spotifyUsername: text("spotify_username"),
	allowPlaylistAnalysis: boolean("allow_playlist_analysis").default(false),
	reelThumbnailUrl: text("reel_thumbnail_url"),
	pressContent: text("press_content"),
	extendedBio: text("extended_bio"),
	contactInfo: text("contact_info"),
	visaDetails: jsonb("visa_details"),
	workRestrictions: text("work_restrictions"),
	signatureRequestId: text("signature_request_id"),
	signatureUrl: text("signature_url"),
	signatureRequestSent: boolean("signature_request_sent").default(false),
	signatureRequestCompleted: boolean("signature_request_completed").default(false),
	signatureCompletedAt: timestamp("signature_completed_at", { mode: 'string' }),
	signatureStatus: text("signature_status"),
	agreementVersion: varchar("agreement_version", { length: 50 }),
	spotifyConnected: boolean("spotify_connected").default(false),
	spotifyAccessToken: text("spotify_access_token"),
	spotifyRefreshToken: text("spotify_refresh_token"),
	spotifyTokenExpiry: timestamp("spotify_token_expiry", { mode: 'string' }),
	availableRegions: jsonb("available_regions").default([]),
	travelWillingness: text("travel_willingness").default('local'),
	remoteCapable: boolean("remote_capable").default(false),
	travelDayRateMultiplier: real("travel_day_rate_multiplier").default(1),
	yearsExperience: varchar("years_experience", { length: 20 }),
	eligibleUs: varchar("eligible_us", { length: 10 }),
	eligibilityDetails: text("eligibility_details"),
	currentlyRepresented: varchar("currently_represented", { length: 10 }),
	representationDetails: text("representation_details"),
	unionAffiliations: text("union_affiliations"),
	locationStrategy: text("location_strategy").default('anywhere'),
	preferredCountries: text("preferred_countries").array().default([""]),
	excludedCountries: text("excluded_countries").array().default([""]),
	homeBaseCountry: text("home_base_country"),
	homeBaseCity: text("home_base_city"),
	homeBaseLat: doublePrecision("home_base_lat"),
	homeBaseLng: doublePrecision("home_base_lng"),
	maxTravelDistance: integer("max_travel_distance"),
	remoteWorkAvailable: boolean("remote_work_available").default(false),
	locationNotes: text("location_notes"),
}, (table) => {
	return {
		directorProfilesUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "director_profiles_user_id_users_id_fk"
		}),
	}
});

export const projects = pgTable("projects", {
	id: serial().primaryKey().notNull(),
	clientId: integer("client_id").notNull(),
	title: text().notNull(),
	description: text().notNull(),
	budgetMin: integer("budget_min"),
	budgetMax: integer("budget_max"),
	projectType: text("project_type").array(),
	deadline: timestamp({ mode: 'string' }),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	status: text().default('draft').notNull(),
	brief: text(),
	creativeLinks: jsonb("creative_links"),
	location: text(),
	buildRequired: boolean("build_required").default(false),
	prelightDays: integer("prelight_days"),
	fullProductionBid: boolean("full_production_bid").default(false),
	awardDate: timestamp("award_date", { mode: 'string' }),
	background: text(),
	businessChallenge: text("business_challenge"),
	campaignObjectives: text("campaign_objectives"),
	targetAudience: text("target_audience"),
	keyInsights: text("key_insights"),
	campaignProposition: text("campaign_proposition"),
	toneAndManner: text("tone_and_manner"),
	deliverables: jsonb(),
	timing: text(),
	measurementCriteria: text("measurement_criteria"),
	additionalConsiderations: text("additional_considerations"),
	adminFeedback: text("admin_feedback"),
	extractedBudgetMin: integer("extracted_budget_min"),
	extractedBudgetMax: integer("extracted_budget_max"),
	extractedDeadline: date("extracted_deadline"),
	extractedProjectType: varchar("extracted_project_type", { length: 255 }),
	creativeDirection: text("creative_direction"),
	creativeDecks: jsonb("creative_decks").default([]),
	productionDocs: jsonb("production_docs").default([]),
	notes: text(),
	shootCountry: text("shoot_country"),
	shootCity: text("shoot_city"),
	shootLat: real("shoot_lat"),
	shootLng: real("shoot_lng"),
	allowRemote: boolean("allow_remote").default(false),
	localTalentPreferred: boolean("local_talent_preferred").default(false),
	shareWithCompany: boolean("share_with_company").default(false),
	sharedWithEmails: jsonb("shared_with_emails").default([]),
	rolesNeeded: text("roles_needed").array().default([""]),
	roleSelectionCompleted: boolean("role_selection_completed").default(false),
}, (table) => {
	return {
		projectsClientIdClientProfilesIdFk: foreignKey({
			columns: [table.clientId],
			foreignColumns: [clientProfiles.id],
			name: "projects_client_id_client_profiles_id_fk"
		}),
	}
});

export const availabilityCheckConfig = pgTable("availability_check_config", {
	id: serial().primaryKey().notNull(),
	projectType: varchar("project_type", { length: 255 }),
	locationPreferenceWeight: integer("location_preference_weight").default(20),
	legalRequirementWeight: integer("legal_requirement_weight").default(30),
	rateNegotiationEnabled: boolean("rate_negotiation_enabled").default(true),
	maxRateVariancePercent: integer("max_rate_variance_percent").default(20),
	autoDeclineOnLegalFail: boolean("auto_decline_on_legal_fail").default(false),
	requireLocationConfirmation: boolean("require_location_confirmation").default(true),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => {
	return {
		idxAvailabilityCheckConfigProjectType: index("idx_availability_check_config_project_type").using("btree", table.projectType.asc().nullsLast().op("text_ops")),
	}
});

export const editorProfiles = pgTable("editor_profiles", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id").notNull(),
	bio: text(),
	location: text(),
	website: text(),
	availableForWork: boolean("available_for_work").default(true),
	experienceLevel: text("experience_level"),
	portfolioUrls: jsonb("portfolio_urls").default([]),
	photoUrl: text("photo_url"),
	softwareProficiency: jsonb("software_proficiency").default({}),
	editingStyle: text("editing_style"),
	specialties: text().array().default([""]),
	colorGradingCapable: boolean("color_grading_capable").default(false),
	motionGraphicsCapable: boolean("motion_graphics_capable").default(false),
	soundDesignCapable: boolean("sound_design_capable").default(false),
	hardwareSetup: text("hardware_setup"),
	remoteCapable: boolean("remote_capable").default(true),
	gender: text(),
	nationality: text(),
	territories: text(),
	dayRate: integer("day_rate"),
	passports: jsonb().default([]),
	instagramUrl: text("instagram_url"),
	phoneNumber: text("phone_number"),
	immigrationStatus: text("immigration_status"),
	agreementAccepted: boolean("agreement_accepted").default(false),
	agreementAcceptedDate: timestamp("agreement_accepted_date", { mode: 'string' }),
	signatureRequestId: text("signature_request_id"),
	signatureUrl: text("signature_url"),
	signatureStatus: text("signature_status").default('not_started'),
	signatureCompletedAt: timestamp("signature_completed_at", { mode: 'string' }),
	pressContent: text("press_content"),
	extendedBio: text("extended_bio"),
	contactInfo: text("contact_info"),
	visaDetails: jsonb("visa_details").default({}),
	workRestrictions: text("work_restrictions"),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	locationStrategy: text("location_strategy").default('anywhere'),
	preferredCountries: text("preferred_countries").array().default([""]),
	excludedCountries: text("excluded_countries").array().default([""]),
	homeBaseCountry: text("home_base_country"),
	homeBaseCity: text("home_base_city"),
	homeBaseLat: doublePrecision("home_base_lat"),
	homeBaseLng: doublePrecision("home_base_lng"),
	maxTravelDistance: integer("max_travel_distance"),
	remoteWorkAvailable: boolean("remote_work_available").default(false),
	locationNotes: text("location_notes"),
}, (table) => {
	return {
		idxEditorProfilesAvailable: index("idx_editor_profiles_available").using("btree", table.availableForWork.asc().nullsLast().op("bool_ops")),
		idxEditorProfilesLocation: index("idx_editor_profiles_location").using("btree", table.location.asc().nullsLast().op("text_ops")),
		idxEditorProfilesUserId: index("idx_editor_profiles_user_id").using("btree", table.userId.asc().nullsLast().op("int4_ops")),
		editorProfilesUserIdFkey: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "editor_profiles_user_id_fkey"
		}),
		editorProfilesUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "editor_profiles_user_id_users_id_fk"
		}),
		editorProfilesUserIdKey: unique("editor_profiles_user_id_key").on(table.userId),
		editorProfilesExperienceLevelCheck: check("editor_profiles_experience_level_check", sql`experience_level = ANY (ARRAY['emerging'::text, 'mid-level'::text, 'established'::text, 'veteran'::text])`),
	}
});

export const availabilityEmailTemplates = pgTable("availability_email_templates", {
	id: serial().primaryKey().notNull(),
	templateKey: varchar("template_key", { length: 255 }).notNull(),
	templateName: varchar("template_name", { length: 255 }).notNull(),
	subject: varchar({ length: 500 }),
	bodyTemplate: text("body_template"),
	variables: jsonb(),
	isActive: boolean("is_active").default(true),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => {
	return {
		idxAvailabilityEmailTemplatesKey: index("idx_availability_email_templates_key").using("btree", table.templateKey.asc().nullsLast().op("text_ops")),
		availabilityEmailTemplatesTemplateKeyKey: unique("availability_email_templates_template_key_key").on(table.templateKey),
	}
});

export const creatorProfiles = pgTable("creator_profiles", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id").notNull(),
	displayName: text("display_name").notNull(),
	bio: text(),
	shortBio: text("short_bio"),
	location: text(),
	website: text(),
	availableForWork: boolean("available_for_work").default(true),
	experienceLevel: text("experience_level").default('emerging'),
	creatorType: text("creator_type").default('content_creator'),
	primaryPlatform: text("primary_platform").notNull(),
	contentNiche: text("content_niche").array().default([""]).notNull(),
	secondaryNiches: text("secondary_niches").array().default([""]),
	totalFollowers: integer("total_followers").default(0),
	avgEngagementRate: numeric("avg_engagement_rate", { precision: 5, scale:  2 }).default('0'),
	audienceDemographics: jsonb("audience_demographics"),
	turnaroundTime: text("turnaround_time").default('3-5days'),
	responseTime: text("response_time").default('24h'),
	preferredBrands: text("preferred_brands").array().default([""]),
	avoidBrands: text("avoid_brands").array().default([""]),
	languages: text().array().default(["English"]),
	captionLanguages: text("caption_languages").array().default(["English"]),
	baseContentRate: integer("base_content_rate"),
	preferredDealStructure: text("preferred_deal_structure").default('flexible'),
	minProjectBudget: integer("min_project_budget"),
	hasMediaKit: boolean("has_media_kit").default(false),
	mediaKitUrl: text("media_kit_url"),
	hasRateCard: boolean("has_rate_card").default(false),
	rateCardUrl: text("rate_card_url"),
	commercialExperience: boolean("commercial_experience").default(false),
	traditionalMediaInterest: boolean("traditional_media_interest").default(false),
	completedBrandDeals: integer("completed_brand_deals").default(0),
	totalEarnings: integer("total_earnings").default(0),
	availableRegions: jsonb("available_regions").default([]),
	travelWillingness: text("travel_willingness").default('local_only'),
	remoteContentCapable: boolean("remote_content_capable").default(true),
	verifiedStatus: jsonb("verified_status").default({}),
	specialAccess: jsonb("special_access").default([]),
	agreementAccepted: boolean("agreement_accepted").default(false),
	agreementAcceptedDate: timestamp("agreement_accepted_date", { mode: 'string' }),
	agreementVersion: text("agreement_version"),
	signatureRequestId: text("signature_request_id"),
	signatureUrl: text("signature_url"),
	signatureStatus: text("signature_status").default('not_started'),
	signatureCompletedAt: timestamp("signature_completed_at", { mode: 'string' }),
	profileCompleteness: integer("profile_completeness").default(0),
	lastActiveAt: timestamp("last_active_at", { mode: 'string' }).defaultNow(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
	locationStrategy: text("location_strategy").default('anywhere'),
	preferredCountries: text("preferred_countries").array().default([""]),
	excludedCountries: text("excluded_countries").array().default([""]),
	homeBaseCountry: text("home_base_country"),
	homeBaseCity: text("home_base_city"),
	homeBaseLat: doublePrecision("home_base_lat"),
	homeBaseLng: doublePrecision("home_base_lng"),
	maxTravelDistance: integer("max_travel_distance"),
	remoteWorkAvailable: boolean("remote_work_available").default(false),
	locationNotes: text("location_notes"),
}, (table) => {
	return {
		creatorProfilesUserIdFkey: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "creator_profiles_user_id_fkey"
		}),
		creatorProfilesUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "creator_profiles_user_id_users_id_fk"
		}),
		creatorProfilesUserIdKey: unique("creator_profiles_user_id_key").on(table.userId),
	}
});

export const creativeAvailabilityChecks = pgTable("creative_availability_checks", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	userId: integer("user_id").notNull(),
	role: text().notNull(),
	status: text().default('pending'),
	requestSentAt: timestamp("request_sent_at", { mode: 'string' }),
	responseReceivedAt: timestamp("response_received_at", { mode: 'string' }),
	message: text(),
	creativeResponse: text("creative_response"),
	hasCalendarConflict: boolean("has_calendar_conflict").default(false),
	conflictDates: jsonb("conflict_dates").default([]),
	responseDeadline: timestamp("response_deadline", { mode: 'string' }),
	remindersSent: integer("reminders_sent").default(0),
	lastReminderSent: timestamp("last_reminder_sent", { mode: 'string' }),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	workLocation: text("work_location"),
	workCountry: text("work_country"),
	workCity: text("work_city"),
	requiresWorkAuthorization: boolean("requires_work_authorization").default(false),
	legalEligibilityConfirmed: boolean("legal_eligibility_confirmed").default(false),
	locationAccepted: boolean("location_accepted").default(false),
	grossRate: integer("gross_rate"),
	platformCommission: integer("platform_commission").default(1000),
	netRate: integer("net_rate"),
	talentDayRate: integer("talent_day_rate"),
	rateAccepted: boolean("rate_accepted").default(false),
	interestLevel: text("interest_level").default('pending'),
	interestNotes: text("interest_notes"),
}, (table) => {
	return {
		idxCreativeAvailabilityProjectId: index("idx_creative_availability_project_id").using("btree", table.projectId.asc().nullsLast().op("int4_ops")),
		idxCreativeAvailabilityStatus: index("idx_creative_availability_status").using("btree", table.status.asc().nullsLast().op("text_ops")),
		idxCreativeAvailabilityUserRole: index("idx_creative_availability_user_role").using("btree", table.userId.asc().nullsLast().op("int4_ops"), table.role.asc().nullsLast().op("int4_ops")),
		creativeAvailabilityChecksProjectIdFkey: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "creative_availability_checks_project_id_fkey"
		}).onDelete("cascade"),
		creativeAvailabilityChecksUserIdFkey: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "creative_availability_checks_user_id_fkey"
		}),
		creativeAvailabilityChecksProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "creative_availability_checks_project_id_projects_id_fk"
		}),
		creativeAvailabilityChecksUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "creative_availability_checks_user_id_users_id_fk"
		}),
	}
});

export const notificationQueue = pgTable("notification_queue", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id").notNull(),
	templateId: integer("template_id"),
	title: text().notNull(),
	message: text().notNull(),
	category: text().notNull(),
	priority: text().notNull(),
	channels: text().array().notNull(),
	data: jsonb().default({}),
	scheduledFor: timestamp("scheduled_for", { mode: 'string' }).defaultNow().notNull(),
	status: text().default('pending'),
	attempts: integer().default(0),
	maxAttempts: integer("max_attempts").default(3),
	pushResult: jsonb("push_result"),
	emailResult: jsonb("email_result"),
	smsResult: jsonb("sms_result"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	processedAt: timestamp("processed_at", { mode: 'string' }),
	sentAt: timestamp("sent_at", { mode: 'string' }),
	failedAt: timestamp("failed_at", { mode: 'string' }),
}, (table) => {
	return {
		idxNotificationQueueScheduled: index("idx_notification_queue_scheduled").using("btree", table.scheduledFor.asc().nullsLast().op("timestamp_ops")),
		idxNotificationQueueScheduledFor: index("idx_notification_queue_scheduled_for").using("btree", table.scheduledFor.asc().nullsLast().op("timestamp_ops")),
		idxNotificationQueueStatus: index("idx_notification_queue_status").using("btree", table.status.asc().nullsLast().op("text_ops")),
		idxNotificationQueueUserId: index("idx_notification_queue_user_id").using("btree", table.userId.asc().nullsLast().op("int4_ops")),
		notificationQueueUserIdFkey: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "notification_queue_user_id_fkey"
		}),
		notificationQueueTemplateIdFkey: foreignKey({
			columns: [table.templateId],
			foreignColumns: [notificationTemplates.id],
			name: "notification_queue_template_id_fkey"
		}),
		notificationQueueUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "notification_queue_user_id_users_id_fk"
		}),
		notificationQueueTemplateIdNotificationTemplatesIdFk: foreignKey({
			columns: [table.templateId],
			foreignColumns: [notificationTemplates.id],
			name: "notification_queue_template_id_notification_templates_id_fk"
		}),
	}
});

export const notificationHistory = pgTable("notification_history", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id").notNull(),
	queueId: integer("queue_id"),
	title: text().notNull(),
	message: text().notNull(),
	category: text().notNull(),
	priority: text().notNull(),
	channel: text().notNull(),
	onesignalNotificationId: text("onesignal_notification_id"),
	onesignalExternalId: text("onesignal_external_id"),
	status: text().notNull(),
	read: boolean().default(false),
	readAt: timestamp("read_at", { mode: 'string' }),
	clicked: boolean().default(false),
	clickedAt: timestamp("clicked_at", { mode: 'string' }),
	data: jsonb().default({}),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	deliveredAt: timestamp("delivered_at", { mode: 'string' }),
}, (table) => {
	return {
		idxNotificationHistoryCategory: index("idx_notification_history_category").using("btree", table.category.asc().nullsLast().op("text_ops")),
		idxNotificationHistoryCreatedAt: index("idx_notification_history_created_at").using("btree", table.createdAt.asc().nullsLast().op("timestamp_ops")),
		idxNotificationHistoryUserId: index("idx_notification_history_user_id").using("btree", table.userId.asc().nullsLast().op("int4_ops")),
		notificationHistoryUserIdFkey: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "notification_history_user_id_fkey"
		}),
		notificationHistoryQueueIdFkey: foreignKey({
			columns: [table.queueId],
			foreignColumns: [notificationQueue.id],
			name: "notification_history_queue_id_fkey"
		}),
		notificationHistoryUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "notification_history_user_id_users_id_fk"
		}),
		notificationHistoryQueueIdNotificationQueueIdFk: foreignKey({
			columns: [table.queueId],
			foreignColumns: [notificationQueue.id],
			name: "notification_history_queue_id_notification_queue_id_fk"
		}),
	}
});

export const onesignalPlayers = pgTable("onesignal_players", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id").notNull(),
	playerId: text("player_id").notNull(),
	deviceType: text("device_type").notNull(),
	deviceModel: text("device_model"),
	deviceOs: text("device_os"),
	appVersion: text("app_version"),
	isActive: boolean("is_active").default(true),
	lastSeen: timestamp("last_seen", { mode: 'string' }).defaultNow().notNull(),
	timezone: text(),
	language: text(),
	country: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		idxOnesignalPlayersActive: index("idx_onesignal_players_active").using("btree", table.isActive.asc().nullsLast().op("bool_ops")),
		idxOnesignalPlayersPlayerId: index("idx_onesignal_players_player_id").using("btree", table.playerId.asc().nullsLast().op("text_ops")),
		idxOnesignalPlayersUserId: index("idx_onesignal_players_user_id").using("btree", table.userId.asc().nullsLast().op("int4_ops")),
		onesignalPlayersUserIdFkey: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "onesignal_players_user_id_fkey"
		}),
		onesignalPlayersUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "onesignal_players_user_id_users_id_fk"
		}),
		onesignalPlayersPlayerIdKey: unique("onesignal_players_player_id_key").on(table.playerId),
	}
});

export const photographerProfiles = pgTable("photographer_profiles", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id").notNull(),
	bio: text(),
	location: text(),
	website: text(),
	availableForWork: boolean("available_for_work").default(true),
	experienceLevel: text("experience_level"),
	portfolioUrls: jsonb("portfolio_urls").default([]),
	photoUrl: text("photo_url"),
	specialty: text().array().default([""]),
	equipmentList: jsonb("equipment_list").default({}),
	studioAccess: boolean("studio_access").default(false),
	studioLocation: text("studio_location"),
	portfolioWebsite: text("portfolio_website"),
	publicationCredits: jsonb("publication_credits").default([]),
	shootingStyle: text("shooting_style"),
	postProductionCapable: boolean("post_production_capable").default(true),
	gender: text(),
	nationality: text(),
	territories: text(),
	dayRate: integer("day_rate"),
	passports: jsonb().default([]),
	instagramUrl: text("instagram_url"),
	snapchatUrl: text("snapchat_url"),
	phoneNumber: text("phone_number"),
	immigrationStatus: text("immigration_status"),
	agreementAccepted: boolean("agreement_accepted").default(false),
	agreementAcceptedDate: timestamp("agreement_accepted_date", { mode: 'string' }),
	agreementAcceptedByAdmin: boolean("agreement_accepted_by_admin").default(false),
	agreementVersion: text("agreement_version"),
	signatureRequestId: text("signature_request_id"),
	signatureUrl: text("signature_url"),
	signatureStatus: text("signature_status").default('not_started'),
	signatureCompletedAt: timestamp("signature_completed_at", { mode: 'string' }),
	pressContent: text("press_content"),
	extendedBio: text("extended_bio"),
	contactInfo: text("contact_info"),
	visaDetails: jsonb("visa_details").default({}),
	workRestrictions: text("work_restrictions"),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	locationStrategy: text("location_strategy").default('anywhere'),
	preferredCountries: text("preferred_countries").array().default([""]),
	excludedCountries: text("excluded_countries").array().default([""]),
	homeBaseCountry: text("home_base_country"),
	homeBaseCity: text("home_base_city"),
	homeBaseLat: doublePrecision("home_base_lat"),
	homeBaseLng: doublePrecision("home_base_lng"),
	maxTravelDistance: integer("max_travel_distance"),
	remoteWorkAvailable: boolean("remote_work_available").default(false),
	locationNotes: text("location_notes"),
	questionnaireCompleted: boolean("questionnaire_completed").default(false),
	questionnaireCompletedAt: timestamp("questionnaire_completed_at", { mode: 'string' }),
}, (table) => {
	return {
		idxPhotographerProfilesAvailable: index("idx_photographer_profiles_available").using("btree", table.availableForWork.asc().nullsLast().op("bool_ops")),
		idxPhotographerProfilesLocation: index("idx_photographer_profiles_location").using("btree", table.location.asc().nullsLast().op("text_ops")),
		idxPhotographerProfilesUserId: index("idx_photographer_profiles_user_id").using("btree", table.userId.asc().nullsLast().op("int4_ops")),
		photographerProfilesUserIdFkey: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "photographer_profiles_user_id_fkey"
		}),
		photographerProfilesUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "photographer_profiles_user_id_users_id_fk"
		}),
		photographerProfilesUserIdKey: unique("photographer_profiles_user_id_key").on(table.userId),
		photographerProfilesExperienceLevelCheck: check("photographer_profiles_experience_level_check", sql`experience_level = ANY (ARRAY['emerging'::text, 'mid-level'::text, 'established'::text, 'veteran'::text])`),
	}
});

export const creatorTags = pgTable("creator_tags", {
	id: serial().primaryKey().notNull(),
	creatorId: integer("creator_id").notNull(),
	tagId: integer("tag_id").notNull(),
}, (table) => {
	return {
		creatorTagsCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_tags_creator_id_fkey"
		}),
		creatorTagsTagIdFkey: foreignKey({
			columns: [table.tagId],
			foreignColumns: [tags.id],
			name: "creator_tags_tag_id_fkey"
		}),
		creatorTagsCreatorIdCreatorProfilesIdFk: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_tags_creator_id_creator_profiles_id_fk"
		}),
		creatorTagsTagIdTagsIdFk: foreignKey({
			columns: [table.tagId],
			foreignColumns: [tags.id],
			name: "creator_tags_tag_id_tags_id_fk"
		}),
		creatorTagsCreatorIdTagIdKey: unique("creator_tags_creator_id_tag_id_key").on(table.creatorId, table.tagId),
	}
});

export const aiMatchingConfigurations = pgTable("ai_matching_configurations", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	batchSize: integer("batch_size").default(20),
	minMatchScore: numeric("min_match_score", { precision: 3, scale:  2 }).default('0.85'),
	dayRateVariance: numeric("day_rate_variance", { precision: 3, scale:  2 }).default('0.15'),
	createdBy: integer("created_by").notNull(),
	status: text().default('pending'),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		idxAiMatchingProjectId: index("idx_ai_matching_project_id").using("btree", table.projectId.asc().nullsLast().op("int4_ops")),
		idxAiMatchingStatus: index("idx_ai_matching_status").using("btree", table.status.asc().nullsLast().op("text_ops")),
		aiMatchingConfigurationsProjectIdFkey: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "ai_matching_configurations_project_id_fkey"
		}),
		aiMatchingConfigurationsCreatedByFkey: foreignKey({
			columns: [table.createdBy],
			foreignColumns: [users.id],
			name: "ai_matching_configurations_created_by_fkey"
		}),
		aiMatchingConfigurationsProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "ai_matching_configurations_project_id_projects_id_fk"
		}),
		aiMatchingConfigurationsCreatedByUsersIdFk: foreignKey({
			columns: [table.createdBy],
			foreignColumns: [users.id],
			name: "ai_matching_configurations_created_by_users_id_fk"
		}),
	}
});

export const performanceCache = pgTable("performance_cache", {
	id: serial().primaryKey().notNull(),
	cacheKey: text("cache_key").notNull(),
	cacheData: jsonb("cache_data").notNull(),
	documentHash: text("document_hash"),
	expiresAt: timestamp("expires_at", { mode: 'string' }).notNull(),
	hitCount: integer("hit_count").default(0),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		performanceCacheCacheKeyUnique: unique("performance_cache_cache_key_unique").on(table.cacheKey),
	}
});

export const sessions = pgTable("sessions", {
	sid: varchar().primaryKey().notNull(),
	sess: jsonb().notNull(),
	expire: timestamp({ mode: 'string' }).notNull(),
}, (table) => {
	return {
		idxSessionExpire: index("IDX_session_expire").using("btree", table.expire.asc().nullsLast().op("timestamp_ops")),
	}
});

export const availabilityChecks = pgTable("availability_checks", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	directorId: integer("director_id").notNull(),
	role: text().default('director').notNull(),
	status: text().default('pending').notNull(),
	requestSentAt: timestamp("request_sent_at", { mode: 'string' }),
	responseReceivedAt: timestamp("response_received_at", { mode: 'string' }),
	message: text(),
	directorResponse: text("director_response"),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`).notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`).notNull(),
	hasCalendarConflict: boolean("has_calendar_conflict").default(false),
	conflictDates: jsonb("conflict_dates"),
	responseDeadline: timestamp("response_deadline", { mode: 'string' }),
	remindersSent: integer("reminders_sent").default(0),
	lastReminderSent: timestamp("last_reminder_sent", { mode: 'string' }),
	workLocation: text("work_location"),
	workCountry: text("work_country"),
	workCity: text("work_city"),
	requiresWorkAuthorization: boolean("requires_work_authorization").default(false),
	legalEligibilityConfirmed: boolean("legal_eligibility_confirmed").default(false),
	locationAccepted: boolean("location_accepted").default(false),
	grossRate: numeric("gross_rate", { precision: 10, scale:  2 }),
	platformCommission: numeric("platform_commission", { precision: 10, scale:  2 }).default('1000'),
	netRate: numeric("net_rate", { precision: 10, scale:  2 }),
	talentDayRate: numeric("talent_day_rate", { precision: 10, scale:  2 }),
	rateAccepted: boolean("rate_accepted").default(false),
	interestLevel: text("interest_level").default('pending'),
	interestNotes: text("interest_notes"),
	declineReason: text("decline_reason"),
	declineReasonDetails: text("decline_reason_details"),
	workLocationPreference: text("work_location_preference").default('on_location'),
	workLocationCountry: text("work_location_country"),
	workLocationCity: text("work_location_city"),
	workLocationLat: real("work_location_lat"),
	workLocationLng: real("work_location_lng"),
	locationNotes: text("location_notes"),
	interestedStatus: text("interested_status").default('pending'),
	legalCountry: text("legal_country"),
	workPermitStatus: text("work_permit_status"),
	taxStatus: text("tax_status"),
	legalNotes: text("legal_notes"),
	hasWorkPermit: boolean("has_work_permit").default(false),
	workPermitDetails: text("work_permit_details"),
	proposedDayRate: integer("proposed_day_rate"),
	proposedTotalFee: integer("proposed_total_fee"),
	proposedGrossRate: integer("proposed_gross_rate"),
	proposedNetRate: integer("proposed_net_rate"),
	finalGrossRate: integer("final_gross_rate"),
	finalNetRate: integer("final_net_rate"),
	rateCurrency: text("rate_currency").default('USD'),
	rateNotes: text("rate_notes"),
	finalRateConfirmed: boolean("final_rate_confirmed").default(false),
	cancelledAt: timestamp("cancelled_at", { mode: 'string' }),
	cancelledByUserId: integer("cancelled_by_user_id"),
	rateBelowPreference: boolean("rate_below_preference").default(false),
	emailSentAt: timestamp("email_sent_at", { mode: 'string' }),
	emailOpenedAt: timestamp("email_opened_at", { mode: 'string' }),
	responseTime: interval("response_time"),
	internalNotes: text("internal_notes"),
	cancelledReason: text("cancelled_reason"),
	platformCommissionBasisPoints: integer("platform_commission_basis_points"),
	totalProjectFee: integer("total_project_fee"),
	talentShareBasisPoints: integer("talent_share_basis_points"),
	platformFee: integer("platform_fee"),
	talentNetFee: integer("talent_net_fee"),
	paymentTerms: text("payment_terms"),
	paymentSchedule: text("payment_schedule"),
	contractType: text("contract_type"),
	confidentialityLevel: text("confidentiality_level"),
	usageRights: text("usage_rights"),
	counterRate: integer("counter_rate"),
	talentResponse: text("talent_response"),
	talentComments: text("talent_comments"),
	adminNotes: text("admin_notes"),
	negotiationStatus: text("negotiation_status"),
	alternativeDates: text("alternative_dates"),
	equipmentAvailable: boolean("equipment_available").default(false),
	teamSizeRequested: integer("team_size_requested"),
	collaborationPreference: text("collaboration_preference"),
	additionalRequirements: text("additional_requirements"),
	clientBudgetRange: text("client_budget_range"),
	firstReminderSentAt: timestamp("first_reminder_sent_at", { mode: 'string' }),
	secondReminderSentAt: timestamp("second_reminder_sent_at", { mode: 'string' }),
	unableToWorkDates: text("unable_to_work_dates"),
	alternativeTalentSuggested: text("alternative_talent_suggested"),
	availableFrom: date("available_from"),
	availableTo: date("available_to"),
	partialAvailability: boolean("partial_availability").default(false),
	availabilityNotes: text("availability_notes"),
	emailSent: boolean("email_sent").default(false),
	emailClickedAt: timestamp("email_clicked_at", { mode: 'string' }),
	formSubmittedAt: timestamp("form_submitted_at", { mode: 'string' }),
	interestConfirmedAt: timestamp("interest_confirmed_at", { mode: 'string' }),
	talentId: integer("talent_id"),
	talentType: text("talent_type"),
	proposedTimeline: text("proposed_timeline"),
	treatmentSubmitted: boolean("treatment_submitted").default(false),
	treatmentUrl: text("treatment_url"),
	treatmentSubmittedAt: timestamp("treatment_submitted_at", { mode: 'string' }),
	quotedRate: integer("quoted_rate"),
	netRateForTalent: integer("net_rate_for_talent"),
	rateGrossMargin: integer("rate_gross_margin"),
	legalConfirmationRequired: boolean("legal_confirmation_required").default(false),
	legalConfirmationReceived: boolean("legal_confirmation_received").default(false),
	legalConfirmationReceivedAt: timestamp("legal_confirmation_received_at", { mode: 'string' }),
	signatureBuildId: text("signature_build_id"),
	signatureCompleted: boolean("signature_completed").default(false),
	signatureCompletedAt: timestamp("signature_completed_at", { mode: 'string' }),
	workLocationState: text("work_location_state"),
	remoteWorkOffered: boolean("remote_work_offered").default(false),
	travelRequired: boolean("travel_required").default(false),
	travelDetails: text("travel_details"),
	accommodationProvided: boolean("accommodation_provided").default(false),
	accommodationDetails: text("accommodation_details"),
	expensesReimbursement: boolean("expenses_reimbursement").default(false),
	perDiemAmount: integer("per_diem_amount"),
	declinedReason: text("declined_reason"),
	reminderSentAt: timestamp("reminder_sent_at", { mode: 'string' }),
	compatibilityScore: real("compatibility_score"),
	matchingFactors: jsonb("matching_factors"),
	selectedForShortlist: boolean("selected_for_shortlist").default(false),
	clientFeedback: text("client_feedback"),
	finalOutcome: text("final_outcome"),
}, (table) => {
	return {
		availabilityChecksProjectIdFkey: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "availability_checks_project_id_fkey"
		}),
		availabilityChecksDirectorIdFkey: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "availability_checks_director_id_fkey"
		}),
		availabilityChecksProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "availability_checks_project_id_projects_id_fk"
		}),
		availabilityChecksDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "availability_checks_director_id_director_profiles_id_fk"
		}),
	}
});

export const signatureRequests = pgTable("signature_requests", {
	id: serial().primaryKey().notNull(),
	documentId: text("document_id").notNull(),
	userId: integer("user_id").notNull(),
	userType: text("user_type").notNull(),
	status: text().default('created').notNull(),
	embeddedSigningUrl: text("embedded_signing_url"),
	agreementType: text("agreement_type").notNull(),
	agreementVersion: text("agreement_version"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		signatureRequestsUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "signature_requests_user_id_users_id_fk"
		}),
		signatureRequestsDocumentIdUnique: unique("signature_requests_document_id_unique").on(table.documentId),
	}
});

export const directorProjectInterests = pgTable("director_project_interests", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	directorId: integer("director_id").notNull(),
	availabilityStatus: text("availability_status").default('tentative'),
	interestStatus: text("interest_status").default('no_response'),
	responseDate: timestamp("response_date", { mode: 'string' }),
	invitationSentDate: timestamp("invitation_sent_date", { mode: 'string' }),
	followUpSentDate: timestamp("follow_up_sent_date", { mode: 'string' }),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	availableFrom: date("available_from"),
	availableTo: date("available_to"),
	additionalNotes: text("additional_notes"),
}, (table) => {
	return {
		directorProjectInterestsProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "director_project_interests_project_id_projects_id_fk"
		}),
		directorProjectInterestsDirectorIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorId],
			foreignColumns: [directorProfiles.id],
			name: "director_project_interests_director_id_director_profiles_id_fk"
		}),
	}
});

export const reelFeedback = pgTable("reel_feedback", {
	id: serial().primaryKey().notNull(),
	directorProfileId: integer("director_profile_id").notNull(),
	userId: integer("user_id").notNull(),
	projectId: integer("project_id"),
	feedbackType: text("feedback_type").notNull(),
	notes: text(),
	timestamp: timestamp({ mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		reelFeedbackDirectorProfileIdDirectorProfilesIdFk: foreignKey({
			columns: [table.directorProfileId],
			foreignColumns: [directorProfiles.id],
			name: "reel_feedback_director_profile_id_director_profiles_id_fk"
		}),
		reelFeedbackUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "reel_feedback_user_id_users_id_fk"
		}),
		reelFeedbackProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "reel_feedback_project_id_projects_id_fk"
		}),
	}
});

export const photographerUnavailableDates = pgTable("photographer_unavailable_dates", {
	id: serial().primaryKey().notNull(),
	photographerId: integer("photographer_id").notNull(),
	startDate: date("start_date").notNull(),
	endDate: date("end_date").notNull(),
	reason: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		photographerUnavailableDatesPhotographerIdFkey: foreignKey({
			columns: [table.photographerId],
			foreignColumns: [photographerProfiles.id],
			name: "photographer_unavailable_dates_photographer_id_fkey"
		}),
	}
});

export const editorUnavailableDates = pgTable("editor_unavailable_dates", {
	id: serial().primaryKey().notNull(),
	editorId: integer("editor_id").notNull(),
	startDate: date("start_date").notNull(),
	endDate: date("end_date").notNull(),
	reason: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => {
	return {
		editorUnavailableDatesEditorIdFkey: foreignKey({
			columns: [table.editorId],
			foreignColumns: [editorProfiles.id],
			name: "editor_unavailable_dates_editor_id_fkey"
		}).onDelete("cascade"),
	}
});

export const clientProfiles = pgTable("client_profiles", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id").notNull(),
	companyName: text("company_name").notNull(),
	industry: text(),
	website: text(),
	companySize: text("company_size"),
	companyId: integer("company_id"),
	useCompanyResources: boolean("use_company_resources").default(false),
	signatureRequestId: text("signature_request_id"),
	signatureUrl: text("signature_url"),
	signatureRequestSent: boolean("signature_request_sent").default(false),
	signatureRequestCompleted: boolean("signature_request_completed").default(false),
	signatureCompletedAt: timestamp("signature_completed_at", { mode: 'string' }),
	signatureStatus: text("signature_status"),
	agreementAccepted: boolean("agreement_accepted").default(false),
	agreementAcceptedDate: timestamp("agreement_accepted_date", { mode: 'string' }),
	cellPhone: text("cell_phone"),
	businessPhone: text("business_phone"),
	bio: text(),
	location: text(),
	phoneNumber: text("phone_number"),
	emailNotifications: boolean("email_notifications").default(true),
	pushNotifications: boolean("push_notifications").default(true),
	smsNotifications: boolean("sms_notifications").default(false),
	projectUpdates: boolean("project_updates").default(true),
	marketingEmails: boolean("marketing_emails").default(false),
}, (table) => {
	return {
		clientProfilesUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "client_profiles_user_id_users_id_fk"
		}),
		clientProfilesCompanyIdCompaniesIdFk: foreignKey({
			columns: [table.companyId],
			foreignColumns: [companies.id],
			name: "client_profiles_company_id_companies_id_fk"
		}),
	}
});

export const projectMetrics = pgTable("project_metrics", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	briefSubmissionDate: timestamp("brief_submission_date", { mode: 'string' }),
	aiMatchingDate: timestamp("ai_matching_date", { mode: 'string' }),
	adminReviewDate: timestamp("admin_review_date", { mode: 'string' }),
	clientShortlistDate: timestamp("client_shortlist_date", { mode: 'string' }),
	treatmentsReceivedDate: timestamp("treatments_received_date", { mode: 'string' }),
	winnerSelectedDate: timestamp("winner_selected_date", { mode: 'string' }),
	projectCompletedDate: timestamp("project_completed_date", { mode: 'string' }),
	totalDirectorsMatched: integer("total_directors_matched"),
	totalDirectorsInterested: integer("total_directors_interested"),
	totalDirectorsShortlisted: integer("total_directors_shortlisted"),
	totalTreatmentsSubmitted: integer("total_treatments_submitted"),
	clientSatisfactionScore: integer("client_satisfaction_score"),
	directorSatisfactionScore: integer("director_satisfaction_score"),
	projectSuccessNotes: text("project_success_notes"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		projectMetricsProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "project_metrics_project_id_projects_id_fk"
		}),
	}
});

export const notificationPreferences = pgTable("notification_preferences", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id").notNull(),
	globalEnabled: boolean("global_enabled").default(true),
	quietHoursStart: text("quiet_hours_start").default('22:00'),
	quietHoursEnd: text("quiet_hours_end").default('08:00'),
	timezone: text().default('UTC'),
	projectUpdatesEnabled: boolean("project_updates_enabled").default(true),
	messagesEnabled: boolean("messages_enabled").default(true),
	systemEnabled: boolean("system_enabled").default(true),
	availabilityEnabled: boolean("availability_enabled").default(true),
	agreementsEnabled: boolean("agreements_enabled").default(true),
	portfolioEnabled: boolean("portfolio_enabled").default(true),
	analyticsEnabled: boolean("analytics_enabled").default(false),
	pushEnabled: boolean("push_enabled").default(true),
	emailEnabled: boolean("email_enabled").default(true),
	smsEnabled: boolean("sms_enabled").default(false),
	inAppEnabled: boolean("in_app_enabled").default(true),
	minPriorityPush: text("min_priority_push").default('medium'),
	minPriorityEmail: text("min_priority_email").default('high'),
	minPrioritySms: text("min_priority_sms").default('urgent'),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
	projectInvitationsEnabled: boolean("project_invitations_enabled").default(true),
	availabilityRequestsEnabled: boolean("availability_requests_enabled").default(true),
	projectAwardsEnabled: boolean("project_awards_enabled").default(true),
	agreementSignaturesEnabled: boolean("agreement_signatures_enabled").default(true),
	newMessagesEnabled: boolean("new_messages_enabled").default(true),
	portfolioUpdatesEnabled: boolean("portfolio_updates_enabled").default(true),
	systemMaintenanceEnabled: boolean("system_maintenance_enabled").default(true),
	welcomeMessagesEnabled: boolean("welcome_messages_enabled").default(true),
	quietHoursEnabled: boolean("quiet_hours_enabled").default(false),
	quietHoursTimezone: text("quiet_hours_timezone"),
	digestEmailEnabled: boolean("digest_email_enabled").default(false),
	digestFrequency: text("digest_frequency").default('weekly'),
	minPriorityLevel: text("min_priority_level").default('low'),
}, (table) => {
	return {
		idxNotificationPreferencesUserId: index("idx_notification_preferences_user_id").using("btree", table.userId.asc().nullsLast().op("int4_ops")),
		notificationPreferencesUserIdFkey: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "notification_preferences_user_id_fkey"
		}),
		notificationPreferencesUserIdUsersIdFk: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "notification_preferences_user_id_users_id_fk"
		}),
		notificationPreferencesUserIdKey: unique("notification_preferences_user_id_key").on(table.userId),
	}
});

export const projectMusicReferences = pgTable("project_music_references", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	artistReferences: jsonb("artist_references").default([]),
	songReferences: jsonb("song_references").default([]),
	musicStyles: jsonb("music_styles").default([]),
	musicMood: text("music_mood"),
	musicTempo: text("music_tempo"),
	musicNotes: text("music_notes"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		projectMusicReferencesProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "project_music_references_project_id_projects_id_fk"
		}),
		projectMusicReferencesProjectIdUnique: unique("project_music_references_project_id_unique").on(table.projectId),
	}
});

export const creatorProjectMatches = pgTable("creator_project_matches", {
	id: serial().primaryKey().notNull(),
	creatorId: integer("creator_id").notNull(),
	projectId: integer("project_id").notNull(),
	matchScore: numeric("match_score", { precision: 5, scale:  2 }).notNull(),
	matchReason: text("match_reason"),
	aiAnalysis: jsonb("ai_analysis"),
	matchStatus: text("match_status").default('pending'),
	creatorResponse: text("creator_response"),
	clientResponse: text("client_response"),
	initialContactSent: boolean("initial_contact_sent").default(false),
	creatorViewed: boolean("creator_viewed").default(false),
	creatorResponseDate: timestamp("creator_response_date", { mode: 'string' }),
	clientViewedCreator: boolean("client_viewed_creator").default(false),
	proposalSent: boolean("proposal_sent").default(false),
	proposalAccepted: boolean("proposal_accepted").default(false),
	negotiationNotes: text("negotiation_notes"),
	agreedRate: integer("agreed_rate"),
	predictedEngagement: numeric("predicted_engagement", { precision: 5, scale:  2 }),
	predictedReach: integer("predicted_reach"),
	riskFactors: text("risk_factors").array().default([""]),
	matchedAt: timestamp("matched_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
	tier: text(),
	adminNotes: text("admin_notes"),
	status: text().default('pending'),
	approvalDate: timestamp("approval_date", { mode: 'string' }),
	version: integer().default(1),
	confidence: numeric({ precision: 5, scale:  2 }),
	audienceAlignment: numeric("audience_alignment", { precision: 5, scale:  2 }),
	contentStyleMatch: numeric("content_style_match", { precision: 5, scale:  2 }),
	brandSafety: numeric("brand_safety", { precision: 5, scale:  2 }),
	performancePrediction: numeric("performance_prediction", { precision: 5, scale:  2 }),
	budgetCompatibility: numeric("budget_compatibility", { precision: 5, scale:  2 }),
	availabilityMatch: numeric("availability_match", { precision: 5, scale:  2 }),
	strengths: text(),
	concerns: text(),
	recommendations: text(),
}, (table) => {
	return {
		idxCreatorMatchesStatus: index("idx_creator_matches_status").using("btree", table.creatorId.asc().nullsLast().op("int4_ops"), table.matchStatus.asc().nullsLast().op("text_ops")),
		idxCreatorProjectUnique: index("idx_creator_project_unique").using("btree", table.creatorId.asc().nullsLast().op("int4_ops"), table.projectId.asc().nullsLast().op("int4_ops")),
		idxMatchesApprovalDate: index("idx_matches_approval_date").using("btree", table.approvalDate.asc().nullsLast().op("timestamp_ops")),
		idxMatchesStatus: index("idx_matches_status").using("btree", table.status.asc().nullsLast().op("text_ops")),
		idxMatchesTier: index("idx_matches_tier").using("btree", table.tier.asc().nullsLast().op("text_ops")),
		idxProjectMatchesScore: index("idx_project_matches_score").using("btree", table.projectId.asc().nullsLast().op("int4_ops"), table.matchScore.asc().nullsLast().op("int4_ops")),
		creatorProjectMatchesCreatorIdFkey: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_project_matches_creator_id_fkey"
		}).onDelete("cascade"),
		creatorProjectMatchesProjectIdFkey: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "creator_project_matches_project_id_fkey"
		}).onDelete("cascade"),
		creatorProjectMatchesCreatorIdCreatorProfilesIdFk: foreignKey({
			columns: [table.creatorId],
			foreignColumns: [creatorProfiles.id],
			name: "creator_project_matches_creator_id_creator_profiles_id_fk"
		}).onDelete("cascade"),
		creatorProjectMatchesProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "creator_project_matches_project_id_projects_id_fk"
		}).onDelete("cascade"),
		creatorProjectMatchesTierCheck: check("creator_project_matches_tier_check", sql`tier = ANY (ARRAY['gold'::text, 'silver'::text, 'bronze'::text])`),
		creatorProjectMatchesStatusCheck: check("creator_project_matches_status_check", sql`status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text, 'on-hold'::text])`),
	}
});

export const workflowPhases = pgTable("workflow_phases", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	phase: text().notNull(),
	status: text().default('pending').notNull(),
	startedAt: timestamp("started_at", { mode: 'string' }),
	completedAt: timestamp("completed_at", { mode: 'string' }),
	assignedTo: integer("assigned_to"),
	notes: text(),
	metadata: jsonb().default({}),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		idxWorkflowPhasesPhase: index("idx_workflow_phases_phase").using("btree", table.phase.asc().nullsLast().op("text_ops")),
		idxWorkflowPhasesProjectId: index("idx_workflow_phases_project_id").using("btree", table.projectId.asc().nullsLast().op("int4_ops")),
		idxWorkflowPhasesStatus: index("idx_workflow_phases_status").using("btree", table.status.asc().nullsLast().op("text_ops")),
		workflowPhasesProjectIdFkey: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "workflow_phases_project_id_fkey"
		}),
		workflowPhasesAssignedToFkey: foreignKey({
			columns: [table.assignedTo],
			foreignColumns: [users.id],
			name: "workflow_phases_assigned_to_fkey"
		}),
	}
});

export const processNotifications = pgTable("process_notifications", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	recipientId: integer("recipient_id").notNull(),
	recipientType: text("recipient_type").notNull(),
	notificationType: text("notification_type").notNull(),
	subject: text().notNull(),
	content: text().notNull(),
	emailTemplate: text("email_template"),
	status: text().default('pending').notNull(),
	sentAt: timestamp("sent_at", { mode: 'string' }),
	deliveredAt: timestamp("delivered_at", { mode: 'string' }),
	openedAt: timestamp("opened_at", { mode: 'string' }),
	responseDeadline: timestamp("response_deadline", { mode: 'string' }),
	metadata: jsonb().default({}),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		idxProcessNotificationsProjectId: index("idx_process_notifications_project_id").using("btree", table.projectId.asc().nullsLast().op("int4_ops")),
		idxProcessNotificationsRecipient: index("idx_process_notifications_recipient").using("btree", table.recipientId.asc().nullsLast().op("int4_ops")),
		idxProcessNotificationsStatus: index("idx_process_notifications_status").using("btree", table.status.asc().nullsLast().op("text_ops")),
		idxProcessNotificationsType: index("idx_process_notifications_type").using("btree", table.notificationType.asc().nullsLast().op("text_ops")),
		processNotificationsProjectIdFkey: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "process_notifications_project_id_fkey"
		}),
		processNotificationsRecipientIdFkey: foreignKey({
			columns: [table.recipientId],
			foreignColumns: [users.id],
			name: "process_notifications_recipient_id_fkey"
		}),
	}
});

export const talentInterests = pgTable("talent_interests", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	talentId: integer("talent_id").notNull(),
	talentRole: text("talent_role").notNull(),
	interestStatus: text("interest_status").default('pending').notNull(),
	availabilityStatus: text("availability_status").default('pending').notNull(),
	responseDate: timestamp("response_date", { mode: 'string' }),
	availableFrom: date("available_from"),
	availableTo: date("available_to"),
	rateQuote: integer("rate_quote"),
	additionalNotes: text("additional_notes"),
	invitationSentAt: timestamp("invitation_sent_at", { mode: 'string' }),
	remindersSent: integer("reminders_sent").default(0),
	lastReminderAt: timestamp("last_reminder_at", { mode: 'string' }),
	metadata: jsonb().default({}),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		idxTalentInterestsProjectId: index("idx_talent_interests_project_id").using("btree", table.projectId.asc().nullsLast().op("int4_ops")),
		idxTalentInterestsStatus: index("idx_talent_interests_status").using("btree", table.interestStatus.asc().nullsLast().op("text_ops"), table.availabilityStatus.asc().nullsLast().op("text_ops")),
		idxTalentInterestsTalentId: index("idx_talent_interests_talent_id").using("btree", table.talentId.asc().nullsLast().op("int4_ops")),
		talentInterestsProjectIdFkey: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "talent_interests_project_id_fkey"
		}),
		talentInterestsTalentIdFkey: foreignKey({
			columns: [table.talentId],
			foreignColumns: [users.id],
			name: "talent_interests_talent_id_fkey"
		}),
	}
});

export const clientSelections = pgTable("client_selections", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	talentId: integer("talent_id").notNull(),
	talentRole: text("talent_role").notNull(),
	selectionPhase: text("selection_phase").notNull(),
	status: text().default('pending').notNull(),
	clientRating: integer("client_rating"),
	clientFeedback: text("client_feedback"),
	pitchScheduledAt: timestamp("pitch_scheduled_at", { mode: 'string' }),
	pitchCompletedAt: timestamp("pitch_completed_at", { mode: 'string' }),
	selectionReason: text("selection_reason"),
	rejectionReason: text("rejection_reason"),
	metadata: jsonb().default({}),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		idxClientSelectionsPhase: index("idx_client_selections_phase").using("btree", table.selectionPhase.asc().nullsLast().op("text_ops")),
		idxClientSelectionsProjectId: index("idx_client_selections_project_id").using("btree", table.projectId.asc().nullsLast().op("int4_ops")),
		idxClientSelectionsTalentId: index("idx_client_selections_talent_id").using("btree", table.talentId.asc().nullsLast().op("int4_ops")),
		clientSelectionsProjectIdFkey: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "client_selections_project_id_fkey"
		}),
		clientSelectionsTalentIdFkey: foreignKey({
			columns: [table.talentId],
			foreignColumns: [users.id],
			name: "client_selections_talent_id_fkey"
		}),
	}
});

export const processMetrics = pgTable("process_metrics", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id").notNull(),
	phase: text().notNull(),
	startTime: timestamp("start_time", { mode: 'string' }).notNull(),
	endTime: timestamp("end_time", { mode: 'string' }),
	durationMinutes: integer("duration_minutes"),
	slaTargetMinutes: integer("sla_target_minutes"),
	slaStatus: text("sla_status").default('on_track'),
	participantCount: integer("participant_count"),
	responseRate: real("response_rate"),
	qualityScore: real("quality_score"),
	bottlenecks: jsonb().default([]),
	improvements: text(),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow(),
}, (table) => {
	return {
		idxProcessMetricsPhase: index("idx_process_metrics_phase").using("btree", table.phase.asc().nullsLast().op("text_ops")),
		idxProcessMetricsProjectId: index("idx_process_metrics_project_id").using("btree", table.projectId.asc().nullsLast().op("int4_ops")),
		processMetricsProjectIdFkey: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "process_metrics_project_id_fkey"
		}),
	}
});

export const availabilityCheckAnalytics = pgTable("availability_check_analytics", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id"),
	totalInvited: integer("total_invited").default(0),
	totalResponded: integer("total_responded").default(0),
	interestedCount: integer("interested_count").default(0),
	notInterestedCount: integer("not_interested_count").default(0),
	noResponseCount: integer("no_response_count").default(0),
	legalEligibleCount: integer("legal_eligible_count").default(0),
	legalIneligibleCount: integer("legal_ineligible_count").default(0),
	locationAcceptedCount: integer("location_accepted_count").default(0),
	locationDeclinedCount: integer("location_declined_count").default(0),
	rateAcceptedCount: integer("rate_accepted_count").default(0),
	rateNegotiatedCount: integer("rate_negotiated_count").default(0),
	avgResponseTimeHours: numeric("avg_response_time_hours", { precision: 10, scale:  2 }),
	avgNegotiatedRateVariance: numeric("avg_negotiated_rate_variance", { precision: 5, scale:  2 }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => {
	return {
		idxAvailabilityAnalyticsProject: index("idx_availability_analytics_project").using("btree", table.projectId.asc().nullsLast().op("int4_ops")),
		availabilityCheckAnalyticsProjectIdFkey: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "availability_check_analytics_project_id_fkey"
		}),
	}
});

export const aiExtractionAnalytics = pgTable("ai_extraction_analytics", {
	id: serial().primaryKey().notNull(),
	projectId: integer("project_id"),
	extractionTimeMs: integer("extraction_time_ms").notNull(),
	fieldsExtracted: integer("fields_extracted").notNull(),
	confidenceScores: jsonb("confidence_scores"),
	userModifications: jsonb("user_modifications"),
	documentType: text("document_type"),
	documentSizeBytes: integer("document_size_bytes"),
	processingModel: text("processing_model").default('gpt-4o'),
	errorDetails: jsonb("error_details"),
	benchmarkDataGenerated: boolean("benchmark_data_generated").default(false),
	scopeWarningsTriggered: integer("scope_warnings_triggered").default(0),
	valueOptimizationsCount: integer("value_optimizations_count").default(0),
	similarityScore: real("similarity_score"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		aiExtractionAnalyticsProjectIdProjectsIdFk: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "ai_extraction_analytics_project_id_projects_id_fk"
		}),
	}
});

export const adminActionLogs = pgTable("admin_action_logs", {
	id: serial().primaryKey().notNull(),
	userId: integer("user_id").notNull(),
	userEmail: text("user_email").notNull(),
	action: text().notNull(),
	resourceType: text("resource_type").notNull(),
	resourceId: integer("resource_id").notNull(),
	projectId: integer("project_id").notNull(),
	changes: jsonb().default({}).notNull(),
	reason: text(),
	ipAddress: text("ip_address"),
	userAgent: text("user_agent"),
	createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		idxAdminLogsAction: index("idx_admin_logs_action").using("btree", table.action.asc().nullsLast().op("text_ops")),
		idxAdminLogsCreated: index("idx_admin_logs_created").using("btree", table.createdAt.asc().nullsLast().op("timestamp_ops")),
		idxAdminLogsProject: index("idx_admin_logs_project").using("btree", table.projectId.asc().nullsLast().op("int4_ops")),
		idxAdminLogsUser: index("idx_admin_logs_user").using("btree", table.userId.asc().nullsLast().op("int4_ops")),
		adminActionLogsUserIdFkey: foreignKey({
			columns: [table.userId],
			foreignColumns: [users.id],
			name: "admin_action_logs_user_id_fkey"
		}),
		adminActionLogsProjectIdFkey: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "admin_action_logs_project_id_fkey"
		}),
		adminActionLogsActionCheck: check("admin_action_logs_action_check", sql`action = ANY (ARRAY['curate'::text, 'approve'::text, 'reject'::text, 'bulk_update'::text])`),
		adminActionLogsResourceTypeCheck: check("admin_action_logs_resource_type_check", sql`resource_type = ANY (ARRAY['match'::text, 'project'::text])`),
	}
});

export const photographerProjectMatches = pgTable("photographer_project_matches", {
	id: serial().primaryKey().notNull(),
	photographerId: integer("photographer_id").notNull(),
	projectId: integer("project_id").notNull(),
	matchScore: numeric("match_score", { precision: 5, scale:  2 }).notNull(),
	matchReason: text("match_reason"),
	aiAnalysis: jsonb("ai_analysis"),
	matchStatus: text("match_status").default('pending'),
	photographerResponse: text("photographer_response"),
	clientResponse: text("client_response"),
	initialContactSent: boolean("initial_contact_sent").default(false),
	photographerViewed: boolean("photographer_viewed").default(false),
	photographerResponseDate: timestamp("photographer_response_date", { mode: 'string' }),
	clientViewedPhotographer: boolean("client_viewed_photographer").default(false),
	proposalSent: boolean("proposal_sent").default(false),
	proposalAccepted: boolean("proposal_accepted").default(false),
	negotiationNotes: text("negotiation_notes"),
	agreedRate: integer("agreed_rate"),
	predictedShootMetrics: jsonb("predicted_shoot_metrics"),
	riskFactors: text("risk_factors").array(),
	matchedAt: timestamp("matched_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		idxPhotographerMatchesStatus: index("idx_photographer_matches_status").using("btree", table.photographerId.asc().nullsLast().op("int4_ops"), table.matchStatus.asc().nullsLast().op("int4_ops")),
		idxPhotographerProjectMatchesScore: index("idx_photographer_project_matches_score").using("btree", table.projectId.asc().nullsLast().op("numeric_ops"), table.matchScore.asc().nullsLast().op("numeric_ops")),
		idxPhotographerProjectUnique: index("idx_photographer_project_unique").using("btree", table.photographerId.asc().nullsLast().op("int4_ops"), table.projectId.asc().nullsLast().op("int4_ops")),
		photographerProjectMatchesPhotographerIdFkey: foreignKey({
			columns: [table.photographerId],
			foreignColumns: [photographerProfiles.id],
			name: "photographer_project_matches_photographer_id_fkey"
		}).onDelete("cascade"),
		photographerProjectMatchesProjectIdFkey: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "photographer_project_matches_project_id_fkey"
		}).onDelete("cascade"),
	}
});

export const editorProjectMatches = pgTable("editor_project_matches", {
	id: serial().primaryKey().notNull(),
	editorId: integer("editor_id").notNull(),
	projectId: integer("project_id").notNull(),
	matchScore: numeric("match_score", { precision: 5, scale:  2 }).notNull(),
	matchReason: text("match_reason"),
	aiAnalysis: jsonb("ai_analysis"),
	matchStatus: text("match_status").default('pending'),
	editorResponse: text("editor_response"),
	clientResponse: text("client_response"),
	initialContactSent: boolean("initial_contact_sent").default(false),
	editorViewed: boolean("editor_viewed").default(false),
	editorResponseDate: timestamp("editor_response_date", { mode: 'string' }),
	clientViewedEditor: boolean("client_viewed_editor").default(false),
	proposalSent: boolean("proposal_sent").default(false),
	proposalAccepted: boolean("proposal_accepted").default(false),
	negotiationNotes: text("negotiation_notes"),
	agreedRate: integer("agreed_rate"),
	predictedEditMetrics: jsonb("predicted_edit_metrics"),
	riskFactors: text("risk_factors").array(),
	matchedAt: timestamp("matched_at", { mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => {
	return {
		idxEditorMatchesStatus: index("idx_editor_matches_status").using("btree", table.editorId.asc().nullsLast().op("int4_ops"), table.matchStatus.asc().nullsLast().op("text_ops")),
		idxEditorProjectMatchesScore: index("idx_editor_project_matches_score").using("btree", table.projectId.asc().nullsLast().op("numeric_ops"), table.matchScore.asc().nullsLast().op("numeric_ops")),
		idxEditorProjectUnique: index("idx_editor_project_unique").using("btree", table.editorId.asc().nullsLast().op("int4_ops"), table.projectId.asc().nullsLast().op("int4_ops")),
		editorProjectMatchesEditorIdFkey: foreignKey({
			columns: [table.editorId],
			foreignColumns: [editorProfiles.id],
			name: "editor_project_matches_editor_id_fkey"
		}).onDelete("cascade"),
		editorProjectMatchesProjectIdFkey: foreignKey({
			columns: [table.projectId],
			foreignColumns: [projects.id],
			name: "editor_project_matches_project_id_fkey"
		}).onDelete("cascade"),
	}
});
