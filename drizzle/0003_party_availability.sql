CREATE TABLE "availabilities" (
	"id" text PRIMARY KEY NOT NULL,
	"participation_id" text NOT NULL,
	"day" date NOT NULL,
	CONSTRAINT "availabilities_participation_day_uq" UNIQUE("participation_id","day")
);
--> statement-breakpoint
ALTER TABLE "groups" ADD COLUMN "party_start" date;--> statement-breakpoint
ALTER TABLE "groups" ADD COLUMN "party_end" date;--> statement-breakpoint
ALTER TABLE "availabilities" ADD CONSTRAINT "availabilities_participation_id_participations_id_fk" FOREIGN KEY ("participation_id") REFERENCES "public"."participations"("id") ON DELETE cascade ON UPDATE no action;