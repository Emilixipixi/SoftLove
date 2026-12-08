-- SoftLove: respaldo de DEMOSTRACIÓN para pruebas (PostgreSQL 16).
-- Contiene: Universidad Demo, el evento "Día de la Amistad" (activo, código SL4XTW0QS),
-- las preguntas, 40 participantes SIMULADOS (is_demo = true) y el admin de prueba.
-- Admin de prueba: usuario admin / contraseña SoftLove-Demo-2026 (cámbiala antes de un evento real).
-- No contiene datos personales. Al restaurar BORRA las tablas existentes de la base destino.

--
-- PostgreSQL database dump
--

\restrict gyVvvWW76CmRwCq6za0pYPebPq4cRCTe5Z9GawOVgBQhcHqvY8hgFtvwhUmNwGc

-- Dumped from database version 16.15 (Ubuntu 16.15-0ubuntu0.24.04.1)
-- Dumped by pg_dump version 16.15 (Ubuntu 16.15-0ubuntu0.24.04.1)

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

ALTER TABLE IF EXISTS ONLY public.responses DROP CONSTRAINT IF EXISTS fk_responses_question_id_questions;
ALTER TABLE IF EXISTS ONLY public.responses DROP CONSTRAINT IF EXISTS fk_responses_option_id_options;
ALTER TABLE IF EXISTS ONLY public.responses DROP CONSTRAINT IF EXISTS fk_responses_attempt_id_participation_attempts;
ALTER TABLE IF EXISTS ONLY public.questions DROP CONSTRAINT IF EXISTS fk_questions_activity_id_activities;
ALTER TABLE IF EXISTS ONLY public.participation_attempts DROP CONSTRAINT IF EXISTS fk_participation_attempts_participant_id_participants;
ALTER TABLE IF EXISTS ONLY public.participation_attempts DROP CONSTRAINT IF EXISTS fk_participation_attempts_event_id_events;
ALTER TABLE IF EXISTS ONLY public.participants DROP CONSTRAINT IF EXISTS fk_participants_event_id_events;
ALTER TABLE IF EXISTS ONLY public.options DROP CONSTRAINT IF EXISTS fk_options_question_id_questions;
ALTER TABLE IF EXISTS ONLY public.events DROP CONSTRAINT IF EXISTS fk_events_school_id_schools;
ALTER TABLE IF EXISTS ONLY public.events DROP CONSTRAINT IF EXISTS fk_events_activity_id_activities;
ALTER TABLE IF EXISTS ONLY public.events DROP CONSTRAINT IF EXISTS fk_events_active_question_id_questions;
ALTER TABLE IF EXISTS ONLY public.event_results DROP CONSTRAINT IF EXISTS fk_event_results_question_id_questions;
ALTER TABLE IF EXISTS ONLY public.event_results DROP CONSTRAINT IF EXISTS fk_event_results_option_id_options;
ALTER TABLE IF EXISTS ONLY public.event_results DROP CONSTRAINT IF EXISTS fk_event_results_event_id_events;
ALTER TABLE IF EXISTS ONLY public.duo_sessions DROP CONSTRAINT IF EXISTS fk_duo_sessions_host_participant_id_participants;
ALTER TABLE IF EXISTS ONLY public.duo_sessions DROP CONSTRAINT IF EXISTS fk_duo_sessions_host_attempt_id_participation_attempts;
ALTER TABLE IF EXISTS ONLY public.duo_sessions DROP CONSTRAINT IF EXISTS fk_duo_sessions_guest_participant_id_participants;
ALTER TABLE IF EXISTS ONLY public.duo_sessions DROP CONSTRAINT IF EXISTS fk_duo_sessions_guest_attempt_id_participation_attempts;
ALTER TABLE IF EXISTS ONLY public.duo_sessions DROP CONSTRAINT IF EXISTS fk_duo_sessions_event_id_events;
DROP INDEX IF EXISTS public.uq_duo_active_code;
DROP INDEX IF EXISTS public.uq_attempts_latest_per_participant;
DROP INDEX IF EXISTS public.ix_responses_question_option;
DROP INDEX IF EXISTS public.ix_questions_activity_id;
DROP INDEX IF EXISTS public.ix_participation_attempts_participant_id;
DROP INDEX IF EXISTS public.ix_participants_event_id;
DROP INDEX IF EXISTS public.ix_options_question_id;
DROP INDEX IF EXISTS public.ix_duo_sessions_host_participant_id;
DROP INDEX IF EXISTS public.ix_duo_sessions_guest_participant_id;
DROP INDEX IF EXISTS public.ix_duo_sessions_event_id;
DROP INDEX IF EXISTS public.ix_attempts_event_status;
ALTER TABLE IF EXISTS ONLY public.responses DROP CONSTRAINT IF EXISTS uq_responses_attempt_question;
ALTER TABLE IF EXISTS ONLY public.questions DROP CONSTRAINT IF EXISTS uq_questions_activity_position;
ALTER TABLE IF EXISTS ONLY public.participants DROP CONSTRAINT IF EXISTS uq_participants_token_hash;
ALTER TABLE IF EXISTS ONLY public.options DROP CONSTRAINT IF EXISTS uq_options_question_position;
ALTER TABLE IF EXISTS ONLY public.events DROP CONSTRAINT IF EXISTS uq_events_code;
ALTER TABLE IF EXISTS ONLY public.administrators DROP CONSTRAINT IF EXISTS uq_administrators_username;
ALTER TABLE IF EXISTS ONLY public.schools DROP CONSTRAINT IF EXISTS pk_schools;
ALTER TABLE IF EXISTS ONLY public.responses DROP CONSTRAINT IF EXISTS pk_responses;
ALTER TABLE IF EXISTS ONLY public.questions DROP CONSTRAINT IF EXISTS pk_questions;
ALTER TABLE IF EXISTS ONLY public.participation_attempts DROP CONSTRAINT IF EXISTS pk_participation_attempts;
ALTER TABLE IF EXISTS ONLY public.participants DROP CONSTRAINT IF EXISTS pk_participants;
ALTER TABLE IF EXISTS ONLY public.options DROP CONSTRAINT IF EXISTS pk_options;
ALTER TABLE IF EXISTS ONLY public.events DROP CONSTRAINT IF EXISTS pk_events;
ALTER TABLE IF EXISTS ONLY public.event_results DROP CONSTRAINT IF EXISTS pk_event_results;
ALTER TABLE IF EXISTS ONLY public.duo_sessions DROP CONSTRAINT IF EXISTS pk_duo_sessions;
ALTER TABLE IF EXISTS ONLY public.administrators DROP CONSTRAINT IF EXISTS pk_administrators;
ALTER TABLE IF EXISTS ONLY public.activities DROP CONSTRAINT IF EXISTS pk_activities;
ALTER TABLE IF EXISTS ONLY public.alembic_version DROP CONSTRAINT IF EXISTS alembic_version_pkc;
DROP TABLE IF EXISTS public.schools;
DROP TABLE IF EXISTS public.responses;
DROP TABLE IF EXISTS public.questions;
DROP TABLE IF EXISTS public.participation_attempts;
DROP TABLE IF EXISTS public.participants;
DROP TABLE IF EXISTS public.options;
DROP TABLE IF EXISTS public.events;
DROP TABLE IF EXISTS public.event_results;
DROP TABLE IF EXISTS public.duo_sessions;
DROP TABLE IF EXISTS public.alembic_version;
DROP TABLE IF EXISTS public.administrators;
DROP TABLE IF EXISTS public.activities;
DROP TYPE IF EXISTS public.question_category;
DROP TYPE IF EXISTS public.live_screen;
DROP TYPE IF EXISTS public.event_status;
DROP TYPE IF EXISTS public.duo_status;
DROP TYPE IF EXISTS public.attempt_status;
--
-- Name: attempt_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.attempt_status AS ENUM (
    'in_progress',
    'completed',
    'abandoned'
);


--
-- Name: duo_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.duo_status AS ENUM (
    'waiting',
    'pending_confirmation',
    'completed',
    'cancelled',
    'expired'
);


--
-- Name: event_status; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.event_status AS ENUM (
    'draft',
    'active',
    'paused',
    'finished'
);


--
-- Name: live_screen; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.live_screen AS ENUM (
    'welcome',
    'participation',
    'question_results',
    'summary'
);


