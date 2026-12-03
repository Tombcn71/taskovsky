ALTER TABLE "documents" ALTER COLUMN "project_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "space_id" text;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "kind" text DEFAULT 'contract' NOT NULL;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "assessment" jsonb;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "extra" text;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "attachment_name" text;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "attachment_type" text;--> statement-breakpoint
ALTER TABLE "documents" ADD COLUMN "attachment_data" text;