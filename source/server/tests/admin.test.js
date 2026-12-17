process.env.NODE_ENV = 'test';

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../app');
const db = require('../database');
const { setupTestData } = require('./helpers');

describe('Admin API', () => {
    beforeEach(() => setupTestData(db));

    // products list 
    it('POST /pawshop/api/admin/products/list customer: 403', async () => {
        const res = await request(app)
            .post('/pawshop/api/admin/products/list')
            .send({ user_id: 'U0000002' });
        assert.strictEqual(res.status, 403);
    });

    it('POST /pawshop/api/admin/products/list admin: 200', async () => {
        const res = await request(app)
            .post('/pawshop/api/admin/products/list')
            .send({ user_id: 'U0000001' });
        assert.strictEqual(res.status, 200);
        assert.ok(Array.isArray(res.body));
    });

    // products add
    it('POST /pawshop/api/admin/products/add admin success', async () => {
        const res = await request(app)
            .post('/pawshop/api/admin/products/add')
            .send({
                user_id: 'U0000001',
                product_name: 'New Product',
                price: 88.8,
                stock: 20,
                image_url: 'new.jpg',
                category_id: 'C0000001'
            });

        assert.strictEqual(res.status, 201);
        assert.ok(res.body.data.product_id);

        const p = db.prepare('SELECT * FROM Product WHERE product_id = ?')
            .get(res.body.data.product_id);
        assert.strictEqual(p.product_name, 'New Product');
        assert.strictEqual(p.supplier_id, 'U0000001');
    });

    // products delete
    it('DELETE /pawshop/api/admin/products/ product delete', async () => {
        const res = await request(app)
            .delete('/pawshop/api/admin/products/P0000001')
            .send({ user_id: 'U0000001' });

        assert.strictEqual(res.status, 200);
        const p = db.prepare('SELECT is_active FROM Product WHERE product_id = ?')
            .get('P0000001');
        assert.strictEqual(p.is_active, 0);
    });

    // products resume 
    it('PUT /pawshop/api/admin/products/ product resume', async () => {
        db.prepare('UPDATE Product SET is_active = 0 WHERE product_id = ?').run('P0000001');

        const res = await request(app)
            .put('/pawshop/api/admin/products/P0000001/resume')
            .send({ user_id: 'U0000001' });

        assert.strictEqual(res.status, 200);
        const p = db.prepare('SELECT is_active FROM Product WHERE product_id = ?')
            .get('P0000001');
        assert.strictEqual(p.is_active, 1);
    });

    // orders list 
    it('POST /pawshop/api/admin/orders/list admin: 200', async () => {
        const res = await request(app)
            .post('/pawshop/api/admin/orders/list')
            .send({ user_id: 'U0000001' });
        assert.strictEqual(res.status, 200);
        assert.ok(Array.isArray(res.body.data));
    });

    // orders update: mark item complete, trans flips to 1 
    it('POST /pawshop/api/admin/orders/update marks item complete, trans status to 1', async () => {
        db.prepare(`INSERT INTO Trans (trans_id, user_id, total_price, status) VALUES (?, ?, ?, ?)`)
            .run('T0000001', 'U0000002', 100.0, 0);
        db.prepare(`INSERT INTO Item (trans_id, product_id, quantity, unit_price, status) VALUES (?, ?, ?, ?, ?)`)
            .run('T0000001', 'P0000001', 1, 100.0, 0);

        const res = await request(app)
            .post('/pawshop/api/admin/orders/update')
            .send({ user_id: 'U0000001', trans_id: 'T0000001', status: 1 });

        assert.strictEqual(res.status, 200);

        const item = db.prepare('SELECT * FROM Item WHERE trans_id = ? AND product_id = ?')
            .get('T0000001', 'P0000001');
        assert.strictEqual(item.status, 1);
        assert.ok(item.finish_date);

        const trans = db.prepare('SELECT * FROM Trans WHERE trans_id = ?').get('T0000001');
        assert.strictEqual(trans.status, 1);
    });

    it('POST /pawshop/api/admin/orders/update customer: 403', async () => {
        const res = await request(app)
            .post('/pawshop/api/admin/orders/update')
            .send({ user_id: 'U0000002', trans_id: 'T0000001', status: 1 });
        assert.strictEqual(res.status, 403);
    });

    it('POST /pawshop/api/admin/orders/update missing user_id: 401', async () => {
        const res = await request(app)
            .post('/pawshop/api/admin/orders/update')
            .send({ trans_id: 'T0000001', status: 1 });
        assert.strictEqual(res.status, 401);
    });
});