let products = [];
let cart = [];

// Check authentication on page load
window.onload = async () => {
    await checkAuth();
    loadProducts();
};

// Check if user is authenticated
async function checkAuth() {
    try {
        const response = await fetch('/api/auth/check');
        const data = await response.json();
        
        if (!data.authenticated) {
            window.location.href = '/login.html';
        } else {
            document.getElementById('welcomeUser').textContent = `Welcome, ${data.username}`;
        }
    } catch (error) {
        window.location.href = '/login.html';
    }
}

// Logout function
async function logout() {
    try {
        await fetch('/api/logout', { method: 'POST' });
        window.location.href = '/login.html';
    } catch (error) {
        console.error('Logout error:', error);
    }
}

// Load products from API
async function loadProducts() {
    try {
        const response = await fetch('/api/products');
        if (response.status === 401) {
            window.location.href = '/login.html';
            return;
        }
        products = await response.json();
        renderProducts();
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

// Search products
async function searchProducts() {
    const search = document.getElementById('searchInput').value;
    try {
        const response = await fetch(`/api/products?search=${search}`);
        products = await response.json();
        renderProducts();
    } catch (error) {
        console.error('Error searching products:', error);
    }
}

// Render products grid
function renderProducts() {
    const grid = document.getElementById('productsGrid');
    grid.innerHTML = products.map(product => `
        <div class="product-card" onclick="addToCart(${product.id})">
            <div class="product-name">${product.name}</div>
            <div class="product-price">₹${product.price.toFixed(2)}</div>
            ${product.rack_no ? `<div class="product-info"><i class="fas fa-map-marker-alt"></i> Rack: ${product.rack_no}</div>` : ''}
            <div class="product-info"><i class="fas fa-box"></i> Stock: ${product.stock}</div>
        </div>
    `).join('');
}

// Toggle add product form
function toggleAddProduct() {
    const form = document.getElementById('addProductForm');
    form.style.display = form.style.display === 'none' ? 'block' : 'none';
}

// Add new product
async function addProduct(event) {
    event.preventDefault();
    
    const product = {
        name: document.getElementById('productName').value,
        price: parseFloat(document.getElementById('productPrice').value),
        rack_no: document.getElementById('productRack').value,
        stock: parseInt(document.getElementById('productStock').value) || 0
    };
    
    try {
        const response = await fetch('/api/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(product)
        });
        
        if (response.ok) {
            document.getElementById('productName').value = '';
            document.getElementById('productPrice').value = '';
            document.getElementById('productRack').value = '';
            document.getElementById('productStock').value = '';
            toggleAddProduct();
            loadProducts();
            showNotification('Product added successfully!');
        }
    } catch (error) {
        console.error('Error adding product:', error);
        showNotification('Error adding product', 'error');
    }
}

// Add product to cart
function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    const existingItem = cart.find(item => item.id === productId);
    const currentCartQty = existingItem ? existingItem.quantity : 0;
    
    // Check if stock is available
    if (currentCartQty >= product.stock) {
        showNotification(`Only ${product.stock} units available in stock!`, 'error');
        return;
    }
    
    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    
    renderCart();
    updateTotal();
}

// Update cart item quantity
function updateQuantity(productId, change) {
    const item = cart.find(i => i.id === productId);
    if (!item) return;
    
    const product = products.find(p => p.id === productId);
    
    // Check stock when increasing quantity
    if (change > 0 && item.quantity >= product.stock) {
        showNotification(`Only ${product.stock} units available in stock!`, 'error');
        return;
    }
    
    item.quantity += change;
    
    if (item.quantity <= 0) {
        cart = cart.filter(i => i.id !== productId);
    }
    
    renderCart();
    updateTotal();
}

