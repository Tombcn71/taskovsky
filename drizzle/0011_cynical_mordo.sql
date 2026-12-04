CREATE TABLE "quotes" (
	"id" text NOT NULL,
	"org_id" text NOT NULL,
	"space_id" text NOT NULL,
	"customer_id" text NOT NULL,
	"status" text DEFAULT 'concept' NOT NULL,
	"token" text,
	"data" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "quotes_org_id_id_pk" PRIMARY KEY("org_id","id")
);
--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "portal_token" text;--> statement-breakpoint
ALTER TABLE "spaces" ADD COLUMN "extra" jsonb;--> statement-breakpoint
CREATE INDEX "quotes_org_idx" ON "quotes" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "quotes_token_idx" ON "quotes" USING btree ("token");