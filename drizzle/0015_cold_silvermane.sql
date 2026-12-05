CREATE TABLE "post_items" (
	"id" text NOT NULL,
	"org_id" text NOT NULL,
	"space_id" text NOT NULL,
	"status" text DEFAULT 'nieuw' NOT NULL,
	"file_name" text,
	"file_type" text,
	"file_data" text,
	"sender" text DEFAULT '' NOT NULL,
	"letter_date" text DEFAULT '' NOT NULL,
	"reference" text DEFAULT '' NOT NULL,
	"subject" text DEFAULT '' NOT NULL,
	"deadline" text DEFAULT '' NOT NULL,
	"text" text DEFAULT '' NOT NULL,
	"customer_id" text,
	"note" text DEFAULT '' NOT NULL,
	"ticket_id" text,
	"created_at" text NOT NULL,
	"created_by" text DEFAULT '' NOT NULL,
	CONSTRAINT "post_items_org_id_id_pk" PRIMARY KEY("org_id","id")
);
--> statement-breakpoint
CREATE INDEX "post_org_idx" ON "post_items" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "post_customer_idx" ON "post_items" USING btree ("customer_id");