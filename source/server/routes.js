const express = require('express');
const router = express.Router();
const db = require('./database');
const bcrypt = require('bcryptjs');

function genUserId(db) {
  const lastUser = db.prepare('SELECT user_id FROM Users ORDER BY user_id DESC LIMIT 1').get();

  if (!lastUser || !lastUser.user_id) {
    return 'U0000001';
  }

  const currentNum = parseInt(lastUser.user_id.substring(1), 10);
  const nextNum = currentNum + 1;

  return 'U' + String(nextNum).padStart(7, '0');
}

router.get('/health', (req, res) => {
    res.json({ status: 'ok', message: 'Backend is healthy!' });
});

router.get('/products', (req, res) => {
    try {
        const products = db.prepare('SELECT * FROM Product WHERE stock > 0').all();
        res.json(products);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to fetch products' });
    }
});

router.post('/auth/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Missing fields' });

    try {
        const user = db.prepare('SELECT * FROM Users WHERE email = ?').get(email);
        if (!user) return res.status(401).json({ error: 'Invalid email' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ error: 'Invalid password' });

        res.json({
            message: 'Login successful',
            user: { user_id: user.user_id, user_name: user.user_name, email: user.email, admin: user.admin }
        });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

router.post('/auth/register', async (req, res) => {
    const { user_name, email, password, admin } = req.body;
    if (!user_name || !email || !password) return res.status(400).json({ error: 'Missing fields' });

    try {
        const exist = db.prepare('SELECT * FROM Users WHERE email = ?').get(email);
        if (exist) return res.status(409).json({ error: 'Email already exists' });

        const hashPw = await bcrypt.hash(password, 10);
        const userId = genUserId(db);
        
        const isAdmin = (admin === 1 || admin === '1' || admin === true) ? 1 : 0;

        db.prepare('INSERT INTO Users (user_id, user_name, email, password, admin) VALUES (?, ?, ?, ?, ?)')
          .run(userId, user_name, email, hashPw, isAdmin);

        res.status(201).json({ message: 'Registered successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});



module.exports = router;