--
-- Name: question_category; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.question_category AS ENUM (
    'music',
    'movies_series',
    'activities',
    'hobbies',
    'personality',
    'entertainment',
    'general'
);


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: activities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.activities (
    name character varying(120) NOT NULL,
    is_demo boolean NOT NULL,
    id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: administrators; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.administrators (
    username character varying(50) NOT NULL,
    password_hash character varying(255) NOT NULL,
    is_active boolean NOT NULL,
    last_login_at timestamp with time zone,
    id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: alembic_version; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alembic_version (
    version_num character varying(32) NOT NULL
);


--
-- Name: duo_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.duo_sessions (
    event_id uuid NOT NULL,
    code character varying(6) NOT NULL,
    host_participant_id uuid NOT NULL,
    host_attempt_id uuid NOT NULL,
    guest_participant_id uuid,
    guest_attempt_id uuid,
    status public.duo_status NOT NULL,
    host_confirmed_at timestamp with time zone,
    guest_confirmed_at timestamp with time zone,
    expires_at timestamp with time zone NOT NULL,
    result jsonb,
    id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: event_results; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.event_results (
    event_id uuid NOT NULL,
    question_id uuid NOT NULL,
    option_id uuid NOT NULL,
    is_demo boolean NOT NULL,
    count integer NOT NULL,
    updated_at timestamp with time zone NOT NULL
);


--
-- Name: events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.events (
    school_id uuid NOT NULL,
    activity_id uuid NOT NULL,
    name character varying(120) NOT NULL,
    description text NOT NULL,
    event_date date NOT NULL,
    status public.event_status NOT NULL,
    code character varying(12) NOT NULL,
    live_token_hash character varying(64) NOT NULL,
    max_attempts smallint NOT NULL,
    cooldown_minutes smallint NOT NULL,
    stats_threshold smallint NOT NULL,
    duo_enabled boolean NOT NULL,
    max_duos_per_device smallint NOT NULL,
    voice_ai_enabled boolean NOT NULL,
    demo_mode boolean NOT NULL,
    active_question_id uuid,
    live_screen public.live_screen NOT NULL,
    retention_days smallint NOT NULL,
    started_at timestamp with time zone,
    finished_at timestamp with time zone,
    id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    romantic_modes_enabled boolean DEFAULT false NOT NULL,
    CONSTRAINT ck_events_cooldown_min CHECK ((cooldown_minutes >= 0)),
    CONSTRAINT ck_events_max_attempts_min CHECK ((max_attempts >= 1)),
    CONSTRAINT ck_events_max_duos_min CHECK ((max_duos_per_device >= 0)),
    CONSTRAINT ck_events_stats_threshold_min CHECK ((stats_threshold >= 5))
);


--
-- Name: options; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.options (
    question_id uuid NOT NULL,
    "position" smallint NOT NULL,
    label character varying(60) NOT NULL,
    icon character varying(40) NOT NULL,
    keywords character varying(40)[] NOT NULL,
    affinity_tags character varying(30)[] NOT NULL,
    trait_tags character varying(30)[] NOT NULL,
    id uuid NOT NULL
);


--
-- Name: participants; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.participants (
    event_id uuid NOT NULL,
    token_hash character varying(64) NOT NULL,
    consent_accepted_at timestamp with time zone NOT NULL,
    attempts_in_cycle smallint NOT NULL,
    cooldown_until timestamp with time zone,
    expires_at timestamp with time zone NOT NULL,
    is_demo boolean NOT NULL,
    id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: participation_attempts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.participation_attempts (
    participant_id uuid NOT NULL,
    event_id uuid NOT NULL,
    status public.attempt_status NOT NULL,
    is_latest_completed boolean NOT NULL,
    profile_key character varying(40),
    started_at timestamp with time zone NOT NULL,
    completed_at timestamp with time zone,
    is_demo boolean NOT NULL,
    id uuid NOT NULL
);


--
-- Name: questions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.questions (
    activity_id uuid NOT NULL,
    "position" smallint NOT NULL,
    category public.question_category NOT NULL,
    softbot_prompt text NOT NULL,
    live_label character varying(80) NOT NULL,
    weight numeric(3,2) NOT NULL,
    id uuid NOT NULL
);


--
-- Name: responses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.responses (
    attempt_id uuid NOT NULL,
    question_id uuid NOT NULL,
    option_id uuid NOT NULL,
    is_demo boolean NOT NULL,
    id uuid NOT NULL
);


--
-- Name: schools; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.schools (
    name character varying(120) NOT NULL,
    city character varying(80),
    is_demo boolean NOT NULL,
    id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Data for Name: activities; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.activities (name, is_demo, id, created_at) FROM stdin;
Afinidades — demo v1	t	971ddb54-8cef-4843-a5ce-48478293c879	2026-12-08 21:49:42.570945+00
\.


--
-- Data for Name: administrators; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.administrators (username, password_hash, is_active, last_login_at, id, created_at) FROM stdin;
admin	$argon2id$v=19$m=65536,t=3,p=4$RIwBK3ftr5irDPvhMi4MCw$HTa22AZgA4BNFNcxdpu2jmE8DABAgkPzfbkgsRjMoDQ	t	\N	58165147-de63-4530-853b-1b708828ce9b	2026-12-08 21:49:42.555906+00
\.


--
-- Data for Name: alembic_version; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.alembic_version (version_num) FROM stdin;
0002
\.


--
-- Data for Name: duo_sessions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.duo_sessions (event_id, code, host_participant_id, host_attempt_id, guest_participant_id, guest_attempt_id, status, host_confirmed_at, guest_confirmed_at, expires_at, result, id, created_at) FROM stdin;
\.


--
-- Data for Name: event_results; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.event_results (event_id, question_id, option_id, is_demo, count, updated_at) FROM stdin;
bf498514-06fb-4282-be70-318bae7dd4d4	760c83f1-b4ba-4d3e-a95f-7fb384567683	8ea96181-b322-44c5-b3ee-666f849054a9	t	4	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	19	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	760c83f1-b4ba-4d3e-a95f-7fb384567683	9c8976c2-85bb-4dc6-a6c5-9aebd50bbd75	t	10	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	760c83f1-b4ba-4d3e-a95f-7fb384567683	b597c9aa-ccd7-41f5-b66e-4348fb0d16e9	t	7	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	214e7411-c36a-49ff-9652-a1786516408e	t	13	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	31d29333-284e-4e29-a133-98d761d33360	t	3	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	9a249cae-f603-4421-9834-b99562dbf4c7	t	12	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	d973ef9f-e08c-4d6a-b2f9-2a0537aa6363	t	12	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	0b65b045-3f66-47fd-9744-d8e84b73ec91	t	6	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	6fc85311-2b85-4a91-9543-da4a97da403a	t	1	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	8f1d4e8e-a19c-4065-a4c1-590bc9801959	t	8	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b	t	16	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	e1589286-595e-4329-8449-d8e47afe0819	t	9	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	6953bc2c-950e-47a0-bfcc-a022cba30d8f	t	11	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	768044b0-87ce-40c6-87f2-b4b4d2649ba7	t	4	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	84101f0b-dfde-4b02-9044-a126365f8ceb	t	13	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	b47d0358-12a3-488b-81bf-631a05f89a92	t	8	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	bf1fb474-6d16-49a3-9592-e443b7aa45e8	t	4	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	0951f781-9e63-475d-85af-64fa59d0fb5b	t	9	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	4c19838c-74f8-422e-8afa-b5bf2a1b7f5b	t	5	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	b8ef008c-07a4-4313-8fa1-8ddd7ef430a7	t	12	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	d6e8c231-b075-4131-bc21-6339d559fba5	t	14	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	c12c6228-5e9e-40f3-8a02-dfff40b54390	0923172a-1851-4c43-bf79-98c83ed4c070	t	5	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	c12c6228-5e9e-40f3-8a02-dfff40b54390	1c6580ec-75c9-4fc7-93b8-4c6aec4758a7	t	11	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	c12c6228-5e9e-40f3-8a02-dfff40b54390	58639124-3c76-4f19-bff9-ac2291cb13d8	t	6	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	c12c6228-5e9e-40f3-8a02-dfff40b54390	902d1ed6-72bd-4bb8-844f-d40fb30aa5b4	t	7	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	c12c6228-5e9e-40f3-8a02-dfff40b54390	d24967c2-e7dd-4f57-b73c-dd1f25855e09	t	11	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	7b536784-5177-4dfc-9dda-5e9277ae254c	t	10	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aa1fd777-f390-4306-a597-3fcab3a1b67e	t	3	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aff6e573-8c9b-4594-a087-0bcb26878775	t	15	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	c76a6c5f-932e-4da3-8bca-46510dcf1577	t	12	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	d8518e8a-9d94-4b2d-b389-02b5940c6999	580f3892-831c-4dad-bd69-97b89a6c7477	t	12	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	d8518e8a-9d94-4b2d-b389-02b5940c6999	67b917d8-da93-4d5d-b970-5ee649fdcad6	t	15	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	d8518e8a-9d94-4b2d-b389-02b5940c6999	b871d075-913f-423a-9e9b-fc4a3d71cfc1	t	6	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	d8518e8a-9d94-4b2d-b389-02b5940c6999	d9c09e44-7f89-44f7-825a-d5fe144f13b2	t	7	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	dfec81b5-4e64-4c25-b3da-840ed74fe479	3df93ed2-5684-439c-96e9-ca0f9abcbbbe	t	7	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	dfec81b5-4e64-4c25-b3da-840ed74fe479	5cfa7c97-8df6-462d-b709-600502b362c6	t	6	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	dfec81b5-4e64-4c25-b3da-840ed74fe479	9c2ae688-0faa-4879-a0b2-1b7697da3e1c	t	13	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	dfec81b5-4e64-4c25-b3da-840ed74fe479	c653a915-1fe3-4369-95e5-68ddfe52f731	t	7	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	dfec81b5-4e64-4c25-b3da-840ed74fe479	e780d59f-d680-41c1-82f3-d0d77020efe3	t	7	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	e662abe3-e917-4a6a-ba31-98beb23d7b65	21064d03-b0c6-4d43-848e-a45531516472	t	5	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	e662abe3-e917-4a6a-ba31-98beb23d7b65	84d3dda2-2de3-4afb-8323-df2cc92ae524	t	8	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	e662abe3-e917-4a6a-ba31-98beb23d7b65	cf32f3e9-1a80-4a97-b137-4c4a4220db23	t	16	2026-12-08 21:49:42.65836+00
bf498514-06fb-4282-be70-318bae7dd4d4	e662abe3-e917-4a6a-ba31-98beb23d7b65	d57bb896-9c59-4919-8685-9ea68d2c8c43	t	11	2026-12-08 21:49:42.65836+00
\.


--
-- Data for Name: events; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.events (school_id, activity_id, name, description, event_date, status, code, live_token_hash, max_attempts, cooldown_minutes, stats_threshold, duo_enabled, max_duos_per_device, voice_ai_enabled, demo_mode, active_question_id, live_screen, retention_days, started_at, finished_at, id, created_at, romantic_modes_enabled) FROM stdin;
e4e43bc7-ff2b-4812-b71a-7f7514e372a0	971ddb54-8cef-4843-a5ce-48478293c879	Día de la Amistad	Evento de demostración de SoftLove.	2026-12-08	active	SL4XTW0QS	b31d4f38f7605a0019847e01c290972064e39ac66397b3cbb559cb3c2c567ebd	5	15	8	t	3	t	f	\N	welcome	30	2026-12-08 21:49:42.590699+00	\N	bf498514-06fb-4282-be70-318bae7dd4d4	2026-12-08 21:49:42.591608+00	f
\.


--
-- Data for Name: options; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.options (question_id, "position", label, icon, keywords, affinity_tags, trait_tags, id) FROM stdin;
dfec81b5-4e64-4c25-b3da-840ed74fe479	1	Pop	music	{pop}	{ritmo}	{musica,social}	9c2ae688-0faa-4879-a0b2-1b7697da3e1c
dfec81b5-4e64-4c25-b3da-840ed74fe479	2	Rock	guitar	{rock,metal,guitarra}	{energia}	{musica,aventura}	c653a915-1fe3-4369-95e5-68ddfe52f731
dfec81b5-4e64-4c25-b3da-840ed74fe479	3	Reguetón	disc-3	{regueton,reggaeton,perreo,urbano}	{ritmo}	{musica,social}	3df93ed2-5684-439c-96e9-ca0f9abcbbbe
dfec81b5-4e64-4c25-b3da-840ed74fe479	4	Electrónica	audio-waveform	{electronica,edm,techno,house}	{energia}	{musica,tecnologia}	5cfa7c97-8df6-462d-b709-600502b362c6
dfec81b5-4e64-4c25-b3da-840ed74fe479	5	Otra	sparkles	{otra,otro,"de todo",salsa,cumbia,jazz}	{}	{musica,curiosidad}	e780d59f-d680-41c1-82f3-d0d77020efe3
c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	1	Tarde de películas	film	{pelicula,peliculas,cine}	{tranquilo}	{calma,creatividad}	aff6e573-8c9b-4594-a087-0bcb26878775
c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	2	Aventura al aire libre	mountain	{aventura,"aire libre",montana,caminar,excursion}	{aire_libre}	{aventura,deporte}	c76a6c5f-932e-4da3-8bca-46510dcf1577
c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	3	Salir con amigos	users	{amigos,salir,panas,parche}	{grupo}	{social,humor}	7b536784-5177-4dfc-9dda-5e9277ae254c
c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	4	Quedarme en casa	house	{casa,quedarme,dormir,descansar}	{tranquilo}	{calma,tecnologia}	aa1fd777-f390-4306-a597-3fcab3a1b67e
b10f4c66-b496-4780-89bd-ef2f1a90ad1b	1	Espíritu aventurero	compass	{aventurero,aventurera,aventura,explorar}	{activo}	{aventura}	d6e8c231-b075-4131-bc21-6339d559fba5
b10f4c66-b496-4780-89bd-ef2f1a90ad1b	2	Mucha calma	leaf	{calma,tranquilo,tranquila,relajado,relajada}	{tranquilo}	{calma}	b8ef008c-07a4-4313-8fa1-8ddd7ef430a7
b10f4c66-b496-4780-89bd-ef2f1a90ad1b	3	Pura creatividad	palette	{creativo,creativa,creatividad,arte}	{ideas}	{creatividad}	0951f781-9e63-475d-85af-64fa59d0fb5b
b10f4c66-b496-4780-89bd-ef2f1a90ad1b	4	Alma sociable	smile	{sociable,social,amigable,hablador,habladora}	{activo}	{social}	4c19838c-74f8-422e-8afa-b5bf2a1b7f5b
c12c6228-5e9e-40f3-8a02-dfff40b54390	1	Comedia	laugh	{comedia,risa,chistes,graciosas}	{ligero}	{humor}	58639124-3c76-4f19-bff9-ac2291cb13d8
c12c6228-5e9e-40f3-8a02-dfff40b54390	2	Acción y aventura	zap	{accion,aventura,peleas}	{emocion}	{aventura}	d24967c2-e7dd-4f57-b73c-dd1f25855e09
c12c6228-5e9e-40f3-8a02-dfff40b54390	3	Terror y misterio	ghost	{terror,miedo,misterio,suspenso}	{emocion}	{curiosidad}	1c6580ec-75c9-4fc7-93b8-4c6aec4758a7
c12c6228-5e9e-40f3-8a02-dfff40b54390	4	Animación	clapperboard	{animacion,animadas,anime,dibujos}	{ligero}	{creatividad}	902d1ed6-72bd-4bb8-844f-d40fb30aa5b4
c12c6228-5e9e-40f3-8a02-dfff40b54390	5	Ciencia ficción y fantasía	rocket	{"ciencia ficcion",fantasia,espacio,magia}	{imaginacion}	{curiosidad,tecnologia}	0923172a-1851-4c43-bf79-98c83ed4c070
a9f303dc-f6f2-4485-aa00-fdc525c3da7d	1	Hacer deporte	dumbbell	{deporte,futbol,basquet,correr,entrenar}	{activo}	{deporte}	84101f0b-dfde-4b02-9044-a126365f8ceb
a9f303dc-f6f2-4485-aa00-fdc525c3da7d	2	Videojuegos	gamepad-2	{videojuegos,juegos,jugar,consola,gaming}	{pantalla}	{tecnologia}	6953bc2c-950e-47a0-bfcc-a022cba30d8f
a9f303dc-f6f2-4485-aa00-fdc525c3da7d	3	Leer o escribir	book-open	{leer,libros,escribir,lectura}	{tranquilo}	{curiosidad,calma}	768044b0-87ce-40c6-87f2-b4b4d2649ba7
a9f303dc-f6f2-4485-aa00-fdc525c3da7d	4	Dibujar o crear	pen-tool	{dibujar,crear,pintar,manualidades}	{arte}	{creatividad}	bf1fb474-6d16-49a3-9592-e443b7aa45e8
a9f303dc-f6f2-4485-aa00-fdc525c3da7d	5	Tocar música	piano	{tocar,musica,instrumento,cantar}	{arte}	{musica,creatividad}	b47d0358-12a3-488b-81bf-631a05f89a92
8a0446d2-a5cf-4c62-8338-11b7f18eedfb	1	Cocinar	chef-hat	{cocinar,cocina,recetas}	{manos}	{creatividad}	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b
8a0446d2-a5cf-4c62-8338-11b7f18eedfb	2	Programar	code	{programar,codigo,programacion,apps}	{pantalla}	{tecnologia,curiosidad}	8f1d4e8e-a19c-4065-a4c1-590bc9801959
8a0446d2-a5cf-4c62-8338-11b7f18eedfb	3	Un instrumento	piano	{instrumento,guitarra,piano,bateria}	{arte}	{musica}	e1589286-595e-4329-8449-d8e47afe0819
8a0446d2-a5cf-4c62-8338-11b7f18eedfb	4	Un deporte nuevo	bike	{deporte,skate,surf,natacion}	{activo}	{deporte,aventura}	6fc85311-2b85-4a91-9543-da4a97da403a
8a0446d2-a5cf-4c62-8338-11b7f18eedfb	5	Un idioma	languages	{idioma,ingles,frances,japones,coreano}	{mundo}	{curiosidad,social}	0b65b045-3f66-47fd-9744-d8e84b73ec91
760c83f1-b4ba-4d3e-a95f-7fb384567683	1	Videos cortos	smartphone	{"videos cortos",reels,shorts,tiktok}	{pantalla}	{humor}	9c8976c2-85bb-4dc6-a6c5-9aebd50bbd75
760c83f1-b4ba-4d3e-a95f-7fb384567683	2	Streams en vivo	radio	{streams,"en vivo",streamers,twitch}	{pantalla}	{tecnologia,social}	9781e11d-da9b-47ad-8a45-430d3d514c12
760c83f1-b4ba-4d3e-a95f-7fb384567683	3	Series	tv	{series,serie,maraton}	{historias}	{calma}	b597c9aa-ccd7-41f5-b66e-4348fb0d16e9
760c83f1-b4ba-4d3e-a95f-7fb384567683	4	Podcasts	headphones	{podcast,podcasts,escuchar}	{historias}	{curiosidad}	8ea96181-b322-44c5-b3ee-666f849054a9
88d8deaf-f0c6-49ba-ac55-46a032fe7edc	1	Organizo todo	clipboard-list	{organizo,organizar,lider,planifico}	{lider}	{social}	d973ef9f-e08c-4d6a-b2f9-2a0537aa6363
88d8deaf-f0c6-49ba-ac55-46a032fe7edc	2	Pongo las ideas	lightbulb	{ideas,idea,creativo,creativa}	{lider}	{creatividad}	214e7411-c36a-49ff-9652-a1786516408e
88d8deaf-f0c6-49ba-ac55-46a032fe7edc	3	Pongo el buen humor	smile-plus	{humor,chistes,risa,animo}	{ambiente}	{humor,social}	9a249cae-f603-4421-9834-b99562dbf4c7
88d8deaf-f0c6-49ba-ac55-46a032fe7edc	4	Apoyo donde haga falta	hand-heart	{apoyo,ayudo,ayudar,"lo que falte"}	{ambiente}	{calma,social}	31d29333-284e-4e29-a133-98d761d33360
d8518e8a-9d94-4b2d-b389-02b5940c6999	1	Dulce	candy	{dulce,chocolate,postre}	{dulce}	{calma}	67b917d8-da93-4d5d-b970-5ee649fdcad6
d8518e8a-9d94-4b2d-b389-02b5940c6999	2	Salado	pizza	{salado,papas,pizza}	{salado}	{social}	580f3892-831c-4dad-bd69-97b89a6c7477
d8518e8a-9d94-4b2d-b389-02b5940c6999	3	Picante	flame	{picante,aji,picoso}	{picante}	{aventura}	b871d075-913f-423a-9e9b-fc4a3d71cfc1
d8518e8a-9d94-4b2d-b389-02b5940c6999	4	Todo me gusta	utensils	{todo,todos,"de todo"}	{dulce,salado,picante}	{curiosidad}	d9c09e44-7f89-44f7-825a-d5fe144f13b2
e662abe3-e917-4a6a-ba31-98beb23d7b65	1	Costa	waves	{costa,playa,mar}	{playa}	{social,calma}	d57bb896-9c59-4919-8685-9ea68d2c8c43
e662abe3-e917-4a6a-ba31-98beb23d7b65	2	Sierra	mountain-snow	{sierra,montana,volcan,nevado}	{montana,naturaleza}	{aventura}	cf32f3e9-1a80-4a97-b137-4c4a4220db23
e662abe3-e917-4a6a-ba31-98beb23d7b65	3	Amazonía	trees	{amazonia,oriente,selva}	{naturaleza}	{aventura,curiosidad}	21064d03-b0c6-4d43-848e-a45531516472
e662abe3-e917-4a6a-ba31-98beb23d7b65	4	Galápagos	fish	{galapagos,islas,tortugas}	{naturaleza,playa}	{curiosidad}	84d3dda2-2de3-4afb-8323-df2cc92ae524
\.


--
-- Data for Name: participants; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.participants (event_id, token_hash, consent_accepted_at, attempts_in_cycle, cooldown_until, expires_at, is_demo, id, created_at) FROM stdin;
bf498514-06fb-4282-be70-318bae7dd4d4	398633fe394a2d432d34081b62634158b6d8fde8298bff78d1bc0b4a1fc2503a	2026-12-08 21:49:42.596668+00	1	\N	2026-12-09 21:49:42.595982+00	t	b5f1acf4-c4a2-4516-9f60-c921c1ac207b	2026-12-08 21:49:42.596677+00
bf498514-06fb-4282-be70-318bae7dd4d4	7087c79d81fd8fad27d6061245fa099bafee5844645120c2e62d8b9dc00d12ad	2026-12-08 21:49:42.601557+00	1	\N	2026-12-09 21:49:42.601367+00	t	6a741b07-0675-4523-94bc-167f6a909fd1	2026-12-08 21:49:42.601565+00
bf498514-06fb-4282-be70-318bae7dd4d4	f849de5c8099b9dab3bb357a0b0fa0a12764ec3b3a08d4fcfd1713c05dcfe541	2026-12-08 21:49:42.604352+00	1	\N	2026-12-09 21:49:42.604134+00	t	ce993bbe-684f-4adf-9b2c-c0c24d934755	2026-12-08 21:49:42.604361+00
bf498514-06fb-4282-be70-318bae7dd4d4	f3e31c9e8b8b84b1ddf88bab090217f145865b100fb63e1656f07b4e82cd4f6e	2026-12-08 21:49:42.605883+00	1	\N	2026-12-09 21:49:42.605732+00	t	5d881ee1-17ef-4699-9149-b2c1a463f820	2026-12-08 21:49:42.605889+00
bf498514-06fb-4282-be70-318bae7dd4d4	715a7d417a4f2c299ce2fe48636075488051fcd1fd228d93cd7a07d053a9ec57	2026-12-08 21:49:42.607443+00	1	\N	2026-12-09 21:49:42.607279+00	t	7415e451-01b7-44b3-86d3-b5ead8ad0d5f	2026-12-08 21:49:42.60745+00
bf498514-06fb-4282-be70-318bae7dd4d4	73c2e9bed91f48e4dd47a0cffc9751641860cffe18c17be599852452c56ddec6	2026-12-08 21:49:42.608872+00	1	\N	2026-12-09 21:49:42.608721+00	t	c76d5e47-5d87-4015-bee1-76645bfde1ab	2026-12-08 21:49:42.608879+00
bf498514-06fb-4282-be70-318bae7dd4d4	f5b541b87bc276fd958c7aa68272852dcd9b20bd2868210df2ef823d97991903	2026-12-08 21:49:42.610379+00	1	\N	2026-12-09 21:49:42.610192+00	t	11925c81-f24a-4e2b-a782-3eb8cc78c29c	2026-12-08 21:49:42.610386+00
bf498514-06fb-4282-be70-318bae7dd4d4	c70762f02affaf1fe9146f1af3e3ae3d8ed5fc324261f15d45f4579dbc7f2018	2026-12-08 21:49:42.611772+00	1	\N	2026-12-09 21:49:42.611619+00	t	6bd085dc-b6bc-42ae-baa2-7c3299da0237	2026-12-08 21:49:42.611778+00
bf498514-06fb-4282-be70-318bae7dd4d4	29c652af0e633f0a267d59163d41cf241551893e51c9ac8eb7117973bd19a654	2026-12-08 21:49:42.613119+00	1	\N	2026-12-09 21:49:42.612973+00	t	a1d99d1f-0203-4af2-8e8a-407253483c8f	2026-12-08 21:49:42.613125+00
bf498514-06fb-4282-be70-318bae7dd4d4	54a6597b6557c7a4f8e172cf5ebfa6143b54ea93844e3ba5c2f7698e0d398a38	2026-12-08 21:49:42.61457+00	1	\N	2026-12-09 21:49:42.614418+00	t	7b30ccc9-bbdb-4c1d-93e1-b7d9749be867	2026-12-08 21:49:42.614576+00
bf498514-06fb-4282-be70-318bae7dd4d4	f4c99d95e4dffa03152e4f1c459dd150844f796a291e73b1fe5c53fe6323804a	2026-12-08 21:49:42.616011+00	1	\N	2026-12-09 21:49:42.615869+00	t	fc0d9e87-c23c-411e-b36c-9b92399fce6d	2026-12-08 21:49:42.616017+00
bf498514-06fb-4282-be70-318bae7dd4d4	31ee699f87c46bd663be6c637e99df96218aa445bdf5d68ec9d36708c14b790b	2026-12-08 21:49:42.617434+00	1	\N	2026-12-09 21:49:42.617277+00	t	1ad5bc3e-4dcc-45b0-9b61-7099cbd2216f	2026-12-08 21:49:42.617441+00
bf498514-06fb-4282-be70-318bae7dd4d4	a3156cffddecbd52aa1ccca3fc83af88f7de2e939bbc7b1b23dd91c5bb095ae0	2026-12-08 21:49:42.618854+00	1	\N	2026-12-09 21:49:42.618705+00	t	7f7c2aeb-6fb0-4859-ba5a-63b484e83caa	2026-12-08 21:49:42.61886+00
bf498514-06fb-4282-be70-318bae7dd4d4	055f8c58f4e1e1f312c79073d388246e0ded743dfbc3e20a2e80bec120613560	2026-12-08 21:49:42.620183+00	1	\N	2026-12-09 21:49:42.620036+00	t	b32bd0b1-576b-4d2f-8777-4c61b6a09afd	2026-12-08 21:49:42.620188+00
bf498514-06fb-4282-be70-318bae7dd4d4	fa1873a78910de8b465b21931854f24fe54d4704065c0b8a08c35bd20b376d5d	2026-12-08 21:49:42.621538+00	1	\N	2026-12-09 21:49:42.621388+00	t	a68cc841-66f8-4aab-931f-6ca1ee7fdd2e	2026-12-08 21:49:42.621544+00
bf498514-06fb-4282-be70-318bae7dd4d4	8614c971e8761d75aee7e9af94dd20f9fd0a12874a9992f0fcda1906c5cc0150	2026-12-08 21:49:42.622894+00	1	\N	2026-12-09 21:49:42.622749+00	t	a4b4356c-abaf-4b62-bbd8-19f6218d7ac1	2026-12-08 21:49:42.622899+00
bf498514-06fb-4282-be70-318bae7dd4d4	d53d56f739608ec403d24e78bc8c5daf98dd8b4033f4eda524a0de891276095b	2026-12-08 21:49:42.624272+00	1	\N	2026-12-09 21:49:42.62409+00	t	7c2e60ae-bbb8-4dad-844d-9ca57d744b5e	2026-12-08 21:49:42.624279+00
bf498514-06fb-4282-be70-318bae7dd4d4	e6b0c8cf8106096435c22589e5679f180234605e7d199c4aae9d1e4fc4f50223	2026-12-08 21:49:42.625607+00	1	\N	2026-12-09 21:49:42.625456+00	t	6c3fd4d3-b89e-4fc3-8de7-10d7c9976dac	2026-12-08 21:49:42.625613+00
bf498514-06fb-4282-be70-318bae7dd4d4	ca941546cd7758ba4213272ceab67bd3cea1b746386c6d4f5af4d23faf1afa01	2026-12-08 21:49:42.627008+00	1	\N	2026-12-09 21:49:42.626866+00	t	7c1df0f0-c04a-458d-872c-f1e06f246ab7	2026-12-08 21:49:42.627014+00
bf498514-06fb-4282-be70-318bae7dd4d4	11d3f301ad9ffbec51d0f88b46da12f1ec31e76ae1595a741a702fa570eec8fc	2026-12-08 21:49:42.628385+00	1	\N	2026-12-09 21:49:42.628201+00	t	4e79c93b-db1a-4738-95c4-e1629bad710d	2026-12-08 21:49:42.628392+00
bf498514-06fb-4282-be70-318bae7dd4d4	9cd831e715ca6874c20af741c075c5ceb23880bdc502298f8570db3d3693b72c	2026-12-08 21:49:42.629785+00	1	\N	2026-12-09 21:49:42.629641+00	t	3ddb8e88-462d-4174-b9d4-d06b2ab24e0b	2026-12-08 21:49:42.629791+00
bf498514-06fb-4282-be70-318bae7dd4d4	67e558b56daa8643a46a7b1bbb81623c29ea1fcd94eced860c79bcd31350abf0	2026-12-08 21:49:42.63113+00	1	\N	2026-12-09 21:49:42.630988+00	t	60cb0eae-0d4d-4138-a653-f233a54566b9	2026-12-08 21:49:42.631135+00
bf498514-06fb-4282-be70-318bae7dd4d4	4987674198744f5923f03c9b09001817a37440da68177647f0e6de8bf589159d	2026-12-08 21:49:42.632526+00	1	\N	2026-12-09 21:49:42.632378+00	t	7b97d248-8b2e-4791-b6e3-aff5d7cdd5b0	2026-12-08 21:49:42.632532+00
bf498514-06fb-4282-be70-318bae7dd4d4	f594214a66607757985ad7c4b6dea4224165632685c3b6abb865d2b102e4bb8c	2026-12-08 21:49:42.633877+00	1	\N	2026-12-09 21:49:42.633735+00	t	2e97bb19-002b-4ea1-bb42-e432d510a976	2026-12-08 21:49:42.633883+00
bf498514-06fb-4282-be70-318bae7dd4d4	0c02cfafdf2034211bdf223cb95223e9597ffdb1a02a32ff8976727564d42a79	2026-12-08 21:49:42.635199+00	1	\N	2026-12-09 21:49:42.635055+00	t	5abfad43-6950-4d57-b86d-7298221a28e3	2026-12-08 21:49:42.635205+00
bf498514-06fb-4282-be70-318bae7dd4d4	7366bf0b0676fc7b674f69d952bc10d372e95a52d93330bf0685e283e4f546b0	2026-12-08 21:49:42.636518+00	1	\N	2026-12-09 21:49:42.636375+00	t	e7c62383-e145-4761-85c0-a1117e4838e2	2026-12-08 21:49:42.636524+00
bf498514-06fb-4282-be70-318bae7dd4d4	b2b10baa126f89de64bf1f358159fe58c1605f9f7203763c14a7b4a84c4c481d	2026-12-08 21:49:42.637872+00	1	\N	2026-12-09 21:49:42.637723+00	t	4e0f596c-7b28-4bb5-ac19-b218bff6ec44	2026-12-08 21:49:42.637877+00
bf498514-06fb-4282-be70-318bae7dd4d4	7038e4af8ef17492525f3ccf05b673549da913619596cf9c186857ff74471c9d	2026-12-08 21:49:42.63919+00	1	\N	2026-12-09 21:49:42.639047+00	t	ebcfc6ac-2135-4013-9452-de73c9177157	2026-12-08 21:49:42.639195+00
bf498514-06fb-4282-be70-318bae7dd4d4	d9a3ba7686c953eed15d5abf4db7ece84b23f307e8d1b541d35ce07967b10577	2026-12-08 21:49:42.640525+00	1	\N	2026-12-09 21:49:42.640383+00	t	8a0b83e3-6482-49f9-85b4-9ed59766f31b	2026-12-08 21:49:42.640531+00
bf498514-06fb-4282-be70-318bae7dd4d4	4f7783e894febb25fb1fb00b5ef165df42f7dbff33578b24f0c6a758d1a70649	2026-12-08 21:49:42.641847+00	1	\N	2026-12-09 21:49:42.641706+00	t	ae3a9a07-459c-4b8c-8248-4ac8b0ba7d7c	2026-12-08 21:49:42.641853+00
bf498514-06fb-4282-be70-318bae7dd4d4	cacd92d73cfbee7a062be9801546483e275e35153b6d082602ad9b71e5fd0042	2026-12-08 21:49:42.643162+00	1	\N	2026-12-09 21:49:42.643022+00	t	aed64a20-51e8-4307-81bd-da6d7fc05fef	2026-12-08 21:49:42.643168+00
bf498514-06fb-4282-be70-318bae7dd4d4	b6d423615b4431377ade1697490c52ab3327c7396ed63b36c45ee1cbc63cf6b9	2026-12-08 21:49:42.644577+00	1	\N	2026-12-09 21:49:42.64443+00	t	1a71b76a-6ff8-47d2-819c-1e2834cc889b	2026-12-08 21:49:42.644583+00
bf498514-06fb-4282-be70-318bae7dd4d4	ba72d6bed7cab9d0b9f46583bdd4c6ec70ea16c5562d0b7c42723927974eefc7	2026-12-08 21:49:42.645883+00	1	\N	2026-12-09 21:49:42.645743+00	t	0249c82b-3cd8-4d56-96e3-2777819ae56b	2026-12-08 21:49:42.645888+00
bf498514-06fb-4282-be70-318bae7dd4d4	1a1e9857ef980654d5f69b00326bc82757423ba742e68ac1d94eb3d763893df6	2026-12-08 21:49:42.647203+00	1	\N	2026-12-09 21:49:42.647063+00	t	5ddd60c4-aa9c-4abe-9e7a-f4b5e5988b65	2026-12-08 21:49:42.647209+00
bf498514-06fb-4282-be70-318bae7dd4d4	c04d6d1205204c1b30ace56a55aca58ea62d2871e2c7773134cc55008db63145	2026-12-08 21:49:42.648561+00	1	\N	2026-12-09 21:49:42.648417+00	t	3bd19bb9-266a-4fc7-9d1e-edf7b7aa27bb	2026-12-08 21:49:42.648567+00
bf498514-06fb-4282-be70-318bae7dd4d4	6162234fe275f4a566aeff11b6cb7858fe1afaa495b247b7325c169b06e02e64	2026-12-08 21:49:42.649904+00	1	\N	2026-12-09 21:49:42.649762+00	t	7551cafa-f211-436c-bcc9-b7172f220b4c	2026-12-08 21:49:42.64991+00
bf498514-06fb-4282-be70-318bae7dd4d4	9ea11a57cd76f08ae8079e9023249e67c05b7f86c5b13d08a489dfe1a12bf699	2026-12-08 21:49:42.651267+00	1	\N	2026-12-09 21:49:42.651094+00	t	010f2fa6-a85a-4168-bff2-ecb4a155e044	2026-12-08 21:49:42.651275+00
bf498514-06fb-4282-be70-318bae7dd4d4	c5a6eea2b689e6bacc9535aa4d68c1d8a804b72333146f906e18f190690a93e3	2026-12-08 21:49:42.652547+00	1	\N	2026-12-09 21:49:42.652403+00	t	73e22e3c-6557-4272-a8bc-d64faf62471b	2026-12-08 21:49:42.652553+00
bf498514-06fb-4282-be70-318bae7dd4d4	5a31aea57988b86b1de574a2a3e8c233b6619dede42bcf40ccb7127f7295f2a1	2026-12-08 21:49:42.653858+00	1	\N	2026-12-09 21:49:42.653714+00	t	c4b6ec03-687a-4dd3-9291-30cdba309314	2026-12-08 21:49:42.653864+00
bf498514-06fb-4282-be70-318bae7dd4d4	98785294c0df0c913612d1f6d89696cdeca6c67c69ce68eafdb1e8df1a888a93	2026-12-08 21:49:42.655187+00	1	\N	2026-12-09 21:49:42.655044+00	t	0c5b5546-4177-40da-a248-df8e1f7d96a1	2026-12-08 21:49:42.655193+00
\.


--
-- Data for Name: participation_attempts; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.participation_attempts (participant_id, event_id, status, is_latest_completed, profile_key, started_at, completed_at, is_demo, id) FROM stdin;
b5f1acf4-c4a2-4516-9f60-c921c1ac207b	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	social__creatividad	2026-12-08 21:49:42.595982+00	2026-12-08 21:49:42.595982+00	t	dba48ff2-1faa-4e77-82ff-c0511608f812
6a741b07-0675-4523-94bc-167f6a909fd1	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	aventura__social	2026-12-08 21:49:42.601367+00	2026-12-08 21:49:42.601367+00	t	4779c0f5-2e66-41e8-af95-e8d13aefe59a
ce993bbe-684f-4adf-9b2c-c0c24d934755	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	social__aventura	2026-12-08 21:49:42.604134+00	2026-12-08 21:49:42.604134+00	t	89200b29-a431-4b5d-9e56-b40b82a6a40c
5d881ee1-17ef-4699-9149-b2c1a463f820	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	social__aventura	2026-12-08 21:49:42.605732+00	2026-12-08 21:49:42.605732+00	t	58e1fe76-a603-4c2c-b01a-17387268e7d3
7415e451-01b7-44b3-86d3-b5ead8ad0d5f	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	creatividad__curiosidad	2026-12-08 21:49:42.607279+00	2026-12-08 21:49:42.607279+00	t	6221ad9a-6252-48ee-8c32-48b49bafd2a5
c76d5e47-5d87-4015-bee1-76645bfde1ab	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	curiosidad__calma	2026-12-08 21:49:42.608721+00	2026-12-08 21:49:42.608721+00	t	e27f14e1-c409-437f-a150-97cf3585b68c
11925c81-f24a-4e2b-a782-3eb8cc78c29c	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	calma__aventura	2026-12-08 21:49:42.610192+00	2026-12-08 21:49:42.610192+00	t	7f8b72f4-b28b-4d36-9b11-2179d54ecbf7
6bd085dc-b6bc-42ae-baa2-7c3299da0237	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	creatividad__social	2026-12-08 21:49:42.611619+00	2026-12-08 21:49:42.611619+00	t	b5e40cdb-cec3-41ed-9eaf-4ddf79e6897f
a1d99d1f-0203-4af2-8e8a-407253483c8f	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	social__aventura	2026-12-08 21:49:42.612973+00	2026-12-08 21:49:42.612973+00	t	c7dcd601-8197-4f52-b063-de811a089c88
7b30ccc9-bbdb-4c1d-93e1-b7d9749be867	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	social__aventura	2026-12-08 21:49:42.614418+00	2026-12-08 21:49:42.614418+00	t	a96cd88a-44fa-4242-8288-3e376b07e3b0
fc0d9e87-c23c-411e-b36c-9b92399fce6d	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	aventura__creatividad	2026-12-08 21:49:42.615869+00	2026-12-08 21:49:42.615869+00	t	d87fe1dd-9071-474b-b011-c17e9aff2f3d
1ad5bc3e-4dcc-45b0-9b61-7099cbd2216f	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	aventura__social	2026-12-08 21:49:42.617277+00	2026-12-08 21:49:42.617277+00	t	e7e6bb63-57dd-417c-9caf-2f661786d684
7f7c2aeb-6fb0-4859-ba5a-63b484e83caa	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	social__aventura	2026-12-08 21:49:42.618705+00	2026-12-08 21:49:42.618705+00	t	6e7446ba-2419-47e9-8f7b-ce86499bf757
b32bd0b1-576b-4d2f-8777-4c61b6a09afd	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	social__curiosidad	2026-12-08 21:49:42.620036+00	2026-12-08 21:49:42.620036+00	t	7881323f-281c-4786-a9c9-6999f30111fa
a68cc841-66f8-4aab-931f-6ca1ee7fdd2e	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	social__creatividad	2026-12-08 21:49:42.621388+00	2026-12-08 21:49:42.621388+00	t	43a4d389-fa73-471b-88ab-0e7679e24bb2
a4b4356c-abaf-4b62-bbd8-19f6218d7ac1	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	social__aventura	2026-12-08 21:49:42.622749+00	2026-12-08 21:49:42.622749+00	t	5e0bc41d-86d4-4cb3-ae36-5cc04d03b12c
7c2e60ae-bbb8-4dad-844d-9ca57d744b5e	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	social__aventura	2026-12-08 21:49:42.62409+00	2026-12-08 21:49:42.62409+00	t	d4fc73b2-16b4-4400-aa41-e301356e2707
6c3fd4d3-b89e-4fc3-8de7-10d7c9976dac	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	social__tecnologia	2026-12-08 21:49:42.625456+00	2026-12-08 21:49:42.625456+00	t	c3fe0bc2-0835-4768-beec-7507ea6da5ed
7c1df0f0-c04a-458d-872c-f1e06f246ab7	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	creatividad__aventura	2026-12-08 21:49:42.626866+00	2026-12-08 21:49:42.626866+00	t	a64005db-8edc-4eb3-af74-14c2b33c7fbb
4e79c93b-db1a-4738-95c4-e1629bad710d	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	social__tecnologia	2026-12-08 21:49:42.628201+00	2026-12-08 21:49:42.628201+00	t	d667e1c5-84fc-4ed9-b2ec-82bc51090a8e
3ddb8e88-462d-4174-b9d4-d06b2ab24e0b	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	calma__creatividad	2026-12-08 21:49:42.629641+00	2026-12-08 21:49:42.629641+00	t	17e8f24e-1e2d-4e76-96d0-50af453fac6c
60cb0eae-0d4d-4138-a653-f233a54566b9	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	creatividad__aventura	2026-12-08 21:49:42.630988+00	2026-12-08 21:49:42.630988+00	t	953af5bc-f2ff-42ba-a3d7-6222c5a02a10
7b97d248-8b2e-4791-b6e3-aff5d7cdd5b0	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	creatividad__social	2026-12-08 21:49:42.632378+00	2026-12-08 21:49:42.632378+00	t	e3c4eb1d-4254-44f3-9fc0-7f8e14e8d265
2e97bb19-002b-4ea1-bb42-e432d510a976	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	aventura__curiosidad	2026-12-08 21:49:42.633735+00	2026-12-08 21:49:42.633735+00	t	7bdd25cf-658c-45a9-b244-d3d7a19395ed
5abfad43-6950-4d57-b86d-7298221a28e3	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	social__aventura	2026-12-08 21:49:42.635055+00	2026-12-08 21:49:42.635055+00	t	1c5f2200-93f4-4706-b360-47aebb41293c
e7c62383-e145-4761-85c0-a1117e4838e2	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	calma__social	2026-12-08 21:49:42.636375+00	2026-12-08 21:49:42.636375+00	t	19ee703b-523b-4a78-9ee9-18a76857360d
4e0f596c-7b28-4bb5-ac19-b218bff6ec44	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	curiosidad__social	2026-12-08 21:49:42.637723+00	2026-12-08 21:49:42.637723+00	t	c58e6c75-0749-41da-924c-63915f284e0a
ebcfc6ac-2135-4013-9452-de73c9177157	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	social__tecnologia	2026-12-08 21:49:42.639047+00	2026-12-08 21:49:42.639047+00	t	771b3e55-9b8b-4708-b15e-36963d28ce9f
8a0b83e3-6482-49f9-85b4-9ed59766f31b	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	aventura__creatividad	2026-12-08 21:49:42.640383+00	2026-12-08 21:49:42.640383+00	t	46c40eb0-ca03-401e-9ed9-ae8c90173fc5
ae3a9a07-459c-4b8c-8248-4ac8b0ba7d7c	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	creatividad__aventura	2026-12-08 21:49:42.641706+00	2026-12-08 21:49:42.641706+00	t	17d27de7-f7b8-4782-9420-150200cc9cad
aed64a20-51e8-4307-81bd-da6d7fc05fef	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	social__tecnologia	2026-12-08 21:49:42.643022+00	2026-12-08 21:49:42.643022+00	t	37221abd-06e3-469c-9f0e-7bf3726d403e
1a71b76a-6ff8-47d2-819c-1e2834cc889b	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	calma__aventura	2026-12-08 21:49:42.64443+00	2026-12-08 21:49:42.64443+00	t	d4ad4fa2-a949-4857-a0d2-172852249913
0249c82b-3cd8-4d56-96e3-2777819ae56b	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	aventura__social	2026-12-08 21:49:42.645743+00	2026-12-08 21:49:42.645743+00	t	d4e35cb5-059d-4a14-aba8-3214057042d2
5ddd60c4-aa9c-4abe-9e7a-f4b5e5988b65	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	social__creatividad	2026-12-08 21:49:42.647063+00	2026-12-08 21:49:42.647063+00	t	2d8dbf45-681d-4af4-a08d-76c580f6c4c4
3bd19bb9-266a-4fc7-9d1e-edf7b7aa27bb	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	creatividad__aventura	2026-12-08 21:49:42.648417+00	2026-12-08 21:49:42.648417+00	t	5672de80-75a2-403f-9888-9a01079dab75
7551cafa-f211-436c-bcc9-b7172f220b4c	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	aventura__social	2026-12-08 21:49:42.649762+00	2026-12-08 21:49:42.649762+00	t	a37d7d1e-2921-4987-8a7d-feb52f43bad2
010f2fa6-a85a-4168-bff2-ecb4a155e044	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	creatividad__curiosidad	2026-12-08 21:49:42.651094+00	2026-12-08 21:49:42.651094+00	t	e9390c65-606a-464d-9246-b5f65a87a1da
73e22e3c-6557-4272-a8bc-d64faf62471b	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	creatividad__social	2026-12-08 21:49:42.652403+00	2026-12-08 21:49:42.652403+00	t	41cff6ca-fabc-477b-a62a-193515ca698e
c4b6ec03-687a-4dd3-9291-30cdba309314	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	curiosidad__calma	2026-12-08 21:49:42.653714+00	2026-12-08 21:49:42.653714+00	t	eab35e31-7790-42fb-b15d-9e154d121269
0c5b5546-4177-40da-a248-df8e1f7d96a1	bf498514-06fb-4282-be70-318bae7dd4d4	completed	t	social__calma	2026-12-08 21:49:42.655044+00	2026-12-08 21:49:42.655044+00	t	0d4055a5-778e-44f4-8778-78b70d0d4064
\.


--
-- Data for Name: questions; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.questions (activity_id, "position", category, softbot_prompt, live_label, weight, id) FROM stdin;
971ddb54-8cef-4843-a5ce-48478293c879	1	music	Empecemos con música: ¿qué no puede faltar en tu playlist?	La música del grupo	1.20	dfec81b5-4e64-4c25-b3da-840ed74fe479
971ddb54-8cef-4843-a5ce-48478293c879	2	general	¿Qué plan te suena mejor para un sábado?	El plan ideal del sábado	1.00	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53
971ddb54-8cef-4843-a5ce-48478293c879	3	personality	Ahora cuéntame de ti: ¿qué te describe mejor?	Cómo se describe el grupo	1.50	b10f4c66-b496-4780-89bd-ef2f1a90ad1b
971ddb54-8cef-4843-a5ce-48478293c879	4	movies_series	¿Qué género de películas o series te engancha más?	Películas y series favoritas	1.00	c12c6228-5e9e-40f3-8a02-dfff40b54390
971ddb54-8cef-4843-a5ce-48478293c879	5	activities	¿Qué es lo que más disfrutas en tu tiempo libre?	Tiempo libre del grupo	1.20	a9f303dc-f6f2-4485-aa00-fdc525c3da7d
971ddb54-8cef-4843-a5ce-48478293c879	6	hobbies	Si pudieras aprender algo nuevo esta semana, ¿qué sería?	Lo que el grupo quiere aprender	1.20	8a0446d2-a5cf-4c62-8338-11b7f18eedfb
971ddb54-8cef-4843-a5ce-48478293c879	7	entertainment	¿Qué tipo de contenido ves más?	El contenido que más ven	1.00	760c83f1-b4ba-4d3e-a95f-7fb384567683
971ddb54-8cef-4843-a5ce-48478293c879	8	personality	En un trabajo en grupo, ¿qué papel tomas?	Los roles en el grupo	1.50	88d8deaf-f0c6-49ba-ac55-46a032fe7edc
971ddb54-8cef-4843-a5ce-48478293c879	9	general	Pregunta importante: ¿dulce, salado o picante?	Dulce, salado o picante	0.80	d8518e8a-9d94-4b2d-b389-02b5940c6999
971ddb54-8cef-4843-a5ce-48478293c879	10	general	Última: si mañana viajaras dentro de Ecuador, ¿a dónde irías?	El viaje soñado por Ecuador	1.00	e662abe3-e917-4a6a-ba31-98beb23d7b65
\.


--
-- Data for Name: responses; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.responses (attempt_id, question_id, option_id, is_demo, id) FROM stdin;
dba48ff2-1faa-4e77-82ff-c0511608f812	dfec81b5-4e64-4c25-b3da-840ed74fe479	9c2ae688-0faa-4879-a0b2-1b7697da3e1c	t	964170fc-0219-4c32-8a6f-97dae7bd3cb5
dba48ff2-1faa-4e77-82ff-c0511608f812	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	7b536784-5177-4dfc-9dda-5e9277ae254c	t	ee662f6a-52b8-4991-87e1-dbf8e9284664
dba48ff2-1faa-4e77-82ff-c0511608f812	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	b8ef008c-07a4-4313-8fa1-8ddd7ef430a7	t	03b262e2-2813-42a0-bcde-1fd535022b01
dba48ff2-1faa-4e77-82ff-c0511608f812	c12c6228-5e9e-40f3-8a02-dfff40b54390	1c6580ec-75c9-4fc7-93b8-4c6aec4758a7	t	4b37735f-2530-4a5f-910f-eea5b8366ba5
dba48ff2-1faa-4e77-82ff-c0511608f812	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	b47d0358-12a3-488b-81bf-631a05f89a92	t	814d3b7c-8d95-4b71-ab77-57ebd536d4c0
dba48ff2-1faa-4e77-82ff-c0511608f812	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	8f1d4e8e-a19c-4065-a4c1-590bc9801959	t	61bf27b8-ca69-496c-a7fd-9bb0f0c3d086
dba48ff2-1faa-4e77-82ff-c0511608f812	760c83f1-b4ba-4d3e-a95f-7fb384567683	b597c9aa-ccd7-41f5-b66e-4348fb0d16e9	t	1b529a67-96dc-4286-8be2-55cbed7b4fb6
dba48ff2-1faa-4e77-82ff-c0511608f812	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	214e7411-c36a-49ff-9652-a1786516408e	t	c7bc75ed-39ae-4a58-bfee-504b44adcf87
dba48ff2-1faa-4e77-82ff-c0511608f812	d8518e8a-9d94-4b2d-b389-02b5940c6999	580f3892-831c-4dad-bd69-97b89a6c7477	t	ccab9103-5508-42eb-bd9c-fdcd86b96f85
dba48ff2-1faa-4e77-82ff-c0511608f812	e662abe3-e917-4a6a-ba31-98beb23d7b65	cf32f3e9-1a80-4a97-b137-4c4a4220db23	t	38bda072-86e4-4a2b-9f48-81149fac86dc
4779c0f5-2e66-41e8-af95-e8d13aefe59a	dfec81b5-4e64-4c25-b3da-840ed74fe479	3df93ed2-5684-439c-96e9-ca0f9abcbbbe	t	11a07ef1-781e-4f4b-a69c-2c113da0df2e
4779c0f5-2e66-41e8-af95-e8d13aefe59a	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	c76a6c5f-932e-4da3-8bca-46510dcf1577	t	3f65dbba-2aae-4a89-b8ff-7b5ae37ea6fb
4779c0f5-2e66-41e8-af95-e8d13aefe59a	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	b8ef008c-07a4-4313-8fa1-8ddd7ef430a7	t	fe61a5c4-ddbe-48a5-9937-468f88ecd5f8
4779c0f5-2e66-41e8-af95-e8d13aefe59a	c12c6228-5e9e-40f3-8a02-dfff40b54390	d24967c2-e7dd-4f57-b73c-dd1f25855e09	t	5b672a83-4155-431e-93de-838f675d47e9
4779c0f5-2e66-41e8-af95-e8d13aefe59a	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	84101f0b-dfde-4b02-9044-a126365f8ceb	t	8fdbccca-e8ed-4a43-8301-26a076a8e759
4779c0f5-2e66-41e8-af95-e8d13aefe59a	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	e1589286-595e-4329-8449-d8e47afe0819	t	de8aebc8-a43f-429b-a2dd-69f67e33132e
4779c0f5-2e66-41e8-af95-e8d13aefe59a	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	2933c77c-69ea-413b-ab2e-eab1406b1452
4779c0f5-2e66-41e8-af95-e8d13aefe59a	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	31d29333-284e-4e29-a133-98d761d33360	t	5afb02c7-7db4-4af9-ac18-6f4c7e484d5d
4779c0f5-2e66-41e8-af95-e8d13aefe59a	d8518e8a-9d94-4b2d-b389-02b5940c6999	b871d075-913f-423a-9e9b-fc4a3d71cfc1	t	68eac0f2-9d3b-478a-acf2-6a66a79de8eb
4779c0f5-2e66-41e8-af95-e8d13aefe59a	e662abe3-e917-4a6a-ba31-98beb23d7b65	84d3dda2-2de3-4afb-8323-df2cc92ae524	t	341ddfd6-24e1-46ee-9126-f18ad4aa9e2d
89200b29-a431-4b5d-9e56-b40b82a6a40c	dfec81b5-4e64-4c25-b3da-840ed74fe479	3df93ed2-5684-439c-96e9-ca0f9abcbbbe	t	5e660474-2698-421b-8094-cdcb0bdf4d3c
89200b29-a431-4b5d-9e56-b40b82a6a40c	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	c76a6c5f-932e-4da3-8bca-46510dcf1577	t	d1414d76-fbe1-4aa0-a730-5e1ed2c41f60
89200b29-a431-4b5d-9e56-b40b82a6a40c	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	b8ef008c-07a4-4313-8fa1-8ddd7ef430a7	t	4040708d-73fd-40cd-9a5c-2c8fb7b905bd
89200b29-a431-4b5d-9e56-b40b82a6a40c	c12c6228-5e9e-40f3-8a02-dfff40b54390	d24967c2-e7dd-4f57-b73c-dd1f25855e09	t	304d0f71-33a4-43e9-9d2c-8e7ebfb61ca6
89200b29-a431-4b5d-9e56-b40b82a6a40c	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	84101f0b-dfde-4b02-9044-a126365f8ceb	t	cc80ae60-2e9c-4ca8-8a8c-68db60a35c77
89200b29-a431-4b5d-9e56-b40b82a6a40c	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b	t	1b39a9d1-2e87-4b86-aa0f-ab5ecfe4a4f7
89200b29-a431-4b5d-9e56-b40b82a6a40c	760c83f1-b4ba-4d3e-a95f-7fb384567683	9c8976c2-85bb-4dc6-a6c5-9aebd50bbd75	t	81ebc29f-954a-489d-83fe-dc0d3c7115c1
89200b29-a431-4b5d-9e56-b40b82a6a40c	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	d973ef9f-e08c-4d6a-b2f9-2a0537aa6363	t	f647afff-dfc3-4467-9484-3e4d77033d97
89200b29-a431-4b5d-9e56-b40b82a6a40c	d8518e8a-9d94-4b2d-b389-02b5940c6999	580f3892-831c-4dad-bd69-97b89a6c7477	t	8e36aa85-cdc3-47ab-990a-2e8003ebc30b
89200b29-a431-4b5d-9e56-b40b82a6a40c	e662abe3-e917-4a6a-ba31-98beb23d7b65	d57bb896-9c59-4919-8685-9ea68d2c8c43	t	478443c4-df26-4fa2-80d3-2cba32292949
58e1fe76-a603-4c2c-b01a-17387268e7d3	dfec81b5-4e64-4c25-b3da-840ed74fe479	9c2ae688-0faa-4879-a0b2-1b7697da3e1c	t	640bf568-a17b-472d-8cc8-a3f0ca613608
58e1fe76-a603-4c2c-b01a-17387268e7d3	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	7b536784-5177-4dfc-9dda-5e9277ae254c	t	8b830bcf-9a70-404f-905a-101c1ebd6e52
58e1fe76-a603-4c2c-b01a-17387268e7d3	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	d6e8c231-b075-4131-bc21-6339d559fba5	t	ace79cb7-0247-4950-998a-5e7cc643faa9
58e1fe76-a603-4c2c-b01a-17387268e7d3	c12c6228-5e9e-40f3-8a02-dfff40b54390	1c6580ec-75c9-4fc7-93b8-4c6aec4758a7	t	8aac9311-a354-4588-b336-433e7eb0dd64
58e1fe76-a603-4c2c-b01a-17387268e7d3	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	b47d0358-12a3-488b-81bf-631a05f89a92	t	628dbddb-2db4-46ff-bde8-73b26cb9f99b
58e1fe76-a603-4c2c-b01a-17387268e7d3	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b	t	bf2b1d78-d087-4288-852a-315eb9eb0b09
58e1fe76-a603-4c2c-b01a-17387268e7d3	760c83f1-b4ba-4d3e-a95f-7fb384567683	b597c9aa-ccd7-41f5-b66e-4348fb0d16e9	t	b7465d7e-5bfe-45be-9019-c43de5fe5337
58e1fe76-a603-4c2c-b01a-17387268e7d3	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	d973ef9f-e08c-4d6a-b2f9-2a0537aa6363	t	d3da56d8-7116-4481-a484-c543a1742757
58e1fe76-a603-4c2c-b01a-17387268e7d3	d8518e8a-9d94-4b2d-b389-02b5940c6999	67b917d8-da93-4d5d-b970-5ee649fdcad6	t	0cde49a4-a4b0-4106-9c71-21fdc625813a
58e1fe76-a603-4c2c-b01a-17387268e7d3	e662abe3-e917-4a6a-ba31-98beb23d7b65	21064d03-b0c6-4d43-848e-a45531516472	t	d85d6953-2e55-4bce-ac82-cbfc2927a2c7
6221ad9a-6252-48ee-8c32-48b49bafd2a5	dfec81b5-4e64-4c25-b3da-840ed74fe479	c653a915-1fe3-4369-95e5-68ddfe52f731	t	dacf77b3-c35d-40cf-b13b-74769cc2adaf
6221ad9a-6252-48ee-8c32-48b49bafd2a5	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	c76a6c5f-932e-4da3-8bca-46510dcf1577	t	0b802c55-8eb3-43a6-82f5-92df25390ba1
6221ad9a-6252-48ee-8c32-48b49bafd2a5	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	b8ef008c-07a4-4313-8fa1-8ddd7ef430a7	t	35861e05-b99d-42fb-bc1c-7566e2198115
6221ad9a-6252-48ee-8c32-48b49bafd2a5	c12c6228-5e9e-40f3-8a02-dfff40b54390	902d1ed6-72bd-4bb8-844f-d40fb30aa5b4	t	6defa16b-5909-4a74-84df-4d398ab31847
6221ad9a-6252-48ee-8c32-48b49bafd2a5	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	bf1fb474-6d16-49a3-9592-e443b7aa45e8	t	c97a4446-feb2-4a44-a29d-8ea1700b293c
6221ad9a-6252-48ee-8c32-48b49bafd2a5	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	0b65b045-3f66-47fd-9744-d8e84b73ec91	t	913a1180-f902-424f-8822-eb34b7287383
6221ad9a-6252-48ee-8c32-48b49bafd2a5	760c83f1-b4ba-4d3e-a95f-7fb384567683	9c8976c2-85bb-4dc6-a6c5-9aebd50bbd75	t	e34a9a40-9b85-44a8-b2c9-e94993543a9d
6221ad9a-6252-48ee-8c32-48b49bafd2a5	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	214e7411-c36a-49ff-9652-a1786516408e	t	e8604257-2e29-4e96-a0e3-196d12caa13b
6221ad9a-6252-48ee-8c32-48b49bafd2a5	d8518e8a-9d94-4b2d-b389-02b5940c6999	d9c09e44-7f89-44f7-825a-d5fe144f13b2	t	2352b580-c0cd-40f5-a07b-a894e0ac0fc1
6221ad9a-6252-48ee-8c32-48b49bafd2a5	e662abe3-e917-4a6a-ba31-98beb23d7b65	84d3dda2-2de3-4afb-8323-df2cc92ae524	t	bf438cf2-08ac-44ed-800d-d6c018fe0265
e27f14e1-c409-437f-a150-97cf3585b68c	dfec81b5-4e64-4c25-b3da-840ed74fe479	e780d59f-d680-41c1-82f3-d0d77020efe3	t	4883e48d-a8e8-4493-b321-d6a5d1a3fc87
e27f14e1-c409-437f-a150-97cf3585b68c	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	c76a6c5f-932e-4da3-8bca-46510dcf1577	t	75bda4af-2a07-405a-9133-39758d853aca
e27f14e1-c409-437f-a150-97cf3585b68c	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	0951f781-9e63-475d-85af-64fa59d0fb5b	t	a8e66c27-727b-4213-8c4d-bf1a750a4018
e27f14e1-c409-437f-a150-97cf3585b68c	c12c6228-5e9e-40f3-8a02-dfff40b54390	1c6580ec-75c9-4fc7-93b8-4c6aec4758a7	t	b546d723-9748-4e26-a45a-9a28501a4788
e27f14e1-c409-437f-a150-97cf3585b68c	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	768044b0-87ce-40c6-87f2-b4b4d2649ba7	t	038d9155-45a8-44a9-8f1e-810569ca99d7
e27f14e1-c409-437f-a150-97cf3585b68c	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b	t	1980bfd2-7828-4d86-a8a8-bd7d55a82106
e27f14e1-c409-437f-a150-97cf3585b68c	760c83f1-b4ba-4d3e-a95f-7fb384567683	b597c9aa-ccd7-41f5-b66e-4348fb0d16e9	t	1e352a12-1495-4b5d-97d8-b3d900d9adde
e27f14e1-c409-437f-a150-97cf3585b68c	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	d973ef9f-e08c-4d6a-b2f9-2a0537aa6363	t	24714416-e95a-4d5b-a1bf-fb648138e3ed
e27f14e1-c409-437f-a150-97cf3585b68c	d8518e8a-9d94-4b2d-b389-02b5940c6999	67b917d8-da93-4d5d-b970-5ee649fdcad6	t	826449c6-d618-4047-8b6f-9c42765d07b5
e27f14e1-c409-437f-a150-97cf3585b68c	e662abe3-e917-4a6a-ba31-98beb23d7b65	21064d03-b0c6-4d43-848e-a45531516472	t	63090c37-978a-4384-87ea-c73433bd48f6
7f8b72f4-b28b-4d36-9b11-2179d54ecbf7	dfec81b5-4e64-4c25-b3da-840ed74fe479	9c2ae688-0faa-4879-a0b2-1b7697da3e1c	t	24d65763-6b3a-4d71-b194-52080e3b55b2
7f8b72f4-b28b-4d36-9b11-2179d54ecbf7	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aa1fd777-f390-4306-a597-3fcab3a1b67e	t	844a99ac-448d-46d6-824c-2dee04c3a4a2
7f8b72f4-b28b-4d36-9b11-2179d54ecbf7	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	b8ef008c-07a4-4313-8fa1-8ddd7ef430a7	t	a984516e-a1ab-4b28-a1f6-f85d85cc0427
7f8b72f4-b28b-4d36-9b11-2179d54ecbf7	c12c6228-5e9e-40f3-8a02-dfff40b54390	58639124-3c76-4f19-bff9-ac2291cb13d8	t	bbbc0f4c-0d06-409b-8077-8eafb4cd4fc9
7f8b72f4-b28b-4d36-9b11-2179d54ecbf7	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	768044b0-87ce-40c6-87f2-b4b4d2649ba7	t	5c0922bd-9c66-4c28-a137-d670d4c6075f
7f8b72f4-b28b-4d36-9b11-2179d54ecbf7	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	6fc85311-2b85-4a91-9543-da4a97da403a	t	6cfe4164-d7d5-4b80-a3a5-45d3f4827ad3
7f8b72f4-b28b-4d36-9b11-2179d54ecbf7	760c83f1-b4ba-4d3e-a95f-7fb384567683	9c8976c2-85bb-4dc6-a6c5-9aebd50bbd75	t	df775f46-0ab2-4ce6-bc81-2a727dcc0bc2
7f8b72f4-b28b-4d36-9b11-2179d54ecbf7	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	31d29333-284e-4e29-a133-98d761d33360	t	ef8744fb-9d94-456b-936b-feab94b07eb5
7f8b72f4-b28b-4d36-9b11-2179d54ecbf7	d8518e8a-9d94-4b2d-b389-02b5940c6999	b871d075-913f-423a-9e9b-fc4a3d71cfc1	t	d5d594db-6d4e-49e5-af17-9d2f09afdd94
7f8b72f4-b28b-4d36-9b11-2179d54ecbf7	e662abe3-e917-4a6a-ba31-98beb23d7b65	21064d03-b0c6-4d43-848e-a45531516472	t	feb9dde9-673d-4a20-9e8c-a73f4ff4153d
b5e40cdb-cec3-41ed-9eaf-4ddf79e6897f	dfec81b5-4e64-4c25-b3da-840ed74fe479	9c2ae688-0faa-4879-a0b2-1b7697da3e1c	t	b4ed0cdc-bb93-4de4-a317-a42165a95d6c
b5e40cdb-cec3-41ed-9eaf-4ddf79e6897f	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aff6e573-8c9b-4594-a087-0bcb26878775	t	6c2e0dd0-f6e8-4d9b-a091-1f18d614f3e1
b5e40cdb-cec3-41ed-9eaf-4ddf79e6897f	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	0951f781-9e63-475d-85af-64fa59d0fb5b	t	77558b59-d4b8-4ca3-a885-a4846de5879c
b5e40cdb-cec3-41ed-9eaf-4ddf79e6897f	c12c6228-5e9e-40f3-8a02-dfff40b54390	0923172a-1851-4c43-bf79-98c83ed4c070	t	35b8ab3b-919c-424f-810f-c8fb247a566a
b5e40cdb-cec3-41ed-9eaf-4ddf79e6897f	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	6953bc2c-950e-47a0-bfcc-a022cba30d8f	t	0180b677-8c67-499a-996f-3f421aef8927
b5e40cdb-cec3-41ed-9eaf-4ddf79e6897f	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b	t	10cbea57-b61b-4468-9dee-0575a4c77a5e
b5e40cdb-cec3-41ed-9eaf-4ddf79e6897f	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	107d0e24-7ca8-4342-b1ce-41c4694319fb
b5e40cdb-cec3-41ed-9eaf-4ddf79e6897f	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	9a249cae-f603-4421-9834-b99562dbf4c7	t	e477823a-1541-439b-81c5-e81f7824cf34
b5e40cdb-cec3-41ed-9eaf-4ddf79e6897f	d8518e8a-9d94-4b2d-b389-02b5940c6999	d9c09e44-7f89-44f7-825a-d5fe144f13b2	t	7a335752-8c62-45cf-ba8d-a6a204db1023
b5e40cdb-cec3-41ed-9eaf-4ddf79e6897f	e662abe3-e917-4a6a-ba31-98beb23d7b65	cf32f3e9-1a80-4a97-b137-4c4a4220db23	t	b1bb5d6c-7703-4a5c-b039-102a045e934b
c7dcd601-8197-4f52-b063-de811a089c88	dfec81b5-4e64-4c25-b3da-840ed74fe479	9c2ae688-0faa-4879-a0b2-1b7697da3e1c	t	02fde1a9-1d98-439a-bec0-5b1e95239e28
c7dcd601-8197-4f52-b063-de811a089c88	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aff6e573-8c9b-4594-a087-0bcb26878775	t	9c3ee925-83da-4391-8edd-a60ee3cd3a90
c7dcd601-8197-4f52-b063-de811a089c88	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	d6e8c231-b075-4131-bc21-6339d559fba5	t	59b72412-61b2-4c8a-bed1-6ac1c48c3230
c7dcd601-8197-4f52-b063-de811a089c88	c12c6228-5e9e-40f3-8a02-dfff40b54390	d24967c2-e7dd-4f57-b73c-dd1f25855e09	t	bc3347c4-3572-4840-8179-4d2374744fae
c7dcd601-8197-4f52-b063-de811a089c88	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	84101f0b-dfde-4b02-9044-a126365f8ceb	t	c72107aa-02ab-49d9-97cb-83ad57ac4a17
c7dcd601-8197-4f52-b063-de811a089c88	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b	t	99ad2986-a7ac-4d3a-ba29-c0e5b2e9ee65
c7dcd601-8197-4f52-b063-de811a089c88	760c83f1-b4ba-4d3e-a95f-7fb384567683	9c8976c2-85bb-4dc6-a6c5-9aebd50bbd75	t	a97af3c9-9ae3-4b1c-a492-72677c8a54e6
c7dcd601-8197-4f52-b063-de811a089c88	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	9a249cae-f603-4421-9834-b99562dbf4c7	t	c380fb05-8895-454a-9c6a-3efb6b1b8d0b
c7dcd601-8197-4f52-b063-de811a089c88	d8518e8a-9d94-4b2d-b389-02b5940c6999	d9c09e44-7f89-44f7-825a-d5fe144f13b2	t	75656948-3789-452d-b31a-fa752d1c663d
c7dcd601-8197-4f52-b063-de811a089c88	e662abe3-e917-4a6a-ba31-98beb23d7b65	d57bb896-9c59-4919-8685-9ea68d2c8c43	t	5b1af1e3-9e26-443e-b2b7-f6b879080e3f
a96cd88a-44fa-4242-8288-3e376b07e3b0	dfec81b5-4e64-4c25-b3da-840ed74fe479	3df93ed2-5684-439c-96e9-ca0f9abcbbbe	t	9b6a4c5f-a94b-4250-8af5-0398556e9642
a96cd88a-44fa-4242-8288-3e376b07e3b0	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	7b536784-5177-4dfc-9dda-5e9277ae254c	t	f523322d-4f40-4151-97f6-900e42dff002
a96cd88a-44fa-4242-8288-3e376b07e3b0	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	d6e8c231-b075-4131-bc21-6339d559fba5	t	844e5800-73d7-4f1e-a8a9-d2da3529f039
a96cd88a-44fa-4242-8288-3e376b07e3b0	c12c6228-5e9e-40f3-8a02-dfff40b54390	d24967c2-e7dd-4f57-b73c-dd1f25855e09	t	1b327dc8-cdb4-4b73-8153-76d994ca1ddb
a96cd88a-44fa-4242-8288-3e376b07e3b0	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	84101f0b-dfde-4b02-9044-a126365f8ceb	t	66876308-1db4-4a28-b71f-5964ce561647
a96cd88a-44fa-4242-8288-3e376b07e3b0	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b	t	5f3351c0-4989-47a6-9929-7c97744356a6
a96cd88a-44fa-4242-8288-3e376b07e3b0	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	1d09ad41-ec8b-41d4-99f9-d77b94369e13
a96cd88a-44fa-4242-8288-3e376b07e3b0	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	9a249cae-f603-4421-9834-b99562dbf4c7	t	c79fd418-fafa-41cf-9629-486d201a6d09
a96cd88a-44fa-4242-8288-3e376b07e3b0	d8518e8a-9d94-4b2d-b389-02b5940c6999	67b917d8-da93-4d5d-b970-5ee649fdcad6	t	ddca087f-b012-46f9-9907-8076642056fb
a96cd88a-44fa-4242-8288-3e376b07e3b0	e662abe3-e917-4a6a-ba31-98beb23d7b65	84d3dda2-2de3-4afb-8323-df2cc92ae524	t	60b6e709-0a41-405e-81fa-9b70b030b631
d87fe1dd-9071-474b-b011-c17e9aff2f3d	dfec81b5-4e64-4c25-b3da-840ed74fe479	5cfa7c97-8df6-462d-b709-600502b362c6	t	3bdd485b-a2c5-4dbc-a372-4c5167108150
d87fe1dd-9071-474b-b011-c17e9aff2f3d	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aff6e573-8c9b-4594-a087-0bcb26878775	t	c635416d-1a49-438a-b8bc-b48063dd2fa5
d87fe1dd-9071-474b-b011-c17e9aff2f3d	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	0951f781-9e63-475d-85af-64fa59d0fb5b	t	0c6f9c1e-44c5-4b5f-933d-98e4f8b4ff3f
d87fe1dd-9071-474b-b011-c17e9aff2f3d	c12c6228-5e9e-40f3-8a02-dfff40b54390	d24967c2-e7dd-4f57-b73c-dd1f25855e09	t	b198039b-5f26-4500-b257-45edb46c0504
d87fe1dd-9071-474b-b011-c17e9aff2f3d	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	b47d0358-12a3-488b-81bf-631a05f89a92	t	34a3efda-435c-43f2-a3a8-2d1d9422aa5b
d87fe1dd-9071-474b-b011-c17e9aff2f3d	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	8f1d4e8e-a19c-4065-a4c1-590bc9801959	t	a0445269-9433-4498-9857-b297a5056462
d87fe1dd-9071-474b-b011-c17e9aff2f3d	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	39d9ddd9-4758-4d74-9e7d-9c2f83e4ddbc
d87fe1dd-9071-474b-b011-c17e9aff2f3d	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	9a249cae-f603-4421-9834-b99562dbf4c7	t	02998eb0-bdc4-4d2d-994c-299fd2249121
d87fe1dd-9071-474b-b011-c17e9aff2f3d	d8518e8a-9d94-4b2d-b389-02b5940c6999	b871d075-913f-423a-9e9b-fc4a3d71cfc1	t	da680b62-5c65-4233-88ce-61740d62e731
d87fe1dd-9071-474b-b011-c17e9aff2f3d	e662abe3-e917-4a6a-ba31-98beb23d7b65	cf32f3e9-1a80-4a97-b137-4c4a4220db23	t	c928099c-83de-4dff-abf0-c596d4481743
e7e6bb63-57dd-417c-9caf-2f661786d684	dfec81b5-4e64-4c25-b3da-840ed74fe479	5cfa7c97-8df6-462d-b709-600502b362c6	t	12ac9d9f-5331-4d15-bf33-26e52d1e0162
e7e6bb63-57dd-417c-9caf-2f661786d684	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	7b536784-5177-4dfc-9dda-5e9277ae254c	t	3d138651-c25a-4605-be03-b2118443b581
e7e6bb63-57dd-417c-9caf-2f661786d684	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	d6e8c231-b075-4131-bc21-6339d559fba5	t	b19a2d53-2996-473d-b179-44023b93129b
e7e6bb63-57dd-417c-9caf-2f661786d684	c12c6228-5e9e-40f3-8a02-dfff40b54390	1c6580ec-75c9-4fc7-93b8-4c6aec4758a7	t	39c38227-d1e0-4f8d-b9f7-a259f7ea0cc6
e7e6bb63-57dd-417c-9caf-2f661786d684	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	6953bc2c-950e-47a0-bfcc-a022cba30d8f	t	a94a6b20-7d47-4ebd-9882-c3a6cfd3d1b5
e7e6bb63-57dd-417c-9caf-2f661786d684	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b	t	3b869b25-2b54-484f-a38e-b8730efe0a7f
e7e6bb63-57dd-417c-9caf-2f661786d684	760c83f1-b4ba-4d3e-a95f-7fb384567683	8ea96181-b322-44c5-b3ee-666f849054a9	t	716f9b15-9efe-4472-ab28-9f73147082d5
e7e6bb63-57dd-417c-9caf-2f661786d684	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	9a249cae-f603-4421-9834-b99562dbf4c7	t	ee8fd3f9-96f9-4475-be50-3b3731318c19
e7e6bb63-57dd-417c-9caf-2f661786d684	d8518e8a-9d94-4b2d-b389-02b5940c6999	67b917d8-da93-4d5d-b970-5ee649fdcad6	t	db9e08f4-f6c3-45a9-8c43-ea51cce64fe5
e7e6bb63-57dd-417c-9caf-2f661786d684	e662abe3-e917-4a6a-ba31-98beb23d7b65	cf32f3e9-1a80-4a97-b137-4c4a4220db23	t	cbfe7e24-2741-46b9-96dd-e17501f480b4
6e7446ba-2419-47e9-8f7b-ce86499bf757	dfec81b5-4e64-4c25-b3da-840ed74fe479	c653a915-1fe3-4369-95e5-68ddfe52f731	t	a9053bcf-ba7e-4b6f-83cf-996b01d36c39
6e7446ba-2419-47e9-8f7b-ce86499bf757	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	7b536784-5177-4dfc-9dda-5e9277ae254c	t	d083d33d-cba9-4dd7-be7a-9bbef2a2b1f8
6e7446ba-2419-47e9-8f7b-ce86499bf757	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	d6e8c231-b075-4131-bc21-6339d559fba5	t	33b082ff-38ab-40f7-9e40-4aa018124261
6e7446ba-2419-47e9-8f7b-ce86499bf757	c12c6228-5e9e-40f3-8a02-dfff40b54390	58639124-3c76-4f19-bff9-ac2291cb13d8	t	cb5293aa-2bd8-483d-9384-8fbc41ba707a
6e7446ba-2419-47e9-8f7b-ce86499bf757	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	6953bc2c-950e-47a0-bfcc-a022cba30d8f	t	3069a975-dd1e-4caa-9c43-8bb59d821975
6e7446ba-2419-47e9-8f7b-ce86499bf757	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b	t	dee07883-f4c2-4b48-9418-400edf052dc7
6e7446ba-2419-47e9-8f7b-ce86499bf757	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	01ea5660-9896-482d-806c-a3f9d4175a68
6e7446ba-2419-47e9-8f7b-ce86499bf757	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	d973ef9f-e08c-4d6a-b2f9-2a0537aa6363	t	61abae36-1ecf-43bc-8377-a0dd8a10a55a
6e7446ba-2419-47e9-8f7b-ce86499bf757	d8518e8a-9d94-4b2d-b389-02b5940c6999	580f3892-831c-4dad-bd69-97b89a6c7477	t	2f4101f9-7595-4705-b8b8-4d5c892cab25
6e7446ba-2419-47e9-8f7b-ce86499bf757	e662abe3-e917-4a6a-ba31-98beb23d7b65	cf32f3e9-1a80-4a97-b137-4c4a4220db23	t	3b102584-9004-4bf9-91a6-7d209fbd990c
7881323f-281c-4786-a9c9-6999f30111fa	dfec81b5-4e64-4c25-b3da-840ed74fe479	3df93ed2-5684-439c-96e9-ca0f9abcbbbe	t	4e73201d-20e7-4e0d-9ec8-6af18a0cf0ac
7881323f-281c-4786-a9c9-6999f30111fa	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aff6e573-8c9b-4594-a087-0bcb26878775	t	4498a610-ee55-4166-88ad-d43783d00913
7881323f-281c-4786-a9c9-6999f30111fa	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	4c19838c-74f8-422e-8afa-b5bf2a1b7f5b	t	54c50a44-25b5-47c5-aa1d-7b74ad823d77
7881323f-281c-4786-a9c9-6999f30111fa	c12c6228-5e9e-40f3-8a02-dfff40b54390	0923172a-1851-4c43-bf79-98c83ed4c070	t	4bc4a340-81e2-4cfa-a711-650981319863
7881323f-281c-4786-a9c9-6999f30111fa	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	768044b0-87ce-40c6-87f2-b4b4d2649ba7	t	3d3d9fa3-99ca-4e28-9ce0-ce724a60ac50
7881323f-281c-4786-a9c9-6999f30111fa	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	e1589286-595e-4329-8449-d8e47afe0819	t	4f87e8b5-db77-43a2-8b12-b66d0253e483
7881323f-281c-4786-a9c9-6999f30111fa	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	0ccda259-1973-4e7e-99e1-2a80c2e61904
7881323f-281c-4786-a9c9-6999f30111fa	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	214e7411-c36a-49ff-9652-a1786516408e	t	b297e218-67d8-46f5-a10b-4ead0b0ae772
7881323f-281c-4786-a9c9-6999f30111fa	d8518e8a-9d94-4b2d-b389-02b5940c6999	580f3892-831c-4dad-bd69-97b89a6c7477	t	da71e13f-00c4-4e2a-a2b1-0dd3cdc1b048
7881323f-281c-4786-a9c9-6999f30111fa	e662abe3-e917-4a6a-ba31-98beb23d7b65	84d3dda2-2de3-4afb-8323-df2cc92ae524	t	3f57b6cb-cf7f-44c3-b422-ce5759e24a86
43a4d389-fa73-471b-88ab-0e7679e24bb2	dfec81b5-4e64-4c25-b3da-840ed74fe479	c653a915-1fe3-4369-95e5-68ddfe52f731	t	a13c18a2-3750-41ff-8a0d-285cc2c566e6
43a4d389-fa73-471b-88ab-0e7679e24bb2	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aff6e573-8c9b-4594-a087-0bcb26878775	t	0d7a2e5e-db94-422f-9fde-43f489d36aa2
43a4d389-fa73-471b-88ab-0e7679e24bb2	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	4c19838c-74f8-422e-8afa-b5bf2a1b7f5b	t	77b904c5-d75c-4f47-b449-134f5ae02b52
43a4d389-fa73-471b-88ab-0e7679e24bb2	c12c6228-5e9e-40f3-8a02-dfff40b54390	902d1ed6-72bd-4bb8-844f-d40fb30aa5b4	t	c164df26-fabc-444a-8076-c47834520472
43a4d389-fa73-471b-88ab-0e7679e24bb2	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	b47d0358-12a3-488b-81bf-631a05f89a92	t	3aede639-eb35-4c40-8fdc-4e80dd789d27
43a4d389-fa73-471b-88ab-0e7679e24bb2	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	0b65b045-3f66-47fd-9744-d8e84b73ec91	t	b71531a7-9ece-459c-87ae-8ed06895fa50
43a4d389-fa73-471b-88ab-0e7679e24bb2	760c83f1-b4ba-4d3e-a95f-7fb384567683	9c8976c2-85bb-4dc6-a6c5-9aebd50bbd75	t	a0979bc8-6f53-461c-86ad-c0c4b8d8ee37
43a4d389-fa73-471b-88ab-0e7679e24bb2	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	d973ef9f-e08c-4d6a-b2f9-2a0537aa6363	t	abe15479-7fe7-4a1c-8744-49639d956efd
43a4d389-fa73-471b-88ab-0e7679e24bb2	d8518e8a-9d94-4b2d-b389-02b5940c6999	580f3892-831c-4dad-bd69-97b89a6c7477	t	49e36d9c-e7bd-43a9-8a5b-1dece648d0c0
43a4d389-fa73-471b-88ab-0e7679e24bb2	e662abe3-e917-4a6a-ba31-98beb23d7b65	d57bb896-9c59-4919-8685-9ea68d2c8c43	t	e441e325-bac8-489a-82b1-3442b8c48d04
5e0bc41d-86d4-4cb3-ae36-5cc04d03b12c	dfec81b5-4e64-4c25-b3da-840ed74fe479	9c2ae688-0faa-4879-a0b2-1b7697da3e1c	t	20be2427-b2ab-40a7-ad2e-70ee232111fb
5e0bc41d-86d4-4cb3-ae36-5cc04d03b12c	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	c76a6c5f-932e-4da3-8bca-46510dcf1577	t	62272707-aca1-4f36-9fdd-e9e2fae2e095
5e0bc41d-86d4-4cb3-ae36-5cc04d03b12c	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	d6e8c231-b075-4131-bc21-6339d559fba5	t	bccf3a94-d7db-4452-842f-f49ee5acd138
5e0bc41d-86d4-4cb3-ae36-5cc04d03b12c	c12c6228-5e9e-40f3-8a02-dfff40b54390	902d1ed6-72bd-4bb8-844f-d40fb30aa5b4	t	805f24ce-51be-4892-91d7-dd3703fc6d78
5e0bc41d-86d4-4cb3-ae36-5cc04d03b12c	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	6953bc2c-950e-47a0-bfcc-a022cba30d8f	t	6e05a88c-9358-4dce-b3f3-68b036369a00
5e0bc41d-86d4-4cb3-ae36-5cc04d03b12c	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	8f1d4e8e-a19c-4065-a4c1-590bc9801959	t	3b627743-1868-4d73-a140-8736cd7b7ac5
5e0bc41d-86d4-4cb3-ae36-5cc04d03b12c	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	2d94ee6c-b0c9-4998-81a1-4a90245a67e9
5e0bc41d-86d4-4cb3-ae36-5cc04d03b12c	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	d973ef9f-e08c-4d6a-b2f9-2a0537aa6363	t	3a8db5c1-df57-44a9-8a47-997b36a60d08
5e0bc41d-86d4-4cb3-ae36-5cc04d03b12c	d8518e8a-9d94-4b2d-b389-02b5940c6999	580f3892-831c-4dad-bd69-97b89a6c7477	t	cc58c06b-a1f2-47ae-b3b4-4facf4311d09
5e0bc41d-86d4-4cb3-ae36-5cc04d03b12c	e662abe3-e917-4a6a-ba31-98beb23d7b65	cf32f3e9-1a80-4a97-b137-4c4a4220db23	t	54e3209a-649a-4fb3-b1b8-a5337332634d
d4fc73b2-16b4-4400-aa41-e301356e2707	dfec81b5-4e64-4c25-b3da-840ed74fe479	3df93ed2-5684-439c-96e9-ca0f9abcbbbe	t	297ab2de-2197-47ed-9ba0-3a061f66e62b
d4fc73b2-16b4-4400-aa41-e301356e2707	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	c76a6c5f-932e-4da3-8bca-46510dcf1577	t	08458e97-8767-422f-8af1-3dfc0144333f
d4fc73b2-16b4-4400-aa41-e301356e2707	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	b8ef008c-07a4-4313-8fa1-8ddd7ef430a7	t	c080c6a7-1b8d-4b8f-9df7-411b8f4005c2
d4fc73b2-16b4-4400-aa41-e301356e2707	c12c6228-5e9e-40f3-8a02-dfff40b54390	58639124-3c76-4f19-bff9-ac2291cb13d8	t	67a1b020-d761-41fa-84d5-6b133fddc5de
d4fc73b2-16b4-4400-aa41-e301356e2707	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	84101f0b-dfde-4b02-9044-a126365f8ceb	t	8c0bd8de-1e7e-4935-8d45-b52257acfd99
d4fc73b2-16b4-4400-aa41-e301356e2707	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	e1589286-595e-4329-8449-d8e47afe0819	t	77f7660a-2833-4b70-8de9-8e57892ccee2
d4fc73b2-16b4-4400-aa41-e301356e2707	760c83f1-b4ba-4d3e-a95f-7fb384567683	b597c9aa-ccd7-41f5-b66e-4348fb0d16e9	t	b9178029-6009-4e95-bbf4-287be436b1b6
d4fc73b2-16b4-4400-aa41-e301356e2707	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	d973ef9f-e08c-4d6a-b2f9-2a0537aa6363	t	9393bb15-e875-4255-8dcd-8886c7f62618
d4fc73b2-16b4-4400-aa41-e301356e2707	d8518e8a-9d94-4b2d-b389-02b5940c6999	580f3892-831c-4dad-bd69-97b89a6c7477	t	95a6abed-d09d-4e72-b994-2fcfdf8881ac
d4fc73b2-16b4-4400-aa41-e301356e2707	e662abe3-e917-4a6a-ba31-98beb23d7b65	cf32f3e9-1a80-4a97-b137-4c4a4220db23	t	ebabfe2d-8d01-4106-96b6-c2442779a5c3
c3fe0bc2-0835-4768-beec-7507ea6da5ed	dfec81b5-4e64-4c25-b3da-840ed74fe479	9c2ae688-0faa-4879-a0b2-1b7697da3e1c	t	d84dc221-b8dc-41bc-8a2e-07ece1f37b5f
c3fe0bc2-0835-4768-beec-7507ea6da5ed	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	c76a6c5f-932e-4da3-8bca-46510dcf1577	t	542bd0f9-a815-4848-b7f5-7760ad8b9439
c3fe0bc2-0835-4768-beec-7507ea6da5ed	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	b8ef008c-07a4-4313-8fa1-8ddd7ef430a7	t	635b397b-ca05-4162-b565-0529a11e14d0
c3fe0bc2-0835-4768-beec-7507ea6da5ed	c12c6228-5e9e-40f3-8a02-dfff40b54390	1c6580ec-75c9-4fc7-93b8-4c6aec4758a7	t	b1f02f15-7e81-47f4-b5d2-28649e6e8948
c3fe0bc2-0835-4768-beec-7507ea6da5ed	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	6953bc2c-950e-47a0-bfcc-a022cba30d8f	t	12a2dd22-12d0-4007-a7ed-42eb53bdcfba
c3fe0bc2-0835-4768-beec-7507ea6da5ed	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	8f1d4e8e-a19c-4065-a4c1-590bc9801959	t	3a8701e6-a455-490a-b095-85dca8717987
c3fe0bc2-0835-4768-beec-7507ea6da5ed	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	18c475ca-8615-4021-bcd3-dec2182d7f64
c3fe0bc2-0835-4768-beec-7507ea6da5ed	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	d973ef9f-e08c-4d6a-b2f9-2a0537aa6363	t	ca41b107-b265-4572-b2d9-5ac19573104c
c3fe0bc2-0835-4768-beec-7507ea6da5ed	d8518e8a-9d94-4b2d-b389-02b5940c6999	580f3892-831c-4dad-bd69-97b89a6c7477	t	b321e315-76a3-4357-a9ea-338b2ef7bd53
c3fe0bc2-0835-4768-beec-7507ea6da5ed	e662abe3-e917-4a6a-ba31-98beb23d7b65	d57bb896-9c59-4919-8685-9ea68d2c8c43	t	1b638d29-1d06-4faa-976e-7e1f298433bf
a64005db-8edc-4eb3-af74-14c2b33c7fbb	dfec81b5-4e64-4c25-b3da-840ed74fe479	c653a915-1fe3-4369-95e5-68ddfe52f731	t	197d2b0b-5cfb-4c52-98be-9f271e60c1b8
a64005db-8edc-4eb3-af74-14c2b33c7fbb	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aff6e573-8c9b-4594-a087-0bcb26878775	t	ef483062-5241-4a54-bd5a-8194d8295359
a64005db-8edc-4eb3-af74-14c2b33c7fbb	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	0951f781-9e63-475d-85af-64fa59d0fb5b	t	e66225ce-4fac-4120-a715-16b340e42a28
a64005db-8edc-4eb3-af74-14c2b33c7fbb	c12c6228-5e9e-40f3-8a02-dfff40b54390	d24967c2-e7dd-4f57-b73c-dd1f25855e09	t	d96a44ab-61f6-44d8-bce1-d967c45d4d4c
a64005db-8edc-4eb3-af74-14c2b33c7fbb	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	bf1fb474-6d16-49a3-9592-e443b7aa45e8	t	a61fd39a-fa21-41fe-a63c-79f2711074a1
a64005db-8edc-4eb3-af74-14c2b33c7fbb	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	0b65b045-3f66-47fd-9744-d8e84b73ec91	t	406b5597-c533-4e5b-931a-bc89e8a56826
a64005db-8edc-4eb3-af74-14c2b33c7fbb	760c83f1-b4ba-4d3e-a95f-7fb384567683	8ea96181-b322-44c5-b3ee-666f849054a9	t	0dbc57f1-7df8-4135-baf7-983c77e0e82f
a64005db-8edc-4eb3-af74-14c2b33c7fbb	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	214e7411-c36a-49ff-9652-a1786516408e	t	1dbaf4da-63a6-48b2-9ac0-9c2e27da2637
a64005db-8edc-4eb3-af74-14c2b33c7fbb	d8518e8a-9d94-4b2d-b389-02b5940c6999	580f3892-831c-4dad-bd69-97b89a6c7477	t	5e95c7a4-49c4-40fc-a3ff-260cd53366b1
a64005db-8edc-4eb3-af74-14c2b33c7fbb	e662abe3-e917-4a6a-ba31-98beb23d7b65	21064d03-b0c6-4d43-848e-a45531516472	t	614d3eaf-f8be-4ceb-b810-20d0bbd718a5
d667e1c5-84fc-4ed9-b2ec-82bc51090a8e	dfec81b5-4e64-4c25-b3da-840ed74fe479	3df93ed2-5684-439c-96e9-ca0f9abcbbbe	t	e0cf19a2-89c4-468b-a917-f2c54d424d5f
d667e1c5-84fc-4ed9-b2ec-82bc51090a8e	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	7b536784-5177-4dfc-9dda-5e9277ae254c	t	9b9acc20-4654-4863-b9da-9e6d450be447
d667e1c5-84fc-4ed9-b2ec-82bc51090a8e	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	b8ef008c-07a4-4313-8fa1-8ddd7ef430a7	t	379b657c-a5d7-4a78-b9d6-c282303721a8
d667e1c5-84fc-4ed9-b2ec-82bc51090a8e	c12c6228-5e9e-40f3-8a02-dfff40b54390	0923172a-1851-4c43-bf79-98c83ed4c070	t	76e75b0c-4041-4081-be66-40cd9754e850
d667e1c5-84fc-4ed9-b2ec-82bc51090a8e	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	6953bc2c-950e-47a0-bfcc-a022cba30d8f	t	4c8ef110-8d4c-4d22-bd88-5624ff873839
d667e1c5-84fc-4ed9-b2ec-82bc51090a8e	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b	t	6927c4e5-5936-4343-bd92-7809949ed309
d667e1c5-84fc-4ed9-b2ec-82bc51090a8e	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	0912a8f3-47e7-44b4-8636-5146263aa88c
d667e1c5-84fc-4ed9-b2ec-82bc51090a8e	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	9a249cae-f603-4421-9834-b99562dbf4c7	t	a6218f35-e4dc-4acd-b098-24676a4d299f
d667e1c5-84fc-4ed9-b2ec-82bc51090a8e	d8518e8a-9d94-4b2d-b389-02b5940c6999	580f3892-831c-4dad-bd69-97b89a6c7477	t	2f4d255e-e331-4acc-9f3a-3c1efcf0e308
d667e1c5-84fc-4ed9-b2ec-82bc51090a8e	e662abe3-e917-4a6a-ba31-98beb23d7b65	cf32f3e9-1a80-4a97-b137-4c4a4220db23	t	1ec5665b-4235-4713-ad6d-306e3ab8245d
17e8f24e-1e2d-4e76-96d0-50af453fac6c	dfec81b5-4e64-4c25-b3da-840ed74fe479	e780d59f-d680-41c1-82f3-d0d77020efe3	t	21b6dc13-1a71-4b75-821d-45ea89c4218a
17e8f24e-1e2d-4e76-96d0-50af453fac6c	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aff6e573-8c9b-4594-a087-0bcb26878775	t	56b97336-3b3f-42bf-bed5-197b436efe05
17e8f24e-1e2d-4e76-96d0-50af453fac6c	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	d6e8c231-b075-4131-bc21-6339d559fba5	t	4dca6585-2d63-4212-98ac-ee3ca41cd42d
17e8f24e-1e2d-4e76-96d0-50af453fac6c	c12c6228-5e9e-40f3-8a02-dfff40b54390	58639124-3c76-4f19-bff9-ac2291cb13d8	t	48ecf839-e16e-4b37-91fb-996a501a0008
17e8f24e-1e2d-4e76-96d0-50af453fac6c	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	6953bc2c-950e-47a0-bfcc-a022cba30d8f	t	d350b39b-12a2-4239-813d-7677dff40f97
17e8f24e-1e2d-4e76-96d0-50af453fac6c	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	e1589286-595e-4329-8449-d8e47afe0819	t	0f82a83e-258c-4157-87d9-1bcb149296c2
17e8f24e-1e2d-4e76-96d0-50af453fac6c	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	a71e402a-6b7e-4739-8366-e28fd9b410a9
17e8f24e-1e2d-4e76-96d0-50af453fac6c	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	214e7411-c36a-49ff-9652-a1786516408e	t	b5bb0283-b401-4b0b-8d6b-4e4c844a8b9f
17e8f24e-1e2d-4e76-96d0-50af453fac6c	d8518e8a-9d94-4b2d-b389-02b5940c6999	67b917d8-da93-4d5d-b970-5ee649fdcad6	t	1b5952c5-03a6-4d68-8137-0eaa359a7b1c
17e8f24e-1e2d-4e76-96d0-50af453fac6c	e662abe3-e917-4a6a-ba31-98beb23d7b65	d57bb896-9c59-4919-8685-9ea68d2c8c43	t	733f5947-c2e3-40f5-a415-c5a969fd26b4
953af5bc-f2ff-42ba-a3d7-6222c5a02a10	dfec81b5-4e64-4c25-b3da-840ed74fe479	5cfa7c97-8df6-462d-b709-600502b362c6	t	df3a55c6-c1c4-4a51-bff7-463bc9d083c0
953af5bc-f2ff-42ba-a3d7-6222c5a02a10	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aff6e573-8c9b-4594-a087-0bcb26878775	t	578f1a51-3daf-469b-81c9-dd2d04cbf950
953af5bc-f2ff-42ba-a3d7-6222c5a02a10	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	0951f781-9e63-475d-85af-64fa59d0fb5b	t	4fd64665-fd41-45c6-9332-d72044f92791
953af5bc-f2ff-42ba-a3d7-6222c5a02a10	c12c6228-5e9e-40f3-8a02-dfff40b54390	d24967c2-e7dd-4f57-b73c-dd1f25855e09	t	d8c63842-414b-48d2-a251-8ed3ae26cd7a
953af5bc-f2ff-42ba-a3d7-6222c5a02a10	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	84101f0b-dfde-4b02-9044-a126365f8ceb	t	689388c5-0355-4f17-bfd3-982983180a3b
953af5bc-f2ff-42ba-a3d7-6222c5a02a10	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	e1589286-595e-4329-8449-d8e47afe0819	t	29f05408-8ff8-49de-a0cc-1a2e23bf58ff
953af5bc-f2ff-42ba-a3d7-6222c5a02a10	760c83f1-b4ba-4d3e-a95f-7fb384567683	9c8976c2-85bb-4dc6-a6c5-9aebd50bbd75	t	64c7197d-2f43-49c4-a248-b98f6fee61c5
953af5bc-f2ff-42ba-a3d7-6222c5a02a10	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	214e7411-c36a-49ff-9652-a1786516408e	t	c9b50d56-0389-438c-bcb4-c1dec5a4b749
953af5bc-f2ff-42ba-a3d7-6222c5a02a10	d8518e8a-9d94-4b2d-b389-02b5940c6999	d9c09e44-7f89-44f7-825a-d5fe144f13b2	t	dbfb1a9a-d875-4f8c-a46a-e75861cda4d5
953af5bc-f2ff-42ba-a3d7-6222c5a02a10	e662abe3-e917-4a6a-ba31-98beb23d7b65	cf32f3e9-1a80-4a97-b137-4c4a4220db23	t	aab089dc-c7ee-4098-8e73-3ab0b70426df
e3c4eb1d-4254-44f3-9fc0-7f8e14e8d265	dfec81b5-4e64-4c25-b3da-840ed74fe479	e780d59f-d680-41c1-82f3-d0d77020efe3	t	147f501a-e638-4c37-a1d5-f6a925e86668
e3c4eb1d-4254-44f3-9fc0-7f8e14e8d265	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aa1fd777-f390-4306-a597-3fcab3a1b67e	t	cb5bc395-d4b3-4314-9542-dd6ca8cae5ad
e3c4eb1d-4254-44f3-9fc0-7f8e14e8d265	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	4c19838c-74f8-422e-8afa-b5bf2a1b7f5b	t	524b199c-e34c-41ac-8e21-e33e896624a9
e3c4eb1d-4254-44f3-9fc0-7f8e14e8d265	c12c6228-5e9e-40f3-8a02-dfff40b54390	902d1ed6-72bd-4bb8-844f-d40fb30aa5b4	t	52a6cfb4-fe30-4d1c-8cdf-0a4183da0765
e3c4eb1d-4254-44f3-9fc0-7f8e14e8d265	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	b47d0358-12a3-488b-81bf-631a05f89a92	t	dbf2ce78-1353-465c-b987-bdb9e1ce048b
e3c4eb1d-4254-44f3-9fc0-7f8e14e8d265	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b	t	84a3cbde-3a9d-4081-b441-0be59ff39b9c
e3c4eb1d-4254-44f3-9fc0-7f8e14e8d265	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	d93b3b4a-5a6a-4d4d-9796-ae04eee62bf1
e3c4eb1d-4254-44f3-9fc0-7f8e14e8d265	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	9a249cae-f603-4421-9834-b99562dbf4c7	t	b8a81849-36f5-4578-bfe0-c3d2ea103086
e3c4eb1d-4254-44f3-9fc0-7f8e14e8d265	d8518e8a-9d94-4b2d-b389-02b5940c6999	67b917d8-da93-4d5d-b970-5ee649fdcad6	t	d1173c76-41f4-4a4a-af2e-c486dea16e76
e3c4eb1d-4254-44f3-9fc0-7f8e14e8d265	e662abe3-e917-4a6a-ba31-98beb23d7b65	cf32f3e9-1a80-4a97-b137-4c4a4220db23	t	70d8599a-d7b9-44ca-90ed-b1910fa8607d
7bdd25cf-658c-45a9-b244-d3d7a19395ed	dfec81b5-4e64-4c25-b3da-840ed74fe479	e780d59f-d680-41c1-82f3-d0d77020efe3	t	e1644cc7-ddf4-4924-847e-1fc1a38f8dca
7bdd25cf-658c-45a9-b244-d3d7a19395ed	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	c76a6c5f-932e-4da3-8bca-46510dcf1577	t	10d99b20-150f-4165-8c87-b1455d8906ef
7bdd25cf-658c-45a9-b244-d3d7a19395ed	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	d6e8c231-b075-4131-bc21-6339d559fba5	t	7a76e4f3-26cd-4f81-9de5-204e55f24b50
7bdd25cf-658c-45a9-b244-d3d7a19395ed	c12c6228-5e9e-40f3-8a02-dfff40b54390	1c6580ec-75c9-4fc7-93b8-4c6aec4758a7	t	58fdade3-cdc2-4103-be5a-f37608098523
7bdd25cf-658c-45a9-b244-d3d7a19395ed	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	bf1fb474-6d16-49a3-9592-e443b7aa45e8	t	b8fe8217-e6f3-4edd-8474-ee1e8f719132
7bdd25cf-658c-45a9-b244-d3d7a19395ed	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	8f1d4e8e-a19c-4065-a4c1-590bc9801959	t	e082a3d2-e6f9-463b-9884-dff46446916e
7bdd25cf-658c-45a9-b244-d3d7a19395ed	760c83f1-b4ba-4d3e-a95f-7fb384567683	9c8976c2-85bb-4dc6-a6c5-9aebd50bbd75	t	5f99f899-6d20-49f5-bda5-5d78a91fbf73
7bdd25cf-658c-45a9-b244-d3d7a19395ed	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	9a249cae-f603-4421-9834-b99562dbf4c7	t	ec72daad-6cf4-4900-bbdb-0d6ccd019c3a
7bdd25cf-658c-45a9-b244-d3d7a19395ed	d8518e8a-9d94-4b2d-b389-02b5940c6999	b871d075-913f-423a-9e9b-fc4a3d71cfc1	t	e596e6c3-6104-4fdb-a6b2-a48bc7bbd49c
7bdd25cf-658c-45a9-b244-d3d7a19395ed	e662abe3-e917-4a6a-ba31-98beb23d7b65	d57bb896-9c59-4919-8685-9ea68d2c8c43	t	10939900-68ec-4e8e-ab13-d69bcd99e9de
1c5f2200-93f4-4706-b360-47aebb41293c	dfec81b5-4e64-4c25-b3da-840ed74fe479	c653a915-1fe3-4369-95e5-68ddfe52f731	t	5ffafe2c-9ba4-46a7-9035-7f9fbe8e12cd
1c5f2200-93f4-4706-b360-47aebb41293c	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aa1fd777-f390-4306-a597-3fcab3a1b67e	t	165fe0f7-bae0-449b-9963-46d97bb72ddc
1c5f2200-93f4-4706-b360-47aebb41293c	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	0951f781-9e63-475d-85af-64fa59d0fb5b	t	b84f387b-23d6-4cde-9f91-a2eb94b6de26
1c5f2200-93f4-4706-b360-47aebb41293c	c12c6228-5e9e-40f3-8a02-dfff40b54390	1c6580ec-75c9-4fc7-93b8-4c6aec4758a7	t	ba0cc40e-8a91-459d-91fb-30214f649798
1c5f2200-93f4-4706-b360-47aebb41293c	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	84101f0b-dfde-4b02-9044-a126365f8ceb	t	5dc9040a-65ac-48c1-a01e-d4ef75c7a900
1c5f2200-93f4-4706-b360-47aebb41293c	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b	t	5bd0e3aa-5dfb-4484-8606-c1c281d97588
1c5f2200-93f4-4706-b360-47aebb41293c	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	9ca382a9-19bb-40ee-b547-0941607c63b7
1c5f2200-93f4-4706-b360-47aebb41293c	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	9a249cae-f603-4421-9834-b99562dbf4c7	t	8a3bc182-b58d-46c1-be9e-1184ff817408
1c5f2200-93f4-4706-b360-47aebb41293c	d8518e8a-9d94-4b2d-b389-02b5940c6999	580f3892-831c-4dad-bd69-97b89a6c7477	t	1c26d982-c760-4aab-9bfd-c84812a8888d
1c5f2200-93f4-4706-b360-47aebb41293c	e662abe3-e917-4a6a-ba31-98beb23d7b65	cf32f3e9-1a80-4a97-b137-4c4a4220db23	t	a6b20c0e-4575-4cbd-9d24-6419aa13adb9
19ee703b-523b-4a78-9ee9-18a76857360d	dfec81b5-4e64-4c25-b3da-840ed74fe479	9c2ae688-0faa-4879-a0b2-1b7697da3e1c	t	17119fbd-bd18-4bb4-a7fa-1546a652f9ad
19ee703b-523b-4a78-9ee9-18a76857360d	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aff6e573-8c9b-4594-a087-0bcb26878775	t	e2fc45c8-0629-44bb-a31b-9b300429ac64
19ee703b-523b-4a78-9ee9-18a76857360d	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	b8ef008c-07a4-4313-8fa1-8ddd7ef430a7	t	f8d274af-35db-4097-98ff-180c0f86e7ea
19ee703b-523b-4a78-9ee9-18a76857360d	c12c6228-5e9e-40f3-8a02-dfff40b54390	d24967c2-e7dd-4f57-b73c-dd1f25855e09	t	d7312512-7195-4a2b-a186-f2ef39d10e7b
19ee703b-523b-4a78-9ee9-18a76857360d	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	6953bc2c-950e-47a0-bfcc-a022cba30d8f	t	dac4edd4-2600-48ac-aaff-ab06ae6a5cc3
19ee703b-523b-4a78-9ee9-18a76857360d	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b	t	fa6c28ff-bb5d-4223-86d7-90b061e63190
19ee703b-523b-4a78-9ee9-18a76857360d	760c83f1-b4ba-4d3e-a95f-7fb384567683	9c8976c2-85bb-4dc6-a6c5-9aebd50bbd75	t	a92625e0-8b6b-48a4-9727-c21b95d032b5
19ee703b-523b-4a78-9ee9-18a76857360d	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	d973ef9f-e08c-4d6a-b2f9-2a0537aa6363	t	0f41cade-788a-4e3d-9695-ab8295c53b28
19ee703b-523b-4a78-9ee9-18a76857360d	d8518e8a-9d94-4b2d-b389-02b5940c6999	67b917d8-da93-4d5d-b970-5ee649fdcad6	t	9290b41a-7617-4dac-aee0-b177e3e444d5
19ee703b-523b-4a78-9ee9-18a76857360d	e662abe3-e917-4a6a-ba31-98beb23d7b65	d57bb896-9c59-4919-8685-9ea68d2c8c43	t	4233d60f-2f68-4180-867e-d6efb4f9cd9e
c58e6c75-0749-41da-924c-63915f284e0a	dfec81b5-4e64-4c25-b3da-840ed74fe479	5cfa7c97-8df6-462d-b709-600502b362c6	t	ed76df0f-547a-40f2-8a66-00079d8f86c1
c58e6c75-0749-41da-924c-63915f284e0a	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	c76a6c5f-932e-4da3-8bca-46510dcf1577	t	b5c91770-604b-49bc-b742-b398d511eae6
c58e6c75-0749-41da-924c-63915f284e0a	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	0951f781-9e63-475d-85af-64fa59d0fb5b	t	670734f2-1a0d-4ee4-8f20-9bf1c1c92394
c58e6c75-0749-41da-924c-63915f284e0a	c12c6228-5e9e-40f3-8a02-dfff40b54390	0923172a-1851-4c43-bf79-98c83ed4c070	t	f84b7058-48c8-41e3-9ba4-39b0d598af05
c58e6c75-0749-41da-924c-63915f284e0a	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	84101f0b-dfde-4b02-9044-a126365f8ceb	t	2d3b4fa0-5a55-4db3-937f-c9f01195679f
c58e6c75-0749-41da-924c-63915f284e0a	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	0b65b045-3f66-47fd-9744-d8e84b73ec91	t	4e950a33-7f81-4be2-9e4c-428d0407cd73
c58e6c75-0749-41da-924c-63915f284e0a	760c83f1-b4ba-4d3e-a95f-7fb384567683	8ea96181-b322-44c5-b3ee-666f849054a9	t	c6fc94dd-3c97-4130-9ab0-9c99d5ff6a38
c58e6c75-0749-41da-924c-63915f284e0a	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	d973ef9f-e08c-4d6a-b2f9-2a0537aa6363	t	1676afa4-5e19-48b2-b6bf-c253b028b913
c58e6c75-0749-41da-924c-63915f284e0a	d8518e8a-9d94-4b2d-b389-02b5940c6999	d9c09e44-7f89-44f7-825a-d5fe144f13b2	t	16e4b46a-018f-4a1d-8429-de5446156201
c58e6c75-0749-41da-924c-63915f284e0a	e662abe3-e917-4a6a-ba31-98beb23d7b65	d57bb896-9c59-4919-8685-9ea68d2c8c43	t	6aa76276-4f50-49db-9d9b-3b8ae7028cd0
771b3e55-9b8b-4708-b15e-36963d28ce9f	dfec81b5-4e64-4c25-b3da-840ed74fe479	9c2ae688-0faa-4879-a0b2-1b7697da3e1c	t	68692cbc-6291-4689-8705-98459bf8160a
771b3e55-9b8b-4708-b15e-36963d28ce9f	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	c76a6c5f-932e-4da3-8bca-46510dcf1577	t	3080ae89-0d3c-4002-b6ea-a77baa200daa
771b3e55-9b8b-4708-b15e-36963d28ce9f	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	4c19838c-74f8-422e-8afa-b5bf2a1b7f5b	t	e6ddf83f-541a-4512-9c1b-f8858fc13571
771b3e55-9b8b-4708-b15e-36963d28ce9f	c12c6228-5e9e-40f3-8a02-dfff40b54390	58639124-3c76-4f19-bff9-ac2291cb13d8	t	2c8a800e-2a14-43cb-bc59-b97956c9505a
771b3e55-9b8b-4708-b15e-36963d28ce9f	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	6953bc2c-950e-47a0-bfcc-a022cba30d8f	t	8adf6784-8286-4d88-a1b6-b3941b02db2a
771b3e55-9b8b-4708-b15e-36963d28ce9f	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b	t	bd574031-9b50-469a-8100-e25ff50196bd
771b3e55-9b8b-4708-b15e-36963d28ce9f	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	9f601a83-a281-4ffb-a2eb-e51930cb9d9b
771b3e55-9b8b-4708-b15e-36963d28ce9f	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	31d29333-284e-4e29-a133-98d761d33360	t	0a1ffb42-591f-4cf9-8438-389803045711
771b3e55-9b8b-4708-b15e-36963d28ce9f	d8518e8a-9d94-4b2d-b389-02b5940c6999	580f3892-831c-4dad-bd69-97b89a6c7477	t	60cc8261-10f6-4003-9133-6a621535af44
771b3e55-9b8b-4708-b15e-36963d28ce9f	e662abe3-e917-4a6a-ba31-98beb23d7b65	84d3dda2-2de3-4afb-8323-df2cc92ae524	t	fff2af07-75e5-4472-a207-fc2e22a918f7
46c40eb0-ca03-401e-9ed9-ae8c90173fc5	dfec81b5-4e64-4c25-b3da-840ed74fe479	c653a915-1fe3-4369-95e5-68ddfe52f731	t	9520440f-b7c6-4bbb-9447-efbe8d69d9d2
46c40eb0-ca03-401e-9ed9-ae8c90173fc5	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	c76a6c5f-932e-4da3-8bca-46510dcf1577	t	4d6fc139-be4d-4422-9840-84bac639fc80
46c40eb0-ca03-401e-9ed9-ae8c90173fc5	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	d6e8c231-b075-4131-bc21-6339d559fba5	t	1e4529cf-051a-47a3-a97b-d684484ac047
46c40eb0-ca03-401e-9ed9-ae8c90173fc5	c12c6228-5e9e-40f3-8a02-dfff40b54390	1c6580ec-75c9-4fc7-93b8-4c6aec4758a7	t	d284be24-3bff-4299-a152-4a5a9f379fcd
46c40eb0-ca03-401e-9ed9-ae8c90173fc5	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	6953bc2c-950e-47a0-bfcc-a022cba30d8f	t	93ec10be-b9db-4fbf-8232-94fbb4bab14b
46c40eb0-ca03-401e-9ed9-ae8c90173fc5	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b	t	cd3dd229-5a2f-4485-889b-5657e880cf1f
46c40eb0-ca03-401e-9ed9-ae8c90173fc5	760c83f1-b4ba-4d3e-a95f-7fb384567683	b597c9aa-ccd7-41f5-b66e-4348fb0d16e9	t	376ffd9d-2518-4434-a22f-addcada378ae
46c40eb0-ca03-401e-9ed9-ae8c90173fc5	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	214e7411-c36a-49ff-9652-a1786516408e	t	73f4fa2f-9fcb-4f65-a278-cf0af7f268d8
46c40eb0-ca03-401e-9ed9-ae8c90173fc5	d8518e8a-9d94-4b2d-b389-02b5940c6999	67b917d8-da93-4d5d-b970-5ee649fdcad6	t	f22e9b9b-ec70-4fa0-8b84-5def472587aa
46c40eb0-ca03-401e-9ed9-ae8c90173fc5	e662abe3-e917-4a6a-ba31-98beb23d7b65	cf32f3e9-1a80-4a97-b137-4c4a4220db23	t	ddbf92e3-2fe0-4d4b-a236-4c1472c4b378
17d27de7-f7b8-4782-9420-150200cc9cad	dfec81b5-4e64-4c25-b3da-840ed74fe479	9c2ae688-0faa-4879-a0b2-1b7697da3e1c	t	8cfc63f6-8052-41e2-8014-774cb4dd9cfd
17d27de7-f7b8-4782-9420-150200cc9cad	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aff6e573-8c9b-4594-a087-0bcb26878775	t	2b47bf43-2da1-4649-a022-5eb73ad86e2e
17d27de7-f7b8-4782-9420-150200cc9cad	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	d6e8c231-b075-4131-bc21-6339d559fba5	t	96f9b8d5-6797-45fc-92fd-06371970f7b4
17d27de7-f7b8-4782-9420-150200cc9cad	c12c6228-5e9e-40f3-8a02-dfff40b54390	902d1ed6-72bd-4bb8-844f-d40fb30aa5b4	t	c039cad6-cd89-4d26-8171-2abbb40916a1
17d27de7-f7b8-4782-9420-150200cc9cad	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	84101f0b-dfde-4b02-9044-a126365f8ceb	t	12fe4aaa-1631-4580-89d1-8a8768a16827
17d27de7-f7b8-4782-9420-150200cc9cad	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	e1589286-595e-4329-8449-d8e47afe0819	t	1985be94-f301-4f6a-9e99-8bd0fbfc6c2a
17d27de7-f7b8-4782-9420-150200cc9cad	760c83f1-b4ba-4d3e-a95f-7fb384567683	9c8976c2-85bb-4dc6-a6c5-9aebd50bbd75	t	68e161cc-ffe9-41a0-9fa9-35698be7b39f
17d27de7-f7b8-4782-9420-150200cc9cad	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	214e7411-c36a-49ff-9652-a1786516408e	t	45f504db-a75d-46cb-959f-95fa150e9573
17d27de7-f7b8-4782-9420-150200cc9cad	d8518e8a-9d94-4b2d-b389-02b5940c6999	67b917d8-da93-4d5d-b970-5ee649fdcad6	t	0e12805c-a995-44e7-aed4-a1b0bac7cd27
17d27de7-f7b8-4782-9420-150200cc9cad	e662abe3-e917-4a6a-ba31-98beb23d7b65	cf32f3e9-1a80-4a97-b137-4c4a4220db23	t	2ee44d7d-19a1-496e-85f0-5c44a0718704
37221abd-06e3-469c-9f0e-7bf3726d403e	dfec81b5-4e64-4c25-b3da-840ed74fe479	5cfa7c97-8df6-462d-b709-600502b362c6	t	d697a3f3-a1b9-4025-bf88-b08446afe6d7
37221abd-06e3-469c-9f0e-7bf3726d403e	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	7b536784-5177-4dfc-9dda-5e9277ae254c	t	752cc95d-2a3b-4715-b3f4-313e68455853
37221abd-06e3-469c-9f0e-7bf3726d403e	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	d6e8c231-b075-4131-bc21-6339d559fba5	t	a28373ad-315e-4eee-ba90-4610d4728851
37221abd-06e3-469c-9f0e-7bf3726d403e	c12c6228-5e9e-40f3-8a02-dfff40b54390	1c6580ec-75c9-4fc7-93b8-4c6aec4758a7	t	9f678794-31be-455f-880a-65152b3769b5
37221abd-06e3-469c-9f0e-7bf3726d403e	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	84101f0b-dfde-4b02-9044-a126365f8ceb	t	567cc5f7-c6ee-4c4d-a738-643089dce4bf
37221abd-06e3-469c-9f0e-7bf3726d403e	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	8f1d4e8e-a19c-4065-a4c1-590bc9801959	t	b33e9d3c-69f5-4713-b0de-ee6c462ab01d
37221abd-06e3-469c-9f0e-7bf3726d403e	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	c4426806-3b8c-4204-81cb-74ce8c37db00
37221abd-06e3-469c-9f0e-7bf3726d403e	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	d973ef9f-e08c-4d6a-b2f9-2a0537aa6363	t	6fce7492-6c63-4a72-8791-fc4035a91f2d
37221abd-06e3-469c-9f0e-7bf3726d403e	d8518e8a-9d94-4b2d-b389-02b5940c6999	67b917d8-da93-4d5d-b970-5ee649fdcad6	t	ec2c44f1-d92b-41db-950f-f9a36fb4bbe4
37221abd-06e3-469c-9f0e-7bf3726d403e	e662abe3-e917-4a6a-ba31-98beb23d7b65	84d3dda2-2de3-4afb-8323-df2cc92ae524	t	4d91779d-fd95-4851-89b7-80134cb85bce
d4ad4fa2-a949-4857-a0d2-172852249913	dfec81b5-4e64-4c25-b3da-840ed74fe479	c653a915-1fe3-4369-95e5-68ddfe52f731	t	e6130e71-8367-4feb-96a2-c4dcd31ada29
d4ad4fa2-a949-4857-a0d2-172852249913	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aff6e573-8c9b-4594-a087-0bcb26878775	t	cf324f65-9016-4b8b-8917-66c1b45e5c9e
d4ad4fa2-a949-4857-a0d2-172852249913	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	b8ef008c-07a4-4313-8fa1-8ddd7ef430a7	t	dc07c23f-13f0-4f80-817e-06dbdd60b771
d4ad4fa2-a949-4857-a0d2-172852249913	c12c6228-5e9e-40f3-8a02-dfff40b54390	1c6580ec-75c9-4fc7-93b8-4c6aec4758a7	t	aa2d8ff6-1be9-4055-88e4-c024e9a33b56
d4ad4fa2-a949-4857-a0d2-172852249913	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	84101f0b-dfde-4b02-9044-a126365f8ceb	t	56e63535-f96a-405c-8a63-a8f8f6a08785
d4ad4fa2-a949-4857-a0d2-172852249913	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	e1589286-595e-4329-8449-d8e47afe0819	t	172cd8c4-4952-40ab-8473-c63f0dedef5a
d4ad4fa2-a949-4857-a0d2-172852249913	760c83f1-b4ba-4d3e-a95f-7fb384567683	8ea96181-b322-44c5-b3ee-666f849054a9	t	613024b4-80b3-46af-9d6c-01d7a4ee8cae
d4ad4fa2-a949-4857-a0d2-172852249913	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	214e7411-c36a-49ff-9652-a1786516408e	t	20f7a868-990f-42af-9799-7044a022d919
d4ad4fa2-a949-4857-a0d2-172852249913	d8518e8a-9d94-4b2d-b389-02b5940c6999	b871d075-913f-423a-9e9b-fc4a3d71cfc1	t	8f49eee8-31cc-4ba9-86c7-b7fd85c1d58f
d4ad4fa2-a949-4857-a0d2-172852249913	e662abe3-e917-4a6a-ba31-98beb23d7b65	d57bb896-9c59-4919-8685-9ea68d2c8c43	t	1d277eea-40c5-4fe5-b42b-e9fa598f0064
d4e35cb5-059d-4a14-aba8-3214057042d2	dfec81b5-4e64-4c25-b3da-840ed74fe479	9c2ae688-0faa-4879-a0b2-1b7697da3e1c	t	f406ded0-5da5-45ea-a9d4-5178cc0170bf
d4e35cb5-059d-4a14-aba8-3214057042d2	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	c76a6c5f-932e-4da3-8bca-46510dcf1577	t	eedd13e8-8a2a-4674-8968-4538cf70f974
d4e35cb5-059d-4a14-aba8-3214057042d2	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	4c19838c-74f8-422e-8afa-b5bf2a1b7f5b	t	a3332a05-8a72-497b-91fc-af47ace743fb
d4e35cb5-059d-4a14-aba8-3214057042d2	c12c6228-5e9e-40f3-8a02-dfff40b54390	d24967c2-e7dd-4f57-b73c-dd1f25855e09	t	d5bbedbe-15e4-4270-a789-237379f8258d
d4e35cb5-059d-4a14-aba8-3214057042d2	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	84101f0b-dfde-4b02-9044-a126365f8ceb	t	214cb125-0d99-4c12-a88f-6341a27969d4
d4e35cb5-059d-4a14-aba8-3214057042d2	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	8f1d4e8e-a19c-4065-a4c1-590bc9801959	t	1a723fa4-89ae-4d32-bb4c-b2205519eef8
d4e35cb5-059d-4a14-aba8-3214057042d2	760c83f1-b4ba-4d3e-a95f-7fb384567683	9c8976c2-85bb-4dc6-a6c5-9aebd50bbd75	t	c66d22f4-d4d3-4177-baa1-a0b841878db4
d4e35cb5-059d-4a14-aba8-3214057042d2	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	9a249cae-f603-4421-9834-b99562dbf4c7	t	dcb0343d-0cf9-4c45-8a32-c0fb34f570a4
d4e35cb5-059d-4a14-aba8-3214057042d2	d8518e8a-9d94-4b2d-b389-02b5940c6999	67b917d8-da93-4d5d-b970-5ee649fdcad6	t	84efded4-05d7-4bdb-a9f3-fc8bcf0686ae
d4e35cb5-059d-4a14-aba8-3214057042d2	e662abe3-e917-4a6a-ba31-98beb23d7b65	cf32f3e9-1a80-4a97-b137-4c4a4220db23	t	c330c114-decf-4cee-90b8-7f3b960d4f23
2d8dbf45-681d-4af4-a08d-76c580f6c4c4	dfec81b5-4e64-4c25-b3da-840ed74fe479	9c2ae688-0faa-4879-a0b2-1b7697da3e1c	t	dc6528a2-9771-4d4f-92e3-65a0840fdb6d
2d8dbf45-681d-4af4-a08d-76c580f6c4c4	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	7b536784-5177-4dfc-9dda-5e9277ae254c	t	a852ba66-8ad2-4eba-9af6-12634ec00006
2d8dbf45-681d-4af4-a08d-76c580f6c4c4	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	0951f781-9e63-475d-85af-64fa59d0fb5b	t	5fc93422-4cf7-4f15-8120-56b96ee6ceb9
2d8dbf45-681d-4af4-a08d-76c580f6c4c4	c12c6228-5e9e-40f3-8a02-dfff40b54390	902d1ed6-72bd-4bb8-844f-d40fb30aa5b4	t	f9f0e809-36de-42bb-b3aa-03f16e479d30
2d8dbf45-681d-4af4-a08d-76c580f6c4c4	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	b47d0358-12a3-488b-81bf-631a05f89a92	t	6878d367-8d5d-43ea-ae26-8ddb76573db5
2d8dbf45-681d-4af4-a08d-76c580f6c4c4	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	e1589286-595e-4329-8449-d8e47afe0819	t	2178d011-1877-48ac-86df-45e74cffbaea
2d8dbf45-681d-4af4-a08d-76c580f6c4c4	760c83f1-b4ba-4d3e-a95f-7fb384567683	b597c9aa-ccd7-41f5-b66e-4348fb0d16e9	t	7202d69e-2edf-45ed-a1e7-e9d9edf618f2
2d8dbf45-681d-4af4-a08d-76c580f6c4c4	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	9a249cae-f603-4421-9834-b99562dbf4c7	t	bbb2f782-c8e6-4ad6-ae11-32844ed3d3de
2d8dbf45-681d-4af4-a08d-76c580f6c4c4	d8518e8a-9d94-4b2d-b389-02b5940c6999	b871d075-913f-423a-9e9b-fc4a3d71cfc1	t	bbcde4ab-8ca9-4560-9e14-0c996a179de1
2d8dbf45-681d-4af4-a08d-76c580f6c4c4	e662abe3-e917-4a6a-ba31-98beb23d7b65	d57bb896-9c59-4919-8685-9ea68d2c8c43	t	223517dc-7a73-4e90-8ea0-a9626257ffb1
5672de80-75a2-403f-9888-9a01079dab75	dfec81b5-4e64-4c25-b3da-840ed74fe479	e780d59f-d680-41c1-82f3-d0d77020efe3	t	f90336be-ad8a-42d5-9104-ce841f1e6d32
5672de80-75a2-403f-9888-9a01079dab75	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aff6e573-8c9b-4594-a087-0bcb26878775	t	f92be496-d967-46c0-a843-7f5cb894bbba
5672de80-75a2-403f-9888-9a01079dab75	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	d6e8c231-b075-4131-bc21-6339d559fba5	t	9aaa36a9-549a-4972-b9ea-1fcb9810f0c5
5672de80-75a2-403f-9888-9a01079dab75	c12c6228-5e9e-40f3-8a02-dfff40b54390	902d1ed6-72bd-4bb8-844f-d40fb30aa5b4	t	c145241c-a22f-45e6-afe2-e5cac198df53
5672de80-75a2-403f-9888-9a01079dab75	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	6953bc2c-950e-47a0-bfcc-a022cba30d8f	t	058d70d1-6d00-4713-9377-ed12f21e0610
5672de80-75a2-403f-9888-9a01079dab75	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b	t	90b7b03f-452b-4f97-bfba-3d0a54841db9
5672de80-75a2-403f-9888-9a01079dab75	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	10142cc3-a06a-4a95-810a-bc46d4cb7bb4
5672de80-75a2-403f-9888-9a01079dab75	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	214e7411-c36a-49ff-9652-a1786516408e	t	6a95fb9a-7746-4b61-b21c-ccfdd9bf1265
5672de80-75a2-403f-9888-9a01079dab75	d8518e8a-9d94-4b2d-b389-02b5940c6999	67b917d8-da93-4d5d-b970-5ee649fdcad6	t	0af02ccf-5965-49cc-9ea9-15ce97a81506
5672de80-75a2-403f-9888-9a01079dab75	e662abe3-e917-4a6a-ba31-98beb23d7b65	cf32f3e9-1a80-4a97-b137-4c4a4220db23	t	ccc0a436-f9b5-44e6-98a3-8f378ed57717
a37d7d1e-2921-4987-8a7d-feb52f43bad2	dfec81b5-4e64-4c25-b3da-840ed74fe479	5cfa7c97-8df6-462d-b709-600502b362c6	t	8a5af295-56a1-4c4b-95b9-512137b86ecd
a37d7d1e-2921-4987-8a7d-feb52f43bad2	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	7b536784-5177-4dfc-9dda-5e9277ae254c	t	9abff4c2-7790-4023-b79b-20a2091eb40f
a37d7d1e-2921-4987-8a7d-feb52f43bad2	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	d6e8c231-b075-4131-bc21-6339d559fba5	t	7c536417-5b82-4d2c-80e5-52944d5a26c2
a37d7d1e-2921-4987-8a7d-feb52f43bad2	c12c6228-5e9e-40f3-8a02-dfff40b54390	d24967c2-e7dd-4f57-b73c-dd1f25855e09	t	1fbc62ba-0ba3-48f0-b054-ef72df3fefff
a37d7d1e-2921-4987-8a7d-feb52f43bad2	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	84101f0b-dfde-4b02-9044-a126365f8ceb	t	6379ffa9-0fb6-4cd5-8306-7e580e7dd0b8
a37d7d1e-2921-4987-8a7d-feb52f43bad2	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	0b65b045-3f66-47fd-9744-d8e84b73ec91	t	b1bf84b7-b40e-4f35-b85a-258e2dc195d6
a37d7d1e-2921-4987-8a7d-feb52f43bad2	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	26241866-8f59-4d38-9bce-f21b66943ac5
a37d7d1e-2921-4987-8a7d-feb52f43bad2	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	214e7411-c36a-49ff-9652-a1786516408e	t	d5cd9594-2983-4903-be8c-004b7d1f2587
a37d7d1e-2921-4987-8a7d-feb52f43bad2	d8518e8a-9d94-4b2d-b389-02b5940c6999	67b917d8-da93-4d5d-b970-5ee649fdcad6	t	f4726b4c-afb7-4f78-a42e-fdd618795ad4
a37d7d1e-2921-4987-8a7d-feb52f43bad2	e662abe3-e917-4a6a-ba31-98beb23d7b65	21064d03-b0c6-4d43-848e-a45531516472	t	99da729a-626f-4fb3-81ee-02e7178b1886
e9390c65-606a-464d-9246-b5f65a87a1da	dfec81b5-4e64-4c25-b3da-840ed74fe479	9c2ae688-0faa-4879-a0b2-1b7697da3e1c	t	da5206cd-f4a6-4575-a469-bede19ce981b
e9390c65-606a-464d-9246-b5f65a87a1da	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aff6e573-8c9b-4594-a087-0bcb26878775	t	61ad147c-c81a-4564-bd6d-4a4de0edd0c0
e9390c65-606a-464d-9246-b5f65a87a1da	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	0951f781-9e63-475d-85af-64fa59d0fb5b	t	ee396676-d5d7-4747-a355-67f5afb16d1c
e9390c65-606a-464d-9246-b5f65a87a1da	c12c6228-5e9e-40f3-8a02-dfff40b54390	0923172a-1851-4c43-bf79-98c83ed4c070	t	3ec01b21-d161-4ea6-8dfa-a5856a8650c1
e9390c65-606a-464d-9246-b5f65a87a1da	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	b47d0358-12a3-488b-81bf-631a05f89a92	t	7a373afc-c43e-42df-97f0-84bf656c14ac
e9390c65-606a-464d-9246-b5f65a87a1da	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	0b65b045-3f66-47fd-9744-d8e84b73ec91	t	21bf3410-897a-4cae-9ba0-933305a07bce
e9390c65-606a-464d-9246-b5f65a87a1da	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	da626eb7-19e9-49f4-8c05-9e526f6f7ee7
e9390c65-606a-464d-9246-b5f65a87a1da	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	214e7411-c36a-49ff-9652-a1786516408e	t	c08643e8-eb12-4af8-9ce8-4f1efac0577d
e9390c65-606a-464d-9246-b5f65a87a1da	d8518e8a-9d94-4b2d-b389-02b5940c6999	d9c09e44-7f89-44f7-825a-d5fe144f13b2	t	a69ec3e9-d856-4d57-98bf-fd6db4cc1680
e9390c65-606a-464d-9246-b5f65a87a1da	e662abe3-e917-4a6a-ba31-98beb23d7b65	84d3dda2-2de3-4afb-8323-df2cc92ae524	t	c03af05a-2202-443c-aa77-a25a27b51dac
41cff6ca-fabc-477b-a62a-193515ca698e	dfec81b5-4e64-4c25-b3da-840ed74fe479	e780d59f-d680-41c1-82f3-d0d77020efe3	t	c356bc19-2cb3-4f87-a227-c1ed905e7ec2
41cff6ca-fabc-477b-a62a-193515ca698e	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	7b536784-5177-4dfc-9dda-5e9277ae254c	t	59c1d173-300f-4bf7-9cf3-3b64db199502
41cff6ca-fabc-477b-a62a-193515ca698e	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	d6e8c231-b075-4131-bc21-6339d559fba5	t	f96749b1-0547-4a26-9abf-f8a9b231c5f1
41cff6ca-fabc-477b-a62a-193515ca698e	c12c6228-5e9e-40f3-8a02-dfff40b54390	58639124-3c76-4f19-bff9-ac2291cb13d8	t	142bf43b-83f2-484b-8ae5-c32f37c899ab
41cff6ca-fabc-477b-a62a-193515ca698e	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	b47d0358-12a3-488b-81bf-631a05f89a92	t	9b99eda7-3e6d-406d-82a8-66d0a557548f
41cff6ca-fabc-477b-a62a-193515ca698e	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	ac4be465-0da4-4cf1-9cd3-2cd5cc259f2b	t	a8801873-205d-40eb-8fc2-eeca9831327d
41cff6ca-fabc-477b-a62a-193515ca698e	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	75091bb8-dd59-4686-9b3c-61c470b97bb7
41cff6ca-fabc-477b-a62a-193515ca698e	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	214e7411-c36a-49ff-9652-a1786516408e	t	95cbfc28-e00b-43f8-8478-e8cc4e40ed0a
41cff6ca-fabc-477b-a62a-193515ca698e	d8518e8a-9d94-4b2d-b389-02b5940c6999	67b917d8-da93-4d5d-b970-5ee649fdcad6	t	19784cfb-36d6-492e-88ae-6219b3ef30e9
41cff6ca-fabc-477b-a62a-193515ca698e	e662abe3-e917-4a6a-ba31-98beb23d7b65	d57bb896-9c59-4919-8685-9ea68d2c8c43	t	22accd97-c7c8-477f-99b5-9cc70f963f74
eab35e31-7790-42fb-b15d-9e154d121269	dfec81b5-4e64-4c25-b3da-840ed74fe479	e780d59f-d680-41c1-82f3-d0d77020efe3	t	b1caae4b-f44b-4201-81a4-8d0f15c37d05
eab35e31-7790-42fb-b15d-9e154d121269	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aff6e573-8c9b-4594-a087-0bcb26878775	t	9d84d48d-c44b-4927-9c6f-9c7dca2f10f2
eab35e31-7790-42fb-b15d-9e154d121269	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	b8ef008c-07a4-4313-8fa1-8ddd7ef430a7	t	51a863e9-5db4-4685-95e3-eb3e60c447ab
eab35e31-7790-42fb-b15d-9e154d121269	c12c6228-5e9e-40f3-8a02-dfff40b54390	d24967c2-e7dd-4f57-b73c-dd1f25855e09	t	35221451-0acd-4cec-8b07-b56e7d06f2b3
eab35e31-7790-42fb-b15d-9e154d121269	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	768044b0-87ce-40c6-87f2-b4b4d2649ba7	t	52627a62-c27c-49c8-b45c-77d94639b4e4
eab35e31-7790-42fb-b15d-9e154d121269	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	8f1d4e8e-a19c-4065-a4c1-590bc9801959	t	d5b3d659-4991-40f8-8673-f0719c83dbde
eab35e31-7790-42fb-b15d-9e154d121269	760c83f1-b4ba-4d3e-a95f-7fb384567683	b597c9aa-ccd7-41f5-b66e-4348fb0d16e9	t	3c986748-17d2-48c1-8c5b-45f2e13999fb
eab35e31-7790-42fb-b15d-9e154d121269	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	d973ef9f-e08c-4d6a-b2f9-2a0537aa6363	t	b04688cc-8161-4485-bccb-d91310266724
eab35e31-7790-42fb-b15d-9e154d121269	d8518e8a-9d94-4b2d-b389-02b5940c6999	d9c09e44-7f89-44f7-825a-d5fe144f13b2	t	dec22243-42dc-4a53-b67c-7513d1946611
eab35e31-7790-42fb-b15d-9e154d121269	e662abe3-e917-4a6a-ba31-98beb23d7b65	84d3dda2-2de3-4afb-8323-df2cc92ae524	t	2ce0fecf-ce4d-47f9-aedd-d9fbfe07fb24
0d4055a5-778e-44f4-8778-78b70d0d4064	dfec81b5-4e64-4c25-b3da-840ed74fe479	3df93ed2-5684-439c-96e9-ca0f9abcbbbe	t	7ceab7f2-deda-4cb1-a46b-f8e85308eb8d
0d4055a5-778e-44f4-8778-78b70d0d4064	c6712d7b-f25c-4bb4-8b7e-cfca2d9ddd53	aff6e573-8c9b-4594-a087-0bcb26878775	t	1f7be44a-853d-4259-866c-627a1d883311
0d4055a5-778e-44f4-8778-78b70d0d4064	b10f4c66-b496-4780-89bd-ef2f1a90ad1b	b8ef008c-07a4-4313-8fa1-8ddd7ef430a7	t	7720fd7a-4594-4f03-bd45-1343591bfc8e
0d4055a5-778e-44f4-8778-78b70d0d4064	c12c6228-5e9e-40f3-8a02-dfff40b54390	1c6580ec-75c9-4fc7-93b8-4c6aec4758a7	t	6469c492-d205-40b6-905b-d504d27d4ea4
0d4055a5-778e-44f4-8778-78b70d0d4064	a9f303dc-f6f2-4485-aa00-fdc525c3da7d	bf1fb474-6d16-49a3-9592-e443b7aa45e8	t	06f020c9-0ade-45df-9f90-caab990f1e24
0d4055a5-778e-44f4-8778-78b70d0d4064	8a0446d2-a5cf-4c62-8338-11b7f18eedfb	e1589286-595e-4329-8449-d8e47afe0819	t	864b2f0f-ab3c-4425-bafb-d3e4edd04e08
0d4055a5-778e-44f4-8778-78b70d0d4064	760c83f1-b4ba-4d3e-a95f-7fb384567683	9781e11d-da9b-47ad-8a45-430d3d514c12	t	7b00fbee-b971-4194-a4e4-fbc0c6182b9c
0d4055a5-778e-44f4-8778-78b70d0d4064	88d8deaf-f0c6-49ba-ac55-46a032fe7edc	9a249cae-f603-4421-9834-b99562dbf4c7	t	f9222093-d3b6-4cf3-a99c-cb8cde6215ac
0d4055a5-778e-44f4-8778-78b70d0d4064	d8518e8a-9d94-4b2d-b389-02b5940c6999	67b917d8-da93-4d5d-b970-5ee649fdcad6	t	ee8b04e9-0d1f-4643-ad42-522ee6c18022
0d4055a5-778e-44f4-8778-78b70d0d4064	e662abe3-e917-4a6a-ba31-98beb23d7b65	cf32f3e9-1a80-4a97-b137-4c4a4220db23	t	fc8e02e5-57ad-431e-8424-3d6f6b47a0fb
\.


--
-- Data for Name: schools; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.schools (name, city, is_demo, id, created_at) FROM stdin;
Universidad Demo	Quito	t	e4e43bc7-ff2b-4812-b71a-7f7514e372a0	2026-12-08 21:49:42.571926+00
\.


--
-- Name: alembic_version alembic_version_pkc; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alembic_version
    ADD CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num);


--
-- Name: activities pk_activities; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activities
    ADD CONSTRAINT pk_activities PRIMARY KEY (id);


--
-- Name: administrators pk_administrators; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.administrators
    ADD CONSTRAINT pk_administrators PRIMARY KEY (id);


--
-- Name: duo_sessions pk_duo_sessions; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.duo_sessions
    ADD CONSTRAINT pk_duo_sessions PRIMARY KEY (id);


--
-- Name: event_results pk_event_results; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_results
    ADD CONSTRAINT pk_event_results PRIMARY KEY (event_id, question_id, option_id, is_demo);


--
-- Name: events pk_events; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT pk_events PRIMARY KEY (id);


--
-- Name: options pk_options; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.options
    ADD CONSTRAINT pk_options PRIMARY KEY (id);


--
-- Name: participants pk_participants; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.participants
    ADD CONSTRAINT pk_participants PRIMARY KEY (id);


--
-- Name: participation_attempts pk_participation_attempts; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.participation_attempts
    ADD CONSTRAINT pk_participation_attempts PRIMARY KEY (id);


--
-- Name: questions pk_questions; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.questions
    ADD CONSTRAINT pk_questions PRIMARY KEY (id);


--
-- Name: responses pk_responses; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.responses
    ADD CONSTRAINT pk_responses PRIMARY KEY (id);


--
-- Name: schools pk_schools; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.schools
    ADD CONSTRAINT pk_schools PRIMARY KEY (id);


--
-- Name: administrators uq_administrators_username; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.administrators
    ADD CONSTRAINT uq_administrators_username UNIQUE (username);


--
-- Name: events uq_events_code; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT uq_events_code UNIQUE (code);


--
-- Name: options uq_options_question_position; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.options
    ADD CONSTRAINT uq_options_question_position UNIQUE (question_id, "position");


--
-- Name: participants uq_participants_token_hash; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.participants
    ADD CONSTRAINT uq_participants_token_hash UNIQUE (token_hash);


--
-- Name: questions uq_questions_activity_position; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.questions
    ADD CONSTRAINT uq_questions_activity_position UNIQUE (activity_id, "position");


--
-- Name: responses uq_responses_attempt_question; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.responses
    ADD CONSTRAINT uq_responses_attempt_question UNIQUE (attempt_id, question_id);


--
-- Name: ix_attempts_event_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_attempts_event_status ON public.participation_attempts USING btree (event_id, status);


--
-- Name: ix_duo_sessions_event_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_duo_sessions_event_id ON public.duo_sessions USING btree (event_id);


--
-- Name: ix_duo_sessions_guest_participant_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_duo_sessions_guest_participant_id ON public.duo_sessions USING btree (guest_participant_id);


--
-- Name: ix_duo_sessions_host_participant_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_duo_sessions_host_participant_id ON public.duo_sessions USING btree (host_participant_id);


--
-- Name: ix_options_question_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_options_question_id ON public.options USING btree (question_id);


--
-- Name: ix_participants_event_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_participants_event_id ON public.participants USING btree (event_id);


--
-- Name: ix_participation_attempts_participant_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_participation_attempts_participant_id ON public.participation_attempts USING btree (participant_id);


--
-- Name: ix_questions_activity_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_questions_activity_id ON public.questions USING btree (activity_id);


--
-- Name: ix_responses_question_option; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_responses_question_option ON public.responses USING btree (question_id, option_id);


--
-- Name: uq_attempts_latest_per_participant; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_attempts_latest_per_participant ON public.participation_attempts USING btree (participant_id) WHERE is_latest_completed;


--
-- Name: uq_duo_active_code; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_duo_active_code ON public.duo_sessions USING btree (code) WHERE (status = ANY (ARRAY['waiting'::public.duo_status, 'pending_confirmation'::public.duo_status]));


--
-- Name: duo_sessions fk_duo_sessions_event_id_events; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.duo_sessions
    ADD CONSTRAINT fk_duo_sessions_event_id_events FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- Name: duo_sessions fk_duo_sessions_guest_attempt_id_participation_attempts; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.duo_sessions
    ADD CONSTRAINT fk_duo_sessions_guest_attempt_id_participation_attempts FOREIGN KEY (guest_attempt_id) REFERENCES public.participation_attempts(id) ON DELETE CASCADE;


--
-- Name: duo_sessions fk_duo_sessions_guest_participant_id_participants; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.duo_sessions
    ADD CONSTRAINT fk_duo_sessions_guest_participant_id_participants FOREIGN KEY (guest_participant_id) REFERENCES public.participants(id) ON DELETE CASCADE;


--
-- Name: duo_sessions fk_duo_sessions_host_attempt_id_participation_attempts; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.duo_sessions
    ADD CONSTRAINT fk_duo_sessions_host_attempt_id_participation_attempts FOREIGN KEY (host_attempt_id) REFERENCES public.participation_attempts(id) ON DELETE CASCADE;


--
-- Name: duo_sessions fk_duo_sessions_host_participant_id_participants; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.duo_sessions
    ADD CONSTRAINT fk_duo_sessions_host_participant_id_participants FOREIGN KEY (host_participant_id) REFERENCES public.participants(id) ON DELETE CASCADE;


--
-- Name: event_results fk_event_results_event_id_events; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_results
    ADD CONSTRAINT fk_event_results_event_id_events FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- Name: event_results fk_event_results_option_id_options; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_results
    ADD CONSTRAINT fk_event_results_option_id_options FOREIGN KEY (option_id) REFERENCES public.options(id) ON DELETE CASCADE;


--
-- Name: event_results fk_event_results_question_id_questions; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_results
    ADD CONSTRAINT fk_event_results_question_id_questions FOREIGN KEY (question_id) REFERENCES public.questions(id) ON DELETE CASCADE;


--
-- Name: events fk_events_active_question_id_questions; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT fk_events_active_question_id_questions FOREIGN KEY (active_question_id) REFERENCES public.questions(id) ON DELETE SET NULL;


--
-- Name: events fk_events_activity_id_activities; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT fk_events_activity_id_activities FOREIGN KEY (activity_id) REFERENCES public.activities(id);


--
-- Name: events fk_events_school_id_schools; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT fk_events_school_id_schools FOREIGN KEY (school_id) REFERENCES public.schools(id) ON DELETE CASCADE;


--
-- Name: options fk_options_question_id_questions; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.options
    ADD CONSTRAINT fk_options_question_id_questions FOREIGN KEY (question_id) REFERENCES public.questions(id) ON DELETE CASCADE;


--
-- Name: participants fk_participants_event_id_events; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.participants
    ADD CONSTRAINT fk_participants_event_id_events FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- Name: participation_attempts fk_participation_attempts_event_id_events; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.participation_attempts
    ADD CONSTRAINT fk_participation_attempts_event_id_events FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- Name: participation_attempts fk_participation_attempts_participant_id_participants; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.participation_attempts
    ADD CONSTRAINT fk_participation_attempts_participant_id_participants FOREIGN KEY (participant_id) REFERENCES public.participants(id) ON DELETE CASCADE;


--
-- Name: questions fk_questions_activity_id_activities; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.questions
    ADD CONSTRAINT fk_questions_activity_id_activities FOREIGN KEY (activity_id) REFERENCES public.activities(id) ON DELETE CASCADE;


--
-- Name: responses fk_responses_attempt_id_participation_attempts; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.responses
    ADD CONSTRAINT fk_responses_attempt_id_participation_attempts FOREIGN KEY (attempt_id) REFERENCES public.participation_attempts(id) ON DELETE CASCADE;


--
-- Name: responses fk_responses_option_id_options; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.responses
    ADD CONSTRAINT fk_responses_option_id_options FOREIGN KEY (option_id) REFERENCES public.options(id) ON DELETE CASCADE;


--
-- Name: responses fk_responses_question_id_questions; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.responses
    ADD CONSTRAINT fk_responses_question_id_questions FOREIGN KEY (question_id) REFERENCES public.questions(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict gyVvvWW76CmRwCq6za0pYPebPq4cRCTe5Z9GawOVgBQhcHqvY8hgFtvwhUmNwGc

