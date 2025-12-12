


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


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";






CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE OR REPLACE FUNCTION "public"."get_user_workspace_id"() RETURNS "uuid"
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT workspace_id FROM workspace_members WHERE user_id = auth.uid() LIMIT 1;
$$;


ALTER FUNCTION "public"."get_user_workspace_id"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
DECLARE
  new_workspace_id UUID;
  pending_invitation RECORD;
BEGIN
  -- Check for pending invitation by email
  SELECT * INTO pending_invitation
  FROM workspace_invitations
  WHERE LOWER(email) = LOWER(NEW.email)
    AND accepted_at IS NULL
    AND expires_at > NOW()
  ORDER BY created_at DESC
  LIMIT 1;

  IF pending_invitation IS NOT NULL THEN
    -- User was invited - join existing workspace as member
    new_workspace_id := pending_invitation.workspace_id;

    -- Add as member (not owner)
    INSERT INTO workspace_members (workspace_id, user_id, role)
    VALUES (new_workspace_id, NEW.id, 'member')
    ON CONFLICT (workspace_id, user_id) DO NOTHING;

    -- Mark invitation as accepted
    UPDATE workspace_invitations
    SET accepted_at = NOW()
    WHERE id = pending_invitation.id;
  ELSE
    -- New user without invitation - create their own workspace
    INSERT INTO workspaces (name, owner_id)
    VALUES ('My Workspace', NEW.id)
    RETURNING id INTO new_workspace_id;

    -- Add as owner
    INSERT INTO workspace_members (workspace_id, user_id, role)
    VALUES (new_workspace_id, NEW.id, 'owner');
  END IF;

  -- Create profile with workspace
  INSERT INTO profiles (id, email, workspace_id)
  VALUES (NEW.id, NEW.email, new_workspace_id)
  ON CONFLICT (id) DO UPDATE SET workspace_id = new_workspace_id;

  -- Create user_stats with workspace
  INSERT INTO user_stats (user_id, start_date, workspace_id)
  VALUES (NEW.id, NOW(), new_workspace_id)
  ON CONFLICT (user_id) DO UPDATE SET workspace_id = new_workspace_id;

  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."handle_updated_at"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_admin"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE user_id = auth.uid() AND is_hermes = true
  );
$$;


ALTER FUNCTION "public"."is_admin"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_workspace_member"("ws_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = ws_id
    AND user_id = auth.uid()
  );
$$;


ALTER FUNCTION "public"."is_workspace_member"("ws_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_workspace_owner"("ws_id" "uuid") RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
  SELECT EXISTS (
    SELECT 1 FROM workspace_members
    WHERE workspace_id = ws_id
    AND user_id = auth.uid()
    AND role = 'owner'
  );
$$;


ALTER FUNCTION "public"."is_workspace_owner"("ws_id" "uuid") OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."evidence" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "type" "text" NOT NULL,
    "content" "text" NOT NULL,
    "date" "date" NOT NULL,
    "timestamp" timestamp with time zone DEFAULT "now"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "workspace_id" "uuid",
    CONSTRAINT "evidence_type_check" CHECK (("type" = ANY (ARRAY['text'::"text", 'image'::"text", 'link'::"text", 'screenshot'::"text", 'note'::"text"])))
);


ALTER TABLE "public"."evidence" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."leads" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "relationship" "text" NOT NULL,
    "reason" "text",
    "stage" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "workspace_id" "uuid",
    CONSTRAINT "leads_relationship_check" CHECK (("relationship" = ANY (ARRAY['know-well'::"text", 'talked-once'::"text", 'dont-know'::"text"]))),
    CONSTRAINT "leads_stage_check" CHECK (("stage" = ANY (ARRAY['setup-call'::"text", 'discovery'::"text", 'demo'::"text", 'pricing'::"text", 'secured'::"text", 'did-not-close'::"text"])))
);


ALTER TABLE "public"."leads" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."potential_customers" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "background" "text",
    "reason" "text",
    "is_template" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."potential_customers" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "user_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "is_hermes" boolean DEFAULT false NOT NULL,
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" DEFAULT ''::"text" NOT NULL,
    "avatar" "text",
    "phone" "text",
    "linkedin_url" "text",
    "github_url" "text",
    "twitter_url" "text",
    "timezone" "text",
    "role" "text",
    "location" "text",
    "workspace_id" "uuid"
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


COMMENT ON COLUMN "public"."profiles"."phone" IS 'Optional user phone number';



COMMENT ON COLUMN "public"."profiles"."linkedin_url" IS 'LinkedIn profile URL';



COMMENT ON COLUMN "public"."profiles"."github_url" IS 'GitHub profile URL';



