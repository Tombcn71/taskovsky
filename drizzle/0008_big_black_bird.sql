CREATE TABLE "time_entries" (
	"id" text NOT NULL,
	"org_id" text NOT NULL,
	"member_id" text NOT NULL,
	"ticket_id" text,
	"task_id" text,
	"date" text NOT NULL,
	"minutes" integer DEFAULT 0 NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"running" boolean DEFAULT false NOT NULL,
	"started_at" timestamp with time zone,
	CONSTRAINT "time_entries_org_id_id_pk" PRIMARY KEY("org_id","id")
);
--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "schedule" jsonb;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "exceptions" jsonb;--> statement-breakpoint
ALTER TABLE "members" ADD COLUMN "reminder" jsonb;--> statement-breakpoint
CREATE INDEX "time_entries_org_idx" ON "time_entries" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "time_entries_member_idx" ON "time_entries" USING btree ("member_id");