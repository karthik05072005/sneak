// Dynamic Product Loading for Frontend
let allProducts = [];

// Load products from API
async function loadProducts() {
    try {
        const response = await fetch('/api/products?' + new Date().getTime()); // Cache busting
        const products = await response.json();
        allProducts = products;
        console.log('Products loaded from API:', products);
        return products;
    } catch (error) {
        console.error('Error loading products:', error);
        return [];
    }
}

// Force refresh products every 30 seconds
setInterval(async () => {
    console.log('Auto-refreshing products...');
    allProducts = await loadProducts();
    
    // Re-render based on current page
    if (window.location.pathname === '/' || window.location.pathname === '/code.html') {
        renderHomepageProducts();
    }
    
    const pathParts = window.location.pathname.split('/');
    if (pathParts.length >= 3 && pathParts[1] === 'pages') {
        const category = pathParts[2];
        renderCategoryPage(category);
    }
}, 30000); // Refresh every 30 seconds

// Get products by category
function getProductsByCategory(category) {
    return allProducts.filter(product => product.category === category);
}

// Get product by ID
function getProductById(id) {
    return allProducts.find(product => product.id === id);
}

// Render products on homepage
function renderHomepageProducts() {
    console.log('Rendering homepage products...');
    loadProducts().then(products => {
        console.log('Loaded products:', products.length); // Debug log
        // Get featured products (first 8 products)
        const featuredProducts = products.slice(0, 8);
        
        // Update the product grid in code.html - try multiple selectors
        const productGrid = document.querySelector('.grid.grid-cols-2.md\\:grid-cols-4');
        if (productGrid) {
            productGrid.innerHTML = featuredProducts.map(product => createProductCard(product)).join('');
            console.log('Products rendered on homepage'); // Debug log
        } else {
            console.log('Product grid not found, trying alternative selectors...'); // Debug log
            // Try alternative selectors
            const altGrid1 = document.querySelector('#shop .grid');
            const altGrid2 = document.querySelector('.grid');
            const altGrid3 = document.querySelector('[class*="grid"]');
            
            if (altGrid1) {
                altGrid1.innerHTML = featuredProducts.map(product => createProductCard(product)).join('');
                console.log('Products rendered using alternative selector 1');
            } else if (altGrid2) {
                altGrid2.innerHTML = featuredProducts.map(product => createProductCard(product)).join('');
                console.log('Products rendered using alternative selector 2');
            } else if (altGrid3) {
                altGrid3.innerHTML = featuredProducts.map(product => createProductCard(product)).join('');
                console.log('Products rendered using alternative selector 3');
            } else {
                console.error('Could not find any product grid element');
            }
        }
    });
}

// Create product card HTML
function createProductCard(product) {
    const imageUrl = product.image || `https://picsum.photos/seed/${product.id}/300/300.jpg`;
    const productUrl = `/pages/product/?id=${product.id}`;
    
    return `
        <a href="${productUrl}" class="group block">
            <div class="relative aspect-square bg-[#F5F5F7] mb-3 overflow-hidden">
                <span class="absolute bottom-3 left-3 bg-white text-xs font-bold px-3 py-1 rounded-full shadow-sm z-10">
                    ${product.stock > 0 ? 'In Stock' : 'Out of Stock'}
                </span>
                <img src="${imageUrl}" alt="${product.name}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300">
            </div>
            <h3 class="font-bold text-sm mb-1 group-hover:text-indigo-600 transition-colors">${product.name}</h3>
            <p class="text-xs text-gray-600 mb-2">${product.brand || ''}</p>
            <div class="flex items-center justify-between">
                <span class="font-bold text-sm">₹${product.price}</span>
                <button class="bg-black text-white px-3 py-1 rounded-full text-xs hover:bg-gray-800 transition-colors">
                    Add to Cart
                </button>
            </div>
        </a>
    `;
}

// Render category pages
function renderCategoryPage(category) {
    console.log('Rendering category page:', category);
    loadProducts().then(products => {
        const categoryProducts = getProductsByCategory(category);
        console.log('Found', categoryProducts.length, 'products for category:', category);
        
        // Try multiple selectors for category pages
        let productGrid = document.querySelector('#product-grid');
        if (!productGrid) {
            productGrid = document.querySelector('.grid.grid-cols-2.md\\:grid-cols-4');
        }
        if (!productGrid) {
            productGrid = document.querySelector('.grid');
        }
        
        if (productGrid && categoryProducts.length > 0) {
            productGrid.innerHTML = categoryProducts.map(product => createProductCard(product)).join('');
            console.log('Category products rendered successfully');
        } else if (categoryProducts.length === 0) {
            console.log('No products found for category:', category);
            if (productGrid) {
                productGrid.innerHTML = '<div class="col-span-full text-center py-8">No products found in this category.</div>';
            }
        } else {
            console.error('Could not find product grid element');
        }
    });
}

