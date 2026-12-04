CREATE TABLE "agreements" (
	"id" text NOT NULL,
	"org_id" text NOT NULL,
	"customer_id" text NOT NULL,
	"group" text DEFAULT 'kantoor' NOT NULL,
	"type" text DEFAULT 'overig' NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"subject" text DEFAULT '' NOT NULL,
	"signed_at" text DEFAULT '' NOT NULL,
	"employee" text,
	"quote_id" text,
	"file_name" text,
	"file_type" text,
	"file_data" text,
	CONSTRAINT "agreements_org_id_id_pk" PRIMARY KEY("org_id","id")
);
--> statement-breakpoint
CREATE TABLE "customers" (
	"id" text NOT NULL,
	"org_id" text NOT NULL,
	"space_id" text NOT NULL,
	"name" text NOT NULL,
	"kind" text DEFAULT 'bedrijf' NOT NULL,
	"contact" text DEFAULT '' NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"postcode" text DEFAULT '' NOT NULL,
	"city" text DEFAULT '' NOT NULL,
	"kvk" text DEFAULT '' NOT NULL,
	"bsn" text DEFAULT '' NOT NULL,
	"btw" text DEFAULT '' NOT NULL,
	"language" text DEFAULT 'pl' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "customers_org_id_id_pk" PRIMARY KEY("org_id","id")
);
--> statement-breakpoint
ALTER TABLE "projects" ADD COLUMN "customer_id" text;--> statement-breakpoint
CREATE INDEX "agreements_org_idx" ON "agreements" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "agreements_customer_idx" ON "agreements" USING btree ("customer_id");--> statement-breakpoint
CREATE INDEX "customers_org_idx" ON "customers" USING btree ("org_id");