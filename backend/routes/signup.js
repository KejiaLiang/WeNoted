const express = require('express');
const db = require('../db');
const router = express.Router();

router.post('/', async (req, res) => {

	try {
		const { email, passwordhash, firstname, surname} = req.body;

		if (!firstname || !surname || !email || !passwordhash) {
			return res.status(400).json({error: 'Missing required fields'});
		}

		const existingUser = await db.query('SELECT email FROM users WHERE email = ?', [email]);

		if (existingUser.length > 0) {
			return res.status(409).json({error: 'Email already exists'});
		}

		await db.query(
			`INSERT INTO users(
			email, hashed_password, first_name, last_name) 
			VALUES (?, ?, ?, ?)`
			, [email, passwordhash, firstname, surname]);

		res.status(201).json({ message: 'User created'});

	} catch (error) {
		console.error(error);
		res.status(500).json({ error: 'Server error'});
	}
});

module.exports = router;
