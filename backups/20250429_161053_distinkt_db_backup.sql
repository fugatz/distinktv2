--
-- PostgreSQL database dump
--

-- Dumped from database version 16.8
-- Dumped by pg_dump version 16.5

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
-- Name: client_profiles; Type: TABLE; Schema: public; Owner: neondb_owner
--

CREATE TABLE public.client_profiles (
    id integer NOT NULL,
    user_id integer NOT NULL,
    company_name text NOT NULL,
    industry text,
    website text,
    company_size text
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
    influence_aspects jsonb NOT NULL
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
    territories text,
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
    agreement_accepted_by_admin boolean DEFAULT false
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
    embeddings jsonb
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
    moderated boolean DEFAULT false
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
    project_type text,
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
    additional_considerations text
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
    status text DEFAULT 'active'::text NOT NULL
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
-- Name: client_profiles id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.client_profiles ALTER COLUMN id SET DEFAULT nextval('public.client_profiles_id_seq'::regclass);


--
-- Name: director_career_focus id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_career_focus ALTER COLUMN id SET DEFAULT nextval('public.director_career_focus_id_seq'::regclass);


--
-- Name: director_creative_styles id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_creative_styles ALTER COLUMN id SET DEFAULT nextval('public.director_creative_styles_id_seq'::regclass);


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
-- Name: director_working_styles id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_working_styles ALTER COLUMN id SET DEFAULT nextval('public.director_working_styles_id_seq'::regclass);


--
-- Name: messages id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.messages ALTER COLUMN id SET DEFAULT nextval('public.messages_id_seq'::regclass);


--
-- Name: project_metrics id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_metrics ALTER COLUMN id SET DEFAULT nextval('public.project_metrics_id_seq'::regclass);


--
-- Name: project_tags id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_tags ALTER COLUMN id SET DEFAULT nextval('public.project_tags_id_seq'::regclass);


--
-- Name: projects id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.projects ALTER COLUMN id SET DEFAULT nextval('public.projects_id_seq'::regclass);


--
-- Name: reel_feedback id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.reel_feedback ALTER COLUMN id SET DEFAULT nextval('public.reel_feedback_id_seq'::regclass);


--
-- Name: shortlists id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.shortlists ALTER COLUMN id SET DEFAULT nextval('public.shortlists_id_seq'::regclass);


--
-- Name: tags id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.tags ALTER COLUMN id SET DEFAULT nextval('public.tags_id_seq'::regclass);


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
-- Name: users id; Type: DEFAULT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- Data for Name: client_profiles; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.client_profiles (id, user_id, company_name, industry, website, company_size) FROM stdin;
1	5	Global Brand Co	Fashion	https://globalbrandco.com	51-200
2	6	Tech Innovate Inc	Technology	https://techinnovateinc.com	500+
3	7	Fashion Forward	Entertainment	https://fashionforward.com	500+
4	7	Fashion Forward	\N	\N	\N
5	7	Fashion Forward	\N	\N	\N
6	6	Tech Innovate Inc	\N	\N	\N
7	26	test co profile creation	Financial	https://www.youtube.com/	201-1000
\.


--
-- Data for Name: director_career_focus; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_career_focus (id, director_id, development_areas, project_scale_preference) FROM stdin;
3	17	["Expanding into new commercial categories", "Building a signature visual style"]	Focused on concept quality regardless of budget
\.


--
-- Data for Name: director_creative_styles; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_creative_styles (id, director_id, visual_styles, influencing_directors, influence_aspects) FROM stdin;
1	17	["Cinematic", "Performance-focused"]	["Wes Anderson David Fincher"]	["Visual composition", "Editing style"]
\.


--
-- Data for Name: director_open_ended_responses; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_open_ended_responses (id, director_id, director_motivation, commercial_success_definition, reel_selection_criteria, problem_solving_example, preferred_brief_type, visual_storytelling_approach, unique_directorial_quality) FROM stdin;
6	17	My approach uniquely balances design sophistication with narrative warmth. While many directors lean heavily toward either highly designed or naturally authentic work, my signature is the seamless integration of both qualities. I bring architectural precision to composition and movement while ensuring human elements remain central and relatable. This harmony emerges from my background in both fine arts and documentary filmmaking. The result is work that feels simultaneously elevated and accessible—visually striking enough to demand attention but emotionally grounded enough to create connection.RetryClaude can make mistakes. Please double-check responses.	My approach uniquely balances design sophistication with narrative warmth. While many directors lean heavily toward either highly designed or naturally authentic work, my signature is the seamless integration of both qualities. I bring architectural precision to composition and movement while ensuring human elements remain central and relatable. This harmony emerges from my background in both fine arts and documentary filmmaking. The result is work that feels simultaneously elevated and accessible—visually striking enough to demand attention but emotionally grounded enough to create connection.RetryClaude can make mistakes. Please double-check responses.	My approach uniquely balances design sophistication with narrative warmth. While many directors lean heavily toward either highly designed or naturally authentic work, my signature is the seamless integration of both qualities. I bring architectural precision to composition and movement while ensuring human elements remain central and relatable. This harmony emerges from my background in both fine arts and documentary filmmaking. The result is work that feels simultaneously elevated and accessible—visually striking enough to demand attention but emotionally grounded enough to create connection.RetryClaude can make mistakes. Please double-check responses.	My approach uniquely balances design sophistication with narrative warmth. While many directors lean heavily toward either highly designed or naturally authentic work, my signature is the seamless integration of both qualities. I bring architectural precision to composition and movement while ensuring human elements remain central and relatable. This harmony emerges from my background in both fine arts and documentary filmmaking. The result is work that feels simultaneously elevated and accessible—visually striking enough to demand attention but emotionally grounded enough to create connection.RetryClaude can make mistakes. Please double-check responses.	My approach uniquely balances design sophistication with narrative warmth. While many directors lean heavily toward either highly designed or naturally authentic work, my signature is the seamless integration of both qualities. I bring architectural precision to composition and movement while ensuring human elements remain central and relatable. This harmony emerges from my background in both fine arts and documentary filmmaking. The result is work that feels simultaneously elevated and accessible—visually striking enough to demand attention but emotionally grounded enough to create connection.RetryClaude can make mistakes. Please double-check responses.	My approach uniquely balances design sophistication with narrative warmth. While many directors lean heavily toward either highly designed or naturally authentic work, my signature is the seamless integration of both qualities. I bring architectural precision to composition and movement while ensuring human elements remain central and relatable. This harmony emerges from my background in both fine arts and documentary filmmaking. The result is work that feels simultaneously elevated and accessible—visually striking enough to demand attention but emotionally grounded enough to create connection.RetryClaude can make mistakes. Please double-check responses.	My approach uniquely balances design sophistication with narrative warmth. While many directors lean heavily toward either highly designed or naturally authentic work, my signature is the seamless integration of both qualities. I bring architectural precision to composition and movement while ensuring human elements remain central and relatable. This harmony emerges from my background in both fine arts and documentary filmmaking. The result is work that feels simultaneously elevated and accessible—visually striking enough to demand attention but emotionally grounded enough to create connection.RetryClaude can make mistakes. Please double-check responses.
\.


--
-- Data for Name: director_profiles; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_profiles (id, user_id, bio, location, website, available_for_work, experience_level, portfolio_urls, reel_url, gender, nationality, territories, day_rate, passports, instagram_url, snapchat_url, phone_number, immigration_status, photo_url, agreement_accepted, agreement_accepted_date, last_agreement_reminder_sent, agreement_accepted_by_admin) FROM stdin;
3	4	Award-winning director specializing in commercial and narrative storytelling.	London	https://aishajohnson.com	t	Expert	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	f	\N	\N	f
4	8		London	https://johnsmith.director.com	t		[]	https://vimeo.com/johnsmith/reel	Male	British	Australia	2500	["UK"]	@johnsmithdirector	\N	+1-555-123-4567	Green Card	\N	f	\N	\N	f
5	9		New York	https://sarahjohnson.com	t		[]	https://vimeo.com/sarahjohnson	Female	American	Europe	3000	["USA"]	@sarahjfilms	\N	+1-555-765-4321	Citizen	\N	f	\N	\N	f
6	10		Tokyo	https://akiratanaka.jp	t		[]	https://vimeo.com/akira/showreel	Male	Japanese	Asia	2800	["Japan"]	@akiratanaka	\N	+81-3-1234-5678	Visa	\N	f	\N	\N	f
7	11		Los Angeles	https://www.stuartdouglas.tv	t		[]		M	British	UK	20000	[]	@stuartcharlesdouglas	\N	+ 1 323 854 0207	Green Card	\N	f	\N	\N	f
9	13		Vancouver	https://zoeneary.com/	t		[]		F	Canadian	Canada / US	12000	[]	@the_zoeneary	\N	(310) 993-7135	O1	\N	f	\N	\N	f
10	14		Los Angeles	https://www.sasharainbow.com/	t		[]		F	New Zealand	US/UK/France/ Canada	19000	[]	@itssasharainbow	\N	+1 213  322  3776	O1	\N	f	\N	\N	f
11	15		London	https://hellomerman.com/branded/uk/directors/view/zak-emerson/	t		[]		M	American	US/UK/Ireland	20000	[]	@zacharyemerson73	\N	+ 44 7870 602 309	National	\N	f	\N	\N	f
12	16		Los Angeles	https://www.ruffian.co/directors/david-mackenzie	t		[]		M	British	US	30000	[]	None	\N	+1 310 490 7375	O1	\N	f	\N	\N	f
13	17		New York	https://joachimback.com/	t		[]		M	Danish	US/UK/Sweden	26000	[]	@joachim_back	\N	+ 1 917 292 3101	Green Card	\N	f	\N	\N	f
14	18		London	https://gregbarth.tv/	t		[]		M	American	UK/US	20000	[]	@greg-barth	\N	+ 44 7534 008784	National	\N	f	\N	\N	f
15	19		London	https://www.bevilacqua.tv/	t		[]		M	British	US/UK/France	20000	[]	None	\N	+ 44 7740 512124	O1	\N	f	\N	\N	f
16	20		Oslo	https://www.kristofferborgli.com/	t		[]		M	Norwegian	US/France/UK	20000	[]	@kristogger	\N	+ 4797724621	O1	/uploads/photos/director-1745621594423-240353771.png	f	\N	\N	f
8	12		Tiblisi	https://www.phedonpapamichael.com/	t		[]		M	Greek	US	17000	[]	@papa2	\N	+ 1 323 974 9933	Green Card	/uploads/photos/director-1745621879212-924233567.png	f	\N	\N	f
1	2	Award-winning director specializing in commercial and narrative storytelling.	London	https://sofiagarcia.com	t	Mid-level	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	t	2025-04-27 17:20:03.614	\N	t
2	3	Award-winning director specializing in commercial and narrative storytelling.	Los Angeles	https://davidkim.com	t	Mid-level	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	t	2025-04-27 17:23:28.662	\N	t
17	24	Experienced commercial director specializing in automotive and lifestyle content.	Los Angeles, CA	https://www.somethingmassive.com/	t	veteran	\N	https://vimeo.com/92570604?share=copy	male	United States	North America	20000	\N	https://www.instagram.com/something_massive		13105009175	US Citizen	\N	f	\N	\N	f
\.


--
-- Data for Name: director_project_interests; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_project_interests (id, project_id, director_id, availability_status, interest_status, response_date, invitation_sent_date, follow_up_sent_date, created_at, available_from, available_to, additional_notes) FROM stdin;
\.


--
-- Data for Name: director_project_preferences; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_project_preferences (id, director_id, project_type_rankings, project_types_avoid, production_scenarios) FROM stdin;
4	17	{"Brand Films": 2, "Documentary": 5, "Music Videos": 4, "Fashion Films": 7, "Event Coverage": 9, "TV Commercials": 1, "Social Media Content": 3, "Product Demonstrations": 8, "Short Films/Narratives": 6, "Corporate/Internal Communications": 10}	["Political Campaigns", "Alcohol/Tobacco"]	["Location Shooting", "Studio-Controlled Environments"]
\.


--
-- Data for Name: director_questionnaires; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_questionnaires (id, director_id, creative_style_id, project_preference_id, working_style_id, career_focus_id, open_ended_response_id, completed_at, updated_at, completion_percentage, embeddings) FROM stdin;
1	17	1	4	3	3	6	2025-04-27 22:23:17.574	2025-04-27 22:23:17.657	100	\N
\.


--
-- Data for Name: director_tags; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_tags (id, director_id, tag_id) FROM stdin;
1	1	23
2	1	24
3	1	25
4	2	23
5	2	24
6	2	25
7	3	23
8	3	24
9	3	25
10	4	6
11	5	45
12	6	10
13	17	1
14	17	3
15	17	16
16	17	21
17	17	24
18	17	25
19	17	31
20	17	32
\.


--
-- Data for Name: director_working_styles; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.director_working_styles (id, director_id, directing_style, talent_approach, client_collaboration) FROM stdin;
3	17	Collaborative with creative team input	Minimal intervention/documentary style	Highly collaborative throughout the process
\.


--
-- Data for Name: messages; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.messages (id, from_user_id, to_user_id, project_id, content, created_at, read, flagged, moderated) FROM stdin;
1	1	22	\N	test	2025-04-26 15:39:22.593104	f	f	f
2	1	23	\N	test	2025-04-26 16:02:48.187882	f	f	f
\.


--
-- Data for Name: project_metrics; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.project_metrics (id, project_id, brief_submission_date, ai_matching_date, admin_review_date, client_shortlist_date, treatments_received_date, winner_selected_date, project_completed_date, total_directors_matched, total_directors_interested, total_directors_shortlisted, total_treatments_submitted, client_satisfaction_score, director_satisfaction_score, project_success_notes, created_at, updated_at) FROM stdin;
1	11	\N	2025-04-26 23:43:47.915	\N	\N	\N	\N	\N	1	\N	\N	\N	\N	\N	\N	2025-04-26 23:37:20.27	2025-04-26 23:43:47.915
\.


--
-- Data for Name: project_tags; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.project_tags (id, project_id, tag_id) FROM stdin;
\.


--
-- Data for Name: projects; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.projects (id, client_id, title, description, budget_min, budget_max, project_type, deadline, created_at, status, brief, creative_links, location, build_required, prelight_days, full_production_bid, award_date, background, business_challenge, campaign_objectives, target_audience, key_insights, campaign_proposition, tone_and_manner, deliverables, timing, measurement_criteria, additional_considerations) FROM stdin;
2	1	Brand Identity Commercial	Create a commercial showcasing our new brand identity	50000	75000	Commercial	2025-08-15 00:00:00	2025-04-25 17:20:22.025375	draft	\N	\N	\N	f	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
4	3	Fashion Campaign Series	Direct a series of fashion campaign videos for summer collection	75000	125000	Fashion	2025-06-30 00:00:00	2025-04-25 17:20:22.025375	shortlisting	\N	\N	\N	f	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
5	1	Customer Testimonial Videos	Create testimonial videos with our top customers	25000	40000	Documentary	2025-09-10 00:00:00	2025-04-25 17:20:22.025375	selection	\N	\N	\N	f	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
6	2	Social Media Commercials	Series of short commercials for social media platforms	30000	60000	Commercial	2025-05-15 00:00:00	2025-04-25 17:20:22.025375	completed	\N	\N	\N	f	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
7	3	Corporate Overview	Create a corporate overview video for investors	45000	85000	Corporate	2025-06-01 00:00:00	2025-04-25 17:20:22.025375	cancelled	\N	\N	\N	f	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
8	4	test4 of new project	this is a test of the project description	800000	1000000	Commercial	2025-05-10 07:00:00	2025-04-25 17:55:58.571943	draft	\N	\N	\N	f	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
3	2	Product Launch Video	Produce a high-quality video for our new tech product launch	100000	150000	Commercial	2025-07-31 07:00:00	2025-04-25 17:20:22.025375	matching	\N	\N	\N	f	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
9	5	Mending not Trending	Calm + Restore line of products\n	\N	\N	Commercial	2025-04-26 07:00:00	2025-04-25 20:21:35.145454	draft	\N	\N	\N	f	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
10	6	Golden Dreams - A non-alcoholic fantasy elixir	60 seconds of joy without nudity	300000	450000	Commercial	2025-05-30 07:00:00	2025-04-25 21:05:47.530325	draft	\N	\N	\N	f	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
11	1	Test Project for Director Dashboard	This is a test project to verify director dashboard functionality	50000	75000	Commercial	2025-09-30 00:00:00	2025-04-26 17:14:11.203766	shortlisting	\N	\N	New York, NY	f	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
12	1	Test Project for Gibbin	A test project to verify director dashboard functionality	50000	100000	Commercial	2025-05-27 18:08:11.103722	2025-04-27 18:08:11.103722	shortlisting	Test brief with detailed information	["https://example.com/reference1", "https://example.com/reference2"]	New York, NY	t	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N	\N
13	7	Test Project 1745871745095	This is a test project for debugging form submission	\N	\N	Television Commercial	\N	2025-04-28 20:22:25.229191	draft	Test brief content	[]	\N	f	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	[]	\N	\N	\N
15	7	Test Project 1745872051066	This is a test project for debugging form submission	\N	\N	Television Commercial	\N	2025-04-28 20:27:31.227693	draft	Test brief content	[]	\N	f	\N	f	\N	\N	\N	\N	\N	\N	\N	\N	[]	\N	\N	\N
14	7	Robs	This is a test project for debugging form submission	200000	350000	Television Commercial	2025-07-31 19:00:00	2025-04-28 20:22:51.473424	draft	Test brief content	[]	los angeles	t	1	f	\N	ob's Citrus Trees is a family-owned nursery specializing in citrus trees for home gardens. Founded in 2005, the company has built a reputation for healthy, productive trees and exceptional customer service. Rob's offers over 30 varieties of citrus trees specifically selected and cultivated for backyard growing success, including rare and heirloom varieties not typically found in grocery stores. The company currently serves customers primarily in California, Arizona, Texas, and Florida through their website and select garden center partnerships.	Despite steady growth, Rob's faces increasing competition from big-box retailers and online plant sellers offering cheaper (but often inferior) citrus trees. Consumer awareness about the benefits of homegrown citrus remains relatively low, with many potential customers assuming citrus trees are difficult to grow or require special expertise. Sales data shows peak interest in spring but significant drop-offs during fall and winter, creating seasonal revenue challenges.	Increase year-round sales of backyard citrus trees by 30% within 12 months\nElevate the perceived value of premium, nursery-grown citrus trees\nExpand market reach to homeowners in USDA growing zones 8-11 who have never grown citrus\nPosition Rob's as the trusted authority on backyard citrus cultivation	Primary: Homeowners, ages 35-65, with disposable income and established homes. They are interested in gardening, sustainability, and healthy living but may lack confidence in their ability to grow fruit trees successfully.\nSecondary: First-time homeowners, ages 28-40, who are enthusiastic about creating productive and beautiful outdoor spaces. They're eager to try edible gardening but have limited experience.	Studies show that growing food at home creates stronger emotional connections to both the plants and the space, increasing overall happiness and property value.\nThe pandemic created a surge of interest in self-sufficiency and home food production that continues to resonate.\nMost consumers don't realize that many citrus varieties are actually easier to grow than common garden vegetables.\nThe satisfaction of harvesting fruit from your own trees creates powerful emotional memories and storytelling opportunities.	Your Backyard, Your Orchard: Bringing the Joy of Homegrown Citrus to Your Family Table	Warm, encouraging, expert but not elitist. The campaign should feel like helpful advice from a knowledgeable neighbor rather than a sales pitch. Use bright, sunlit imagery that captures both the beauty of citrus trees and the joy of harvesting fruit at home.	["Brand film (60 seconds) showcasing the journey from planting to harvesting", "Social media campaign with seasonal content calendar", "Website refresh with interactive \\"Citrus Finder\\" tool", "Digital advertising assets", "In-store point-of-purchase displays for garden center partners"]	Campaign development: June-August 2023\nLaunch: September\nPrimary flight: September-November (targeting fall planting season)	Website traffic and conversion rates\nSocial media engagement and follower growth\nGarden center sales during traditional off-peak seasons\nBrand awareness tracking in target markets\nYOY sales growth	Must work across both digital and physical retail environments\nShould highlight the company's commitment to sustainable growing practices\nNeed to educate consumers about the right varieties for their specific climate
\.


--
-- Data for Name: reel_feedback; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.reel_feedback (id, director_profile_id, user_id, project_id, feedback_type, notes, "timestamp") FROM stdin;
\.


--
-- Data for Name: shortlists; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.shortlists (id, project_id, director_id, match_score, selected, created_at, notification_sent_date, commitment_confirmed, commitment_date, treatment_deadline, is_winner, selection_date, notified_of_selection, notification_date, feedback_provided, selection_rationale) FROM stdin;
1	11	17	92	\N	2025-04-26 17:14:55.682799	\N	f	\N	\N	f	\N	f	\N	f	\N
2	11	5	85	f	2025-04-26 23:39:51.113487	\N	f	\N	\N	f	\N	f	\N	f	\N
3	12	17	0.85	t	2025-04-27 18:08:54.689356	2025-04-27 18:08:54.689356	t	\N	\N	f	\N	f	\N	f	\N
\.


--
-- Data for Name: tags; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.tags (id, name, category, type) FROM stdin;
1	Documentary	self	style
2	Narrative	self	style
3	Commercial	self	style
4	Music Video	self	style
5	Automotive	self	industry
6	Fashion	self	industry
7	Tech	self	industry
8	Food & Beverage	self	industry
9	Cinematic	curator	style
10	Experimental	curator	style
11	Luxury	curator	industry
12	Sports	curator	industry
13	1-3 Years	Years of Experience	self
14	4-7 Years	Years of Experience	self
15	8-12 Years	Years of Experience	self
16	12+ Years	Years of Experience	self
17	Cannes Lion	Awards	curator
18	Emmy Award	Awards	curator
19	Clio Award	Awards	curator
20	D&AD Pencil	Awards	curator
21	Union Member	UNION	self
23	Abstract	Style	Self
24	Technology	Industry	Self
25	Entertainment	Industry	Self
26	Healthcare	Industry	Self
27	Finance	Industry	Self
28	Junior	Experience	Self
29	Mid-level	Experience	Self
30	Senior	Experience	Self
31	Expert	Experience	Self
32	Los Angeles	Location	Self
33	New York	Location	Self
34	London	Location	Self
35	Berlin	Location	Self
36	Tokyo	Location	Self
37	Sydney	Location	Self
38	Toronto	Location	Self
39	D&AD	Award	Self
40	One Show	Award	Self
41	Clio	Award	Self
42	BAFTA	Award	Self
43	Emmy	Award	Self
44	Sundance	Award	Self
45	Lifestyle	Style	curator
46	Apple	Brand	curator
47	Google	Brand	curator
48	Amazon	Brand	curator
49	Microsoft	Brand	curator
50	Samsung	Brand	curator
51	Toyota	Brand	curator
52	Mercedes-Benz	Brand	curator
53	McDonald's	Brand	curator
54	Disney	Brand	curator
55	Coca-Cola	Brand	curator
56	Nike	Brand	curator
57	Louis Vuitton	Brand	curator
58	BMW	Brand	curator
59	Chanel	Brand	curator
60	Hermès	Brand	curator
61	IBM	Brand	curator
62	Sony	Brand	curator
63	Facebook	Brand	curator
64	P&G	Brand	curator
65	Intel	Brand	curator
66	Oracle	Brand	curator
67	L'Oréal	Brand	curator
68	SAP	Brand	curator
69	Visa	Brand	curator
70	Walmart	Brand	curator
71	Nestlé	Brand	curator
72	Netflix	Brand	curator
73	IKEA	Brand	curator
74	Pepsi	Brand	curator
75	Accenture	Brand	curator
76	Adobe	Brand	curator
77	GE	Brand	curator
78	Cisco	Brand	curator
79	HSBC	Brand	curator
80	Siemens	Brand	curator
81	Adidas	Brand	curator
82	J.P. Morgan	Brand	curator
83	Allianz	Brand	curator
84	HP	Brand	curator
85	Mastercard	Brand	curator
86	Porsche	Brand	curator
87	Gucci	Brand	curator
88	American Express	Brand	curator
89	Salesforce	Brand	curator
90	Starbucks	Brand	curator
91	PayPal	Brand	curator
92	AT&T	Brand	curator
93	UPS	Brand	curator
94	Deloitte	Brand	curator
95	Zara	Brand	curator
96	Nescafé	Brand	curator
97	H&M	Brand	curator
98	Goldman Sachs	Brand	curator
99	Audi	Brand	curator
100	FedEx	Brand	curator
101	Citi	Brand	curator
102	Philips	Brand	curator
103	eBay	Brand	curator
104	Spotify	Brand	curator
105	Ferrari	Brand	curator
106	Dell	Brand	curator
107	Nintendo	Brand	curator
108	Hyundai	Brand	curator
109	Dior	Brand	curator
110	PWC	Brand	curator
111	Kellogg's	Brand	curator
112	Cartier	Brand	curator
113	Morgan Stanley	Brand	curator
114	Pampers	Brand	curator
115	Shell	Brand	curator
116	John Deere	Brand	curator
117	Tiffany & Co	Brand	curator
118	3M	Brand	curator
119	Tesla	Brand	curator
120	Johnnie Walker	Brand	curator
121	Ford	Brand	curator
122	Huawei	Brand	curator
123	LEGO	Brand	curator
124	KFC	Brand	curator
125	Heineken	Brand	curator
126	Jack Daniel's	Brand	curator
127	Burberry	Brand	curator
128	Ralph Lauren	Brand	curator
129	BP	Brand	curator
130	DHL	Brand	curator
131	Nissan	Brand	curator
132	Canon	Brand	curator
133	Dove	Brand	curator
134	Prada	Brand	curator
135	Airbnb	Brand	curator
136	Rolex	Brand	curator
137	LinkedIn	Brand	curator
138	Lexus	Brand	curator
139	Budweiser	Brand	curator
140	Fendi	Brand	curator
141	HBO	Brand	curator
142	Corona	Brand	curator
143	Barclays	Brand	curator
144	Johnson & Johnson	Brand	curator
145	Colgate	Brand	curator
146	Hilton	Brand	curator
147	Caterpillar	Brand	curator
148	Santander	Brand	curator
149	Danone	Brand	curator
150	Volkswagen	Brand	curator
151	Emirates	Brand	curator
152	Snapchat	Brand	curator
153	Gilette	Brand	curator
154	Fox	Brand	curator
155	Discovery	Brand	curator
156	BBC	Brand	curator
157	General Motors	Brand	curator
158	Puma	Brand	curator
159	Under Armour	Brand	curator
160	McLaren	Brand	curator
161	Hennessy	Brand	curator
162	Volvo	Brand	curator
163	Honda	Brand	curator
164	AXA	Brand	curator
165	Pfizer	Brand	curator
166	Haagen-Dazs	Brand	curator
167	Bank of America	Brand	curator
168	Red Bull	Brand	curator
169	Peugeot	Brand	curator
170	Reuters	Brand	curator
171	Bentley	Brand	curator
172	Nivea	Brand	curator
173	Rolls-Royce	Brand	curator
174	Swarovski	Brand	curator
175	T-Mobile	Brand	curator
176	Boeing	Brand	curator
177	Hertz	Brand	curator
178	Expedia	Brand	curator
179	Ritz-Carlton	Brand	curator
180	Kia	Brand	curator
181	Campbell's	Brand	curator
182	Marriott	Brand	curator
183	Unilever	Brand	curator
184	Panasonic	Brand	curator
185	Alibaba	Brand	curator
186	Tencent	Brand	curator
187	Verizon	Brand	curator
188	Pinterest	Brand	curator
189	TikTok	Brand	curator
190	Zoom	Brand	curator
191	Xbox	Brand	curator
192	Lenovo	Brand	curator
193	Aston Martin	Brand	curator
194	Bosch	Brand	curator
195	Whirlpool	Brand	curator
196	Bose	Brand	curator
197	Jaguar	Brand	curator
198	Land Rover	Brand	curator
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
-- Data for Name: users; Type: TABLE DATA; Schema: public; Owner: neondb_owner
--

COPY public.users (id, email, password, role, name, created_at, profile_image_url, verified, status) FROM stdin;
5	contact@globalbrand.com	$2b$10$EpuyUX93yJ40yLCqfj0fluYHbpgYc3m93no02YspM5HeYJANz4d0O	client	Global Brand Co	2025-04-25 16:50:55.638378	\N	f	active
7	creative@fashionforward.com	$2b$10$g/KPIaaJuaLbSJY8NlQjqucnRUtPTL7mAdmvHXfT2MnW6d57OGJBm	client	Fashion Forward	2025-04-25 16:50:55.794762	\N	f	active
4	aisha@example.com	$2b$10$H/mTQQLJ9nyoRyOGefGEFOIV2YWvbegLrxU4/0iiF2bRPq11pXl4O	director	Aisha Johnson	2025-04-25 16:50:55.380442	https://randomuser.me/api/portraits/women/45.jpg	t	active
6	projects@techinnovate.com	$2b$10$4F2TBXndoH.Q.3hsQJr2h.f5H6Ek24qICraSU4bs97qgypy41Qulu	client	Tech Innovate Inc	2025-04-25 16:50:55.721266	\N	t	active
25	chris_gibbin@somethingmassivela.com	$2b$10$cJFQ9bEWtD5kINA.AGxjj.s/ZiPgM3uWIoHzbP.R895xYAQdYTfVG	director	test gibbin2	2025-04-26 22:25:30.546078	\N	t	active
2	sofia@example.com	$2b$10$WvkMDqkRiIifkzA5ehTZ.u3V6mpsMQx7.65WRyEHMY2zA7i1kkdf2	director	Sofia Garcia	2025-04-25 16:50:55.204	https://randomuser.me/api/portraits/women/12.jpg	f	active
8	john.smith@example.com	$2b$10$JoehvgB0wL8QeVdw9.uI9evFcSVuORDpaVnOScF2..PlTOHYpZwoe	director	John Smith	2025-04-25 22:20:27.535629	\N	f	active
9	sarah.johnson@example.com	$2b$10$0tC38ttQqFo.FAmt/CrjneelKsvk7VI35.FfBX/IFNJUY7J.lHRza	director	Sarah Johnson	2025-04-25 22:20:27.740079	\N	f	active
10	akira.tanaka@example.com	$2b$10$M0EexeBu58NZpWl7NDjisub3MZfTEUQSb3ofOEg2hIWsCJXL0sOJO	director	Akira Tanaka	2025-04-25 22:20:27.93908	\N	f	active
11	duggo7@gmail.com	$2b$10$BTHS9e3hmOLhmUBKW0r5eulb4UkfelPexax39.3ucROoWPF3Q99j2	director	Stuart Douglas	2025-04-25 22:23:49.67053	\N	f	active
14	sasharainbow@gmail.com	$2b$10$41nojpJCyQidWDcHIiUhmu21BKmQf8Ojr9Ca46dL2vRn6r5sMGsyi	director	Sasha Rainbow	2025-04-25 22:23:50.079015	\N	f	active
15	zakemerson@me.com	$2b$10$HVeGuCQLWxtLPiWw9CvJxenIRO6gbMPa0NP4WMkP5D98VrnC9oYoW	director	Zak Emerson	2025-04-25 22:23:50.207611	\N	f	active
16	dhmackenzie@gmail.com	$2b$10$vQZHm.0YTrumnpiGWLwJd.PekDkLhVfgTEFgpahANn/vc29qra80C	director	David Mackenzie	2025-04-25 22:23:50.335924	\N	f	active
17	joachim@joachimback.com	$2b$10$jUIgHF9PVSxqDh3zXhpjaOrJx4BBHfjdmD2aeRYdlAItoOVJDnid2	director	Joachim Back	2025-04-25 22:23:50.467418	\N	f	active
18	remember.greg@gmail.com	$2b$10$K0EX8QBNTNo2JhQjQBid3O7nDHDxwMvi4MbReYo4BjXpRwdGQOKbu	director	Greg Barth	2025-04-25 22:23:50.59569	\N	f	active
19	cbevil@gmail.com	$2b$10$6Dc.S31oFdadDLHZkV3J0OY76UASbCIs3HcUKNuKuA/CiJZ7ROeUm	director	Christian Bevilaqua	2025-04-25 22:23:50.724525	\N	f	active
3	david@example.com	$2b$10$qS1wglA0uDMMJ3K1LU0eAuZWv60c248J3IGH1WxqsAE.Q9/TRpQyq	director	David Kim	2025-04-25 16:50:55.306716	https://randomuser.me/api/portraits/men/32.jpg	t	archived
20	post@kristofferborgli.com	$2b$10$X2HDrQDCW1W31/EPyMIqwOX76zwlG2SvRRr/mQopZcg2LWh4fCKXe	director	Kristoffer Borgli	2025-04-25 22:23:50.853832	/uploads/photos/director-1745621594423-240353771.png	t	active
12	phedon@yahoo.com	$2b$10$opx0C25YinaX39ygLyakuuqzz368Ai0pvIyJosFK7wGIB.7WDI7cy	director	Phedon Papamichael	2025-04-25 22:23:49.820194	/uploads/photos/director-1745621879212-924233567.png	t	active
13	zoe.neary@gmail.com	$2b$10$ioBqtPORKmkUkvj2pu4EMOVkixkZFXwNDsMyCNYOjy3SmHb3rsjMa	director	Zoe Neary	2025-04-25 22:23:49.948347	\N	t	active
21	fincher@seven.com	$2b$10$em4jHw6ocykKaGr2oRK34.TXjXeqUAJ9Mw/dlWWmVNVGNoh54STsm	director	David Fincher	2025-04-26 04:21:43.826429	\N	f	active
22	mike@gmail.com	$2b$10$YeUmr6Jkw9cSq6WsQ2tY7OpSK7bR2eYDPyKzjgudPZckphS9zhCZ6	director	mike smith	2025-04-26 05:02:30.77195	\N	f	active
23	robert@ruffian.co	Password1234!	admin	RobertH	2025-04-26 15:40:50.429161	\N	t	active
1	admin@distinkt.co	$2b$10$nf7zCybXleZ5vKfueH/rQump6LyXE7x32qNrDQZM6qw1mGqSjzaSi	admin	Admin User	2025-04-25 16:29:06.307971	\N	t	active
26	clientg@gmail.com	$2b$10$S69HWLbjEO8H2xwqc2pCQeGG2YSkT9hEpw9qyksbZDLXZ0R4ilnKu	client	Client Gibbin	2025-04-28 18:13:47.03393	\N	f	active
24	gibbin@gmail.com	$2b$10$x455QiUrvCPlxLB8WxVP.eHRH48K7boq4.f/OeonE4Is0fejbzre6	director	Gibbin Director	2025-04-26 16:38:52.855386	\N	t	active
\.


--
-- Name: client_profiles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.client_profiles_id_seq', 7, true);


--
-- Name: director_career_focus_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_career_focus_id_seq', 3, true);


--
-- Name: director_creative_styles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_creative_styles_id_seq', 1, true);


--
-- Name: director_open_ended_responses_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_open_ended_responses_id_seq', 6, true);


--
-- Name: director_profiles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_profiles_id_seq', 21, true);


--
-- Name: director_project_interests_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_project_interests_id_seq', 1, false);


--
-- Name: director_project_preferences_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_project_preferences_id_seq', 4, true);


--
-- Name: director_questionnaires_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_questionnaires_id_seq', 1, true);


--
-- Name: director_tags_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_tags_id_seq', 20, true);


--
-- Name: director_working_styles_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.director_working_styles_id_seq', 3, true);


--
-- Name: messages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.messages_id_seq', 2, true);


--
-- Name: project_metrics_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.project_metrics_id_seq', 1, true);


--
-- Name: project_tags_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.project_tags_id_seq', 1, false);


--
-- Name: projects_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.projects_id_seq', 15, true);


--
-- Name: reel_feedback_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.reel_feedback_id_seq', 1, false);


--
-- Name: shortlists_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.shortlists_id_seq', 3, true);


--
-- Name: tags_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.tags_id_seq', 198, true);


--
-- Name: team_members_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.team_members_id_seq', 1, false);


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
-- Name: users_id_seq; Type: SEQUENCE SET; Schema: public; Owner: neondb_owner
--

SELECT pg_catalog.setval('public.users_id_seq', 26, true);


--
-- Name: client_profiles client_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.client_profiles
    ADD CONSTRAINT client_profiles_pkey PRIMARY KEY (id);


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
-- Name: director_working_styles director_working_styles_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_working_styles
    ADD CONSTRAINT director_working_styles_pkey PRIMARY KEY (id);


--
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);