COMMENT ON COLUMN "public"."profiles"."twitter_url" IS 'Twitter/X profile URL';



COMMENT ON COLUMN "public"."profiles"."timezone" IS 'User timezone (e.g. America/New_York)';



COMMENT ON COLUMN "public"."profiles"."role" IS 'User role/title (e.g. Product Manager)';



COMMENT ON COLUMN "public"."profiles"."location" IS 'User location (e.g. New York, NY)';



CREATE TABLE IF NOT EXISTS "public"."user_reveals" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "customer_id" "uuid" NOT NULL,
    "revealed_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."user_reveals" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."user_stats" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "streak" integer DEFAULT 0 NOT NULL,
    "last_commit_date" "date",
    "pineapples" integer DEFAULT 0 NOT NULL,
    "reddit_page_unlocked" boolean DEFAULT false NOT NULL,
    "find_customers_unlocked" boolean DEFAULT false NOT NULL,
    "has_seen_onboarding" boolean DEFAULT false NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "workspace_id" "uuid"
);


ALTER TABLE "public"."user_stats" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."users_overview" AS
 SELECT "s"."user_id",
    "u"."email",
    "s"."streak",
    "s"."pineapples",
    "s"."last_commit_date",
    "s"."created_at"
   FROM ("public"."user_stats" "s"
     JOIN "auth"."users" "u" ON (("u"."id" = "s"."user_id")));


ALTER VIEW "public"."users_overview" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."workspace_invitations" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "workspace_id" "uuid" NOT NULL,
    "email" "text" NOT NULL,
    "invited_by" "uuid",
    "token" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "expires_at" timestamp with time zone DEFAULT ("now"() + '7 days'::interval) NOT NULL,
    "accepted_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."workspace_invitations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."workspace_members" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "workspace_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "role" "text" DEFAULT 'member'::"text" NOT NULL,
    "joined_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "workspace_members_role_check" CHECK (("role" = ANY (ARRAY['owner'::"text", 'member'::"text"])))
);


ALTER TABLE "public"."workspace_members" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."workspaces" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "owner_id" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."workspaces" OWNER TO "postgres";


ALTER TABLE ONLY "public"."evidence"
    ADD CONSTRAINT "evidence_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."leads"
    ADD CONSTRAINT "leads_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."potential_customers"
    ADD CONSTRAINT "potential_customers_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_user_id_key" UNIQUE ("user_id");



ALTER TABLE ONLY "public"."user_reveals"
    ADD CONSTRAINT "user_reveals_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_reveals"
    ADD CONSTRAINT "user_reveals_user_id_customer_id_key" UNIQUE ("user_id", "customer_id");



ALTER TABLE ONLY "public"."user_stats"
    ADD CONSTRAINT "user_stats_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."user_stats"
    ADD CONSTRAINT "user_stats_user_id_key" UNIQUE ("user_id");



ALTER TABLE ONLY "public"."workspace_invitations"
    ADD CONSTRAINT "workspace_invitations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."workspace_invitations"
    ADD CONSTRAINT "workspace_invitations_token_key" UNIQUE ("token");



ALTER TABLE ONLY "public"."workspace_members"
    ADD CONSTRAINT "workspace_members_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."workspace_members"
    ADD CONSTRAINT "workspace_members_workspace_id_user_id_key" UNIQUE ("workspace_id", "user_id");



ALTER TABLE ONLY "public"."workspaces"
    ADD CONSTRAINT "workspaces_pkey" PRIMARY KEY ("id");



CREATE INDEX "idx_evidence_date" ON "public"."evidence" USING "btree" ("date");



CREATE INDEX "idx_evidence_user_id" ON "public"."evidence" USING "btree" ("user_id");



CREATE INDEX "idx_evidence_workspace_id" ON "public"."evidence" USING "btree" ("workspace_id");



CREATE INDEX "idx_leads_stage" ON "public"."leads" USING "btree" ("stage");



CREATE INDEX "idx_leads_user_id" ON "public"."leads" USING "btree" ("user_id");



CREATE INDEX "idx_leads_workspace_id" ON "public"."leads" USING "btree" ("workspace_id");



CREATE INDEX "idx_profiles_workspace_id" ON "public"."profiles" USING "btree" ("workspace_id");



CREATE INDEX "idx_user_reveals_user_id" ON "public"."user_reveals" USING "btree" ("user_id");



CREATE INDEX "idx_user_stats_workspace_id" ON "public"."user_stats" USING "btree" ("workspace_id");



CREATE INDEX "idx_workspace_invitations_email" ON "public"."workspace_invitations" USING "btree" ("email");



CREATE INDEX "idx_workspace_invitations_token" ON "public"."workspace_invitations" USING "btree" ("token");