// Render cart items
function renderCart() {
    const cartContainer = document.getElementById('cartItems');
    
    if (cart.length === 0) {
        cartContainer.innerHTML = '<div style="text-align: center; color: #999; padding: 2rem;">Cart is empty</div>';
        return;
    }
    
    cartContainer.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-info">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-price">₹${item.price.toFixed(2)} each</div>
            </div>
            <div class="cart-item-controls">
                <button class="qty-btn" onclick="updateQuantity(${item.id}, -1)">
                    <i class="fas fa-minus"></i>
                </button>
                <span class="qty-display">${item.quantity}</span>
                <button class="qty-btn" onclick="updateQuantity(${item.id}, 1)">
                    <i class="fas fa-plus"></i>
                </button>
                <span class="item-total">₹${(item.price * item.quantity).toFixed(2)}</span>
            </div>
        </div>
    `).join('');
}

// Update total calculation
function updateTotal() {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const discount = parseFloat(document.getElementById('discount').value) || 0;
    const tax = parseFloat(document.getElementById('tax').value) || 0;
    const total = subtotal - discount + tax;
    
    document.getElementById('subtotal').textContent = `₹${subtotal.toFixed(2)}`;
    document.getElementById('total').textContent = `₹${total.toFixed(2)}`;
}

// Generate invoice
async function generateInvoice() {
    const customerName = document.getElementById('customerName').value;
    const customerContact = document.getElementById('customerContact').value;
    
    if (!customerName) {
        showNotification('Please enter customer name', 'error');
        return;
    }
    
    if (cart.length === 0) {
        showNotification('Cart is empty', 'error');
        return;
    }
    
    // Validate stock before generating invoice
    for (const item of cart) {
        const product = products.find(p => p.id === item.id);
        if (item.quantity > product.stock) {
            showNotification(`Insufficient stock for ${item.name}. Only ${product.stock} available!`, 'error');
            return;
        }
    }
    
    const discount = parseFloat(document.getElementById('discount').value) || 0;
    const tax = parseFloat(document.getElementById('tax').value) || 0;
    
    try {
        const response = await fetch('/api/invoices', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                customer_name: customerName,
                customer_contact: customerContact,
                items: cart,
                discount,
                tax
            })
        });
        
        const result = await response.json();
        
        if (result.error) {
            showNotification(result.error, 'error');
            return;
        }
        
        if (result.id) {
            showNotification(`Invoice ${result.bill_number} created!`);
            printInvoice(result);
            
            // Reload products to get updated stock
            await loadProducts();
            
            // Clear cart and form
            cart = [];
            document.getElementById('customerName').value = '';
            document.getElementById('customerContact').value = '';
            document.getElementById('discount').value = '0';
            document.getElementById('tax').value = '0';
            renderCart();
            updateTotal();
        }
    } catch (error) {
        console.error('Error generating invoice:', error);
        showNotification('Error generating invoice', 'error');
    }
}

// Print invoice
function printInvoice(invoice) {
    const printWindow = window.open('', '', 'width=800,height=600');
    
    const subtotal = invoice.subtotal;
    const discount = invoice.discount;
    const tax = invoice.tax;
    const total = invoice.total;
    
    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Invoice ${invoice.bill_number}</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    padding: 40px;
                    max-width: 800px;
                    margin: 0 auto;
                }
                .invoice-header {
                    text-align: center;
                    border-bottom: 3px solid #667eea;
                    padding-bottom: 20px;
                    margin-bottom: 30px;
                }
                .invoice-header h1 {
                    color: #667eea;
                    margin: 0;
                }
                .invoice-info {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 20px;
                    margin-bottom: 30px;
                }
                .info-section {
                    background: #f8f9fa;
                    padding: 15px;
                    border-radius: 8px;
                }
                .info-section h3 {
                    margin: 0 0 10px 0;
                    color: #667eea;
                }
                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin: 20px 0;
                }
                th {
                    background: #667eea;
                    color: white;
                    padding: 12px;
                    text-align: left;
                }
                td {
                    padding: 10px 12px;
                    border-bottom: 1px solid #e0e0e0;
                }
                tr:hover {
                    background: #f8f9fa;
                }
                .totals {
                    margin-top: 30px;
                    text-align: right;
                }
                .totals-row {
                    display: flex;
                    justify-content: flex-end;
                    gap: 100px;
                    padding: 8px 0;
                    font-size: 16px;
                }
                .total-final {
                    font-size: 24px;
                    font-weight: bold;
                    color: #667eea;
                    border-top: 3px solid #667eea;
                    padding-top: 15px;
                    margin-top: 10px;
                }
                .footer {
                    text-align: center;
                    margin-top: 50px;
                    padding-top: 20px;
                    border-top: 2px solid #e0e0e0;
                    color: #666;
                }
                @media print {
                    body { padding: 20px; }
                }
            </style>
        </head>
        <body>
            <div class="invoice-header">
                <h1>INVOICE</h1>
                <p style="font-size: 18px; margin: 10px 0;">${invoice.bill_number}</p>
            </div>
            
            <div class="invoice-info">
                <div class="info-section">
                    <h3>Customer Details</h3>
                    <p><strong>Name:</strong> ${invoice.customer_name}</p>
                    <p><strong>Contact:</strong> ${invoice.customer_contact || 'N/A'}</p>
                </div>
                <div class="info-section">
                    <h3>Invoice Details</h3>
                    <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
                    <p><strong>Time:</strong> ${new Date().toLocaleTimeString()}</p>
                </div>
            </div>
            
            <table>
                <thead>
                    <tr>
                        <th>Product</th>
                        <th style="text-align: center;">Quantity</th>
                        <th style="text-align: right;">Price</th>
                        <th style="text-align: right;">Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${invoice.items.map(item => `
                        <tr>
                            <td>${item.name}</td>
                            <td style="text-align: center;">${item.quantity}</td>
                            <td style="text-align: right;">₹${item.price.toFixed(2)}</td>
                            <td style="text-align: right;">₹${(item.price * item.quantity).toFixed(2)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
            
            <div class="totals">
                <div class="totals-row">
                    <span>Subtotal:</span>
                    <span>₹${subtotal.toFixed(2)}</span>
                </div>
                <div class="totals-row">
                    <span>Discount:</span>
                    <span>-₹${discount.toFixed(2)}</span>
                </div>
                <div class="totals-row">
                    <span>Tax:</span>
                    <span>+₹${tax.toFixed(2)}</span>
                </div>
                <div class="totals-row total-final">
                    <span>TOTAL:</span>
                    <span>₹${total.toFixed(2)}</span>
                </div>
            </div>
            
            <div class="footer">
                <p>Thank you for your business!</p>
                <p style="font-size: 12px;">This is a computer-generated invoice.</p>
            </div>
        </body>
        </html>
    `);
    
    printWindow.document.close();
    setTimeout(() => {
        printWindow.print();
    }, 250);
}

// Show invoice history
async function showInvoiceHistory() {
    try {
        document.getElementById('searchContact').value = '';
        const response = await fetch('/api/invoices');
        const invoices = await response.json();
        renderInvoiceHistory(invoices);
        document.getElementById('historyModal').style.display = 'flex';
    } catch (error) {
        console.error('Error loading history:', error);
    }
}

// Search invoices by contact
async function searchInvoicesByContact() {
    const contact = document.getElementById('searchContact').value.trim();
    
    try {
        let url = '/api/invoices';
        if (contact) {
            url += `?contact=${contact}`;
        }
        
        const response = await fetch(url);
        const invoices = await response.json();
        renderInvoiceHistory(invoices);
    } catch (error) {
        console.error('Error searching invoices:', error);
    }
}

// Render invoice history list
function renderInvoiceHistory(invoices) {
    const historyList = document.getElementById('historyList');
    
    if (invoices.length === 0) {
        historyList.innerHTML = '<div style="text-align: center; color: #999; padding: 3rem;">No invoices found</div>';
        return;
    }
    
    historyList.innerHTML = invoices.map(inv => `
        <div class="history-item" style="display: flex; justify-content: space-between; align-items: center;">
            <div style="flex: 1;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                    <strong>${inv.bill_number}</strong>
                    <strong style="color: #667eea;">₹${inv.total.toFixed(2)}</strong>
                </div>
                <div style="color: #666; font-size: 14px;">
                    <div>${inv.customer_name} ${inv.customer_contact ? '• ' + inv.customer_contact : ''}</div>
                    <div>${new Date(inv.created_at).toLocaleString()}</div>
                </div>
            </div>
            <button 
                onclick="reprintInvoice(${inv.id})" 
                style="padding: 0.5rem 1rem; background: #667eea; color: white; border: none; border-radius: 8px; cursor: pointer; margin-left: 1rem; display: flex; align-items: center; gap: 0.5rem;"
            >
                <i class="fas fa-print"></i> Print
            </button>
        </div>
    `).join('');
}

// Reprint invoice
async function reprintInvoice(invoiceId) {
    try {
        const response = await fetch(`/api/invoices?id=${invoiceId}`);
        const invoice = await response.json();
        
        if (invoice.id) {
            printInvoice(invoice);
            showNotification('Invoice reprinted!');
        }
    } catch (error) {
        console.error('Error reprinting invoice:', error);
        showNotification('Error reprinting invoice', 'error');
    }
}

// Close history modal
function closeHistoryModal() {
    document.getElementById('historyModal').style.display = 'none';
}

// Show notification
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 25px;
        background: ${type === 'success' ? '#4caf50' : '#f44336'};
        color: white;
        border-radius: 10px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        z-index: 10000;
        animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(400px); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(400px); opacity: 0; }
    }
`;
document.head.appendChild(style);