--
-- Name: project_metrics project_metrics_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_metrics
    ADD CONSTRAINT project_metrics_pkey PRIMARY KEY (id);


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
-- Name: reel_feedback reel_feedback_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.reel_feedback
    ADD CONSTRAINT reel_feedback_pkey PRIMARY KEY (id);


--
-- Name: shortlists shortlists_pkey; Type: CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.shortlists
    ADD CONSTRAINT shortlists_pkey PRIMARY KEY (id);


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
-- Name: client_profiles client_profiles_user_id_users_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.client_profiles
    ADD CONSTRAINT client_profiles_user_id_users_id_fk FOREIGN KEY (user_id) REFERENCES public.users(id);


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
-- Name: director_project_preferences director_project_preferences_director_id_director_profiles_id_f; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_project_preferences
    ADD CONSTRAINT director_project_preferences_director_id_director_profiles_id_f FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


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
-- Name: director_working_styles director_working_styles_director_id_director_profiles_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.director_working_styles
    ADD CONSTRAINT director_working_styles_director_id_director_profiles_id_fk FOREIGN KEY (director_id) REFERENCES public.director_profiles(id);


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
-- Name: project_metrics project_metrics_project_id_projects_id_fk; Type: FK CONSTRAINT; Schema: public; Owner: neondb_owner
--

ALTER TABLE ONLY public.project_metrics
    ADD CONSTRAINT project_metrics_project_id_projects_id_fk FOREIGN KEY (project_id) REFERENCES public.projects(id);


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

