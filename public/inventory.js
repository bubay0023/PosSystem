let allProducts = [];
let categoryChart = null;
let stockChart = null;

// Check authentication on page load
window.onload = async () => {
    await checkAuth();
    await loadInventory();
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

// Load inventory data
async function loadInventory() {
    try {
        const response = await fetch('/api/products');
        if (response.status === 401) {
            window.location.href = '/login.html';
            return;
        }
        allProducts = await response.json();
        
        updateStats();
        renderInventoryTable();
        renderCharts();
    } catch (error) {
        console.error('Error loading inventory:', error);
    }
}

// Update statistics
function updateStats() {
    const totalProducts = allProducts.length;
    const inStock = allProducts.filter(p => p.stock > 20).length;
    const lowStock = allProducts.filter(p => p.stock <= 20 && p.stock > 0).length;
    const totalValue = allProducts.reduce((sum, p) => sum + (p.price * p.stock), 0);
    
    document.getElementById('totalProducts').textContent = totalProducts;
    document.getElementById('inStock').textContent = inStock;
    document.getElementById('lowStock').textContent = lowStock;
    document.getElementById('totalValue').textContent = `₹${totalValue.toFixed(2)}`;
}

// Render inventory table
function renderInventoryTable(products = allProducts) {
    const tbody = document.getElementById('inventoryTableBody');
    
    if (products.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align: center; padding: 2rem; color: #999;">No products found</td></tr>';
        return;
    }
    
    tbody.innerHTML = products.map(product => {
        let stockClass = 'stock-high';
        let stockStatus = 'In Stock';
        
        if (product.stock === 0) {
            stockClass = 'stock-low';
            stockStatus = 'Out of Stock';
        } else if (product.stock <= 20) {
            stockClass = 'stock-medium';
            stockStatus = 'Low Stock';
        }
        
        return `
            <tr>
                <td>${product.id}</td>
                <td><strong>${product.name}</strong></td>
                <td>₹${product.price.toFixed(2)}</td>
                <td>${product.rack_no || '-'}</td>
                <td><strong>${product.stock}</strong></td>
                <td>${product.category || '-'}</td>
                <td><span class="stock-badge ${stockClass}">${stockStatus}</span></td>
                <td>
                    <button class="action-btn btn-edit" onclick="openEditModal(${product.id})">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="action-btn btn-delete" onclick="deleteProduct(${product.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// Filter products
function filterProducts() {
    const search = document.getElementById('searchProduct').value.toLowerCase();
    const filtered = allProducts.filter(p => 
        p.name.toLowerCase().includes(search) ||
        (p.category && p.category.toLowerCase().includes(search)) ||
        (p.rack_no && p.rack_no.toLowerCase().includes(search))
    );
    renderInventoryTable(filtered);
}

// Render charts
function renderCharts() {
    renderCategoryChart();
    renderStockChart();
}

// Category chart
function renderCategoryChart() {
    const categories = {};
    allProducts.forEach(p => {
        const cat = p.category || 'Uncategorized';
        categories[cat] = (categories[cat] || 0) + 1;
    });
    
    const ctx = document.getElementById('categoryChart').getContext('2d');
    
    if (categoryChart) {
        categoryChart.destroy();
    }
    
    categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(categories),
            datasets: [{
                data: Object.values(categories),
                backgroundColor: [
                    '#667eea', '#764ba2', '#f093fb', '#f5576c',
                    '#4facfe', '#00f2fe', '#43e97b', '#38f9d7',
                    '#fa709a', '#fee140', '#30cfd0', '#330867'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}

// Stock chart
function renderStockChart() {
    const topProducts = [...allProducts]
        .sort((a, b) => b.stock - a.stock)
        .slice(0, 10);
    
    const ctx = document.getElementById('stockChart').getContext('2d');
    
    if (stockChart) {
        stockChart.destroy();
    }
    
    stockChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: topProducts.map(p => p.name.length > 15 ? p.name.substring(0, 15) + '...' : p.name),
            datasets: [{
                label: 'Stock Quantity',
                data: topProducts.map(p => p.stock),
                backgroundColor: 'rgba(102, 126, 234, 0.8)',
                borderColor: 'rgba(102, 126, 234, 1)',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            scales: {
                y: {
                    beginAtZero: true
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

// Open edit modal
function openEditModal(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) return;
    
    document.getElementById('editProductId').value = product.id;
    document.getElementById('editProductName').value = product.name;
    document.getElementById('editProductPrice').value = product.price;
    document.getElementById('editProductStock').value = product.stock;
    document.getElementById('editProductRack').value = product.rack_no || '';
    document.getElementById('editProductCategory').value = product.category || '';
    
    document.getElementById('editModal').style.display = 'flex';
}

// Close edit modal
function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
}

// Update product
async function updateProduct(event) {
    event.preventDefault();
    
    const productId = document.getElementById('editProductId').value;
    const updatedProduct = {
        name: document.getElementById('editProductName').value,
        price: parseFloat(document.getElementById('editProductPrice').value),
        stock: parseInt(document.getElementById('editProductStock').value),
        rack_no: document.getElementById('editProductRack').value,
        category: document.getElementById('editProductCategory').value
    };
    
    try {
        const response = await fetch(`/api/products/${productId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedProduct)
        });
        
        if (response.ok) {
            showNotification('Product updated successfully!');
            closeEditModal();
            await loadInventory();
        } else {
            showNotification('Failed to update product', 'error');
        }
    } catch (error) {
        console.error('Error updating product:', error);
        showNotification('Error updating product', 'error');
    }
}

// Delete product
async function deleteProduct(productId) {
    if (!confirm('Are you sure you want to delete this product?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/products/${productId}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            showNotification('Product deleted successfully!');
            await loadInventory();
        } else {
            showNotification('Failed to delete product', 'error');
        }
    } catch (error) {
        console.error('Error deleting product:', error);
        showNotification('Error deleting product', 'error');
    }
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
