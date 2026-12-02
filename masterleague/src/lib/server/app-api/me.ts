/**
 * Answer of `GET /api/app/me`. The app keeps a copy in `masterleague-mobile/src/lib/api-types.ts`.
 */
export type AppLeague = {
	id: string;
	name: string;
	slug: string;
	/** The everyone-plays league every verified user is added to. */
	isMain: boolean;
	role: string;
	players: number;
	/** null until the user has a row in this league's table. */
	position: number | null;
	points: number;
	exact: number;
};

export type AppMe = {
	user: { id: string; name: string; email: string; image: string | null };
	leagues: AppLeague[];
};
