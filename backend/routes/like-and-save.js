const express = require('express');
const db = require('../db');
const router = express.Router();

router.post('/like', async (req, res) => {
    try {
        const email = req.body.email;
        const note_id = req.body.note_id;

        if (!email) {
            return res.status(400).json({
                error: 'Email Missing'
            });
        }

        if (!note_id) {
            return res.status(400).json({
                error: 'Note ID Missing'
            });
        }

        const like_record = await db.query(`
            SELECT *
            FROM likes
            WHERE email = ? AND note_id = ?
            `, 
            [email, note_id]
        )

        // debug
        console.log('Email:', email);
        console.log('Note ID:', note_id);
        console.log('Like records:', like_record);
        console.log('Number of records:', like_record.length);
        // debug

        if (like_record.length > 0) {
            return res.status(409).json({
                error: 'You already liked this note'
            });
        }

        await db.query(`
            INSERT INTO likes (email, note_id)
            VALUES (?, ?)
            `, 
            [email, note_id]);

        return res.status(201).json({
            message: 'Note liked successfully'
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: 'Database error'
        });
    }
});

router.post('/save', async (req, res) => {
    try {
        const email = req.body.email;
        const note_id = req.body.note_id;

        if (!email) {
            return res.status(400).json({
                error: 'Email Missing'
            });
        }

        if (!note_id) {
            return res.status(400).json({
                error: 'Note ID Missing'
            });
        }

        const save_record = await db.query(`
            SELECT *
            FROM saves
            WHERE email = ? AND note_id = ?
            `, 
            [email, note_id]
        )

        if (save_record.length > 0) {
            return res.status(409).json({
                error: 'You already saved this note'
            });
        }

        await db.query(`
            INSERT INTO saves (email, note_id)
            VALUES (?, ?)
        `, [email, note_id]);

        return res.status(201).json({
            message: 'Note saved successfully'
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: 'Database error'
        });
    }
});


module.exports = router;