CREATE INDEX "idx_workspace_invitations_workspace_id" ON "public"."workspace_invitations" USING "btree" ("workspace_id");



CREATE INDEX "idx_workspace_members_user_id" ON "public"."workspace_members" USING "btree" ("user_id");



CREATE INDEX "idx_workspace_members_workspace_id" ON "public"."workspace_members" USING "btree" ("workspace_id");



CREATE INDEX "idx_workspaces_owner_id" ON "public"."workspaces" USING "btree" ("owner_id");



CREATE OR REPLACE TRIGGER "set_leads_updated_at" BEFORE UPDATE ON "public"."leads" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "set_profiles_updated_at" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "set_user_stats_updated_at" BEFORE UPDATE ON "public"."user_stats" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "set_workspaces_updated_at" BEFORE UPDATE ON "public"."workspaces" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



ALTER TABLE ONLY "public"."evidence"
    ADD CONSTRAINT "evidence_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."evidence"
    ADD CONSTRAINT "evidence_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."leads"
    ADD CONSTRAINT "leads_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."leads"
    ADD CONSTRAINT "leads_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."user_reveals"
    ADD CONSTRAINT "user_reveals_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "public"."potential_customers"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_reveals"
    ADD CONSTRAINT "user_reveals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_stats"
    ADD CONSTRAINT "user_stats_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."user_stats"
    ADD CONSTRAINT "user_stats_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."workspace_invitations"
    ADD CONSTRAINT "workspace_invitations_invited_by_fkey" FOREIGN KEY ("invited_by") REFERENCES "auth"."users"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."workspace_invitations"
    ADD CONSTRAINT "workspace_invitations_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."workspace_members"
    ADD CONSTRAINT "workspace_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."workspace_members"
    ADD CONSTRAINT "workspace_members_workspace_id_fkey" FOREIGN KEY ("workspace_id") REFERENCES "public"."workspaces"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."workspaces"
    ADD CONSTRAINT "workspaces_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



CREATE POLICY "Admins can delete potential customers" ON "public"."potential_customers" FOR DELETE USING ("public"."is_admin"());



CREATE POLICY "Admins can insert potential customers" ON "public"."potential_customers" FOR INSERT WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can update potential customers" ON "public"."potential_customers" FOR UPDATE USING ("public"."is_admin"());



CREATE POLICY "Admins can view all evidence" ON "public"."evidence" FOR SELECT USING ("public"."is_admin"());



CREATE POLICY "Admins can view all leads" ON "public"."leads" FOR SELECT USING ("public"."is_admin"());



CREATE POLICY "Admins can view all profiles" ON "public"."profiles" FOR SELECT USING ("public"."is_admin"());



CREATE POLICY "Admins can view all user_reveals" ON "public"."user_reveals" FOR SELECT USING ("public"."is_admin"());



CREATE POLICY "Admins can view all user_stats" ON "public"."user_stats" FOR SELECT USING ("public"."is_admin"());



CREATE POLICY "Anyone can view invitation by token for accepting" ON "public"."workspace_invitations" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Authenticated users can create workspaces" ON "public"."workspaces" FOR INSERT TO "authenticated" WITH CHECK (("auth"."uid"() = "owner_id"));



CREATE POLICY "Authenticated users can update invitations" ON "public"."workspace_invitations" FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);



CREATE POLICY "Authenticated users can view potential customers" ON "public"."potential_customers" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Members can view their workspace" ON "public"."workspaces" FOR SELECT USING ("public"."is_workspace_member"("id"));



CREATE POLICY "Members can view workspace members" ON "public"."workspace_members" FOR SELECT USING ("public"."is_workspace_member"("workspace_id"));



CREATE POLICY "Owners can add members" ON "public"."workspace_members" FOR INSERT WITH CHECK (("public"."is_workspace_owner"("workspace_id") OR (("user_id" = "auth"."uid"()) AND ("role" = 'owner'::"text"))));



CREATE POLICY "Owners can create invitations" ON "public"."workspace_invitations" FOR INSERT WITH CHECK ("public"."is_workspace_owner"("workspace_id"));



CREATE POLICY "Owners can delete invitations" ON "public"."workspace_invitations" FOR DELETE USING ("public"."is_workspace_owner"("workspace_id"));



CREATE POLICY "Owners can remove members or self-remove" ON "public"."workspace_members" FOR DELETE USING (("public"."is_workspace_owner"("workspace_id") OR ("user_id" = "auth"."uid"())));



CREATE POLICY "Owners can update their workspace" ON "public"."workspaces" FOR UPDATE USING ("public"."is_workspace_owner"("id"));



CREATE POLICY "Owners can view invitations" ON "public"."workspace_invitations" FOR SELECT USING ("public"."is_workspace_owner"("workspace_id"));



