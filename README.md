# Kartly Shopping Project (local)

## Features added
- Customer registration and sign-in; password hashes are stored in MongoDB (not plain text).
- Customer account name and delivery address.
- Checkout creates an order linked to the signed-in customer; each customer sees only their own order history.
- Admin role with add, edit (name/price/image), and delete product actions.
- Product photos replace emoji/sticker placeholders. Image URLs are sample Unsplash images; an admin can paste another direct image URL.
- Cart remains in the browser's local storage. Product, account, and order records are stored in MongoDB.

## Run on Windows / VS Code
1. Install Node.js LTS and MongoDB Community Server. Start the MongoDB service. (Alternatively use a MongoDB Atlas connection string.)
2. Open this project folder in VS Code / terminal.
3. Run `npm install`.
4. Copy `server/.env.example` to `server/.env`.
5. In `server/.env`, set:
   - `MONGODB_URI=mongodb://127.0.0.1:27017/kartly` for local MongoDB, or your Atlas URI.
   - `JWT_SECRET` to a long random secret (do not publish it).
   - `ADMIN_EMAIL` to the email you will use to register the admin account.
6. Run `npm start`.
7. Open `http://localhost:5000` in your browser. Do not double-click `index.html`; the app must be opened through the Node server so API requests work.
8. Register using the exact email in `ADMIN_EMAIL`. That first account receives the admin role. Other registered users are customers.

## Where customer-specific data is stored
MongoDB database `kartly`, collections:
- `users`: one document per account (email, name, address, password hash, role).
- `orders`: an order contains the customer's MongoDB user ID, item snapshot, total, delivery address, status and timestamp.
- `products`: catalogue data.

When a customer signs in, the server issues a JWT. The browser sends it with account/order requests. The server reads the account ID from the verified token and queries `orders` using that ID. It does **not** trust a customer ID supplied by the browser. This is the key part that keeps one user's order history separate from another's.

## MongoDB setup options
**Local:** Install MongoDB Community Server and make sure its service is running. MongoDB Compass is optional, useful for visually inspecting `kartly` database and collections.

**Atlas:** Create a free cluster, create a database user, allow your current IP in Network Access, and copy the Node.js connection URI into `MONGODB_URI`. Replace `<password>` and encode special characters in the password if needed. Atlas is cloud-hosted; local MongoDB runs on your own computer. You do not need Atlas to demonstrate this project locally.

## Important demo limitations
- This is a student/demo project, not production-ready commerce. No payment gateway, email verification, live delivery/map tracking, inventory/stock validation, or deployment is included.
- The sample image URLs need internet access to display. For offline images, download licensed product photos into `public/images/` and use relative paths.
- JWT is stored in localStorage for straightforward classroom testing. For a production site, use secure HttpOnly cookies, HTTPS, stronger rate limiting, and more complete validation.
- Keep `.env` private and never upload it to GitHub. Only `.env.example` is included.
