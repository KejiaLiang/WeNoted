const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../db');
const router = express.Router();

const SALT_ROUNDS = 12;

router.post('/', async (req, res) => {
  try {
    const { email, password, firstname, surname } = req.body;

    if (!firstname || !surname || !email || !password) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    if (firstname.length > 50) {
      return res.status(400).json({ error: 'First name must be 50 characters or fewer.' });
    }
    if (email.length > 50) {
      return res.status(400).json({ error: 'Email must be 50 characters or fewer.' });
    }
    if (surname.length > 50) {
      return res.status(400).json({ error: 'Surname must be 50 characters or fewer.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }
    if (password.length > 100) {
      return res.status(400).json({ error: 'Password must be 100 characters or fewer.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail.length > 50) {
      return res.status(400).json({ error: 'Email must be 50 characters or fewer.' });
    }
    if (!cleanEmail.endsWith('@mail.mcgill.ca') || cleanEmail.length <= '@mail.mcgill.ca'.length) {
      return res.status(400).json({ error: 'Email must end with @mail.mcgill.ca' });
    }

    const existingUser = await db.query('SELECT email FROM users WHERE email = ?', [email]);
    if (existingUser.length > 0) {
      return res.status(409).json({ error: 'Email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    await db.query(
      `INSERT INTO users (email, hashed_password, first_name, last_name)
       VALUES (?, ?, ?, ?)`,
      [email, hashedPassword, firstname, surname]
    );

    return res.status(201).json({ message: 'User created' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
