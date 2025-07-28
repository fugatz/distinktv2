--
-- PostgreSQL database dump
--

-- Dumped from database version 16.9
-- Dumped by pg_dump version 16.9

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: admin_action_logs; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.admin_action_logs (
    id integer NOT NULL,
    user_id integer NOT NULL,
    user_email text NOT NULL,
    action text NOT NULL,
    resource_type text NOT NULL,
    resource_id integer NOT NULL,
    project_id integer NOT NULL,
    changes jsonb DEFAULT '{}'::jsonb NOT NULL,
    reason text,
    ip_address text,
    user_agent text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT admin_action_logs_action_check CHECK ((action = ANY (ARRAY['curate'::text, 'approve'::text, 'reject'::text, 'bulk_update'::text]))),
    CONSTRAINT admin_action_logs_resource_type_check CHECK ((resource_type = ANY (ARRAY['match'::text, 'project'::text])))
);


ALTER TABLE public.admin_action_logs OWNER TO neondb_owner;

--
-- Name: admin_action_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.admin_action_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.admin_action_logs_id_seq OWNER TO neondb_owner;

--
-- Name: admin_action_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.admin_action_logs_id_seq OWNED BY public.admin_action_logs.id;


--
-- Name: ai_extraction_analytics; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.ai_extraction_analytics (
    id integer NOT NULL,
    project_id integer,
    extraction_time_ms integer NOT NULL,
    fields_extracted integer NOT NULL,
    confidence_scores jsonb,
    user_modifications jsonb,
    document_type text,
    document_size_bytes integer,
    processing_model text DEFAULT 'gpt-4o'::text,
    error_details jsonb,
    benchmark_data_generated boolean DEFAULT false,
    scope_warnings_triggered integer DEFAULT 0,
    value_optimizations_count integer DEFAULT 0,
    similarity_score real,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.ai_extraction_analytics OWNER TO neondb_owner;

--
-- Name: ai_extraction_analytics_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.ai_extraction_analytics_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ai_extraction_analytics_id_seq OWNER TO neondb_owner;

--
-- Name: ai_extraction_analytics_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.ai_extraction_analytics_id_seq OWNED BY public.ai_extraction_analytics.id;


--
-- Name: ai_matching_configurations; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.ai_matching_configurations (
    id integer NOT NULL,
    project_id integer NOT NULL,
    batch_size integer DEFAULT 20,
    min_match_score numeric(3,2) DEFAULT 0.85,
    day_rate_variance numeric(3,2) DEFAULT 0.15,
    created_by integer NOT NULL,
    status text DEFAULT 'pending'::text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.ai_matching_configurations OWNER TO neondb_owner;

--
-- Name: ai_matching_configurations_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.ai_matching_configurations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ai_matching_configurations_id_seq OWNER TO neondb_owner;

--
-- Name: ai_matching_configurations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.ai_matching_configurations_id_seq OWNED BY public.ai_matching_configurations.id;


--
-- Name: ai_matching_results; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.ai_matching_results (
    id integer NOT NULL,
    configuration_id integer NOT NULL,
    project_id integer NOT NULL,
    director_id integer NOT NULL,
    batch_number integer NOT NULL,
    match_score numeric(3,2) NOT NULL,
    confidence_level text NOT NULL,
    reasoning text,
    match_factors jsonb,
    processing_time_ms integer,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.ai_matching_results OWNER TO neondb_owner;

--
-- Name: ai_matching_results_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.ai_matching_results_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.ai_matching_results_id_seq OWNER TO neondb_owner;

--
-- Name: ai_matching_results_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.ai_matching_results_id_seq OWNED BY public.ai_matching_results.id;


--
-- Name: analytics_dashboard_widgets; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.analytics_dashboard_widgets (
    id integer NOT NULL,
    creator_id integer NOT NULL,
    widget_type text NOT NULL,
    widget_title text NOT NULL,
    "position" integer NOT NULL,
    size text DEFAULT 'medium'::text,
    is_visible boolean DEFAULT true,
    widget_config jsonb DEFAULT '{}'::jsonb,
    refresh_interval integer DEFAULT 3600,
    last_refreshed timestamp without time zone,
    auto_refresh boolean DEFAULT true,
    custom_styling jsonb,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT analytics_dashboard_widgets_size_check CHECK ((size = ANY (ARRAY['small'::text, 'medium'::text, 'large'::text, 'full'::text]))),
    CONSTRAINT analytics_dashboard_widgets_widget_type_check CHECK ((widget_type = ANY (ARRAY['revenue_chart'::text, 'package_performance'::text, 'engagement_metrics'::text, 'client_analytics'::text, 'growth_trends'::text, 'benchmarks'::text, 'goals'::text, 'calendar'::text])))
);


ALTER TABLE public.analytics_dashboard_widgets OWNER TO neondb_owner;

--
-- Name: analytics_dashboard_widgets_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.analytics_dashboard_widgets_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.analytics_dashboard_widgets_id_seq OWNER TO neondb_owner;

--
-- Name: analytics_dashboard_widgets_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.analytics_dashboard_widgets_id_seq OWNED BY public.analytics_dashboard_widgets.id;


--
-- Name: availability_check_analytics; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.availability_check_analytics (
    id integer NOT NULL,
    project_id integer,
    total_invited integer DEFAULT 0,
    total_responded integer DEFAULT 0,
    interested_count integer DEFAULT 0,
    not_interested_count integer DEFAULT 0,
    no_response_count integer DEFAULT 0,
    legal_eligible_count integer DEFAULT 0,
    legal_ineligible_count integer DEFAULT 0,
    location_accepted_count integer DEFAULT 0,
    location_declined_count integer DEFAULT 0,
    rate_accepted_count integer DEFAULT 0,
    rate_negotiated_count integer DEFAULT 0,
    avg_response_time_hours numeric(10,2),
    avg_negotiated_rate_variance numeric(5,2),
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.availability_check_analytics OWNER TO neondb_owner;

--
-- Name: availability_check_analytics_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.availability_check_analytics_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.availability_check_analytics_id_seq OWNER TO neondb_owner;

--
-- Name: availability_check_analytics_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.availability_check_analytics_id_seq OWNED BY public.availability_check_analytics.id;


--
-- Name: availability_check_config; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.availability_check_config (
    id integer NOT NULL,
    project_type character varying(255),
    location_preference_weight integer DEFAULT 20,
    legal_requirement_weight integer DEFAULT 30,
    rate_negotiation_enabled boolean DEFAULT true,
    max_rate_variance_percent integer DEFAULT 20,
    auto_decline_on_legal_fail boolean DEFAULT false,
    require_location_confirmation boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.availability_check_config OWNER TO neondb_owner;

--
-- Name: availability_check_config_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.availability_check_config_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.availability_check_config_id_seq OWNER TO neondb_owner;

--
-- Name: availability_check_config_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.availability_check_config_id_seq OWNED BY public.availability_check_config.id;


--
-- Name: availability_checks; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.availability_checks (
    id integer NOT NULL,
    project_id integer NOT NULL,
    director_id integer NOT NULL,
    role text DEFAULT 'director'::text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    request_sent_at timestamp without time zone,
    response_received_at timestamp without time zone,
    message text,
    director_response text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    has_calendar_conflict boolean DEFAULT false,
    conflict_dates jsonb,
    response_deadline timestamp without time zone,
    reminders_sent integer DEFAULT 0,
    last_reminder_sent timestamp without time zone,
    work_location text,
    work_country text,
    work_city text,
    requires_work_authorization boolean DEFAULT false,
    legal_eligibility_confirmed boolean DEFAULT false,
    location_accepted boolean DEFAULT false,
    gross_rate numeric(10,2),
    platform_commission numeric(10,2) DEFAULT 1000,
    net_rate numeric(10,2),
    talent_day_rate numeric(10,2),
    rate_accepted boolean DEFAULT false,
    interest_level text DEFAULT 'pending'::text,
    interest_notes text,
    decline_reason text,
    decline_reason_details text,
    work_location_preference text DEFAULT 'on_location'::text,
    work_location_country text,
    work_location_city text,
    work_location_lat real,
    work_location_lng real,
    location_notes text,
    interested_status text DEFAULT 'pending'::text,
    legal_country text,
    work_permit_status text,
    tax_status text,
    legal_notes text,
    has_work_permit boolean DEFAULT false,
    work_permit_details text,
    proposed_day_rate integer,
    proposed_total_fee integer,
    proposed_gross_rate integer,
    proposed_net_rate integer,
    final_gross_rate integer,
    final_net_rate integer,
    rate_currency text DEFAULT 'USD'::text,
    rate_notes text,
    final_rate_confirmed boolean DEFAULT false,
    cancelled_at timestamp without time zone,
    cancelled_by_user_id integer,
    rate_below_preference boolean DEFAULT false,
    email_sent_at timestamp without time zone,
    email_opened_at timestamp without time zone,
    response_time interval,
    internal_notes text,
    cancelled_reason text,
    platform_commission_basis_points integer,
    total_project_fee integer,
    talent_share_basis_points integer,
    platform_fee integer,
    talent_net_fee integer,
    payment_terms text,
    payment_schedule text,
    contract_type text,
    confidentiality_level text,
    usage_rights text,
    counter_rate integer,
    talent_response text,
    talent_comments text,
    admin_notes text,
    negotiation_status text,
    alternative_dates text,
    equipment_available boolean DEFAULT false,
    team_size_requested integer,
    collaboration_preference text,
    additional_requirements text,
    client_budget_range text,
    first_reminder_sent_at timestamp without time zone,
    second_reminder_sent_at timestamp without time zone,
    unable_to_work_dates text,
    alternative_talent_suggested text,
    available_from date,
    available_to date,
    partial_availability boolean DEFAULT false,
    availability_notes text,
    email_sent boolean DEFAULT false,
    email_clicked_at timestamp without time zone,
    form_submitted_at timestamp without time zone,
    interest_confirmed_at timestamp without time zone,
    talent_id integer,
    talent_type text,
    proposed_timeline text,
    treatment_submitted boolean DEFAULT false,
    treatment_url text,
    treatment_submitted_at timestamp without time zone,
    quoted_rate integer,
    net_rate_for_talent integer,
    rate_gross_margin integer,
    legal_confirmation_required boolean DEFAULT false,
    legal_confirmation_received boolean DEFAULT false,
    legal_confirmation_received_at timestamp without time zone,
    signature_build_id text,
    signature_completed boolean DEFAULT false,
    signature_completed_at timestamp without time zone,
    work_location_state text,
    remote_work_offered boolean DEFAULT false,
    travel_required boolean DEFAULT false,
    travel_details text,
    accommodation_provided boolean DEFAULT false,
    accommodation_details text,
    expenses_reimbursement boolean DEFAULT false,
    per_diem_amount integer,
    declined_reason text,
    reminder_sent_at timestamp without time zone,
    compatibility_score real,
    matching_factors jsonb,
    selected_for_shortlist boolean DEFAULT false,
    client_feedback text,
    final_outcome text
);


ALTER TABLE public.availability_checks OWNER TO neondb_owner;

--
-- Name: availability_checks_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.availability_checks_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.availability_checks_id_seq OWNER TO neondb_owner;

--
-- Name: availability_checks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.availability_checks_id_seq OWNED BY public.availability_checks.id;


--
-- Name: availability_email_templates; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.availability_email_templates (
    id integer NOT NULL,
    template_key character varying(255) NOT NULL,
    template_name character varying(255) NOT NULL,
    subject character varying(500),
    body_template text,
    variables jsonb,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.availability_email_templates OWNER TO neondb_owner;

--
-- Name: availability_email_templates_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.availability_email_templates_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.availability_email_templates_id_seq OWNER TO neondb_owner;

--
-- Name: availability_email_templates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.availability_email_templates_id_seq OWNED BY public.availability_email_templates.id;


--
-- Name: client_profiles; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.client_profiles (
    id integer NOT NULL,
    user_id integer NOT NULL,
    company_name text NOT NULL,
    industry text,
    website text,
    company_size text,
    company_id integer,
    use_company_resources boolean DEFAULT false,
    signature_request_id text,
    signature_url text,
    signature_completed_at timestamp without time zone,
    signature_status text,
    agreement_accepted boolean DEFAULT false,
    agreement_accepted_date timestamp without time zone,
    cell_phone text,
    business_phone text,
    phone_number text,
    email_notifications boolean DEFAULT true,
    push_notifications boolean DEFAULT true,
    sms_notifications boolean DEFAULT false,
    project_updates boolean DEFAULT true,
    marketing_emails boolean DEFAULT false
);


ALTER TABLE public.client_profiles OWNER TO neondb_owner;

--
-- Name: client_profiles_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.client_profiles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.client_profiles_id_seq OWNER TO neondb_owner;

--
-- Name: client_profiles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.client_profiles_id_seq OWNED BY public.client_profiles.id;


--
-- Name: client_selections; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.client_selections (
    id integer NOT NULL,
    project_id integer NOT NULL,
    talent_id integer NOT NULL,
    talent_role text NOT NULL,
    selection_phase text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    client_rating integer,
    client_feedback text,
    pitch_scheduled_at timestamp without time zone,
    pitch_completed_at timestamp without time zone,
    selection_reason text,
    rejection_reason text,
    metadata jsonb DEFAULT '{}'::jsonb,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.client_selections OWNER TO neondb_owner;

--
-- Name: client_selections_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.client_selections_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.client_selections_id_seq OWNER TO neondb_owner;

--
-- Name: client_selections_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.client_selections_id_seq OWNED BY public.client_selections.id;


--
-- Name: companies; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.companies (
    id integer NOT NULL,
    name text NOT NULL,
    industry text,
    website text,
    company_size text,
    logo text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    brand_history text,
    brand_guidelines text,
    style_guide text,
    previous_work jsonb,
    created_by integer,
    client_type text
);


ALTER TABLE public.companies OWNER TO neondb_owner;

--
-- Name: companies_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.companies_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.companies_id_seq OWNER TO neondb_owner;

--
-- Name: companies_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.companies_id_seq OWNED BY public.companies.id;


--
-- Name: company_members; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.company_members (
    id integer NOT NULL,
    user_id integer NOT NULL,
    company_id integer NOT NULL,
    role text DEFAULT 'member'::text NOT NULL,
    joined_at timestamp without time zone DEFAULT now() NOT NULL,
    invited_by integer
);


ALTER TABLE public.company_members OWNER TO neondb_owner;

--
-- Name: company_members_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.company_members_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.company_members_id_seq OWNER TO neondb_owner;

--
-- Name: company_members_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.company_members_id_seq OWNED BY public.company_members.id;


--
-- Name: creative_availability_checks; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creative_availability_checks (
    id integer NOT NULL,
    project_id integer NOT NULL,
    user_id integer NOT NULL,
    role text NOT NULL,
    status text DEFAULT 'pending'::text,
    request_sent_at timestamp without time zone,
    response_received_at timestamp without time zone,
    message text,
    creative_response text,
    has_calendar_conflict boolean DEFAULT false,
    conflict_dates jsonb DEFAULT '[]'::jsonb,
    response_deadline timestamp without time zone,
    reminders_sent integer DEFAULT 0,
    last_reminder_sent timestamp without time zone,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    work_location text,
    work_country text,
    work_city text,
    requires_work_authorization boolean DEFAULT false,
    legal_eligibility_confirmed boolean DEFAULT false,
    location_accepted boolean DEFAULT false,
    gross_rate integer,
    platform_commission integer DEFAULT 1000,
    net_rate integer,
    talent_day_rate integer,
    rate_accepted boolean DEFAULT false,
    interest_level text DEFAULT 'pending'::text,
    interest_notes text
);


ALTER TABLE public.creative_availability_checks OWNER TO neondb_owner;

--
-- Name: creative_availability_checks_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creative_availability_checks_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creative_availability_checks_id_seq OWNER TO neondb_owner;

--
-- Name: creative_availability_checks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creative_availability_checks_id_seq OWNED BY public.creative_availability_checks.id;


--
-- Name: creator_analytics_history; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creator_analytics_history (
    id integer NOT NULL,
    creator_id integer NOT NULL,
    record_date timestamp without time zone NOT NULL,
    period_type text NOT NULL,
    total_followers integer DEFAULT 0,
    follower_growth integer DEFAULT 0,
    total_views integer DEFAULT 0,
    total_engagements integer DEFAULT 0,
    avg_engagement_rate numeric(5,2) DEFAULT 0,
    platform_metrics jsonb DEFAULT '{}'::jsonb,
    posts_published integer DEFAULT 0,
    top_performing_post jsonb,
    audience_snapshot jsonb,
    campaigns_active integer DEFAULT 0,
    revenue_generated integer DEFAULT 0,
    avg_cpm numeric(8,2),
    avg_cpc numeric(8,2),
    growth_metrics jsonb,
    data_source text DEFAULT 'platform_api'::text,
    data_quality text DEFAULT 'high'::text,
    processing_notes text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.creator_analytics_history OWNER TO neondb_owner;

--
-- Name: creator_analytics_history_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creator_analytics_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creator_analytics_history_id_seq OWNER TO neondb_owner;

--
-- Name: creator_analytics_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creator_analytics_history_id_seq OWNED BY public.creator_analytics_history.id;


--
-- Name: creator_basic_info; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creator_basic_info (
    id integer NOT NULL,
    creator_id integer NOT NULL,
    full_name character varying(255),
    email character varying(255),
    phone character varying(50),
    city character varying(100),
    country character varying(100),
    profile_photo text,
    eligible_us character varying(10),
    eligibility_details text,
    years_experience character varying(20),
    currently_represented character varying(10),
    representation_details text,
    union_affiliations text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.creator_basic_info OWNER TO neondb_owner;

--
-- Name: creator_basic_info_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creator_basic_info_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creator_basic_info_id_seq OWNER TO neondb_owner;

--
-- Name: creator_basic_info_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creator_basic_info_id_seq OWNED BY public.creator_basic_info.id;


--
-- Name: creator_career_focus; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creator_career_focus (
    id integer NOT NULL,
    creator_id integer NOT NULL,
    development_areas jsonb DEFAULT '[]'::jsonb,
    growth_strategy text,
    monetization_goals text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.creator_career_focus OWNER TO neondb_owner;

--
-- Name: creator_career_focus_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creator_career_focus_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creator_career_focus_id_seq OWNER TO neondb_owner;

--
-- Name: creator_career_focus_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creator_career_focus_id_seq OWNED BY public.creator_career_focus.id;


--
-- Name: creator_content_packages; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creator_content_packages (
    id integer NOT NULL,
    creator_id integer NOT NULL,
    package_name text NOT NULL,
    package_type text NOT NULL,
    description text,
    short_description text,
    content_types text[] NOT NULL,
    platforms text[] NOT NULL,
    deliverable_count integer NOT NULL,
    revision_rounds integer DEFAULT 2,
    base_price integer NOT NULL,
    currency text DEFAULT 'USD'::text,
    price_per_deliverable integer,
    turnaround_days integer NOT NULL,
    rush_available boolean DEFAULT false,
    rush_upcharge integer DEFAULT 0,
    content_specs jsonb,
    usage_rights jsonb,
    available_addons jsonb DEFAULT '[]'::jsonb,
    minimum_followers integer DEFAULT 0,
    target_audience text[] DEFAULT '{}'::text[],
    content_categories text[] DEFAULT '{}'::text[],
    brand_restrictions text[] DEFAULT '{}'::text[],
    is_active boolean DEFAULT true,
    is_public boolean DEFAULT true,
    is_featured boolean DEFAULT false,
    display_order integer DEFAULT 0,
    view_count integer DEFAULT 0,
    inquiry_count integer DEFAULT 0,
    booking_count integer DEFAULT 0,
    completion_rate numeric(5,2) DEFAULT 0,
    average_rating numeric(3,2) DEFAULT 0,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.creator_content_packages OWNER TO neondb_owner;

--
-- Name: creator_content_packages_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creator_content_packages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creator_content_packages_id_seq OWNER TO neondb_owner;

--
-- Name: creator_content_packages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creator_content_packages_id_seq OWNED BY public.creator_content_packages.id;


--
-- Name: creator_creative_styles; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creator_creative_styles (
    id integer NOT NULL,
    creator_id integer NOT NULL,
    visual_styles jsonb DEFAULT '[]'::jsonb,
    content_niches jsonb DEFAULT '[]'::jsonb,
    content_formats jsonb DEFAULT '[]'::jsonb,
    color_palettes jsonb DEFAULT '[]'::jsonb,
    visual_influences jsonb DEFAULT '[]'::jsonb,
    influencing_creators jsonb DEFAULT '[]'::jsonb,
    reference_links text,
    style_description text,
    audience_demographics text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.creator_creative_styles OWNER TO neondb_owner;

--
-- Name: creator_creative_styles_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creator_creative_styles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creator_creative_styles_id_seq OWNER TO neondb_owner;

--
-- Name: creator_creative_styles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creator_creative_styles_id_seq OWNED BY public.creator_creative_styles.id;


--
-- Name: creator_open_ended_responses; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creator_open_ended_responses (
    id integer NOT NULL,
    creator_id integer NOT NULL,
    personal_creative_process text,
    unique_strengths text,
    ideal_project_description text,
    creative_challenges text,
    additional_information text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.creator_open_ended_responses OWNER TO neondb_owner;

--
-- Name: creator_open_ended_responses_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creator_open_ended_responses_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creator_open_ended_responses_id_seq OWNER TO neondb_owner;

--
-- Name: creator_open_ended_responses_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creator_open_ended_responses_id_seq OWNED BY public.creator_open_ended_responses.id;


--
-- Name: creator_performance_benchmarks; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creator_performance_benchmarks (
    id integer NOT NULL,
    creator_id integer NOT NULL,
    category text NOT NULL,
    metric text NOT NULL,
    creator_value numeric(10,2) NOT NULL,
    industry_average numeric(10,2),
    percentile_rank integer,
    compared_to_peers jsonb,
    trend_direction text,
    change_from_last_period numeric(5,2),
    personal_goal numeric(10,2),
    goal_progress numeric(5,2) DEFAULT 0,
    days_to_goal integer,
    improvement_recommendations jsonb DEFAULT '[]'::jsonb,
    record_date timestamp without time zone NOT NULL,
    valid_until timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT creator_performance_benchmarks_category_check CHECK ((category = ANY (ARRAY['engagement'::text, 'revenue'::text, 'client_satisfaction'::text, 'growth'::text, 'efficiency'::text]))),
    CONSTRAINT creator_performance_benchmarks_trend_direction_check CHECK ((trend_direction = ANY (ARRAY['improving'::text, 'declining'::text, 'stable'::text])))
);


ALTER TABLE public.creator_performance_benchmarks OWNER TO neondb_owner;

--
-- Name: creator_performance_benchmarks_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creator_performance_benchmarks_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creator_performance_benchmarks_id_seq OWNER TO neondb_owner;

--
-- Name: creator_performance_benchmarks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creator_performance_benchmarks_id_seq OWNED BY public.creator_performance_benchmarks.id;


--
-- Name: creator_portfolio_items; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creator_portfolio_items (
    id integer NOT NULL,
    creator_id integer NOT NULL,
    title text NOT NULL,
    description text,
    content_type text NOT NULL,
    platform text NOT NULL,
    content_url text,
    thumbnail_url text,
    media_urls text[] DEFAULT '{}'::text[],
    embed_code text,
    views integer DEFAULT 0,
    likes integer DEFAULT 0,
    comments integer DEFAULT 0,
    shares integer DEFAULT 0,
    saves integer DEFAULT 0,
    engagement_rate numeric(5,2) DEFAULT 0,
    published_at timestamp without time zone,
    content_tags text[] DEFAULT '{}'::text[],
    content_category text,
    brand_mention text,
    is_sponsored boolean DEFAULT false,
    duration integer,
    dimensions jsonb,
    file_size integer,
    format text,
    is_featured boolean DEFAULT false,
    display_order integer DEFAULT 0,
    is_public boolean DEFAULT true,
    portfolio_category text,
    campaign_name text,
    brand_name text,
    campaign_objective text,
    target_audience text[] DEFAULT '{}'::text[],
    metrics_history jsonb DEFAULT '[]'::jsonb,
    last_synced_at timestamp without time zone,
    is_valid boolean DEFAULT true,
    validation_error text,
    added_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.creator_portfolio_items OWNER TO neondb_owner;

--
-- Name: creator_portfolio_items_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creator_portfolio_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creator_portfolio_items_id_seq OWNER TO neondb_owner;

--
-- Name: creator_portfolio_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creator_portfolio_items_id_seq OWNED BY public.creator_portfolio_items.id;


--
-- Name: creator_professional_links; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creator_professional_links (
    id integer NOT NULL,
    creator_id integer NOT NULL,
    website text,
    instagram text,
    tiktok text,
    youtube text,
    linkedin text,
    other_links jsonb,
    notable_brands text,
    awards_recognition text,
    follower_metrics jsonb,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.creator_professional_links OWNER TO neondb_owner;

--
-- Name: creator_professional_links_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creator_professional_links_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creator_professional_links_id_seq OWNER TO neondb_owner;

--
-- Name: creator_professional_links_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creator_professional_links_id_seq OWNED BY public.creator_professional_links.id;


--
-- Name: creator_profiles; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creator_profiles (
    id integer NOT NULL,
    user_id integer NOT NULL,
    display_name text NOT NULL,
    bio text,
    short_bio text,
    location text,
    website text,
    available_for_work boolean DEFAULT true,
    experience_level text DEFAULT 'emerging'::text,
    creator_type text DEFAULT 'content_creator'::text,
    primary_platform text NOT NULL,
    content_niche text[] DEFAULT '{}'::text[] NOT NULL,
    secondary_niches text[] DEFAULT '{}'::text[],
    total_followers integer DEFAULT 0,
    avg_engagement_rate numeric(5,2) DEFAULT 0,
    audience_demographics jsonb,
    turnaround_time text DEFAULT '3-5days'::text,
    response_time text DEFAULT '24h'::text,
    preferred_brands text[] DEFAULT '{}'::text[],
    avoid_brands text[] DEFAULT '{}'::text[],
    languages text[] DEFAULT '{English}'::text[],
    caption_languages text[] DEFAULT '{English}'::text[],
    base_content_rate integer,
    preferred_deal_structure text DEFAULT 'flexible'::text,
    min_project_budget integer,
    has_media_kit boolean DEFAULT false,
    media_kit_url text,
    has_rate_card boolean DEFAULT false,
    rate_card_url text,
    commercial_experience boolean DEFAULT false,
    traditional_media_interest boolean DEFAULT false,
    completed_brand_deals integer DEFAULT 0,
    total_earnings integer DEFAULT 0,
    available_regions jsonb DEFAULT '[]'::jsonb,
    travel_willingness text DEFAULT 'local_only'::text,
    remote_content_capable boolean DEFAULT true,
    verified_status jsonb DEFAULT '{}'::jsonb,
    special_access jsonb DEFAULT '[]'::jsonb,
    agreement_accepted boolean DEFAULT false,
    agreement_accepted_date timestamp without time zone,
    agreement_version text,
    signature_request_id text,
    signature_url text,
    signature_status text DEFAULT 'not_started'::text,
    signature_completed_at timestamp without time zone,
    profile_completeness integer DEFAULT 0,
    last_active_at timestamp without time zone DEFAULT now(),
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    location_strategy text DEFAULT 'anywhere'::text,
    preferred_countries text[] DEFAULT '{}'::text[],
    excluded_countries text[] DEFAULT '{}'::text[],
    home_base_country text,
    home_base_city text,
    home_base_lat double precision,
    home_base_lng double precision,
    max_travel_distance integer,
    remote_work_available boolean DEFAULT false,
    location_notes text
);


ALTER TABLE public.creator_profiles OWNER TO neondb_owner;

--
-- Name: creator_profiles_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creator_profiles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creator_profiles_id_seq OWNER TO neondb_owner;

--
-- Name: creator_profiles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creator_profiles_id_seq OWNED BY public.creator_profiles.id;


--
-- Name: creator_project_matches; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creator_project_matches (
    id integer NOT NULL,
    creator_id integer NOT NULL,
    project_id integer NOT NULL,
    match_score numeric(5,2) NOT NULL,
    match_reason text,
    ai_analysis jsonb,
    match_status text DEFAULT 'pending'::text,
    creator_response text,
    client_response text,
    initial_contact_sent boolean DEFAULT false,
    creator_viewed boolean DEFAULT false,
    creator_response_date timestamp without time zone,
    client_viewed_creator boolean DEFAULT false,
    proposal_sent boolean DEFAULT false,
    proposal_accepted boolean DEFAULT false,
    negotiation_notes text,
    agreed_rate integer,
    predicted_engagement numeric(5,2),
    predicted_reach integer,
    risk_factors text[] DEFAULT '{}'::text[],
    matched_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    tier text,
    admin_notes text,
    status text DEFAULT 'pending'::text,
    approval_date timestamp without time zone,
    version integer DEFAULT 1,
    confidence numeric(5,2),
    audience_alignment numeric(5,2),
    content_style_match numeric(5,2),
    brand_safety numeric(5,2),
    performance_prediction numeric(5,2),
    budget_compatibility numeric(5,2),
    availability_match numeric(5,2),
    strengths text,
    concerns text,
    recommendations text,
    CONSTRAINT creator_project_matches_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text, 'on-hold'::text]))),
    CONSTRAINT creator_project_matches_tier_check CHECK ((tier = ANY (ARRAY['gold'::text, 'silver'::text, 'bronze'::text])))
);


ALTER TABLE public.creator_project_matches OWNER TO neondb_owner;

--
-- Name: creator_project_matches_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creator_project_matches_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creator_project_matches_id_seq OWNER TO neondb_owner;

--
-- Name: creator_project_matches_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creator_project_matches_id_seq OWNED BY public.creator_project_matches.id;


--
-- Name: creator_project_preferences; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creator_project_preferences (
    id integer NOT NULL,
    creator_id integer NOT NULL,
    project_type_rankings jsonb,
    brand_collaboration_preferences jsonb DEFAULT '[]'::jsonb,
    project_types_avoid jsonb DEFAULT '[]'::jsonb,
    project_scale_preference text,
    content_exclusivity text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.creator_project_preferences OWNER TO neondb_owner;

--
-- Name: creator_project_preferences_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creator_project_preferences_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creator_project_preferences_id_seq OWNER TO neondb_owner;

--
-- Name: creator_project_preferences_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creator_project_preferences_id_seq OWNED BY public.creator_project_preferences.id;


--
-- Name: creator_questionnaires; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creator_questionnaires (
    id integer NOT NULL,
    creator_id integer NOT NULL,
    basic_info_id integer,
    professional_links_id integer,
    creative_style_id integer,
    project_preference_id integer,
    working_style_id integer,
    availability_id integer,
    career_focus_id integer,
    open_ended_response_id integer,
    integrations_id integer,
    completed_at timestamp without time zone,
    updated_at timestamp without time zone DEFAULT now(),
    completion_percentage integer DEFAULT 0,
    embeddings jsonb
);


ALTER TABLE public.creator_questionnaires OWNER TO neondb_owner;

--
-- Name: creator_questionnaires_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creator_questionnaires_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creator_questionnaires_id_seq OWNER TO neondb_owner;

--
-- Name: creator_questionnaires_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creator_questionnaires_id_seq OWNED BY public.creator_questionnaires.id;


--
-- Name: creator_revenue_analytics; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creator_revenue_analytics (
    id integer NOT NULL,
    creator_id integer NOT NULL,
    record_date timestamp without time zone NOT NULL,
    period_type text NOT NULL,
    total_revenue integer DEFAULT 0,
    package_revenue integer DEFAULT 0,
    custom_project_revenue integer DEFAULT 0,
    tip_revenue integer DEFAULT 0,
    revenue_by_platform jsonb DEFAULT '{}'::jsonb,
    revenue_by_package_type jsonb DEFAULT '{}'::jsonb,
    new_clients integer DEFAULT 0,
    returning_clients integer DEFAULT 0,
    client_retention_rate numeric(5,2) DEFAULT 0,
    average_client_value integer DEFAULT 0,
    revenue_growth_rate numeric(5,2) DEFAULT 0,
    projected_revenue integer DEFAULT 0,
    goal_progress numeric(5,2) DEFAULT 0,
    seasonal_trends jsonb DEFAULT '[]'::jsonb,
    platform_fees integer DEFAULT 0,
    marketing_spend integer DEFAULT 0,
    net_revenue integer DEFAULT 0,
    profit_margin numeric(5,2) DEFAULT 0,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT creator_revenue_analytics_period_type_check CHECK ((period_type = ANY (ARRAY['daily'::text, 'weekly'::text, 'monthly'::text, 'quarterly'::text, 'yearly'::text])))
);


ALTER TABLE public.creator_revenue_analytics OWNER TO neondb_owner;

--
-- Name: creator_revenue_analytics_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creator_revenue_analytics_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creator_revenue_analytics_id_seq OWNER TO neondb_owner;

--
-- Name: creator_revenue_analytics_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creator_revenue_analytics_id_seq OWNED BY public.creator_revenue_analytics.id;


--
-- Name: creator_social_accounts; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creator_social_accounts (
    id integer NOT NULL,
    creator_id integer NOT NULL,
    platform text NOT NULL,
    username text NOT NULL,
    profile_url text NOT NULL,
    profile_image_url text,
    platform_user_id text,
    access_token text,
    refresh_token text,
    token_expiry timestamp without time zone,
    scopes_granted text[] DEFAULT '{}'::text[],
    followers integer DEFAULT 0,
    following integer DEFAULT 0,
    total_posts integer DEFAULT 0,
    avg_views integer DEFAULT 0,
    avg_likes integer DEFAULT 0,
    avg_comments integer DEFAULT 0,
    avg_shares integer DEFAULT 0,
    engagement_rate numeric(5,2) DEFAULT 0,
    platform_metrics jsonb DEFAULT '{}'::jsonb,
    audience_gender jsonb,
    audience_age jsonb,
    audience_location jsonb,
    audience_interests text[] DEFAULT '{}'::text[],
    sync_enabled boolean DEFAULT true,
    sync_frequency text DEFAULT 'daily'::text,
    last_synced_at timestamp without time zone,
    last_sync_error text,
    sync_attempts integer DEFAULT 0,
    is_verified boolean DEFAULT false,
    verification_date timestamp without time zone,
    account_status text DEFAULT 'active'::text,
    added_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.creator_social_accounts OWNER TO neondb_owner;

--
-- Name: creator_social_accounts_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creator_social_accounts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creator_social_accounts_id_seq OWNER TO neondb_owner;

--
-- Name: creator_social_accounts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creator_social_accounts_id_seq OWNED BY public.creator_social_accounts.id;


--
-- Name: creator_tags; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creator_tags (
    id integer NOT NULL,
    creator_id integer NOT NULL,
    tag_id integer NOT NULL
);


ALTER TABLE public.creator_tags OWNER TO neondb_owner;

--
-- Name: creator_tags_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creator_tags_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creator_tags_id_seq OWNER TO neondb_owner;

--
-- Name: creator_tags_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creator_tags_id_seq OWNED BY public.creator_tags.id;


--
-- Name: creator_working_styles; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.creator_working_styles (
    id integer NOT NULL,
    creator_id integer NOT NULL,
    content_planning_style text,
    brand_guidelines_approach text,
    client_collaboration text,
    revision_approach text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.creator_working_styles OWNER TO neondb_owner;

--
-- Name: creator_working_styles_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.creator_working_styles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.creator_working_styles_id_seq OWNER TO neondb_owner;

--
-- Name: creator_working_styles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.creator_working_styles_id_seq OWNED BY public.creator_working_styles.id;


--
-- Name: curation_metrics; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.curation_metrics (
    id integer NOT NULL,
    project_id integer NOT NULL,
    total integer DEFAULT 0 NOT NULL,
    added_count integer DEFAULT 0 NOT NULL,
    removed_count integer DEFAULT 0 NOT NULL,
    last_curated_at timestamp without time zone,
    curator_name text
);


ALTER TABLE public.curation_metrics OWNER TO neondb_owner;

--
-- Name: curation_metrics_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.curation_metrics_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.curation_metrics_id_seq OWNER TO neondb_owner;

--
-- Name: curation_metrics_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.curation_metrics_id_seq OWNED BY public.curation_metrics.id;


--
-- Name: curation_notes; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.curation_notes (
    id integer NOT NULL,
    project_id integer NOT NULL,
    director_id integer,
    note text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    curator_id integer NOT NULL,
    curator_name text NOT NULL
);


ALTER TABLE public.curation_notes OWNER TO neondb_owner;

--
-- Name: curation_notes_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.curation_notes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.curation_notes_id_seq OWNER TO neondb_owner;

--
-- Name: curation_notes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.curation_notes_id_seq OWNED BY public.curation_notes.id;


--
-- Name: director_availability; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.director_availability (
    id integer NOT NULL,
    project_id integer NOT NULL,
    director_id integer NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    response_date timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    notes text
);


ALTER TABLE public.director_availability OWNER TO neondb_owner;

--
-- Name: director_availability_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.director_availability_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.director_availability_id_seq OWNER TO neondb_owner;

--
-- Name: director_availability_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.director_availability_id_seq OWNED BY public.director_availability.id;


--
-- Name: director_basic_info; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.director_basic_info (
    id integer NOT NULL,
    director_id integer NOT NULL,
    full_name character varying(255),
    email character varying(255),
    phone character varying(50),
    city character varying(100),
    country character varying(100),
    profile_photo text,
    eligible_us character varying(10),
    eligibility_details text,
    years_experience character varying(20),
    currently_represented character varying(10),
    representation_details text,
    union_affiliations text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.director_basic_info OWNER TO neondb_owner;

--
-- Name: director_basic_info_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.director_basic_info_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.director_basic_info_id_seq OWNER TO neondb_owner;

--
-- Name: director_basic_info_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.director_basic_info_id_seq OWNED BY public.director_basic_info.id;


--
-- Name: director_career_focus; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.director_career_focus (
    id integer NOT NULL,
    director_id integer NOT NULL,
    development_areas jsonb NOT NULL,
    project_scale_preference text NOT NULL
);


ALTER TABLE public.director_career_focus OWNER TO neondb_owner;

--
-- Name: director_career_focus_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.director_career_focus_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.director_career_focus_id_seq OWNER TO neondb_owner;

--
-- Name: director_career_focus_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.director_career_focus_id_seq OWNED BY public.director_career_focus.id;


--
-- Name: director_creative_styles; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.director_creative_styles (
    id integer NOT NULL,
    director_id integer NOT NULL,
    visual_styles jsonb NOT NULL,
    influencing_directors jsonb NOT NULL,
    influence_aspects jsonb NOT NULL,
    style_description text,
    influences text
);


ALTER TABLE public.director_creative_styles OWNER TO neondb_owner;

--
-- Name: director_creative_styles_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.director_creative_styles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.director_creative_styles_id_seq OWNER TO neondb_owner;

--
-- Name: director_creative_styles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.director_creative_styles_id_seq OWNED BY public.director_creative_styles.id;


--
-- Name: director_curation_status; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.director_curation_status (
    id integer NOT NULL,
    project_id integer NOT NULL,
    director_id integer NOT NULL,
    director_name text NOT NULL,
    status text NOT NULL,
    reason text NOT NULL,
    curator_id integer NOT NULL,
    curated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.director_curation_status OWNER TO neondb_owner;

--
-- Name: director_curation_status_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.director_curation_status_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.director_curation_status_id_seq OWNER TO neondb_owner;

--
-- Name: director_curation_status_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.director_curation_status_id_seq OWNED BY public.director_curation_status.id;


--
-- Name: director_music_analysis; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.director_music_analysis (
    id integer NOT NULL,
    director_id integer NOT NULL,
    openness numeric(3,2),
    conscientiousness numeric(3,2),
    extraversion numeric(3,2),
    agreeableness numeric(3,2),
    neuroticism numeric(3,2),
    musical_dimensions jsonb DEFAULT '[]'::jsonb,
    avg_tempo numeric(5,2),
    avg_energy numeric(3,2),
    avg_valence numeric(3,2),
    avg_acousticness numeric(3,2),
    lyrical_themes jsonb DEFAULT '[]'::jsonb,
    analysis_date timestamp without time zone DEFAULT now() NOT NULL,
    analysis_version text DEFAULT '1.0'::text,
    confidence_score numeric(3,2)
);


ALTER TABLE public.director_music_analysis OWNER TO neondb_owner;

--
-- Name: director_music_analysis_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.director_music_analysis_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.director_music_analysis_id_seq OWNER TO neondb_owner;

--
-- Name: director_music_analysis_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.director_music_analysis_id_seq OWNED BY public.director_music_analysis.id;


--
-- Name: director_music_preferences; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.director_music_preferences (
    id integer NOT NULL,
    director_id integer NOT NULL,
    spotify_connected boolean DEFAULT false,
    spotify_user_id text,
    spotify_refresh_token text,
    genres jsonb DEFAULT '[]'::jsonb,
    artists jsonb DEFAULT '[]'::jsonb,
    tracks jsonb DEFAULT '[]'::jsonb,
    share_music_profile boolean DEFAULT false,
    allow_data_collection boolean DEFAULT false,
    last_updated timestamp without time zone DEFAULT now(),
    last_analyzed timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    personality_analysis jsonb,
    personality_analysis_generated_at timestamp without time zone
);


ALTER TABLE public.director_music_preferences OWNER TO neondb_owner;

--
-- Name: director_music_preferences_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.director_music_preferences_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.director_music_preferences_id_seq OWNER TO neondb_owner;

--
-- Name: director_music_preferences_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.director_music_preferences_id_seq OWNED BY public.director_music_preferences.id;


--
-- Name: director_open_ended_responses; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.director_open_ended_responses (
    id integer NOT NULL,
    director_id integer NOT NULL,
    director_motivation text NOT NULL,
    commercial_success_definition text NOT NULL,
    reel_selection_criteria text NOT NULL,
    problem_solving_example text NOT NULL,
    preferred_brief_type text NOT NULL,
    visual_storytelling_approach text NOT NULL,
    unique_directorial_quality text NOT NULL
);


ALTER TABLE public.director_open_ended_responses OWNER TO neondb_owner;

--
-- Name: director_open_ended_responses_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.director_open_ended_responses_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.director_open_ended_responses_id_seq OWNER TO neondb_owner;

--
-- Name: director_open_ended_responses_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.director_open_ended_responses_id_seq OWNED BY public.director_open_ended_responses.id;


--
-- Name: director_profiles; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.director_profiles (
    id integer NOT NULL,
    user_id integer NOT NULL,
    bio text,
    location text,
    website text,
    available_for_work boolean DEFAULT true,
    experience_level text,
    portfolio_urls jsonb,
    reel_url text,
    gender text,
    nationality text,
    territories jsonb DEFAULT '[]'::jsonb,
    day_rate integer,
    passports jsonb,
    instagram_url text,
    snapchat_url text,
    phone_number text,
    immigration_status text,
    photo_url text,
    agreement_accepted boolean DEFAULT false,
    agreement_accepted_date timestamp without time zone,
    last_agreement_reminder_sent timestamp without time zone,
    agreement_accepted_by_admin boolean DEFAULT false,
    spotify_username text,
    allow_playlist_analysis boolean DEFAULT false,
    reel_thumbnail_url text,
    press_content text,
    extended_bio text,
    contact_info text,
    visa_details jsonb,
    work_restrictions text,
    signature_request_id text,
    signature_url text,
    signature_completed_at timestamp without time zone,
    signature_status text,
    agreement_version character varying(50),
    spotify_connected boolean DEFAULT false,
    spotify_access_token text,
    spotify_refresh_token text,
    spotify_token_expiry timestamp without time zone,
    available_regions jsonb DEFAULT '[]'::jsonb,
    travel_willingness text DEFAULT 'local'::text,
    remote_capable boolean DEFAULT false,
    travel_day_rate_multiplier real DEFAULT 1.0,
    location_strategy text DEFAULT 'anywhere'::text,
    preferred_countries text[] DEFAULT '{}'::text[],
    excluded_countries text[] DEFAULT '{}'::text[],
    home_base_country text,
    home_base_city text,
    home_base_lat double precision,
    home_base_lng double precision,
    max_travel_distance integer,
    remote_work_available boolean DEFAULT false,
    location_notes text
);


ALTER TABLE public.director_profiles OWNER TO neondb_owner;

--
-- Name: director_profiles_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.director_profiles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.director_profiles_id_seq OWNER TO neondb_owner;

--
-- Name: director_profiles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.director_profiles_id_seq OWNED BY public.director_profiles.id;


--
-- Name: director_project_interests; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.director_project_interests (
    id integer NOT NULL,
    project_id integer NOT NULL,
    director_id integer NOT NULL,
    availability_status text DEFAULT 'tentative'::text,
    interest_status text DEFAULT 'no_response'::text,
    response_date timestamp without time zone,
    invitation_sent_date timestamp without time zone,
    follow_up_sent_date timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    available_from date,
    available_to date,
    additional_notes text
);


ALTER TABLE public.director_project_interests OWNER TO neondb_owner;

--
-- Name: director_project_interests_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.director_project_interests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.director_project_interests_id_seq OWNER TO neondb_owner;

--
-- Name: director_project_interests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.director_project_interests_id_seq OWNED BY public.director_project_interests.id;


--
-- Name: director_project_matches; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.director_project_matches (
    id integer NOT NULL,
    director_id integer NOT NULL,
    project_id integer NOT NULL,
    match_score numeric(5,2) NOT NULL,
    match_reason text,
    ai_analysis jsonb,
    match_status text DEFAULT 'pending'::text,
    director_response text,
    client_response text,
    initial_contact_sent boolean DEFAULT false,
    director_viewed boolean DEFAULT false,
    director_response_date timestamp without time zone,
    client_viewed_director boolean DEFAULT false,
    proposal_sent boolean DEFAULT false,
    proposal_accepted boolean DEFAULT false,
    negotiation_notes text,
    agreed_rate integer,
    predicted_deliverables jsonb,
    risk_factors text[],
    matched_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.director_project_matches OWNER TO neondb_owner;

--
-- Name: director_project_matches_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.director_project_matches_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.director_project_matches_id_seq OWNER TO neondb_owner;

--
-- Name: director_project_matches_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.director_project_matches_id_seq OWNED BY public.director_project_matches.id;


--
-- Name: director_project_preferences; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.director_project_preferences (
    id integer NOT NULL,
    director_id integer NOT NULL,
    project_type_rankings jsonb NOT NULL,
    project_types_avoid jsonb NOT NULL,
    production_scenarios jsonb NOT NULL
);


ALTER TABLE public.director_project_preferences OWNER TO neondb_owner;

--
-- Name: director_project_preferences_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.director_project_preferences_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.director_project_preferences_id_seq OWNER TO neondb_owner;

--
-- Name: director_project_preferences_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.director_project_preferences_id_seq OWNED BY public.director_project_preferences.id;


--
-- Name: director_questionnaires; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.director_questionnaires (
    id integer NOT NULL,
    director_id integer NOT NULL,
    creative_style_id integer,
    project_preference_id integer,
    working_style_id integer,
    career_focus_id integer,
    open_ended_response_id integer,
    completed_at timestamp without time zone,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    completion_percentage integer DEFAULT 0,
    embeddings jsonb,
    basic_info_id integer,
    professional_links_data jsonb,
    project_preferences_data jsonb,
    working_style_data jsonb,
    career_focus_data jsonb,
    availability_data jsonb,
    open_ended_data jsonb
);


ALTER TABLE public.director_questionnaires OWNER TO neondb_owner;

--
-- Name: director_questionnaires_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.director_questionnaires_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.director_questionnaires_id_seq OWNER TO neondb_owner;

--
-- Name: director_questionnaires_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.director_questionnaires_id_seq OWNED BY public.director_questionnaires.id;


--
-- Name: director_tags; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.director_tags (
    id integer NOT NULL,
    director_id integer NOT NULL,
    tag_id integer NOT NULL
);


ALTER TABLE public.director_tags OWNER TO neondb_owner;

--
-- Name: director_tags_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.director_tags_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.director_tags_id_seq OWNER TO neondb_owner;

--
-- Name: director_tags_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.director_tags_id_seq OWNED BY public.director_tags.id;


--
-- Name: director_unavailable_dates; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.director_unavailable_dates (
    id integer NOT NULL,
    director_id integer NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    reason text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.director_unavailable_dates OWNER TO neondb_owner;

--
-- Name: director_unavailable_dates_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.director_unavailable_dates_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.director_unavailable_dates_id_seq OWNER TO neondb_owner;

--
-- Name: director_unavailable_dates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.director_unavailable_dates_id_seq OWNED BY public.director_unavailable_dates.id;


--
-- Name: director_working_styles; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.director_working_styles (
    id integer NOT NULL,
    director_id integer NOT NULL,
    directing_style text NOT NULL,
    talent_approach text NOT NULL,
    client_collaboration text NOT NULL
);


ALTER TABLE public.director_working_styles OWNER TO neondb_owner;

--
-- Name: director_working_styles_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.director_working_styles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.director_working_styles_id_seq OWNER TO neondb_owner;

--
-- Name: director_working_styles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.director_working_styles_id_seq OWNED BY public.director_working_styles.id;


--
-- Name: editor_basic_info; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.editor_basic_info (
    id integer NOT NULL,
    editor_id integer NOT NULL,
    full_name character varying(255),
    email character varying(255),
    phone character varying(50),
    city character varying(100),
    country character varying(100),
    profile_photo text,
    eligible_us character varying(10),
    eligibility_details text,
    years_experience character varying(20),
    currently_represented character varying(10),
    representation_details text,
    union_affiliations text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.editor_basic_info OWNER TO neondb_owner;

--
-- Name: editor_basic_info_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.editor_basic_info_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.editor_basic_info_id_seq OWNER TO neondb_owner;

--
-- Name: editor_basic_info_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.editor_basic_info_id_seq OWNED BY public.editor_basic_info.id;


--
-- Name: editor_creative_styles; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.editor_creative_styles (
    id integer NOT NULL,
    editor_id integer NOT NULL,
    visual_styles jsonb DEFAULT '[]'::jsonb,
    editing_specialties jsonb DEFAULT '[]'::jsonb,
    software_proficiency jsonb DEFAULT '[]'::jsonb,
    editing_pace jsonb DEFAULT '[]'::jsonb,
    color_palettes jsonb DEFAULT '[]'::jsonb,
    visual_influences jsonb DEFAULT '[]'::jsonb,
    influencing_editors jsonb DEFAULT '[]'::jsonb,
    reference_links text,
    style_description text,
    turnaround_speed text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.editor_creative_styles OWNER TO neondb_owner;

--
-- Name: editor_creative_styles_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.editor_creative_styles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.editor_creative_styles_id_seq OWNER TO neondb_owner;

--
-- Name: editor_creative_styles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.editor_creative_styles_id_seq OWNED BY public.editor_creative_styles.id;


--
-- Name: editor_portfolio_items; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.editor_portfolio_items (
    id integer NOT NULL,
    editor_id integer NOT NULL,
    title text NOT NULL,
    description text,
    category text,
    client_name text,
    agency_name text,
    year integer,
    media_type text DEFAULT 'video'::text,
    video_url text,
    thumbnail_url text,
    vimeo_id text,
    youtube_id text,
    project_type text,
    duration_seconds integer,
    director_name text,
    role text DEFAULT 'editor'::text,
    software_used text[] DEFAULT '{}'::text[],
    style_tags jsonb DEFAULT '[]'::jsonb,
    category_tags jsonb DEFAULT '[]'::jsonb,
    featured boolean DEFAULT false,
    display_order integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.editor_portfolio_items OWNER TO neondb_owner;

--
-- Name: editor_portfolio_items_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.editor_portfolio_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.editor_portfolio_items_id_seq OWNER TO neondb_owner;

--
-- Name: editor_portfolio_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.editor_portfolio_items_id_seq OWNED BY public.editor_portfolio_items.id;


--
-- Name: editor_profiles; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.editor_profiles (
    id integer NOT NULL,
    user_id integer NOT NULL,
    bio text,
    location text,
    website text,
    available_for_work boolean DEFAULT true,
    experience_level text,
    portfolio_urls jsonb DEFAULT '[]'::jsonb,
    photo_url text,
    software_proficiency jsonb DEFAULT '{}'::jsonb,
    editing_style text,
    specialties text[] DEFAULT '{}'::text[],
    color_grading_capable boolean DEFAULT false,
    motion_graphics_capable boolean DEFAULT false,
    sound_design_capable boolean DEFAULT false,
    hardware_setup text,
    remote_capable boolean DEFAULT true,
    gender text,
    nationality text,
    territories text,
    day_rate integer,
    passports jsonb DEFAULT '[]'::jsonb,
    instagram_url text,
    phone_number text,
    immigration_status text,
    agreement_accepted boolean DEFAULT false,
    agreement_accepted_date timestamp without time zone,
    signature_request_id text,
    signature_url text,
    signature_status text DEFAULT 'not_started'::text,
    signature_completed_at timestamp without time zone,
    press_content text,
    extended_bio text,
    contact_info text,
    visa_details jsonb DEFAULT '{}'::jsonb,
    work_restrictions text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    location_strategy text DEFAULT 'anywhere'::text,
    preferred_countries text[] DEFAULT '{}'::text[],
    excluded_countries text[] DEFAULT '{}'::text[],
    home_base_country text,
    home_base_city text,
    home_base_lat double precision,
    home_base_lng double precision,
    max_travel_distance integer,
    remote_work_available boolean DEFAULT false,
    location_notes text,
    CONSTRAINT editor_profiles_experience_level_check CHECK ((experience_level = ANY (ARRAY['emerging'::text, 'mid-level'::text, 'established'::text, 'veteran'::text])))
);


ALTER TABLE public.editor_profiles OWNER TO neondb_owner;

--
-- Name: editor_profiles_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.editor_profiles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.editor_profiles_id_seq OWNER TO neondb_owner;

--
-- Name: editor_profiles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.editor_profiles_id_seq OWNED BY public.editor_profiles.id;


--
-- Name: editor_project_matches; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.editor_project_matches (
    id integer NOT NULL,
    editor_id integer NOT NULL,
    project_id integer NOT NULL,
    match_score numeric(5,2) NOT NULL,
    match_reason text,
    ai_analysis jsonb,
    match_status text DEFAULT 'pending'::text,
    editor_response text,
    client_response text,
    initial_contact_sent boolean DEFAULT false,
    editor_viewed boolean DEFAULT false,
    editor_response_date timestamp without time zone,
    client_viewed_editor boolean DEFAULT false,
    proposal_sent boolean DEFAULT false,
    proposal_accepted boolean DEFAULT false,
    negotiation_notes text,
    agreed_rate integer,
    predicted_edit_metrics jsonb,
    risk_factors text[],
    matched_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.editor_project_matches OWNER TO neondb_owner;

--
-- Name: editor_project_matches_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.editor_project_matches_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.editor_project_matches_id_seq OWNER TO neondb_owner;

--
-- Name: editor_project_matches_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.editor_project_matches_id_seq OWNED BY public.editor_project_matches.id;


--
-- Name: editor_questionnaires; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.editor_questionnaires (
    id integer NOT NULL,
    editor_id integer NOT NULL,
    basic_info_id integer,
    professional_links_id integer,
    creative_style_id integer,
    project_preference_id integer,
    working_style_id integer,
    availability_id integer,
    career_focus_id integer,
    open_ended_response_id integer,
    completed_at timestamp without time zone,
    updated_at timestamp without time zone DEFAULT now(),
    completion_percentage integer DEFAULT 0,
    embeddings jsonb
);


ALTER TABLE public.editor_questionnaires OWNER TO neondb_owner;

--
-- Name: editor_questionnaires_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.editor_questionnaires_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.editor_questionnaires_id_seq OWNER TO neondb_owner;

--
-- Name: editor_questionnaires_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.editor_questionnaires_id_seq OWNED BY public.editor_questionnaires.id;


--
-- Name: editor_tags; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.editor_tags (
    id integer NOT NULL,
    editor_id integer NOT NULL,
    tag_id integer NOT NULL
);


ALTER TABLE public.editor_tags OWNER TO neondb_owner;

--
-- Name: editor_tags_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.editor_tags_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.editor_tags_id_seq OWNER TO neondb_owner;

--
-- Name: editor_tags_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.editor_tags_id_seq OWNED BY public.editor_tags.id;


--
-- Name: editor_unavailable_dates; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.editor_unavailable_dates (
    id integer NOT NULL,
    editor_id integer NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    reason text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.editor_unavailable_dates OWNER TO neondb_owner;

--
-- Name: editor_unavailable_dates_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.editor_unavailable_dates_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.editor_unavailable_dates_id_seq OWNER TO neondb_owner;

--
-- Name: editor_unavailable_dates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.editor_unavailable_dates_id_seq OWNED BY public.editor_unavailable_dates.id;


--
-- Name: feature_flags; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.feature_flags (
    id integer NOT NULL,
    name text NOT NULL,
    enabled boolean DEFAULT false,
    description text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.feature_flags OWNER TO neondb_owner;

--
-- Name: feature_flags_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.feature_flags_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.feature_flags_id_seq OWNER TO neondb_owner;

--
-- Name: feature_flags_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.feature_flags_id_seq OWNED BY public.feature_flags.id;


--
-- Name: matching_analytics; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.matching_analytics (
    id integer NOT NULL,
    project_id integer,
    director_id integer,
    compatibility_score real NOT NULL,
    matching_factors jsonb,
    selected_for_shortlist boolean DEFAULT false,
    client_feedback text,
    director_response text,
    final_outcome text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.matching_analytics OWNER TO neondb_owner;

--
-- Name: matching_analytics_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.matching_analytics_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.matching_analytics_id_seq OWNER TO neondb_owner;

--
-- Name: matching_analytics_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.matching_analytics_id_seq OWNED BY public.matching_analytics.id;


--
-- Name: messages; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.messages (
    id integer NOT NULL,
    from_user_id integer NOT NULL,
    to_user_id integer NOT NULL,
    project_id integer,
    content text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    read boolean DEFAULT false,
    flagged boolean DEFAULT false,
    moderated boolean DEFAULT false,
    message_type text DEFAULT 'standard'::text,
    action_url text,
    notification_sent boolean DEFAULT false,
    notification_sent_at timestamp without time zone,
    notification_id text
);


ALTER TABLE public.messages OWNER TO neondb_owner;

--
-- Name: messages_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.messages_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.messages_id_seq OWNER TO neondb_owner;

--
-- Name: messages_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.messages_id_seq OWNED BY public.messages.id;


--
-- Name: music_compatibility_scores; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.music_compatibility_scores (
    id integer NOT NULL,
    director_id integer NOT NULL,
    project_id integer NOT NULL,
    overall_score numeric(3,2),
    personality_match_score numeric(3,2),
    style_match_score numeric(3,2),
    mood_match_score numeric(3,2),
    compatibility_explanation text,
    calculated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.music_compatibility_scores OWNER TO neondb_owner;

--
-- Name: music_compatibility_scores_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.music_compatibility_scores_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.music_compatibility_scores_id_seq OWNER TO neondb_owner;

--
-- Name: music_compatibility_scores_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.music_compatibility_scores_id_seq OWNED BY public.music_compatibility_scores.id;


--
-- Name: notification_history; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.notification_history (
    id integer NOT NULL,
    user_id integer NOT NULL,
    queue_id integer,
    title text NOT NULL,
    message text NOT NULL,
    category text NOT NULL,
    priority text NOT NULL,
    channel text NOT NULL,
    onesignal_notification_id text,
    onesignal_external_id text,
    status text NOT NULL,
    read boolean DEFAULT false,
    read_at timestamp without time zone,
    clicked boolean DEFAULT false,
    clicked_at timestamp without time zone,
    data jsonb DEFAULT '{}'::jsonb,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    delivered_at timestamp without time zone
);


ALTER TABLE public.notification_history OWNER TO neondb_owner;

--
-- Name: notification_history_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.notification_history_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.notification_history_id_seq OWNER TO neondb_owner;

--
-- Name: notification_history_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.notification_history_id_seq OWNED BY public.notification_history.id;


--
-- Name: notification_preferences; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.notification_preferences (
    id integer NOT NULL,
    user_id integer NOT NULL,
    quiet_hours_start text DEFAULT '22:00'::text,
    quiet_hours_end text DEFAULT '08:00'::text,
    push_enabled boolean DEFAULT true,
    email_enabled boolean DEFAULT true,
    sms_enabled boolean DEFAULT false,
    in_app_enabled boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    project_invitations_enabled boolean DEFAULT true,
    availability_requests_enabled boolean DEFAULT true,
    project_awards_enabled boolean DEFAULT true,
    agreement_signatures_enabled boolean DEFAULT true,
    new_messages_enabled boolean DEFAULT true,
    portfolio_updates_enabled boolean DEFAULT true,
    system_maintenance_enabled boolean DEFAULT true,
    welcome_messages_enabled boolean DEFAULT true,
    quiet_hours_enabled boolean DEFAULT false,
    quiet_hours_timezone text,
    digest_email_enabled boolean DEFAULT false,
    digest_frequency text DEFAULT 'weekly'::text,
    min_priority_level text DEFAULT 'low'::text
);


ALTER TABLE public.notification_preferences OWNER TO neondb_owner;

--
-- Name: notification_preferences_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.notification_preferences_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.notification_preferences_id_seq OWNER TO neondb_owner;

--
-- Name: notification_preferences_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.notification_preferences_id_seq OWNED BY public.notification_preferences.id;


--
-- Name: notification_queue; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.notification_queue (
    id integer NOT NULL,
    user_id integer NOT NULL,
    template_id integer,
    title text NOT NULL,
    message text NOT NULL,
    category text NOT NULL,
    priority text NOT NULL,
    channels text[] NOT NULL,
    data jsonb DEFAULT '{}'::jsonb,
    scheduled_for timestamp without time zone DEFAULT now() NOT NULL,
    status text DEFAULT 'pending'::text,
    attempts integer DEFAULT 0,
    max_attempts integer DEFAULT 3,
    push_result jsonb,
    email_result jsonb,
    sms_result jsonb,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    processed_at timestamp without time zone,
    sent_at timestamp without time zone,
    failed_at timestamp without time zone
);


ALTER TABLE public.notification_queue OWNER TO neondb_owner;

--
-- Name: notification_queue_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.notification_queue_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.notification_queue_id_seq OWNER TO neondb_owner;

--
-- Name: notification_queue_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.notification_queue_id_seq OWNED BY public.notification_queue.id;


--
-- Name: notification_templates; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.notification_templates (
    id integer NOT NULL,
    category text NOT NULL,
    priority text NOT NULL,
    email_subject text,
    sms_message text,
    variables jsonb DEFAULT '[]'::jsonb,
    is_active boolean DEFAULT true,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    template_key text NOT NULL,
    template_name text DEFAULT 'Default Template'::text NOT NULL,
    push_title text,
    push_message text,
    email_html text,
    email_text text,
    in_app_title text,
    in_app_message text,
    supported_channels text[] DEFAULT '{}'::text[],
    onesignal_headings jsonb,
    onesignal_contents jsonb,
    onesignal_data jsonb,
    onesignal_buttons jsonb,
    version text DEFAULT '1.0'::text
);


ALTER TABLE public.notification_templates OWNER TO neondb_owner;

--
-- Name: notification_templates_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.notification_templates_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.notification_templates_id_seq OWNER TO neondb_owner;

--
-- Name: notification_templates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.notification_templates_id_seq OWNED BY public.notification_templates.id;


--
-- Name: onesignal_players; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.onesignal_players (
    id integer NOT NULL,
    user_id integer NOT NULL,
    player_id text NOT NULL,
    device_type text NOT NULL,
    device_model text,
    device_os text,
    app_version text,
    is_active boolean DEFAULT true,
    last_seen timestamp without time zone DEFAULT now() NOT NULL,
    timezone text,
    language text,
    country text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.onesignal_players OWNER TO neondb_owner;

--
-- Name: onesignal_players_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.onesignal_players_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.onesignal_players_id_seq OWNER TO neondb_owner;

--
-- Name: onesignal_players_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.onesignal_players_id_seq OWNED BY public.onesignal_players.id;


--
-- Name: package_analytics; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.package_analytics (
    id integer NOT NULL,
    package_id integer NOT NULL,
    creator_id integer NOT NULL,
    record_date timestamp without time zone NOT NULL,
    period_type text NOT NULL,
    view_count integer DEFAULT 0,
    inquiry_count integer DEFAULT 0,
    proposal_requests integer DEFAULT 0,
    booking_count integer DEFAULT 0,
    conversion_rate numeric(5,2) DEFAULT 0,
    total_revenue integer DEFAULT 0,
    average_booking_value integer DEFAULT 0,
    revenue_growth numeric(5,2) DEFAULT 0,
    click_through_rate numeric(5,2) DEFAULT 0,
    time_spent_viewing integer DEFAULT 0,
    return_visitor_rate numeric(5,2) DEFAULT 0,
    market_position integer,
    price_competitiveness numeric(5,2),
    average_rating numeric(3,2) DEFAULT 0,
    review_count integer DEFAULT 0,
    client_satisfaction_score numeric(5,2),
    optimization_suggestions jsonb DEFAULT '[]'::jsonb,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT package_analytics_period_type_check CHECK ((period_type = ANY (ARRAY['daily'::text, 'weekly'::text, 'monthly'::text, 'quarterly'::text])))
);


ALTER TABLE public.package_analytics OWNER TO neondb_owner;

--
-- Name: package_analytics_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.package_analytics_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.package_analytics_id_seq OWNER TO neondb_owner;

--
-- Name: package_analytics_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.package_analytics_id_seq OWNED BY public.package_analytics.id;


--
-- Name: password_reset_tokens; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.password_reset_tokens (
    id integer NOT NULL,
    user_id integer NOT NULL,
    token text NOT NULL,
    expires_at timestamp without time zone NOT NULL,
    used boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.password_reset_tokens OWNER TO neondb_owner;

--
-- Name: password_reset_tokens_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.password_reset_tokens_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.password_reset_tokens_id_seq OWNER TO neondb_owner;

--
-- Name: password_reset_tokens_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.password_reset_tokens_id_seq OWNED BY public.password_reset_tokens.id;


--
-- Name: performance_cache; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.performance_cache (
    id integer NOT NULL,
    cache_key text NOT NULL,
    cache_data jsonb NOT NULL,
    document_hash text,
    expires_at timestamp without time zone NOT NULL,
    hit_count integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.performance_cache OWNER TO neondb_owner;

--
-- Name: performance_cache_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.performance_cache_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.performance_cache_id_seq OWNER TO neondb_owner;

--
-- Name: performance_cache_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.performance_cache_id_seq OWNED BY public.performance_cache.id;


--
-- Name: photographer_creative_styles; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.photographer_creative_styles (
    id integer NOT NULL,
    photographer_id integer NOT NULL,
    visual_styles jsonb DEFAULT '[]'::jsonb,
    photography_specialties jsonb DEFAULT '[]'::jsonb,
    technical_skills jsonb DEFAULT '[]'::jsonb,
    color_palettes jsonb DEFAULT '[]'::jsonb,
    visual_influences jsonb DEFAULT '[]'::jsonb,
    influencing_photographers jsonb DEFAULT '[]'::jsonb,
    reference_links text,
    style_description text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.photographer_creative_styles OWNER TO neondb_owner;

--
-- Name: photographer_creative_styles_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.photographer_creative_styles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.photographer_creative_styles_id_seq OWNER TO neondb_owner;

--
-- Name: photographer_creative_styles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.photographer_creative_styles_id_seq OWNED BY public.photographer_creative_styles.id;


--
-- Name: photographer_portfolio_items; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.photographer_portfolio_items (
    id integer NOT NULL,
    photographer_id integer NOT NULL,
    title text NOT NULL,
    description text,
    category text,
    client_name text,
    agency_name text,
    year integer,
    media_type text DEFAULT 'image'::text,
    media_urls jsonb NOT NULL,
    platform text,
    platform_id text,
    style_tags jsonb DEFAULT '[]'::jsonb,
    category_tags jsonb DEFAULT '[]'::jsonb,
    shooting_conditions text[] DEFAULT '{}'::text[],
    role text DEFAULT 'primary photographer'::text,
    team_credits jsonb DEFAULT '{}'::jsonb,
    budget_tier text,
    usage_rights text,
    featured boolean DEFAULT false,
    display_order integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.photographer_portfolio_items OWNER TO neondb_owner;

--
-- Name: photographer_portfolio_items_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.photographer_portfolio_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.photographer_portfolio_items_id_seq OWNER TO neondb_owner;

--
-- Name: photographer_portfolio_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.photographer_portfolio_items_id_seq OWNED BY public.photographer_portfolio_items.id;


--
-- Name: photographer_profiles; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.photographer_profiles (
    id integer NOT NULL,
    user_id integer NOT NULL,
    bio text,
    location text,
    website text,
    available_for_work boolean DEFAULT true,
    experience_level text,
    portfolio_urls jsonb DEFAULT '[]'::jsonb,
    photo_url text,
    specialty text[] DEFAULT '{}'::text[],
    equipment_list jsonb DEFAULT '{}'::jsonb,
    studio_access boolean DEFAULT false,
    studio_location text,
    portfolio_website text,
    publication_credits jsonb DEFAULT '[]'::jsonb,
    shooting_style text,
    post_production_capable boolean DEFAULT true,
    gender text,
    nationality text,
    territories text,
    day_rate integer,
    passports jsonb DEFAULT '[]'::jsonb,
    instagram_url text,
    snapchat_url text,
    phone_number text,
    immigration_status text,
    agreement_accepted boolean DEFAULT false,
    agreement_accepted_date timestamp without time zone,
    agreement_accepted_by_admin boolean DEFAULT false,
    agreement_version text,
    signature_request_id text,
    signature_url text,
    signature_status text DEFAULT 'not_started'::text,
    signature_completed_at timestamp without time zone,
    press_content text,
    extended_bio text,
    contact_info text,
    visa_details jsonb DEFAULT '{}'::jsonb,
    work_restrictions text,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    location_strategy text DEFAULT 'anywhere'::text,
    preferred_countries text[] DEFAULT '{}'::text[],
    excluded_countries text[] DEFAULT '{}'::text[],
    home_base_country text,
    home_base_city text,
    home_base_lat double precision,
    home_base_lng double precision,
    max_travel_distance integer,
    remote_work_available boolean DEFAULT false,
    location_notes text,
    questionnaire_completed boolean DEFAULT false,
    questionnaire_completed_at timestamp without time zone,
    CONSTRAINT photographer_profiles_experience_level_check CHECK ((experience_level = ANY (ARRAY['emerging'::text, 'mid-level'::text, 'established'::text, 'veteran'::text])))
);


ALTER TABLE public.photographer_profiles OWNER TO neondb_owner;

--
-- Name: photographer_profiles_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.photographer_profiles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.photographer_profiles_id_seq OWNER TO neondb_owner;

--
-- Name: photographer_profiles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.photographer_profiles_id_seq OWNED BY public.photographer_profiles.id;


--
-- Name: photographer_project_matches; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.photographer_project_matches (
    id integer NOT NULL,
    photographer_id integer NOT NULL,
    project_id integer NOT NULL,
    match_score numeric(5,2) NOT NULL,
    match_reason text,
    ai_analysis jsonb,
    match_status text DEFAULT 'pending'::text,
    photographer_response text,
    client_response text,
    initial_contact_sent boolean DEFAULT false,
    photographer_viewed boolean DEFAULT false,
    photographer_response_date timestamp without time zone,
    client_viewed_photographer boolean DEFAULT false,
    proposal_sent boolean DEFAULT false,
    proposal_accepted boolean DEFAULT false,
    negotiation_notes text,
    agreed_rate integer,
    predicted_shoot_metrics jsonb,
    risk_factors text[],
    matched_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.photographer_project_matches OWNER TO neondb_owner;

--
-- Name: photographer_project_matches_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.photographer_project_matches_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.photographer_project_matches_id_seq OWNER TO neondb_owner;

--
-- Name: photographer_project_matches_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.photographer_project_matches_id_seq OWNED BY public.photographer_project_matches.id;


--
-- Name: photographer_questionnaire_responses; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.photographer_questionnaire_responses (
    id integer NOT NULL,
    photographer_id integer,
    questionnaire_type text NOT NULL,
    responses jsonb NOT NULL,
    completion_status text DEFAULT 'incomplete'::text,
    started_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    completed_at timestamp without time zone,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.photographer_questionnaire_responses OWNER TO neondb_owner;

--
-- Name: photographer_questionnaire_responses_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.photographer_questionnaire_responses_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.photographer_questionnaire_responses_id_seq OWNER TO neondb_owner;

--
-- Name: photographer_questionnaire_responses_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.photographer_questionnaire_responses_id_seq OWNED BY public.photographer_questionnaire_responses.id;


--
-- Name: photographer_questionnaires; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.photographer_questionnaires (
    id integer NOT NULL,
    photographer_id integer NOT NULL,
    basic_info_id integer,
    professional_links_id integer,
    creative_style_id integer,
    project_preference_id integer,
    working_style_id integer,
    availability_id integer,
    career_focus_id integer,
    open_ended_response_id integer,
    completed_at timestamp without time zone,
    updated_at timestamp without time zone DEFAULT now(),
    completion_percentage integer DEFAULT 0,
    embeddings jsonb
);


ALTER TABLE public.photographer_questionnaires OWNER TO neondb_owner;

--
-- Name: photographer_questionnaires_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.photographer_questionnaires_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.photographer_questionnaires_id_seq OWNER TO neondb_owner;

--
-- Name: photographer_questionnaires_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.photographer_questionnaires_id_seq OWNED BY public.photographer_questionnaires.id;


--
-- Name: photographer_tags; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.photographer_tags (
    id integer NOT NULL,
    photographer_id integer NOT NULL,
    tag_id integer NOT NULL
);


ALTER TABLE public.photographer_tags OWNER TO neondb_owner;

--
-- Name: photographer_tags_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.photographer_tags_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.photographer_tags_id_seq OWNER TO neondb_owner;

--
-- Name: photographer_tags_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.photographer_tags_id_seq OWNED BY public.photographer_tags.id;


--
-- Name: photographer_unavailable_dates; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.photographer_unavailable_dates (
    id integer NOT NULL,
    photographer_id integer NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    reason text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.photographer_unavailable_dates OWNER TO neondb_owner;

--
-- Name: photographer_unavailable_dates_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.photographer_unavailable_dates_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.photographer_unavailable_dates_id_seq OWNER TO neondb_owner;

--
-- Name: photographer_unavailable_dates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.photographer_unavailable_dates_id_seq OWNED BY public.photographer_unavailable_dates.id;


--
-- Name: portfolio_items; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.portfolio_items (
    id integer NOT NULL,
    director_id integer NOT NULL,
    title text NOT NULL,
    description text,
    category text NOT NULL,
    image_url text,
    video_url text,
    thumbnail_url text,
    client_name text,
    year integer,
    sort_order integer DEFAULT 0,
    featured boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    creative_intent text,
    technical_approach text,
    client_context text,
    director_role text,
    budget_tier text,
    production_challenges text,
    creative_categories jsonb,
    visual_styles jsonb,
    admin_notes text,
    admin_tags jsonb,
    admin_edits jsonb,
    flagged_for_review boolean DEFAULT false,
    is_public boolean DEFAULT true,
    display_order integer DEFAULT 0
);


ALTER TABLE public.portfolio_items OWNER TO neondb_owner;

--
-- Name: portfolio_items_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.portfolio_items_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.portfolio_items_id_seq OWNER TO neondb_owner;

--
-- Name: portfolio_items_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.portfolio_items_id_seq OWNED BY public.portfolio_items.id;


--
-- Name: process_metrics; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.process_metrics (
    id integer NOT NULL,
    project_id integer NOT NULL,
    phase text NOT NULL,
    start_time timestamp without time zone NOT NULL,
    end_time timestamp without time zone,
    duration_minutes integer,
    sla_target_minutes integer,
    sla_status text DEFAULT 'on_track'::text,
    participant_count integer,
    response_rate real,
    quality_score real,
    bottlenecks jsonb DEFAULT '[]'::jsonb,
    improvements text,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.process_metrics OWNER TO neondb_owner;

--
-- Name: process_metrics_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.process_metrics_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.process_metrics_id_seq OWNER TO neondb_owner;

--
-- Name: process_metrics_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.process_metrics_id_seq OWNED BY public.process_metrics.id;


--
-- Name: process_notifications; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.process_notifications (
    id integer NOT NULL,
    project_id integer NOT NULL,
    recipient_id integer NOT NULL,
    recipient_type text NOT NULL,
    notification_type text NOT NULL,
    subject text NOT NULL,
    content text NOT NULL,
    email_template text,
    status text DEFAULT 'pending'::text NOT NULL,
    sent_at timestamp without time zone,
    delivered_at timestamp without time zone,
    opened_at timestamp without time zone,
    response_deadline timestamp without time zone,
    metadata jsonb DEFAULT '{}'::jsonb,
    created_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.process_notifications OWNER TO neondb_owner;

--
-- Name: process_notifications_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.process_notifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.process_notifications_id_seq OWNER TO neondb_owner;

--
-- Name: process_notifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.process_notifications_id_seq OWNED BY public.process_notifications.id;


--
-- Name: project_documents; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.project_documents (
    id integer NOT NULL,
    project_id integer NOT NULL,
    file_name text NOT NULL,
    file_path text NOT NULL,
    file_size integer NOT NULL,
    file_type text NOT NULL,
    document_type text NOT NULL,
    description text,
    uploaded_at timestamp without time zone DEFAULT now() NOT NULL,
    uploaded_by integer NOT NULL,
    text_content text,
    raw_tag_insights text[],
    ai_extracted_data jsonb,
    extraction_confidence numeric(3,2),
    benchmark_data jsonb,
    processing_status text DEFAULT 'pending'::text,
    extracted_images jsonb,
    processing_started_at timestamp without time zone,
    processing_completed_at timestamp without time zone
);


ALTER TABLE public.project_documents OWNER TO neondb_owner;

--
-- Name: project_documents_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.project_documents_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.project_documents_id_seq OWNER TO neondb_owner;

--
-- Name: project_documents_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.project_documents_id_seq OWNED BY public.project_documents.id;


--
-- Name: project_metrics; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.project_metrics (
    id integer NOT NULL,
    project_id integer NOT NULL,
    brief_submission_date timestamp without time zone,
    ai_matching_date timestamp without time zone,
    admin_review_date timestamp without time zone,
    client_shortlist_date timestamp without time zone,
    treatments_received_date timestamp without time zone,
    winner_selected_date timestamp without time zone,
    project_completed_date timestamp without time zone,
    total_directors_matched integer,
    total_directors_interested integer,
    total_directors_shortlisted integer,
    total_treatments_submitted integer,
    client_satisfaction_score integer,
    director_satisfaction_score integer,
    project_success_notes text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.project_metrics OWNER TO neondb_owner;

--
-- Name: project_metrics_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.project_metrics_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.project_metrics_id_seq OWNER TO neondb_owner;

--
-- Name: project_metrics_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.project_metrics_id_seq OWNED BY public.project_metrics.id;


--
-- Name: project_music_references; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.project_music_references (
    id integer NOT NULL,
    project_id integer NOT NULL,
    artist_references jsonb DEFAULT '[]'::jsonb,
    song_references jsonb DEFAULT '[]'::jsonb,
    music_styles jsonb DEFAULT '[]'::jsonb,
    music_mood text,
    music_tempo text,
    music_notes text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.project_music_references OWNER TO neondb_owner;

--
-- Name: project_music_references_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.project_music_references_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.project_music_references_id_seq OWNER TO neondb_owner;

--
-- Name: project_music_references_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.project_music_references_id_seq OWNED BY public.project_music_references.id;


--
-- Name: project_role_requirements; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.project_role_requirements (
    id integer NOT NULL,
    project_id integer NOT NULL,
    role text NOT NULL,
    quantity_needed integer DEFAULT 1,
    specific_requirements text,
    budget_min integer,
    budget_max integer,
    experience_level_required text,
    required_skills jsonb DEFAULT '[]'::jsonb,
    nice_to_have_skills jsonb DEFAULT '[]'::jsonb,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.project_role_requirements OWNER TO neondb_owner;

--
-- Name: project_role_requirements_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.project_role_requirements_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.project_role_requirements_id_seq OWNER TO neondb_owner;

--
-- Name: project_role_requirements_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.project_role_requirements_id_seq OWNED BY public.project_role_requirements.id;


--
-- Name: project_tags; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.project_tags (
    id integer NOT NULL,
    project_id integer NOT NULL,
    tag_id integer NOT NULL
);


ALTER TABLE public.project_tags OWNER TO neondb_owner;

--
-- Name: project_tags_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.project_tags_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.project_tags_id_seq OWNER TO neondb_owner;

--
-- Name: project_tags_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.project_tags_id_seq OWNED BY public.project_tags.id;


--
-- Name: projects; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.projects (
    id integer NOT NULL,
    client_id integer NOT NULL,
    title text NOT NULL,
    description text NOT NULL,
    budget_min integer,
    budget_max integer,
    project_type text[],
    deadline timestamp without time zone,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    status text DEFAULT 'draft'::text NOT NULL,
    brief text,
    creative_links jsonb,
    location text,
    build_required boolean DEFAULT false,
    prelight_days integer,
    full_production_bid boolean DEFAULT false,
    award_date timestamp without time zone,
    background text,
    business_challenge text,
    campaign_objectives text,
    target_audience text,
    key_insights text,
    campaign_proposition text,
    tone_and_manner text,
    deliverables jsonb,
    timing text,
    measurement_criteria text,
    additional_considerations text,
    admin_feedback text,
    extracted_budget_min integer,
    extracted_budget_max integer,
    extracted_deadline date,
    extracted_project_type character varying(255),
    creative_direction text,
    creative_decks jsonb DEFAULT '[]'::jsonb,
    production_docs jsonb DEFAULT '[]'::jsonb,
    notes text,
    shoot_country text,
    shoot_city text,
    shoot_lat real,
    shoot_lng real,
    allow_remote boolean DEFAULT false,
    local_talent_preferred boolean DEFAULT false,
    share_with_company boolean DEFAULT false,
    shared_with_emails jsonb DEFAULT '[]'::jsonb,
    roles_needed text[] DEFAULT '{}'::text[],
    role_selection_completed boolean DEFAULT false
);


ALTER TABLE public.projects OWNER TO neondb_owner;

--
-- Name: projects_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.projects_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.projects_id_seq OWNER TO neondb_owner;

--
-- Name: projects_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.projects_id_seq OWNED BY public.projects.id;


--
-- Name: provider_users; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.provider_users (
    id integer NOT NULL,
    provider text NOT NULL,
    provider_id text NOT NULL,
    email character varying,
    first_name character varying,
    last_name character varying,
    profile_image_url character varying,
    role text,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.provider_users OWNER TO neondb_owner;

--
-- Name: provider_users_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.provider_users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.provider_users_id_seq OWNER TO neondb_owner;

--
-- Name: provider_users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.provider_users_id_seq OWNED BY public.provider_users.id;


--
-- Name: reel_feedback; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.reel_feedback (
    id integer NOT NULL,
    director_profile_id integer NOT NULL,
    user_id integer NOT NULL,
    project_id integer,
    feedback_type text NOT NULL,
    notes text,
    "timestamp" timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.reel_feedback OWNER TO neondb_owner;

--
-- Name: reel_feedback_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.reel_feedback_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.reel_feedback_id_seq OWNER TO neondb_owner;

--
-- Name: reel_feedback_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.reel_feedback_id_seq OWNED BY public.reel_feedback.id;


--
-- Name: replit_users; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.replit_users (
    id character varying NOT NULL,
    email character varying,
    first_name character varying,
    last_name character varying,
    profile_image_url character varying,
    role character varying,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.replit_users OWNER TO neondb_owner;

--
-- Name: sessions; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.sessions (
    sid character varying NOT NULL,
    sess jsonb NOT NULL,
    expire timestamp without time zone NOT NULL
);


ALTER TABLE public.sessions OWNER TO neondb_owner;

--
-- Name: shortlists; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.shortlists (
    id integer NOT NULL,
    project_id integer NOT NULL,
    director_id integer NOT NULL,
    match_score real,
    selected boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    notification_sent_date timestamp without time zone,
    commitment_confirmed boolean DEFAULT false,
    commitment_date timestamp without time zone,
    treatment_deadline timestamp without time zone,
    is_winner boolean DEFAULT false,
    selection_date timestamp without time zone,
    notified_of_selection boolean DEFAULT false,
    notification_date timestamp without time zone,
    feedback_provided boolean DEFAULT false,
    selection_rationale text
);


ALTER TABLE public.shortlists OWNER TO neondb_owner;

--
-- Name: shortlists_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.shortlists_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.shortlists_id_seq OWNER TO neondb_owner;

--
-- Name: shortlists_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.shortlists_id_seq OWNED BY public.shortlists.id;


--
-- Name: signature_requests; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.signature_requests (
    id integer NOT NULL,
    document_id text NOT NULL,
    user_id integer NOT NULL,
    user_type text NOT NULL,
    status text DEFAULT 'created'::text NOT NULL,
    embedded_signing_url text,
    agreement_type text NOT NULL,
    agreement_version text,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.signature_requests OWNER TO neondb_owner;

--
-- Name: signature_requests_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.signature_requests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.signature_requests_id_seq OWNER TO neondb_owner;

--
-- Name: signature_requests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.signature_requests_id_seq OWNED BY public.signature_requests.id;


--
-- Name: system_settings; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.system_settings (
    id integer NOT NULL,
    key character varying(255) NOT NULL,
    value jsonb,
    created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.system_settings OWNER TO neondb_owner;

--
-- Name: system_settings_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.system_settings_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.system_settings_id_seq OWNER TO neondb_owner;

--
-- Name: system_settings_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.system_settings_id_seq OWNED BY public.system_settings.id;


--
-- Name: tags; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.tags (
    id integer NOT NULL,
    name text NOT NULL,
    category text NOT NULL,
    type text NOT NULL
);


ALTER TABLE public.tags OWNER TO neondb_owner;

--
-- Name: tags_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.tags_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.tags_id_seq OWNER TO neondb_owner;

--
-- Name: tags_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.tags_id_seq OWNED BY public.tags.id;


--
-- Name: talent_contact_inquiries; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.talent_contact_inquiries (
    id integer NOT NULL,
    talent_id integer NOT NULL,
    talent_name character varying(255) NOT NULL,
    talent_type character varying(50) NOT NULL,
    name character varying(255) NOT NULL,
    email character varying(255) NOT NULL,
    company character varying(255),
    phone character varying(50),
    inquiry_type character varying(100) NOT NULL,
    message text NOT NULL,
    source_url text,
    status character varying(50) DEFAULT 'new'::character varying,
    created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
    updated_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE public.talent_contact_inquiries OWNER TO neondb_owner;

--
-- Name: talent_contact_inquiries_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.talent_contact_inquiries_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.talent_contact_inquiries_id_seq OWNER TO neondb_owner;

--
-- Name: talent_contact_inquiries_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.talent_contact_inquiries_id_seq OWNED BY public.talent_contact_inquiries.id;


--
-- Name: talent_interests; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.talent_interests (
    id integer NOT NULL,
    project_id integer NOT NULL,
    talent_id integer NOT NULL,
    talent_role text NOT NULL,
    interest_status text DEFAULT 'pending'::text NOT NULL,
    availability_status text DEFAULT 'pending'::text NOT NULL,
    response_date timestamp without time zone,
    available_from date,
    available_to date,
    rate_quote integer,
    additional_notes text,
    invitation_sent_at timestamp without time zone,
    reminders_sent integer DEFAULT 0,
    last_reminder_at timestamp without time zone,
    metadata jsonb DEFAULT '{}'::jsonb,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.talent_interests OWNER TO neondb_owner;

--
-- Name: talent_interests_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.talent_interests_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.talent_interests_id_seq OWNER TO neondb_owner;

--
-- Name: talent_interests_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.talent_interests_id_seq OWNED BY public.talent_interests.id;


--
-- Name: team_members; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.team_members (
    id integer NOT NULL,
    user_id integer NOT NULL,
    client_profile_id integer NOT NULL,
    role text NOT NULL,
    permissions jsonb DEFAULT '[]'::jsonb,
    invited_by integer,
    invited_at timestamp without time zone DEFAULT now() NOT NULL,
    invitation_accepted boolean DEFAULT false,
    invitation_accepted_at timestamp without time zone
);


ALTER TABLE public.team_members OWNER TO neondb_owner;

--
-- Name: team_members_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.team_members_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.team_members_id_seq OWNER TO neondb_owner;

--
-- Name: team_members_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.team_members_id_seq OWNED BY public.team_members.id;


--
-- Name: treatment_evaluations; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.treatment_evaluations (
    id integer NOT NULL,
    treatment_id integer NOT NULL,
    user_id integer NOT NULL,
    creative_score integer,
    feasibility_score integer,
    alignment_score integer,
    overall_score integer,
    comments text,
    created_at timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.treatment_evaluations OWNER TO neondb_owner;

--
-- Name: treatment_evaluations_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.treatment_evaluations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.treatment_evaluations_id_seq OWNER TO neondb_owner;

--
-- Name: treatment_evaluations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.treatment_evaluations_id_seq OWNED BY public.treatment_evaluations.id;


--
-- Name: treatment_feedback; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.treatment_feedback (
    id integer NOT NULL,
    treatment_id integer NOT NULL,
    user_id integer NOT NULL,
    feedback_type text NOT NULL,
    notes text,
    "timestamp" timestamp without time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.treatment_feedback OWNER TO neondb_owner;

--
-- Name: treatment_feedback_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.treatment_feedback_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.treatment_feedback_id_seq OWNER TO neondb_owner;

--
-- Name: treatment_feedback_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.treatment_feedback_id_seq OWNED BY public.treatment_feedback.id;


--
-- Name: treatments; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.treatments (
    id integer NOT NULL,
    shortlist_id integer NOT NULL,
    content text NOT NULL,
    attachments jsonb,
    status text DEFAULT 'submitted'::text NOT NULL,
    feedback text,
    submitted_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    reviewed_by_client boolean DEFAULT false,
    review_date timestamp without time zone,
    client_notes text
);


ALTER TABLE public.treatments OWNER TO neondb_owner;

--
-- Name: treatments_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.treatments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.treatments_id_seq OWNER TO neondb_owner;

--
-- Name: treatments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.treatments_id_seq OWNED BY public.treatments.id;


--
-- Name: user_availability; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.user_availability (
    id integer NOT NULL,
    user_id integer NOT NULL,
    role character varying(50) NOT NULL,
    regional_expertise text,
    markets_experience text,
    territories_unavailable text,
    travel_availability boolean DEFAULT true,
    typical_day_rate character varying(100),
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.user_availability OWNER TO neondb_owner;

--
-- Name: user_availability_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.user_availability_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.user_availability_id_seq OWNER TO neondb_owner;

--
-- Name: user_availability_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.user_availability_id_seq OWNED BY public.user_availability.id;


--
-- Name: user_integrations; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.user_integrations (
    id integer NOT NULL,
    user_id integer NOT NULL,
    role character varying(50) NOT NULL,
    spotify_connected boolean DEFAULT false,
    spotify_data jsonb,
    instagram_connected boolean DEFAULT false,
    instagram_data jsonb,
    tiktok_connected boolean DEFAULT false,
    tiktok_data jsonb,
    youtube_connected boolean DEFAULT false,
    youtube_data jsonb,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.user_integrations OWNER TO neondb_owner;

--
-- Name: user_integrations_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.user_integrations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.user_integrations_id_seq OWNER TO neondb_owner;

--
-- Name: user_integrations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.user_integrations_id_seq OWNED BY public.user_integrations.id;


--
-- Name: user_profiles; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.user_profiles (
    id integer NOT NULL,
    user_id integer NOT NULL,
    role character varying(50) NOT NULL,
    completion_status integer DEFAULT 0,
    is_active boolean DEFAULT false,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.user_profiles OWNER TO neondb_owner;

--
-- Name: user_profiles_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.user_profiles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.user_profiles_id_seq OWNER TO neondb_owner;

--
-- Name: user_profiles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.user_profiles_id_seq OWNED BY public.user_profiles.id;


--
-- Name: users; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.users (
    id integer NOT NULL,
    email text NOT NULL,
    password text NOT NULL,
    role text DEFAULT 'client'::text NOT NULL,
    name text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    profile_image_url text,
    verified boolean DEFAULT false,
    status text DEFAULT 'active'::text NOT NULL,
    onesignal_player_ids text[],
    onesignal_external_id text,
    push_opt_in_status boolean DEFAULT false,
    push_opt_in_date timestamp without time zone,
    last_notification_sent_at timestamp without time zone,
    url_slug text
);


ALTER TABLE public.users OWNER TO neondb_owner;

--
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.users_id_seq OWNER TO neondb_owner;

--
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- Name: workflow_phases; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.workflow_phases (
    id integer NOT NULL,
    project_id integer NOT NULL,
    phase text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    started_at timestamp without time zone,
    completed_at timestamp without time zone,
    assigned_to integer,
    notes text,
    metadata jsonb DEFAULT '{}'::jsonb,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);


ALTER TABLE public.workflow_phases OWNER TO neondb_owner;

--
-- Name: workflow_phases_id_seq; Type: SEQUENCE; Schema: public; Owner: neondb_owner
--

CREATE SEQUENCE public.workflow_phases_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE public.workflow_phases_id_seq OWNER TO neondb_owner;

--
-- Name: workflow_phases_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: neondb_owner
--

ALTER SEQUENCE public.workflow_phases_id_seq OWNED BY public.workflow_phases.id;


--
-- Name: admin_action_logs id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.admin_action_logs ALTER COLUMN id SET DEFAULT nextval('public.admin_action_logs_id_seq'::regclass);


--
-- Name: ai_extraction_analytics id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.ai_extraction_analytics ALTER COLUMN id SET DEFAULT nextval('public.ai_extraction_analytics_id_seq'::regclass);


--
-- Name: ai_matching_configurations id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.ai_matching_configurations ALTER COLUMN id SET DEFAULT nextval('public.ai_matching_configurations_id_seq'::regclass);


--
-- Name: ai_matching_results id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.ai_matching_results ALTER COLUMN id SET DEFAULT nextval('public.ai_matching_results_id_seq'::regclass);


--
-- Name: analytics_dashboard_widgets id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.analytics_dashboard_widgets ALTER COLUMN id SET DEFAULT nextval('public.analytics_dashboard_widgets_id_seq'::regclass);


--
-- Name: availability_check_analytics id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.availability_check_analytics ALTER COLUMN id SET DEFAULT nextval('public.availability_check_analytics_id_seq'::regclass);


--
-- Name: availability_check_config id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.availability_check_config ALTER COLUMN id SET DEFAULT nextval('public.availability_check_config_id_seq'::regclass);


--
-- Name: availability_checks id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.availability_checks ALTER COLUMN id SET DEFAULT nextval('public.availability_checks_id_seq'::regclass);


--
-- Name: availability_email_templates id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.availability_email_templates ALTER COLUMN id SET DEFAULT nextval('public.availability_email_templates_id_seq'::regclass);


--
-- Name: client_profiles id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.client_profiles ALTER COLUMN id SET DEFAULT nextval('public.client_profiles_id_seq'::regclass);


--
-- Name: client_selections id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.client_selections ALTER COLUMN id SET DEFAULT nextval('public.client_selections_id_seq'::regclass);


--
-- Name: companies id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.companies ALTER COLUMN id SET DEFAULT nextval('public.companies_id_seq'::regclass);


--
-- Name: company_members id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.company_members ALTER COLUMN id SET DEFAULT nextval('public.company_members_id_seq'::regclass);


--
-- Name: creative_availability_checks id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creative_availability_checks ALTER COLUMN id SET DEFAULT nextval('public.creative_availability_checks_id_seq'::regclass);


--
-- Name: creator_analytics_history id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_analytics_history ALTER COLUMN id SET DEFAULT nextval('public.creator_analytics_history_id_seq'::regclass);


--
-- Name: creator_basic_info id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_basic_info ALTER COLUMN id SET DEFAULT nextval('public.creator_basic_info_id_seq'::regclass);


--
-- Name: creator_career_focus id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_career_focus ALTER COLUMN id SET DEFAULT nextval('public.creator_career_focus_id_seq'::regclass);


--
-- Name: creator_content_packages id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_content_packages ALTER COLUMN id SET DEFAULT nextval('public.creator_content_packages_id_seq'::regclass);


--
-- Name: creator_creative_styles id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_creative_styles ALTER COLUMN id SET DEFAULT nextval('public.creator_creative_styles_id_seq'::regclass);


--
-- Name: creator_open_ended_responses id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_open_ended_responses ALTER COLUMN id SET DEFAULT nextval('public.creator_open_ended_responses_id_seq'::regclass);


--
-- Name: creator_performance_benchmarks id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_performance_benchmarks ALTER COLUMN id SET DEFAULT nextval('public.creator_performance_benchmarks_id_seq'::regclass);


--
-- Name: creator_portfolio_items id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_portfolio_items ALTER COLUMN id SET DEFAULT nextval('public.creator_portfolio_items_id_seq'::regclass);


--
-- Name: creator_professional_links id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_professional_links ALTER COLUMN id SET DEFAULT nextval('public.creator_professional_links_id_seq'::regclass);


--
-- Name: creator_profiles id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_profiles ALTER COLUMN id SET DEFAULT nextval('public.creator_profiles_id_seq'::regclass);


--
-- Name: creator_project_matches id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_project_matches ALTER COLUMN id SET DEFAULT nextval('public.creator_project_matches_id_seq'::regclass);


--
-- Name: creator_project_preferences id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_project_preferences ALTER COLUMN id SET DEFAULT nextval('public.creator_project_preferences_id_seq'::regclass);


--
-- Name: creator_questionnaires id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_questionnaires ALTER COLUMN id SET DEFAULT nextval('public.creator_questionnaires_id_seq'::regclass);


--
-- Name: creator_revenue_analytics id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_revenue_analytics ALTER COLUMN id SET DEFAULT nextval('public.creator_revenue_analytics_id_seq'::regclass);


--
-- Name: creator_social_accounts id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_social_accounts ALTER COLUMN id SET DEFAULT nextval('public.creator_social_accounts_id_seq'::regclass);


--
-- Name: creator_tags id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_tags ALTER COLUMN id SET DEFAULT nextval('public.creator_tags_id_seq'::regclass);


--
-- Name: creator_working_styles id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_working_styles ALTER COLUMN id SET DEFAULT nextval('public.creator_working_styles_id_seq'::regclass);


--
-- Name: curation_metrics id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.curation_metrics ALTER COLUMN id SET DEFAULT nextval('public.curation_metrics_id_seq'::regclass);


--
-- Name: curation_notes id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.curation_notes ALTER COLUMN id SET DEFAULT nextval('public.curation_notes_id_seq'::regclass);


--
-- Name: director_availability id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_availability ALTER COLUMN id SET DEFAULT nextval('public.director_availability_id_seq'::regclass);


--
-- Name: director_basic_info id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_basic_info ALTER COLUMN id SET DEFAULT nextval('public.director_basic_info_id_seq'::regclass);


--
-- Name: director_career_focus id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_career_focus ALTER COLUMN id SET DEFAULT nextval('public.director_career_focus_id_seq'::regclass);


--
-- Name: director_creative_styles id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_creative_styles ALTER COLUMN id SET DEFAULT nextval('public.director_creative_styles_id_seq'::regclass);


--
-- Name: director_curation_status id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_curation_status ALTER COLUMN id SET DEFAULT nextval('public.director_curation_status_id_seq'::regclass);


--
-- Name: director_music_analysis id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_music_analysis ALTER COLUMN id SET DEFAULT nextval('public.director_music_analysis_id_seq'::regclass);


--
-- Name: director_music_preferences id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_music_preferences ALTER COLUMN id SET DEFAULT nextval('public.director_music_preferences_id_seq'::regclass);


--
-- Name: director_open_ended_responses id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_open_ended_responses ALTER COLUMN id SET DEFAULT nextval('public.director_open_ended_responses_id_seq'::regclass);


--
-- Name: director_profiles id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_profiles ALTER COLUMN id SET DEFAULT nextval('public.director_profiles_id_seq'::regclass);


--
-- Name: director_project_interests id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_project_interests ALTER COLUMN id SET DEFAULT nextval('public.director_project_interests_id_seq'::regclass);


--
-- Name: director_project_matches id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_project_matches ALTER COLUMN id SET DEFAULT nextval('public.director_project_matches_id_seq'::regclass);


--
-- Name: director_project_preferences id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_project_preferences ALTER COLUMN id SET DEFAULT nextval('public.director_project_preferences_id_seq'::regclass);


--
-- Name: director_questionnaires id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_questionnaires ALTER COLUMN id SET DEFAULT nextval('public.director_questionnaires_id_seq'::regclass);


--
-- Name: director_tags id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_tags ALTER COLUMN id SET DEFAULT nextval('public.director_tags_id_seq'::regclass);


--
-- Name: director_unavailable_dates id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_unavailable_dates ALTER COLUMN id SET DEFAULT nextval('public.director_unavailable_dates_id_seq'::regclass);


--
-- Name: director_working_styles id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_working_styles ALTER COLUMN id SET DEFAULT nextval('public.director_working_styles_id_seq'::regclass);


--
-- Name: editor_basic_info id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_basic_info ALTER COLUMN id SET DEFAULT nextval('public.editor_basic_info_id_seq'::regclass);


--
-- Name: editor_creative_styles id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_creative_styles ALTER COLUMN id SET DEFAULT nextval('public.editor_creative_styles_id_seq'::regclass);


--
-- Name: editor_portfolio_items id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_portfolio_items ALTER COLUMN id SET DEFAULT nextval('public.editor_portfolio_items_id_seq'::regclass);


--
-- Name: editor_profiles id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_profiles ALTER COLUMN id SET DEFAULT nextval('public.editor_profiles_id_seq'::regclass);


--
-- Name: editor_project_matches id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_project_matches ALTER COLUMN id SET DEFAULT nextval('public.editor_project_matches_id_seq'::regclass);


--
-- Name: editor_questionnaires id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_questionnaires ALTER COLUMN id SET DEFAULT nextval('public.editor_questionnaires_id_seq'::regclass);


--
-- Name: editor_tags id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_tags ALTER COLUMN id SET DEFAULT nextval('public.editor_tags_id_seq'::regclass);


--
-- Name: editor_unavailable_dates id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_unavailable_dates ALTER COLUMN id SET DEFAULT nextval('public.editor_unavailable_dates_id_seq'::regclass);


--
-- Name: feature_flags id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.feature_flags ALTER COLUMN id SET DEFAULT nextval('public.feature_flags_id_seq'::regclass);


--
-- Name: matching_analytics id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.matching_analytics ALTER COLUMN id SET DEFAULT nextval('public.matching_analytics_id_seq'::regclass);


--
-- Name: messages id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.messages ALTER COLUMN id SET DEFAULT nextval('public.messages_id_seq'::regclass);


--
-- Name: music_compatibility_scores id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.music_compatibility_scores ALTER COLUMN id SET DEFAULT nextval('public.music_compatibility_scores_id_seq'::regclass);


--
-- Name: notification_history id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_history ALTER COLUMN id SET DEFAULT nextval('public.notification_history_id_seq'::regclass);


--
-- Name: notification_preferences id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_preferences ALTER COLUMN id SET DEFAULT nextval('public.notification_preferences_id_seq'::regclass);


--
-- Name: notification_queue id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_queue ALTER COLUMN id SET DEFAULT nextval('public.notification_queue_id_seq'::regclass);


--
-- Name: notification_templates id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_templates ALTER COLUMN id SET DEFAULT nextval('public.notification_templates_id_seq'::regclass);


--
-- Name: onesignal_players id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.onesignal_players ALTER COLUMN id SET DEFAULT nextval('public.onesignal_players_id_seq'::regclass);


--
-- Name: package_analytics id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.package_analytics ALTER COLUMN id SET DEFAULT nextval('public.package_analytics_id_seq'::regclass);


--
-- Name: password_reset_tokens id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.password_reset_tokens ALTER COLUMN id SET DEFAULT nextval('public.password_reset_tokens_id_seq'::regclass);


--
-- Name: performance_cache id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.performance_cache ALTER COLUMN id SET DEFAULT nextval('public.performance_cache_id_seq'::regclass);


--
-- Name: photographer_creative_styles id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_creative_styles ALTER COLUMN id SET DEFAULT nextval('public.photographer_creative_styles_id_seq'::regclass);


--
-- Name: photographer_portfolio_items id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_portfolio_items ALTER COLUMN id SET DEFAULT nextval('public.photographer_portfolio_items_id_seq'::regclass);


--
-- Name: photographer_profiles id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_profiles ALTER COLUMN id SET DEFAULT nextval('public.photographer_profiles_id_seq'::regclass);


--
-- Name: photographer_project_matches id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_project_matches ALTER COLUMN id SET DEFAULT nextval('public.photographer_project_matches_id_seq'::regclass);


--
-- Name: photographer_questionnaire_responses id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_questionnaire_responses ALTER COLUMN id SET DEFAULT nextval('public.photographer_questionnaire_responses_id_seq'::regclass);


--
-- Name: photographer_questionnaires id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_questionnaires ALTER COLUMN id SET DEFAULT nextval('public.photographer_questionnaires_id_seq'::regclass);


--
-- Name: photographer_tags id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_tags ALTER COLUMN id SET DEFAULT nextval('public.photographer_tags_id_seq'::regclass);


--
-- Name: photographer_unavailable_dates id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_unavailable_dates ALTER COLUMN id SET DEFAULT nextval('public.photographer_unavailable_dates_id_seq'::regclass);


--
-- Name: portfolio_items id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.portfolio_items ALTER COLUMN id SET DEFAULT nextval('public.portfolio_items_id_seq'::regclass);


--
-- Name: process_metrics id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.process_metrics ALTER COLUMN id SET DEFAULT nextval('public.process_metrics_id_seq'::regclass);


--
-- Name: process_notifications id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.process_notifications ALTER COLUMN id SET DEFAULT nextval('public.process_notifications_id_seq'::regclass);


--
-- Name: project_documents id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_documents ALTER COLUMN id SET DEFAULT nextval('public.project_documents_id_seq'::regclass);


--
-- Name: project_metrics id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_metrics ALTER COLUMN id SET DEFAULT nextval('public.project_metrics_id_seq'::regclass);


--
-- Name: project_music_references id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_music_references ALTER COLUMN id SET DEFAULT nextval('public.project_music_references_id_seq'::regclass);


--
-- Name: project_role_requirements id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_role_requirements ALTER COLUMN id SET DEFAULT nextval('public.project_role_requirements_id_seq'::regclass);


--
-- Name: project_tags id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_tags ALTER COLUMN id SET DEFAULT nextval('public.project_tags_id_seq'::regclass);


--
-- Name: projects id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.projects ALTER COLUMN id SET DEFAULT nextval('public.projects_id_seq'::regclass);


--
-- Name: provider_users id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.provider_users ALTER COLUMN id SET DEFAULT nextval('public.provider_users_id_seq'::regclass);


--
-- Name: reel_feedback id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.reel_feedback ALTER COLUMN id SET DEFAULT nextval('public.reel_feedback_id_seq'::regclass);


--
-- Name: shortlists id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.shortlists ALTER COLUMN id SET DEFAULT nextval('public.shortlists_id_seq'::regclass);


--
-- Name: signature_requests id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.signature_requests ALTER COLUMN id SET DEFAULT nextval('public.signature_requests_id_seq'::regclass);


--
-- Name: system_settings id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.system_settings ALTER COLUMN id SET DEFAULT nextval('public.system_settings_id_seq'::regclass);


--
-- Name: tags id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.tags ALTER COLUMN id SET DEFAULT nextval('public.tags_id_seq'::regclass);


--
-- Name: talent_contact_inquiries id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.talent_contact_inquiries ALTER COLUMN id SET DEFAULT nextval('public.talent_contact_inquiries_id_seq'::regclass);


--
-- Name: talent_interests id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.talent_interests ALTER COLUMN id SET DEFAULT nextval('public.talent_interests_id_seq'::regclass);


--
-- Name: team_members id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.team_members ALTER COLUMN id SET DEFAULT nextval('public.team_members_id_seq'::regclass);


--
-- Name: treatment_evaluations id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.treatment_evaluations ALTER COLUMN id SET DEFAULT nextval('public.treatment_evaluations_id_seq'::regclass);


--
-- Name: treatment_feedback id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.treatment_feedback ALTER COLUMN id SET DEFAULT nextval('public.treatment_feedback_id_seq'::regclass);


--
-- Name: treatments id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.treatments ALTER COLUMN id SET DEFAULT nextval('public.treatments_id_seq'::regclass);


--
-- Name: user_availability id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.user_availability ALTER COLUMN id SET DEFAULT nextval('public.user_availability_id_seq'::regclass);


--
-- Name: user_integrations id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.user_integrations ALTER COLUMN id SET DEFAULT nextval('public.user_integrations_id_seq'::regclass);


--
-- Name: user_profiles id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.user_profiles ALTER COLUMN id SET DEFAULT nextval('public.user_profiles_id_seq'::regclass);


--
-- Name: users id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Name: workflow_phases id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.workflow_phases ALTER COLUMN id SET DEFAULT nextval('public.workflow_phases_id_seq'::regclass);


--
-- Data for Name: admin_action_logs; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.admin_action_logs (id, user_id, user_email, action, resource_type, resource_id, project_id, changes, reason, ip_address, user_agent, created_at) FROM stdin;
\.


--
-- Data for Name: ai_extraction_analytics; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.ai_extraction_analytics (id, project_id, extraction_time_ms, fields_extracted, confidence_scores, user_modifications, document_type, document_size_bytes, processing_model, error_details, benchmark_data_generated, scope_warnings_triggered, value_optimizations_count, similarity_score, created_at) FROM stdin;
\.


--
-- Data for Name: ai_matching_configurations; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.ai_matching_configurations (id, project_id, batch_size, min_match_score, day_rate_variance, created_by, status, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: ai_matching_results; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.ai_matching_results (id, configuration_id, project_id, director_id, batch_number, match_score, confidence_level, reasoning, match_factors, processing_time_ms, created_at) FROM stdin;
\.


--
-- Data for Name: analytics_dashboard_widgets; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.analytics_dashboard_widgets (id, creator_id, widget_type, widget_title, "position", size, is_visible, widget_config, refresh_interval, last_refreshed, auto_refresh, custom_styling, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: availability_check_analytics; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.availability_check_analytics (id, project_id, total_invited, total_responded, interested_count, not_interested_count, no_response_count, legal_eligible_count, legal_ineligible_count, location_accepted_count, location_declined_count, rate_accepted_count, rate_negotiated_count, avg_response_time_hours, avg_negotiated_rate_variance, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: availability_check_config; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.availability_check_config (id, project_type, location_preference_weight, legal_requirement_weight, rate_negotiation_enabled, max_rate_variance_percent, auto_decline_on_legal_fail, require_location_confirmation, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: availability_checks; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.availability_checks (id, project_id, director_id, role, status, request_sent_at, response_received_at, message, director_response, created_at, updated_at, has_calendar_conflict, conflict_dates, response_deadline, reminders_sent, last_reminder_sent, work_location, work_country, work_city, requires_work_authorization, legal_eligibility_confirmed, location_accepted, gross_rate, platform_commission, net_rate, talent_day_rate, rate_accepted, interest_level, interest_notes, decline_reason, decline_reason_details, work_location_preference, work_location_country, work_location_city, work_location_lat, work_location_lng, location_notes, interested_status, legal_country, work_permit_status, tax_status, legal_notes, has_work_permit, work_permit_details, proposed_day_rate, proposed_total_fee, proposed_gross_rate, proposed_net_rate, final_gross_rate, final_net_rate, rate_currency, rate_notes, final_rate_confirmed, cancelled_at, cancelled_by_user_id, rate_below_preference, email_sent_at, email_opened_at, response_time, internal_notes, cancelled_reason, platform_commission_basis_points, total_project_fee, talent_share_basis_points, platform_fee, talent_net_fee, payment_terms, payment_schedule, contract_type, confidentiality_level, usage_rights, counter_rate, talent_response, talent_comments, admin_notes, negotiation_status, alternative_dates, equipment_available, team_size_requested, collaboration_preference, additional_requirements, client_budget_range, first_reminder_sent_at, second_reminder_sent_at, unable_to_work_dates, alternative_talent_suggested, available_from, available_to, partial_availability, availability_notes, email_sent, email_clicked_at, form_submitted_at, interest_confirmed_at, talent_id, talent_type, proposed_timeline, treatment_submitted, treatment_url, treatment_submitted_at, quoted_rate, net_rate_for_talent, rate_gross_margin, legal_confirmation_required, legal_confirmation_received, legal_confirmation_received_at, signature_build_id, signature_completed, signature_completed_at, work_location_state, remote_work_offered, travel_required, travel_details, accommodation_provided, accommodation_details, expenses_reimbursement, per_diem_amount, declined_reason, reminder_sent_at, compatibility_score, matching_factors, selected_for_shortlist, client_feedback, final_outcome) FROM stdin;
\.


--
-- Data for Name: availability_email_templates; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.availability_email_templates (id, template_key, template_name, subject, body_template, variables, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: client_profiles; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.client_profiles (id, user_id, company_name, industry, website, company_size, company_id, use_company_resources, signature_request_id, signature_url, signature_completed_at, signature_status, agreement_accepted, agreement_accepted_date, cell_phone, business_phone, phone_number, email_notifications, push_notifications, sms_notifications, project_updates, marketing_emails) FROM stdin;
18	1	Distinkt Admin	Technology	https://distinkt.co	Small (1-10)	\N	f	\N	\N	\N	\N	f	\N	\N	\N	\N	t	t	f	t	f
24	151	Test Company	Automotive	https://bringatrailer.com/	201-1000	\N	f	\N	\N	\N	\N	f	\N	\N	\N	\N	t	t	f	t	f
\.


--
-- Data for Name: client_selections; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.client_selections (id, project_id, talent_id, talent_role, selection_phase, status, client_rating, client_feedback, pitch_scheduled_at, pitch_completed_at, selection_reason, rejection_reason, metadata, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: companies; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.companies (id, name, industry, website, company_size, logo, created_at, updated_at, brand_history, brand_guidelines, style_guide, previous_work, created_by, client_type) FROM stdin;
1	Apple Inc.	Technology	https://apple.com	Enterprise	\N	2025-06-24 04:12:16.967439	2025-06-24 04:12:16.967439	Revolutionary technology company founded in 1976	\N	\N	\N	1	Brand
2	Nike	Sports & Athletic	https://nike.com	Enterprise	\N	2025-06-24 04:12:16.967439	2025-06-24 04:12:16.967439	Global athletic footwear and apparel company	\N	\N	\N	1	Brand
3	Coca-Cola	Food & Beverage	https://coca-cola.com	Enterprise	\N	2025-06-24 04:12:16.967439	2025-06-24 04:12:16.967439	World's largest beverage company	\N	\N	\N	1	Brand
4	Wieden+Kennedy	Advertising	https://wk.com	Large	\N	2025-06-24 04:12:16.967439	2025-06-24 04:12:16.967439	Independent creative advertising agency	\N	\N	\N	1	Agency
5	TBWA	Advertising	https://tbwa.com	Large	\N	2025-06-24 04:12:16.967439	2025-06-24 04:12:16.967439	Global advertising agency network	\N	\N	\N	1	Agency
6	Partizan	Film & Video	https://partizan.com	Medium	\N	2025-06-24 04:12:16.967439	2025-06-24 04:12:16.967439	Award-winning production company	\N	\N	\N	1	Production Company
7	RSA Films	Film & Video	https://rsafilms.com	Medium	\N	2025-06-24 04:12:16.967439	2025-06-24 04:12:16.967439	Premium commercial and film production	\N	\N	\N	1	Production Company
8	MJZ	Film & Video	https://mjz.com	Medium	\N	2025-06-24 04:12:16.967439	2025-06-24 04:12:16.967439	Leading commercial production company	\N	\N	\N	1	Production Company
9	Anonymous Content	Film & Video	https://anonymouscontent.com	Large	\N	2025-06-24 04:12:16.967439	2025-06-24 04:12:16.967439	Full-service production and management company	\N	\N	\N	1	Production Company
10	72andSunny	Advertising	https://72andsunny.com	Medium	\N	2025-06-24 04:12:16.967439	2025-06-24 04:12:16.967439	Creative agency with global reach	\N	\N	\N	1	Agency
\.


--
-- Data for Name: company_members; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.company_members (id, user_id, company_id, role, joined_at, invited_by) FROM stdin;
\.


--
-- Data for Name: creative_availability_checks; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creative_availability_checks (id, project_id, user_id, role, status, request_sent_at, response_received_at, message, creative_response, has_calendar_conflict, conflict_dates, response_deadline, reminders_sent, last_reminder_sent, created_at, updated_at, work_location, work_country, work_city, requires_work_authorization, legal_eligibility_confirmed, location_accepted, gross_rate, platform_commission, net_rate, talent_day_rate, rate_accepted, interest_level, interest_notes) FROM stdin;
\.


--
-- Data for Name: creator_analytics_history; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creator_analytics_history (id, creator_id, record_date, period_type, total_followers, follower_growth, total_views, total_engagements, avg_engagement_rate, platform_metrics, posts_published, top_performing_post, audience_snapshot, campaigns_active, revenue_generated, avg_cpm, avg_cpc, growth_metrics, data_source, data_quality, processing_notes, created_at) FROM stdin;
\.


--
-- Data for Name: creator_basic_info; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creator_basic_info (id, creator_id, full_name, email, phone, city, country, profile_photo, eligible_us, eligibility_details, years_experience, currently_represented, representation_details, union_affiliations, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: creator_career_focus; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creator_career_focus (id, creator_id, development_areas, growth_strategy, monetization_goals, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: creator_content_packages; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creator_content_packages (id, creator_id, package_name, package_type, description, short_description, content_types, platforms, deliverable_count, revision_rounds, base_price, currency, price_per_deliverable, turnaround_days, rush_available, rush_upcharge, content_specs, usage_rights, available_addons, minimum_followers, target_audience, content_categories, brand_restrictions, is_active, is_public, is_featured, display_order, view_count, inquiry_count, booking_count, completion_rate, average_rating, created_at, updated_at) FROM stdin;
12	6	Standard Content Package	standard	Comprehensive content creation package including posts, stories, and reels	\N	{post,story,reel}	{tiktok}	9	2	247700	USD	\N	7	f	0	\N	{"duration": "1_year", "geography": ["US", "CA"], "platforms": ["tiktok"], "commercial": true, "exclusivity": true, "modifications": false}	[]	0	{}	{}	{}	t	t	f	0	0	0	0	0.00	0.00	2025-06-19 14:38:43.540203	2025-06-19 14:38:43.540203
\.


--
-- Data for Name: creator_creative_styles; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creator_creative_styles (id, creator_id, visual_styles, content_niches, content_formats, color_palettes, visual_influences, influencing_creators, reference_links, style_description, audience_demographics, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: creator_open_ended_responses; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creator_open_ended_responses (id, creator_id, personal_creative_process, unique_strengths, ideal_project_description, creative_challenges, additional_information, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: creator_performance_benchmarks; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creator_performance_benchmarks (id, creator_id, category, metric, creator_value, industry_average, percentile_rank, compared_to_peers, trend_direction, change_from_last_period, personal_goal, goal_progress, days_to_goal, improvement_recommendations, record_date, valid_until, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: creator_portfolio_items; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creator_portfolio_items (id, creator_id, title, description, content_type, platform, content_url, thumbnail_url, media_urls, embed_code, views, likes, comments, shares, saves, engagement_rate, published_at, content_tags, content_category, brand_mention, is_sponsored, duration, dimensions, file_size, format, is_featured, display_order, is_public, portfolio_category, campaign_name, brand_name, campaign_objective, target_audience, metrics_history, last_synced_at, is_valid, validation_error, added_at, updated_at) FROM stdin;
2	6	fitness Campaign	Successful campaign showcasing fitness content	post	tiktok	\N	\N	{https://example.com/portfolio/6/1.jpg}	\N	83011	6775	0	147	0	0.00	\N	{}	\N	\N	f	\N	\N	\N	\N	f	0	t	\N	\N	\N	\N	{}	[]	\N	t	\N	2025-06-19 14:38:43.564159	2025-06-19 14:38:43.564159
3	6	Brand Collaboration	Partnership with leading brand in health space	video	tiktok	\N	\N	{https://example.com/portfolio/6/2.mp4}	\N	36211	6126	0	1890	0	0.00	\N	{}	\N	\N	f	\N	\N	\N	\N	f	0	t	\N	\N	\N	\N	{}	[]	\N	t	\N	2025-06-19 14:38:43.595873	2025-06-19 14:38:43.595873
\.


--
-- Data for Name: creator_professional_links; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creator_professional_links (id, creator_id, website, instagram, tiktok, youtube, linkedin, other_links, notable_brands, awards_recognition, follower_metrics, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: creator_profiles; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creator_profiles (id, user_id, display_name, bio, short_bio, location, website, available_for_work, experience_level, creator_type, primary_platform, content_niche, secondary_niches, total_followers, avg_engagement_rate, audience_demographics, turnaround_time, response_time, preferred_brands, avoid_brands, languages, caption_languages, base_content_rate, preferred_deal_structure, min_project_budget, has_media_kit, media_kit_url, has_rate_card, rate_card_url, commercial_experience, traditional_media_interest, completed_brand_deals, total_earnings, available_regions, travel_willingness, remote_content_capable, verified_status, special_access, agreement_accepted, agreement_accepted_date, agreement_version, signature_request_id, signature_url, signature_status, signature_completed_at, profile_completeness, last_active_at, created_at, updated_at, location_strategy, preferred_countries, excluded_countries, home_base_country, home_base_city, home_base_lat, home_base_lng, max_travel_distance, remote_work_available, location_notes) FROM stdin;
6	75	David Thompson	Fitness coach and wellness advocate helping people build sustainable healthy habits through practical workout routines.	Fitness coach & wellness advocate	Denver, CO	https://davidthompson.fit	t	established	influencer	tiktok	{fitness,health,wellness}	{}	200000	5.30	\N	3-5days	24h	{}	{}	{English}	{English}	\N	flexible	\N	f	\N	f	\N	f	f	0	0	[]	local_only	t	{}	[]	f	\N	\N	\N	\N	not_started	\N	0	2025-06-19 14:38:43.482741	2025-06-19 14:38:43.482741	2025-06-19 14:38:43.482741	anywhere	{}	{}	\N	\N	\N	\N	\N	f	\N
\.


--
-- Data for Name: creator_project_matches; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creator_project_matches (id, creator_id, project_id, match_score, match_reason, ai_analysis, match_status, creator_response, client_response, initial_contact_sent, creator_viewed, creator_response_date, client_viewed_creator, proposal_sent, proposal_accepted, negotiation_notes, agreed_rate, predicted_engagement, predicted_reach, risk_factors, matched_at, updated_at, tier, admin_notes, status, approval_date, version, confidence, audience_alignment, content_style_match, brand_safety, performance_prediction, budget_compatibility, availability_match, strengths, concerns, recommendations) FROM stdin;
\.


--
-- Data for Name: creator_project_preferences; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creator_project_preferences (id, creator_id, project_type_rankings, brand_collaboration_preferences, project_types_avoid, project_scale_preference, content_exclusivity, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: creator_questionnaires; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creator_questionnaires (id, creator_id, basic_info_id, professional_links_id, creative_style_id, project_preference_id, working_style_id, availability_id, career_focus_id, open_ended_response_id, integrations_id, completed_at, updated_at, completion_percentage, embeddings) FROM stdin;
\.


--
-- Data for Name: creator_revenue_analytics; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creator_revenue_analytics (id, creator_id, record_date, period_type, total_revenue, package_revenue, custom_project_revenue, tip_revenue, revenue_by_platform, revenue_by_package_type, new_clients, returning_clients, client_retention_rate, average_client_value, revenue_growth_rate, projected_revenue, goal_progress, seasonal_trends, platform_fees, marketing_spend, net_revenue, profit_margin, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: creator_social_accounts; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creator_social_accounts (id, creator_id, platform, username, profile_url, profile_image_url, platform_user_id, access_token, refresh_token, token_expiry, scopes_granted, followers, following, total_posts, avg_views, avg_likes, avg_comments, avg_shares, engagement_rate, platform_metrics, audience_gender, audience_age, audience_location, audience_interests, sync_enabled, sync_frequency, last_synced_at, last_sync_error, sync_attempts, is_verified, verification_date, account_status, added_at, updated_at) FROM stdin;
5	6	tiktok	davidfitcoach	https://tiktok.com/davidfitcoach	\N	\N	\N	\N	\N	{}	0	0	0	0	0	0	0	7.10	{}	\N	\N	\N	{}	t	daily	\N	\N	0	t	\N	active	2025-06-19 14:38:43.515684	2025-06-19 14:38:43.515684
\.


--
-- Data for Name: creator_tags; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creator_tags (id, creator_id, tag_id) FROM stdin;
\.


--
-- Data for Name: creator_working_styles; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.creator_working_styles (id, creator_id, content_planning_style, brand_guidelines_approach, client_collaboration, revision_approach, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: curation_metrics; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.curation_metrics (id, project_id, total, added_count, removed_count, last_curated_at, curator_name) FROM stdin;
\.


--
-- Data for Name: curation_notes; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.curation_notes (id, project_id, director_id, note, created_at, curator_id, curator_name) FROM stdin;
\.


--
-- Data for Name: director_availability; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_availability (id, project_id, director_id, status, response_date, created_at, notes) FROM stdin;
\.


--
-- Data for Name: director_basic_info; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_basic_info (id, director_id, full_name, email, phone, city, country, profile_photo, eligible_us, eligibility_details, years_experience, currently_represented, representation_details, union_affiliations, created_at, updated_at) FROM stdin;
2	17	Chris Gibbin	gibbin@gmail.com	+13105009175	Los Angeles	California	\N	yes		veteran	no			2025-07-27 17:52:49.426165	2025-07-27 17:52:49.426165
1	57	Stuart Douglas	roberman@mac.com	+13105009175	Los Angeles	United States	\N	yes		established	yes	Tshirt Films	DGA	2025-07-25 23:30:44.528898	2025-07-26 01:04:04.176
\.


--
-- Data for Name: director_career_focus; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_career_focus (id, director_id, development_areas, project_scale_preference) FROM stdin;
\.


--
-- Data for Name: director_creative_styles; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_creative_styles (id, director_id, visual_styles, influencing_directors, influence_aspects, style_description, influences) FROM stdin;
13	57	["Cinematic/filmic", "Naturalistic/authentic", "cinematic", "authentic", "abstract", "comedy", "technical"]	["Christopher Nolan", "Denis Villeneuve", "Ridley Scott", "David Fincher", "Rian Johnson", "Chloe Zhao"]	["Visual composition", "Working with actors", "Use of music/sound"]	Stuart’s voice as a director is shaped by a lifelong fascination with subculture, character, and atmosphere. From raw, music-driven beginnings to refined visual storytelling, his work reveals emotional truth through tone, texture, and rhythm. He brings a distinct sensibility to every frame—quietly immersive, observant, and deeply human.	Stuart’s voice is rooted in imagery that lingers—foggy streets, flickers of sunlight, faces half in shadow. He builds atmosphere through composition and rhythm, drawing emotion from texture and gesture rather than noise. His work sees the world at a slant, finding meaning in the margins and framing moments that feel both lived-in and cinematic.
12	17	["Cinematic/filmic", "Naturalistic/authentic", "cinematic", "abstract", "technical", "comedy"]	["Christopher Nolan", "Denis Villeneuve", "Ridley Scott", "David Fincher", "Rian Johnson", "Chloe Zhao"]	["Narrative structure", "Character development", "Cinematography", "Editing rhythm", "Sound design", "Technical innovation", "Use of music/sound", "Production design"]	My creative style is rooted in emotional authenticity, even when the storytelling leans surreal, stylized, or dark. I aim for work that feels lived-in—where characters reveal themselves not just through dialogue, but through the choices they make under pressure. Whether it’s a psychological thriller or a brand spot, I gravitate toward stories with a pulse—work that moves, provokes, and ultimately connects. My approach is instinctive but disciplined: I believe in planning rigorously so the moments on set can breathe. I’m drawn to human contradictions, sharp turns, and cinematic tension that doesn’t scream at you—it just pulls.	My influences range from the grounded tension of Sidney Lumet to the visual elegance of David Fincher. I’m inspired by directors like Phedon Papamichael, who I’ve had the privilege of working with, and by the raw energy of early Darren Aronofsky. But I also find influence outside of cinema—in photographers like Gregory Crewdson, in the pacing of great jazz, and in the way advertising legends like Hal Riney could wrap truth in beauty without losing edge.\n
\.


--
-- Data for Name: director_curation_status; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_curation_status (id, project_id, director_id, director_name, status, reason, curator_id, curated_at) FROM stdin;
\.


--
-- Data for Name: director_music_analysis; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_music_analysis (id, director_id, openness, conscientiousness, extraversion, agreeableness, neuroticism, musical_dimensions, avg_tempo, avg_energy, avg_valence, avg_acousticness, lyrical_themes, analysis_date, analysis_version, confidence_score) FROM stdin;
\.


--
-- Data for Name: director_music_preferences; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_music_preferences (id, director_id, spotify_connected, spotify_user_id, spotify_refresh_token, genres, artists, tracks, share_music_profile, allow_data_collection, last_updated, last_analyzed, created_at, personality_analysis, personality_analysis_generated_at) FROM stdin;
\.


--
-- Data for Name: director_open_ended_responses; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_open_ended_responses (id, director_id, director_motivation, commercial_success_definition, reel_selection_criteria, problem_solving_example, preferred_brief_type, visual_storytelling_approach, unique_directorial_quality) FROM stdin;
\.


--
-- Data for Name: director_profiles; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_profiles (id, user_id, bio, location, website, available_for_work, experience_level, portfolio_urls, reel_url, gender, nationality, territories, day_rate, passports, instagram_url, snapchat_url, phone_number, immigration_status, photo_url, agreement_accepted, agreement_accepted_date, last_agreement_reminder_sent, agreement_accepted_by_admin, spotify_username, allow_playlist_analysis, reel_thumbnail_url, press_content, extended_bio, contact_info, visa_details, work_restrictions, signature_request_id, signature_url, signature_completed_at, signature_status, agreement_version, spotify_connected, spotify_access_token, spotify_refresh_token, spotify_token_expiry, available_regions, travel_willingness, remote_capable, travel_day_rate_multiplier, location_strategy, preferred_countries, excluded_countries, home_base_country, home_base_city, home_base_lat, home_base_lng, max_travel_distance, remote_work_available, location_notes) FROM stdin;
51	147	Test director for portfolio testing			t	\N	\N	\N	\N	\N	[]	\N	\N	\N	\N	\N	\N	\N	t	\N	\N	f	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	1.0	f	\N	\N	\N	[]	local	f	1	anywhere	{}	{}			\N	\N	\N	f	\N
54	155			\N	t		\N	\N	\N	\N	[]	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	f	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	[]	local	f	1	anywhere	{}	{}	\N	\N	\N	\N	\N	f	\N
55	156			\N	t		\N	\N	\N	\N	[]	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	f	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	[]	local	f	1	anywhere	{}	{}	\N	\N	\N	\N	\N	f	\N
17	24	Experienced commercial director specializing in automotive and lifestyle content. Founder of Something Massive.	Los Angeles, United States	https://somethingmassive.com	t	\N	\N	\N	male	USA	[]	\N	\N	\N	\N	3105009175	US citizen	/uploads/photos/director-1753639777685-893043746.png	t	\N	\N	f	1214197534	t	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	1.0	t	BQBIy6ElCGFqcYgzNsPwjWhFKzRZTkRGO4i0VqdtYRl9i1K-dZXbWt1U5VfVI55icr6Ay8B_yzn66_QbZ9SBIBdoG8krratHOXI_h-8KqV4_Ec-Zi6ZvisT_iOmcSRaWvuuEOaNCmBkm6sO_JwoLZmlrZQyIyDyhUV-SjeXEZ2UDF4apdfYHJBOYtGeotIyZdpgVQRHCE42doTHhYp3jxoev1THNB2aNivJvCA5S-grMzBTybQr8jsw	AQANsuhEuAFViRqCFzQIsQuR8LhCDnh6hSc3Zur248yCdhxV46B4EYZbKMgC6WSi8OuXWHgVw17E21-fS8pxa5lC5WxrL-NadEWxpyv0f64CwWLH3n5v_r8ip1kgYVHFYW0	2025-07-28 04:06:27.893	[]	local	f	1	inclusive	{US,FR,IT,DE,ES}	{}	US	Los Angles	\N	\N	500	t	\N
57	158	Stuart’s directing style blends striking composition with emotional clarity, capturing the nuance in performance and the rhythm of real moments. His work reveals beauty in the everyday, creating visuals that feel both elevated and grounded. Whether working with actors or real people, he draws out authenticity with a quiet confidence that invites connection.	Los Angeles		t		\N		male	USA	["North America"]	\N	\N			+1 323 854 0207	E-1	/uploads/photos/director-1753652238794-326929129.jpeg	f	\N	\N	f	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	[]	local	f	1	inclusive	{US,GB,CA}	{FR,DE}			\N	\N	500	t	
58	159	New test director for questionnaire testing	Los Angeles, CA	\N	t	\N	\N	\N	\N	\N	[]	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	f	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	\N	[]	local	f	1	anywhere	{}	{}	\N	\N	\N	\N	\N	f	\N
\.


--
-- Data for Name: director_project_interests; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_project_interests (id, project_id, director_id, availability_status, interest_status, response_date, invitation_sent_date, follow_up_sent_date, created_at, available_from, available_to, additional_notes) FROM stdin;
\.


--
-- Data for Name: director_project_matches; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_project_matches (id, director_id, project_id, match_score, match_reason, ai_analysis, match_status, director_response, client_response, initial_contact_sent, director_viewed, director_response_date, client_viewed_director, proposal_sent, proposal_accepted, negotiation_notes, agreed_rate, predicted_deliverables, risk_factors, matched_at, updated_at) FROM stdin;
\.


--
-- Data for Name: director_project_preferences; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_project_preferences (id, director_id, project_type_rankings, project_types_avoid, production_scenarios) FROM stdin;
\.


--
-- Data for Name: director_questionnaires; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_questionnaires (id, director_id, creative_style_id, project_preference_id, working_style_id, career_focus_id, open_ended_response_id, completed_at, updated_at, completion_percentage, embeddings, basic_info_id, professional_links_data, project_preferences_data, working_style_data, career_focus_data, availability_data, open_ended_data) FROM stdin;
14	17	12	\N	\N	\N	\N	2025-07-27 18:00:53.611836	2025-07-27 17:59:59.740139	100	\N	2	{"role": "director", "tiktok": "", "website": "https:/somethingmassive.com", "youtube": "", "linkedin": "https://www.linkedin.com/in/chrisgibbin/", "instagram": "@10burner", "notableBrands": "Budweiser, At&T, Coke, Regal Cinemas, Plum Organics", "awardsRecognition": "3 time Clio winner"}	{"role": "director", "projectGoals": "I want to make work that sticks with people—whether it’s a 30-second spot or a feature-length story. Success for me is when a project resonates beyond the screen, when someone brings it up days later because it hit a nerve or made them feel something real. I’m not chasing volume; I’m chasing impact.\\n\\nI look for projects where the storytelling challenges convention or pushes the visual language forward. I want to collaborate with people who are obsessed with getting it right—and who know that “right” sometimes means taking a risk. At the end of the day, I want the audience to feel like they’ve experienced something crafted with intention.", "projectScales": ["large", "medium", "enterprise"], "challengingProjects": "Lost Angeles was one of the most creatively demanding projects I’ve ever worked on. We shot the film guerrilla-style, across real locations in LA, often with no permits and a skeleton crew. It was a wild, run-and-gun production that forced us to improvise constantly—stylistically and logistically. But that chaos fed the film’s energy and tone, which was about alienation, reinvention, and the twisted dream of Hollywood.\\nAnother high-wire act was the Dewmocracy campaign. It was a cross-platform, interactive narrative for Mountain Dew—years before “interactive” was a buzzword. Coordinating story, user input, and branded goals across media forced me to think like a filmmaker, a showrunner, and a strategist all at once. That experience changed the way I approach commercial work.", "industryPreferences": ["fashion", "healthcare", "automotive", "tech", "finance", "travel", "food"], "preferredBudgetRanges": ["medium", "large", "enterprise"], "preferredProjectTypes": ["documentaries", "commercials", "narrative", "branded-content", "social-content"]}	{"timeZone": "PST", "remoteWork": true, "workingHours": "6 am  - 6 pm", "additionalNotes": "wont work the month of september", "creativeFreedom": "collaborative", "teamCollaboration": ["large-teams", "client-direct"], "communicationStyle": "milestone-check-ins", "feedbackPreference": "consolidated"}	{"careerGoals": "In the short term, I’m focused on telling more personal stories—projects where I can fully control the tone and language, whether that’s through branded content, short-form narrative, or another feature. I’m also continuing to build teams that think like filmmakers, even when we’re working in commercial or digital formats.\\n\\nLong-term, I want to move fluidly between mediums—film, television, branded storytelling—without compromising creative integrity. I’m drawn to stories with emotional weight, complex characters, and high-concept setups that stay grounded in truth. I’d love to direct a prestige series or a limited-run narrative that lets me stretch across multiple episodes while staying visually and thematically consistent. Ultimately, I want a body of work that feels both diverse and unmistakably mine.", "dreamProjects": "I’d love to direct a psychological thriller or grounded sci-fi feature that feels tense, personal, and visually elevated—something in the spirit of Ex Machina or Prisoners. On the commercial side, I’d be excited to take on a global brand anthem that lets us push emotional storytelling to the limit—something that makes people feel goosebumps, not just check boxes.\\n\\nI’m also interested in narrative campaigns with real-world impact—projects that blend story with cause, but avoid the usual preachiness. And there’s always that dream of directing a season of a smart, slow-burn drama—something where the visuals do as much of the talking as the script.", "skillsToImprove": "I’m always looking to deepen my understanding of performance—how to pull great work from actors, especially in emotionally high-stakes or intimate moments. I want to spend more time in rehearsal, exploring nuance and vulnerability, and less time over-lighting things.\\n\\nI’m also diving deeper into virtual production and real-time visualization tools. I’m fascinated by what platforms like Unreal Engine are enabling—especially when combined with traditional cinematography. I want to stay ahead of the curve without losing that intuitive, human touch in the storytelling.", "developmentAreas": [], "mentorshipInterests": "offering-mentorship", "networkingInterests": "somewhat-interested", "projectScalePreference": ""}	{"role": "director", "dayRate": "15000", "travelRadius": "", "willingToTravel": false, "availabilityNotes": "no winter holliday work", "currentAvailability": "2weeks", "preferredProjectLength": "medium"}	{"role": "director", "personalStory": "Lost Angeles was one of the most creatively demanding projects I’ve ever worked on. We shot the film guerrilla-style, across real locations in LA, often with no permits and a skeleton crew. It was a wild, run-and-gun production that forced us to improvise constantly—stylistically and logistically. But that chaos fed the film’s energy and tone, which was about alienation, reinvention, and the twisted dream of Hollywood.\\n\\nAnother high-wire act was the Dewmocracy campaign. It was a cross-platform, interactive narrative for Mountain Dew—years before “interactive” was a buzzword. Coordinating story, user input, and branded goals across media forced me to think like a filmmaker, a showrunner, and a strategist all at once. That experience changed the way I approach commercial work.", "additionalInfo": "Lost Angeles was one of the most creatively demanding projects I’ve ever worked on. We shot the film guerrilla-style, across real locations in LA, often with no permits and a skeleton crew. It was a wild, run-and-gun production that forced us to improvise constantly—stylistically and logistically. But that chaos fed the film’s energy and tone, which was about alienation, reinvention, and the twisted dream of Hollywood.\\n\\nAnother high-wire act was the Dewmocracy campaign. It was a cross-platform, interactive narrative for Mountain Dew—years before “interactive” was a buzzword. Coordinating story, user input, and branded goals across media forced me to think like a filmmaker, a showrunner, and a strategist all at once. That experience changed the way I approach commercial work.", "passionProjects": "Lost Angeles was one of the most creatively demanding projects I’ve ever worked on. We shot the film guerrilla-style, across real locations in LA, often with no permits and a skeleton crew. It was a wild, run-and-gun production that forced us to improvise constantly—stylistically and logistically. But that chaos fed the film’s energy and tone, which was about alienation, reinvention, and the twisted dream of Hollywood.\\n\\nAnother high-wire act was the Dewmocracy campaign. It was a cross-platform, interactive narrative for Mountain Dew—years before “interactive” was a buzzword. Coordinating story, user input, and branded goals across media forced me to think like a filmmaker, a showrunner, and a strategist all at once. That experience changed the way I approach commercial work.", "uniqueQualities": "Lost Angeles was one of the most creatively demanding projects I’ve ever worked on. We shot the film guerrilla-style, across real locations in LA, often with no permits and a skeleton crew. It was a wild, run-and-gun production that forced us to improvise constantly—stylistically and logistically. But that chaos fed the film’s energy and tone, which was about alienation, reinvention, and the twisted dream of Hollywood.\\n\\nAnother high-wire act was the Dewmocracy campaign. It was a cross-platform, interactive narrative for Mountain Dew—years before “interactive” was a buzzword. Coordinating story, user input, and branded goals across media forced me to think like a filmmaker, a showrunner, and a strategist all at once. That experience changed the way I approach commercial work."}
13	57	13	\N	\N	\N	\N	2025-07-28 03:03:15.805	2025-07-28 03:03:15.828	100	\N	1	{"role": "director", "tiktok": "", "website": "https://www.stuartdouglas.tv/", "youtube": "", "linkedin": "https://www.linkedin.com/in/stuartdouglas/", "instagram": "@stuartcharlesdouglas", "notableBrands": "Apple, Coca-Cola, Nike", "awardsRecognition": "clio"}	{"role": "director", "projectGoals": "Stuart’s voice as a director is shaped by a lifelong fascination with subculture, character, and atmosphere. From raw, music-driven beginnings to refined visual storytelling, his work reveals emotional truth through tone, texture, and rhythm. He brings a distinct sensibility to every frame—quietly immersive, observant, and deeply human.", "projectScales": ["large", "enterprise", "medium"], "challengingProjects": "Stuart’s voice is rooted in imagery that lingers—foggy streets, flickers of sunlight, faces half in shadow. He builds atmosphere through composition and rhythm, drawing emotion from texture and gesture rather than noise. His work sees the world at a slant, finding meaning in the margins and framing moments that feel both lived-in and cinematic.", "industryPreferences": ["fashion", "healthcare", "automotive", "sports", "finance", "tech", "travel"], "preferredBudgetRanges": ["large", "enterprise"], "preferredProjectTypes": ["commercials", "branded-content", "music-videos", "narrative", "documentaries"]}	{"timeZone": "PST", "remoteWork": true, "workingHours": "9-6", "additionalNotes": "Nice people and good vibes", "creativeFreedom": "high-autonomy", "teamCollaboration": ["small-teams", "client-direct", "producer-mediated"], "communicationStyle": "milestone-check-ins", "feedbackPreference": "consolidated"}	{"careerGoals": "development and world-building. Longer-term, he aspires to helm a feature film and lead creative on international campaigns where story and craft come together at scale. He sees his career as an ongoing evolution, continually seeking new formats and platforms to challenge his aesthetic voice.\\n", "dreamProjects": "Stuart’s dream projects are those that sit at the intersection of striking imagery and emotional realism—character-driven narratives that explore identity, memory, or subculture with visual depth. Whether it’s a period series, a music-infused drama, or a visually bold campaign with room to experiment, he’s most excited by stories that leave a mark on both the eye and the heart.\\n", "skillsToImprove": "Stuart is interested in deepening his understanding of virtual production workflows and evolving post-production techniques, particularly in color, grading, and transitions between formats. He’s also curious about the intersection of traditional filmmaking with real-time engines and AI-assisted workflows—tools that can expand storytelling without losing authenticity.\\n", "developmentAreas": [], "mentorshipInterests": "offering-mentorship", "networkingInterests": "somewhat-interested", "projectScalePreference": ""}	{"role": "director", "dayRate": "20000", "travelRadius": "", "willingToTravel": true, "availabilityNotes": "will cross state lines", "currentAvailability": "2weeks", "preferredProjectLength": "long"}	{"role": "director", "personalStory": "I started out with a camera in the middle of the punk explosion in Southend-on-Sea, sneaking into gigs and shooting bands like The Clash and The Jam. Music and subculture shaped everything—how I see, how I listen, how I frame a moment. In the ‘90s, my brother and I created a visual language as The Douglas Brothers that got us into The Face, i-D, Esquire—shooting the great and the odd, the beautiful and the broken. That training in portraiture—reading a face, finding the story in a single frame—became the foundation for everything I do as a director. What drives me now is simple: trying to catch something real before it disappears.", "additionalInfo": "I still shoot stills—often film, often quiet, often personal. I’m interested in the way memory shapes visual language, and I love experimenting with formats that blur fiction and documentary. I’ve made short films in Irish, and recently worked on a feature doc about Ronaldinho. Beyond that, I like driving, writing, and occasionally letting something unexpected ruin a perfect plan.", "passionProjects": "", "uniqueQualities": "I’m drawn to atmosphere, rhythm, and moments that don’t shout. I like building a mood and letting the viewer come closer rather than pushing them back with spectacle. I think the best stories live in small gestures and unexpected silences. Visually, I’m interested in tension—between light and shadow, stillness and movement, control and spontaneity. My approach is about building trust—with the subject, with the crew, with the frame—and letting something honest slip through."}
\.


--
-- Data for Name: director_tags; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_tags (id, director_id, tag_id) FROM stdin;
191	17	294
192	17	300
193	17	305
194	17	326
195	17	330
196	17	349
197	17	23
198	17	14
199	17	10
200	17	4
201	17	1
202	17	447
203	17	231
204	17	222
205	17	224
206	17	263
207	17	268
208	57	302
209	57	371
210	57	302
211	57	298
212	57	366
213	57	261
214	57	21
215	57	249
216	57	264
217	57	306
\.


--
-- Data for Name: director_unavailable_dates; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_unavailable_dates (id, director_id, start_date, end_date, reason, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: director_working_styles; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_working_styles (id, director_id, directing_style, talent_approach, client_collaboration) FROM stdin;
\.


--
-- Data for Name: editor_basic_info; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.editor_basic_info (id, editor_id, full_name, email, phone, city, country, profile_photo, eligible_us, eligibility_details, years_experience, currently_represented, representation_details, union_affiliations, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: editor_creative_styles; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.editor_creative_styles (id, editor_id, visual_styles, editing_specialties, software_proficiency, editing_pace, color_palettes, visual_influences, influencing_editors, reference_links, style_description, turnaround_speed, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: editor_portfolio_items; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.editor_portfolio_items (id, editor_id, title, description, category, client_name, agency_name, year, media_type, video_url, thumbnail_url, vimeo_id, youtube_id, project_type, duration_seconds, director_name, role, software_used, style_tags, category_tags, featured, display_order, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: editor_profiles; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.editor_profiles (id, user_id, bio, location, website, available_for_work, experience_level, portfolio_urls, photo_url, software_proficiency, editing_style, specialties, color_grading_capable, motion_graphics_capable, sound_design_capable, hardware_setup, remote_capable, gender, nationality, territories, day_rate, passports, instagram_url, phone_number, immigration_status, agreement_accepted, agreement_accepted_date, signature_request_id, signature_url, signature_status, signature_completed_at, press_content, extended_bio, contact_info, visa_details, work_restrictions, created_at, updated_at, location_strategy, preferred_countries, excluded_countries, home_base_country, home_base_city, home_base_lat, home_base_lng, max_travel_distance, remote_work_available, location_notes) FROM stdin;
5	150	I am an experienced editor with a love of dogs. I work in a windowless room with air wicks. 	Paris, France	https://imaxe.com	t	established	[]	\N	{}	documentary_style	{commercial,music-videos,color-grading,corporate,social-media}	t	t	t	3 Mac Studios, in a neural net. 300 TB raid 5 config	t	\N	\N	\N	2500	[]	\N	\N	\N	t	2025-07-10 22:23:28.512	239ce911-4c68-4d17-9ce7-54ce2fb6d7ff	\N	completed	2025-07-10 22:23:28.512	\N	\N	\N	{}	\N	2025-07-10 19:10:35.366717	2025-07-10 19:10:35.366717	inclusive	{AT,BE,BG,HR,CY,CZ,DK,EE,FI,FR,DE,GR,HU,IE,IT,LV,LT,LU,MT,NL,PL,PT,RO,SK,SI,ES,SE}	{}	FR	Paris	\N	\N	500	f	
\.


--
-- Data for Name: editor_project_matches; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.editor_project_matches (id, editor_id, project_id, match_score, match_reason, ai_analysis, match_status, editor_response, client_response, initial_contact_sent, editor_viewed, editor_response_date, client_viewed_editor, proposal_sent, proposal_accepted, negotiation_notes, agreed_rate, predicted_edit_metrics, risk_factors, matched_at, updated_at) FROM stdin;
\.


--
-- Data for Name: editor_questionnaires; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.editor_questionnaires (id, editor_id, basic_info_id, professional_links_id, creative_style_id, project_preference_id, working_style_id, availability_id, career_focus_id, open_ended_response_id, completed_at, updated_at, completion_percentage, embeddings) FROM stdin;
\.


--
-- Data for Name: editor_tags; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.editor_tags (id, editor_id, tag_id) FROM stdin;
6	5	24
7	5	257
8	5	241
9	5	243
10	5	57
11	5	165
12	5	151
13	5	25
14	5	297
15	5	317
\.


--
-- Data for Name: editor_unavailable_dates; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.editor_unavailable_dates (id, editor_id, start_date, end_date, reason, created_at, updated_at) FROM stdin;
3	5	2025-08-23	2025-08-30	\N	2025-07-23 21:36:26.326002	2025-07-23 21:36:26.326002
\.


--
-- Data for Name: feature_flags; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.feature_flags (id, name, enabled, description, created_at, updated_at) FROM stdin;
1	ENABLE_MUSIC_MATCHING	t	Enable music-based director matching features	2025-04-29 22:08:46.176153	2025-04-29 22:08:46.176153
2	ENABLE_SPOTIFY_INTEGRATION	t	Enable Spotify integration for director profiles	2025-04-29 22:08:46.176153	2025-04-29 22:08:46.176153
3	music-matching	t	Enable Spotify integration and music-based project matching	2025-07-27 18:24:39.084432	2025-07-27 18:24:39.084432
\.


--
-- Data for Name: matching_analytics; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.matching_analytics (id, project_id, director_id, compatibility_score, matching_factors, selected_for_shortlist, client_feedback, director_response, final_outcome, created_at) FROM stdin;
\.


--
-- Data for Name: messages; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.messages (id, from_user_id, to_user_id, project_id, content, created_at, read, flagged, moderated, message_type, action_url, notification_sent, notification_sent_at, notification_id) FROM stdin;
\.


--
-- Data for Name: music_compatibility_scores; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.music_compatibility_scores (id, director_id, project_id, overall_score, personality_match_score, style_match_score, mood_match_score, compatibility_explanation, calculated_at) FROM stdin;
\.


--
-- Data for Name: notification_history; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.notification_history (id, user_id, queue_id, title, message, category, priority, channel, onesignal_notification_id, onesignal_external_id, status, read, read_at, clicked, clicked_at, data, created_at, delivered_at) FROM stdin;
1	1	1	Test Notification	This is a test notification to verify the OneSignal system is working	system	medium	in_app	\N	\N	sent	f	\N	f	\N	{}	2025-07-15 19:26:03.826956	2025-07-15 19:26:03.816
\.


--
-- Data for Name: notification_preferences; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.notification_preferences (id, user_id, quiet_hours_start, quiet_hours_end, push_enabled, email_enabled, sms_enabled, in_app_enabled, created_at, updated_at, project_invitations_enabled, availability_requests_enabled, project_awards_enabled, agreement_signatures_enabled, new_messages_enabled, portfolio_updates_enabled, system_maintenance_enabled, welcome_messages_enabled, quiet_hours_enabled, quiet_hours_timezone, digest_email_enabled, digest_frequency, min_priority_level) FROM stdin;
1	1	22:00	08:00	t	t	f	t	2025-07-15 19:25:21.994735	2025-07-15 19:25:21.994735	t	t	t	t	t	t	t	t	f	\N	f	weekly	low
3	148	22:00	08:00	t	t	t	t	2025-07-24 18:42:29.032	2025-07-24 18:42:29.032	t	t	t	t	t	t	t	t	f	America/Los_Angeles	t	weekly	low
4	150	22:00	08:00	t	t	f	t	2025-07-24 19:19:14.292	2025-07-24 19:19:14.292	t	t	t	t	t	t	t	t	f	America/Los_Angeles	f	weekly	medium
5	24	22:00	08:00	t	t	f	t	2025-07-24 19:20:55.568	2025-07-24 19:20:55.568	t	t	t	t	t	t	t	t	t	America/Los_Angeles	f	weekly	low
6	151	22:00	08:00	t	t	f	t	2025-07-25 18:40:45.781	2025-07-25 18:40:45.781	t	t	t	t	t	t	t	t	f	America/Los_Angeles	t	weekly	low
\.


--
-- Data for Name: notification_queue; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.notification_queue (id, user_id, template_id, title, message, category, priority, channels, data, scheduled_for, status, attempts, max_attempts, push_result, email_result, sms_result, created_at, processed_at, sent_at, failed_at) FROM stdin;
1	1	\N	Test Notification	This is a test notification to verify the OneSignal system is working	system	medium	{in_app,email}	{}	2025-07-15 19:26:03.781	sent	0	3	\N	\N	\N	2025-07-15 19:26:03.791861	\N	2025-07-15 19:26:03.851	\N
\.


--
-- Data for Name: notification_templates; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.notification_templates (id, category, priority, email_subject, sms_message, variables, is_active, created_at, updated_at, template_key, template_name, push_title, push_message, email_html, email_text, in_app_title, in_app_message, supported_channels, onesignal_headings, onesignal_contents, onesignal_data, onesignal_buttons, version) FROM stdin;
1	project_updates	high	New Project Invitation: {{project_name}}	New project invitation for {{project_name}}	["project_name", "talent_name", "client_name", "start_date", "budget", "project_id"]	t	2025-07-15 19:14:57.498377	2025-07-15 19:14:57.498377	project_invitation	Default Template	New Project Invitation	You have been invited to work on {{project_name}}. The project starts on {{start_date}}.	Hello {{talent_name}},\\n\\nYou have been invited to work on an exciting new project: {{project_name}}.\\n\\nProject Details:\\n- Client: {{client_name}}\\n- Start Date: {{start_date}}\\n- Budget: {{budget}}\\n\\nPlease review the project details and confirm your availability.\\n\\nBest regards,\\nThe Distinkt Team	\N	\N	\N	{}	\N	\N	\N	\N	1.0
2	availability	high	Availability Check: {{project_name}}	Availability check for {{project_name}}	["project_name", "talent_name", "client_name", "start_date", "duration", "availability_id"]	t	2025-07-15 19:14:57.498377	2025-07-15 19:14:57.498377	availability_request	Default Template	Availability Check Request	Please confirm your availability for {{project_name}} starting {{start_date}}.	Hello {{talent_name}},\\n\\nWe would like to check your availability for the following project:\\n\\nProject: {{project_name}}\\nClient: {{client_name}}\\nStart Date: {{start_date}}\\nDuration: {{duration}}\\n\\nPlease confirm your availability as soon as possible.\\n\\nThank you,\\nThe Distinkt Team	\N	\N	\N	{}	\N	\N	\N	\N	1.0
3	project_updates	high	Project Awarded: {{project_name}}	Congratulations! Project {{project_name}} awarded to you	["project_name", "talent_name", "client_name", "start_date", "budget", "project_id"]	t	2025-07-15 19:14:57.498377	2025-07-15 19:14:57.498377	project_awarded	Default Template	Project Awarded!	Congratulations! You have been awarded the project {{project_name}}.	Congratulations {{talent_name}}!\\n\\nYou have been selected for the project: {{project_name}}\\n\\nProject Details:\\n- Client: {{client_name}}\\n- Start Date: {{start_date}}\\n- Budget: {{budget}}\\n\\nNext steps:\\n1. Sign the project agreement\\n2. Review project requirements\\n3. Coordinate with the client\\n\\nWe look forward to your excellent work!\\n\\nBest regards,\\nThe Distinkt Team	\N	\N	\N	{}	\N	\N	\N	\N	1.0
4	agreements	medium	Agreement Signed: {{project_name}}	Agreement signed for {{project_name}}	["project_name", "talent_name", "project_id"]	t	2025-07-15 19:14:57.498377	2025-07-15 19:14:57.498377	agreement_signed	Default Template	Agreement Signed	The agreement for {{project_name}} has been successfully signed.	Hello {{talent_name}},\\n\\nThe agreement for {{project_name}} has been successfully signed by all parties.\\n\\nYou can now proceed with the project work. All project details and requirements are available in your dashboard.\\n\\nBest regards,\\nThe Distinkt Team	\N	\N	\N	{}	\N	\N	\N	\N	1.0
5	messages	medium	New Message from {{sender_name}}	New message from {{sender_name}}	["sender_name", "recipient_name", "message_preview", "message_id"]	t	2025-07-15 19:14:57.498377	2025-07-15 19:14:57.498377	new_message	Default Template	New Message	You have a new message from {{sender_name}}.	Hello {{recipient_name}},\\n\\nYou have received a new message from {{sender_name}}:\\n\\n"{{message_preview}}"\\n\\nPlease log in to your dashboard to view and respond to this message.\\n\\nBest regards,\\nThe Distinkt Team	\N	\N	\N	{}	\N	\N	\N	\N	1.0
6	portfolio	low	Portfolio Updated Successfully	Portfolio updated successfully	["talent_name"]	t	2025-07-15 19:14:57.498377	2025-07-15 19:14:57.498377	portfolio_updated	Default Template	Portfolio Updated	Your portfolio has been successfully updated.	Hello {{talent_name}},\\n\\nYour portfolio has been successfully updated with new content.\\n\\nYour updated portfolio is now live and visible to potential clients.\\n\\nBest regards,\\nThe Distinkt Team	\N	\N	\N	{}	\N	\N	\N	\N	1.0
7	system	medium	Scheduled Maintenance: {{maintenance_date}}	System maintenance {{maintenance_date}}	["user_name", "maintenance_date", "start_time", "end_time"]	t	2025-07-15 19:14:57.498377	2025-07-15 19:14:57.498377	system_maintenance	Default Template	System Maintenance	Scheduled maintenance will occur on {{maintenance_date}} from {{start_time}} to {{end_time}}.	Hello {{user_name}},\\n\\nWe will be performing scheduled maintenance on the Distinkt platform:\\n\\nDate: {{maintenance_date}}\\nTime: {{start_time}} - {{end_time}}\\n\\nDuring this time, the platform may be temporarily unavailable. We apologize for any inconvenience.\\n\\nBest regards,\\nThe Distinkt Team	\N	\N	\N	{}	\N	\N	\N	\N	1.0
8	system	medium	Welcome to Distinkt Platform!	Welcome to Distinkt!	["user_name"]	t	2025-07-15 19:14:57.498377	2025-07-15 19:14:57.498377	welcome_new_user	Default Template	Welcome to Distinkt!	Welcome {{user_name}}! Your account has been created successfully.	Hello {{user_name}},\\n\\nWelcome to the Distinkt creative talent platform!\\n\\nYour account has been successfully created. Here are your next steps:\\n\\n1. Complete your profile\\n2. Upload your portfolio\\n3. Set your availability preferences\\n4. Start connecting with amazing projects\\n\\nIf you have any questions, our support team is here to help.\\n\\nBest regards,\\nThe Distinkt Team	\N	\N	\N	{}	\N	\N	\N	\N	1.0
\.


--
-- Data for Name: onesignal_players; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.onesignal_players (id, user_id, player_id, device_type, device_model, device_os, app_version, is_active, last_seen, timezone, language, country, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: package_analytics; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.package_analytics (id, package_id, creator_id, record_date, period_type, view_count, inquiry_count, proposal_requests, booking_count, conversion_rate, total_revenue, average_booking_value, revenue_growth, click_through_rate, time_spent_viewing, return_visitor_rate, market_position, price_competitiveness, average_rating, review_count, client_satisfaction_score, optimization_suggestions, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: password_reset_tokens; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.password_reset_tokens (id, user_id, token, expires_at, used, created_at) FROM stdin;
1	24	07eaa42951e1b855d2bae21f881070f803e16b54aeb6596307dd3d9282a45c91	2025-07-09 16:04:58.436	f	2025-07-09 15:04:58.447432
2	24	dcc9ceb5d6435551cd7f27084d65d25a61dccb2dfc14bd051d9ed8d6014a8573	2025-07-09 16:24:51.042	f	2025-07-09 15:24:51.056373
3	24	4cdd4ade7fb1dd132fcf539440a2aa8bdc297a7650962c249f8f7596e6d0812a	2025-07-09 16:28:27.815	f	2025-07-09 15:28:27.829227
4	24	68b61ef069d66f9f52cf9e358892a3fdd6d92d0bf3cdf07f83c537f66a798289	2025-07-09 16:40:25.124	f	2025-07-09 15:40:25.139879
5	24	57217a78a41443ba4c1193b18f652c3297f3838cf60afaf2b7ad575fe6a67e92	2025-07-09 16:43:29.139	f	2025-07-09 15:43:29.150567
\.


--
-- Data for Name: performance_cache; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.performance_cache (id, cache_key, cache_data, document_hash, expires_at, hit_count, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: photographer_creative_styles; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.photographer_creative_styles (id, photographer_id, visual_styles, photography_specialties, technical_skills, color_palettes, visual_influences, influencing_photographers, reference_links, style_description, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: photographer_portfolio_items; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.photographer_portfolio_items (id, photographer_id, title, description, category, client_name, agency_name, year, media_type, media_urls, platform, platform_id, style_tags, category_tags, shooting_conditions, role, team_credits, budget_tier, usage_rights, featured, display_order, created_at, updated_at) FROM stdin;
5	7	Commercial Portrait Session	Professional headshots for corporate clients	commercial	\N	\N	\N	image	["https://images.example.com/portrait1.jpg"]	\N	\N	[]	[]	{}	primary photographer	{}	\N	\N	t	1	2025-07-25 17:53:39.808003	2025-07-25 17:53:39.808003
6	7	Lifestyle Brand Photography	Lifestyle brand photography featuring natural lighting	lifestyle	\N	\N	\N	image	["https://images.example.com/lifestyle1.jpg"]	\N	\N	[]	[]	{}	primary photographer	{}	\N	\N	f	2	2025-07-25 17:53:39.808003	2025-07-25 17:53:39.808003
7	7	Product Photography Series	High-end product photography with studio lighting	commercial	\N	\N	\N	image	["https://images.example.com/product1.jpg"]	\N	\N	[]	[]	{}	primary photographer	{}	\N	\N	f	3	2025-07-25 17:53:39.808003	2025-07-25 17:53:39.808003
2	7	Squirrel 	a cute fuzzy tail	portrait	\N	\N	2025	image	{"gallery": [], "primary": "https://9782f7cc-02a3-47b1-a6c1-30c1928d89ee-00-1jebm5xwo1yui.picard.replit.dev/uploads/1752093224593-170077632.png", "thumbnail": "https://9782f7cc-02a3-47b1-a6c1-30c1928d89ee-00-1jebm5xwo1yui.picard.replit.dev/uploads/1752093224593-170077632.png"}	\N	\N	["Squirrel"]	[]	{}	primary photographer	{}	\N	\N	f	0	2025-07-09 20:34:26.546081	2025-07-09 20:34:26.546081
4	7	Movie stills	Movie stills from the set	commercial	\N	\N	2025	image	{"gallery": [], "primary": "https://9782f7cc-02a3-47b1-a6c1-30c1928d89ee-00-1jebm5xwo1yui.picard.replit.dev/uploads/1752702708168-422224857-Screenshot 2025-06-25 at 7.41.01â¯PM.png", "thumbnail": "https://9782f7cc-02a3-47b1-a6c1-30c1928d89ee-00-1jebm5xwo1yui.picard.replit.dev/uploads/1752702708168-422224857-Screenshot 2025-06-25 at 7.41.01â¯PM.png"}	\N	\N	["black and white"]	[]	\N	primary photographer	{}	\N	\N	t	2	2025-07-16 21:52:22.868416	2025-07-16 21:52:22.868416
1	7	Nebraska	Evocative imagery	commercial	\N	\N	2025	image	{"primary": "https://9782f7cc-02a3-47b1-a6c1-30c1928d89ee-00-1jebm5xwo1yui.picard.replit.dev/uploads/1752092533218-378075209.png", "thumbnail": "https://9782f7cc-02a3-47b1-a6c1-30c1928d89ee-00-1jebm5xwo1yui.picard.replit.dev/uploads/1752092533218-378075209.png"}	\N	\N	["portfolio"]	[]	{}	primary photographer	{}	\N	\N	f	1	2025-07-09 20:22:21.189055	2025-07-10 01:42:31.942
\.


--
-- Data for Name: photographer_profiles; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.photographer_profiles (id, user_id, bio, location, website, available_for_work, experience_level, portfolio_urls, photo_url, specialty, equipment_list, studio_access, studio_location, portfolio_website, publication_credits, shooting_style, post_production_capable, gender, nationality, territories, day_rate, passports, instagram_url, snapchat_url, phone_number, immigration_status, agreement_accepted, agreement_accepted_date, agreement_accepted_by_admin, agreement_version, signature_request_id, signature_url, signature_status, signature_completed_at, press_content, extended_bio, contact_info, visa_details, work_restrictions, created_at, updated_at, location_strategy, preferred_countries, excluded_countries, home_base_country, home_base_city, home_base_lat, home_base_lng, max_travel_distance, remote_work_available, location_notes, questionnaire_completed, questionnaire_completed_at) FROM stdin;
7	148	War photographer with lots of experience on location	Los Angeles	https://google.com	t	veteran	[]	\N	{fashion}	{}	f	\N	https://imax.com	[]	\N	t	\N	\N	\N	2505	[]	\N	\N	\N	\N	t	2025-07-10 17:40:28.489	f	\N	91b9de6c-e98b-4ee2-8148-1adebf06b79d	https://app.boldsign.com/document/sign/manual-trigger	completed	2025-07-10 17:40:28.489	\N	\N	\N	{}	\N	2025-07-09 20:04:03.36226	2025-07-09 20:04:03.36226	inclusive	{US,ES,IT,DE,FR,MT,GB,CA,JP,DK,DZ}	{}	US	New York 	\N	\N	500	t		t	2025-07-17 02:11:34.855478
\.


--
-- Data for Name: photographer_project_matches; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.photographer_project_matches (id, photographer_id, project_id, match_score, match_reason, ai_analysis, match_status, photographer_response, client_response, initial_contact_sent, photographer_viewed, photographer_response_date, client_viewed_photographer, proposal_sent, proposal_accepted, negotiation_notes, agreed_rate, predicted_shoot_metrics, risk_factors, matched_at, updated_at) FROM stdin;
\.


--
-- Data for Name: photographer_questionnaire_responses; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.photographer_questionnaire_responses (id, photographer_id, questionnaire_type, responses, completion_status, started_at, completed_at, updated_at) FROM stdin;
\.


--
-- Data for Name: photographer_questionnaires; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.photographer_questionnaires (id, photographer_id, basic_info_id, professional_links_id, creative_style_id, project_preference_id, working_style_id, availability_id, career_focus_id, open_ended_response_id, completed_at, updated_at, completion_percentage, embeddings) FROM stdin;
\.


--
-- Data for Name: photographer_tags; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.photographer_tags (id, photographer_id, tag_id) FROM stdin;
16	7	357
17	7	299
18	7	23
19	7	358
20	7	286
21	7	209
22	7	211
25	7	2
26	7	249
27	7	254
28	7	285
29	7	78
30	7	112
31	7	176
32	7	20
33	7	330
34	7	30
35	7	382
36	7	373
37	7	232
38	7	425
\.


--
-- Data for Name: photographer_unavailable_dates; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.photographer_unavailable_dates (id, photographer_id, start_date, end_date, reason, created_at, updated_at) FROM stdin;
1	7	2025-01-25	2025-01-27	Personal vacation	2025-07-23 15:37:23.913751	2025-07-23 15:37:23.913751
2	7	2025-08-16	2025-08-20	\N	2025-07-23 15:39:20.670507	2025-07-23 15:39:20.670507
\.


--
-- Data for Name: portfolio_items; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.portfolio_items (id, director_id, title, description, category, image_url, video_url, thumbnail_url, client_name, year, sort_order, featured, created_at, updated_at, creative_intent, technical_approach, client_context, director_role, budget_tier, production_challenges, creative_categories, visual_styles, admin_notes, admin_tags, admin_edits, flagged_for_review, is_public, display_order) FROM stdin;
30	51	Test Portfolio Item 1	First test portfolio piece	commercial	\N	https://vimeo.com/test1	\N	\N	\N	1	t	2025-07-25 17:53:00.135891	2025-07-25 17:53:00.135891	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	t	0
31	51	Test Portfolio Item 2	Second test portfolio piece	commercial	\N	https://vimeo.com/test2	\N	\N	\N	2	f	2025-07-25 17:53:00.135891	2025-07-25 17:53:00.135891	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	t	0
32	51	Test Portfolio Item 3	Third test portfolio piece	commercial	\N	https://vimeo.com/test3	\N	\N	\N	3	f	2025-07-25 17:53:00.135891	2025-07-25 17:53:00.135891	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	t	0
36	17	Automotive Campaign - Toyota	Commercial work for automotive brand	commercial	\N	https://www.youtube.com/watch?v=_kBwFPSa54w	\N	\N	\N	0	f	2025-07-25 17:53:00.135891	2025-07-28 03:30:16.40702	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	t	0
37	17	Lifestyle Brand Film - Nike	Lifestyle brand commercial work	commercial	\N	https://vimeo.com/148751763	\N	\N	\N	0	f	2025-07-25 17:53:00.135891	2025-07-28 03:30:16.40702	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	t	0
38	17	Tech Product Launch - Apple	Technology product commercial	commercial	\N	https://vimeo.com/429184522	\N	\N	\N	0	f	2025-07-25 17:53:00.135891	2025-07-28 03:30:16.40702	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	t	0
39	17	Fashion Campaign - Luxury Brand	High-end fashion commercial work	commercial	\N	https://vimeo.com/196367824	\N	\N	\N	0	f	2025-07-25 17:53:00.135891	2025-07-28 03:30:16.40702	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	t	0
40	57	test 7	test 7 of director portfolio	commercial	\N	https://vimeo.com/210528723	https://i.vimeocdn.com/video/2011243492-0ac6a62ea62b3a56e4b4d446bd32e8f4f0d338960d3d103b17f361cffd0f08dc-d_1280?region=us	\N	\N	0	f	2025-07-28 16:07:16.645272	2025-07-28 16:07:16.645272	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	t	0
41	57	test 8 	test 8	commercial	\N	https://vimeo.com/92673814	https://i.vimeocdn.com/video/472462324-8bfc285902843f91024c66d0c9764ece93f53cf2f56f40b9bbdab6fa3f470fb0-d_1280?region=us	\N	\N	0	f	2025-07-28 16:09:37.412357	2025-07-28 16:09:37.412357	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	t	0
\.


--
-- Data for Name: process_metrics; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.process_metrics (id, project_id, phase, start_time, end_time, duration_minutes, sla_target_minutes, sla_status, participant_count, response_rate, quality_score, bottlenecks, improvements, created_at) FROM stdin;
\.


--
-- Data for Name: process_notifications; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.process_notifications (id, project_id, recipient_id, recipient_type, notification_type, subject, content, email_template, status, sent_at, delivered_at, opened_at, response_deadline, metadata, created_at) FROM stdin;
\.


--
-- Data for Name: project_documents; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.project_documents (id, project_id, file_name, file_path, file_size, file_type, document_type, description, uploaded_at, uploaded_by, text_content, raw_tag_insights, ai_extracted_data, extraction_confidence, benchmark_data, processing_status, extracted_images, processing_started_at, processing_completed_at) FROM stdin;
43	92	Directors - Pup_Director's Deck.pdf	/uploads/1753468561273-394225983-Directors - Pup_Director's Deck.pdf	4995794	application/pdf	creative_deck		2025-07-25 18:36:01.610671	151	\N	\N	\N	\N	\N	pending	\N	\N	\N
\.


--
-- Data for Name: project_metrics; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.project_metrics (id, project_id, brief_submission_date, ai_matching_date, admin_review_date, client_shortlist_date, treatments_received_date, winner_selected_date, project_completed_date, total_directors_matched, total_directors_interested, total_directors_shortlisted, total_treatments_submitted, client_satisfaction_score, director_satisfaction_score, project_success_notes, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: project_music_references; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.project_music_references (id, project_id, artist_references, song_references, music_styles, music_mood, music_tempo, music_notes, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: project_role_requirements; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.project_role_requirements (id, project_id, role, quantity_needed, specific_requirements, budget_min, budget_max, experience_level_required, required_skills, nice_to_have_skills, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: project_tags; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.project_tags (id, project_id, tag_id) FROM stdin;
129	92	3
130	92	388
131	92	379
132	92	381
133	92	383
\.


--
-- Data for Name: projects; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.projects (id, client_id, title, description, budget_min, budget_max, project_type, deadline, created_at, status, brief, creative_links, location, build_required, prelight_days, full_production_bid, award_date, background, business_challenge, campaign_objectives, target_audience, key_insights, campaign_proposition, tone_and_manner, deliverables, timing, measurement_criteria, additional_considerations, admin_feedback, extracted_budget_min, extracted_budget_max, extracted_deadline, extracted_project_type, creative_direction, creative_decks, production_docs, notes, shoot_country, shoot_city, shoot_lat, shoot_lng, allow_remote, local_talent_preferred, share_with_company, shared_with_emails, roles_needed, role_selection_completed) FROM stdin;
92	24	Inspire Sleep Brand Campaign	A comedic, visually inventive brand campaign for Inspire Sleep, featuring four :30 spots (with :15 lifts) that use dreamlike scenarios to dramatize the benefits of the Inspire implant for sleep apnea sufferers. [TV Commercial]	950000	1050000	{"Television Commercial","Social Media Campaign"}	2025-08-30 00:00:00	2025-07-25 18:34:58.308269	pending_review	This campaign uses visually comedic, dream-inspired scenarios to highlight how the Inspire implant helps people with sleep apnea—and their partners—finally get restful sleep. Each spot blends practical effects, post-production, and strong performances to create memorable, energetic, and humorous vignettes that dramatize the return of vivid dreaming and better sleep. The tone is playful, imaginative, and relatable, with a focus on the transformative impact of the product.	[]	Canada (preferred), but open to other potential locations	f	\N	f	\N	Inspire Sleep is a medical device company offering an implantable solution for obstructive sleep apnea. The campaign seeks to differentiate Inspire from traditional CPAP machines by dramatizing the positive life changes that come from better sleep, using humor and visual storytelling.	Overcome consumer resistance to CPAP alternatives and increase awareness and consideration for the Inspire implant as a superior solution for obstructive sleep apnea.	Increase awareness of Inspire as an alternative to CPAP for sleep apnea.\nDrive consideration and preference for the Inspire implant.\nCommunicate the life-changing benefits of restful sleep enabled by Inspire.	Adults with obstructive sleep apnea (and their partners), especially those dissatisfied with CPAP therapy.	People with sleep apnea—and their partners—are desperate for a solution that allows them to sleep soundly and dream again. CPAP machines are uncomfortable and disruptive, while Inspire offers a mask-free, hose-free alternative that restores restful sleep and quality of life.	With Inspire, people with sleep apnea—and their partners—can finally sleep well enough to dream again. No mask. No hose. Just sleep.	Playful, visually inventive, comedic, energetic, and relatable. The work should feel imaginative, light-hearted, and optimistic, with strong visual humor and a sense of craft.	["4 x :30s TVC/commercial spots", "4 x :15s lifts"]	directorCalls: week of 6/9, treatmentsBids: week of 6/16, award: week of 6/23, shoot: week of 7/14, ship: week of 9/15	\N	\N	\N	\N	\N	\N	\N	\N	[{"url": "/uploads/43", "name": "Directors - Pup_Director's Deck.pdf", "size": 4995794, "type": "application/pdf"}]	[]	Spot Concepts & Script Examples:\n\n1. Tea Service: Characters free-fall through the sky at a tea party, featuring a gym teacher in a tutu and a giant rabbit. Ends with peaceful sleep and Inspire implant overlay.\n2. The Big Game: Dream sequence on a basketball court with a crowd of identical father-in-laws. Ends with family barbecue and Inspire overlay.\n3. Living Room Rescue: Living room turns to quicksand, weights become snails, dog fails to rescue. Ends with peaceful sleep and Inspire overlay.\n4. Scrooge: Scrooge stops the ghosts, credits Inspire implant for his transformation. Ghosts are left awkwardly with nothing to do. Ends with peaceful sleep and Inspire overlay.\n\nEach spot includes an alternate ending: quick cuts of the main character struggling with CPAP, then sleeping peacefully with Inspire. All spots end with the super: "Inspire (logo). No Mask. No Hose. Just Sleep."	\N	\N	\N	\N	f	f	f	[]	{director,photographer,creator}	t
\.


--
-- Data for Name: provider_users; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.provider_users (id, provider, provider_id, email, first_name, last_name, profile_image_url, role, created_at, updated_at) FROM stdin;
1	google	107529378806780868163	chris_gibbin@somethingmassivela.com	Chris	Gibbin	https://lh3.googleusercontent.com/a/ACg8ocKduq6kGt1GLDLAhThWalb4fRL7dsetbp1HZrWYcaU1h5unmSk1=s96-c	director	2025-05-23 15:14:07.911	2025-05-23 15:58:29.302
\.


--
-- Data for Name: reel_feedback; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.reel_feedback (id, director_profile_id, user_id, project_id, feedback_type, notes, "timestamp") FROM stdin;
\.


--
-- Data for Name: replit_users; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.replit_users (id, email, first_name, last_name, profile_image_url, role, created_at, updated_at) FROM stdin;
41939402	gibbin@somethingmassive.com	Chris	Gibbin	\N	\N	2025-05-21 19:23:33.910359	2025-05-23 14:11:15.797
\.


--
-- Data for Name: sessions; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.sessions (sid, sess, expire) FROM stdin;
\.


--
-- Data for Name: shortlists; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.shortlists (id, project_id, director_id, match_score, selected, created_at, notification_sent_date, commitment_confirmed, commitment_date, treatment_deadline, is_winner, selection_date, notified_of_selection, notification_date, feedback_provided, selection_rationale) FROM stdin;
\.


--
-- Data for Name: signature_requests; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.signature_requests (id, document_id, user_id, user_type, status, embedded_signing_url, agreement_type, agreement_version, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: system_settings; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.system_settings (id, key, value, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: tags; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.tags (id, name, category, type) FROM stdin;
290	Oscar winner	Awards	Self
291	Pharmaceutical & Medical	Industry	Self
292	Telecommunications	Industry	Self
293	Insurance	Industry	Self
294	Personal Care & Beauty	Industry	Self
295	Consumer Packaged Goods (CPG)	Industry	Self
296	Home Improvement & Furnishings	Industry	Self
297	E-commerce	Industry	Self
298	Quick Service Restaurants (QSR)	Industry	Self
23	Abstract	Style	Self
24	Technology	Industry	Self
25	Entertainment	Industry	Self
26	Healthcare	Industry	Self
27	Finance	Industry	Self
28	Junior	Experience	Self
29	Mid-level	Experience	Self
30	Senior	Experience	Self
31	Expert	Experience	Self
299	Luxury Goods	Industry	Self
300	Sports & Recreation	Industry	Self
301	Electronics	Industry	Self
302	Streaming Services	Industry	Self
303	Gaming	Industry	Self
304	Health & Wellness	Industry	Self
305	Fitness & Nutrition	Industry	Self
306	Professional Services	Industry	Self
307	Legal Services	Industry	Self
308	Real Estate & Property	Industry	Self
309	Energy & Utilities	Industry	Self
310	Agriculture & Farming	Industry	Self
311	Manufacturing	Industry	Self
312	Transportation & Logistics	Industry	Self
313	Apparel & Fashion	Industry	Self
314	Children's Products & Services	Industry	Self
315	Pet Products & Services	Industry	Self
316	Financial Technology (FinTech)	Industry	Self
317	Dating & Relationships	Industry	Self
318	Government & Public Services	Industry	Self
319	Media & Publishing	Industry	Self
320	Sports Equipment & Apparel	Industry	Self
321	Alcoholic Beverages	Industry	Self
322	Business Services (B2B)	Industry	Self
323	Electric Vehicles (EV)	Industry	Self
324	Sustainable Products	Industry	Self
325	Plant-Based Foods	Industry	Self
326	Digital Health & Telemedicine	Industry	Self
327	Subscription Services	Industry	Self
328	Smart Home Technology	Industry	Self
329	Wearable Technology	Industry	Self
330	Cryptocurrency & Blockchain	Industry	Self
331	Mental Health Services	Industry	Self
332	Cannabis	Industry	Self
379	Health-Conscious	Industry	Self
380	Eco-Conscious	Industry	Self
381	Tech-Savvy	Industry	Self
382	LGBTQ+ Market	Industry	Self
383	Multicultural Market	Industry	Self
386	modern	Style	style
388	storytelling	Style	style
32	Los Angeles	Location	location
33	New York	Location	location
34	London	Location	location
35	Berlin	Location	location
36	Tokyo	Location	location
37	Sydney	Location	location
38	Toronto	Location	location
13	1-3 Years	Years of Experience	Self
14	4-7 Years	Years of Experience	Self
15	8-12 Years	Years of Experience	Self
16	12+ Years	Years of Experience	Self
9	Cinematic	Curator	Self
10	Experimental	Curator	Self
11	Luxury	Curator	Self
12	Sports	Curator	Self
1	Documentary	Self	Self
17	Cannes Lion	Awards	Curator
18	Emmy Award	Awards	Curator
19	Clio Award	Awards	Curator
333	Virtual Reality & Augmented Reality	Industry	Self
334	Artificial Intelligence Services	Industry	Self
335	Robotics	Industry	Self
336	Direct-to-Consumer (DTC) Brands	Industry	Self
337	Renewable Energy	Industry	Self
338	Wellness Tourism	Industry	Self
339	Adventure & Outdoor Recreation	Industry	Self
340	Craft & Artisanal Products	Industry	Self
341	Ethical & Fair Trade	Industry	Self
342	Space Technology & Tourism	Industry	Self
343	International Brands	Industry	Self
344	Ethnic Foods & Products	Industry	Self
345	Cultural Festivals & Events	Industry	Self
346	Indigenous Products & Services	Industry	Self
347	Diaspora-Targeted Services	Industry	Self
348	Local & Community Services	Industry	Self
349	Heritage & Traditional Crafts	Industry	Self
350	Regional Tourism	Industry	Self
351	Multinational Corporations	Industry	Self
352	Locally-Sourced Products	Industry	Self
353	Aviation & Airlines	Industry	Self
354	Cruise Lines	Industry	Self
355	Theme Parks & Attractions	Industry	Self
356	Sporting Events & Teams	Industry	Self
384	Oscar Nomination	Awards	Curator
385	natural styling	Style	style
391	dramatic	Style	style
395	test-tag-final	Custom	custom
396	final-test-tag	Custom	custom
397	Vancouver	Location	location
398	Atlanta	Location	location
399	Chicago	Location	location
400	Miami	Location	location
401	New Orleans	Location	location
402	Albuquerque	Location	location
403	Austin	Location	location
404	San Francisco	Location	location
405	Montréal	Location	location
406	Budapest	Location	location
407	Prague	Location	location
408	Paris	Location	location
409	Madrid	Location	location
410	Rome	Location	location
411	Dublin	Location	location
412	Bucharest	Location	location
413	Reykjavík	Location	location
414	Belgrade	Location	location
415	Vilnius	Location	location
416	Bangkok	Location	location
417	Seoul	Location	location
418	Singapore	Location	location
419	Beijing	Location	location
420	Shanghai	Location	location
421	Ho Chi Minh City	Location	location
422	Jakarta	Location	location
423	Auckland	Location	location
424	Melbourne	Location	location
425	Manila	Location	location
426	Cape Town	Location	location
427	Johannesburg	Location	location
428	Tel Aviv	Location	location
429	Doha	Location	location
430	Amman	Location	location
431	Casablanca	Location	location
432	Mexico City	Location	location
433	Buenos Aires	Location	location
434	São Paulo	Location	location
435	Havana	Location	location
436	Lima	Location	location
437	Santiago	Location	location
438	Córdoba	Location	location
439	Mendoza	Location	location
440	Bariloche	Location	location
441	Cluj-Napoca	Location	location
442	Brașov	Location	location
443	Sofia	Location	location
248	Boston	Location	location
253	Malta	Location	location
270	Mumbai	Location	location
281	San Juan	Location	location
283	Dubai	Location	location
288	Bogotá	Location	location
447	Highly Photographic	visual_style	Self
448	Poetic	visual_style	Self
199	Action	Style	Self
200	Drama	Style	Self
40	One Show	Awards	Self
42	BAFTA	Awards	Self
44	Sundance	Awards	Self
201	Comedy	Style	Self
202	Thriller	Style	Self
203	Horror	Style	Self
204	Romance	Style	Self
205	Animation	Style	Self
206	Fantasy	Style	Self
207	Sci-Fi	Style	Self
208	Musical	Style	Self
209	Noir	Style	Self
210	Western	Style	Self
211	Satire	Style	Self
212	Biopic	Style	Self
213	Surreal	Style	Self
214	Minimalist	Style	Self
215	Naturalistic	Style	Self
216	Stylized	Style	Self
217	Kinetic	Style	Self
219	Performance-driven	Style	Self
220	Visual	Style	Self
221	Grounded	Style	Self
222	Dreamlike	Style	Self
223	Suspenseful	Style	Self
224	Dialogue-heavy	Style	Self
225	Improvised	Style	Self
226	Period	Style	Self
227	Contemporary	Style	Self
228	Psychological	Style	Self
229	Gritty	Style	Self
230	Glossy	Style	Self
232	Indie	Style	Self
233	Arthouse	Style	Self
234	VFX	Style	Self
235	Practical	Style	Self
236	Motion-capture	Style	Self
237	Single-take	Style	Self
238	Handheld	Style	Self
239	Static	Style	Self
240	Fast-paced	Style	Self
241	Slow-burn	Style	Self
242	Character-driven	Style	Self
243	Conceptual	Style	Self
244	Genre-bending	Style	Self
245	Music	Industry	Self
246	Streetwear	Industry	Self
247	Urban Culture	Industry	Self
249	Natural Light	Technical	Self
250	Lo-Fi	Technical	Self
251	VFX/Animation	Style	Self
252	Retail	Industry	Self
254	Studio Lighting	Technical	Self
255	Slow Motion	Technical	Self
256	CGI Integration	Technical	Self
257	Visual Storytelling	Style	Self
258	Art House	Style	Self
259	Art	Industry	Self
260	Mixed Media	Technical	Self
261	Installation	Technical	Self
262	Multi-Camera	Technical	Self
263	Performance-Driven	Technical	Self
264	Studio	Technical	Self
265	Architecture	Industry	Self
266	Stop Motion	Technical	Self
267	Miniatures	Technical	Self
268	Practical Effects	Technical	Self
269	Beauty	Style	Self
272	Color Theory	Technical	Self
273	180-degree	Technical	Self
274	Fashion Photography	Technical	Self
276	Motion Control	Technical	Self
277	Compositing	Technical	Self
278	Non-profit	Industry	Self
279	Education	Industry	Self
280	Environmental	Industry	Self
282	Hand-drawn Animation	Technical	Self
218	Intimate	visual_style	Self
284	Drone	Technical	Self
285	Performance Capture	Technical	Self
286	Travel	Industry	Self
287	Hospitality	Industry	Self
231	Epic	visual_style	Self
289	Available Light	Technical	Self
275	VES Award	Awards	Self
2	Narrative	Self	Self
3	Commercial	Self	Self
4	Music Video	Self	Self
5	Automotive	Self	Self
6	Fashion	Self	Self
7	Tech	Self	Self
8	Food & Beverage	Self	Self
21	Union Member	Union	Self
20	D&AD Pencil	Awards	Curator
45	Lifestyle	Style	Curator
46	Apple	Brand	Curator
47	Google	Brand	Curator
48	Amazon	Brand	Curator
49	Microsoft	Brand	Curator
50	Samsung	Brand	Curator
51	Toyota	Brand	Curator
52	Mercedes-Benz	Brand	Curator
53	McDonald's	Brand	Curator
54	Disney	Brand	Curator
55	Coca-Cola	Brand	Curator
56	Nike	Brand	Curator
57	Louis Vuitton	Brand	Curator
58	BMW	Brand	Curator
59	Chanel	Brand	Curator
60	Hermès	Brand	Curator
61	IBM	Brand	Curator
62	Sony	Brand	Curator
63	Facebook	Brand	Curator
64	P&G	Brand	Curator
65	Intel	Brand	Curator
66	Oracle	Brand	Curator
67	L'Oréal	Brand	Curator
68	SAP	Brand	Curator
357	Award Shows & Ceremonies	Industry	Self
358	Film Studios & Production	Industry	Self
359	Television Networks	Industry	Self
360	Radio & Podcasts	Industry	Self
361	Festivals & Concerts	Industry	Self
362	Museums & Cultural Institutions	Industry	Self
363	Professional Organizations	Industry	Self
364	Conferences & Trade Shows	Industry	Self
365	Mobile Applications	Industry	Self
366	Software as a Service (SaaS)	Industry	Self
367	Cloud Computing Services	Industry	Self
368	Cybersecurity Services	Industry	Self
69	Visa	Brand	Curator
70	Walmart	Brand	Curator
71	Nestlé	Brand	Curator
72	Netflix	Brand	Curator
73	IKEA	Brand	Curator
74	Pepsi	Brand	Curator
75	Accenture	Brand	Curator
76	Adobe	Brand	Curator
77	GE	Brand	Curator
78	Cisco	Brand	Curator
79	HSBC	Brand	Curator
80	Siemens	Brand	Curator
81	Adidas	Brand	Curator
82	J.P. Morgan	Brand	Curator
83	Allianz	Brand	Curator
84	HP	Brand	Curator
85	Mastercard	Brand	Curator
86	Porsche	Brand	Curator
87	Gucci	Brand	Curator
88	American Express	Brand	Curator
89	Salesforce	Brand	Curator
90	Starbucks	Brand	Curator
91	PayPal	Brand	Curator
92	AT&T	Brand	Curator
93	UPS	Brand	Curator
94	Deloitte	Brand	Curator
95	Zara	Brand	Curator
96	Nescafé	Brand	Curator
97	H&M	Brand	Curator
98	Goldman Sachs	Brand	Curator
99	Audi	Brand	Curator
100	FedEx	Brand	Curator
101	Citi	Brand	Curator
102	Philips	Brand	Curator
103	eBay	Brand	Curator
104	Spotify	Brand	Curator
105	Ferrari	Brand	Curator
106	Dell	Brand	Curator
107	Nintendo	Brand	Curator
108	Hyundai	Brand	Curator
109	Dior	Brand	Curator
110	PWC	Brand	Curator
111	Kellogg's	Brand	Curator
112	Cartier	Brand	Curator
113	Morgan Stanley	Brand	Curator
114	Pampers	Brand	Curator
115	Shell	Brand	Curator
116	John Deere	Brand	Curator
117	Tiffany & Co	Brand	Curator
118	3M	Brand	Curator
119	Tesla	Brand	Curator
120	Johnnie Walker	Brand	Curator
121	Ford	Brand	Curator
122	Huawei	Brand	Curator
123	LEGO	Brand	Curator
124	KFC	Brand	Curator
125	Heineken	Brand	Curator
126	Jack Daniel's	Brand	Curator
127	Burberry	Brand	Curator
128	Ralph Lauren	Brand	Curator
129	BP	Brand	Curator
130	DHL	Brand	Curator
131	Nissan	Brand	Curator
132	Canon	Brand	Curator
133	Dove	Brand	Curator
134	Prada	Brand	Curator
135	Airbnb	Brand	Curator
136	Rolex	Brand	Curator
137	LinkedIn	Brand	Curator
138	Lexus	Brand	Curator
139	Budweiser	Brand	Curator
140	Fendi	Brand	Curator
141	HBO	Brand	Curator
142	Corona	Brand	Curator
143	Barclays	Brand	Curator
144	Johnson & Johnson	Brand	Curator
145	Colgate	Brand	Curator
146	Hilton	Brand	Curator
147	Caterpillar	Brand	Curator
148	Santander	Brand	Curator
149	Danone	Brand	Curator
150	Volkswagen	Brand	Curator
151	Emirates	Brand	Curator
152	Snapchat	Brand	Curator
153	Gilette	Brand	Curator
154	Fox	Brand	Curator
155	Discovery	Brand	Curator
156	BBC	Brand	Curator
157	General Motors	Brand	Curator
158	Puma	Brand	Curator
159	Under Armour	Brand	Curator
160	McLaren	Brand	Curator
161	Hennessy	Brand	Curator
162	Volvo	Brand	Curator
163	Honda	Brand	Curator
164	AXA	Brand	Curator
165	Pfizer	Brand	Curator
166	Haagen-Dazs	Brand	Curator
167	Bank of America	Brand	Curator
168	Red Bull	Brand	Curator
169	Peugeot	Brand	Curator
170	Reuters	Brand	Curator
171	Bentley	Brand	Curator
172	Nivea	Brand	Curator
173	Rolls-Royce	Brand	Curator
174	Swarovski	Brand	Curator
175	T-Mobile	Brand	Curator
176	Boeing	Brand	Curator
177	Hertz	Brand	Curator
178	Expedia	Brand	Curator
179	Ritz-Carlton	Brand	Curator
180	Kia	Brand	Curator
181	Campbell's	Brand	Curator
182	Marriott	Brand	Curator
183	Unilever	Brand	Curator
184	Panasonic	Brand	Curator
185	Alibaba	Brand	Curator
186	Tencent	Brand	Curator
187	Verizon	Brand	Curator
188	Pinterest	Brand	Curator
189	TikTok	Brand	Curator
190	Zoom	Brand	Curator
191	Xbox	Brand	Curator
192	Lenovo	Brand	Curator
193	Aston Martin	Brand	Curator
194	Bosch	Brand	Curator
195	Whirlpool	Brand	Curator
196	Bose	Brand	Curator
197	Jaguar	Brand	Curator
198	Land Rover	Brand	Curator
369	Hardware Manufacturers	Industry	Self
370	Biotechnology	Industry	Self
371	Medical Devices	Industry	Self
372	Youth & Teen Market	Industry	Self
373	Young Adult	Industry	Self
374	Family-Focused	Industry	Self
375	Senior & Retirement	Industry	Self
376	Luxury Consumers	Industry	Self
377	Budget/Value Consumers	Industry	Self
378	Professional & Business	Industry	Self
\.


--
-- Data for Name: talent_contact_inquiries; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.talent_contact_inquiries (id, talent_id, talent_name, talent_type, name, email, company, phone, inquiry_type, message, source_url, status, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: talent_interests; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.talent_interests (id, project_id, talent_id, talent_role, interest_status, availability_status, response_date, available_from, available_to, rate_quote, additional_notes, invitation_sent_at, reminders_sent, last_reminder_at, metadata, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: team_members; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.team_members (id, user_id, client_profile_id, role, permissions, invited_by, invited_at, invitation_accepted, invitation_accepted_at) FROM stdin;
\.


--
-- Data for Name: treatment_evaluations; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.treatment_evaluations (id, treatment_id, user_id, creative_score, feasibility_score, alignment_score, overall_score, comments, created_at) FROM stdin;
\.


--
-- Data for Name: treatment_feedback; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.treatment_feedback (id, treatment_id, user_id, feedback_type, notes, "timestamp") FROM stdin;
\.


--
-- Data for Name: treatments; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.treatments (id, shortlist_id, content, attachments, status, feedback, submitted_at, updated_at, reviewed_by_client, review_date, client_notes) FROM stdin;
\.


--
-- Data for Name: user_availability; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.user_availability (id, user_id, role, regional_expertise, markets_experience, territories_unavailable, travel_availability, typical_day_rate, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: user_integrations; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.user_integrations (id, user_id, role, spotify_connected, spotify_data, instagram_connected, instagram_data, tiktok_connected, tiktok_data, youtube_connected, youtube_data, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: user_profiles; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.user_profiles (id, user_id, role, completion_status, is_active, created_at, updated_at) FROM stdin;
\.


--
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.users (id, email, password, role, name, created_at, profile_image_url, verified, status, onesignal_player_ids, onesignal_external_id, push_opt_in_status, push_opt_in_date, last_notification_sent_at, url_slug) FROM stdin;
23	robert@ruffian.co	680246a0a27d1d4b8a90498a19517fed91279d322c26ade161885b55e275acf19f96cafd1a0f1c6265570cf09bd755d55501712ffa678dccff7b6ae505e61932.420129ad70ed30a6e955569ca6724888	admin	RobertH	2025-04-26 15:40:50.429161	\N	t	active	\N	\N	f	\N	\N	roberth
1	admin@distinkt.co	$2b$10$DT3opwYqicZUtBpaN6xGgu/Gz1WSKHKiSWK8insA99NjlUQNd0WxK	admin	Admin User	2025-04-25 16:29:06.307971	\N	t	active	\N	\N	f	\N	\N	admin_user
75	david.thompson@creator.test	$2b$10$/nAZd0qDjfFaeTYnlaWJheleLvReM1yJbCI1sERWef7gUjM85EjM6	creator	David Thompson	2025-06-19 14:38:43.458909	\N	t	active	\N	\N	f	\N	\N	david_thompson
151	chris_gibbin@somethingmassivela.com	$2b$10$mKiB/RhUhqqybtQP.VEhYeglvBgh3NsCrcPiRGaOBd9ywCQirIPhW	client	Clent Test	2025-07-25 18:23:27.777366	\N	f	active	\N	\N	f	\N	\N	clent_test
155	testuser@example.com	$2b$10$/bbesYxkJwpNLXYfYl.3u.bg31SWS9L3Sbm0fTxp/vUNFwcqNkR82	director	Test Registration	2025-07-25 20:55:47.966163	\N	f	active	\N	\N	f	\N	\N	test_registration
156	testdirector2@test.com	$2b$10$a9SzFWfRTiM8Ek.9UUtVD.pHgIe8p4vN2OHWxPzxBFvHCnB9AzBDS	director	Test Director 2	2025-07-25 21:33:52.918889	\N	f	active	\N	\N	f	\N	\N	test_director_2
24	gibbin@gmail.com	$2b$10$u3w2048gyLVhrAjq0vEshemHfNF923SaXzRzDIJbXBE9FQRxmrsS.	director	Gibbin Director	2025-04-26 16:38:52.855386	/uploads/photos/director-1753639777685-893043746.png	t	active	\N	\N	f	\N	\N	gibbin_director
158	robherman@mac.com	$2b$10$MxzSTu.d/aR2d9I8/nUJc./2Lnh6s5cDJjuwJzbOEYT//QhlLQU6C	director	Stuart Douglas	2025-07-25 23:23:17.154724	/uploads/photos/director-1753652238794-326929129.jpeg	f	active	\N	\N	f	\N	\N	stuart_douglas
159	test.director.new@distinkt.co	$2b$10$DT3opwYqicZUtBpaN6xGgu/Gz1WSKHKiSWK8insA99NjlUQNd0WxK	director	Test Director New	2025-07-27 16:29:55.003447	\N	t	active	\N	\N	f	\N	\N	test_director_new
147	testdirector@test.com	$2b$10$Rv4Z5oT9Tb4B6Vx3WnI2wOY5unyUOVvQy.GvX7.q7FQaJyB4Hgm6K	director	Test Director	2025-06-27 19:31:29.319757	\N	t	active	\N	\N	f	\N	\N	test_director
148	robherman@icloud.com	$2b$10$z496A0tO23itM7Wt2WSKmOqKuSj/DRYL6zGgK3UYrSuZ/Us1.aBqa	photographer	Rob Her	2025-07-09 18:32:37.583419	\N	t	active	\N	\N	f	\N	\N	rob_her
150	cedit@somethingmassive.com	$2b$10$6.GG9eMnf8kT3Cvo3WrxquJSrMB9xCsOh6e9T3QIYGhyIMVN5KtH6	editor	Cedit Gibbin	2025-07-10 19:03:59.635761		f	active	\N	\N	f	\N	\N	cedit_gibbin
\.


--
-- Data for Name: workflow_phases; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.workflow_phases (id, project_id, phase, status, started_at, completed_at, assigned_to, notes, metadata, created_at, updated_at) FROM stdin;
\.


--
-- Name: admin_action_logs_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.admin_action_logs_id_seq', 1, false);


--
-- Name: ai_extraction_analytics_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.ai_extraction_analytics_id_seq', 1, false);


--
-- Name: ai_matching_configurations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.ai_matching_configurations_id_seq', 12, true);


--
-- Name: ai_matching_results_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.ai_matching_results_id_seq', 1, false);


--
-- Name: analytics_dashboard_widgets_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.analytics_dashboard_widgets_id_seq', 1, false);


--
-- Name: availability_check_analytics_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.availability_check_analytics_id_seq', 1, false);


--
-- Name: availability_check_config_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.availability_check_config_id_seq', 1, false);


--
-- Name: availability_checks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.availability_checks_id_seq', 36, true);


--
-- Name: availability_email_templates_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.availability_email_templates_id_seq', 1, false);


--
-- Name: client_profiles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.client_profiles_id_seq', 25, true);


--
-- Name: client_selections_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.client_selections_id_seq', 1, false);


--
-- Name: companies_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.companies_id_seq', 10, true);


--
-- Name: company_members_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.company_members_id_seq', 1, false);


--
-- Name: creative_availability_checks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creative_availability_checks_id_seq', 1, false);


--
-- Name: creator_analytics_history_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creator_analytics_history_id_seq', 1, false);


--
-- Name: creator_basic_info_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creator_basic_info_id_seq', 1, false);


--
-- Name: creator_career_focus_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creator_career_focus_id_seq', 1, false);


--
-- Name: creator_content_packages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creator_content_packages_id_seq', 28, true);


--
-- Name: creator_creative_styles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creator_creative_styles_id_seq', 1, false);


--
-- Name: creator_open_ended_responses_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creator_open_ended_responses_id_seq', 1, false);


--
-- Name: creator_performance_benchmarks_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creator_performance_benchmarks_id_seq', 1, false);


--
-- Name: creator_portfolio_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creator_portfolio_items_id_seq', 35, true);


--
-- Name: creator_professional_links_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creator_professional_links_id_seq', 1, false);


--
-- Name: creator_profiles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creator_profiles_id_seq', 55, true);


--
-- Name: creator_project_matches_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creator_project_matches_id_seq', 120, true);


--
-- Name: creator_project_preferences_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creator_project_preferences_id_seq', 1, false);


--
-- Name: creator_questionnaires_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creator_questionnaires_id_seq', 1, false);


--
-- Name: creator_revenue_analytics_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creator_revenue_analytics_id_seq', 1, false);


--
-- Name: creator_social_accounts_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creator_social_accounts_id_seq', 21, true);


--
-- Name: creator_tags_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creator_tags_id_seq', 1, false);


--
-- Name: creator_working_styles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.creator_working_styles_id_seq', 1, false);


--
-- Name: curation_metrics_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.curation_metrics_id_seq', 1, false);


--
-- Name: curation_notes_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.curation_notes_id_seq', 1, false);


--
-- Name: director_availability_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_availability_id_seq', 9, true);


--
-- Name: director_basic_info_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_basic_info_id_seq', 2, true);


--
-- Name: director_career_focus_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_career_focus_id_seq', 13, true);


--
-- Name: director_creative_styles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_creative_styles_id_seq', 14, true);


--
-- Name: director_curation_status_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_curation_status_id_seq', 14, true);


--
-- Name: director_music_analysis_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_music_analysis_id_seq', 1, false);


--
-- Name: director_music_preferences_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_music_preferences_id_seq', 1, true);


--
-- Name: director_open_ended_responses_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_open_ended_responses_id_seq', 17, true);


--
-- Name: director_profiles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_profiles_id_seq', 58, true);


--
-- Name: director_project_interests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_project_interests_id_seq', 1, false);


--
-- Name: director_project_matches_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_project_matches_id_seq', 20, true);


--
-- Name: director_project_preferences_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_project_preferences_id_seq', 14, true);


--
-- Name: director_questionnaires_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_questionnaires_id_seq', 24, true);


--
-- Name: director_tags_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_tags_id_seq', 217, true);


--
-- Name: director_unavailable_dates_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_unavailable_dates_id_seq', 7, true);


--
-- Name: director_working_styles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_working_styles_id_seq', 13, true);


--
-- Name: editor_basic_info_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.editor_basic_info_id_seq', 1, false);


--
-- Name: editor_creative_styles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.editor_creative_styles_id_seq', 1, false);


--
-- Name: editor_portfolio_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.editor_portfolio_items_id_seq', 1, false);


--
-- Name: editor_profiles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.editor_profiles_id_seq', 5, true);


--
-- Name: editor_project_matches_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.editor_project_matches_id_seq', 16, true);


--
-- Name: editor_questionnaires_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.editor_questionnaires_id_seq', 1, false);


--
-- Name: editor_tags_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.editor_tags_id_seq', 16, true);


--
-- Name: editor_unavailable_dates_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.editor_unavailable_dates_id_seq', 3, true);


--
-- Name: feature_flags_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.feature_flags_id_seq', 3, true);


--
-- Name: matching_analytics_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.matching_analytics_id_seq', 1, false);


--
-- Name: messages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.messages_id_seq', 16, true);


--
-- Name: music_compatibility_scores_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.music_compatibility_scores_id_seq', 1, false);


--
-- Name: notification_history_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.notification_history_id_seq', 1, true);


--
-- Name: notification_preferences_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.notification_preferences_id_seq', 6, true);


--
-- Name: notification_queue_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.notification_queue_id_seq', 1, true);


--
-- Name: notification_templates_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.notification_templates_id_seq', 8, true);


--
-- Name: onesignal_players_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.onesignal_players_id_seq', 1, false);


--
-- Name: package_analytics_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.package_analytics_id_seq', 1, false);


--
-- Name: password_reset_tokens_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.password_reset_tokens_id_seq', 5, true);


--
-- Name: performance_cache_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.performance_cache_id_seq', 1, false);


--
-- Name: photographer_creative_styles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.photographer_creative_styles_id_seq', 1, false);


--
-- Name: photographer_portfolio_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.photographer_portfolio_items_id_seq', 7, true);


--
-- Name: photographer_profiles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.photographer_profiles_id_seq', 9, true);


--
-- Name: photographer_project_matches_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.photographer_project_matches_id_seq', 20, true);


--
-- Name: photographer_questionnaire_responses_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.photographer_questionnaire_responses_id_seq', 1, false);


--
-- Name: photographer_questionnaires_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.photographer_questionnaires_id_seq', 1, false);


--
-- Name: photographer_tags_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.photographer_tags_id_seq', 38, true);


--
-- Name: photographer_unavailable_dates_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.photographer_unavailable_dates_id_seq', 2, true);


--
-- Name: portfolio_items_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.portfolio_items_id_seq', 41, true);


--
-- Name: process_metrics_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.process_metrics_id_seq', 1, false);


--
-- Name: process_notifications_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.process_notifications_id_seq', 1, false);


--
-- Name: project_documents_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.project_documents_id_seq', 43, true);


--
-- Name: project_metrics_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.project_metrics_id_seq', 35, true);


--
-- Name: project_music_references_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.project_music_references_id_seq', 1, false);


--
-- Name: project_role_requirements_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.project_role_requirements_id_seq', 1, false);


--
-- Name: project_tags_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.project_tags_id_seq', 133, true);


--
-- Name: projects_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.projects_id_seq', 92, true);


--
-- Name: provider_users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.provider_users_id_seq', 1, true);


--
-- Name: reel_feedback_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.reel_feedback_id_seq', 1, false);


--
-- Name: shortlists_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.shortlists_id_seq', 253, true);


--
-- Name: signature_requests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.signature_requests_id_seq', 1, false);


--
-- Name: system_settings_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.system_settings_id_seq', 9, true);


--
-- Name: tags_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.tags_id_seq', 448, true);


--
-- Name: talent_contact_inquiries_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.talent_contact_inquiries_id_seq', 1, false);


--
-- Name: talent_interests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.talent_interests_id_seq', 1, false);


--
-- Name: team_members_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.team_members_id_seq', 3, true);


--
-- Name: treatment_evaluations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.treatment_evaluations_id_seq', 1, false);


--
-- Name: treatment_feedback_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.treatment_feedback_id_seq', 1, false);


--
-- Name: treatments_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.treatments_id_seq', 1, false);


--
-- Name: user_availability_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.user_availability_id_seq', 1, false);


--
-- Name: user_integrations_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.user_integrations_id_seq', 1, false);


--
-- Name: user_profiles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.user_profiles_id_seq', 1, false);


--
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.users_id_seq', 159, true);


--
-- Name: workflow_phases_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.workflow_phases_id_seq', 1, false);


--
-- Name: admin_action_logs admin_action_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.admin_action_logs
    ADD CONSTRAINT admin_action_logs_pkey PRIMARY KEY (id);


--
-- Name: ai_extraction_analytics ai_extraction_analytics_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.ai_extraction_analytics
    ADD CONSTRAINT ai_extraction_analytics_pkey PRIMARY KEY (id);


--
-- Name: ai_matching_configurations ai_matching_configurations_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.ai_matching_configurations
    ADD CONSTRAINT ai_matching_configurations_pkey PRIMARY KEY (id);


--
-- Name: ai_matching_results ai_matching_results_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.ai_matching_results
    ADD CONSTRAINT ai_matching_results_pkey PRIMARY KEY (id);


--
-- Name: analytics_dashboard_widgets analytics_dashboard_widgets_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.analytics_dashboard_widgets
    ADD CONSTRAINT analytics_dashboard_widgets_pkey PRIMARY KEY (id);


--
-- Name: availability_check_analytics availability_check_analytics_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.availability_check_analytics
    ADD CONSTRAINT availability_check_analytics_pkey PRIMARY KEY (id);


--
-- Name: availability_check_config availability_check_config_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.availability_check_config
    ADD CONSTRAINT availability_check_config_pkey PRIMARY KEY (id);


--
-- Name: availability_checks availability_checks_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.availability_checks
    ADD CONSTRAINT availability_checks_pkey PRIMARY KEY (id);


--
-- Name: availability_email_templates availability_email_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.availability_email_templates
    ADD CONSTRAINT availability_email_templates_pkey PRIMARY KEY (id);


--
-- Name: availability_email_templates availability_email_templates_template_key_key; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.availability_email_templates
    ADD CONSTRAINT availability_email_templates_template_key_key UNIQUE (template_key);


--
-- Name: client_profiles client_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.client_profiles
    ADD CONSTRAINT client_profiles_pkey PRIMARY KEY (id);


--
-- Name: client_selections client_selections_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.client_selections
    ADD CONSTRAINT client_selections_pkey PRIMARY KEY (id);


--
-- Name: companies companies_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.companies
    ADD CONSTRAINT companies_pkey PRIMARY KEY (id);


--
-- Name: company_members company_members_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.company_members
    ADD CONSTRAINT company_members_pkey PRIMARY KEY (id);


--
-- Name: creative_availability_checks creative_availability_checks_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creative_availability_checks
    ADD CONSTRAINT creative_availability_checks_pkey PRIMARY KEY (id);


--
-- Name: creator_analytics_history creator_analytics_history_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_analytics_history
    ADD CONSTRAINT creator_analytics_history_pkey PRIMARY KEY (id);


--
-- Name: creator_basic_info creator_basic_info_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_basic_info
    ADD CONSTRAINT creator_basic_info_pkey PRIMARY KEY (id);


--
-- Name: creator_career_focus creator_career_focus_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_career_focus
    ADD CONSTRAINT creator_career_focus_pkey PRIMARY KEY (id);


--
-- Name: creator_content_packages creator_content_packages_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_content_packages
    ADD CONSTRAINT creator_content_packages_pkey PRIMARY KEY (id);


--
-- Name: creator_creative_styles creator_creative_styles_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_creative_styles
    ADD CONSTRAINT creator_creative_styles_pkey PRIMARY KEY (id);


--
-- Name: creator_open_ended_responses creator_open_ended_responses_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_open_ended_responses
    ADD CONSTRAINT creator_open_ended_responses_pkey PRIMARY KEY (id);


--
-- Name: creator_performance_benchmarks creator_performance_benchmarks_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_performance_benchmarks
    ADD CONSTRAINT creator_performance_benchmarks_pkey PRIMARY KEY (id);


--
-- Name: creator_portfolio_items creator_portfolio_items_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_portfolio_items
    ADD CONSTRAINT creator_portfolio_items_pkey PRIMARY KEY (id);


--
-- Name: creator_professional_links creator_professional_links_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_professional_links
    ADD CONSTRAINT creator_professional_links_pkey PRIMARY KEY (id);


--
-- Name: creator_profiles creator_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_profiles
    ADD CONSTRAINT creator_profiles_pkey PRIMARY KEY (id);


--
-- Name: creator_profiles creator_profiles_user_id_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_profiles
    ADD CONSTRAINT creator_profiles_user_id_unique UNIQUE (user_id);


--
-- Name: creator_project_matches creator_project_matches_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_project_matches
    ADD CONSTRAINT creator_project_matches_pkey PRIMARY KEY (id);


--
-- Name: creator_project_preferences creator_project_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_project_preferences
    ADD CONSTRAINT creator_project_preferences_pkey PRIMARY KEY (id);


--
-- Name: creator_questionnaires creator_questionnaires_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_questionnaires
    ADD CONSTRAINT creator_questionnaires_pkey PRIMARY KEY (id);


--
-- Name: creator_revenue_analytics creator_revenue_analytics_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_revenue_analytics
    ADD CONSTRAINT creator_revenue_analytics_pkey PRIMARY KEY (id);


--
-- Name: creator_social_accounts creator_social_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_social_accounts
    ADD CONSTRAINT creator_social_accounts_pkey PRIMARY KEY (id);


--
-- Name: creator_tags creator_tags_creator_id_tag_id_key; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_tags
    ADD CONSTRAINT creator_tags_creator_id_tag_id_key UNIQUE (creator_id, tag_id);


--
-- Name: creator_tags creator_tags_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_tags
    ADD CONSTRAINT creator_tags_pkey PRIMARY KEY (id);


--
-- Name: creator_working_styles creator_working_styles_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_working_styles
    ADD CONSTRAINT creator_working_styles_pkey PRIMARY KEY (id);


--
-- Name: curation_metrics curation_metrics_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.curation_metrics
    ADD CONSTRAINT curation_metrics_pkey PRIMARY KEY (id);


--
-- Name: curation_metrics curation_metrics_project_id_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.curation_metrics
    ADD CONSTRAINT curation_metrics_project_id_unique UNIQUE (project_id);


--
-- Name: curation_notes curation_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.curation_notes
    ADD CONSTRAINT curation_notes_pkey PRIMARY KEY (id);


--
-- Name: director_availability director_availability_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_availability
    ADD CONSTRAINT director_availability_pkey PRIMARY KEY (id);


--
-- Name: director_basic_info director_basic_info_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_basic_info
    ADD CONSTRAINT director_basic_info_pkey PRIMARY KEY (id);


--
-- Name: director_career_focus director_career_focus_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_career_focus
    ADD CONSTRAINT director_career_focus_pkey PRIMARY KEY (id);


--
-- Name: director_creative_styles director_creative_styles_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_creative_styles
    ADD CONSTRAINT director_creative_styles_pkey PRIMARY KEY (id);


--
-- Name: director_curation_status director_curation_status_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_curation_status
    ADD CONSTRAINT director_curation_status_pkey PRIMARY KEY (id);


--
-- Name: director_music_analysis director_music_analysis_director_id_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_music_analysis
    ADD CONSTRAINT director_music_analysis_director_id_unique UNIQUE (director_id);


--
-- Name: director_music_analysis director_music_analysis_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_music_analysis
    ADD CONSTRAINT director_music_analysis_pkey PRIMARY KEY (id);


--
-- Name: director_music_preferences director_music_preferences_director_id_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_music_preferences
    ADD CONSTRAINT director_music_preferences_director_id_unique UNIQUE (director_id);


--
-- Name: director_music_preferences director_music_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_music_preferences
    ADD CONSTRAINT director_music_preferences_pkey PRIMARY KEY (id);


--
-- Name: director_open_ended_responses director_open_ended_responses_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_open_ended_responses
    ADD CONSTRAINT director_open_ended_responses_pkey PRIMARY KEY (id);


--
-- Name: director_profiles director_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_profiles
    ADD CONSTRAINT director_profiles_pkey PRIMARY KEY (id);


--
-- Name: director_project_interests director_project_interests_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_project_interests
    ADD CONSTRAINT director_project_interests_pkey PRIMARY KEY (id);


--
-- Name: director_project_matches director_project_matches_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_project_matches
    ADD CONSTRAINT director_project_matches_pkey PRIMARY KEY (id);


--
-- Name: director_project_preferences director_project_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_project_preferences
    ADD CONSTRAINT director_project_preferences_pkey PRIMARY KEY (id);


--
-- Name: director_questionnaires director_questionnaires_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_questionnaires
    ADD CONSTRAINT director_questionnaires_pkey PRIMARY KEY (id);


--
-- Name: director_tags director_tags_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_tags
    ADD CONSTRAINT director_tags_pkey PRIMARY KEY (id);


--
-- Name: director_unavailable_dates director_unavailable_dates_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_unavailable_dates
    ADD CONSTRAINT director_unavailable_dates_pkey PRIMARY KEY (id);


--
-- Name: director_working_styles director_working_styles_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_working_styles
    ADD CONSTRAINT director_working_styles_pkey PRIMARY KEY (id);


--
-- Name: editor_basic_info editor_basic_info_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_basic_info
    ADD CONSTRAINT editor_basic_info_pkey PRIMARY KEY (id);


--
-- Name: editor_creative_styles editor_creative_styles_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_creative_styles
    ADD CONSTRAINT editor_creative_styles_pkey PRIMARY KEY (id);


--
-- Name: editor_portfolio_items editor_portfolio_items_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_portfolio_items
    ADD CONSTRAINT editor_portfolio_items_pkey PRIMARY KEY (id);


--
-- Name: editor_profiles editor_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_profiles
    ADD CONSTRAINT editor_profiles_pkey PRIMARY KEY (id);


--
-- Name: editor_profiles editor_profiles_user_id_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_profiles
    ADD CONSTRAINT editor_profiles_user_id_unique UNIQUE (user_id);


--
-- Name: editor_project_matches editor_project_matches_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_project_matches
    ADD CONSTRAINT editor_project_matches_pkey PRIMARY KEY (id);


--
-- Name: editor_questionnaires editor_questionnaires_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_questionnaires
    ADD CONSTRAINT editor_questionnaires_pkey PRIMARY KEY (id);


--
-- Name: editor_tags editor_tags_editor_id_tag_id_key; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_tags
    ADD CONSTRAINT editor_tags_editor_id_tag_id_key UNIQUE (editor_id, tag_id);


--
-- Name: editor_tags editor_tags_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_tags
    ADD CONSTRAINT editor_tags_pkey PRIMARY KEY (id);


--
-- Name: editor_unavailable_dates editor_unavailable_dates_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_unavailable_dates
    ADD CONSTRAINT editor_unavailable_dates_pkey PRIMARY KEY (id);


--
-- Name: feature_flags feature_flags_name_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.feature_flags
    ADD CONSTRAINT feature_flags_name_unique UNIQUE (name);


--
-- Name: feature_flags feature_flags_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.feature_flags
    ADD CONSTRAINT feature_flags_pkey PRIMARY KEY (id);


--
-- Name: matching_analytics matching_analytics_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.matching_analytics
    ADD CONSTRAINT matching_analytics_pkey PRIMARY KEY (id);


--
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);


--
-- Name: music_compatibility_scores music_compatibility_scores_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.music_compatibility_scores
    ADD CONSTRAINT music_compatibility_scores_pkey PRIMARY KEY (id);


--
-- Name: notification_history notification_history_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_history
    ADD CONSTRAINT notification_history_pkey PRIMARY KEY (id);


--
-- Name: notification_preferences notification_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_pkey PRIMARY KEY (id);


--
-- Name: notification_preferences notification_preferences_user_id_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_user_id_unique UNIQUE (user_id);


--
-- Name: notification_queue notification_queue_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_queue
    ADD CONSTRAINT notification_queue_pkey PRIMARY KEY (id);


--
-- Name: notification_templates notification_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_templates
    ADD CONSTRAINT notification_templates_pkey PRIMARY KEY (id);


--
-- Name: notification_templates notification_templates_template_key_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_templates
    ADD CONSTRAINT notification_templates_template_key_unique UNIQUE (template_key);


--
-- Name: onesignal_players onesignal_players_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.onesignal_players
    ADD CONSTRAINT onesignal_players_pkey PRIMARY KEY (id);


--
-- Name: onesignal_players onesignal_players_player_id_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.onesignal_players
    ADD CONSTRAINT onesignal_players_player_id_unique UNIQUE (player_id);


--
-- Name: package_analytics package_analytics_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.package_analytics
    ADD CONSTRAINT package_analytics_pkey PRIMARY KEY (id);


--
-- Name: password_reset_tokens password_reset_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.password_reset_tokens
    ADD CONSTRAINT password_reset_tokens_pkey PRIMARY KEY (id);


--
-- Name: password_reset_tokens password_reset_tokens_token_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.password_reset_tokens
    ADD CONSTRAINT password_reset_tokens_token_unique UNIQUE (token);


--
-- Name: performance_cache performance_cache_cache_key_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.performance_cache
    ADD CONSTRAINT performance_cache_cache_key_unique UNIQUE (cache_key);


--
-- Name: performance_cache performance_cache_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.performance_cache
    ADD CONSTRAINT performance_cache_pkey PRIMARY KEY (id);


--
-- Name: photographer_creative_styles photographer_creative_styles_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_creative_styles
    ADD CONSTRAINT photographer_creative_styles_pkey PRIMARY KEY (id);


--
-- Name: photographer_portfolio_items photographer_portfolio_items_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_portfolio_items
    ADD CONSTRAINT photographer_portfolio_items_pkey PRIMARY KEY (id);


--
-- Name: photographer_profiles photographer_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_profiles
    ADD CONSTRAINT photographer_profiles_pkey PRIMARY KEY (id);


--
-- Name: photographer_profiles photographer_profiles_user_id_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_profiles
    ADD CONSTRAINT photographer_profiles_user_id_unique UNIQUE (user_id);


--
-- Name: photographer_project_matches photographer_project_matches_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_project_matches
    ADD CONSTRAINT photographer_project_matches_pkey PRIMARY KEY (id);


--
-- Name: photographer_questionnaire_responses photographer_questionnaire_responses_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_questionnaire_responses
    ADD CONSTRAINT photographer_questionnaire_responses_pkey PRIMARY KEY (id);


--
-- Name: photographer_questionnaires photographer_questionnaires_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_questionnaires
    ADD CONSTRAINT photographer_questionnaires_pkey PRIMARY KEY (id);


--
-- Name: photographer_tags photographer_tags_photographer_id_tag_id_key; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_tags
    ADD CONSTRAINT photographer_tags_photographer_id_tag_id_key UNIQUE (photographer_id, tag_id);


--
-- Name: photographer_tags photographer_tags_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_tags
    ADD CONSTRAINT photographer_tags_pkey PRIMARY KEY (id);


--
-- Name: photographer_unavailable_dates photographer_unavailable_dates_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_unavailable_dates
    ADD CONSTRAINT photographer_unavailable_dates_pkey PRIMARY KEY (id);


--
-- Name: portfolio_items portfolio_items_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.portfolio_items
    ADD CONSTRAINT portfolio_items_pkey PRIMARY KEY (id);


--
-- Name: process_metrics process_metrics_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.process_metrics
    ADD CONSTRAINT process_metrics_pkey PRIMARY KEY (id);


--
-- Name: process_notifications process_notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.process_notifications
    ADD CONSTRAINT process_notifications_pkey PRIMARY KEY (id);


--
-- Name: project_documents project_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_documents
    ADD CONSTRAINT project_documents_pkey PRIMARY KEY (id);


--
-- Name: project_metrics project_metrics_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_metrics
    ADD CONSTRAINT project_metrics_pkey PRIMARY KEY (id);


--
-- Name: project_music_references project_music_references_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_music_references
    ADD CONSTRAINT project_music_references_pkey PRIMARY KEY (id);


--
-- Name: project_music_references project_music_references_project_id_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_music_references
    ADD CONSTRAINT project_music_references_project_id_unique UNIQUE (project_id);


--
-- Name: project_role_requirements project_role_requirements_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_role_requirements
    ADD CONSTRAINT project_role_requirements_pkey PRIMARY KEY (id);


--
-- Name: project_tags project_tags_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_tags
    ADD CONSTRAINT project_tags_pkey PRIMARY KEY (id);


--
-- Name: projects projects_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_pkey PRIMARY KEY (id);


--
-- Name: provider_users provider_users_email_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.provider_users
    ADD CONSTRAINT provider_users_email_unique UNIQUE (email);


--
-- Name: provider_users provider_users_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.provider_users
    ADD CONSTRAINT provider_users_pkey PRIMARY KEY (id);


--
-- Name: reel_feedback reel_feedback_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.reel_feedback
    ADD CONSTRAINT reel_feedback_pkey PRIMARY KEY (id);


--
-- Name: replit_users replit_users_email_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.replit_users
    ADD CONSTRAINT replit_users_email_unique UNIQUE (email);


--
-- Name: replit_users replit_users_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.replit_users
    ADD CONSTRAINT replit_users_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (sid);


--
-- Name: shortlists shortlists_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.shortlists
    ADD CONSTRAINT shortlists_pkey PRIMARY KEY (id);


--
-- Name: signature_requests signature_requests_document_id_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.signature_requests
    ADD CONSTRAINT signature_requests_document_id_unique UNIQUE (document_id);


--
-- Name: signature_requests signature_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.signature_requests
    ADD CONSTRAINT signature_requests_pkey PRIMARY KEY (id);


--
-- Name: system_settings system_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.system_settings
    ADD CONSTRAINT system_settings_pkey PRIMARY KEY (id);


--
-- Name: tags tags_name_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.tags
    ADD CONSTRAINT tags_name_unique UNIQUE (name);


--
-- Name: tags tags_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.tags
    ADD CONSTRAINT tags_pkey PRIMARY KEY (id);


--
-- Name: talent_contact_inquiries talent_contact_inquiries_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.talent_contact_inquiries
    ADD CONSTRAINT talent_contact_inquiries_pkey PRIMARY KEY (id);


--
-- Name: talent_interests talent_interests_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.talent_interests
    ADD CONSTRAINT talent_interests_pkey PRIMARY KEY (id);


--
-- Name: team_members team_members_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.team_members
    ADD CONSTRAINT team_members_pkey PRIMARY KEY (id);


--
-- Name: treatment_evaluations treatment_evaluations_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.treatment_evaluations
    ADD CONSTRAINT treatment_evaluations_pkey PRIMARY KEY (id);


--
-- Name: treatment_feedback treatment_feedback_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.treatment_feedback
    ADD CONSTRAINT treatment_feedback_pkey PRIMARY KEY (id);


--
-- Name: treatments treatments_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.treatments
    ADD CONSTRAINT treatments_pkey PRIMARY KEY (id);


--
-- Name: user_availability user_availability_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.user_availability
    ADD CONSTRAINT user_availability_pkey PRIMARY KEY (id);


--
-- Name: user_availability user_availability_user_id_role_key; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.user_availability
    ADD CONSTRAINT user_availability_user_id_role_key UNIQUE (user_id, role);


--
-- Name: user_integrations user_integrations_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.user_integrations
    ADD CONSTRAINT user_integrations_pkey PRIMARY KEY (id);


--
-- Name: user_integrations user_integrations_user_id_role_key; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.user_integrations
    ADD CONSTRAINT user_integrations_user_id_role_key UNIQUE (user_id, role);


--
-- Name: user_profiles user_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.user_profiles
    ADD CONSTRAINT user_profiles_pkey PRIMARY KEY (id);


--
-- Name: user_profiles user_profiles_user_id_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.user_profiles
    ADD CONSTRAINT user_profiles_user_id_unique UNIQUE (user_id);


--
-- Name: users users_email_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_unique UNIQUE (email);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: users users_url_slug_unique; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_url_slug_unique UNIQUE (url_slug);


--
-- Name: workflow_phases workflow_phases_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.workflow_phases
    ADD CONSTRAINT workflow_phases_pkey PRIMARY KEY (id);


--
-- Name: IDX_session_expire; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX "IDX_session_expire" ON public.sessions USING btree (expire);


--
-- Name: editor_tags_editor_id_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX editor_tags_editor_id_idx ON public.editor_tags USING btree (editor_id);


--
-- Name: editor_tags_tag_id_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX editor_tags_tag_id_idx ON public.editor_tags USING btree (tag_id);


--
-- Name: editor_tags_unique; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE UNIQUE INDEX editor_tags_unique ON public.editor_tags USING btree (editor_id, tag_id);


--
-- Name: idx_admin_logs_action; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_admin_logs_action ON public.admin_action_logs USING btree (action);


--
-- Name: idx_admin_logs_created; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_admin_logs_created ON public.admin_action_logs USING btree (created_at);


--
-- Name: idx_admin_logs_project; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_admin_logs_project ON public.admin_action_logs USING btree (project_id);


--
-- Name: idx_admin_logs_user; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_admin_logs_user ON public.admin_action_logs USING btree (user_id);


--
-- Name: idx_ai_matching_project_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_ai_matching_project_id ON public.ai_matching_configurations USING btree (project_id);


--
-- Name: idx_ai_matching_results_configuration; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_ai_matching_results_configuration ON public.ai_matching_results USING btree (configuration_id);


--
-- Name: idx_ai_matching_results_match_score; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_ai_matching_results_match_score ON public.ai_matching_results USING btree (match_score);


--
-- Name: idx_ai_matching_results_project_director; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_ai_matching_results_project_director ON public.ai_matching_results USING btree (project_id, director_id);


--
-- Name: idx_ai_matching_status; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_ai_matching_status ON public.ai_matching_configurations USING btree (status);


--
-- Name: idx_analytics_period; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_analytics_period ON public.creator_analytics_history USING btree (period_type, record_date);


--
-- Name: idx_availability_analytics_project; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_availability_analytics_project ON public.availability_check_analytics USING btree (project_id);


--
-- Name: idx_availability_check_config_project_type; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_availability_check_config_project_type ON public.availability_check_config USING btree (project_type);


--
-- Name: idx_availability_email_templates_key; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_availability_email_templates_key ON public.availability_email_templates USING btree (template_key);


--
-- Name: idx_benchmark_performance; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_benchmark_performance ON public.creator_performance_benchmarks USING btree (creator_id, percentile_rank);


--
-- Name: idx_client_selections_phase; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_client_selections_phase ON public.client_selections USING btree (selection_phase);


--
-- Name: idx_client_selections_project_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_client_selections_project_id ON public.client_selections USING btree (project_id);


--
-- Name: idx_client_selections_talent_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_client_selections_talent_id ON public.client_selections USING btree (talent_id);


--
-- Name: idx_creative_availability_project_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_creative_availability_project_id ON public.creative_availability_checks USING btree (project_id);


--
-- Name: idx_creative_availability_status; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_creative_availability_status ON public.creative_availability_checks USING btree (status);


--
-- Name: idx_creative_availability_user_role; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_creative_availability_user_role ON public.creative_availability_checks USING btree (user_id, role);


--
-- Name: idx_creator_analytics_date; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_creator_analytics_date ON public.creator_analytics_history USING btree (creator_id, record_date);


--
-- Name: idx_creator_benchmarks; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_creator_benchmarks ON public.creator_performance_benchmarks USING btree (creator_id, category);


--
-- Name: idx_creator_dashboard_widgets; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_creator_dashboard_widgets ON public.analytics_dashboard_widgets USING btree (creator_id, "position");


--
-- Name: idx_creator_matches_status; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_creator_matches_status ON public.creator_project_matches USING btree (creator_id, match_status);


--
-- Name: idx_creator_package_analytics; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_creator_package_analytics ON public.package_analytics USING btree (creator_id, record_date);


--
-- Name: idx_creator_packages_active; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_creator_packages_active ON public.creator_content_packages USING btree (creator_id, is_active);


--
-- Name: idx_creator_platform_unique; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_creator_platform_unique ON public.creator_social_accounts USING btree (creator_id, platform);


--
-- Name: idx_creator_portfolio_featured; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_creator_portfolio_featured ON public.creator_portfolio_items USING btree (creator_id, is_featured);


--
-- Name: idx_creator_project_unique; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_creator_project_unique ON public.creator_project_matches USING btree (creator_id, project_id);


--
-- Name: idx_creator_revenue_date; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_creator_revenue_date ON public.creator_revenue_analytics USING btree (creator_id, record_date);


--
-- Name: idx_director_matches_status; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_director_matches_status ON public.director_project_matches USING btree (director_id, match_status);


--
-- Name: idx_director_project_matches_score; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_director_project_matches_score ON public.director_project_matches USING btree (project_id, match_score);


--
-- Name: idx_director_project_unique; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_director_project_unique ON public.director_project_matches USING btree (director_id, project_id);


--
-- Name: idx_editor_matches_status; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_editor_matches_status ON public.editor_project_matches USING btree (editor_id, match_status);


--
-- Name: idx_editor_portfolio_editor_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_editor_portfolio_editor_id ON public.editor_portfolio_items USING btree (editor_id);


--
-- Name: idx_editor_portfolio_featured; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_editor_portfolio_featured ON public.editor_portfolio_items USING btree (featured);


--
-- Name: idx_editor_profiles_available; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_editor_profiles_available ON public.editor_profiles USING btree (available_for_work);


--
-- Name: idx_editor_profiles_location; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_editor_profiles_location ON public.editor_profiles USING btree (location);


--
-- Name: idx_editor_profiles_user_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_editor_profiles_user_id ON public.editor_profiles USING btree (user_id);


--
-- Name: idx_editor_project_matches_score; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_editor_project_matches_score ON public.editor_project_matches USING btree (project_id, match_score);


--
-- Name: idx_editor_project_unique; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_editor_project_unique ON public.editor_project_matches USING btree (editor_id, project_id);


--
-- Name: idx_editor_tags_editor_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_editor_tags_editor_id ON public.editor_tags USING btree (editor_id);


--
-- Name: idx_editor_tags_tag_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_editor_tags_tag_id ON public.editor_tags USING btree (tag_id);


--
-- Name: idx_matches_approval_date; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_matches_approval_date ON public.creator_project_matches USING btree (approval_date);


--
-- Name: idx_matches_status; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_matches_status ON public.creator_project_matches USING btree (status);


--
-- Name: idx_matches_tier; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_matches_tier ON public.creator_project_matches USING btree (tier);


--
-- Name: idx_notification_history_category; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_notification_history_category ON public.notification_history USING btree (category);


--
-- Name: idx_notification_history_created_at; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_notification_history_created_at ON public.notification_history USING btree (created_at);


--
-- Name: idx_notification_history_user_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_notification_history_user_id ON public.notification_history USING btree (user_id);


--
-- Name: idx_notification_preferences_user_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_notification_preferences_user_id ON public.notification_preferences USING btree (user_id);


--
-- Name: idx_notification_queue_scheduled; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_notification_queue_scheduled ON public.notification_queue USING btree (scheduled_for);


--
-- Name: idx_notification_queue_scheduled_for; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_notification_queue_scheduled_for ON public.notification_queue USING btree (scheduled_for);


--
-- Name: idx_notification_queue_status; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_notification_queue_status ON public.notification_queue USING btree (status);


--
-- Name: idx_notification_queue_user_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_notification_queue_user_id ON public.notification_queue USING btree (user_id);


--
-- Name: idx_onesignal_players_active; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_onesignal_players_active ON public.onesignal_players USING btree (is_active);


--
-- Name: idx_onesignal_players_player_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_onesignal_players_player_id ON public.onesignal_players USING btree (player_id);


--
-- Name: idx_onesignal_players_user_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_onesignal_players_user_id ON public.onesignal_players USING btree (user_id);


--
-- Name: idx_package_analytics_date; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_package_analytics_date ON public.package_analytics USING btree (package_id, record_date);


--
-- Name: idx_package_analytics_performance; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_package_analytics_performance ON public.package_analytics USING btree (package_id, conversion_rate);


--
-- Name: idx_packages_featured; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_packages_featured ON public.creator_content_packages USING btree (is_featured, display_order);


--
-- Name: idx_photographer_matches_status; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_photographer_matches_status ON public.photographer_project_matches USING btree (photographer_id, match_status);


--
-- Name: idx_photographer_portfolio_featured; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_photographer_portfolio_featured ON public.photographer_portfolio_items USING btree (featured);


--
-- Name: idx_photographer_portfolio_photographer_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_photographer_portfolio_photographer_id ON public.photographer_portfolio_items USING btree (photographer_id);


--
-- Name: idx_photographer_profiles_available; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_photographer_profiles_available ON public.photographer_profiles USING btree (available_for_work);


--
-- Name: idx_photographer_profiles_location; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_photographer_profiles_location ON public.photographer_profiles USING btree (location);


--
-- Name: idx_photographer_profiles_user_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_photographer_profiles_user_id ON public.photographer_profiles USING btree (user_id);


--
-- Name: idx_photographer_project_matches_score; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_photographer_project_matches_score ON public.photographer_project_matches USING btree (project_id, match_score);


--
-- Name: idx_photographer_project_unique; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_photographer_project_unique ON public.photographer_project_matches USING btree (photographer_id, project_id);


--
-- Name: idx_photographer_tags_photographer_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_photographer_tags_photographer_id ON public.photographer_tags USING btree (photographer_id);


--
-- Name: idx_photographer_tags_tag_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_photographer_tags_tag_id ON public.photographer_tags USING btree (tag_id);


--
-- Name: idx_portfolio_category; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_portfolio_category ON public.creator_portfolio_items USING btree (creator_id, portfolio_category);


--
-- Name: idx_portfolio_performance; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_portfolio_performance ON public.creator_portfolio_items USING btree (creator_id, engagement_rate);


--
-- Name: idx_process_metrics_phase; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_process_metrics_phase ON public.process_metrics USING btree (phase);


--
-- Name: idx_process_metrics_project_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_process_metrics_project_id ON public.process_metrics USING btree (project_id);


--
-- Name: idx_process_notifications_project_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_process_notifications_project_id ON public.process_notifications USING btree (project_id);


--
-- Name: idx_process_notifications_recipient; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_process_notifications_recipient ON public.process_notifications USING btree (recipient_id);


--
-- Name: idx_process_notifications_status; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_process_notifications_status ON public.process_notifications USING btree (status);


--
-- Name: idx_process_notifications_type; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_process_notifications_type ON public.process_notifications USING btree (notification_type);


--
-- Name: idx_project_matches_score; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_project_matches_score ON public.creator_project_matches USING btree (project_id, match_score);


--
-- Name: idx_project_role_requirements_project_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_project_role_requirements_project_id ON public.project_role_requirements USING btree (project_id);


--
-- Name: idx_project_role_requirements_role; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_project_role_requirements_role ON public.project_role_requirements USING btree (role);


--
-- Name: idx_revenue_growth; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_revenue_growth ON public.creator_revenue_analytics USING btree (creator_id, revenue_growth_rate);


--
-- Name: idx_talent_interests_project_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_talent_interests_project_id ON public.talent_interests USING btree (project_id);


--
-- Name: idx_talent_interests_status; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_talent_interests_status ON public.talent_interests USING btree (interest_status, availability_status);


--
-- Name: idx_talent_interests_talent_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_talent_interests_talent_id ON public.talent_interests USING btree (talent_id);


--
-- Name: idx_user_availability_unique; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_user_availability_unique ON public.user_availability USING btree (user_id, role);


--
-- Name: idx_user_integrations_unique; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_user_integrations_unique ON public.user_integrations USING btree (user_id, role);


--
-- Name: idx_visible_widgets; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_visible_widgets ON public.analytics_dashboard_widgets USING btree (creator_id, is_visible);


--
-- Name: idx_workflow_phases_phase; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_workflow_phases_phase ON public.workflow_phases USING btree (phase);


--
-- Name: idx_workflow_phases_project_id; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_workflow_phases_project_id ON public.workflow_phases USING btree (project_id);


--
-- Name: idx_workflow_phases_status; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX idx_workflow_phases_status ON public.workflow_phases USING btree (status);


--
-- Name: photographer_tags_photographer_id_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX photographer_tags_photographer_id_idx ON public.photographer_tags USING btree (photographer_id);


--
-- Name: photographer_tags_tag_id_idx; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE INDEX photographer_tags_tag_id_idx ON public.photographer_tags USING btree (tag_id);


--
-- Name: photographer_tags_unique; Type: INDEX; Schema: public; Owner: neondb_owner
--

CREATE UNIQUE INDEX photographer_tags_unique ON public.photographer_tags USING btree (photographer_id, tag_id);


--
-- Name: admin_action_logs admin_action_logs_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.admin_action_logs
    ADD CONSTRAINT admin_action_logs_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: admin_action_logs admin_action_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.admin_action_logs
    ADD CONSTRAINT admin_action_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: ai_extraction_analytics ai_extraction_analytics_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.ai_extraction_analytics
    ADD CONSTRAINT ai_extraction_analytics_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: ai_matching_configurations ai_matching_configurations_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.ai_matching_configurations
    ADD CONSTRAINT ai_matching_configurations_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: ai_matching_configurations ai_matching_configurations_created_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.ai_matching_configurations
    ADD CONSTRAINT ai_matching_configurations_created_by_users_id_fk FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: ai_matching_configurations ai_matching_configurations_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.ai_matching_configurations
    ADD CONSTRAINT ai_matching_configurations_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: ai_matching_configurations ai_matching_configurations_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.ai_matching_configurations
    ADD CONSTRAINT ai_matching_configurations_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: ai_matching_results ai_matching_results_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.ai_matching_results
    ADD CONSTRAINT ai_matching_results_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: ai_matching_results ai_matching_results_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.ai_matching_results
    ADD CONSTRAINT ai_matching_results_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: analytics_dashboard_widgets analytics_dashboard_widgets_creator_id_creator_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.analytics_dashboard_widgets
    ADD CONSTRAINT analytics_dashboard_widgets_creator_id_creator_profiles_id_fk FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: analytics_dashboard_widgets analytics_dashboard_widgets_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.analytics_dashboard_widgets
    ADD CONSTRAINT analytics_dashboard_widgets_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: availability_check_analytics availability_check_analytics_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.availability_check_analytics
    ADD CONSTRAINT availability_check_analytics_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: availability_checks availability_checks_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.availability_checks
    ADD CONSTRAINT availability_checks_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: availability_checks availability_checks_director_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.availability_checks
    ADD CONSTRAINT availability_checks_director_id_fkey FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: availability_checks availability_checks_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.availability_checks
    ADD CONSTRAINT availability_checks_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: availability_checks availability_checks_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.availability_checks
    ADD CONSTRAINT availability_checks_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: client_profiles client_profiles_company_id_companies_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.client_profiles
    ADD CONSTRAINT client_profiles_company_id_companies_id_fk FOREIGN KEY (company_id) REFERENCES public.companies(id);


--
-- Name: client_profiles client_profiles_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.client_profiles
    ADD CONSTRAINT client_profiles_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: client_selections client_selections_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.client_selections
    ADD CONSTRAINT client_selections_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: client_selections client_selections_talent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.client_selections
    ADD CONSTRAINT client_selections_talent_id_fkey FOREIGN KEY (talent_id) REFERENCES public.users(id);


--
-- Name: companies companies_created_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.companies
    ADD CONSTRAINT companies_created_by_users_id_fk FOREIGN KEY (created_by) REFERENCES public.users(id);


--
-- Name: company_members company_members_company_id_companies_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.company_members
    ADD CONSTRAINT company_members_company_id_companies_id_fk FOREIGN KEY (company_id) REFERENCES public.companies(id);


--
-- Name: company_members company_members_invited_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.company_members
    ADD CONSTRAINT company_members_invited_by_users_id_fk FOREIGN KEY (invited_by) REFERENCES public.users(id);


--
-- Name: company_members company_members_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.company_members
    ADD CONSTRAINT company_members_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: creative_availability_checks creative_availability_checks_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creative_availability_checks
    ADD CONSTRAINT creative_availability_checks_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: creative_availability_checks creative_availability_checks_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creative_availability_checks
    ADD CONSTRAINT creative_availability_checks_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: creative_availability_checks creative_availability_checks_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creative_availability_checks
    ADD CONSTRAINT creative_availability_checks_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: creative_availability_checks creative_availability_checks_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creative_availability_checks
    ADD CONSTRAINT creative_availability_checks_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: creator_analytics_history creator_analytics_history_creator_id_creator_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_analytics_history
    ADD CONSTRAINT creator_analytics_history_creator_id_creator_profiles_id_fk FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: creator_analytics_history creator_analytics_history_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_analytics_history
    ADD CONSTRAINT creator_analytics_history_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: creator_basic_info creator_basic_info_creator_id_creator_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_basic_info
    ADD CONSTRAINT creator_basic_info_creator_id_creator_profiles_id_fk FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: creator_basic_info creator_basic_info_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_basic_info
    ADD CONSTRAINT creator_basic_info_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: creator_career_focus creator_career_focus_creator_id_creator_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_career_focus
    ADD CONSTRAINT creator_career_focus_creator_id_creator_profiles_id_fk FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: creator_career_focus creator_career_focus_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_career_focus
    ADD CONSTRAINT creator_career_focus_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: creator_content_packages creator_content_packages_creator_id_creator_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_content_packages
    ADD CONSTRAINT creator_content_packages_creator_id_creator_profiles_id_fk FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: creator_content_packages creator_content_packages_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_content_packages
    ADD CONSTRAINT creator_content_packages_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: creator_creative_styles creator_creative_styles_creator_id_creator_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_creative_styles
    ADD CONSTRAINT creator_creative_styles_creator_id_creator_profiles_id_fk FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: creator_creative_styles creator_creative_styles_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_creative_styles
    ADD CONSTRAINT creator_creative_styles_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: creator_open_ended_responses creator_open_ended_responses_creator_id_creator_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_open_ended_responses
    ADD CONSTRAINT creator_open_ended_responses_creator_id_creator_profiles_id_fk FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: creator_open_ended_responses creator_open_ended_responses_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_open_ended_responses
    ADD CONSTRAINT creator_open_ended_responses_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: creator_performance_benchmarks creator_performance_benchmarks_creator_id_creator_profiles_id_f; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_performance_benchmarks
    ADD CONSTRAINT creator_performance_benchmarks_creator_id_creator_profiles_id_f FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: creator_performance_benchmarks creator_performance_benchmarks_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_performance_benchmarks
    ADD CONSTRAINT creator_performance_benchmarks_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: creator_portfolio_items creator_portfolio_items_creator_id_creator_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_portfolio_items
    ADD CONSTRAINT creator_portfolio_items_creator_id_creator_profiles_id_fk FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: creator_portfolio_items creator_portfolio_items_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_portfolio_items
    ADD CONSTRAINT creator_portfolio_items_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: creator_professional_links creator_professional_links_creator_id_creator_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_professional_links
    ADD CONSTRAINT creator_professional_links_creator_id_creator_profiles_id_fk FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: creator_professional_links creator_professional_links_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_professional_links
    ADD CONSTRAINT creator_professional_links_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: creator_profiles creator_profiles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_profiles
    ADD CONSTRAINT creator_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: creator_profiles creator_profiles_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_profiles
    ADD CONSTRAINT creator_profiles_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: creator_project_matches creator_project_matches_creator_id_creator_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_project_matches
    ADD CONSTRAINT creator_project_matches_creator_id_creator_profiles_id_fk FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: creator_project_matches creator_project_matches_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_project_matches
    ADD CONSTRAINT creator_project_matches_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: creator_project_matches creator_project_matches_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_project_matches
    ADD CONSTRAINT creator_project_matches_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: creator_project_matches creator_project_matches_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_project_matches
    ADD CONSTRAINT creator_project_matches_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: creator_project_preferences creator_project_preferences_creator_id_creator_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_project_preferences
    ADD CONSTRAINT creator_project_preferences_creator_id_creator_profiles_id_fk FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: creator_project_preferences creator_project_preferences_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_project_preferences
    ADD CONSTRAINT creator_project_preferences_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: creator_questionnaires creator_questionnaires_creator_id_creator_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_questionnaires
    ADD CONSTRAINT creator_questionnaires_creator_id_creator_profiles_id_fk FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: creator_questionnaires creator_questionnaires_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_questionnaires
    ADD CONSTRAINT creator_questionnaires_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: creator_revenue_analytics creator_revenue_analytics_creator_id_creator_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_revenue_analytics
    ADD CONSTRAINT creator_revenue_analytics_creator_id_creator_profiles_id_fk FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: creator_revenue_analytics creator_revenue_analytics_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_revenue_analytics
    ADD CONSTRAINT creator_revenue_analytics_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: creator_social_accounts creator_social_accounts_creator_id_creator_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_social_accounts
    ADD CONSTRAINT creator_social_accounts_creator_id_creator_profiles_id_fk FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: creator_social_accounts creator_social_accounts_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_social_accounts
    ADD CONSTRAINT creator_social_accounts_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: creator_tags creator_tags_creator_id_creator_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_tags
    ADD CONSTRAINT creator_tags_creator_id_creator_profiles_id_fk FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: creator_tags creator_tags_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_tags
    ADD CONSTRAINT creator_tags_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: creator_tags creator_tags_tag_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_tags
    ADD CONSTRAINT creator_tags_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES public.tags(id);


--
-- Name: creator_tags creator_tags_tag_id_tags_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_tags
    ADD CONSTRAINT creator_tags_tag_id_tags_id_fk FOREIGN KEY (tag_id) REFERENCES public.tags(id);


--
-- Name: creator_working_styles creator_working_styles_creator_id_creator_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_working_styles
    ADD CONSTRAINT creator_working_styles_creator_id_creator_profiles_id_fk FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: creator_working_styles creator_working_styles_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.creator_working_styles
    ADD CONSTRAINT creator_working_styles_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id);


--
-- Name: curation_metrics curation_metrics_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.curation_metrics
    ADD CONSTRAINT curation_metrics_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: curation_notes curation_notes_curator_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.curation_notes
    ADD CONSTRAINT curation_notes_curator_id_users_id_fk FOREIGN KEY (curator_id) REFERENCES public.users(id);


--
-- Name: curation_notes curation_notes_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.curation_notes
    ADD CONSTRAINT curation_notes_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: curation_notes curation_notes_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.curation_notes
    ADD CONSTRAINT curation_notes_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: director_availability director_availability_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_availability
    ADD CONSTRAINT director_availability_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: director_availability director_availability_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_availability
    ADD CONSTRAINT director_availability_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: director_basic_info director_basic_info_director_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_basic_info
    ADD CONSTRAINT director_basic_info_director_id_fkey FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: director_career_focus director_career_focus_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_career_focus
    ADD CONSTRAINT director_career_focus_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: director_creative_styles director_creative_styles_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_creative_styles
    ADD CONSTRAINT director_creative_styles_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: director_curation_status director_curation_status_curator_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_curation_status
    ADD CONSTRAINT director_curation_status_curator_id_users_id_fk FOREIGN KEY (curator_id) REFERENCES public.users(id);


--
-- Name: director_curation_status director_curation_status_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_curation_status
    ADD CONSTRAINT director_curation_status_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: director_curation_status director_curation_status_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_curation_status
    ADD CONSTRAINT director_curation_status_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: director_music_analysis director_music_analysis_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_music_analysis
    ADD CONSTRAINT director_music_analysis_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: director_music_preferences director_music_preferences_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_music_preferences
    ADD CONSTRAINT director_music_preferences_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: director_open_ended_responses director_open_ended_responses_director_id_director_profiles_id_; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_open_ended_responses
    ADD CONSTRAINT director_open_ended_responses_director_id_director_profiles_id_ FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: director_profiles director_profiles_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_profiles
    ADD CONSTRAINT director_profiles_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: director_project_interests director_project_interests_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_project_interests
    ADD CONSTRAINT director_project_interests_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: director_project_interests director_project_interests_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_project_interests
    ADD CONSTRAINT director_project_interests_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: director_project_matches director_project_matches_director_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_project_matches
    ADD CONSTRAINT director_project_matches_director_id_fkey FOREIGN KEY (director_id) REFERENCES public.director_profiles(id) ON DELETE CASCADE;


--
-- Name: director_project_matches director_project_matches_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_project_matches
    ADD CONSTRAINT director_project_matches_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: director_project_preferences director_project_preferences_director_id_director_profiles_id_f; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_project_preferences
    ADD CONSTRAINT director_project_preferences_director_id_director_profiles_id_f FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: director_questionnaires director_questionnaires_basic_info_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_questionnaires
    ADD CONSTRAINT director_questionnaires_basic_info_id_fkey FOREIGN KEY (basic_info_id) REFERENCES public.director_basic_info(id);


--
-- Name: director_questionnaires director_questionnaires_career_focus_id_director_career_focus_i; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_questionnaires
    ADD CONSTRAINT director_questionnaires_career_focus_id_director_career_focus_i FOREIGN KEY (career_focus_id) REFERENCES public.director_career_focus(id);


--
-- Name: director_questionnaires director_questionnaires_creative_style_id_director_creative_sty; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_questionnaires
    ADD CONSTRAINT director_questionnaires_creative_style_id_director_creative_sty FOREIGN KEY (creative_style_id) REFERENCES public.director_creative_styles(id);


--
-- Name: director_questionnaires director_questionnaires_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_questionnaires
    ADD CONSTRAINT director_questionnaires_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: director_questionnaires director_questionnaires_open_ended_response_id_director_open_en; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_questionnaires
    ADD CONSTRAINT director_questionnaires_open_ended_response_id_director_open_en FOREIGN KEY (open_ended_response_id) REFERENCES public.director_open_ended_responses(id);


--
-- Name: director_questionnaires director_questionnaires_project_preference_id_director_project_; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_questionnaires
    ADD CONSTRAINT director_questionnaires_project_preference_id_director_project_ FOREIGN KEY (project_preference_id) REFERENCES public.director_project_preferences(id);


--
-- Name: director_questionnaires director_questionnaires_working_style_id_director_working_style; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_questionnaires
    ADD CONSTRAINT director_questionnaires_working_style_id_director_working_style FOREIGN KEY (working_style_id) REFERENCES public.director_working_styles(id);


--
-- Name: director_tags director_tags_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_tags
    ADD CONSTRAINT director_tags_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: director_tags director_tags_tag_id_tags_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_tags
    ADD CONSTRAINT director_tags_tag_id_tags_id_fk FOREIGN KEY (tag_id) REFERENCES public.tags(id);


--
-- Name: director_unavailable_dates director_unavailable_dates_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_unavailable_dates
    ADD CONSTRAINT director_unavailable_dates_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: director_working_styles director_working_styles_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_working_styles
    ADD CONSTRAINT director_working_styles_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: editor_basic_info editor_basic_info_editor_id_editor_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_basic_info
    ADD CONSTRAINT editor_basic_info_editor_id_editor_profiles_id_fk FOREIGN KEY (editor_id) REFERENCES public.editor_profiles(id);


--
-- Name: editor_basic_info editor_basic_info_editor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_basic_info
    ADD CONSTRAINT editor_basic_info_editor_id_fkey FOREIGN KEY (editor_id) REFERENCES public.editor_profiles(id);


--
-- Name: editor_creative_styles editor_creative_styles_editor_id_editor_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_creative_styles
    ADD CONSTRAINT editor_creative_styles_editor_id_editor_profiles_id_fk FOREIGN KEY (editor_id) REFERENCES public.editor_profiles(id);


--
-- Name: editor_creative_styles editor_creative_styles_editor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_creative_styles
    ADD CONSTRAINT editor_creative_styles_editor_id_fkey FOREIGN KEY (editor_id) REFERENCES public.editor_profiles(id);


--
-- Name: editor_portfolio_items editor_portfolio_items_editor_id_editor_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_portfolio_items
    ADD CONSTRAINT editor_portfolio_items_editor_id_editor_profiles_id_fk FOREIGN KEY (editor_id) REFERENCES public.editor_profiles(id);


--
-- Name: editor_portfolio_items editor_portfolio_items_editor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_portfolio_items
    ADD CONSTRAINT editor_portfolio_items_editor_id_fkey FOREIGN KEY (editor_id) REFERENCES public.editor_profiles(id) ON DELETE CASCADE;


--
-- Name: editor_profiles editor_profiles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_profiles
    ADD CONSTRAINT editor_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: editor_profiles editor_profiles_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_profiles
    ADD CONSTRAINT editor_profiles_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: editor_project_matches editor_project_matches_editor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_project_matches
    ADD CONSTRAINT editor_project_matches_editor_id_fkey FOREIGN KEY (editor_id) REFERENCES public.editor_profiles(id) ON DELETE CASCADE;


--
-- Name: editor_project_matches editor_project_matches_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_project_matches
    ADD CONSTRAINT editor_project_matches_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: editor_questionnaires editor_questionnaires_editor_id_editor_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_questionnaires
    ADD CONSTRAINT editor_questionnaires_editor_id_editor_profiles_id_fk FOREIGN KEY (editor_id) REFERENCES public.editor_profiles(id);


--
-- Name: editor_questionnaires editor_questionnaires_editor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_questionnaires
    ADD CONSTRAINT editor_questionnaires_editor_id_fkey FOREIGN KEY (editor_id) REFERENCES public.editor_profiles(id);


--
-- Name: editor_tags editor_tags_editor_id_editor_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_tags
    ADD CONSTRAINT editor_tags_editor_id_editor_profiles_id_fk FOREIGN KEY (editor_id) REFERENCES public.editor_profiles(id);


--
-- Name: editor_tags editor_tags_editor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_tags
    ADD CONSTRAINT editor_tags_editor_id_fkey FOREIGN KEY (editor_id) REFERENCES public.editor_profiles(id) ON DELETE CASCADE;


--
-- Name: editor_tags editor_tags_tag_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_tags
    ADD CONSTRAINT editor_tags_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES public.tags(id) ON DELETE CASCADE;


--
-- Name: editor_tags editor_tags_tag_id_tags_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_tags
    ADD CONSTRAINT editor_tags_tag_id_tags_id_fk FOREIGN KEY (tag_id) REFERENCES public.tags(id);


--
-- Name: editor_unavailable_dates editor_unavailable_dates_editor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.editor_unavailable_dates
    ADD CONSTRAINT editor_unavailable_dates_editor_id_fkey FOREIGN KEY (editor_id) REFERENCES public.editor_profiles(id) ON DELETE CASCADE;


--
-- Name: matching_analytics matching_analytics_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.matching_analytics
    ADD CONSTRAINT matching_analytics_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: matching_analytics matching_analytics_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.matching_analytics
    ADD CONSTRAINT matching_analytics_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: messages messages_from_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_from_user_id_users_id_fk FOREIGN KEY (from_user_id) REFERENCES public.users(id);


--
-- Name: messages messages_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: messages messages_to_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_to_user_id_users_id_fk FOREIGN KEY (to_user_id) REFERENCES public.users(id);


--
-- Name: music_compatibility_scores music_compatibility_scores_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.music_compatibility_scores
    ADD CONSTRAINT music_compatibility_scores_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: music_compatibility_scores music_compatibility_scores_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.music_compatibility_scores
    ADD CONSTRAINT music_compatibility_scores_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: notification_history notification_history_queue_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_history
    ADD CONSTRAINT notification_history_queue_id_fkey FOREIGN KEY (queue_id) REFERENCES public.notification_queue(id);


--
-- Name: notification_history notification_history_queue_id_notification_queue_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_history
    ADD CONSTRAINT notification_history_queue_id_notification_queue_id_fk FOREIGN KEY (queue_id) REFERENCES public.notification_queue(id);


--
-- Name: notification_history notification_history_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_history
    ADD CONSTRAINT notification_history_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: notification_history notification_history_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_history
    ADD CONSTRAINT notification_history_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: notification_preferences notification_preferences_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: notification_preferences notification_preferences_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: notification_queue notification_queue_template_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_queue
    ADD CONSTRAINT notification_queue_template_id_fkey FOREIGN KEY (template_id) REFERENCES public.notification_templates(id);


--
-- Name: notification_queue notification_queue_template_id_notification_templates_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_queue
    ADD CONSTRAINT notification_queue_template_id_notification_templates_id_fk FOREIGN KEY (template_id) REFERENCES public.notification_templates(id);


--
-- Name: notification_queue notification_queue_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_queue
    ADD CONSTRAINT notification_queue_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: notification_queue notification_queue_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.notification_queue
    ADD CONSTRAINT notification_queue_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: onesignal_players onesignal_players_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.onesignal_players
    ADD CONSTRAINT onesignal_players_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: onesignal_players onesignal_players_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.onesignal_players
    ADD CONSTRAINT onesignal_players_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: package_analytics package_analytics_creator_id_creator_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.package_analytics
    ADD CONSTRAINT package_analytics_creator_id_creator_profiles_id_fk FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: package_analytics package_analytics_creator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.package_analytics
    ADD CONSTRAINT package_analytics_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES public.creator_profiles(id) ON DELETE CASCADE;


--
-- Name: package_analytics package_analytics_package_id_creator_content_packages_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.package_analytics
    ADD CONSTRAINT package_analytics_package_id_creator_content_packages_id_fk FOREIGN KEY (package_id) REFERENCES public.creator_content_packages(id) ON DELETE CASCADE;


--
-- Name: package_analytics package_analytics_package_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.package_analytics
    ADD CONSTRAINT package_analytics_package_id_fkey FOREIGN KEY (package_id) REFERENCES public.creator_content_packages(id) ON DELETE CASCADE;


--
-- Name: photographer_creative_styles photographer_creative_styles_photographer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_creative_styles
    ADD CONSTRAINT photographer_creative_styles_photographer_id_fkey FOREIGN KEY (photographer_id) REFERENCES public.photographer_profiles(id);


--
-- Name: photographer_creative_styles photographer_creative_styles_photographer_id_photographer_profi; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_creative_styles
    ADD CONSTRAINT photographer_creative_styles_photographer_id_photographer_profi FOREIGN KEY (photographer_id) REFERENCES public.photographer_profiles(id);


--
-- Name: photographer_portfolio_items photographer_portfolio_items_photographer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_portfolio_items
    ADD CONSTRAINT photographer_portfolio_items_photographer_id_fkey FOREIGN KEY (photographer_id) REFERENCES public.photographer_profiles(id) ON DELETE CASCADE;


--
-- Name: photographer_portfolio_items photographer_portfolio_items_photographer_id_photographer_profi; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_portfolio_items
    ADD CONSTRAINT photographer_portfolio_items_photographer_id_photographer_profi FOREIGN KEY (photographer_id) REFERENCES public.photographer_profiles(id);


--
-- Name: photographer_profiles photographer_profiles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_profiles
    ADD CONSTRAINT photographer_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: photographer_profiles photographer_profiles_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_profiles
    ADD CONSTRAINT photographer_profiles_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: photographer_project_matches photographer_project_matches_photographer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_project_matches
    ADD CONSTRAINT photographer_project_matches_photographer_id_fkey FOREIGN KEY (photographer_id) REFERENCES public.photographer_profiles(id) ON DELETE CASCADE;


--
-- Name: photographer_project_matches photographer_project_matches_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_project_matches
    ADD CONSTRAINT photographer_project_matches_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: photographer_questionnaire_responses photographer_questionnaire_responses_photographer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_questionnaire_responses
    ADD CONSTRAINT photographer_questionnaire_responses_photographer_id_fkey FOREIGN KEY (photographer_id) REFERENCES public.photographer_profiles(id) ON DELETE CASCADE;


--
-- Name: photographer_questionnaires photographer_questionnaires_photographer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_questionnaires
    ADD CONSTRAINT photographer_questionnaires_photographer_id_fkey FOREIGN KEY (photographer_id) REFERENCES public.photographer_profiles(id);


--
-- Name: photographer_questionnaires photographer_questionnaires_photographer_id_photographer_profil; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_questionnaires
    ADD CONSTRAINT photographer_questionnaires_photographer_id_photographer_profil FOREIGN KEY (photographer_id) REFERENCES public.photographer_profiles(id);


--
-- Name: photographer_tags photographer_tags_photographer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_tags
    ADD CONSTRAINT photographer_tags_photographer_id_fkey FOREIGN KEY (photographer_id) REFERENCES public.photographer_profiles(id) ON DELETE CASCADE;


--
-- Name: photographer_tags photographer_tags_photographer_id_photographer_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_tags
    ADD CONSTRAINT photographer_tags_photographer_id_photographer_profiles_id_fk FOREIGN KEY (photographer_id) REFERENCES public.photographer_profiles(id);


--
-- Name: photographer_tags photographer_tags_tag_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_tags
    ADD CONSTRAINT photographer_tags_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES public.tags(id) ON DELETE CASCADE;


--
-- Name: photographer_tags photographer_tags_tag_id_tags_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_tags
    ADD CONSTRAINT photographer_tags_tag_id_tags_id_fk FOREIGN KEY (tag_id) REFERENCES public.tags(id);


--
-- Name: photographer_unavailable_dates photographer_unavailable_dates_photographer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.photographer_unavailable_dates
    ADD CONSTRAINT photographer_unavailable_dates_photographer_id_fkey FOREIGN KEY (photographer_id) REFERENCES public.photographer_profiles(id);


--
-- Name: portfolio_items portfolio_items_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.portfolio_items
    ADD CONSTRAINT portfolio_items_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: process_metrics process_metrics_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.process_metrics
    ADD CONSTRAINT process_metrics_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: process_notifications process_notifications_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.process_notifications
    ADD CONSTRAINT process_notifications_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: process_notifications process_notifications_recipient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.process_notifications
    ADD CONSTRAINT process_notifications_recipient_id_fkey FOREIGN KEY (recipient_id) REFERENCES public.users(id);


--
-- Name: project_documents project_documents_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_documents
    ADD CONSTRAINT project_documents_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: project_documents project_documents_uploaded_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_documents
    ADD CONSTRAINT project_documents_uploaded_by_users_id_fk FOREIGN KEY (uploaded_by) REFERENCES public.users(id);


--
-- Name: project_metrics project_metrics_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_metrics
    ADD CONSTRAINT project_metrics_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: project_music_references project_music_references_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_music_references
    ADD CONSTRAINT project_music_references_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: project_role_requirements project_role_requirements_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_role_requirements
    ADD CONSTRAINT project_role_requirements_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;


--
-- Name: project_role_requirements project_role_requirements_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_role_requirements
    ADD CONSTRAINT project_role_requirements_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: project_tags project_tags_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_tags
    ADD CONSTRAINT project_tags_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: project_tags project_tags_tag_id_tags_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_tags
    ADD CONSTRAINT project_tags_tag_id_tags_id_fk FOREIGN KEY (tag_id) REFERENCES public.tags(id);


--
-- Name: projects projects_client_id_client_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_client_id_client_profiles_id_fk FOREIGN KEY (client_id) REFERENCES public.client_profiles(id);


--
-- Name: reel_feedback reel_feedback_director_profile_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.reel_feedback
    ADD CONSTRAINT reel_feedback_director_profile_id_director_profiles_id_fk FOREIGN KEY (director_profile_id) REFERENCES public.director_profiles(id);


--
-- Name: reel_feedback reel_feedback_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.reel_feedback
    ADD CONSTRAINT reel_feedback_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: reel_feedback reel_feedback_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.reel_feedback
    ADD CONSTRAINT reel_feedback_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: shortlists shortlists_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.shortlists
    ADD CONSTRAINT shortlists_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


--
-- Name: shortlists shortlists_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.shortlists
    ADD CONSTRAINT shortlists_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: signature_requests signature_requests_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.signature_requests
    ADD CONSTRAINT signature_requests_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: talent_interests talent_interests_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.talent_interests
    ADD CONSTRAINT talent_interests_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: talent_interests talent_interests_talent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.talent_interests
    ADD CONSTRAINT talent_interests_talent_id_fkey FOREIGN KEY (talent_id) REFERENCES public.users(id);


--
-- Name: team_members team_members_client_profile_id_client_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.team_members
    ADD CONSTRAINT team_members_client_profile_id_client_profiles_id_fk FOREIGN KEY (client_profile_id) REFERENCES public.client_profiles(id);


--
-- Name: team_members team_members_invited_by_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.team_members
    ADD CONSTRAINT team_members_invited_by_users_id_fk FOREIGN KEY (invited_by) REFERENCES public.users(id);


--
-- Name: team_members team_members_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.team_members
    ADD CONSTRAINT team_members_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: treatment_evaluations treatment_evaluations_treatment_id_treatments_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.treatment_evaluations
    ADD CONSTRAINT treatment_evaluations_treatment_id_treatments_id_fk FOREIGN KEY (treatment_id) REFERENCES public.treatments(id);


--
-- Name: treatment_evaluations treatment_evaluations_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.treatment_evaluations
    ADD CONSTRAINT treatment_evaluations_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: treatment_feedback treatment_feedback_treatment_id_treatments_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.treatment_feedback
    ADD CONSTRAINT treatment_feedback_treatment_id_treatments_id_fk FOREIGN KEY (treatment_id) REFERENCES public.treatments(id);


--
-- Name: treatment_feedback treatment_feedback_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.treatment_feedback
    ADD CONSTRAINT treatment_feedback_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: treatments treatments_shortlist_id_shortlists_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.treatments
    ADD CONSTRAINT treatments_shortlist_id_shortlists_id_fk FOREIGN KEY (shortlist_id) REFERENCES public.shortlists(id);


--
-- Name: user_availability user_availability_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.user_availability
    ADD CONSTRAINT user_availability_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: user_availability user_availability_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.user_availability
    ADD CONSTRAINT user_availability_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: user_integrations user_integrations_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.user_integrations
    ADD CONSTRAINT user_integrations_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: user_integrations user_integrations_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.user_integrations
    ADD CONSTRAINT user_integrations_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: user_profiles user_profiles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.user_profiles
    ADD CONSTRAINT user_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: user_profiles user_profiles_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.user_profiles
    ADD CONSTRAINT user_profiles_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


--
-- Name: workflow_phases workflow_phases_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.workflow_phases
    ADD CONSTRAINT workflow_phases_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.users(id);


--
-- Name: workflow_phases workflow_phases_project_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.workflow_phases
    ADD CONSTRAINT workflow_phases_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id);


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: cloud_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE cloud_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO neon_superuser WITH GRANT OPTION;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: cloud_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE cloud_admin IN SCHEMA public GRANT ALL ON TABLES TO neon_superuser WITH GRANT OPTION;


--
-- PostgreSQL database dump complete
--

