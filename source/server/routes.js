const express = require('express');
const router = express.Router();
const db = require('./database');
const bcrypt = require('bcryptjs');

// function for auto generate userID for registration
function genUserId(db) {
  const lastUser = db.prepare('SELECT user_id FROM Users ORDER BY user_id DESC LIMIT 1').get();

  if (!lastUser || !lastUser.user_id) {
    return 'U0000001';
  }

  const currentNum = parseInt(lastUser.user_id.substring(1), 10);
  const nextNum = currentNum + 1;

  return 'U' + String(nextNum).padStart(7, '0');
}

// function for login user to auth (get userID)
function auth(req, res, next) {
    const user_id = req.body?.user_id;
    if (!user_id) {
        return res.status(401).json({ error: 'Must be logged in' });
    }
    try {
        const user = db.prepare('SELECT * FROM Users WHERE user_id = ?').get(user_id);
        if (!user) {
            return res.status(401).json({ error: 'Invalid user' });
        }
        req.user = user;
        next();
    } catch(error) {
        console.error(error);
        res.status(500).json({ error: 'Server error during auth' });
    }
    
}

// test server
router.get('/test', (req, res) => {
    res.json({ status: 'ok', message: 'Success' });
});

// login auth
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

// register
router.post('/auth/register', async (req, res) => {
  const { user_name, email, password, admin, role } = req.body;

  if (!user_name || !email || !password) {
    return res.status(400).json({ error: 'Missing fields' });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const exist = db.prepare('SELECT user_id FROM Users WHERE email = ?').get(normalizedEmail);
    if (exist) {
      return res.status(409).json({ error: 'Email already exists' });
    }

    const hashPw = await bcrypt.hash(password, 10);
    const userId = genUserId(db);
    const isAdmin =
      admin === 1 || admin === '1' || admin === true || role === 'admin' ? 1 : 0;

    db.prepare(
      'INSERT INTO Users (user_id, user_name, email, password, admin) VALUES (?, ?, ?, ?, ?)'
    ).run(userId, user_name.trim(), normalizedEmail, hashPw, isAdmin);

    res.status(201).json({
      message: 'Registered successfully',
      user: {
        user_id: userId,
        user_name: user_name.trim(),
        email: normalizedEmail,
        admin: isAdmin
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// top product (for home page)
router.get('/products/top', (req, res) => {
  try {
    const topProducts = db.prepare(`
      SELECT
        p.product_id,
        p.product_name,
        p.price,
        p.stock,
        p.image_url,
        p.category_id,
        COALESCE(SUM(i.quantity), 0) AS total_sold
      FROM Product p
      LEFT JOIN Item i ON p.product_id = i.product_id
      LEFT JOIN Trans t ON i.trans_id = t.trans_id
      WHERE p.stock > 0
      GROUP BY p.product_id
      ORDER BY total_sold DESC, p.product_id ASC
      LIMIT 3
    `).all();

    res.json(topProducts);
  } catch (error) {
    console.error('Top products error:', error);
    res.status(500).json({ error: 'Failed to fetch top products' });
  }
});

// all products (with filtering)
router.get('/products', (req, res) => {
  try {
    const search = (req.query.search || '').trim();
    const category = (req.query.category || '').trim().toLowerCase();
    const minPrice = req.query.minPrice !== undefined && req.query.minPrice !== ''
      ? Number(req.query.minPrice)
      : 0;
    const maxPrice = req.query.maxPrice !== undefined && req.query.maxPrice !== ''
      ? Number(req.query.maxPrice)
      : 9999;

    let sql = `
      SELECT
        p.product_id,
        p.product_name,
        p.price,
        p.stock,
        p.image_url,
        p.category_id,
        c.category_name
      FROM Product p
      LEFT JOIN Category c ON p.category_id = c.category_id
      WHERE p.stock > 0
    `;
    const params = [];

    if (category) {
      const categoryMap = {
        dog: 'C0000002',
        food: 'C0000002',
        'pet food': 'C0000002',
        cat: 'C0000001',
        toy: 'C0000001',
        toys: 'C0000001',
        'pet toy': 'C0000001',
        fish: 'C0000003',
        other: 'C0000003',
        others: 'C0000003'
      };
      const mappedId = categoryMap[category] || req.query.category.trim();
      sql += ' AND p.category_id = ?';
      params.push(mappedId);
    }

    if (search) {
      sql += ' AND LOWER(p.product_name) LIKE LOWER(?)';
      params.push(`%${search}%`);
    }

    if (!Number.isNaN(minPrice)) {
      sql += ' AND p.price >= ?';
      params.push(minPrice);
    }

    if (!Number.isNaN(maxPrice)) {
      sql += ' AND p.price <= ?';
      params.push(maxPrice);
    }

    sql += ' ORDER BY p.product_id ASC';

    const products = db.prepare(sql).all(...params);
    res.json(products);
  } catch (error) {
    console.error('Products error:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

// transaction record
router.post('/transaction', auth,(req, res) => {
    const user_id = req.user.user_id;

    try {
        const transaction = db.prepare('SELECT * FROM Trans WHERE user_id = ? ORDER BY trans_time DESC').all(user_id);
        if (transaction.length === 0) {
            return res.json({ data:[], message:'No transaction record' });
        }
        const result = transaction.map( t => {
            const item = db.prepare(`
                SELECT i.quantity, i.unit_price, p.product_name, p.image_url 
                FROM Item i
                JOIN Product p ON i.product_id = p.product_id
                WHERE i.trans_id = ?
                `).all(t.trans_id);
            return {...t, items: item}
        })

        res.json({ data: result })

    } catch (error) {
        console.error('Fetch transaction error:', error);
        res.status(500).json({ error: 'Server error'});
    }
});

module.exports = router;
