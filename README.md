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
- Add inventory products with name, price, and rack number
- Apply discount and tax to invoices
- View invoice history

## Tech Stack

- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **Backend**: Node.js, Express
- **Database**: SQLite (better-sqlite3)
- **Icons**: Font Awesome 6

## Installation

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

## Usage

### Adding Products
1. Click "Add Product" button in the header
2. Fill in product details (name, price, rack number, stock)
3. Click "Save Product"

### Creating an Invoice
1. Search for products using the search bar
2. Click on products to add them to cart
3. Enter customer name (required) and contact
4. Adjust quantities using +/- buttons
5. Add discount or tax if needed
6. Click "Generate & Print Invoice"

### Viewing History
- Click "History" button to view past invoices

## Database Schema

**products**
- id, name, price, rack_no, stock, category

**invoices**
- id, bill_number, customer_name, customer_contact, subtotal, discount, tax, total, created_at

**invoice_items**
- id, invoice_id, product_id, product_name, quantity, price

## API Endpoints

- `GET /api/products?search=query` - Get all products or search
- `POST /api/products` - Add new product
- `GET /api/invoices?id=123` - Get invoices or specific invoice
- `POST /api/invoices` - Create new invoice

## License

MIT
