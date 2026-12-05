ALTER TABLE "customers" ADD COLUMN "vat_tax_number" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "country" text DEFAULT 'NL' NOT NULL;--> statement-breakpoint
ALTER TABLE "workspaces" ADD COLUMN "staff_sees_tax_ids" boolean DEFAULT false NOT NULL;