const bcrypt = require('bcryptjs');

function setupTestData(db) {
    // drop all table
    db.exec(`
        DELETE FROM Item;
        DELETE FROM Trans;
        DELETE FROM Product;
        DELETE FROM Category;
        DELETE FROM Users;
    `);

    const hash = bcrypt.hashSync('Test', 10);

    // Users
    db.prepare(`INSERT INTO Users (user_id, user_name, email, password, admin) VALUES (?, ?, ?, ?, ?)`)
        .run('U0000001', 'Test Admin', 'admin@test.com', hash, 1);  // admin: U0000001
    db.prepare(`INSERT INTO Users (user_id, user_name, email, password, admin) VALUES (?, ?, ?, ?, ?)`)
        .run('U0000002', 'Test User 1', 'user1@test.com', hash, 0);    // customer 1: U0000002
    db.prepare(`INSERT INTO Users (user_id, user_name, email, password, admin) VALUES (?, ?, ?, ?, ?)`)
        .run('U0000003', 'Test User 2', 'user2@test.com', hash, 0); // customer 2: U0000003

    // Category
    db.prepare(`INSERT INTO Category (category_id, category_name) VALUES (?, ?)`)
        .run('C0000001', 'Pet Toy');
    db.prepare(`INSERT INTO Category (category_id, category_name) VALUES (?, ?)`)
        .run('C0000002', 'Pet Food');

    // Products：
    db.prepare(`INSERT INTO Product (product_id, product_name, price, stock, image_url, category_id, supplier_id, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run('P0000001', 'Test Dog Food', 100.0, 10, 'img1.jpg', 'C0000002', 'U0000001', 1);   // P0000001 active, stock 10, Pet Food
    db.prepare(`INSERT INTO Product (product_id, product_name, price, stock, image_url, category_id, supplier_id, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run('P0000002', 'Test Cat Toy 1', 50.0, 5, 'img2.jpg', 'C0000001', 'U0000001', 1);      // P0000002 active, stock 5, Pet Toy
    db.prepare(`INSERT INTO Product (product_id, product_name, price, stock, image_url, category_id, supplier_id, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run('P0000003', 'Out of Stock Item', 30.0, 0, 'img3.jpg', 'C0000001', 'U0000001', 1); // P0000003 active, stock 0
    db.prepare(`INSERT INTO Product (product_id, product_name, price, stock, image_url, category_id, supplier_id, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run('P0000004', 'Deleted Item', 20.0, 10, 'img4.jpg', 'C0000001', 'U0000001', 0);     // P0000004 is_active = 0
    db.prepare(`INSERT INTO Product (product_id, product_name, price, stock, image_url, category_id, supplier_id, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run('P0000005', 'Test Cat Toy 2', 50.0, 6, 'img5.jpg', 'C0000001', 'U0000001', 1);      // P0000005 active, stock 6, Pet Toy
    db.prepare(`INSERT INTO Product (product_id, product_name, price, stock, image_url, category_id, supplier_id, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .run('P0000006', 'Test Cat Food', 150.0, 7, 'img6.jpg', 'C0000002', 'U0000001', 1);      // P0000006 active, stock 7, Pet Toy
}

module.exports = { setupTestData };
