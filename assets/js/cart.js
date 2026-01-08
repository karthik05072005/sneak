// Cart Logic
const CART_KEY = 'user_cart';

// Get Cart from Storage
function getCart() {
    const cart = localStorage.getItem(CART_KEY);
    return cart ? JSON.parse(cart) : [];
}

// Save Cart to Storage
function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartIcon();
}

// Add to Cart
function addToCart(product) {
    let cart = getCart();

    // Check if item already exists (same ID and Size)
    const existingItemIndex = cart.findIndex(item => item.id === product.id && item.size === product.size);

    if (existingItemIndex > -1) {
        cart[existingItemIndex].quantity += (product.quantity || 1);
    } else {
        cart.push({ ...product, quantity: (product.quantity || 1) });
    }

    saveCart(cart);

    // Optional: Show toast/feedback
    showToast(`Added ${product.name} to bag`);
}

// Remove from Cart
function removeFromCart(id, size) {
    let cart = getCart();
    cart = cart.filter(item => !(item.id == id && item.size == size));
    saveCart(cart);
    renderCartPage(); // Re-render if on cart page
}

// Update Quantity
function updateQuantity(id, size, change) {
    let cart = getCart();
    const itemIndex = cart.findIndex(item => item.id == id && item.size == size);

    if (itemIndex > -1) {
        cart[itemIndex].quantity += change;
        if (cart[itemIndex].quantity <= 0) {
            cart.splice(itemIndex, 1);
        }
    }

    saveCart(cart);
    renderCartPage();
}

// Update Cart Icon Badge
function updateCartIcon() {
    const cart = getCart();
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

    // Find badge elements across the site (might have multiple or just one by ID)
    const badge = document.getElementById('cart-count');
    if (badge) {
        badge.textContent = totalItems;
        badge.classList.toggle('hidden', totalItems === 0);
    }
}

// Render Cart Page (Specific to pages/cart/index.html)
function renderCartPage() {
    const cartContainer = document.getElementById('cart-items-container');
    const emptyState = document.getElementById('empty-cart-state');
    const fullState = document.getElementById('full-cart-state');
    const subtotalEl = document.getElementById('cart-subtotal');
    const totalEl = document.getElementById('cart-total');

    if (!cartContainer) return; // Not on cart page

    const cart = getCart();

    if (cart.length === 0) {
        if (fullState) fullState.classList.add('hidden');
        if (emptyState) emptyState.classList.remove('hidden');
    } else {
        if (fullState) fullState.classList.remove('hidden');
        if (emptyState) emptyState.classList.add('hidden');

        // Render Table Rows
        cartContainer.innerHTML = cart.map(item => `
            <div class="grid grid-cols-12 gap-4 items-center py-6 border-b border-gray-100">
                <!-- Product Image & Info (Col 6) -->
                <div class="col-span-6 flex gap-4">
                    <div class="w-24 h-24 bg-gray-50 overflow-hidden rounded-md flex-shrink-0">
                        <img src="${item.image}" alt="${item.name}" class="w-full h-full object-cover">
                    </div>
                    <div>
                        <h3 class="font-bold text-gray-900 uppercase tracking-wide text-sm mb-1">${item.name}</h3>
                        <p class="text-gray-500 text-xs mb-1">Rs. ${item.price.toLocaleString()}</p>
                        <p class="text-gray-500 text-xs">Size: ${item.size}</p>
                    </div>
                </div>

                <!-- Quantity (Col 3) -->
                <div class="col-span-3 flex items-center">
                    <div class="flex items-center border border-gray-300 rounded-sm">
                        <button onclick="updateQuantity(${item.id}, '${item.size}', -1)" class="px-3 py-1 hover:bg-gray-100 text-gray-600">-</button>
                        <span class="px-3 py-1 text-sm font-medium w-8 text-center">${item.quantity}</span>
                        <button onclick="updateQuantity(${item.id}, '${item.size}', 1)" class="px-3 py-1 hover:bg-gray-100 text-gray-600">+</button>
                    </div>
                </div>

                <!-- Total & Remove (Col 3) -->
                <div class="col-span-3 flex items-center justify-between">
                    <span class="font-bold text-sm">Rs. ${(item.price * item.quantity).toLocaleString()}</span>
                    <button onclick="removeFromCart(${item.id}, '${item.size}')" class="text-gray-400 hover:text-red-500 transition-colors">
                        <span class="material-symbols-outlined text-sm">delete</span>
                    </button>
                </div>
            </div>
        `).join('');

        // Calculate Totals
        const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        if (subtotalEl) subtotalEl.textContent = `Rs. ${total.toLocaleString()}`;
        if (totalEl) totalEl.textContent = `Rs. ${total.toLocaleString()}`;
    }
}

// Toast Notification
function showToast(message) {
    // Create toast element
    const toast = document.createElement('div');
    toast.className = 'fixed bottom-5 right-5 bg-gray-900 text-white px-6 py-3 rounded-lg shadow-lg transform translate-y-10 opacity-0 transition-all duration-300 z-50 flex items-center gap-3';
    toast.innerHTML = `
        <span class="material-symbols-outlined text-green-400">check_circle</span>
        <span class="font-medium text-sm">${message}</span>
    `;
    document.body.appendChild(toast);

    // Animate in
    setTimeout(() => {
        toast.classList.remove('translate-y-10', 'opacity-0');
    }, 10);

    // Animate out
    setTimeout(() => {
        toast.classList.add('translate-y-10', 'opacity-0');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Simulate Checkout
function checkout() {
    alert("Proceeding to Checkout... (Simulation)");
    // Here you would redirect to a real checkout gateway
}

// Init
document.addEventListener('DOMContentLoaded', () => {
    updateCartIcon();
    renderCartPage();
});
