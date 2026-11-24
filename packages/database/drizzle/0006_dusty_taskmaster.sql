ALTER TABLE "calendar_events" ADD COLUMN IF NOT EXISTS "color" varchar(7);--> statement-breakpoint
ALTER TABLE "calendar_events" ADD COLUMN IF NOT EXISTS "event_type" varchar(30);--> statement-breakpoint
-- Drop Google sync tokens so the next sync re-fetches every event and fills color/event_type on existing rows.
UPDATE "calendars" SET "sync_token" = NULL WHERE "account_id" IN (SELECT "id" FROM "calendar_accounts" WHERE "provider" = 'google');
