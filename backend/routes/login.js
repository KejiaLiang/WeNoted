const express = require('express');
const crypto = require('crypto');
const db = require('../db');

const router = express.Router();

router.post('/', async (req, res) => {
	try {
		const {email,passwordhash} = req.body;

		if (!email || !passwordhash) {
			return res.status(400).json({error: 'Missing credentials'});
		}
		const users = await db.query(
				`SELECT
					email,
					hashed_password
				FROM users
				WHERE email = ?
				`, [email]);

		if (users.length === 0) {
			return res.status(401).json({error: 'Invalid email or password'});
		}
		const user = users[0];

		if (user.hashed_password !== passwordhash) {
			return res.status(401).json({error: 'Invalid email or password'});
		}

		const ticket = crypto.randomBytes(15).toString('hex');

		await db.query(
			`INSERT INTO tickets
            			(email, ticket, ticket_time)
			VALUES (?, ?, NOW())
            		`,[email, ticket]);


		res.json({message: 'Login successful', ticket: ticket});

	} catch (error) {

		console.error(error);
		res.status(500).json({error: 'Database error'});
	}
});

module.exports = router;


