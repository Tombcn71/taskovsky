ALTER TABLE "templates" ADD COLUMN "texts" jsonb;--> statement-breakpoint
ALTER TABLE "templates" ADD COLUMN "ticket_type" text;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "extra" jsonb;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "request_token" text;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "rating_token" text;