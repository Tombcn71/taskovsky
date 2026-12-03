ALTER TABLE "workspaces" ADD COLUMN "plan" text DEFAULT 'pro' NOT NULL;--> statement-breakpoint
ALTER TABLE "workspaces" ADD COLUMN "interval" text DEFAULT 'month' NOT NULL;--> statement-breakpoint
ALTER TABLE "workspaces" ADD COLUMN "status" text DEFAULT 'trial' NOT NULL;--> statement-breakpoint
ALTER TABLE "workspaces" ADD COLUMN "trial_ends_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "workspaces" ADD COLUMN "current_period_end" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "workspaces" ADD COLUMN "mollie_customer_id" text;--> statement-breakpoint
ALTER TABLE "workspaces" ADD COLUMN "mollie_subscription_id" text;--> statement-breakpoint
ALTER TABLE "workspaces" ADD COLUMN "pending_payment_id" text;