// Render product detail page
function renderProductDetail() {
    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');
    
    if (productId) {
        loadProducts().then(products => {
            const product = getProductById(productId);
            if (product) {
                updateProductDetailPage(product);
            }
        });
    }
}

// Update product detail page with product data
function updateProductDetailPage(product) {
    // Update product name
    const productNameElement = document.querySelector('h1, .product-name');
    if (productNameElement) {
        productNameElement.textContent = product.name;
    }
    
    // Update product price
    const priceElements = document.querySelectorAll('.price, .product-price');
    priceElements.forEach(element => {
        element.textContent = `₹${product.price}`;
    });
    
    // Update product description
    const descriptionElement = document.querySelector('.product-description, .description');
    if (descriptionElement) {
        descriptionElement.textContent = product.description || 'No description available.';
    }
    
    // Update product image
    const imageElements = document.querySelectorAll('.product-image, img[alt*="product"]');
    imageElements.forEach(element => {
        element.src = product.image || `https://picsum.photos/seed/${product.id}/600/600.jpg`;
        element.alt = product.name;
    });
    
    // Update brand
    const brandElement = document.querySelector('.brand, .product-brand');
    if (brandElement) {
        brandElement.textContent = product.brand || '';
    }
    
    // Update stock status
    const stockElements = document.querySelectorAll('.stock, .stock-status');
    stockElements.forEach(element => {
        if (product.stock > 0) {
            element.textContent = `In Stock (${product.stock} available)`;
            element.className = 'stock text-green-600 font-semibold';
        } else {
            element.textContent = 'Out of Stock';
            element.className = 'stock text-red-600 font-semibold';
        }
    });
}

// Initialize dynamic loading when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    console.log('Products.js initialized'); // Debug log
    
    // Always try to load products first
    loadProducts().then(products => {
        console.log('Products loaded on initialization:', products.length); // Debug log
        
        // Check if we're on the homepage
        if (window.location.pathname === '/' || window.location.pathname === '/code.html') {
            console.log('On homepage, rendering products'); // Debug log
            renderHomepageProducts();
        }
        
        // Check if we're on a category page
        const pathParts = window.location.pathname.split('/');
        if (pathParts.length >= 3 && pathParts[1] === 'pages') {
            const category = pathParts[2];
            console.log('On category page:', category); // Debug log
            renderCategoryPage(category);
        }
        
        // Check if we're on a product detail page
        if (window.location.pathname.includes('/pages/product/') || window.location.pathname.includes('/pages/')) {
            console.log('On product detail page'); // Debug log
            renderProductDetail();
        }
    });
});

// Also initialize immediately in case DOMContentLoaded already fired
if (document.readyState === 'loading') {
    // DOM is still loading
    document.addEventListener('DOMContentLoaded', function() {
        console.log('Products.js initialized (late)'); // Debug log
        renderHomepageProducts();
    });
} else {
    // DOM is already loaded
    console.log('Products.js initialized (immediate)'); // Debug log
    renderHomepageProducts();
}

// Also add a function to manually refresh products
function refreshProducts() {
    allProducts = []; // Clear cache
    loadProducts().then(products => {
        console.log('Products refreshed:', products.length);
        
        // Re-render based on current page
        if (window.location.pathname === '/' || window.location.pathname === '/code.html') {
            renderHomepageProducts();
        }
        
        const pathParts = window.location.pathname.split('/');
        if (pathParts.length >= 3 && pathParts[1] === 'pages') {
            const category = pathParts[2];
            renderCategoryPage(category);
        }
    });
}

// Export functions for use in other scripts
window.ProductLoader = {
    loadProducts,
    getProductsByCategory,
    getProductById,
    renderHomepageProducts,
    renderCategoryPage,
    renderProductDetail,
    refreshProducts
};

// Add manual refresh button to page
document.addEventListener('DOMContentLoaded', function() {
    // Create refresh button
    const refreshButton = document.createElement('button');
    refreshButton.innerHTML = '<i class="fas fa-sync-alt mr-2"></i>Refresh Products';
    refreshButton.className = 'fixed bottom-4 right-4 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg z-50 hover:bg-blue-700 transition-colors';
    refreshButton.onclick = () => {
        console.log('Manual refresh triggered...');
        refreshProducts();
    };
    document.body.appendChild(refreshButton);
});