CREATE POLICY "Users can delete own evidence" ON "public"."evidence" FOR DELETE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can delete own leads" ON "public"."leads" FOR DELETE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can insert own evidence" ON "public"."evidence" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can insert own leads" ON "public"."leads" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can insert own profile" ON "public"."profiles" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can insert own reveals" ON "public"."user_reveals" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can insert own stats" ON "public"."user_stats" FOR INSERT WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update own evidence" ON "public"."evidence" FOR UPDATE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update own leads" ON "public"."leads" FOR UPDATE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update own profile" ON "public"."profiles" FOR UPDATE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can update own stats" ON "public"."user_stats" FOR UPDATE USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view own reveals" ON "public"."user_reveals" FOR SELECT USING (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can view workspace evidence" ON "public"."evidence" FOR SELECT USING ((("auth"."uid"() = "user_id") OR (("workspace_id" IS NOT NULL) AND "public"."is_workspace_member"("workspace_id"))));



CREATE POLICY "Users can view workspace leads" ON "public"."leads" FOR SELECT USING ((("auth"."uid"() = "user_id") OR (("workspace_id" IS NOT NULL) AND "public"."is_workspace_member"("workspace_id"))));



CREATE POLICY "Users can view workspace profiles" ON "public"."profiles" FOR SELECT USING ((("auth"."uid"() = "id") OR ("auth"."uid"() = "user_id") OR (("workspace_id" IS NOT NULL) AND "public"."is_workspace_member"("workspace_id"))));



CREATE POLICY "Users can view workspace stats" ON "public"."user_stats" FOR SELECT USING ((("auth"."uid"() = "user_id") OR (("workspace_id" IS NOT NULL) AND "public"."is_workspace_member"("workspace_id"))));



ALTER TABLE "public"."evidence" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."leads" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."potential_customers" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."user_reveals" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."user_stats" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."workspace_invitations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."workspace_members" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."workspaces" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";


GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";

























































































































































GRANT ALL ON FUNCTION "public"."get_user_workspace_id"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_workspace_id"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_workspace_id"() TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "service_role";



GRANT ALL ON FUNCTION "public"."is_admin"() TO "anon";
GRANT ALL ON FUNCTION "public"."is_admin"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_admin"() TO "service_role";



GRANT ALL ON FUNCTION "public"."is_workspace_member"("ws_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."is_workspace_member"("ws_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_workspace_member"("ws_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."is_workspace_owner"("ws_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."is_workspace_owner"("ws_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_workspace_owner"("ws_id" "uuid") TO "service_role";


















GRANT ALL ON TABLE "public"."evidence" TO "anon";
GRANT ALL ON TABLE "public"."evidence" TO "authenticated";
GRANT ALL ON TABLE "public"."evidence" TO "service_role";



GRANT ALL ON TABLE "public"."leads" TO "anon";
GRANT ALL ON TABLE "public"."leads" TO "authenticated";
GRANT ALL ON TABLE "public"."leads" TO "service_role";



GRANT ALL ON TABLE "public"."potential_customers" TO "anon";
GRANT ALL ON TABLE "public"."potential_customers" TO "authenticated";
GRANT ALL ON TABLE "public"."potential_customers" TO "service_role";



GRANT ALL ON TABLE "public"."profiles" TO "anon";
GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT ALL ON TABLE "public"."user_reveals" TO "anon";
GRANT ALL ON TABLE "public"."user_reveals" TO "authenticated";
GRANT ALL ON TABLE "public"."user_reveals" TO "service_role";



GRANT ALL ON TABLE "public"."user_stats" TO "anon";
GRANT ALL ON TABLE "public"."user_stats" TO "authenticated";
GRANT ALL ON TABLE "public"."user_stats" TO "service_role";



GRANT ALL ON TABLE "public"."users_overview" TO "anon";
GRANT ALL ON TABLE "public"."users_overview" TO "authenticated";
GRANT ALL ON TABLE "public"."users_overview" TO "service_role";



GRANT ALL ON TABLE "public"."workspace_invitations" TO "anon";
GRANT ALL ON TABLE "public"."workspace_invitations" TO "authenticated";
GRANT ALL ON TABLE "public"."workspace_invitations" TO "service_role";



GRANT ALL ON TABLE "public"."workspace_members" TO "anon";
GRANT ALL ON TABLE "public"."workspace_members" TO "authenticated";
GRANT ALL ON TABLE "public"."workspace_members" TO "service_role";



GRANT ALL ON TABLE "public"."workspaces" TO "anon";
GRANT ALL ON TABLE "public"."workspaces" TO "authenticated";
GRANT ALL ON TABLE "public"."workspaces" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";































