// Leon Song
const express = require('express');
const path = require('path');
const { unlink } = require('node:fs/promises');
const db = require('../db');

const router = express.Router();
const uploadPath = /^uploads\/[^/\\]+\.pdf$/i;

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
    SELECT n.note_id, n.filepath, n.publisher_email, n.title, n.course_id AS course, n.semester, n.description,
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
    req.note.canDelete = rows[0].publisher_email === req.viewer;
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

async function removeUnusedPdf(filepath) {
    if (!uploadPath.test(filepath)) return;
    try {
        const rows = await db.query('SELECT 1 FROM notes WHERE filepath = ? LIMIT 1', [filepath]);
        if (!rows.length) await unlink(filepath);
    } catch (error) {
        if (error.code !== 'ENOENT') console.error('Could not remove unused PDF:', error.code);
    }
}

router.delete('/:id', async (req, res) => {
    if (!req.note.canDelete) return res.status(403).json({ error: 'Only the publisher can delete this note.' });

    const id = req.note.id;
    let filepath;
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        const [note] = await conn.query(
            'SELECT filepath FROM notes WHERE note_id = ? AND publisher_email = ? FOR UPDATE', [id, req.viewer]
        );
        if (!note) {
            await conn.rollback();
            return res.status(404).json({ error: 'Note not found.' });
        }

        await conn.query('DELETE FROM comments WHERE note_id = ?', [id]);
        await conn.query('DELETE FROM likes WHERE note_id = ?', [id]);
        await conn.query('DELETE FROM saves WHERE note_id = ?', [id]);
        await conn.query('DELETE FROM notes WHERE note_id = ?', [id]);
        await conn.commit();
        filepath = note.filepath;
    } catch (error) {
        await conn.rollback();
        throw error;
    } finally {
        conn.release();
    }
    await removeUnusedPdf(filepath);
    res.json({ id });
});

router.get('/:id/pdf', (req, res) => {
    const file = req.pdfPath || '';
    if (!uploadPath.test(file)) return res.status(404).end();
    res.type('pdf').sendFile(path.basename(file), { root: path.resolve('uploads'), cacheControl: false });
});

router.post('/:id/comments', async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text || text.length > 100) return res.status(400).json({ error: 'Use 1 to 100 characters.' });
    const inserted = await db.query(
        `INSERT INTO comments (note_id, email, comment_time, content)
         SELECT note_id, ?, NOW(), ? FROM notes WHERE note_id = ? LOCK IN SHARE MODE`, [req.viewer, text, req.note.id]
    );
    if (!inserted.affectedRows) return res.status(404).json({ error: 'Note not found.' });
    const comments = await getComments(req.note.id);
    res.status(201).json({ id: req.note.id, comments, commentCount: comments.length });
});

router.put('/:id/like', async (req, res) => {
    const result = await db.query(`INSERT INTO likes (note_id, email)
         SELECT note_id, ? FROM notes WHERE note_id = ? LOCK IN SHARE MODE
         ON DUPLICATE KEY UPDATE email = VALUES(email)`, [req.viewer, req.note.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Note not found.' });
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
    const result = await db.query(`INSERT INTO saves (note_id, email, save_time)
         SELECT note_id, ?, NOW() FROM notes WHERE note_id = ? LOCK IN SHARE MODE
         ON DUPLICATE KEY UPDATE email = VALUES(email)`, [req.viewer, req.note.id]);
    if (!result.affectedRows) return res.status(404).json({ error: 'Note not found.' });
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
