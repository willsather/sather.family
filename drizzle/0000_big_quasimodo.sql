CREATE TABLE "artifact_people" (
	"id" serial PRIMARY KEY NOT NULL,
	"artifact_id" text NOT NULL,
	"person_id" text NOT NULL,
	"role" text DEFAULT 'subject',
	"tag_x" double precision,
	"tag_y" double precision,
	"tag_w" double precision,
	"tag_h" double precision
);
--> statement-breakpoint
CREATE TABLE "artifacts" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"artifact_type" text DEFAULT 'photo' NOT NULL,
	"blob_url" text,
	"blob_pathname" text,
	"mime_type" text DEFAULT 'image/jpeg' NOT NULL,
	"width" integer,
	"height" integer,
	"year" integer,
	"date_text" text,
	"place" text,
	"repository" text,
	"transcription" text,
	"translation" text,
	"analysis" text,
	"source_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "life_events" (
	"id" text PRIMARY KEY NOT NULL,
	"person_id" text NOT NULL,
	"event_type" text NOT NULL,
	"title" text NOT NULL,
	"year" integer,
	"month" integer,
	"day" integer,
	"date_text" text,
	"place" text,
	"country" text,
	"lat" double precision,
	"lng" double precision,
	"description" text,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "parent_child" (
	"id" serial PRIMARY KEY NOT NULL,
	"parent_id" text NOT NULL,
	"child_id" text NOT NULL,
	"relationship_type" text DEFAULT 'biological' NOT NULL,
	"confidence" text DEFAULT 'verified' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "people" (
	"id" text PRIMARY KEY NOT NULL,
	"first_name" text NOT NULL,
	"middle_name" text,
	"last_name" text NOT NULL,
	"maiden_name" text,
	"nickname" text,
	"sex" text DEFAULT 'Unknown' NOT NULL,
	"is_living" boolean DEFAULT false NOT NULL,
	"birth_year" integer,
	"birth_month" integer,
	"birth_day" integer,
	"birth_date_text" text,
	"birth_date_approx" boolean DEFAULT false NOT NULL,
	"birth_place" text,
	"birth_country" text,
	"birth_lat" double precision,
	"birth_lng" double precision,
	"death_year" integer,
	"death_month" integer,
	"death_day" integer,
	"death_date_text" text,
	"death_date_approx" boolean DEFAULT false NOT NULL,
	"death_place" text,
	"death_country" text,
	"death_lat" double precision,
	"death_lng" double precision,
	"burial_place" text,
	"burial_lat" double precision,
	"burial_lng" double precision,
	"occupation" text,
	"avatar_url" text,
	"story" text,
	"notes" text,
	"confidence" text DEFAULT 'verified' NOT NULL,
	"family_side" text DEFAULT 'sather' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sources" (
	"id" text PRIMARY KEY NOT NULL,
	"person_id" text,
	"artifact_id" text,
	"title" text NOT NULL,
	"repository" text,
	"citation" text,
	"url" text,
	"verified" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "unions" (
	"id" text PRIMARY KEY NOT NULL,
	"person1_id" text NOT NULL,
	"person2_id" text NOT NULL,
	"status" text DEFAULT 'married' NOT NULL,
	"start_year" integer,
	"start_month" integer,
	"start_day" integer,
	"start_date_text" text,
	"start_place" text,
	"end_year" integer,
	"end_date_text" text,
	"notes" text,
	"confidence" text DEFAULT 'verified' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "artifact_people" ADD CONSTRAINT "artifact_people_artifact_id_artifacts_id_fk" FOREIGN KEY ("artifact_id") REFERENCES "public"."artifacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "artifact_people" ADD CONSTRAINT "artifact_people_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "life_events" ADD CONSTRAINT "life_events_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parent_child" ADD CONSTRAINT "parent_child_parent_id_people_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parent_child" ADD CONSTRAINT "parent_child_child_id_people_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sources" ADD CONSTRAINT "sources_person_id_people_id_fk" FOREIGN KEY ("person_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sources" ADD CONSTRAINT "sources_artifact_id_artifacts_id_fk" FOREIGN KEY ("artifact_id") REFERENCES "public"."artifacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unions" ADD CONSTRAINT "unions_person1_id_people_id_fk" FOREIGN KEY ("person1_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unions" ADD CONSTRAINT "unions_person2_id_people_id_fk" FOREIGN KEY ("person2_id") REFERENCES "public"."people"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "artifact_people_unique_idx" ON "artifact_people" USING btree ("artifact_id","person_id");--> statement-breakpoint
CREATE INDEX "artifact_people_person_idx" ON "artifact_people" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "artifacts_year_idx" ON "artifacts" USING btree ("year");--> statement-breakpoint
CREATE INDEX "life_events_person_idx" ON "life_events" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "life_events_year_idx" ON "life_events" USING btree ("year");--> statement-breakpoint
CREATE UNIQUE INDEX "parent_child_unique_idx" ON "parent_child" USING btree ("parent_id","child_id");--> statement-breakpoint
CREATE INDEX "parent_child_parent_idx" ON "parent_child" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "parent_child_child_idx" ON "parent_child" USING btree ("child_id");--> statement-breakpoint
CREATE INDEX "people_last_name_idx" ON "people" USING btree ("last_name");--> statement-breakpoint
CREATE INDEX "people_family_side_idx" ON "people" USING btree ("family_side");--> statement-breakpoint
CREATE INDEX "sources_person_idx" ON "sources" USING btree ("person_id");--> statement-breakpoint
CREATE INDEX "unions_person1_idx" ON "unions" USING btree ("person1_id");--> statement-breakpoint
CREATE INDEX "unions_person2_idx" ON "unions" USING btree ("person2_id");