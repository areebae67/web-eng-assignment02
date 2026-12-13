const express = require('express');
const bcrypt = require('bcryptjs');
const { pool } = require('../db');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(body) {
  const { name, email, password } = body;
  const errors = {};

  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
    errors.name = 'Enter your full name (2 to 100 characters).';
  }
  if (typeof email !== 'string' || email.length > 255 || !EMAIL_RE.test(email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
    errors.password = 'Use 8 to 72 characters.';
  }
  return errors;
}

// POST /users -> register a new user
router.post('/', async (req, res, next) => {
  try {
    const body = req.body || {};
    const errors = validate(body);
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ error: 'Validation failed', errors });
    }

    const name = body.name.trim();
    const email = body.email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(body.password, 10);

    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, created_at`,
      [name, email, passwordHash]
    );

    const user = rows[0];
    return res.status(201).json({
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.created_at,
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        error: 'Email already registered',
        errors: { email: 'An account with this email already exists.' },
      });
    }
    return next(err);
  }
});

module.exports = router;
