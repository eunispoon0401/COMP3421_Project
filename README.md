# COMP3421_Project
PawShop is a full-stack e-commerce web application built for pet owners and pet supply vendors. Customers can browse and filter pet products by keywords, category, and price range, manage their shopping cart, place orders, and view their transaction history. Store administrators/suppliers can manage their product catalog (add, edit, delete, and resume items) and track or fulfill customer orders.
# Project Overview
### Tech stack
*  **frontend**: Vanilla HTML5, CSS3, JavaScript(ES6+), Font Awesome 4
*  **backend**:  Node.js, Express.js
*  **Database**: SQLite3 via `better-sqlite3`

### Key Features
1.  **Authentication**: User registration and login supporting two roles -- customer (`admin == 0`) and admin/supplier (`admin == 1`)
2.  **Product Discovery**: Keyword search, category filtering, and price ranged slider are provided
3.  **Shopping Cart & Checkout**: Persistent per-user cart stored in `localStorage`, quantity controls, stock validation, and transactional order creation.
4.  **Order & Inventory Management**: Suppliers can create, update, delete (`is_active = 0`), and resume (`is_active = 1`) their products, and mark their order items as completed. A multi-supplier transaction automatically transitions to `Completed` once all items in the order are marked done.

### Project Structure
```text
├── source/
│   ├── client/
│   │   ├── css/            # Stylesheets (menu.css, login.css, home.css, product.css, cart.css, etc.)
│   │   ├── html/           # Frontend pages (home.html, products.html, about.html, cart.html, transaction.html, profile.html, admin.html, order_manage.html)
│   │   └── js/             # Client-side logic (login.js, home.js, products.js, cart.js, transaction.js, profile.js, admin.js, order_manage.js)
│   ├── database/
│   │   ├── schema.sql
│   │   ├── seed.sql
│   └── server/
|       ├── tests/          # Automated test
│       │   ├── admin.test.js
│       │   ├── auth.test.js
│       │   ├── helpers.js
│       │   ├── order.test.js
│       │   ├── product.test.js
│       │   └── transaction.test.js
│       ├── .env.example
│       ├── app.js           # Express app definition (exported for testing)
│       ├── database.js      # SQLite connection & schema initialization
│       ├── package-lock.json
│       ├── package.json
│       ├── routes.js        # REST API endpoints (/pawshop/api/...)
│       └── server.js        # Server entry point (app.listen)
├── ai-use.md
├── README.md
└── user_record.txt         # store sample test account detail
```
# Prerequisites
Install the following tools before setting up the project:
*  Node.js v26.13.0
*  npm v11.20.0
*  Build Tools(for `better-sqlite3`): Python 3 and C++ complier
# Install
1.  **clone the repository**:
    ```bash
    git clone https://github.com/eunispoon0401/COMP3421_Project
    ```
2.  **install dependenices**:
    ```bash
    cd source/server
    npm install
    ```
# Environment Variables
By default the server listens on port `3000` and connects to `source/database/database.db`. Both can be overridden by creating a `.env` file in `source/server/` (see `.env.example`):
```env
PORT=3000
DB_PATH=../database/database.db
```
- `PORT`: port the Express server listens on (default `3000`).
- `DB_PATH`: path to the SQLite database file, resolved relative to `source/server/` (default `../database/database.db`).
If no .env file is present, the defaults above are used and the server still starts normally.


# Database setup
PawShop uses SQLite (`better-sqlite3`) with five core tables:
* `Users` (`user_id`, `user_name`, `email`, `password`, `admin`)
* `Category` (`category_id`, `category_name` — `C0000001`: Pet Toy, `C0000002`: Pet Food, `C0000003`: Other)
* `Product` (`product_id`, `product_name`, `price`, `stock`, `image_url`, `category_id`, `supplier_id`, `is_active`)
* `Trans` (`trans_id`, `user_id`, `total_price`, `trans_time`, `status`)
* `Item` (`trans_id`, `product_id`, `quantity`, `unit_price`, `status`, `finish_date`)
The database is auto-initialised on the first `node server.js` if `database.db` does not exist; `schema.sql` and `seed.sql` are executed automatically.
# Run
1.  **Start the express server**
    ```bash
    cd source/server
    node server.js
    ```
2.  **Verify the server is running**:<br>
    Ensure you can see
    ```bash
    Database initialized
    server running at http://localhost:3000/pawshop
    ```
    or
    ```bash
    Database is already exist
    server running at http://localhost:3000/pawshop
    ```
    in the console
3.  **Open the application in your browser**: Navigate to http://localhost:3000/pawshop
# Test Accounts
The pre-seeded database includes the following accounts (all passwords are stored as `bcrypt` hashes):

