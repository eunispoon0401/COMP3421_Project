process.env.NODE_ENV = 'test';

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../app');
const db = require('../database');
const { setupTestData } = require('./helpers');

describe('Auth API', () => {
    beforeEach(() => setupTestData(db));

    it('POST /pawshop/api/auth/register success', async () => {
        const res = await request(app)
            .post('/pawshop/api/auth/register')
            .send({ user_name: 'New User', email: 'user3@test.com', password: 'User3' });

        assert.strictEqual(res.status, 201);
        assert.strictEqual(res.body.user.email, 'user3@test.com');
        assert.strictEqual(res.body.user.admin, 0);

        const user = db.prepare('SELECT * FROM Users WHERE email = ?').get('user3@test.com');
        assert.ok(user);
        assert.notStrictEqual(user.password, 'User3');
        assert.ok(bcrypt.compareSync('User3', user.password));
    });

    it('POST /pawshop/api/auth/register repeat email: 409', async () => {
        const res = await request(app)
            .post('/pawshop/api/auth/register')
            .send({ user_name: 'Admin', email: 'admin@test.com', password: 'Test' });

        assert.strictEqual(res.status, 409);
    });

    it('POST /pawshop/api/auth/register empty field: 400', async () => {
        const res = await request(app)
            .post('/pawshop/api/auth/register')
            .send({ email: 'user4@test.com' });

        assert.strictEqual(res.status, 400);
    });

    it('POST /pawshop/api/auth/login success', async () => {
        const res = await request(app)
            .post('/pawshop/api/auth/login')
            .send({ email: 'user1@test.com', password: 'Test' });

        assert.strictEqual(res.status, 200);
        assert.strictEqual(res.body.user.user_id, 'U0000002');
        assert.strictEqual(res.body.user.admin, 0);
    });

    it('POST /pawshop/api/auth/login wrong password: 401', async () => {
        const res = await request(app)
            .post('/pawshop/api/auth/login')
            .send({ email: 'user1@test.com', password: 'password' });

        assert.strictEqual(res.status, 401);
    });

    it('POST /pawshop/api/auth/login unregistered email: 401', async () => {
        const res = await request(app)
            .post('/pawshop/api/auth/login')
            .send({ email: 'user4@test.com', password: 'Test' });

        assert.strictEqual(res.status, 401);
    });
});