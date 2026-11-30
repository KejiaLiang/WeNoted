// Coded by Yuqing Zhou
const express = require('express');
const db = require('../db');
const router = express.Router();

// Like or unlike a note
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

        if (like_record.length > 0) {
            await db.query(`
                DELETE FROM likes
                WHERE email = ? AND note_id = ?
                `, 
                [email, note_id]);
            return res.status(200).json({
                liked: false,
                message: 'Note un-liked successfully'
            });
        }
        else {
            await db.query(`
                INSERT INTO likes (email, note_id)
                VALUES (?, ?)
                `, 
                [email, note_id]);

            return res.status(201).json({
                liked: true,
                message: 'Note liked successfully'
            });
        }

    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: 'Database error'
        });
    }
});

// Save or unsave a note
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
            await db.query(`
                DELETE FROM saves
                WHERE email = ? AND note_id = ?
                `, 
                [email, note_id]);

            return res.status(200).json({
                saved: false,
                message: 'Note un-saved successfully'
            });
        }
        else {
            await db.query(`
                INSERT INTO saves (email, note_id, save_time)
                VALUES (?, ?, NOW())
            `, 
            [email, note_id]);

            return res.status(201).json({
                saved: true,
                message: 'Note saved successfully'
            });
        }   

    } catch (error) {
        console.error(error);

        res.status(500).json({
            error: 'Database error'
        });
    }
});


module.exports = router;