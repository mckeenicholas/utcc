import {
	type CompetitionInput,
	createCompetition,
	createPerson,
	createSession as createSessionRecord,
	deleteCompetition,
	deletePerson,
	deleteResult,
	deleteScrambleSet,
	deleteSession as deleteSessionRecord,
	generateScrambleSets,
	type GenerateScramblesInput,
	type PersonInput,
	type ResultInput,
	saveResult,
	type SessionInput,
	setScrambleVisibility,
	updateCompetition,
	updatePerson,
	updateSession as updateSessionRecord,
} from "#lib/server/mutations.js";
import { protectedCommand } from "#lib/server/remote-auth.js";

export const createUser = protectedCommand((input: PersonInput) => createPerson(input));

export const updateUser = protectedCommand((input: PersonInput & { id: number }) => updatePerson(input.id, input));

export const deleteUser = protectedCommand((id: number) => deletePerson(id));

export const createSession = protectedCommand((input: SessionInput) => createSessionRecord(input));

export const updateSession = protectedCommand((input: SessionInput & { id: number }) =>
	updateSessionRecord(input.id, input),
);

export const deleteSession = protectedCommand((id: number) => deleteSessionRecord(id));

export const createCompetitionAction = protectedCommand((input: CompetitionInput) => createCompetition(input));

export const updateCompetitionAction = protectedCommand((input: CompetitionInput & { id: number }) =>
	updateCompetition(input.id, input),
);

export const deleteCompetitionAction = protectedCommand((id: number) => deleteCompetition(id));

export const saveResultAction = protectedCommand((input: ResultInput) => saveResult(input));

export const deleteResultAction = protectedCommand((id: number) => deleteResult(id));

export const generateScramblesAction = protectedCommand((input: GenerateScramblesInput) => generateScrambleSets(input));

export const deleteScrambleSetAction = protectedCommand((input: { competitionId: number; setId: number }) =>
	deleteScrambleSet(input.competitionId, input.setId),
);

export const setScrambleVisibilityAction = protectedCommand(
	(input: { competitionId: number; setId: number; visibility: boolean }) =>
		setScrambleVisibility(input.competitionId, input.setId, input.visibility),
);
