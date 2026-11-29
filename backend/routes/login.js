const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const db = require('../db');

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Missing credentials' });
    }
    if (email.trim().length > 50) {
      return res.status(400).json({ error: 'Email must be 50 characters or fewer.' });
    }
    if (password.length > 100) {
      return res.status(400).json({ error: 'Password must be 100 characters or fewer.' });
    }

    const users = await db.query(
      `SELECT
        email,
        hashed_password
       FROM users
       WHERE email = ?`,
      [email.trim()]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.hashed_password);

    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const ticket = crypto.randomBytes(15).toString('hex');

    await db.query(
      `INSERT INTO tickets
        (email, ticket, ticket_time)
       VALUES (?, ?, NOW())`,
      [user.email, ticket]
    );

    return res.json({ message: 'Login successful', ticket });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;

