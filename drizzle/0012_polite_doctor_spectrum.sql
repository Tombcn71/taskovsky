ALTER TABLE "documents" ADD COLUMN "template_version" integer;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "finds" jsonb;--> statement-breakpoint
ALTER TABLE "templates" ADD COLUMN "body" text;--> statement-breakpoint
ALTER TABLE "templates" ADD COLUMN "fields" jsonb;--> statement-breakpoint
ALTER TABLE "templates" ADD COLUMN "version" integer;