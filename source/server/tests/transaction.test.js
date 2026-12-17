process.env.NODE_ENV = 'test';

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../app');
const db = require('../database');
const { setupTestData } = require('./helpers');

describe('Transaction API', () => {
    beforeEach(() => {
        setupTestData(db);

        // T0000001 pending, T0000002 completed
        db.prepare(`INSERT INTO Trans (trans_id, user_id, total_price, trans_time, status) VALUES (?, ?, ?, ?, ?)`)
            .run('T0000001', 'U0000002', 250.0, '2026-11-01 10:00:00', 0);
        db.prepare(`INSERT INTO Trans (trans_id, user_id, total_price, trans_time, status) VALUES (?, ?, ?, ?, ?)`)
            .run('T0000002', 'U0000002', 100.0, '2026-11-05 10:00:00', 1);

        db.prepare(`INSERT INTO Item (trans_id, product_id, quantity, unit_price, status) VALUES (?, ?, ?, ?, ?)`)
            .run('T0000001', 'P0000001', 2, 100.0, 0);
        db.prepare(`INSERT INTO Item (trans_id, product_id, quantity, unit_price, status) VALUES (?, ?, ?, ?, ?)`)
            .run('T0000002', 'P0000001', 1, 100.0, 1);
    });

    it('POST /pawshop/api/transaction required login: 401', async () => {
        const res = await request(app).post('/pawshop/api/transaction');
        assert.strictEqual(res.status, 401);
    });

    it('POST /pawshop/api/transaction return transaction', async () => {
        const res = await request(app)
            .post('/pawshop/api/transaction')
            .send({ user_id: 'U0000002' });

        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.data.length, 2);
        assert.strictEqual(res.body.data[0].trans_id, 'T0000002'); 
        assert.ok(res.body.data[0].items.length > 0);
    });

    it('POST /pawshop/api/transaction?status=0 return pending transaction', async () => {
        const res = await request(app)
            .post('/pawshop/api/transaction?status=0')
            .send({ user_id: 'U0000002' });

        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.data.length, 1);
        assert.strictEqual(res.body.data[0].trans_id, 'T0000001');
    });
});