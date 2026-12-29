import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTestContext } from './testHelpers.js';

async function registerAndGetToken(app, user) {
  const res = await request(app).post('/api/auth/register').send(user);
  expect(res.status).toBe(201);
  return { token: res.body.token, user: res.body.user };
}

describe('Sweety API integration tests', () => {
  let ctx;

  beforeEach(async () => {
    ctx = await createTestContext({ today: '2026-10-15' });
  });

  afterEach(async () => {
    await ctx.pool.end();
  });

  it('registers users with bcrypt-hashed passwords and isolates readings per user', async () => {
    const alice = await registerAndGetToken(ctx.app, {
      name: 'Alice',
      email: 'alice@example.com',
      password: 'Password123!',
    });
    const bob = await registerAndGetToken(ctx.app, {
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password456!',
    });

    // Verify password is never stored in plain text
    const stored = await ctx.pool.query(
      'SELECT password_hash FROM users WHERE email = $1',
      ['alice@example.com']
    );
    expect(stored.rows[0].password_hash).not.toBe('Password123!');
    expect(stored.rows[0].password_hash).toMatch(/^\$2[ab]\$/);

    // Login works with valid credentials and rejects wrong password
    const badLogin = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'wrong' });
    expect(badLogin.status).toBe(401);

    const goodLogin = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'ALICE@example.com', password: 'Password123!' });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.body.token).toBeTruthy();

    // Alice adds a reading
    const createRes = await request(ctx.app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${alice.token}`)
      .send({ date: '2026-10-15', slot: 'morning_fasting', value: 98 });
    expect(createRes.status).toBe(201);
    const aliceReadingId = createRes.body.reading.id;

    // Bob cannot see, edit, or delete Alice's reading
    const bobList = await request(ctx.app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${bob.token}`);
    expect(bobList.status).toBe(200);
    expect(bobList.body.readings).toHaveLength(0);

    const bobGet = await request(ctx.app)
      .get(`/api/readings/${aliceReadingId}`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(bobGet.status).toBe(404);

    const bobEdit = await request(ctx.app)
      .put(`/api/readings/${aliceReadingId}`)
      .set('Authorization', `Bearer ${bob.token}`)
      .send({ date: '2026-10-15', slot: 'morning_fasting', value: 110 });
    expect(bobEdit.status).toBe(404);

    const bobDelete = await request(ctx.app)
      .delete(`/api/readings/${aliceReadingId}`)
      .set('Authorization', `Bearer ${bob.token}`);
    expect(bobDelete.status).toBe(404);
  });

  it('enforces all glucose validation rules with exact error messages', async () => {
    const { token } = await registerAndGetToken(ctx.app, {
      name: 'Maya',
      email: 'maya@example.com',
      password: 'Password123!',
    });

    // Missing value
    const missing = await request(ctx.app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-10-15', slot: 'after_lunch', value: '' });
    expect(missing.status).toBe(400);
    expect(missing.body.error).toBe('Please enter a glucose value.');

    // Invalid range / decimal
    const outOfRange = await request(ctx.app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-10-15', slot: 'after_lunch', value: 650 });
    expect(outOfRange.status).toBe(400);
    expect(outOfRange.body.error).toBe('Value must be between 40 and 600 mg/dl.');

    // Future date
    const future = await request(ctx.app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-10-16', slot: 'after_lunch', value: 140 });
    expect(future.status).toBe(400);
    expect(future.body.error).toBe('Date cannot be in the future.');

    // Create 1st reading (After lunch)
    const first = await request(ctx.app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-10-15', slot: 'after_lunch', value: 145 });
    expect(first.status).toBe(201);

    // Duplicate slot on same day
    const duplicate = await request(ctx.app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-10-15', slot: 'after_lunch', value: 150 });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error).toBe(
      'You already have an After lunch reading for this date.'
    );

    // Fill remaining 3 slots
    for (const [slot, value] of [
      ['morning_fasting', 98],
      ['after_breakfast', 132],
      ['after_dinner', 128],
    ]) {
      const res = await request(ctx.app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: '2026-10-15', slot, value });
      expect(res.status).toBe(201);
    }

    // 5th reading on same day rejected
    const fifth = await request(ctx.app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-10-15', slot: 'after_lunch', value: 160 });
    expect(fifth.status).toBe(409);
    expect(fifth.body.error).toBe('You can add only 4 readings per day.');
  });

  it('supports editing and deleting readings without false duplicate conflicts', async () => {
    const { token } = await registerAndGetToken(ctx.app, {
      name: 'Rohan',
      email: 'rohan@example.com',
      password: 'Password123!',
    });

    const created = await request(ctx.app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-10-15', slot: 'morning_fasting', value: 105 });
    const id = created.body.reading.id;

    // Editing same reading in place succeeds
    const edited = await request(ctx.app)
      .put(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ date: '2026-10-15', slot: 'morning_fasting', value: 112 });
    expect(edited.status).toBe(200);
    expect(edited.body.reading.value).toBe(112);

    const deleted = await request(ctx.app)
      .delete(`/api/readings/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(200);

    const afterDelete = await request(ctx.app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${token}`);
    expect(afterDelete.body.readings).toHaveLength(0);
  });

  it('calculates daily, month-to-date, and previous month reports accurately', async () => {
    const { token } = await registerAndGetToken(ctx.app, {
      name: 'Priya',
      email: 'priya@example.com',
      password: 'Password123!',
    });

    const entries = [
      // Previous month (September 2026)
      { date: '2026-09-01', slot: 'morning_fasting', value: 90 },
      { date: '2026-09-30', slot: 'after_dinner', value: 150 },
      // Excluded (August 2026)
      { date: '2026-08-31', slot: 'after_dinner', value: 300 },
      // Month-to-date (1–15 Oct 2026)
      { date: '2026-10-01', slot: 'morning_fasting', value: 100 },
      { date: '2026-10-15', slot: 'morning_fasting', value: 110 },
      { date: '2026-10-15', slot: 'after_lunch', value: 161 },
    ];

    for (const entry of entries) {
      const res = await request(ctx.app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send(entry);
      expect(res.status).toBe(201);
    }

    const reportRes = await request(ctx.app)
      .get('/api/reports?date=2026-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(reportRes.status).toBe(200);
    expect(reportRes.body.daily.range.label).toBe('15 Oct 2026');
    expect(reportRes.body.daily.summary).toEqual({
      count: 2,
      highest: 161,
      lowest: 110,
      average: 135.5,
    });
    expect(reportRes.body.daily.readings.map((r) => r.slot)).toEqual([
      'morning_fasting',
      'after_lunch',
    ]);

    expect(reportRes.body.monthToDate.range).toEqual({
      start: '2026-10-01',
      end: '2026-10-15',
      label: '1 Oct – 15 Oct 2026',
    });
    expect(reportRes.body.monthToDate.summary).toEqual({
      count: 3,
      highest: 161,
      lowest: 100,
      average: 123.7,
    });

    expect(reportRes.body.monthly.range).toEqual({
      start: '2026-09-01',
      end: '2026-09-30',
      label: '1 Sep – 30 Sep 2026',
    });
    expect(reportRes.body.monthly.summary).toEqual({
      count: 2,
      highest: 150,
      lowest: 90,
      average: 120,
    });
  });

  it('paginates GET /api/readings cleanly', async () => {
    const { token } = await registerAndGetToken(ctx.app, {
      name: 'Kiran',
      email: 'kiran@example.com',
      password: 'Password123!',
    });

    for (let day = 1; day <= 5; day += 1) {
      await request(ctx.app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({
          date: `2026-10-${String(day).padStart(2, '0')}`,
          slot: 'morning_fasting',
          value: 95 + day,
        });
    }

    const page1 = await request(ctx.app)
      .get('/api/readings?page=1&limit=2')
      .set('Authorization', `Bearer ${token}`);
    expect(page1.status).toBe(200);
    expect(page1.body.readings).toHaveLength(2);
    expect(page1.body.pagination).toEqual({
      page: 1,
      limit: 2,
      total: 5,
      totalPages: 3,
      hasNextPage: true,
      hasPrevPage: false,
    });

    const page3 = await request(ctx.app)
      .get('/api/readings?page=3&limit=2')
      .set('Authorization', `Bearer ${token}`);
    expect(page3.body.readings).toHaveLength(1);
    expect(page3.body.pagination.hasNextPage).toBe(false);
    expect(page3.body.pagination.hasPrevPage).toBe(true);
  });

  it('returns empty report summaries gracefully when no readings exist', async () => {
    const { token } = await registerAndGetToken(ctx.app, {
      name: 'Empty User',
      email: 'empty@example.com',
      password: 'Password123!',
    });

    const res = await request(ctx.app)
      .get('/api/reports?date=2026-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.daily.summary).toEqual({
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    });
    expect(res.body.daily.readings).toEqual([]);
  });
});
