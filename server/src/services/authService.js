import bcrypt from 'bcryptjs';
import { AppError } from '../utils/errors.js';
import { signAuthToken } from '../middleware/auth.js';
import {
  validateLoginInput,
  validateRegistrationInput,
} from '../utils/validators.js';

const BCRYPT_ROUNDS = 10;

function formatUser(row) {
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    createdAt: row.created_at,
  };
}

export async function registerUser(pool, input) {
  const { valid, errors, data } = validateRegistrationInput(input);
  if (!valid) {
    const firstMessage = Object.values(errors)[0];
    throw new AppError(400, firstMessage, errors);
  }

  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [
    data.email,
  ]);
  if (existing.rows.length > 0) {
    throw new AppError(409, 'An account with this email already exists.', {
      email: 'An account with this email already exists.',
    });
  }

  const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, created_at`,
    [data.name, data.email, passwordHash]
  );

  const user = formatUser(result.rows[0]);
  const token = signAuthToken(user);
  return { token, user };
}

export async function loginUser(pool, input) {
  const { valid, errors, data } = validateLoginInput(input);
  if (!valid) {
    const firstMessage = Object.values(errors)[0];
    throw new AppError(400, firstMessage, errors);
  }

  const result = await pool.query(
    `SELECT id, name, email, password_hash, created_at
     FROM users
     WHERE email = $1`,
    [data.email]
  );

  if (result.rows.length === 0) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const row = result.rows[0];
  const matches = await bcrypt.compare(data.password, row.password_hash);
  if (!matches) {
    throw new AppError(401, 'Invalid email or password.');
  }

  const user = formatUser(row);
  const token = signAuthToken(user);
  return { token, user };
}

export async function getCurrentUser(pool, userId) {
  const result = await pool.query(
    `SELECT id, name, email, created_at
     FROM users
     WHERE id = $1`,
    [userId]
  );
  if (result.rows.length === 0) {
    throw new AppError(404, 'User not found.');
  }
  return formatUser(result.rows[0]);
}
