# Modern POS Inventory Management System

A beautiful, modern Point of Sale system built with vanilla JavaScript, Express, and SQLite.

## Features

✨ **Modern UI Design**
- Beautiful gradient design with smooth animations
- Responsive layout for all screen sizes
- Professional invoice printing

🛍️ **Core Features**
- Product search by name
- Add products to cart with quantity controls
- Customer name and contact details
- Invoice generation with unique bill numbers
- Print invoices directly from browser
- Inventory management with charts and statistics
- Stock validation and automatic updates
- Search invoices by mobile number
- Edit and delete products
- Apply discount and tax to invoices
- Secure login system

## Tech Stack

- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **Backend**: Node.js, Express
- **Database**: SQLite (better-sqlite3)
- **Charts**: Chart.js
- **Icons**: Font Awesome 6

## Installation

### Standard Installation

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

3. Open your browser and go to:
```
http://localhost:3000
```

4. Login with default credentials:
   - Username: `admin`
   - Password: `admin123`

### Docker Installation

1. Build and run with Docker Compose:
```bash
docker-compose up -d
```

2. Access the application:
```
http://localhost:3000
```

3. Stop the application:
```bash
docker-compose down
```

4. View logs:
```bash
docker-compose logs -f
```

### Docker Commands

```bash
# Build the image
docker-compose build

# Start in background
docker-compose up -d

# Stop containers
docker-compose down

# Remove volumes (deletes database)
docker-compose down -v

# Restart
docker-compose restart

# View logs
docker-compose logs -f pos-system
```

## Usage

### Login
1. Go to http://localhost:3000
2. Enter username and password
3. Click Login

### POS System
1. Search for products
2. Click products to add to cart
3. Enter customer details
4. Adjust quantities, discount, and tax
5. Generate and print invoice

### Inventory Management
1. Click "Inventory" button in header
2. View statistics and charts
3. Search products
4. Edit product details
5. Delete products

### Invoice History
1. Click "History" button
2. Search by mobile number
3. Reprint any invoice

## Database Schema

**users**
- id, username, password, created_at

**products**
- id, name, price, rack_no, stock, category

**invoices**
- id, bill_number, customer_name, customer_contact, subtotal, discount, tax, total, created_at

**invoice_items**
- id, invoice_id, product_id, product_name, quantity, price

## API Endpoints

### Authentication
- `POST /api/login` - User login
- `POST /api/logout` - User logout
- `GET /api/auth/check` - Check authentication status

### Products
- `GET /api/products?search=query` - Get all products or search
- `POST /api/products` - Add new product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

### Invoices
- `GET /api/invoices?id=123` - Get specific invoice
- `GET /api/invoices?contact=phone` - Search by contact
- `POST /api/invoices` - Create new invoice

## Environment Variables

- `DATABASE_PATH` - Path to SQLite database file (default: `pos.db`)
- `NODE_ENV` - Environment mode (default: `development`)

## Docker Volumes

The application uses a Docker volume to persist the database:
- Volume name: `pos-data`
- Mount point: `/app/data`
- Database file: `/app/data/pos.db`

## Default Data

The system comes with:
- 1 admin user (username: admin, password: admin123)
- 30 sample hardware products with stock

## License

MIT
