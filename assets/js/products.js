const products = [
    {
        id: 1,
        name: "AIRFORCE 1 KIDS",
        category: "Sneakers",
        price: 1700.00,
        originalPrice: 4365.00,
        discount: 61,
        image: "../../assets/main_page/featured_product_1.png",
        hoverImage: "../../assets/main_page/featured_product_1.png",
        sale: true,
        sizes: ["4c", "5c", "6c", "7c", "8c", "9c", "10c"],
        description: "The Spizike takes elements of five classic Jordans, combines them and gives you one iconic sneaker. It's an homage to Spike Lee formally introducing Hollywood and hoops in a culture moment. Your little one gets a great-looking pair of kicks with some history. What more can you ask for?"
    },
    {
        id: 2,
        name: "Nike SB Heritage Vulc- Blue",
        category: "Sneakers",
        price: 2999.00,
        originalPrice: 5495.00,
        discount: 45,
        image: "../../assets/main_page/featured_product_2.png",
        hoverImage: "../../assets/main_page/featured_product_2.png",
        sale: true
    },
    {
        id: 3,
        name: "Jordan Spizike kids",
        category: "Sneakers",
        price: 1700.00,
        originalPrice: 4365.00,
        discount: 61,
        image: "../../assets/main_page/featured_product_3.png",
        hoverImage: "../../assets/main_page/featured_product_3.png",
        sale: true
    },
    {
        id: 4,
        name: "Nike Dunk Low- Mineral Teal",
        category: "Sneakers",
        price: 6500.00,
        originalPrice: 8695.00,
        discount: 25,
        image: "../../assets/main_page/featured_product_4.png",
        hoverImage: "../../assets/main_page/featured_product_4.png",
        sale: true
    },
    {
        id: 5,
        name: "Nike Court Vision- leopard print (Women)",
        category: "Sneakers",
        price: 3499.00,
        originalPrice: 8495.00,
        discount: 58,
        image: "../../assets/main_page/featured_product_5.jpg",
        hoverImage: "../../assets/main_page/featured_product_5.jpg",
        sale: true
    },
    {
        id: 6,
        name: "NIKE COURT ROYALE- Black",
        category: "Sneakers",
        price: 1999.00,
        originalPrice: 3995.00,
        discount: 49,
        image: "https://images.unsplash.com/photo-1543508282-6319a3e2621f?q=80&w=800&auto=format&fit=crop",
        hoverImage: "https://images.unsplash.com/photo-1543508282-6319a3e2621f?q=80&w=800&auto=format&fit=crop",
        sale: true
    },
    {
        id: 7,
        name: "Adidas Samba OG - Italy",
        category: "Sneakers",
        price: 6999.00,
        originalPrice: 11000.00,
        discount: 36,
        image: "https://images.unsplash.com/photo-1587563871167-1ee9c731aef4?q=80&w=800&auto=format&fit=crop",
        hoverImage: "../../assets/adidas_samba_hover.png",
        sale: true
    },
    {
        id: 8,
        name: "Adidas Samba OG - Beige, Black",
        category: "Sneakers",
        price: 7500.00,
        originalPrice: 11000.00,
        discount: 31,
        image: "https://images.unsplash.com/photo-1518002171953-a080ee802e12?q=80&w=800&auto=format&fit=crop",
        hoverImage: "https://images.unsplash.com/photo-1518002171953-a080ee802e12?q=80&w=800&auto=format&fit=crop",
        sale: true
    },
    {
        id: 9,
        name: "Puma Speedcat OG - Sparco Blue",
        category: "Sneakers",
        price: 8999.00,
        originalPrice: 12999.00,
        discount: 30,
        image: "https://images.unsplash.com/photo-1608231387042-66d1773070a5?q=80&w=800&auto=format&fit=crop",
        hoverImage: "../../assets/puma_speedcat_hover.png",
        sale: true
    }
];

// Use actual products directly
const allProducts = [...products];

console.log(`Loaded ${allProducts.length} products.`);

// Global state
let currentPage = 1;
const itemsPerPage = 16;

