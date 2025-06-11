-- Add photographer tags junction table
CREATE TABLE IF NOT EXISTS "photographer_tags" (
  "id" serial PRIMARY KEY NOT NULL,
  "photographer_id" integer NOT NULL,
  "tag_id" integer NOT NULL,
  CONSTRAINT "photographer_tags_photographer_id_photographer_profiles_id_fk" FOREIGN KEY ("photographer_id") REFERENCES "photographer_profiles"("id") ON DELETE no action ON UPDATE no action,
  CONSTRAINT "photographer_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE no action ON UPDATE no action
);

-- Add editor tags junction table
CREATE TABLE IF NOT EXISTS "editor_tags" (
  "id" serial PRIMARY KEY NOT NULL,
  "editor_id" integer NOT NULL,
  "tag_id" integer NOT NULL,
  CONSTRAINT "editor_tags_editor_id_editor_profiles_id_fk" FOREIGN KEY ("editor_id") REFERENCES "editor_profiles"("id") ON DELETE no action ON UPDATE no action,
  CONSTRAINT "editor_tags_tag_id_tags_id_fk" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE no action ON UPDATE no action
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS "photographer_tags_photographer_id_idx" ON "photographer_tags" ("photographer_id");
CREATE INDEX IF NOT EXISTS "photographer_tags_tag_id_idx" ON "photographer_tags" ("tag_id");
CREATE INDEX IF NOT EXISTS "editor_tags_editor_id_idx" ON "editor_tags" ("editor_id");
CREATE INDEX IF NOT EXISTS "editor_tags_tag_id_idx" ON "editor_tags" ("tag_id");

-- Ensure unique combinations
CREATE UNIQUE INDEX IF NOT EXISTS "photographer_tags_unique" ON "photographer_tags" ("photographer_id", "tag_id");
CREATE UNIQUE INDEX IF NOT EXISTS "editor_tags_unique" ON "editor_tags" ("editor_id", "tag_id");