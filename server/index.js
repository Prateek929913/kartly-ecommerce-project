const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const path = require("path");
const dotenv = require("dotenv");
const { createClient } = require("@supabase/supabase-js");

dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();

app.use(express.static(path.join(__dirname, "..")));
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SECRET_KEY
);

// ---------------- AUTHENTICATION ----------------

function auth(req, res, next) {
    try {
        const header = req.headers.authorization || "";
        const token = header.replace(/^Bearer\s+/i, "");

        if (!token) {
            return res.status(401).json({
                message: "Please sign in again"
            });
        }

        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();

    } catch (error) {
        return res.status(401).json({
            message: "Please sign in again"
        });
    }
}

function admin(req, res, next) {
    if (req.user.role !== "admin") {
        return res.status(403).json({
            message: "Admin access only"
        });
    }

    next();
}

function createToken(user) {
    return jwt.sign(
        { id: user.id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
}

function publicUser(user) {
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        address: user.address || "",
        role: user.role
    };
}

// ---------------- PRODUCT FORMAT ----------------

function formatProduct(p) {
    return {
        _id: String(p.id),
        name: p.name,
        category: p.category,
        price: Number(p.price),
        mrp: Number(p.old_price || p.price),
        image: p.image || "",
        rating: Number(p.rating || 4)
    };
}

// ---------------- REGISTER ----------------

app.post("/api/auth/register", async (req, res) => {
    try {
        let { name, email, password, address } = req.body;

        if (!name || !email || !password || password.length < 6) {
            return res.status(400).json({
                message: "Name, valid email and password (6+ characters) required"
            });
        }

        name = name.trim();
        email = email.trim().toLowerCase();

        const { data: existing, error: findError } = await supabase
            .from("kartly_users")
            .select("id")
            .eq("email", email)
            .maybeSingle();

        if (findError) throw findError;

        if (existing) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const role =
            email === (process.env.ADMIN_EMAIL || "").trim().toLowerCase()
                ? "admin"
                : "customer";

        const { data: user, error } = await supabase
            .from("kartly_users")
            .insert({
                name,
                email,
                password: await bcrypt.hash(password, 12),
                address: address || "",
                role
            })
            .select()
            .single();

        if (error) throw error;

        res.json({
            token: createToken(user),
            user: publicUser(user)
        });

    } catch (error) {
        console.error("Registration error:", error.message);

        res.status(500).json({
            message: "Could not create account"
        });
    }
});

// ---------------- LOGIN ----------------

app.post("/api/auth/login", async (req, res) => {
    try {
        const email = String(req.body.email || "")
            .trim()
            .toLowerCase();

        const { data: user, error } = await supabase
            .from("kartly_users")
            .select("*")
            .eq("email", email)
            .maybeSingle();

        if (error) throw error;

        if (!user || !await bcrypt.compare(
            req.body.password || "",
            user.password
        )) {
            return res.status(401).json({
                message: "Email or password is incorrect"
            });
        }

        res.json({
            token: createToken(user),
            user: publicUser(user)
        });

    } catch (error) {
        console.error("Login error:", error.message);

        res.status(500).json({
            message: "Login failed"
        });
    }
});

// ---------------- UPDATE PROFILE ----------------

app.put("/api/auth/profile", auth, async (req, res) => {
    try {
        const { data: user, error } = await supabase
            .from("kartly_users")
            .update({
                name: String(req.body.name || "").trim(),
                address: String(req.body.address || "").trim()
            })
            .eq("id", req.user.id)
            .select()
            .single();

        if (error) throw error;

        res.json({ user: publicUser(user) });

    } catch (error) {
        console.error("Profile error:", error.message);

        res.status(500).json({
            message: "Could not update profile"
        });
    }
});

// ---------------- GET PRODUCTS ----------------

app.get("/api/products", async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("products")
            .select("*")
            .eq("active", true)
            .order("id", { ascending: false });

        if (error) throw error;

        res.json({
            products: data.map(formatProduct)
        });

    } catch (error) {
        console.error("Products error:", error.message);

        res.status(500).json({
            message: "Could not load products"
        });
    }
});

// ---------------- PLACE ORDER ----------------

