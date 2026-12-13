/**
 * Integration test for POST /users
 * - Uses a REAL PostgreSQL database (no mocking anywhere)
 * - Sends real HTTP requests to the Express app via Supertest
 * - Reads rows back from the database to prove the user was stored
 * - Removes every row it created after each test
 */
const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const { pool, initDb } = require('../src/db');

const TEST_DOMAIN = '@integration-test.example';

const validUser = () => ({
  name: 'Areeba Maqsood',
  email: `areeba${TEST_DOMAIN}`,
  password: 'StrongPass#2026',
});

beforeAll(async () => {
  await initDb();
});

afterEach(async () => {
  // Clean up all test data created during the test
  await pool.query('DELETE FROM users WHERE email LIKE $1', [`%${TEST_DOMAIN}`]);
});

afterAll(async () => {
  await pool.end();
});

describe('POST /users', () => {
  test('creates a user and stores it in the database', async () => {
    const payload = validUser();

    const res = await request(app).post('/users').send(payload);

    // 1. API response
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: payload.name, email: payload.email });
    expect(res.body.id).toEqual(expect.any(Number));
    expect(res.body).not.toHaveProperty('password');
    expect(res.body).not.toHaveProperty('password_hash');

    // 2. Verify directly in PostgreSQL
    const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [res.body.id]);
    expect(rows).toHaveLength(1);
    expect(rows[0].name).toBe(payload.name);
    expect(rows[0].email).toBe(payload.email);
    expect(rows[0].created_at).toBeInstanceOf(Date);

    // 3. Password is stored hashed, never in plain text
    expect(rows[0].password_hash).not.toBe(payload.password);
    expect(await bcrypt.compare(payload.password, rows[0].password_hash)).toBe(true);
  });

  test('normalises the email to lowercase and trims the name', async () => {
    const res = await request(app)
      .post('/users')
      .send({ name: '  Sara Khan  ', email: `Sara.Khan${TEST_DOMAIN.toUpperCase()}`, password: 'AnotherPass1' });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Sara Khan');
    expect(res.body.email).toBe(`sara.khan${TEST_DOMAIN}`);
  });

  test('rejects invalid input with 400 and stores nothing', async () => {
    const res = await request(app)
      .post('/users')
      .send({ name: 'A', email: 'not-an-email', password: 'short' });

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.errors).sort()).toEqual(['email', 'name', 'password']);

    const { rows } = await pool.query('SELECT id FROM users WHERE email = $1', ['not-an-email']);
    expect(rows).toHaveLength(0);
  });

  test('rejects a duplicate email with 409 and keeps a single row', async () => {
    const payload = validUser();

    const first = await request(app).post('/users').send(payload);
    expect(first.status).toBe(201);

    const second = await request(app).post('/users').send(payload);
    expect(second.status).toBe(409);
    expect(second.body.errors.email).toBeDefined();

    const { rows } = await pool.query('SELECT id FROM users WHERE email = $1', [payload.email]);
    expect(rows).toHaveLength(1);
  });

  test('leaves no test data behind (cleanup check)', async () => {
    const { rows } = await pool.query('SELECT id FROM users WHERE email LIKE $1', [`%${TEST_DOMAIN}`]);
    expect(rows).toHaveLength(0);
  });
});
