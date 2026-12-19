process.env.NODE_ENV = 'test';

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../app');
const db = require('../database');
const { setupTestData } = require('./helpers');

describe('Orders API', () => {
    beforeEach(() => setupTestData(db));

    it('POST /pawshop/api/orders required login: 401', async () => {
        const res = await request(app)
            .post('/pawshop/api/orders')
            .send({ items: [{ product_id: 'P0000001', quantity: 1 }] });

        assert.strictEqual(res.status, 401);
    });

    it('POST /pawshop/api/orders empty item: 400', async () => {
        const res = await request(app)
            .post('/pawshop/api/orders')
            .send({ user_id: 'U0000002', items: [] });

        assert.strictEqual(res.status, 400);
    });

    it('POST /pawshop/api/orders order successful, stock decrease, write DB', async () => {
        const res = await request(app)
            .post('/pawshop/api/orders')
            .send({
                user_id: 'U0000002',
                items: [
                    { product_id: 'P0000001', quantity: 2 },
                    { product_id: 'P0000002', quantity: 1 }
                ]
            });

        assert.strictEqual(res.status, 201);
        assert.strictEqual(res.body.data.total_price, 250); // 100*2 + 50*1

        // stock reduced
        const p1 = db.prepare('SELECT stock FROM Product WHERE product_id = ?').get('P0000001');
        assert.strictEqual(p1.stock, 8);
        const p2 = db.prepare('SELECT stock FROM Product WHERE product_id = ?').get('P0000002');
        assert.strictEqual(p2.stock, 4);

        // write Trans and Item
        const trans = db.prepare('SELECT * FROM Trans WHERE trans_id = ?').get(res.body.data.trans_id);
        assert.strictEqual(trans.total_price, 250);
        assert.strictEqual(trans.user_id, 'U0000002');
        assert.strictEqual(trans.status, 0);

        const items = db.prepare('SELECT * FROM Item WHERE trans_id = ?').all(res.body.data.trans_id);
        assert.strictEqual(items.length, 2);
    });

    it('POST /pawshop/api/orders out of stock: 400 and unchange stock', async () => {
        const res = await request(app)
            .post('/pawshop/api/orders')
            .send({
                user_id: 'U0000002',
                items: [{ product_id: 'P0000001', quantity: 999 }]
            });

        assert.strictEqual(res.status, 400);

        const p1 = db.prepare('SELECT stock FROM Product WHERE product_id = ?').get('P0000001');
        assert.strictEqual(p1.stock, 10); // stock unchanged
    });

     it('POST /pawshop/api/orders non-existent product: 404 and unchange stock', async () => {
        const res = await request(app)
            .post('/pawshop/api/orders')
            .send({
                user_id: 'U0000002',
                items: [{ product_id: 'P9999999', quantity: 1 }]
            });

        assert.strictEqual(res.status, 404);

        // transaction rolled back, stock unchanged
        const p1 = db.prepare('SELECT stock FROM Product WHERE product_id = ?').get('P0000001');
        assert.strictEqual(p1.stock, 10);
    });

});