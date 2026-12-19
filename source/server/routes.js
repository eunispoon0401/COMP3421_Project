const express = require('express');
const router = express.Router();
const db = require('./database');
const bcrypt = require('bcryptjs');

// function for auto generate ID for adding product/transaction/user
function genId(db, prefix, table, idCol) {
  const lastId = db.prepare(`SELECT ${idCol} FROM ${table} ORDER BY ${idCol} DESC LIMIT 1`).get();

  if (!lastId || !lastId[idCol]) {
    return prefix + '0000001';
  }

  const currentNum = parseInt(lastId[idCol].substring(1), 10);
  const nextNum = currentNum + 1;

  return prefix + String(nextNum).padStart(7, '0');
}

// function for login user to auth (& get user_id)
function auth(req, res, next) {
  const user_id = req.body?.user_id;
  if (!user_id) {
    return res.status(401).json({ error: 'Must be logged in' });
  }
  try {
    const user = db.prepare('SELECT user_id, user_name, email, admin FROM Users WHERE user_id = ?').get(user_id);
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

// function for admin auth
function adminAuth(req, res, next) {
  auth(req, res, () => {
    if (req.user.admin !== 1) {
      return res.status(403).json({ error: 'Access denied'});
    }
    next();
  });
}

//custom error carrying an HTTP status code
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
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
    const normalizedEmail = (email || '').trim().toLowerCase();
    const user = db.prepare('SELECT * FROM Users WHERE email = ?').get(normalizedEmail);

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
    const userId = genId(db, 'U', 'Users', 'user_id');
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
      WHERE p.stock > 0 AND p.is_active = 1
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
      : 999;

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
      WHERE p.stock > 0 AND p.is_active = 1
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
  const { status, startDate, endDate } = req.query;

  try {
    let sql = 'SELECT * FROM Trans WHERE user_id = ?';
    const params = [user_id];

    if (status !== undefined && status !== '') {
      sql += ' AND status = ?';
      params.push(Number(status));
    }
    if (startDate) {
      sql += ' AND trans_time >= ?';
      params.push(startDate);
    }
    if (endDate) {
      sql += ' AND trans_time <= ?';
      params.push(endDate + ' 23:59:59');
    }

    sql += ' ORDER BY trans_time DESC';

    const transaction = db.prepare(sql).all(...params);

    if (transaction.length === 0) {
      return res.json({ data:[], message:'No transaction record' });
    }
    const result = transaction.map( t => {
      const item = db.prepare(`
        SELECT i.quantity, i.unit_price, i.status, p.product_name, p.image_url 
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

// create order 
router.post('/orders', auth, (req, res) => {
  const user_id = req.user.user_id;
  const { items } = req.body;

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Cart is empty / invalid format' })
  }

  try {
    const createOrder = db.transaction(() => {
      let total_price = 0;
      const itemDetails = [];

      // mapping repeated products
      const itemMap = new Map();
      for (const item of items) {
        if (itemMap.has(item.product_id)) {
          itemMap.get(item.product_id).quantity += item.quantity;
        } else {
          itemMap.set(item.product_id, { ...item });
        }
      }

      for (const item of itemMap.values()) {
        const { product_id, quantity } = item

        if (!product_id || !Number.isInteger(quantity) || quantity <= 0) {
          throw new HttpError(400, `Invalid product / quantity for item: ${product_id}`);
        }

        const product = db.prepare('SELECT * FROM Product WHERE product_id = ?').get(product_id);

        if (!product) {
          throw new HttpError(404, `Product ${product_id} not found`);
        }
        if (product.is_active === 0) {
          throw new HttpError(400, `Product ${product.product_name} is not available`);
        }
        if (product.stock < quantity) {
          throw new HttpError(400, `Out of stock for ${product.product_name}`);
        }
        
        total_price += product.price * quantity;
        itemDetails.push({
          product_id: product.product_id,
          quantity: quantity,
          unit_price: product.price
        });

        db.prepare('UPDATE Product SET stock = stock - ? WHERE product_id = ?').run(quantity, product_id);
      }
      total_price = Number(total_price.toFixed(1));
      const trans_id = genId(db, 'T', 'Trans', 'trans_id');

      db.prepare('INSERT INTO Trans (trans_id, user_id, total_price, status) VALUES (?, ?, ?, 0)').run(trans_id, user_id, total_price);

      const insertItem = db.prepare('INSERT INTO Item (trans_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)');

      for (const detail of itemDetails) {
        insertItem.run(trans_id, detail.product_id, detail.quantity, detail.unit_price);
      }
      return { trans_id, total_price };
    });
    const result = createOrder();
    res.status(201).json({
      message: 'Order created successfully',
      data: result
    });
  } catch(error) {
    console.error('Checkout Error:', error.message);
    res.status(error.status || 400).json({ error: error.message });
  }
});

// Admin: get products
router.post('/admin/products/list', adminAuth, (req, res) => {
  const supplier_id = req.user.user_id;
  try {
    const products = db.prepare('SELECT * FROM Product WHERE supplier_id = ? ORDER BY product_id ASC').all(supplier_id);
        res.json(products);
    } catch (error) {
        console.error('Admin fetch products error:', error);
        res.status(500).json({ error: 'Server error' });
  }
});

// Admin: add product
router.post('/admin/products/add', adminAuth, (req, res) => {
  const supplier_id = req.user.user_id;
  const { product_name, price, stock, image_url, category_id } = req.body;
  
  if (!product_name || price === undefined || stock === undefined || !category_id) {
    return res.status(400).json({ error: 'Missing fields' });
  }

  try {
    const category = db.prepare('SELECT category_id FROM Category WHERE category_id = ?').get(category_id);
    if(!category) {
      return res.status(400).json({ error: 'Invalid category_id' })
    }
    const product_id = genId(db, 'P', 'Product', 'product_id');
    db.prepare(`
      INSERT INTO Product (product_id, product_name, price, stock, image_url, category_id, supplier_id) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(product_id, product_name, Number(price), Number(stock), image_url || '', category_id, supplier_id);
      res.status(201).json({ message: 'Product added successfully', data: { product_id } });
  } catch(error) {
    console.error('Admin add product error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin: update product
router.put('/admin/products/:product_id', adminAuth, (req, res) => {
  const { product_id } = req.params;
  const { product_name, price, stock, image_url, category_id } = req.body;
  const supplier_id = req.user.user_id;

  try {
    const product = db.prepare('SELECT * FROM Product WHERE product_id = ? AND supplier_id = ?').get(product_id, supplier_id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    if (product.is_active === 0) {
          return res.status(400).json({ error: 'Cannot update deleted product' });
        }
    if (category_id) {
      const category = db.prepare('SELECT category_id FROM Category WHERE category_id = ?').get(category_id);
        if(!category) {
          return res.status(400).json({ error: 'Invalid category_id' })
        }
    }
    
    db.prepare(`
      UPDATE Product
      SET product_name = ?, price = ?, stock = ?, image_url = ?, category_id = ?
      WHERE product_id = ?
      `).run(
      product_name || product.product_name,
      price !== undefined ? Number(price) : product.price,
      stock !== undefined ? Number(stock) : product.stock,
      image_url !== undefined ? image_url : product.image_url,
      category_id || product.category_id,
      product_id
    );

    res.json({ message: 'Product updated successfully' });

  } catch(error) {
    console.error('Admin update product error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin: delete product (set in_active to 0)
router.delete('/admin/products/:product_id', adminAuth, (req, res) =>{
  const { product_id } = req.params;
  const supplier_id = req.user.user_id;

  try {
    const product = db.prepare('SELECT * FROM Product WHERE product_id = ? AND supplier_id = ?').get(product_id, supplier_id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    if (product.is_active === 0) {
          return res.status(400).json({ error: 'Product has been deleted already' });
        }

    db.prepare('UPDATE Product SET is_active = 0 WHERE product_id = ?').run(product_id)
    res.json({ message: 'Product deleted successfully' });
  } catch(error) {
    console.error('Admin delete product error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin: resume product
router.put('/admin/products/:product_id/resume', adminAuth, (req, res) => {
  const { product_id } = req.params;
  const supplier_id = req.user.user_id;

  try {
    const product = db.prepare('SELECT * FROM Product WHERE product_id = ? AND supplier_id = ?').get(product_id, supplier_id);
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    if (product.is_active === 1) {
      return res.status(400).json({ error: 'Product is already active' });
    }

    db.prepare('UPDATE Product SET is_active = 1 WHERE product_id = ?').run(product_id);
    
    res.json({ message: 'Product resumed successfully' });
  } catch (error) {
    console.error('Admin resume product error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin: get orders
router.post('/admin/orders/list', adminAuth, (req, res) => {
  const supplier_id = req.user.user_id;
  try {
    const orders = db.prepare(`
      SELECT DISTINCT t.*, u.user_name 
      FROM Trans t
      JOIN Item i ON t.trans_id = i.trans_id
      JOIN Product p ON i.product_id = p.product_id
      JOIN Users u ON t.user_id = u.user_id
      WHERE p.supplier_id = ?
      ORDER BY t.trans_time DESC
    `).all(supplier_id);

    const result = orders.map(t => {
      const items = db.prepare(`
        SELECT i.quantity, i.unit_price, i.status, i.finish_date, p.product_name, p.image_url
        FROM Item i
        JOIN Product p ON i.product_id = p.product_id
        WHERE i.trans_id = ? AND p.supplier_id = ?
      `).all(t.trans_id, supplier_id);
      
      return { ...t, items };
    });

    res.json({ data: result });
  } catch (error) {
    console.error('Admin fetch orders error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin: turn order from pending to complete
router.post('/admin/orders/update', adminAuth, (req, res) => {
  const { trans_id, product_id, status } = req.body;
  const supplier_id = req.user.user_id;

  if (!trans_id || (status !== 0 && status !== 1)) {
    return res.status(400).json({ error: 'Invalid trans_id or status' });
  }

  try {
    const hasAuthority = db.prepare(`
      SELECT 1 FROM Item i
      JOIN Product p ON i.product_id = p.product_id
      WHERE i.trans_id = ?  AND p.supplier_id = ?
      LIMIT 1
    `).get(trans_id, supplier_id);

    if (!hasAuthority) {
      return res.status(403).json({ error: 'Unauthorized to modify this order' });
    }

    if (product_id) {
      const owned = db.prepare(`
        SELECT 1 FROM Item i
        JOIN Product p ON i.product_id = p.product_id
        WHERE i.trans_id = ? AND i.product_id = ? AND p.supplier_id = ?
      `).get(trans_id, product_id, supplier_id);

      if (!owned) {
        return res.status(403).json({ error: 'Product not owned by supplier' });
      }

      db.prepare('UPDATE Item SET status = ?, finish_date = CURRENT_TIMESTAMP WHERE trans_id = ? AND product_id = ?')
        .run(status, trans_id, product_id);
    } else {
      db.prepare(`
        UPDATE Item 
        SET status = ?, finish_date = CURRENT_TIMESTAMP
        WHERE trans_id = ? AND product_id IN (
          SELECT product_id FROM Product WHERE supplier_id = ?
        )
      `).run(status, trans_id, supplier_id);
    }

    // changing status of transaction if all product is completed
    const pending = db.prepare(`
      SELECT COUNT(*) AS count 
      FROM Item 
      WHERE trans_id = ? AND status = 0
      `).get(trans_id);

      if (pending.count === 0) {
        db.prepare('UPDATE Trans SET status = 1 WHERE trans_id = ?').run(trans_id)
      }

    res.json({ message: 'Order status updated successfully', data: { trans_id, status } });
  } catch (error) {
    console.error('Admin update order error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});


module.exports = router;
