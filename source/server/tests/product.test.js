process.env.NODE_ENV = 'test';

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const app = require('../app');
const db = require('../database');
const { setupTestData } = require('./helpers');

describe('Products API', () => {
    beforeEach(() => setupTestData(db));

    it('GET /pawshop/api/products return active and stock > 0', async () => {
        const res = await request(app).get('/pawshop/api/products');
        assert.strictEqual(res.status, 200);
        const ids = res.body.map(p => p.product_id).sort();
        assert.deepStrictEqual(ids, ['P0000001', 'P0000002', 'P0000005', 'P0000006']);
    });

    it('GET /pawshop/api/products?search=Dog return matched', async () => {
        const res = await request(app).get('/pawshop/api/products?search=Dog');
        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.length, 1);
        assert.strictEqual(res.body[0].product_id, 'P0000001');
    });

    it('GET /pawshop/api/products?category=toy return product in such category', async () => {
        const res = await request(app).get('/pawshop/api/products?category=toy');
        assert.strictEqual(res.status, 200);
        const ids = res.body.map(p => p.product_id).sort();
        assert.deepStrictEqual(ids, ['P0000002', 'P0000005']);
    });

});