function renderProducts(page = 1) {
    const grid = document.getElementById('product-grid');
    const countLabel = document.getElementById('product-count');
    const pageTitle = document.querySelector('h1'); // Assuming h1 is the title

    if (!grid) return;

    // Check for search param
    const params = new URLSearchParams(window.location.search);
    const searchQuery = params.get('q');
    let filteredProducts = [];

    if (searchQuery) {
        // Search Mode
        const query = searchQuery.toLowerCase();
        filteredProducts = allProducts.filter(p =>
            p.name.toLowerCase().includes(query) ||
            p.category.toLowerCase().includes(query) ||
            (p.description && p.description.toLowerCase().includes(query))
        );

        if (pageTitle) pageTitle.textContent = `Search: "${searchQuery}"`;

        // If no results, show recommended/related items (Basic recommended logic: just show all or top 4 sales)
        if (filteredProducts.length === 0) {
            grid.innerHTML = `
                <div class="col-span-full text-center py-10">
                    <h3 class="text-xl font-bold mb-4">No products found for "${searchQuery}"</h3>
                    <p class="text-gray-500">Try checking your spelling or use different keywords. Here are some popular items instead:</p>
                </div>
            `;
            // Fallback to top 4 popular/sale items or just 4 items
            filteredProducts = allProducts.filter(p => p.sale).slice(0, 4);
        }

    } else {
        // Normal Category Mode (Default to Sneakers for now as per previous logic)
        // In a real app we'd check the page URL or a data attribute to know which category we are on.
        // For now, if we are in 'pages/sneakers', we filter Sneakers.
        // Check path matching for various categories
        const path = window.location.pathname;
        if (path.includes('pages/luxury')) {
            filteredProducts = allProducts.filter(p => p.category === 'Luxury');
        } else if (path.includes('pages/watches')) {
            filteredProducts = allProducts.filter(p => p.category === 'Watches');
        } else if (path.includes('pages/bags')) {
            filteredProducts = allProducts.filter(p => p.category === 'Bags');
        } else if (path.includes('pages/perfumes')) {
            filteredProducts = allProducts.filter(p => p.category === 'Perfumes');
        } else if (path.includes('pages/slides')) {
            filteredProducts = allProducts.filter(p => p.category === 'Slides');
        } else if (path.includes('pages/sneaker_care')) {
            filteredProducts = allProducts.filter(p => p.category === 'Sneaker Care');
        } else {
            // Default to Sneakers
            filteredProducts = allProducts.filter(p => p.category === 'Sneakers');
        }
    }

    // Update count label
    if (countLabel) {
        countLabel.textContent = `${filteredProducts.length} products`;
    }

    // Calculate pagination logic
    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
    const start = (page - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const itemsToDisplay = filteredProducts.slice(start, end);

    // If we already rendered the "No found" message, we append the grid below it, or if it was a search result, we just render.
    // Actually, if we had 0 results, we set grid.innerHTML above. We should append the fallback products to it.

    // If it was a search with 0 results, we want to append the recommended products to the grid *after* the message.
    // But map() below replaces innerHTML. Let's separate the logic.

    let gridContent = '';

    if (searchQuery && allProducts.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase())).length === 0) {
        // We are in fallback mode, message is already in grid OR we need to add it.
        gridContent += `
            <div class="col-span-full text-center py-10">
                <h3 class="text-xl font-bold mb-4">No products found for "${searchQuery}"</h3>
                <p class="text-gray-500 mb-8">Try checking your spelling or use different keywords. Here are some popular items instead:</p>
            </div>
        `;
    }

    gridContent += itemsToDisplay.map(product => {
        // Construct dynamic path based on category
        // Assuming category 'Sneakers' maps to folder 'sneakers', etc.
        const categorySlug = product.category.toLowerCase().replace(/ /g, '_');
        const productLink = `../${categorySlug}/product/?id=${product.id}`;

        return `
        <a href="${productLink}" class="group block cursor-pointer">
            <div class="relative aspect-square bg-[#F5F5F7] mb-3 overflow-hidden">
                ${product.sale ? `<span class="absolute bottom-3 left-3 bg-white text-xs font-bold px-3 py-1 rounded-full shadow-sm z-10">Sale -${product.discount}%</span>` : ''}
                <img src="${product.image}" alt="${product.name}" class="w-full h-full object-cover object-center transition-opacity duration-300 group-hover:opacity-0">
                <img src="${product.hoverImage}" alt="${product.name} Hover" class="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-300 opacity-0 group-hover:opacity-100">
            </div>
            <h3 class="text-sm font-bold text-gray-900 dark:text-white text-center mb-1 uppercase tracking-wide">${product.name}</h3>
            <div class="flex justify-center items-center gap-2 text-sm">
                <span class="text-red-500 line-through">Rs. ${product.originalPrice.toFixed(2)}</span>
                <span class="text-gray-900 dark:text-gray-100 font-bold">Rs. ${product.price.toFixed(2)}</span>
            </div>
        </a>
        `;
    }).join('');

    grid.innerHTML = gridContent;

    renderPagination(totalPages, page);
}

function renderPagination(totalPages, currentPage) {
    const container = document.getElementById('pagination-container');
    if (!container) return;

    let html = '';

    // Prev Button
    html += `
        <button onclick="changePage(${currentPage - 1})" ${currentPage === 1 ? 'disabled class="opacity-50 cursor-not-allowed"' : ''} class="w-10 h-10 flex items-center justify-center rounded-full border border-gray-300 text-gray-500 hover:border-gray-900 hover:text-gray-900 dark:border-gray-700 dark:text-gray-400 dark:hover:border-white dark:hover:text-white transition-colors">
            <span class="material-symbols-outlined text-sm">chevron_left</span>
        </button>
    `;

    // Page Numbers
    for (let i = 1; i <= totalPages; i++) {
        if (i === currentPage) {
            html += `<button class="w-10 h-10 flex items-center justify-center rounded-full bg-gray-900 text-white font-bold text-sm dark:bg-white dark:text-black">${i}</button>`;
        } else {
            html += `<button onclick="changePage(${i})" class="w-10 h-10 flex items-center justify-center rounded-full border border-gray-300 text-gray-500 hover:border-gray-900 hover:text-gray-900 dark:border-gray-700 dark:text-gray-400 dark:hover:border-white dark:hover:text-white transition-colors font-bold text-sm">${i}</button>`;
        }
    }

    // Next Button
    html += `
        <button onclick="changePage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled class="opacity-50 cursor-not-allowed"' : ''} class="w-10 h-10 flex items-center justify-center rounded-full border border-gray-300 text-gray-500 hover:border-gray-900 hover:text-gray-900 dark:border-gray-700 dark:text-gray-400 dark:hover:border-white dark:hover:text-white transition-colors">
            <span class="material-symbols-outlined text-sm">chevron_right</span>
        </button>
    `;

    container.innerHTML = html;
}

function changePage(newPage) {
    // We rely on renderProducts to handle bounds or passed correctly by buttons
    // But to be safe we can just update and render. pagination buttons logic prevents out of bounds.
    currentPage = newPage;
    renderProducts(currentPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Initial Render
document.addEventListener('DOMContentLoaded', () => {
    // Check if we are on a page that needs product rendering
    if (document.getElementById('product-grid')) {
        renderProducts(currentPage);
    }
});
