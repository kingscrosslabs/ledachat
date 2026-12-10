CREATE TABLE "user_onboarding" (
	"user_id" text PRIMARY KEY NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"referral_source" text,
	"referral_source_other" text,
	"attribution" jsonb,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_onboarding" ADD CONSTRAINT "user_onboarding_user_id_auth_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."auth_user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- Everyone who signed up before the welcome screen counts as done, so only new users see it.
INSERT INTO "user_onboarding" ("user_id", "first_name", "last_name")
SELECT "id",
  split_part(btrim("name"), ' ', 1),
  CASE WHEN position(' ' in btrim("name")) > 0 THEN btrim(substr(btrim("name"), position(' ' in btrim("name")) + 1)) ELSE '' END
FROM "auth_user"
ON CONFLICT DO NOTHING;
