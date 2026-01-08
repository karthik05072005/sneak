// Admin Panel JavaScript
let products = [];
let currentEditId = null;

// Initialize the admin panel
document.addEventListener('DOMContentLoaded', function() {
    checkAuth();
    loadDashboardData();
    loadProducts();
    setupEventListeners();
});

// Authentication
function checkAuth() {
    const token = localStorage.getItem('adminToken');
    if (!token && !window.location.hash.includes('login')) {
        window.location.hash = 'login';
    }
}

function logout() {
    localStorage.removeItem('adminToken');
    window.location.reload();
}

// Event Listeners
function setupEventListeners() {
    // Navigation
    document.querySelectorAll('.sidebar-item').forEach(item => {
        item.addEventListener('click', function(e) {
            e.preventDefault();
            const section = this.getAttribute('href').substring(1);
            showSection(section);
        });
    });

    // Product Form
    document.getElementById('productForm').addEventListener('submit', function(e) {
        e.preventDefault();
        saveProduct();
    });

    // Search
    document.getElementById('productSearch').addEventListener('input', function() {
        filterProducts();
    });
}

// Refresh Frontend Function
function refreshFrontend() {
    console.log('Manual frontend refresh triggered...');
    
    // Create a notification
    const notification = document.createElement('div');
    notification.className = 'fixed top-20 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50';
    notification.innerHTML = '<i class="fas fa-check-circle mr-2"></i>Frontend Refreshed!';
    document.body.appendChild(notification);
    
    // Remove notification after 3 seconds
    setTimeout(() => {
        notification.remove();
    }, 3000);
    
    // Trigger frontend refresh by sending a message to all open tabs
    if (window.opener) {
        window.opener.postMessage({ type: 'refreshProducts' }, '*');
    }
    
    // Also try to refresh the frontend if it's in the same window
    const frontendWindow = window.open('/code.html', '_blank');
    if (frontendWindow) {
        frontendWindow.location.reload();
        setTimeout(() => frontendWindow.close(), 1000);
    }
}

// Image Preview Function
function previewImage(event) {
    const file = event.target.files[0];
    const preview = document.getElementById('imagePreview');
    
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            preview.innerHTML = `<img src="${e.target.result}" alt="Preview" class="h-32 w-32 object-cover rounded-lg mx-auto">`;
        };
        reader.readAsDataURL(file);
    }
}

// Section Management
function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.add('hidden');
    });

    // Show selected section
    const targetSection = document.getElementById(sectionName + '-section');
    if (targetSection) {
        targetSection.classList.remove('hidden');
    }

    // Update active navigation
    document.querySelectorAll('.sidebar-item').forEach(item => {
        item.classList.remove('bg-indigo-600', 'text-white');
    });
    document.querySelector(`[href="#${sectionName}"]`).classList.add('bg-indigo-600', 'text-white');
}

// Dashboard Data
async function loadDashboardData() {
    try {
        // Load products count
        const productsResponse = await fetch('/api/admin/products');
        const productsData = await productsResponse.json();
        document.getElementById('totalProducts').textContent = productsData.length;

        // Load orders count
        const ordersResponse = await fetch('/api/admin/orders');
        const ordersData = await ordersResponse.json();
        document.getElementById('totalOrders').textContent = ordersData.length;

        // Calculate revenue
        const revenue = ordersData.reduce((sum, order) => sum + parseFloat(order.total_amount || 0), 0);
        document.getElementById('totalRevenue').textContent = `₹${revenue.toFixed(2)}`;

        // Load users count
        const usersResponse = await fetch('/api/admin/users');
        const usersData = await usersResponse.json();
        document.getElementById('totalUsers').textContent = usersData.length;

        // Load recent orders
        loadRecentOrders(ordersData.slice(0, 5));
    } catch (error) {
        console.error('Error loading dashboard data:', error);
        // Show error message instead of fake stats
        document.getElementById('totalProducts').textContent = 'Error';
        document.getElementById('totalOrders').textContent = 'Error';
        document.getElementById('totalUsers').textContent = 'Error';
        document.getElementById('totalRevenue').textContent = 'Error';
    }
}

