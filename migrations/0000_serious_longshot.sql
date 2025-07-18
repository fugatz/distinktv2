CREATE TABLE IF NOT EXISTS "ai_extraction_analytics" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer,
	"extraction_time_ms" integer NOT NULL,
	"fields_extracted" integer NOT NULL,
	"confidence_scores" jsonb,
	"user_modifications" jsonb,
	"document_type" text,
	"document_size_bytes" integer,
	"processing_model" text DEFAULT 'gpt-4o',
	"error_details" jsonb,
	"benchmark_data_generated" boolean DEFAULT false,
	"scope_warnings_triggered" integer DEFAULT 0,
	"value_optimizations_count" integer DEFAULT 0,
	"similarity_score" real,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ai_matching_configurations" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"batch_size" integer DEFAULT 20,
	"min_match_score" numeric(3, 2) DEFAULT '0.85',
	"day_rate_variance" numeric(3, 2) DEFAULT '0.15',
	"created_by" integer NOT NULL,
	"status" text DEFAULT 'pending',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "ai_matching_results" (
	"id" serial PRIMARY KEY NOT NULL,
	"configuration_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"director_id" integer NOT NULL,
	"batch_number" integer NOT NULL,
	"match_score" numeric(3, 2) NOT NULL,
	"confidence_level" text NOT NULL,
	"reasoning" text,
	"match_factors" jsonb,
	"processing_time_ms" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "analytics_dashboard_widgets" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"widget_type" text NOT NULL,
	"widget_title" text NOT NULL,
	"position" integer NOT NULL,
	"size" text DEFAULT 'medium',
	"is_visible" boolean DEFAULT true,
	"widget_config" jsonb DEFAULT '{}'::jsonb,
	"refresh_interval" integer DEFAULT 3600,
	"last_refreshed" timestamp,
	"auto_refresh" boolean DEFAULT true,
	"custom_styling" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "availability_checks" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"director_id" integer NOT NULL,
	"role" text DEFAULT 'director' NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"request_sent_at" timestamp,
	"response_received_at" timestamp,
	"message" text,
	"director_response" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"has_calendar_conflict" boolean DEFAULT false,
	"conflict_dates" jsonb,
	"response_deadline" timestamp,
	"reminders_sent" integer DEFAULT 0,
	"last_reminder_sent" timestamp,
	"interest_level" text,
	"decline_reason" text,
	"decline_reason_details" text,
	"work_location_preference" text DEFAULT 'on_location',
	"work_location_country" text,
	"work_location_city" text,
	"work_location_lat" real,
	"work_location_lng" real,
	"work_country" text,
	"work_city" text,
	"location_accepted" boolean DEFAULT false,
	"location_notes" text,
	"legal_eligibility_confirmed" boolean DEFAULT false,
	"legal_country" text,
	"work_permit_status" text,
	"tax_status" text,
	"legal_notes" text,
	"has_work_permit" boolean,
	"work_permit_details" text,
	"rate_accepted" boolean DEFAULT false,
	"proposed_day_rate" integer,
	"proposed_total_fee" integer,
	"proposed_gross_rate" integer,
	"proposed_net_rate" integer,
	"final_gross_rate" integer,
	"final_net_rate" integer,
	"rate_below_preference" boolean DEFAULT false,
	"platform_commission_basis_points" integer DEFAULT 1000,
	"counter_rate" integer,
	"client_budget_range" text,
	"rate_notes" text,
	"first_reminder_sent_at" timestamp,
	"second_reminder_sent_at" timestamp,
	"unable_to_work_dates" text,
	"alternative_talent_suggested" text,
	"available_from" date,
	"available_to" date,
	"partial_availability" boolean DEFAULT false,
	"availability_notes" text,
	"email_sent" boolean DEFAULT false,
	"email_opened_at" timestamp,
	"email_clicked_at" timestamp,
	"form_submitted_at" timestamp,
	"interest_notes" text,
	"interest_confirmed_at" timestamp,
	"response_time" integer,
	"talent_id" integer,
	"talent_type" text,
	"proposed_timeline" text,
	"treatment_submitted" boolean DEFAULT false,
	"treatment_url" text,
	"treatment_submitted_at" timestamp,
	"quoted_rate" integer,
	"talent_day_rate" integer,
	"net_rate_for_talent" integer,
	"rate_gross_margin" integer,
	"legal_confirmation_required" boolean DEFAULT false,
	"legal_confirmation_received" boolean DEFAULT false,
	"legal_confirmation_received_at" timestamp,
	"signature_build_id" text,
	"signature_completed" boolean DEFAULT false,
	"signature_completed_at" timestamp,
	"work_location_state" text,
	"remote_work_offered" boolean DEFAULT false,
	"requires_work_authorization" boolean DEFAULT false,
	"travel_required" boolean DEFAULT false,
	"travel_details" text,
	"accommodation_provided" boolean DEFAULT false,
	"accommodation_details" text,
	"expenses_reimbursement" boolean DEFAULT false,
	"per_diem_amount" integer,
	"email_sent_at" timestamp,
	"internal_notes" text,
	"cancelled_reason" text,
	"declined_reason" text,
	"reminder_sent_at" timestamp
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "client_profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"company_id" integer,
	"company_name" text NOT NULL,
	"industry" text,
	"website" text,
	"company_size" text,
	"use_company_resources" boolean DEFAULT false,
	"cell_phone" text,
	"business_phone" text,
	"agreement_accepted" boolean DEFAULT false,
	"agreement_accepted_date" timestamp,
	"signature_request_id" text,
	"signature_url" text,
	"signature_completed_at" timestamp,
	"signature_status" text DEFAULT 'not_started'
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "companies" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"client_type" text,
	"industry" text,
	"website" text,
	"company_size" text,
	"logo" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"brand_history" text,
	"brand_guidelines" text,
	"style_guide" text,
	"previous_work" jsonb,
	"created_by" integer
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "company_members" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"company_id" integer NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"joined_at" timestamp DEFAULT now() NOT NULL,
	"invited_by" integer
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creative_availability_checks" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"role" text NOT NULL,
	"status" text DEFAULT 'pending',
	"request_sent_at" timestamp,
	"response_received_at" timestamp,
	"message" text,
	"creative_response" text,
	"has_calendar_conflict" boolean DEFAULT false,
	"conflict_dates" jsonb,
	"response_deadline" timestamp,
	"reminders_sent" integer DEFAULT 0,
	"last_reminder_sent" timestamp,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_analytics_history" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"record_date" timestamp NOT NULL,
	"period_type" text NOT NULL,
	"total_followers" integer DEFAULT 0,
	"follower_growth" integer DEFAULT 0,
	"total_views" integer DEFAULT 0,
	"total_engagements" integer DEFAULT 0,
	"avg_engagement_rate" numeric(5, 2) DEFAULT '0',
	"platform_metrics" jsonb DEFAULT '{}'::jsonb,
	"posts_published" integer DEFAULT 0,
	"top_performing_post" jsonb,
	"audience_snapshot" jsonb,
	"campaigns_active" integer DEFAULT 0,
	"revenue_generated" integer DEFAULT 0,
	"avg_cpm" numeric(8, 2),
	"avg_cpc" numeric(8, 2),
	"growth_metrics" jsonb,
	"data_source" text DEFAULT 'platform_api',
	"data_quality" text DEFAULT 'high',
	"processing_notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_basic_info" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"full_name" text,
	"email" text,
	"phone" text,
	"city" text,
	"country" text,
	"profile_photo" text,
	"eligible_us" text,
	"eligibility_details" text,
	"years_experience" text,
	"currently_represented" text,
	"representation_details" text,
	"union_affiliations" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_career_focus" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"development_areas" jsonb DEFAULT '[]'::jsonb,
	"growth_strategy" text,
	"monetization_goals" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_content_packages" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"package_name" text NOT NULL,
	"package_type" text NOT NULL,
	"description" text,
	"short_description" text,
	"content_types" text[] NOT NULL,
	"platforms" text[] NOT NULL,
	"deliverable_count" integer NOT NULL,
	"revision_rounds" integer DEFAULT 2,
	"base_price" integer NOT NULL,
	"currency" text DEFAULT 'USD',
	"price_per_deliverable" integer,
	"turnaround_days" integer NOT NULL,
	"rush_available" boolean DEFAULT false,
	"rush_upcharge" integer DEFAULT 0,
	"content_specs" jsonb,
	"usage_rights" jsonb,
	"available_addons" jsonb DEFAULT '[]'::jsonb,
	"minimum_followers" integer DEFAULT 0,
	"target_audience" text[] DEFAULT '{}',
	"content_categories" text[] DEFAULT '{}',
	"brand_restrictions" text[] DEFAULT '{}',
	"is_active" boolean DEFAULT true,
	"is_public" boolean DEFAULT true,
	"is_featured" boolean DEFAULT false,
	"display_order" integer DEFAULT 0,
	"view_count" integer DEFAULT 0,
	"inquiry_count" integer DEFAULT 0,
	"booking_count" integer DEFAULT 0,
	"completion_rate" numeric(5, 2) DEFAULT '0',
	"average_rating" numeric(3, 2) DEFAULT '0',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_creative_styles" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"visual_styles" jsonb DEFAULT '[]'::jsonb,
	"content_niches" jsonb DEFAULT '[]'::jsonb,
	"content_formats" jsonb DEFAULT '[]'::jsonb,
	"color_palettes" jsonb DEFAULT '[]'::jsonb,
	"visual_influences" jsonb DEFAULT '[]'::jsonb,
	"influencing_creators" jsonb DEFAULT '[]'::jsonb,
	"reference_links" text,
	"style_description" text,
	"audience_demographics" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_open_ended_responses" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"personal_creative_process" text,
	"unique_strengths" text,
	"ideal_project_description" text,
	"creative_challenges" text,
	"additional_information" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_performance_benchmarks" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"category" text NOT NULL,
	"metric" text NOT NULL,
	"creator_value" numeric(10, 2) NOT NULL,
	"industry_average" numeric(10, 2),
	"percentile_rank" integer,
	"compared_to_peers" jsonb,
	"trend_direction" text,
	"change_from_last_period" numeric(5, 2),
	"personal_goal" numeric(10, 2),
	"goal_progress" numeric(5, 2) DEFAULT '0',
	"days_to_goal" integer,
	"improvement_recommendations" jsonb DEFAULT '[]'::jsonb,
	"record_date" timestamp NOT NULL,
	"valid_until" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_portfolio_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"content_type" text NOT NULL,
	"platform" text NOT NULL,
	"content_url" text,
	"thumbnail_url" text,
	"media_urls" text[] DEFAULT '{}',
	"embed_code" text,
	"views" integer DEFAULT 0,
	"likes" integer DEFAULT 0,
	"comments" integer DEFAULT 0,
	"shares" integer DEFAULT 0,
	"saves" integer DEFAULT 0,
	"engagement_rate" numeric(5, 2) DEFAULT '0',
	"published_at" timestamp,
	"content_tags" text[] DEFAULT '{}',
	"content_category" text,
	"brand_mention" text,
	"is_sponsored" boolean DEFAULT false,
	"duration" integer,
	"dimensions" jsonb,
	"file_size" integer,
	"format" text,
	"is_featured" boolean DEFAULT false,
	"display_order" integer DEFAULT 0,
	"is_public" boolean DEFAULT true,
	"portfolio_category" text,
	"campaign_name" text,
	"brand_name" text,
	"campaign_objective" text,
	"target_audience" text[] DEFAULT '{}',
	"metrics_history" jsonb DEFAULT '[]'::jsonb,
	"last_synced_at" timestamp,
	"is_valid" boolean DEFAULT true,
	"validation_error" text,
	"added_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_professional_links" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"website" text,
	"instagram" text,
	"tiktok" text,
	"youtube" text,
	"linkedin" text,
	"other_links" jsonb,
	"notable_brands" text,
	"awards_recognition" text,
	"follower_metrics" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"display_name" text NOT NULL,
	"bio" text,
	"short_bio" text,
	"location" text,
	"website" text,
	"available_for_work" boolean DEFAULT true,
	"experience_level" text DEFAULT 'emerging',
	"creator_type" text DEFAULT 'content_creator',
	"primary_platform" text NOT NULL,
	"content_niche" text[] DEFAULT '{}' NOT NULL,
	"secondary_niches" text[] DEFAULT '{}',
	"total_followers" integer DEFAULT 0,
	"avg_engagement_rate" numeric(5, 2) DEFAULT '0',
	"audience_demographics" jsonb,
	"turnaround_time" text DEFAULT '3-5days',
	"response_time" text DEFAULT '24h',
	"preferred_brands" text[] DEFAULT '{}',
	"avoid_brands" text[] DEFAULT '{}',
	"languages" text[] DEFAULT '{"English"}',
	"caption_languages" text[] DEFAULT '{"English"}',
	"base_content_rate" integer,
	"preferred_deal_structure" text DEFAULT 'flexible',
	"min_project_budget" integer,
	"has_media_kit" boolean DEFAULT false,
	"media_kit_url" text,
	"has_rate_card" boolean DEFAULT false,
	"rate_card_url" text,
	"commercial_experience" boolean DEFAULT false,
	"traditional_media_interest" boolean DEFAULT false,
	"completed_brand_deals" integer DEFAULT 0,
	"total_earnings" integer DEFAULT 0,
	"available_regions" jsonb DEFAULT '[]'::jsonb,
	"travel_willingness" text DEFAULT 'local_only',
	"remote_content_capable" boolean DEFAULT true,
	"verified_status" jsonb DEFAULT '{}'::jsonb,
	"special_access" jsonb DEFAULT '[]'::jsonb,
	"agreement_accepted" boolean DEFAULT false,
	"agreement_accepted_date" timestamp,
	"agreement_version" text,
	"signature_request_id" text,
	"signature_url" text,
	"signature_status" text DEFAULT 'not_started',
	"signature_completed_at" timestamp,
	"profile_completeness" integer DEFAULT 0,
	"last_active_at" timestamp DEFAULT now(),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"location_strategy" text DEFAULT 'anywhere',
	"preferred_countries" text[] DEFAULT '{}',
	"excluded_countries" text[] DEFAULT '{}',
	"home_base_country" text,
	"home_base_city" text,
	"home_base_lat" real,
	"home_base_lng" real,
	"max_travel_distance" integer,
	"remote_work_available" boolean DEFAULT false,
	"location_notes" text,
	CONSTRAINT "creator_profiles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_project_matches" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"match_score" numeric(5, 2) NOT NULL,
	"match_reason" text,
	"ai_analysis" jsonb,
	"match_status" text DEFAULT 'pending',
	"creator_response" text,
	"client_response" text,
	"initial_contact_sent" boolean DEFAULT false,
	"creator_viewed" boolean DEFAULT false,
	"creator_response_date" timestamp,
	"client_viewed_creator" boolean DEFAULT false,
	"proposal_sent" boolean DEFAULT false,
	"proposal_accepted" boolean DEFAULT false,
	"negotiation_notes" text,
	"agreed_rate" integer,
	"predicted_engagement" numeric(5, 2),
	"predicted_reach" integer,
	"risk_factors" text[] DEFAULT '{}',
	"matched_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_project_preferences" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"project_type_rankings" jsonb,
	"brand_collaboration_preferences" jsonb DEFAULT '[]'::jsonb,
	"project_types_avoid" jsonb DEFAULT '[]'::jsonb,
	"project_scale_preference" text,
	"content_exclusivity" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_questionnaires" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"basic_info_id" integer,
	"professional_links_id" integer,
	"creative_style_id" integer,
	"project_preference_id" integer,
	"working_style_id" integer,
	"availability_id" integer,
	"career_focus_id" integer,
	"open_ended_response_id" integer,
	"integrations_id" integer,
	"completed_at" timestamp,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"completion_percentage" integer DEFAULT 0,
	"embeddings" jsonb
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_revenue_analytics" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"record_date" timestamp NOT NULL,
	"period_type" text NOT NULL,
	"total_revenue" integer DEFAULT 0,
	"package_revenue" integer DEFAULT 0,
	"custom_project_revenue" integer DEFAULT 0,
	"tip_revenue" integer DEFAULT 0,
	"revenue_by_platform" jsonb DEFAULT '{}'::jsonb,
	"revenue_by_package_type" jsonb DEFAULT '{}'::jsonb,
	"new_clients" integer DEFAULT 0,
	"returning_clients" integer DEFAULT 0,
	"client_retention_rate" numeric(5, 2) DEFAULT '0',
	"average_client_value" integer DEFAULT 0,
	"revenue_growth_rate" numeric(5, 2) DEFAULT '0',
	"projected_revenue" integer DEFAULT 0,
	"goal_progress" numeric(5, 2) DEFAULT '0',
	"seasonal_trends" jsonb DEFAULT '[]'::jsonb,
	"platform_fees" integer DEFAULT 0,
	"marketing_spend" integer DEFAULT 0,
	"net_revenue" integer DEFAULT 0,
	"profit_margin" numeric(5, 2) DEFAULT '0',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_social_accounts" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"platform" text NOT NULL,
	"username" text NOT NULL,
	"profile_url" text NOT NULL,
	"profile_image_url" text,
	"platform_user_id" text,
	"access_token" text,
	"refresh_token" text,
	"token_expiry" timestamp,
	"scopes_granted" text[] DEFAULT '{}',
	"followers" integer DEFAULT 0,
	"following" integer DEFAULT 0,
	"total_posts" integer DEFAULT 0,
	"avg_views" integer DEFAULT 0,
	"avg_likes" integer DEFAULT 0,
	"avg_comments" integer DEFAULT 0,
	"avg_shares" integer DEFAULT 0,
	"engagement_rate" numeric(5, 2) DEFAULT '0',
	"platform_metrics" jsonb DEFAULT '{}'::jsonb,
	"audience_gender" jsonb,
	"audience_age" jsonb,
	"audience_location" jsonb,
	"audience_interests" text[] DEFAULT '{}',
	"sync_enabled" boolean DEFAULT true,
	"sync_frequency" text DEFAULT 'daily',
	"last_synced_at" timestamp,
	"last_sync_error" text,
	"sync_attempts" integer DEFAULT 0,
	"is_verified" boolean DEFAULT false,
	"verification_date" timestamp,
	"account_status" text DEFAULT 'active',
	"added_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"tag_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "creator_working_styles" (
	"id" serial PRIMARY KEY NOT NULL,
	"creator_id" integer NOT NULL,
	"content_planning_style" text,
	"brand_guidelines_approach" text,
	"client_collaboration" text,
	"revision_approach" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "curation_metrics" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"total" integer DEFAULT 0 NOT NULL,
	"added_count" integer DEFAULT 0 NOT NULL,
	"removed_count" integer DEFAULT 0 NOT NULL,
	"last_curated_at" timestamp,
	"curator_name" text,
	CONSTRAINT "curation_metrics_project_id_unique" UNIQUE("project_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "curation_notes" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"director_id" integer,
	"note" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"curator_id" integer NOT NULL,
	"curator_name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "director_availability" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"director_id" integer NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"response_date" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "director_career_focus" (
	"id" serial PRIMARY KEY NOT NULL,
	"director_id" integer NOT NULL,
	"development_areas" jsonb NOT NULL,
	"project_scale_preference" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "director_creative_styles" (
	"id" serial PRIMARY KEY NOT NULL,
	"director_id" integer NOT NULL,
	"visual_styles" jsonb NOT NULL,
	"influencing_directors" jsonb NOT NULL,
	"influence_aspects" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "director_curation_status" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"director_id" integer NOT NULL,
	"director_name" text NOT NULL,
	"status" text NOT NULL,
	"reason" text NOT NULL,
	"curator_id" integer NOT NULL,
	"curated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "director_music_analysis" (
	"id" serial PRIMARY KEY NOT NULL,
	"director_id" integer NOT NULL,
	"openness" numeric(3, 2),
	"conscientiousness" numeric(3, 2),
	"extraversion" numeric(3, 2),
	"agreeableness" numeric(3, 2),
	"neuroticism" numeric(3, 2),
	"musical_dimensions" jsonb DEFAULT '[]'::jsonb,
	"avg_tempo" numeric(5, 2),
	"avg_energy" numeric(3, 2),
	"avg_valence" numeric(3, 2),
	"avg_acousticness" numeric(3, 2),
	"lyrical_themes" jsonb DEFAULT '[]'::jsonb,
	"analysis_date" timestamp DEFAULT now() NOT NULL,
	"analysis_version" text DEFAULT '1.0',
	"confidence_score" numeric(3, 2),
	CONSTRAINT "director_music_analysis_director_id_unique" UNIQUE("director_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "director_music_preferences" (
	"id" serial PRIMARY KEY NOT NULL,
	"director_id" integer NOT NULL,
	"spotify_connected" boolean DEFAULT false,
	"spotify_user_id" text,
	"spotify_refresh_token" text,
	"genres" jsonb DEFAULT '[]'::jsonb,
	"artists" jsonb DEFAULT '[]'::jsonb,
	"tracks" jsonb DEFAULT '[]'::jsonb,
	"share_music_profile" boolean DEFAULT false,
	"allow_data_collection" boolean DEFAULT false,
	"personality_analysis" jsonb,
	"personality_analysis_generated_at" timestamp,
	"last_updated" timestamp DEFAULT now(),
	"last_analyzed" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "director_music_preferences_director_id_unique" UNIQUE("director_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "director_open_ended_responses" (
	"id" serial PRIMARY KEY NOT NULL,
	"director_id" integer NOT NULL,
	"director_motivation" text NOT NULL,
	"commercial_success_definition" text NOT NULL,
	"reel_selection_criteria" text NOT NULL,
	"problem_solving_example" text NOT NULL,
	"preferred_brief_type" text NOT NULL,
	"visual_storytelling_approach" text NOT NULL,
	"unique_directorial_quality" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "director_profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"bio" text,
	"location" text,
	"website" text,
	"available_for_work" boolean DEFAULT true,
	"experience_level" text,
	"portfolio_urls" jsonb,
	"reel_url" text,
	"reel_thumbnail_url" text,
	"photo_url" text,
	"gender" text,
	"nationality" text,
	"territories" jsonb DEFAULT '[]'::jsonb,
	"available_regions" jsonb DEFAULT '[]'::jsonb,
	"travel_willingness" text DEFAULT 'local',
	"remote_capable" boolean DEFAULT false,
	"travel_day_rate_multiplier" real DEFAULT 1,
	"day_rate" integer,
	"passports" jsonb,
	"instagram_url" text,
	"snapchat_url" text,
	"phone_number" text,
	"immigration_status" text,
	"agreement_accepted" boolean DEFAULT false,
	"agreement_accepted_date" timestamp,
	"agreement_accepted_by_admin" boolean DEFAULT false,
	"agreement_version" text,
	"last_agreement_reminder_sent" timestamp,
	"signature_request_id" text,
	"signature_url" text,
	"signature_status" text DEFAULT 'not_started',
	"signature_completed_at" timestamp,
	"spotify_username" text,
	"allow_playlist_analysis" boolean DEFAULT false,
	"spotify_connected" boolean DEFAULT false,
	"spotify_access_token" text,
	"spotify_refresh_token" text,
	"spotify_token_expiry" timestamp,
	"press_content" text,
	"extended_bio" text,
	"contact_info" text,
	"visa_details" jsonb,
	"work_restrictions" text,
	"location_strategy" text DEFAULT 'anywhere',
	"preferred_countries" jsonb DEFAULT '[]'::jsonb,
	"excluded_countries" jsonb DEFAULT '[]'::jsonb,
	"home_base_country" text,
	"home_base_city" text,
	"home_base_lat" real,
	"home_base_lng" real,
	"max_travel_distance" integer,
	"remote_work_available" boolean DEFAULT false,
	"location_notes" text
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "director_project_interests" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"director_id" integer NOT NULL,
	"availability_status" text DEFAULT 'tentative',
	"interest_status" text DEFAULT 'no_response',
	"response_date" timestamp,
	"invitation_sent_date" timestamp,
	"follow_up_sent_date" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"available_from" date,
	"available_to" date,
	"additional_notes" text
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "director_project_preferences" (
	"id" serial PRIMARY KEY NOT NULL,
	"director_id" integer NOT NULL,
	"project_type_rankings" jsonb NOT NULL,
	"project_types_avoid" jsonb NOT NULL,
	"production_scenarios" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "director_questionnaires" (
	"id" serial PRIMARY KEY NOT NULL,
	"director_id" integer NOT NULL,
	"creative_style_id" integer,
	"project_preference_id" integer,
	"working_style_id" integer,
	"career_focus_id" integer,
	"open_ended_response_id" integer,
	"completed_at" timestamp,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"completion_percentage" integer DEFAULT 0,
	"embeddings" jsonb
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "director_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"director_id" integer NOT NULL,
	"tag_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "director_unavailable_dates" (
	"id" serial PRIMARY KEY NOT NULL,
	"director_id" integer NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"reason" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "director_working_styles" (
	"id" serial PRIMARY KEY NOT NULL,
	"director_id" integer NOT NULL,
	"directing_style" text NOT NULL,
	"talent_approach" text NOT NULL,
	"client_collaboration" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "editor_basic_info" (
	"id" serial PRIMARY KEY NOT NULL,
	"editor_id" integer NOT NULL,
	"full_name" text,
	"email" text,
	"phone" text,
	"city" text,
	"country" text,
	"profile_photo" text,
	"eligible_us" text,
	"eligibility_details" text,
	"years_experience" text,
	"currently_represented" text,
	"representation_details" text,
	"union_affiliations" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "editor_creative_styles" (
	"id" serial PRIMARY KEY NOT NULL,
	"editor_id" integer NOT NULL,
	"visual_styles" jsonb DEFAULT '[]'::jsonb,
	"editing_specialties" jsonb DEFAULT '[]'::jsonb,
	"software_proficiency" jsonb DEFAULT '[]'::jsonb,
	"editing_pace" jsonb DEFAULT '[]'::jsonb,
	"color_palettes" jsonb DEFAULT '[]'::jsonb,
	"visual_influences" jsonb DEFAULT '[]'::jsonb,
	"influencing_editors" jsonb DEFAULT '[]'::jsonb,
	"reference_links" text,
	"style_description" text,
	"turnaround_speed" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "editor_portfolio_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"editor_id" integer NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"category" text,
	"client_name" text,
	"agency_name" text,
	"year" integer,
	"media_type" text DEFAULT 'video',
	"video_url" text,
	"thumbnail_url" text,
	"vimeo_id" text,
	"youtube_id" text,
	"project_type" text,
	"duration_seconds" integer,
	"director_name" text,
	"role" text DEFAULT 'editor',
	"software_used" text[],
	"style_tags" jsonb DEFAULT '[]'::jsonb,
	"category_tags" jsonb DEFAULT '[]'::jsonb,
	"featured" boolean DEFAULT false,
	"display_order" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "editor_profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"bio" text,
	"location" text,
	"website" text,
	"available_for_work" boolean DEFAULT true,
	"experience_level" text,
	"portfolio_urls" jsonb DEFAULT '[]'::jsonb,
	"photo_url" text,
	"software_proficiency" jsonb DEFAULT '{}'::jsonb,
	"editing_style" text,
	"specialties" text[],
	"color_grading_capable" boolean DEFAULT false,
	"motion_graphics_capable" boolean DEFAULT false,
	"sound_design_capable" boolean DEFAULT false,
	"hardware_setup" text,
	"remote_capable" boolean DEFAULT true,
	"gender" text,
	"nationality" text,
	"territories" text,
	"day_rate" integer,
	"passports" jsonb DEFAULT '[]'::jsonb,
	"instagram_url" text,
	"phone_number" text,
	"immigration_status" text,
	"agreement_accepted" boolean DEFAULT false,
	"agreement_accepted_date" timestamp,
	"signature_request_id" text,
	"signature_url" text,
	"signature_status" text DEFAULT 'not_started',
	"signature_completed_at" timestamp,
	"press_content" text,
	"extended_bio" text,
	"contact_info" text,
	"visa_details" jsonb,
	"work_restrictions" text,
	"location_strategy" text DEFAULT 'anywhere',
	"preferred_countries" text[] DEFAULT '{}',
	"excluded_countries" text[] DEFAULT '{}',
	"home_base_country" text,
	"home_base_city" text,
	"home_base_lat" real,
	"home_base_lng" real,
	"max_travel_distance" integer,
	"remote_work_available" boolean DEFAULT false,
	"location_notes" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "editor_profiles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "editor_questionnaires" (
	"id" serial PRIMARY KEY NOT NULL,
	"editor_id" integer NOT NULL,
	"basic_info_id" integer,
	"professional_links_id" integer,
	"creative_style_id" integer,
	"project_preference_id" integer,
	"working_style_id" integer,
	"availability_id" integer,
	"career_focus_id" integer,
	"open_ended_response_id" integer,
	"completed_at" timestamp,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"completion_percentage" integer DEFAULT 0,
	"embeddings" jsonb
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "editor_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"editor_id" integer NOT NULL,
	"tag_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "feature_flags" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"enabled" boolean DEFAULT false,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "feature_flags_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "matching_analytics" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer,
	"director_id" integer,
	"compatibility_score" real NOT NULL,
	"matching_factors" jsonb,
	"selected_for_shortlist" boolean DEFAULT false,
	"client_feedback" text,
	"director_response" text,
	"final_outcome" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"from_user_id" integer NOT NULL,
	"to_user_id" integer NOT NULL,
	"project_id" integer,
	"content" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"read" boolean DEFAULT false,
	"flagged" boolean DEFAULT false,
	"moderated" boolean DEFAULT false,
	"message_type" text DEFAULT 'standard',
	"action_url" text,
	"notification_sent" boolean DEFAULT false,
	"notification_sent_at" timestamp,
	"notification_id" text
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "music_compatibility_scores" (
	"id" serial PRIMARY KEY NOT NULL,
	"director_id" integer NOT NULL,
	"project_id" integer NOT NULL,
	"overall_score" numeric(3, 2),
	"personality_match_score" numeric(3, 2),
	"style_match_score" numeric(3, 2),
	"mood_match_score" numeric(3, 2),
	"compatibility_explanation" text,
	"calculated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "notification_history" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"queue_id" integer,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"category" text NOT NULL,
	"priority" text NOT NULL,
	"channel" text NOT NULL,
	"onesignal_notification_id" text,
	"onesignal_external_id" text,
	"status" text NOT NULL,
	"read" boolean DEFAULT false,
	"read_at" timestamp,
	"clicked" boolean DEFAULT false,
	"clicked_at" timestamp,
	"data" jsonb DEFAULT '{}'::jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"delivered_at" timestamp
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "notification_preferences" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"global_enabled" boolean DEFAULT true,
	"quiet_hours_start" text DEFAULT '22:00',
	"quiet_hours_end" text DEFAULT '08:00',
	"timezone" text DEFAULT 'UTC',
	"project_updates_enabled" boolean DEFAULT true,
	"messages_enabled" boolean DEFAULT true,
	"system_enabled" boolean DEFAULT true,
	"availability_enabled" boolean DEFAULT true,
	"agreements_enabled" boolean DEFAULT true,
	"portfolio_enabled" boolean DEFAULT true,
	"analytics_enabled" boolean DEFAULT false,
	"push_enabled" boolean DEFAULT true,
	"email_enabled" boolean DEFAULT true,
	"sms_enabled" boolean DEFAULT false,
	"in_app_enabled" boolean DEFAULT true,
	"min_priority_push" text DEFAULT 'medium',
	"min_priority_email" text DEFAULT 'high',
	"min_priority_sms" text DEFAULT 'urgent',
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "notification_preferences_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "notification_queue" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"template_id" integer,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"category" text NOT NULL,
	"priority" text NOT NULL,
	"channels" text[] NOT NULL,
	"data" jsonb DEFAULT '{}'::jsonb,
	"scheduled_for" timestamp DEFAULT now() NOT NULL,
	"status" text DEFAULT 'pending',
	"attempts" integer DEFAULT 0,
	"max_attempts" integer DEFAULT 3,
	"push_result" jsonb,
	"email_result" jsonb,
	"sms_result" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"processed_at" timestamp,
	"sent_at" timestamp,
	"failed_at" timestamp
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "notification_templates" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"priority" text NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"email_subject" text,
	"email_body" text,
	"sms_message" text,
	"icon" text,
	"image" text,
	"url" text,
	"web_url" text,
	"app_url" text,
	"variables" jsonb DEFAULT '[]'::jsonb,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "notification_templates_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "onesignal_players" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"player_id" text NOT NULL,
	"device_type" text NOT NULL,
	"device_model" text,
	"device_os" text,
	"app_version" text,
	"is_active" boolean DEFAULT true,
	"last_seen" timestamp DEFAULT now() NOT NULL,
	"timezone" text,
	"language" text,
	"country" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "onesignal_players_player_id_unique" UNIQUE("player_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "package_analytics" (
	"id" serial PRIMARY KEY NOT NULL,
	"package_id" integer NOT NULL,
	"creator_id" integer NOT NULL,
	"record_date" timestamp NOT NULL,
	"period_type" text NOT NULL,
	"view_count" integer DEFAULT 0,
	"inquiry_count" integer DEFAULT 0,
	"proposal_requests" integer DEFAULT 0,
	"booking_count" integer DEFAULT 0,
	"conversion_rate" numeric(5, 2) DEFAULT '0',
	"total_revenue" integer DEFAULT 0,
	"average_booking_value" integer DEFAULT 0,
	"revenue_growth" numeric(5, 2) DEFAULT '0',
	"click_through_rate" numeric(5, 2) DEFAULT '0',
	"time_spent_viewing" integer DEFAULT 0,
	"return_visitor_rate" numeric(5, 2) DEFAULT '0',
	"market_position" integer,
	"price_competitiveness" numeric(5, 2),
	"average_rating" numeric(3, 2) DEFAULT '0',
	"review_count" integer DEFAULT 0,
	"client_satisfaction_score" numeric(5, 2),
	"optimization_suggestions" jsonb DEFAULT '[]'::jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "password_reset_tokens" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"used" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now(),
	CONSTRAINT "password_reset_tokens_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "performance_cache" (
	"id" serial PRIMARY KEY NOT NULL,
	"cache_key" text NOT NULL,
	"cache_data" jsonb NOT NULL,
	"document_hash" text,
	"expires_at" timestamp NOT NULL,
	"hit_count" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "performance_cache_cache_key_unique" UNIQUE("cache_key")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "photographer_creative_styles" (
	"id" serial PRIMARY KEY NOT NULL,
	"photographer_id" integer NOT NULL,
	"visual_styles" jsonb DEFAULT '[]'::jsonb,
	"photography_specialties" jsonb DEFAULT '[]'::jsonb,
	"technical_skills" jsonb DEFAULT '[]'::jsonb,
	"color_palettes" jsonb DEFAULT '[]'::jsonb,
	"visual_influences" jsonb DEFAULT '[]'::jsonb,
	"influencing_photographers" jsonb DEFAULT '[]'::jsonb,
	"reference_links" text,
	"style_description" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "photographer_portfolio_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"photographer_id" integer NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"category" text,
	"client_name" text,
	"agency_name" text,
	"year" integer,
	"media_type" text DEFAULT 'image',
	"media_urls" jsonb NOT NULL,
	"platform" text,
	"platform_id" text,
	"style_tags" jsonb DEFAULT '[]'::jsonb,
	"category_tags" jsonb DEFAULT '[]'::jsonb,
	"shooting_conditions" text[],
	"role" text DEFAULT 'primary photographer',
	"team_credits" jsonb DEFAULT '{}'::jsonb,
	"budget_tier" text,
	"usage_rights" text,
	"featured" boolean DEFAULT false,
	"display_order" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "photographer_profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"bio" text,
	"location" text,
	"website" text,
	"available_for_work" boolean DEFAULT true,
	"experience_level" text,
	"portfolio_urls" jsonb DEFAULT '[]'::jsonb,
	"photo_url" text,
	"specialty" text[] DEFAULT '{}',
	"equipment_list" jsonb DEFAULT '{}'::jsonb,
	"studio_access" boolean DEFAULT false,
	"studio_location" text,
	"portfolio_website" text,
	"publication_credits" jsonb DEFAULT '[]'::jsonb,
	"shooting_style" text,
	"post_production_capable" boolean DEFAULT true,
	"gender" text,
	"nationality" text,
	"territories" text,
	"day_rate" integer,
	"passports" jsonb DEFAULT '[]'::jsonb,
	"instagram_url" text,
	"snapchat_url" text,
	"phone_number" text,
	"immigration_status" text,
	"agreement_accepted" boolean DEFAULT false,
	"agreement_accepted_date" timestamp,
	"agreement_accepted_by_admin" boolean DEFAULT false,
	"agreement_version" text,
	"signature_request_id" text,
	"signature_url" text,
	"signature_status" text DEFAULT 'not_started',
	"signature_completed_at" timestamp,
	"questionnaire_completed" boolean DEFAULT false,
	"questionnaire_completed_at" timestamp,
	"press_content" text,
	"extended_bio" text,
	"contact_info" text,
	"visa_details" jsonb,
	"work_restrictions" text,
	"location_strategy" text DEFAULT 'anywhere',
	"preferred_countries" text[] DEFAULT '{}',
	"excluded_countries" text[] DEFAULT '{}',
	"home_base_country" text,
	"home_base_city" text,
	"home_base_lat" real,
	"home_base_lng" real,
	"max_travel_distance" integer,
	"remote_work_available" boolean DEFAULT false,
	"location_notes" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "photographer_profiles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "photographer_questionnaires" (
	"id" serial PRIMARY KEY NOT NULL,
	"photographer_id" integer NOT NULL,
	"basic_info_id" integer,
	"professional_links_id" integer,
	"creative_style_id" integer,
	"project_preference_id" integer,
	"working_style_id" integer,
	"availability_id" integer,
	"career_focus_id" integer,
	"open_ended_response_id" integer,
	"completed_at" timestamp,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"completion_percentage" integer DEFAULT 0,
	"embeddings" jsonb
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "photographer_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"photographer_id" integer NOT NULL,
	"tag_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "portfolio_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"director_id" integer NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"category" text NOT NULL,
	"image_url" text,
	"video_url" text NOT NULL,
	"thumbnail_url" text,
	"client_name" text,
	"year" integer,
	"sort_order" integer DEFAULT 0,
	"display_order" integer DEFAULT 0,
	"featured" boolean DEFAULT false,
	"is_public" boolean DEFAULT true,
	"creative_intent" text,
	"technical_approach" text,
	"client_context" text,
	"director_role" text,
	"budget_tier" text,
	"production_challenges" text,
	"creative_categories" jsonb,
	"visual_styles" jsonb,
	"admin_notes" text,
	"admin_tags" jsonb,
	"admin_edits" jsonb,
	"flagged_for_review" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "project_documents" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"file_name" text NOT NULL,
	"file_path" text NOT NULL,
	"file_size" integer NOT NULL,
	"file_type" text NOT NULL,
	"document_type" text NOT NULL,
	"description" text,
	"uploaded_at" timestamp DEFAULT now() NOT NULL,
	"uploaded_by" integer NOT NULL,
	"text_content" text,
	"ai_extracted_data" jsonb,
	"extraction_confidence" numeric(3, 2),
	"benchmark_data" jsonb,
	"processing_status" text DEFAULT 'pending',
	"extracted_images" jsonb,
	"processing_started_at" timestamp,
	"processing_completed_at" timestamp,
	"raw_tag_insights" text[]
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "project_metrics" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"brief_submission_date" timestamp,
	"ai_matching_date" timestamp,
	"admin_review_date" timestamp,
	"client_shortlist_date" timestamp,
	"treatments_received_date" timestamp,
	"winner_selected_date" timestamp,
	"project_completed_date" timestamp,
	"total_directors_matched" integer,
	"total_directors_interested" integer,
	"total_directors_shortlisted" integer,
	"total_treatments_submitted" integer,
	"client_satisfaction_score" integer,
	"director_satisfaction_score" integer,
	"project_success_notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "project_music_references" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"artist_references" jsonb DEFAULT '[]'::jsonb,
	"song_references" jsonb DEFAULT '[]'::jsonb,
	"music_styles" jsonb DEFAULT '[]'::jsonb,
	"music_mood" text,
	"music_tempo" text,
	"music_notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "project_music_references_project_id_unique" UNIQUE("project_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "project_role_requirements" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"role" text NOT NULL,
	"quantity_needed" integer DEFAULT 1,
	"specific_requirements" text,
	"budget_min" integer,
	"budget_max" integer,
	"experience_level_required" text,
	"required_skills" jsonb DEFAULT '[]'::jsonb,
	"nice_to_have_skills" jsonb DEFAULT '[]'::jsonb,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "project_tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"tag_id" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "projects" (
	"id" serial PRIMARY KEY NOT NULL,
	"client_id" integer NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"brief" text,
	"background" text,
	"business_challenge" text,
	"campaign_objectives" text,
	"target_audience" text,
	"key_insights" text,
	"campaign_proposition" text,
	"tone_and_manner" text,
	"creative_direction" text,
	"creative_links" jsonb,
	"deliverables" jsonb,
	"timing" text,
	"budget_min" integer,
	"budget_max" integer,
	"project_type" text[],
	"location" text,
	"build_required" boolean DEFAULT false,
	"prelight_days" integer,
	"full_production_bid" boolean DEFAULT false,
	"measurement_criteria" text,
	"additional_considerations" text,
	"notes" text,
	"award_date" timestamp,
	"deadline" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"admin_feedback" text,
	"extracted_budget_min" integer,
	"extracted_budget_max" integer,
	"extracted_deadline" date,
	"extracted_project_type" text,
	"creative_decks" jsonb DEFAULT '[]'::jsonb,
	"production_docs" jsonb DEFAULT '[]'::jsonb,
	"shoot_country" text,
	"shoot_city" text,
	"shoot_lat" real,
	"shoot_lng" real,
	"allow_remote" boolean DEFAULT false,
	"local_talent_preferred" boolean DEFAULT false,
	"share_with_company" boolean DEFAULT false,
	"shared_with_emails" jsonb DEFAULT '[]'::jsonb
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "provider_users" (
	"id" serial PRIMARY KEY NOT NULL,
	"provider" text NOT NULL,
	"provider_id" text NOT NULL,
	"email" varchar,
	"first_name" varchar,
	"last_name" varchar,
	"profile_image_url" varchar,
	"role" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "reel_feedback" (
	"id" serial PRIMARY KEY NOT NULL,
	"director_profile_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"project_id" integer,
	"feedback_type" text NOT NULL,
	"notes" text,
	"timestamp" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "replit_users" (
	"id" varchar PRIMARY KEY NOT NULL,
	"email" varchar,
	"first_name" varchar,
	"last_name" varchar,
	"profile_image_url" varchar,
	"role" text,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "replit_users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "sessions" (
	"sid" varchar PRIMARY KEY NOT NULL,
	"sess" jsonb NOT NULL,
	"expire" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "shortlists" (
	"id" serial PRIMARY KEY NOT NULL,
	"project_id" integer NOT NULL,
	"director_id" integer NOT NULL,
	"match_score" real,
	"selected" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"notification_sent_date" timestamp,
	"commitment_confirmed" boolean DEFAULT false,
	"commitment_date" timestamp,
	"treatment_deadline" timestamp,
	"is_winner" boolean DEFAULT false,
	"selection_date" timestamp,
	"notified_of_selection" boolean DEFAULT false,
	"notification_date" timestamp,
	"feedback_provided" boolean DEFAULT false,
	"selection_rationale" text
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "signature_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"document_id" text NOT NULL,
	"user_id" integer NOT NULL,
	"user_type" text NOT NULL,
	"status" text DEFAULT 'created' NOT NULL,
	"embedded_signing_url" text,
	"agreement_type" text NOT NULL,
	"agreement_version" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "signature_requests_document_id_unique" UNIQUE("document_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "system_settings" (
	"id" serial PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"value" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "system_settings_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "tags" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"type" text NOT NULL,
	CONSTRAINT "tags_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "talent_contact_inquiries" (
	"id" serial PRIMARY KEY NOT NULL,
	"talent_id" integer NOT NULL,
	"talent_name" text NOT NULL,
	"talent_type" text NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"company" text,
	"phone" text,
	"inquiry_type" text NOT NULL,
	"message" text NOT NULL,
	"source_url" text,
	"status" text DEFAULT 'new',
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "team_members" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"client_profile_id" integer NOT NULL,
	"role" text NOT NULL,
	"permissions" jsonb DEFAULT '[]'::jsonb,
	"invited_by" integer,
	"invited_at" timestamp DEFAULT now() NOT NULL,
	"invitation_accepted" boolean DEFAULT false,
	"invitation_accepted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "treatment_evaluations" (
	"id" serial PRIMARY KEY NOT NULL,
	"treatment_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"creative_score" integer,
	"feasibility_score" integer,
	"alignment_score" integer,
	"overall_score" integer,
	"comments" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "treatment_feedback" (
	"id" serial PRIMARY KEY NOT NULL,
	"treatment_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	"feedback_type" text NOT NULL,
	"notes" text,
	"timestamp" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "treatments" (
	"id" serial PRIMARY KEY NOT NULL,
	"shortlist_id" integer NOT NULL,
	"content" text NOT NULL,
	"attachments" jsonb,
	"status" text DEFAULT 'submitted' NOT NULL,
	"feedback" text,
	"submitted_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"reviewed_by_client" boolean DEFAULT false,
	"review_date" timestamp,
	"client_notes" text
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "user_availability" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"role" text NOT NULL,
	"regional_expertise" text,
	"markets_experience" text,
	"territories_unavailable" text,
	"travel_availability" boolean DEFAULT true,
	"typical_day_rate" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "user_integrations" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"role" text NOT NULL,
	"spotify_connected" boolean DEFAULT false,
	"spotify_data" jsonb,
	"instagram_connected" boolean DEFAULT false,
	"instagram_data" jsonb,
	"tiktok_connected" boolean DEFAULT false,
	"tiktok_data" jsonb,
	"youtube_connected" boolean DEFAULT false,
	"youtube_data" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "user_profiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"role" text NOT NULL,
	"completion_status" integer DEFAULT 0,
	"is_active" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "user_profiles_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"password" text NOT NULL,
	"role" text DEFAULT 'client' NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"profile_image_url" text,
	"verified" boolean DEFAULT false,
	"status" text DEFAULT 'active' NOT NULL,
	"onesignal_player_ids" text[],
	"onesignal_external_id" text,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "ai_extraction_analytics" ADD CONSTRAINT "ai_extraction_analytics_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "ai_matching_configurations" ADD CONSTRAINT "ai_matching_configurations_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "ai_matching_configurations" ADD CONSTRAINT "ai_matching_configurations_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "ai_matching_results" ADD CONSTRAINT "ai_matching_results_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "ai_matching_results" ADD CONSTRAINT "ai_matching_results_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "analytics_dashboard_widgets" ADD CONSTRAINT "analytics_dashboard_widgets_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "availability_checks" ADD CONSTRAINT "availability_checks_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "availability_checks" ADD CONSTRAINT "availability_checks_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "client_profiles" ADD CONSTRAINT "client_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "client_profiles" ADD CONSTRAINT "client_profiles_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "companies" ADD CONSTRAINT "companies_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "company_members" ADD CONSTRAINT "company_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "company_members" ADD CONSTRAINT "company_members_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "company_members" ADD CONSTRAINT "company_members_invited_by_users_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creative_availability_checks" ADD CONSTRAINT "creative_availability_checks_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creative_availability_checks" ADD CONSTRAINT "creative_availability_checks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_analytics_history" ADD CONSTRAINT "creator_analytics_history_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_basic_info" ADD CONSTRAINT "creator_basic_info_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_career_focus" ADD CONSTRAINT "creator_career_focus_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_content_packages" ADD CONSTRAINT "creator_content_packages_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_creative_styles" ADD CONSTRAINT "creator_creative_styles_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_open_ended_responses" ADD CONSTRAINT "creator_open_ended_responses_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_performance_benchmarks" ADD CONSTRAINT "creator_performance_benchmarks_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_portfolio_items" ADD CONSTRAINT "creator_portfolio_items_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_professional_links" ADD CONSTRAINT "creator_professional_links_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_profiles" ADD CONSTRAINT "creator_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_project_matches" ADD CONSTRAINT "creator_project_matches_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_project_matches" ADD CONSTRAINT "creator_project_matches_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_project_preferences" ADD CONSTRAINT "creator_project_preferences_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_questionnaires" ADD CONSTRAINT "creator_questionnaires_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_revenue_analytics" ADD CONSTRAINT "creator_revenue_analytics_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_social_accounts" ADD CONSTRAINT "creator_social_accounts_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_tags" ADD CONSTRAINT "creator_tags_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_tags" ADD CONSTRAINT "creator_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "creator_working_styles" ADD CONSTRAINT "creator_working_styles_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "curation_metrics" ADD CONSTRAINT "curation_metrics_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "curation_notes" ADD CONSTRAINT "curation_notes_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "curation_notes" ADD CONSTRAINT "curation_notes_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "curation_notes" ADD CONSTRAINT "curation_notes_curator_id_users_id_fk" FOREIGN KEY ("curator_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_availability" ADD CONSTRAINT "director_availability_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_availability" ADD CONSTRAINT "director_availability_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_career_focus" ADD CONSTRAINT "director_career_focus_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_creative_styles" ADD CONSTRAINT "director_creative_styles_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_curation_status" ADD CONSTRAINT "director_curation_status_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_curation_status" ADD CONSTRAINT "director_curation_status_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_curation_status" ADD CONSTRAINT "director_curation_status_curator_id_users_id_fk" FOREIGN KEY ("curator_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_music_analysis" ADD CONSTRAINT "director_music_analysis_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_music_preferences" ADD CONSTRAINT "director_music_preferences_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_open_ended_responses" ADD CONSTRAINT "director_open_ended_responses_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_profiles" ADD CONSTRAINT "director_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_project_interests" ADD CONSTRAINT "director_project_interests_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_project_interests" ADD CONSTRAINT "director_project_interests_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_project_preferences" ADD CONSTRAINT "director_project_preferences_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_questionnaires" ADD CONSTRAINT "director_questionnaires_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_questionnaires" ADD CONSTRAINT "director_questionnaires_creative_style_id_director_creative_styles_id_fk" FOREIGN KEY ("creative_style_id") REFERENCES "public"."director_creative_styles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_questionnaires" ADD CONSTRAINT "director_questionnaires_project_preference_id_director_project_preferences_id_fk" FOREIGN KEY ("project_preference_id") REFERENCES "public"."director_project_preferences"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_questionnaires" ADD CONSTRAINT "director_questionnaires_working_style_id_director_working_styles_id_fk" FOREIGN KEY ("working_style_id") REFERENCES "public"."director_working_styles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_questionnaires" ADD CONSTRAINT "director_questionnaires_career_focus_id_director_career_focus_id_fk" FOREIGN KEY ("career_focus_id") REFERENCES "public"."director_career_focus"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_questionnaires" ADD CONSTRAINT "director_questionnaires_open_ended_response_id_director_open_ended_responses_id_fk" FOREIGN KEY ("open_ended_response_id") REFERENCES "public"."director_open_ended_responses"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_tags" ADD CONSTRAINT "director_tags_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_tags" ADD CONSTRAINT "director_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_unavailable_dates" ADD CONSTRAINT "director_unavailable_dates_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "director_working_styles" ADD CONSTRAINT "director_working_styles_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "editor_basic_info" ADD CONSTRAINT "editor_basic_info_editor_id_editor_profiles_id_fk" FOREIGN KEY ("editor_id") REFERENCES "public"."editor_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "editor_creative_styles" ADD CONSTRAINT "editor_creative_styles_editor_id_editor_profiles_id_fk" FOREIGN KEY ("editor_id") REFERENCES "public"."editor_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "editor_portfolio_items" ADD CONSTRAINT "editor_portfolio_items_editor_id_editor_profiles_id_fk" FOREIGN KEY ("editor_id") REFERENCES "public"."editor_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "editor_profiles" ADD CONSTRAINT "editor_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "editor_questionnaires" ADD CONSTRAINT "editor_questionnaires_editor_id_editor_profiles_id_fk" FOREIGN KEY ("editor_id") REFERENCES "public"."editor_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "editor_tags" ADD CONSTRAINT "editor_tags_editor_id_editor_profiles_id_fk" FOREIGN KEY ("editor_id") REFERENCES "public"."editor_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "editor_tags" ADD CONSTRAINT "editor_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "matching_analytics" ADD CONSTRAINT "matching_analytics_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "matching_analytics" ADD CONSTRAINT "matching_analytics_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "messages" ADD CONSTRAINT "messages_from_user_id_users_id_fk" FOREIGN KEY ("from_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "messages" ADD CONSTRAINT "messages_to_user_id_users_id_fk" FOREIGN KEY ("to_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "messages" ADD CONSTRAINT "messages_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "music_compatibility_scores" ADD CONSTRAINT "music_compatibility_scores_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "music_compatibility_scores" ADD CONSTRAINT "music_compatibility_scores_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "notification_history" ADD CONSTRAINT "notification_history_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "notification_history" ADD CONSTRAINT "notification_history_queue_id_notification_queue_id_fk" FOREIGN KEY ("queue_id") REFERENCES "public"."notification_queue"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "notification_queue" ADD CONSTRAINT "notification_queue_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "notification_queue" ADD CONSTRAINT "notification_queue_template_id_notification_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."notification_templates"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "onesignal_players" ADD CONSTRAINT "onesignal_players_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "package_analytics" ADD CONSTRAINT "package_analytics_package_id_creator_content_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."creator_content_packages"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "package_analytics" ADD CONSTRAINT "package_analytics_creator_id_creator_profiles_id_fk" FOREIGN KEY ("creator_id") REFERENCES "public"."creator_profiles"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "photographer_creative_styles" ADD CONSTRAINT "photographer_creative_styles_photographer_id_photographer_profiles_id_fk" FOREIGN KEY ("photographer_id") REFERENCES "public"."photographer_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "photographer_portfolio_items" ADD CONSTRAINT "photographer_portfolio_items_photographer_id_photographer_profiles_id_fk" FOREIGN KEY ("photographer_id") REFERENCES "public"."photographer_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "photographer_profiles" ADD CONSTRAINT "photographer_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "photographer_questionnaires" ADD CONSTRAINT "photographer_questionnaires_photographer_id_photographer_profiles_id_fk" FOREIGN KEY ("photographer_id") REFERENCES "public"."photographer_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "photographer_tags" ADD CONSTRAINT "photographer_tags_photographer_id_photographer_profiles_id_fk" FOREIGN KEY ("photographer_id") REFERENCES "public"."photographer_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "photographer_tags" ADD CONSTRAINT "photographer_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "portfolio_items" ADD CONSTRAINT "portfolio_items_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "project_documents" ADD CONSTRAINT "project_documents_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "project_documents" ADD CONSTRAINT "project_documents_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "project_metrics" ADD CONSTRAINT "project_metrics_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "project_music_references" ADD CONSTRAINT "project_music_references_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "project_role_requirements" ADD CONSTRAINT "project_role_requirements_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "project_tags" ADD CONSTRAINT "project_tags_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "project_tags" ADD CONSTRAINT "project_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "projects" ADD CONSTRAINT "projects_client_id_client_profiles_id_fk" FOREIGN KEY ("client_id") REFERENCES "public"."client_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "reel_feedback" ADD CONSTRAINT "reel_feedback_director_profile_id_director_profiles_id_fk" FOREIGN KEY ("director_profile_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "reel_feedback" ADD CONSTRAINT "reel_feedback_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "reel_feedback" ADD CONSTRAINT "reel_feedback_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "shortlists" ADD CONSTRAINT "shortlists_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "shortlists" ADD CONSTRAINT "shortlists_director_id_director_profiles_id_fk" FOREIGN KEY ("director_id") REFERENCES "public"."director_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "signature_requests" ADD CONSTRAINT "signature_requests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "team_members" ADD CONSTRAINT "team_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "team_members" ADD CONSTRAINT "team_members_client_profile_id_client_profiles_id_fk" FOREIGN KEY ("client_profile_id") REFERENCES "public"."client_profiles"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "team_members" ADD CONSTRAINT "team_members_invited_by_users_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "treatment_evaluations" ADD CONSTRAINT "treatment_evaluations_treatment_id_treatments_id_fk" FOREIGN KEY ("treatment_id") REFERENCES "public"."treatments"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "treatment_evaluations" ADD CONSTRAINT "treatment_evaluations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "treatment_feedback" ADD CONSTRAINT "treatment_feedback_treatment_id_treatments_id_fk" FOREIGN KEY ("treatment_id") REFERENCES "public"."treatments"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "treatment_feedback" ADD CONSTRAINT "treatment_feedback_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "treatments" ADD CONSTRAINT "treatments_shortlist_id_shortlists_id_fk" FOREIGN KEY ("shortlist_id") REFERENCES "public"."shortlists"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "user_availability" ADD CONSTRAINT "user_availability_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "user_integrations" ADD CONSTRAINT "user_integrations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_ai_matching_project_id" ON "ai_matching_configurations" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_ai_matching_status" ON "ai_matching_configurations" USING btree ("status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_ai_matching_results_project_director" ON "ai_matching_results" USING btree ("project_id","director_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_ai_matching_results_configuration" ON "ai_matching_results" USING btree ("configuration_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_ai_matching_results_match_score" ON "ai_matching_results" USING btree ("match_score");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_creator_dashboard_widgets" ON "analytics_dashboard_widgets" USING btree ("creator_id","position");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_visible_widgets" ON "analytics_dashboard_widgets" USING btree ("creator_id","is_visible");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_creator_analytics_date" ON "creator_analytics_history" USING btree ("creator_id","record_date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_analytics_period" ON "creator_analytics_history" USING btree ("period_type","record_date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_creator_packages_active" ON "creator_content_packages" USING btree ("creator_id","is_active");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_packages_featured" ON "creator_content_packages" USING btree ("is_featured","display_order");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_creator_benchmarks" ON "creator_performance_benchmarks" USING btree ("creator_id","category");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_benchmark_performance" ON "creator_performance_benchmarks" USING btree ("creator_id","percentile_rank");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_creator_portfolio_featured" ON "creator_portfolio_items" USING btree ("creator_id","is_featured");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_portfolio_performance" ON "creator_portfolio_items" USING btree ("creator_id","engagement_rate");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_portfolio_category" ON "creator_portfolio_items" USING btree ("creator_id","portfolio_category");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_creator_project_unique" ON "creator_project_matches" USING btree ("creator_id","project_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_project_matches_score" ON "creator_project_matches" USING btree ("project_id","match_score");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_creator_matches_status" ON "creator_project_matches" USING btree ("creator_id","match_status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_creator_revenue_date" ON "creator_revenue_analytics" USING btree ("creator_id","record_date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_revenue_growth" ON "creator_revenue_analytics" USING btree ("creator_id","revenue_growth_rate");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_creator_platform_unique" ON "creator_social_accounts" USING btree ("creator_id","platform");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_onesignal_players_user_id" ON "onesignal_players" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_onesignal_players_player_id" ON "onesignal_players" USING btree ("player_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_package_analytics_date" ON "package_analytics" USING btree ("package_id","record_date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_package_analytics_performance" ON "package_analytics" USING btree ("package_id","conversion_rate");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_creator_package_analytics" ON "package_analytics" USING btree ("creator_id","record_date");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "sessions" USING btree ("expire");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_user_availability_unique" ON "user_availability" USING btree ("user_id","role");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_user_integrations_unique" ON "user_integrations" USING btree ("user_id","role");