| Role | User ID | Name | Email | Password |
| :--- | :--- | :--- | :--- | :--- |
| **Customer** | `U0000002` | Mary | `marym030811@gmail.com` | *(See user_record.txt / register new)* |
| **Customer** | `U0000003` | Chris Wong | `chriswong0826@gmail.com` | *(See user_record.txt / register new)* |
| **Customer** | `U0000005` | Bot | `bot001@gmail.com` | *(See user_record.txt / register new)* |
| **Admin / Supplier** | `U0000001` | Love Pet | `lovepet1010@gmail.com` | *(See user_record.txt / register new)* |
| **Admin / Supplier** | `U0000004` | Pet Shop | `epetshop@gmail.com` | *(See user_record.txt / register new)* |

> **Tip:** You can also create a new **Customer** or **Admin** account anytime using the **Sign up** modal on the website, which immediately hashes your password and stores the account in `Users`.
# Run Tests
Automated tests cover the core API and business rules (authentication, product filtering, order creation and stock deduction, admin permissions, and transaction history). Tests run against an in-memory SQLite database, so they do not touch `database.db`.
### Install test dependencies
```bash
cd source/server
npm install
```
### Run
```bash
cd source/server
npm test
```
### Expected Ouput
```text
ℹ tests 26
ℹ suites 5
ℹ pass 26
ℹ fail 0
```
A full pass means all 26 test cases across 5 suites (Auth, Products, Orders, Admin, Transaction) succeeded.
### Test coverage summary
| Suite | Cases | What is verified |
| :--- | :---: | :--- |
| `auth.test.js` | 6 | Register success (201, password hashed in DB) / duplicate email 409 / missing fields 400 / login success 200 / wrong password 401 / unregistered email 401 |
| `product.test.js` | 3 | List returns only active + stock > 0 / keyword search / category filter |
| `order.test.js` | 5 | Requires login 401 / empty cart 400 / successful order 201 reduces stock and writes `Trans` + `Item` with correct total / insufficient stock 400 leaves stock unchanged / non-existent product 404 leaves stock unchanged |
| `admin.test.js` | 9 | Customer blocked 403 / admin product list 200 / admin add product 201 / soft delete `is_active=0` / resume `is_active=1` / admin order list 200 / order item completion flips `Trans.status` to 1 / customer order update 403 / missing `user_id` 401 |
| `transaction.test.js` | 3 | Requires login 401 / order history returned ordered by time DESC / `status=0` filter returns pending only |
| **Total** | **26** | **5 suites, 26 cases** |
# Deployment URL
*  Local Develop URL: http://localhost:3000/pawshop
*  Public URL: https://comp3421-project-3gdr.onrender.com/pawshop
# Known limitations
1.  **Client-Side Session Storage (`localStorage`)**: User session state (`currentUser`) and shopping cart items are stored in browser `localStorage` rather than HTTP-only cookies or JWTs. Clearing browser storage logs the user out, and API requests authenticate via the submitted `user_id`.
2.  **External Image URLs**: Product images rely on external URLs rather than local file uploads; broken or empty links fall back to a default placeholder image.
3.  **Simulated Checkout**: Clicking **Checkout** validates stock and creates a transaction record directly in SQLite without integrating a third-party payment gateway.
4.	**Partially Simplified Error Codes**: Non-existent product will return `404`, but insufficient stock, inactive products and malformed input return `400` rather than `409`. Response shapes also differ across endpoints (`{user}` for `auth`, `{data}` for `orders/admin`, bare array for `products`).
5.	**Concurrency and multi-user writes**: `genId` generates next ID from max+1. Under concurrent writes two requests could compute same ID. This does not occur in single-user demo usage. In this configuration, SQLite handle writes concurrently. The system assumes low-concurrency demo usage and has not been stress-tested for simultaneous multi-user checkout.
6.	**Desktop-only admin pages**: Below `1024 px` admin pages show a "Desktop Required" message instead of a responsive layout. 
7.	**No order cancellation or refund**: `Trans.status` only moves `Pending (0) -> Completed (1)`. Stock is not restored after placement.
8.	**Public sign-up allows admin role**: The registration form lets any user choose the Admin role without verification. In production, admin accounts should be provisioned separately.
9.	**No account closure for users**: Users cannot close an account once registered. 
10.	**No password reset/email verification**: Users cannot recover forgotten passwords, and emails are not verified on registration.
11.	**No password strength policy**: Password validation only check for non-empty input. Minimum length and complexity requirements are not enforced. 
12.	**Price stored as REAL**: All prices are store as REAL because no currency data type in SQLite. One-decimal CHECK + toFixed(1) normalisation are used rather than integer cents.
13.	**Limitation on Public URL**: Public URL is deployed on Render’s free Web Service tier, services will spin down after 15 minutes of inactivity and require around one minute to cold-start. The free filesystem is ephemeral, so runtime writes reset to the seeded database after a restart or redeploy. Seeded accounts and products remain available for demonstration.


