import {
	bigint,
	bigserial,
	boolean,
	date,
	integer,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
	varchar,
} from "drizzle-orm/pg-core";

// Existing Django-managed tables. Names match the legacy schema so migration runs in place without copying data.
export const person = pgTable("users_person", {
	id: bigserial("id", { mode: "number" }).primaryKey(),
	name: varchar("name", { length: 255 }).notNull(),
	student_designator: varchar("student_designator", { length: 20 }).notNull().default("UTSG"),
});

export const competitionSession = pgTable("results_competitionsession", {
	id: bigserial("id", { mode: "number" }).primaryKey(),
	name: varchar("name", { length: 255 }).notNull(),
	start_date: date("start_date").notNull(),
});

export const competition = pgTable("results_competition", {
	id: bigserial("id", { mode: "number" }).primaryKey(),
	name: varchar("name", { length: 255 }).notNull(),
	date: date("date").notNull(),
	session_id: bigint("session_id", { mode: "number" }).references(() => competitionSession.id, {
		onDelete: "set null",
	}),
	student_designator: varchar("student_designator", { length: 20 }).notNull().default("UTSG"),
});

export const result = pgTable(
	"results_result",
	{
		id: bigserial("id", { mode: "number" }).primaryKey(),
		person_id: bigint("person_id", { mode: "number" })
			.notNull()
			.references(() => person.id, { onDelete: "cascade" }),
		competition_id: bigint("competition_id", { mode: "number" })
			.notNull()
			.references(() => competition.id, { onDelete: "cascade" }),
		event: varchar("event", { length: 10 }).notNull(),
		round: integer("round").notNull(),
		time1: integer("time1").notNull().default(0),
		time2: integer("time2").notNull().default(0),
		time3: integer("time3").notNull().default(0),
		time4: integer("time4").notNull().default(0),
		time5: integer("time5").notNull().default(0),
		single: integer("single"),
		average: integer("average"),
	},
	(table) => [
		uniqueIndex("unique_result_per_person").on(table.person_id, table.competition_id, table.event, table.round),
	],
);

export const scrambleSet = pgTable(
	"scrambles_scrambleset",
	{
		id: bigserial("id", { mode: "number" }).primaryKey(),
		competition_id: bigint("competition_id", { mode: "number" })
			.notNull()
			.references(() => competition.id, { onDelete: "cascade" }),
		event: varchar("event", { length: 10 }).notNull(),
		round: integer("round").notNull(),
		scramble_set: integer("scramble_set").notNull(),
		generated_on: timestamp("generated_on", { withTimezone: true }).notNull().defaultNow(),
		visible: boolean("visible").notNull().default(false),
	},
	(table) => [
		uniqueIndex("unique_scramble_set_per_competition_event_round").on(
			table.competition_id,
			table.event,
			table.round,
			table.scramble_set,
		),
	],
);

export const scramble = pgTable(
	"scrambles_scramble",
	{
		id: bigserial("id", { mode: "number" }).primaryKey(),
		scramble_set_id: bigint("scramble_set_id", { mode: "number" })
			.notNull()
			.references(() => scrambleSet.id, { onDelete: "cascade" }),
		scramble_num: integer("scramble_num").notNull(),
		scramble: text("scramble").notNull(),
	},
	(table) => [uniqueIndex("unique_scramble_per_set").on(table.scramble_set_id, table.scramble_num)],
);

// New auth tables. The baseline migration imports legacy Django admin accounts and upgrades hashes.
export const appUser = pgTable("app_user", {
	id: bigserial("id", { mode: "number" }).primaryKey(),
	username: varchar("username", { length: 150 }).notNull().unique(),
	password_hash: text("password_hash").notNull(),
	password_scheme: varchar("password_scheme", { length: 32 }).notNull().default("argon2id"),
	is_active: boolean("is_active").notNull().default(true),
	created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const appSession = pgTable("app_session", {
	id: text("id").primaryKey(),
	user_id: bigint("user_id", { mode: "number" })
		.notNull()
		.references(() => appUser.id, { onDelete: "cascade" }),
	expires_at: timestamp("expires_at", { withTimezone: true }).notNull(),
	created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
