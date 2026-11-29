const express = require('express');
const path = require('path');
const db = require('../db');

const router = express.Router();

router.use(async (req, res, next) => {
    res.set('Cache-Control', 'private, no-store');
    const ticket = req.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!ticket) return res.status(401).json({ error: 'Please log in.' });
    const [session] = await db.query('SELECT email FROM tickets WHERE ticket = ?', [ticket]);
    if (!session) return res.status(401).json({ error: 'Please log in.' });
    req.viewer = session.email;
    next();
});

const selectNotes = `
    SELECT n.note_id, n.filepath, n.title, n.course_id AS course, n.semester, n.description,
           n.publish_time AS published, CONCAT_WS(' ', u.first_name, u.last_name) AS author,
           EXISTS(SELECT 1 FROM likes WHERE note_id = n.note_id AND email = ?) AS liked,
           EXISTS(SELECT 1 FROM saves WHERE note_id = n.note_id AND email = ?) AS saved,
           (SELECT COUNT(*) FROM likes WHERE note_id = n.note_id) AS likeCount,
           (SELECT COUNT(*) FROM comments WHERE note_id = n.note_id) AS commentCount
    FROM notes n LEFT JOIN users u ON u.email = n.publisher_email`;

function summary(row) {
    return {
        id: String(row.note_id),
        title: row.title,
        course: row.course,
        semester: row.semester,
        description: row.description,
        published: row.published,
        author: row.author,
        liked: Number(row.liked) === 1,
        saved: Number(row.saved) === 1,
        likeCount: Number(row.likeCount),
        commentCount: Number(row.commentCount),
        pdfUrl: '/api/notes/' + row.note_id + '/pdf'
    };
}

router.get('/', async (req, res) => {
    const rows = await db.query(selectNotes + ' ORDER BY n.publish_time DESC, n.note_id DESC', [req.viewer, req.viewer]);
    res.json(rows.map(summary));
});

router.param('id', async (req, res, next, id) => {
    if (!/^[1-9]\d*$/.test(id)) return res.status(404).json({ error: 'Note not found.' });
    const rows = await db.query(selectNotes + ' WHERE n.note_id = ?', [req.viewer, req.viewer, id]);
    if (!rows.length) return res.status(404).json({ error: 'Note not found.' });
    req.note = summary(rows[0]);
    req.pdfPath = rows[0].filepath;
    next();
});

function getComments(id) {
    return db.query(`
        SELECT c.comment_id AS id, c.content AS text, c.comment_time AS created,
               CONCAT_WS(' ', u.first_name, u.last_name) AS author
        FROM comments c LEFT JOIN users u ON u.email = c.email
        WHERE c.note_id = ? ORDER BY c.comment_time DESC, c.comment_id DESC`, [id]);
}

router.get('/:id', async (req, res) => {
    const comments = await getComments(req.note.id);
    res.json({ ...req.note, comments, commentCount: comments.length });
});

router.get('/:id/pdf', (req, res) => {
    const file = req.pdfPath || '';
    if (!/^uploads\/[^/\\]+\.pdf$/i.test(file)) return res.status(404).end();
    res.type('pdf').sendFile(path.basename(file), { root: path.resolve('uploads'), cacheControl: false });
});

router.post('/:id/comments', async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text || text.length > 100) return res.status(400).json({ error: 'Use 1 to 100 characters.' });
    await db.query('INSERT INTO comments (note_id, email, comment_time, content) VALUES (?, ?, NOW(), ?)',
        [req.note.id, req.viewer, text]);
    const comments = await getComments(req.note.id);
    res.status(201).json({ id: req.note.id, comments, commentCount: comments.length });
});

router.put('/:id/like', async (req, res) => {
    await db.query('INSERT INTO likes (note_id, email) VALUES (?, ?) ON DUPLICATE KEY UPDATE email = VALUES(email)',
        [req.note.id, req.viewer]);
    await sendLike(req, res, true);
});

router.delete('/:id/like', async (req, res) => {
    await db.query('DELETE FROM likes WHERE note_id = ? AND email = ?', [req.note.id, req.viewer]);
    await sendLike(req, res, false);
});

async function sendLike(req, res, liked) {
    const [row] = await db.query('SELECT COUNT(*) AS total FROM likes WHERE note_id = ?', [req.note.id]);
    res.json({ id: req.note.id, liked, likeCount: Number(row.total) });
}

router.put('/:id/save', async (req, res) => {
    await db.query('INSERT INTO saves (note_id, email, save_time) VALUES (?, ?, NOW()) ON DUPLICATE KEY UPDATE email = VALUES(email)',
        [req.note.id, req.viewer]);
    res.json({ id: req.note.id, saved: true });
});

router.delete('/:id/save', async (req, res) => {
    await db.query('DELETE FROM saves WHERE note_id = ? AND email = ?', [req.note.id, req.viewer]);
    res.json({ id: req.note.id, saved: false });
});

router.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.status === 404) return res.status(404).json({ error: 'PDF not found.' });
    console.error('Browse request failed:', error.code || error.name);
    res.status(500).json({ error: 'Could not load notes.' });
});

module.exports = router;
