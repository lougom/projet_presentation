const express = require('express');
const router = express.Router();
const { createPost, getAllPosts } = require('./posts.query');

router.get('/', async (req, res) => {
    const posts = await getAllPosts();
    res.json(posts);
});

router.post('/', async (req, res) => {
    const post = await createPost(req.user.id, req.body);
    res.json(post);
});

module.exports = router;
