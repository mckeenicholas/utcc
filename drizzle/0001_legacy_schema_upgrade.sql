-- Bring databases created by older Django migrations in line with the Drizzle schema.
-- Baseline uses CREATE TABLE IF NOT EXISTS, so columns added by the final Django
-- migrations may be missing on existing installations.
-- 1. users_person: migrate is_uoft_student -> student_designator (Django users 0004).
DO $$
DECLARE
	has_old_column boolean;
	had_new_column boolean;
BEGIN
	SELECT EXISTS (
		SELECT 1 FROM information_schema.columns
		WHERE table_schema = 'public' AND table_name = 'users_person' AND column_name = 'is_uoft_student'
	) INTO has_old_column;
	SELECT EXISTS (
		SELECT 1 FROM information_schema.columns
		WHERE table_schema = 'public' AND table_name = 'users_person' AND column_name = 'student_designator'
	) INTO had_new_column;

	IF NOT had_new_column THEN
		ALTER TABLE "users_person" ADD COLUMN "student_designator" varchar(20) DEFAULT 'UTSG' NOT NULL;
	END IF;

	IF has_old_column THEN
		IF NOT had_new_column THEN
			UPDATE "users_person"
			SET "student_designator" = CASE WHEN "is_uoft_student" THEN 'UTSG' ELSE 'Non-UofT' END;
		END IF;
		ALTER TABLE "users_person" DROP COLUMN "is_uoft_student";
	END IF;
END $$;
--> statement-breakpoint
-- 2. results_competition.student_designator (Django results 0014).
ALTER TABLE "results_competition" ADD COLUMN IF NOT EXISTS "student_designator" varchar(20) DEFAULT 'UTSG' NOT NULL;
--> statement-breakpoint
-- 3. Defaults that Django applied in Python but Drizzle expects in the database.
ALTER TABLE "results_result" ALTER COLUMN "time1" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "results_result" ALTER COLUMN "time2" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "results_result" ALTER COLUMN "time3" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "results_result" ALTER COLUMN "time4" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "results_result" ALTER COLUMN "time5" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "scrambles_scrambleset" ALTER COLUMN "generated_on" SET DEFAULT now();
--> statement-breakpoint
ALTER TABLE "scrambles_scrambleset" ALTER COLUMN "visible" SET DEFAULT false;
