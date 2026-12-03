/**
 * 2026-27 Premier League clubs, matching the web app's `teams` table (same ids).
 * Crests are SVGs served by the website from `static/crests/<id>.svg`, so they're transparent on the
 * app's green and can be fixed in one place. Most are the vector crests from each club's Wikipedia
 * article, with their `<style>` classes inlined as attributes for the native SVG renderers. Three stay
 * on football-data.org's vectors: Liverpool (Wikipedia's is ~860 KB of gradients), Manchester United
 * (Wikipedia's uses a blur filter) and Coventry (Wikipedia's colours are embedded PNGs behind masks;
 * ours is a trace with the white background removed).
 * `colour` is the club's primary colour, used to tint the club picker.
 */
import { API_URL } from '@/lib/api-url';

/**
 * Bump when a crest file changes: expo-image keeps images on disk by URL, so without a new URL
 * phones would go on showing the old one.
 */
const CREST_VERSION = 5;
const crest = (id: string) => `${API_URL}/crests/${id}.svg?v=${CREST_VERSION}`;

export type Club = {
	id: string;
	name: string;
	short: string;
	crest: string;
	colour: string;
};

export const CLUBS: readonly Club[] = [
	{ id: 'ars', name: 'Arsenal', short: 'ARS', crest: crest('ars'), colour: '#EF0107' },
	{ id: 'avl', name: 'Aston Villa', short: 'AVL', crest: crest('avl'), colour: '#95BFE5' },
	{ id: 'bou', name: 'Bournemouth', short: 'BOU', crest: crest('bou'), colour: '#DA291C' },
	{ id: 'bre', name: 'Brentford', short: 'BRE', crest: crest('bre'), colour: '#E30613' },
	{ id: 'bha', name: 'Brighton', short: 'BHA', crest: crest('bha'), colour: '#0057B8' },
	{ id: 'che', name: 'Chelsea', short: 'CHE', crest: crest('che'), colour: '#034694' },
	{ id: 'cov', name: 'Coventry City', short: 'COV', crest: crest('cov'), colour: '#59CBE8' },
	{ id: 'cry', name: 'Crystal Palace', short: 'CRY', crest: crest('cry'), colour: '#1B458F' },
	{ id: 'eve', name: 'Everton', short: 'EVE', crest: crest('eve'), colour: '#003399' },
	{ id: 'ful', name: 'Fulham', short: 'FUL', crest: crest('ful'), colour: '#CC0000' },
	{ id: 'hul', name: 'Hull City', short: 'HUL', crest: crest('hul'), colour: '#F5A12D' },
	{ id: 'ips', name: 'Ipswich Town', short: 'IPS', crest: crest('ips'), colour: '#3A64A3' },
	{ id: 'lee', name: 'Leeds United', short: 'LEE', crest: crest('lee'), colour: '#FFCD00' },
	{ id: 'liv', name: 'Liverpool', short: 'LIV', crest: crest('liv'), colour: '#C8102E' },
	{ id: 'mci', name: 'Manchester City', short: 'MCI', crest: crest('mci'), colour: '#6CABDD' },
	{ id: 'mun', name: 'Manchester United', short: 'MUN', crest: crest('mun'), colour: '#DA291C' },
	{ id: 'new', name: 'Newcastle United', short: 'NEW', crest: crest('new'), colour: '#41B6E6' },
	{ id: 'not', name: "Nott'm Forest", short: 'NOT', crest: crest('not'), colour: '#DD0000' },
	{ id: 'sun', name: 'Sunderland', short: 'SUN', crest: crest('sun'), colour: '#EB172B' },
	{ id: 'tot', name: 'Tottenham', short: 'TOT', crest: crest('tot'), colour: '#132257' },
];

export const clubById = (id: string | null | undefined): Club | undefined =>
	CLUBS.find((club) => club.id === id);
