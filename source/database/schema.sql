DROP TABLE IF EXISTS Item;
DROP TABLE IF EXISTS Trans;
DROP TABLE IF EXISTS Product;
DROP TABLE IF EXISTS Category;
DROP TABLE IF EXISTS User;


CREATE TABLE User (
    user_id TEXT PRIMARY KEY NOT NULL CHECK(length(user_id) = 8), 
    user_name TEXT NOT NULL, 
    email TEXT NOT NULL UNIQUE, 
    password TEXT NOT NULL, 
    admin INTEGER NOT NULL DEFAULT 0 CHECK(admin IN (0, 1)));

CREATE TABLE Category (
    category_id TEXT PRIMARY KEY NOT NULL CHECK(length(category_id) = 8), 
    category_name TEXT NOT NULL);

CREATE TABLE Product (
    product_id TEXT PRIMARY KEY NOT NULL CHECK(length(product_id) = 8), 
    product_name TEXT NOT NULL, 
    price REAL NOT NULL CHECK(price >= 0 AND price = ROUND(price, 1)), 
    stock INTEGER NOT NULL CHECK(stock >= 0), 
    image_url TEXT, 
    category_id TEXT NOT NULL REFERENCES Category(category_id), 
    supplier_id TEXT NOT NULL REFERENCES User(user_id));


CREATE TABLE Trans (
    trans_id TEXT PRIMARY KEY NOT NULL CHECK(length(trans_id) = 8), 
    user_id TEXT NOT NULL REFERENCES User(user_id), 
    total_price REAL NOT NULL CHECK(total_price >= 0 AND total_price = ROUND(total_price, 1)), 
    trans_time DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, 
    status INTEGER NOT NULL DEFAULT 0 CHECK(status IN (0, 1)));

CREATE TABLE Item (
    item_id TEXT PRIMARY KEY NOT NULL CHECK(length(item_id) = 8), 
    trans_id TEXT NOT NULL REFERENCES Trans(trans_id), 
    product_id TEXT NOT NULL REFERENCES Product(product_id), 
    quantity INTEGER NOT NULL CHECK(quantity > 0), 
    unit_price REAL NOT NULL CHECK(unit_price >= 0 AND unit_price = ROUND(unit_price, 1)));