function loadRecentOrders(orders) {
    const tbody = document.getElementById('recentOrdersTable');
    tbody.innerHTML = orders.map(order => `
        <tr>
            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${order.order_id}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${order.user_email}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">₹${order.total_amount}</td>
            <td class="px-6 py-4 whitespace-nowrap">
                <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                    ${order.status || 'Pending'}
                </span>
            </td>
        </tr>
    `).join('');
}

// Product Management
async function loadProducts() {
    console.log('Loading products...');
    try {
        const response = await fetch('/api/admin/products');
        console.log('Response status:', response.status);
        const products = await response.json();
        console.log('Products loaded:', products);
        displayProducts(products);
    } catch (error) {
        console.error('Error loading products:', error);
        // Fallback to sample data if API fails
        products = getSampleProducts();
        console.log('Using fallback products:', products);
        displayProducts(products);
    }
}

function displayProducts(productsToShow) {
    const tbody = document.getElementById('productsTable');
    tbody.innerHTML = productsToShow.map(product => `
        <tr>
            <td class="px-6 py-4 whitespace-nowrap">
                <img src="${product.image || 'https://picsum.photos/seed/' + product.id + '/50/50.jpg'}" alt="${product.name}" class="h-12 w-12 rounded-lg object-cover">
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
                <div class="text-sm font-medium text-gray-900">${product.name}</div>
                <div class="text-sm text-gray-500">${product.brand || 'No brand'}</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${product.category}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">₹${product.price}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${product.stock}</td>
            <td class="px-6 py-4 whitespace-nowrap">
                <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusClass(product.status)}">
                    ${product.status || 'active'}
                </span>
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                <button onclick="editProduct('${product.id}')" class="text-indigo-600 hover:text-indigo-900 mr-3">
                    <i class="fas fa-edit"></i>
                </button>
                <button onclick="deleteProduct('${product.id}')" class="text-red-600 hover:text-red-900">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function getStatusClass(status) {
    switch (status) {
        case 'active': return 'bg-green-100 text-green-800';
        case 'inactive': return 'bg-gray-100 text-gray-800';
        case 'out_of_stock': return 'bg-red-100 text-red-800';
        default: return 'bg-green-100 text-green-800';
    }
}

function filterProducts() {
    const searchTerm = document.getElementById('productSearch').value.toLowerCase();
    const categoryFilter = document.getElementById('categoryFilter').value;

    const filtered = products.filter(product => {
        const matchesSearch = product.name.toLowerCase().includes(searchTerm) || 
                             (product.brand && product.brand.toLowerCase().includes(searchTerm));
        const matchesCategory = !categoryFilter || product.category === categoryFilter;
        return matchesSearch && matchesCategory;
    });

    displayProducts(filtered);
}

// Product Modal
function openProductModal(productId = null) {
    currentEditId = productId;
    const modal = document.getElementById('productModal');
    const form = document.getElementById('productForm');
    const title = document.getElementById('modalTitle');
    const imagePreview = document.getElementById('imagePreview');

    if (productId) {
        const product = products.find(p => p.id === productId);
        if (product) {
            title.textContent = 'Edit Product';
            document.getElementById('productName').value = product.name;
            document.getElementById('productCategory').value = product.category;
            document.getElementById('productPrice').value = product.price;
            document.getElementById('productStock').value = product.stock;
            document.getElementById('productDescription').value = product.description || '';
            document.getElementById('productBrand').value = product.brand || '';
            document.getElementById('productStatus').value = product.status || 'active';
            
            // Show existing image if available
            if (product.image) {
                imagePreview.innerHTML = `<img src="${product.image}" alt="Current image" class="h-32 w-32 object-cover rounded-lg mx-auto">`;
            } else {
                imagePreview.innerHTML = '<i class="fas fa-cloud-upload-alt text-4xl text-gray-400"></i>';
            }
        }
    } else {
        title.textContent = 'Add New Product';
        form.reset();
        imagePreview.innerHTML = '<i class="fas fa-cloud-upload-alt text-4xl text-gray-400"></i>';
    }

    modal.classList.remove('hidden');
}

function closeProductModal() {
    document.getElementById('productModal').classList.add('hidden');
    document.getElementById('productForm').reset();
    currentEditId = null;
}

function editProduct(productId) {
    openProductModal(productId);
}

async function saveProduct() {
    const fileInput = document.getElementById('productImage');
    let imageUrl = '';
    
    // Handle file upload if image is selected
    if (fileInput.files && fileInput.files[0]) {
        const formData = new FormData();
        formData.append('image', fileInput.files[0]);
        
        try {
            const uploadResponse = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            const uploadResult = await uploadResponse.json();
            imageUrl = uploadResult.url;
        } catch (error) {
            console.error('Error uploading image:', error);
            alert('Error uploading image. Please try again.');
            return;
        }
    }
    
    const productData = {
        name: document.getElementById('productName').value,
        category: document.getElementById('productCategory').value,
        price: parseFloat(document.getElementById('productPrice').value),
        stock: parseInt(document.getElementById('productStock').value),
        description: document.getElementById('productDescription').value,
        image: imageUrl,
        brand: document.getElementById('productBrand').value,
        status: document.getElementById('productStatus').value
    };

    try {
        console.log('Saving product:', productData);
        
        if (currentEditId) {
            // Update existing product
            console.log('Updating product:', currentEditId);
            const response = await fetch(`/api/admin/products/${currentEditId}`, {
                method: 'PUT',
                headers: { 
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(productData)
            });
            console.log('Update response status:', response.status);
            const result = await response.json();
            console.log('Update result:', result);
        } else {
            // Add new product
            console.log('Creating new product');
            const response = await fetch('/api/admin/products', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(productData)
            });
            console.log('Create response status:', response.status);
            const result = await response.json();
            console.log('Create result:', result);
            
            if (!response.ok) {
                throw new Error(result.error || 'Failed to create product');
            }
        }

        closeProductModal();
        console.log('Refreshing products...');
        await loadProducts();
        await loadDashboardData();
        
        // Show success message
        alert('Product saved successfully!');
        
        // Trigger frontend refresh
        setTimeout(() => {
            console.log('Triggering frontend refresh...');
            if (window.refreshFrontend) {
                window.refreshFrontend();
            }
        }, 1000);
    } catch (error) {
        console.error('Error saving product:', error);
        alert('Error saving product: ' + error.message);
    }
}

async function deleteProduct(productId) {
    if (confirm('Are you sure you want to delete this product?')) {
        try {
            await fetch(`/api/admin/products/${productId}`, {
                method: 'DELETE'
            });
            loadProducts();
            loadDashboardData();
        } catch (error) {
            console.error('Error deleting product:', error);
            // Fallback: remove from local data
            products = products.filter(p => p.id !== productId);
            displayProducts(products);
        }
    }
}

// Sample data for fallback
function getSampleProducts() {
    return [
        {
            id: '1',
            name: 'Air Jordan 1 Retro',
            category: 'sneakers',
            price: 170,
            stock: 25,
            status: 'active',
            brand: 'Nike',
            description: 'Classic basketball sneakers',
            image: 'https://picsum.photos/seed/jordan1/200/200.jpg'
        },
        {
            id: '2',
            name: 'Rolex Submariner',
            category: 'watches',
            price: 8500,
            stock: 5,
            status: 'active',
            brand: 'Rolex',
            description: 'Luxury diving watch',
            image: 'https://picsum.photos/seed/rolex/200/200.jpg'
        },
        {
            id: '3',
            name: 'Louis Vuitton Backpack',
            category: 'bags',
            price: 1200,
            stock: 15,
            status: 'active',
            brand: 'Louis Vuitton',
            description: 'Designer leather backpack',
            image: 'https://picsum.photos/seed/lvbag/200/200.jpg'
        }
    ];
}