app.post("/api/orders", auth, async (req, res) => {
    let createdOrderId = null;

    try {
        const input = req.body.items;

        if (!Array.isArray(input) || !input.length || input.length > 30) {
            return res.status(400).json({
                message: "Cart is empty or too large"
            });
        }

        const { data: user, error: userError } = await supabase
            .from("kartly_users")
            .select("id,address")
            .eq("id", req.user.id)
            .single();

        if (userError) throw userError;

        if (!user.address) {
            return res.status(400).json({
                message: "Please add your delivery address in Account first"
            });
        }

        const quantities = new Map();

        for (const row of input) {
            const id = Number(row.productId);
            const quantity = Number(row.quantity);

            if (!Number.isSafeInteger(id) || id <= 0 ||
                !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
                return res.status(400).json({
                    message: "Invalid cart item"
                });
            }

            quantities.set(id, (quantities.get(id) || 0) + quantity);
        }

        const ids = [...quantities.keys()];

        const { data: products, error: productError } = await supabase
            .from("products")
            .select("id,name,price,active")
            .in("id", ids)
            .eq("active", true);

        if (productError) throw productError;

        if (!products || products.length !== ids.length) {
            return res.status(400).json({
                message: "A product in your cart no longer exists"
            });
        }

        const items = products.map(p => ({
            product_id: p.id,
            name: p.name,
            price: Number(p.price),
            quantity: quantities.get(p.id)
        }));

        const total = items.reduce(
            (sum, item) => sum + item.price * item.quantity,
            0
        );

        const { data: order, error: orderError } = await supabase
            .from("orders")
            .insert({
                user_id: user.id,
                total,
                address: user.address
            })
            .select()
            .single();

        if (orderError) throw orderError;

        createdOrderId = order.id;

        const orderItems = items.map(item => ({
            order_id: order.id,
            product_id: item.product_id,
            name: item.name,
            price: item.price,
            quantity: item.quantity
        }));

        const { error: itemsError } = await supabase
            .from("order_items")
            .insert(orderItems);

        if (itemsError) throw itemsError;

        res.status(201).json({
            order: {
                _id: String(order.id),
                total: Number(order.total),
                address: order.address,
                status: order.status,
                createdAt: order.created_at,
                items
            }
        });

    } catch (error) {
        console.error("Order error:", error.message);

        // Remove incomplete order if saving its items failed.
        if (createdOrderId) {
            await supabase
                .from("orders")
                .delete()
                .eq("id", createdOrderId);
        }

        res.status(500).json({
            message: "Order could not be placed"
        });
    }
});

// ---------------- CUSTOMER ORDER HISTORY ----------------

app.get("/api/orders", auth, async (req, res) => {
    try {
        const { data: orders, error } = await supabase
            .from("orders")
            .select("*")
            .eq("user_id", req.user.id)
            .order("created_at", { ascending: false });

        if (error) throw error;

        const result = [];

        for (const order of orders) {
            const { data: items, error: itemsError } = await supabase
                .from("order_items")
                .select("*")
                .eq("order_id", order.id);

            if (itemsError) throw itemsError;

            result.push({
                _id: String(order.id),
                total: Number(order.total),
                address: order.address,
                status: order.status,
                createdAt: order.created_at,
                items: items.map(item => ({
                    name: item.name,
                    price: Number(item.price),
                    quantity: item.quantity
                }))
            });
        }

        res.json({ orders: result });

    } catch (error) {
        console.error("Order history error:", error.message);

        res.status(500).json({
            message: "Could not load orders"
        });
    }
});

// ---------------- ADMIN: GET PRODUCTS ----------------

app.get("/api/admin/products", auth, admin, async (req, res) => {
    try {
        const { data, error } = await supabase
            .from("products")
            .select("*")
            .order("id", { ascending: false });

        if (error) throw error;

        res.json({
            products: data.map(formatProduct)
        });

    } catch (error) {
        console.error("Admin products error:", error.message);

        res.status(500).json({
            message: "Could not load products"
        });
    }
});

// ---------------- ADMIN: ADD PRODUCT ----------------

