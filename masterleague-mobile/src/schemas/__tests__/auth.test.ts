import { signInSchema, signUpSchema } from '@/schemas/auth';

/** The messages a field fails with, or [] when it passes. */
const errorsFor = (result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }, field: string) =>
	result.success ? [] : result.error!.issues.filter((i) => i.path[0] === field).map((i) => i.message);

const EMAIL_MSG = 'Please enter a valid email address';
const PASSWORD_MSG = 'Password must be at least 8 characters';

describe('signInSchema', () => {
	const valid = { email: 'player@masterleague.app', password: '12345678' };

	test('accepts a valid email and an 8-character password', () => {
		expect(signInSchema.safeParse(valid).success).toBe(true);
	});

	test('empty fields fail with both messages', () => {
		const result = signInSchema.safeParse({ email: '', password: '' });
		expect(errorsFor(result, 'email')).toEqual([EMAIL_MSG]);
		expect(errorsFor(result, 'password')).toEqual([PASSWORD_MSG]);
	});

	test('whitespace-only email fails', () => {
		expect(errorsFor(signInSchema.safeParse({ ...valid, email: '    ' }), 'email')).toEqual([EMAIL_MSG]);
	});

	test('trims spaces around an otherwise valid email', () => {
		const result = signInSchema.safeParse({ ...valid, email: '  player@masterleague.app  ' });
		expect(result.success && result.data.email).toBe('player@masterleague.app');
	});

	test.each(['player', 'player@', '@masterleague.app', 'player@masterleague', 'pla yer@masterleague.app', 'player@@masterleague.app', 'player@masterleague..app'])(
		'rejects invalid email %p',
		(email) => {
			expect(errorsFor(signInSchema.safeParse({ ...valid, email }), 'email')).toEqual([EMAIL_MSG]);
		}
	);

	test('7-character password fails, 8 passes', () => {
		expect(errorsFor(signInSchema.safeParse({ ...valid, password: '1234567' }), 'password')).toEqual([PASSWORD_MSG]);
		expect(signInSchema.safeParse({ ...valid, password: '12345678' }).success).toBe(true);
	});

	test('password is not trimmed: eight spaces count as eight characters', () => {
		// Same as the website: passwords are taken as typed.
		expect(signInSchema.safeParse({ ...valid, password: '        ' }).success).toBe(true);
	});

	test('very long input is accepted (no max length on these fields)', () => {
		const long = 'a'.repeat(5000);
		// zod's email() doesn't enforce RFC length limits; the server is the backstop for absurd input.
		expect(signInSchema.safeParse({ email: `${long}@masterleague.app`, password: long }).success).toBe(true);
	});
});

describe('signUpSchema', () => {
	const valid = { firstName: 'Bo', lastName: 'Li', email: 'player@masterleague.app', password: '12345678' };
	const FIRST_MSG = 'First name must be at least 2 characters';
	const LAST_MSG = 'Last name must be at least 2 characters';

	test('accepts the shortest valid names', () => {
		expect(signUpSchema.safeParse(valid).success).toBe(true);
	});

	test('empty form fails on every field', () => {
		const result = signUpSchema.safeParse({ firstName: '', lastName: '', email: '', password: '' });
		expect(errorsFor(result, 'firstName')).toEqual([FIRST_MSG]);
		expect(errorsFor(result, 'lastName')).toEqual([LAST_MSG]);
		expect(errorsFor(result, 'email')).toEqual([EMAIL_MSG]);
		expect(errorsFor(result, 'password')).toEqual([PASSWORD_MSG]);
	});

	test('whitespace-only names fail', () => {
		const result = signUpSchema.safeParse({ ...valid, firstName: '   ', lastName: '\t \n' });
		expect(errorsFor(result, 'firstName')).toEqual([FIRST_MSG]);
		expect(errorsFor(result, 'lastName')).toEqual([LAST_MSG]);
	});

	test('one character after trimming fails, two pass', () => {
		expect(errorsFor(signUpSchema.safeParse({ ...valid, firstName: ' A ' }), 'firstName')).toEqual([FIRST_MSG]);
		expect(errorsFor(signUpSchema.safeParse({ ...valid, lastName: ' B ' }), 'lastName')).toEqual([LAST_MSG]);
		const result = signUpSchema.safeParse({ ...valid, firstName: ' Al ', lastName: ' Bo ' });
		expect(result.success && [result.data.firstName, result.data.lastName]).toEqual(['Al', 'Bo']);
	});

	test.each([
		['accented', 'Zoë', 'Ñúñez'],
		['non-Latin', '李雷', 'Иван'],
		['apostrophe and hyphen', "O'Neil", 'Smith-Jones'],
		['emoji pair', '😀😀', '⚽️⚽️'],
	])('accepts %s names', (_label, firstName, lastName) => {
		expect(signUpSchema.safeParse({ ...valid, firstName, lastName }).success).toBe(true);
	});

	test('a single emoji counts by UTF-16 length, so it passes the 2-character minimum', () => {
		// zod's min() counts string length (UTF-16 units), and "😀" is two units. Documents current behaviour.
		expect('😀'.length).toBe(2);
		expect(signUpSchema.safeParse({ ...valid, firstName: '😀' }).success).toBe(true);
	});

	test('very long names are accepted', () => {
		expect(signUpSchema.safeParse({ ...valid, firstName: 'A'.repeat(2000), lastName: 'B'.repeat(2000) }).success).toBe(true);
	});
});
