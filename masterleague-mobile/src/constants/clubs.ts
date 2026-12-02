/**
 * 2026-27 Premier League clubs, matching the web app's `teams` table (same ids and crests).
 * Crests load from football-data.org (the website's source): SVGs where they're clean (Bournemouth's
 * is 1044), and the website's transparent PNGs for Coventry, Ipswich, Forest and Sunderland, whose SVGs
 * have a solid white background baked in.
 * Static for onboarding; moves to the backend's teams endpoint once the app is wired to the API.
 * `colour` is the club's primary colour, used to tint the club picker.
 */
export type Club = {
	id: string;
	name: string;
	short: string;
	crest: string;
	colour: string;
};

export const CLUBS: readonly Club[] = [
	{ id: 'ars', name: 'Arsenal', short: 'ARS', crest: 'https://crests.football-data.org/57.svg', colour: '#EF0107' },
	{ id: 'avl', name: 'Aston Villa', short: 'AVL', crest: 'https://crests.football-data.org/58.svg', colour: '#95BFE5' },
	{ id: 'bou', name: 'Bournemouth', short: 'BOU', crest: 'https://crests.football-data.org/1044.svg', colour: '#DA291C' },
	{ id: 'bre', name: 'Brentford', short: 'BRE', crest: 'https://crests.football-data.org/402.svg', colour: '#E30613' },
	{ id: 'bha', name: 'Brighton', short: 'BHA', crest: 'https://crests.football-data.org/397.svg', colour: '#0057B8' },
	{ id: 'che', name: 'Chelsea', short: 'CHE', crest: 'https://crests.football-data.org/61.svg', colour: '#034694' },
	{ id: 'cov', name: 'Coventry City', short: 'COV', crest: 'https://crests.football-data.org/1076.png', colour: '#59CBE8' },
	{ id: 'cry', name: 'Crystal Palace', short: 'CRY', crest: 'https://crests.football-data.org/354.svg', colour: '#1B458F' },
	{ id: 'eve', name: 'Everton', short: 'EVE', crest: 'https://crests.football-data.org/62.svg', colour: '#003399' },
	{ id: 'ful', name: 'Fulham', short: 'FUL', crest: 'https://crests.football-data.org/63.svg', colour: '#CC0000' },
	{ id: 'hul', name: 'Hull City', short: 'HUL', crest: 'https://crests.football-data.org/322.svg', colour: '#F5A12D' },
	{ id: 'ips', name: 'Ipswich Town', short: 'IPS', crest: 'https://crests.football-data.org/349.png', colour: '#3A64A3' },
	{ id: 'lee', name: 'Leeds United', short: 'LEE', crest: 'https://crests.football-data.org/341.svg', colour: '#FFCD00' },
	{ id: 'liv', name: 'Liverpool', short: 'LIV', crest: 'https://crests.football-data.org/64.svg', colour: '#C8102E' },
	{ id: 'mci', name: 'Manchester City', short: 'MCI', crest: 'https://crests.football-data.org/65.svg', colour: '#6CABDD' },
	{ id: 'mun', name: 'Manchester United', short: 'MUN', crest: 'https://crests.football-data.org/66.svg', colour: '#DA291C' },
	{ id: 'new', name: 'Newcastle United', short: 'NEW', crest: 'https://crests.football-data.org/67.svg', colour: '#41B6E6' },
	{ id: 'not', name: "Nott'm Forest", short: 'NOT', crest: 'https://crests.football-data.org/351.png', colour: '#DD0000' },
	{ id: 'sun', name: 'Sunderland', short: 'SUN', crest: 'https://crests.football-data.org/71.png', colour: '#EB172B' },
	{ id: 'tot', name: 'Tottenham', short: 'TOT', crest: 'https://crests.football-data.org/73.svg', colour: '#132257' },
];

export const clubById = (id: string | null | undefined): Club | undefined =>
	CLUBS.find((club) => club.id === id);