app.post("/api/admin/products", auth, admin, async (req, res) => {
    try {
        const { name, category, price, mrp, image } = req.body;

        if (
            !name || !category || !image ||
            !/^https?:\/\//i.test(image) ||
            !Number.isFinite(+price) || +price < 1 ||
            !Number.isFinite(+mrp) || +mrp < +price
        ) {
            return res.status(400).json({
                message: "Enter product name/category, valid image URL, price and MRP"
            });
        }

        const { data, error } = await supabase
            .from("products")
            .insert({
                name: String(name).trim(),
                category: String(category).trim(),
                price: +price,
                old_price: +mrp,
                image,
                active: true
            })
            .select()
            .single();

        if (error) throw error;

        res.status(201).json({
            product: formatProduct(data)
        });

    } catch (error) {
        console.error("Add product error:", error.message);

        res.status(400).json({
            message: "Invalid product details"
        });
    }
});

// ---------------- ADMIN: UPDATE PRODUCT ----------------

app.put("/api/admin/products/:id", auth, admin, async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        const updates = {};

        if (req.body.name) {
            updates.name = String(req.body.name).trim();
        }

        if (Number.isFinite(+req.body.price) && +req.body.price > 0) {
            updates.price = +req.body.price;
        }

        if (req.body.image && /^https?:\/\//i.test(req.body.image)) {
            updates.image = req.body.image;
        }

        const { data, error } = await supabase
            .from("products")
            .update(updates)
            .eq("id", id)
            .select()
            .single();

        if (error) throw error;

        res.json({
            product: formatProduct(data)
        });

    } catch (error) {
        console.error("Update product error:", error.message);

        res.status(400).json({
            message: "Could not update product"
        });
    }
});

// ---------------- ADMIN: DELETE PRODUCT ----------------

app.delete("/api/admin/products/:id", auth, admin, async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        const { error } = await supabase
            .from("products")
            .delete()
            .eq("id", id);

        if (error) throw error;

        res.json({ ok: true });

    } catch (error) {
        console.error("Delete product error:", error.message);

        res.status(500).json({
            message: "Could not delete product"
        });
    }
});

// ---------------- SAMPLE PRODUCTS ----------------

const sample = [
    ["Wireless Bluetooth Headphones","Electronics",2499,4999,"https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=700&q=80"],
    ["AMOLED Smartwatch","Electronics",3299,6999,"https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80"],
    ["Fast Charging Power Bank","Electronics",1399,2499,"https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=700&q=80"],
    ["RGB Gaming Keyboard","Electronics",1899,3499,"https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=700&q=80"],
    ["Cotton T-Shirt","Fashion",699,1799,"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=80"],
    ["Running Shoes","Fashion",1599,3299,"https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=700&q=80"],
    ["Canvas Laptop Backpack","Fashion",999,1999,"https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=700&q=80"],
    ["Insulated Water Bottle","Home",549,999,"https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=700&q=80"],
    ["Non-Stick Cookware","Home",2199,4500,"https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=700&q=80"],
    ["Modern Desk Lamp","Home",849,1599,"https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=700&q=80"],
    ["Python Programming Book","Books",699,1299,"https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=700&q=80"],
    ["Atomic Habits Book","Books",399,799,"https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=700&q=80"]
];

// ---------------- START SERVER ----------------

async function start() {
    if (
        !process.env.SUPABASE_URL ||
        !process.env.SUPABASE_SECRET_KEY ||
        !process.env.JWT_SECRET
    ) {
        console.error("Missing Supabase or JWT credentials in server/.env");
        process.exit(1);
    }

    const { data, error } = await supabase
        .from("products")
        .select("id")
        .limit(1);

    if (error) throw error;

    if (data.length === 0) {
        const rows = sample.map(([name,category,price,mrp,image]) => ({
            name,
            category,
            price,
            old_price: mrp,
            image,
            active: true
        }));

        const { error: seedError } = await supabase
            .from("products")
            .insert(rows);

        if (seedError) throw seedError;

        console.log("Sample products added to Supabase");
    }

    const port = process.env.PORT || 5000;

    app.get("/", (req, res) => {
        res.sendFile(path.join(__dirname, "../index.html"));
    });

    app.listen(port, () => {
        console.log("Kartly running at http://localhost:" + port);
        console.log("Database: Supabase");
    });
}

start().catch(error => {
    console.error("Server startup failed:", error.message);
    process.exit(1);
});
