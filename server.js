 const express = require('express');
const Database = require('better-sqlite3');
const cors = require('cors');
const path = require('path');
const session = require('express-session');
const bcrypt = require('bcryptjs');

const app = express();
const dbPath = process.env.DATABASE_PATH || 'pos.db';
const db = new Database(dbPath);

app.use(cors());
app.use(express.json());
app.use(session({
  secret: 'pos-secret-key-2024',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));
app.use(express.static('public'));

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    price REAL NOT NULL,
    rack_no TEXT,
    stock INTEGER DEFAULT 0,
    category TEXT
  );

  CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bill_number TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL,
    customer_contact TEXT,
    subtotal REAL NOT NULL,
    discount REAL DEFAULT 0,
    tax REAL DEFAULT 0,
    total REAL NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS invoice_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    product_name TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    price REAL NOT NULL,
    FOREIGN KEY (invoice_id) REFERENCES invoices(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  );
`);

// Create default admin user if not exists
const checkUser = db.prepare('SELECT * FROM users WHERE username = ?').get('admin');
if (!checkUser) {
  const hashedPassword = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT INTO users (username, password) VALUES (?, ?)').run('admin', hashedPassword);
  console.log('Default admin user created: username=admin, password=admin123');
}

// Add dummy hardware products if database is empty
const productCount = db.prepare('SELECT COUNT(*) as count FROM products').get();
if (productCount.count === 0) {
  const dummyProducts = [
    { name: 'Hammer', price: 299.99, rack_no: 'A1', stock: 50, category: 'Tools' },
    { name: 'Screwdriver Set', price: 499.99, rack_no: 'A2', stock: 35, category: 'Tools' },
    { name: 'Power Drill', price: 2499.99, rack_no: 'B1', stock: 20, category: 'Power Tools' },
    { name: 'Wrench Set', price: 799.99, rack_no: 'A3', stock: 40, category: 'Tools' },
    { name: 'Measuring Tape', price: 149.99, rack_no: 'C1', stock: 60, category: 'Measuring' },
    { name: 'Pliers', price: 199.99, rack_no: 'A4', stock: 45, category: 'Tools' },
    { name: 'Electric Saw', price: 3499.99, rack_no: 'B2', stock: 15, category: 'Power Tools' },
    { name: 'Paint Brush Set', price: 249.99, rack_no: 'D1', stock: 55, category: 'Painting' },
    { name: 'Nails (1kg)', price: 89.99, rack_no: 'E1', stock: 100, category: 'Fasteners' },
    { name: 'Screws (1kg)', price: 99.99, rack_no: 'E2', stock: 95, category: 'Fasteners' },
    { name: 'Safety Gloves', price: 79.99, rack_no: 'F1', stock: 80, category: 'Safety' },
    { name: 'Safety Goggles', price: 129.99, rack_no: 'F2', stock: 70, category: 'Safety' },
    { name: 'Ladder 6ft', price: 1999.99, rack_no: 'G1', stock: 12, category: 'Equipment' },
    { name: 'Tool Box', price: 599.99, rack_no: 'H1', stock: 30, category: 'Storage' },
    { name: 'Wire Cutter', price: 179.99, rack_no: 'A5', stock: 42, category: 'Tools' },
    { name: 'Angle Grinder', price: 1899.99, rack_no: 'B3', stock: 18, category: 'Power Tools' },
    { name: 'Spirit Level', price: 169.99, rack_no: 'C2', stock: 38, category: 'Measuring' },
    { name: 'Chisel Set', price: 349.99, rack_no: 'A6', stock: 28, category: 'Tools' },
    { name: 'Sandpaper Pack', price: 59.99, rack_no: 'D2', stock: 120, category: 'Finishing' },
    { name: 'Wood Glue', price: 89.99, rack_no: 'D3', stock: 65, category: 'Adhesives' },
    { name: 'Duct Tape', price: 49.99, rack_no: 'D4', stock: 90, category: 'Adhesives' },
    { name: 'Extension Cord 10m', price: 399.99, rack_no: 'I1', stock: 25, category: 'Electrical' },
    { name: 'LED Bulb 9W', price: 99.99, rack_no: 'I2', stock: 150, category: 'Electrical' },
    { name: 'Socket Set', price: 899.99, rack_no: 'A7', stock: 22, category: 'Tools' },
    { name: 'Hacksaw', price: 229.99, rack_no: 'A8', stock: 33, category: 'Tools' },
    { name: 'Pipe Wrench', price: 449.99, rack_no: 'A9', stock: 26, category: 'Plumbing' },
    { name: 'Cement (50kg)', price: 349.99, rack_no: 'J1', stock: 40, category: 'Building Materials' },
    { name: 'Paint Roller', price: 129.99, rack_no: 'D5', stock: 48, category: 'Painting' },
    { name: 'Putty Knife', price: 69.99, rack_no: 'D6', stock: 52, category: 'Painting' },
    { name: 'Circular Saw Blade', price: 299.99, rack_no: 'B4', stock: 35, category: 'Power Tool Accessories' }
  ];

  const insertProduct = db.prepare('INSERT INTO products (name, price, rack_no, stock, category) VALUES (?, ?, ?, ?, ?)');
  
  for (const product of dummyProducts) {
    insertProduct.run(product.name, product.price, product.rack_no, product.stock, product.category);
  }
  
  console.log(`Added ${dummyProducts.length} dummy hardware products to database`);
}

// Middleware to check authentication
function isAuthenticated(req, res, next) {
  if (req.session.userId) {
    next();
  } else {
    res.status(401).json({ error: 'Not authenticated' });
  }
}

// Login route
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  
  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }
  
  const validPassword = bcrypt.compareSync(password, user.password);
  
  if (!validPassword) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }
  
  req.session.userId = user.id;
  req.session.username = user.username;
  
  res.json({ success: true, username: user.username });
});

// Logout route
app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

// Check auth status
app.get('/api/auth/check', (req, res) => {
  if (req.session.userId) {
    res.json({ authenticated: true, username: req.session.username });
  } else {
    res.json({ authenticated: false });
  }
});

// API Routes
app.get('/api/products', isAuthenticated, (req, res) => {
  const search = req.query.search || '';
  let products;
  
  if (search) {
    products = db.prepare('SELECT * FROM products WHERE name LIKE ? ORDER BY name').all(`%${search}%`);
  } else {
    products = db.prepare('SELECT * FROM products ORDER BY name').all();
  }
  
  res.json(products);
});

app.post('/api/products', isAuthenticated, (req, res) => {
  const { name, price, rack_no, stock, category } = req.body;
  const stmt = db.prepare('INSERT INTO products (name, price, rack_no, stock, category) VALUES (?, ?, ?, ?, ?)');
  const result = stmt.run(name, price, rack_no || null, stock || 0, category || null);
  res.json({ id: result.lastInsertRowid, name, price, rack_no, stock, category });
});

app.put('/api/products/:id', isAuthenticated, (req, res) => {
  const { id } = req.params;
  const { name, price, rack_no, stock, category } = req.body;
  
  try {
    const stmt = db.prepare('UPDATE products SET name = ?, price = ?, rack_no = ?, stock = ?, category = ? WHERE id = ?');
    stmt.run(name, price, rack_no || null, stock || 0, category || null, id);
    res.json({ success: true, id, name, price, rack_no, stock, category });
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

app.delete('/api/products/:id', isAuthenticated, (req, res) => {
  const { id } = req.params;
  
  try {
    const stmt = db.prepare('DELETE FROM products WHERE id = ?');
    stmt.run(id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

app.post('/api/invoices', isAuthenticated, (req, res) => {
  const { customer_name, customer_contact, items, discount, tax } = req.body;
  
  try {
    // Check stock availability for all items
    for (const item of items) {
      const product = db.prepare('SELECT stock FROM products WHERE id = ?').get(item.id);
      if (!product || product.stock < item.quantity) {
        return res.status(400).json({ 
          error: `Insufficient stock for ${item.name}. Only ${product ? product.stock : 0} available!` 
        });
      }
    }
    
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const discountAmount = discount || 0;
    const taxAmount = tax || 0;
    const total = subtotal - discountAmount + taxAmount;
    
    const bill_number = `INV-${Date.now()}`;
    
    const insertInvoice = db.prepare(
      'INSERT INTO invoices (bill_number, customer_name, customer_contact, subtotal, discount, tax, total) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    const result = insertInvoice.run(bill_number, customer_name, customer_contact || null, subtotal, discountAmount, taxAmount, total);
    
    const invoiceId = result.lastInsertRowid;
    const insertItem = db.prepare(
      'INSERT INTO invoice_items (invoice_id, product_id, product_name, quantity, price) VALUES (?, ?, ?, ?, ?)'
    );
    const updateStock = db.prepare(
      'UPDATE products SET stock = stock - ? WHERE id = ?'
    );
    
    // Insert invoice items and update stock
    for (const item of items) {
      insertItem.run(invoiceId, item.id, item.name, item.quantity, item.price);
      updateStock.run(item.quantity, item.id);
    }
    
    res.json({ id: invoiceId, bill_number, total, customer_name, customer_contact, items, subtotal, discount: discountAmount, tax: taxAmount });
  } catch (error) {
    console.error('Error creating invoice:', error);
    res.status(500).json({ error: 'Failed to create invoice' });
  }
});

app.get('/api/invoices', isAuthenticated, (req, res) => {
  const id = req.query.id;
  const contact = req.query.contact;
  
  if (id) {
    const invoice = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
    const items = db.prepare('SELECT * FROM invoice_items WHERE invoice_id = ?').all(id);
    res.json({ ...invoice, items });
  } else if (contact) {
    const invoices = db.prepare('SELECT * FROM invoices WHERE customer_contact LIKE ? ORDER BY created_at DESC').all(`%${contact}%`);
    res.json(invoices);
  } else {
    const invoices = db.prepare('SELECT * FROM invoices ORDER BY created_at DESC LIMIT 50').all();
    res.json(invoices);
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`POS Server running on http://localhost:${PORT}`);
});
