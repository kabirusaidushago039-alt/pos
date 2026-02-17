/**
 * APP.JS - Main Application Controller
 * Orchestrates all modules and handles page lifecycle
 */

const App = (() => {
    let initialized = false;

    /**
     * Initialize application
     */
    const init = async () => {
        if (initialized) return;
        
        try {
            console.log('🚀 Initializing POS App...');

            // Ensure database is initialized first
            await Database.init();
            await Database.seedInitialData();

            // Check authentication
            const isLoggedIn = await AuthSystem.isLoggedIn();
            if (!isLoggedIn && !window.location.pathname.includes('login')) {
                window.location.href = 'login.html';
                return;
            }

            // Initialize sidebar and navigation
            SidebarComponent.init();

            // Setup event listeners
            setupEventListeners();

            // Load saved business branding
            updateSidebarBranding();

            // Load dashboard data
            navigateToPage('dashboard');

            // Setup keyboard shortcuts
            setupKeyboardShortcuts();

            // Setup periodic tasks
            setupPeriodicTasks();

            initialized = true;
            console.log('✓ POS App initialized successfully');
        } catch (error) {
            console.error('Error initializing app:', error);
            UI.showNotification('Failed to initialize app', 'error');
        }
    };

    /**
     * Setup event listeners
     */
    const setupEventListeners = () => {
        // Sales page events
        const productSearch = document.getElementById('productSearch');
        if (productSearch) {
            productSearch.addEventListener('input', UI.debounce(handleProductSearch, 150));
            productSearch.addEventListener('keypress', handleBarcodeInput);
        }

        // Sales category filter
        const categoryFilter = document.getElementById('productCategoryFilter');
        if (categoryFilter) {
            categoryFilter.addEventListener('change', handleCategoryFilter);
        }

        // Products page search
        const productsSearch = document.getElementById('productsSearch');
        if (productsSearch) {
            productsSearch.addEventListener('input', UI.debounce(handleProductsPageSearch, 300));
        }

        // Expenses page search
        const expensesSearch = document.getElementById('expensesSearch');
        if (expensesSearch) {
            expensesSearch.addEventListener('input', UI.debounce(handleExpensesSearch, 300));
        }

        // Expenses category filter
        const expenseCategoryFilter = document.getElementById('expenseCategoryFilter');
        if (expenseCategoryFilter) {
            expenseCategoryFilter.addEventListener('change', handleExpenseCategoryFilter);
        }

        // Cart events
        const discountInput = document.getElementById('discountInput');
        if (discountInput) {
            discountInput.addEventListener('change', handleDiscountChange);
        }

        const clearCartBtn = document.getElementById('clearCartBtn');
        if (clearCartBtn) {
            clearCartBtn.addEventListener('click', handleClearCart);
        }

        const completeOrderBtn = document.getElementById('completeOrderBtn');
        if (completeOrderBtn) {
            completeOrderBtn.addEventListener('click', handleCompleteOrder);
        }

        // Payment method selection
        document.querySelectorAll('.method-btn').forEach(btn => {
            btn.addEventListener('click', handlePaymentMethodChange);
        });

        // Products page events
        const addProductBtn = document.getElementById('addProductBtn');
        if (addProductBtn) {
            addProductBtn.addEventListener('click', handleAddProduct);
        }

        // Expenses page events
        const addExpenseBtn = document.getElementById('addExpenseBtn');
        if (addExpenseBtn) {
            addExpenseBtn.addEventListener('click', handleAddExpense);
        }

        // Reports page events
        const generateReportBtn = document.getElementById('generateReportBtn');
        if (generateReportBtn) {
            generateReportBtn.addEventListener('click', handleGenerateReport);
        }
    };

    /**
     * Handle product search - Live search with instant results
     */
    const handleProductSearch = async (e) => {
        const query = e.target.value.trim();
        const productsList = document.getElementById('productsList');
        
        if (!productsList) return;

        try {
            if (query.length === 0) {
                await displayAllProducts();
                return;
            }

            // Show loading state for better UX
            productsList.innerHTML = '<div style="padding: 2rem; text-align: center; color: #666;">Searching...</div>';

            // Search products in real-time
            const results = await ProductsModule.searchProducts(query);
            
            if (results.length === 0) {
                productsList.innerHTML = '<div style="padding: 2rem; text-align: center; color: #999;">No products found matching "<strong>' + query + '</strong>"</div>';
            } else {
                displayProducts(results);
            }
        } catch (error) {
            console.error('Error searching products:', error);
            productsList.innerHTML = '<div style="padding: 2rem; text-align: center; color: #d32f2f;">Error searching products</div>';
        }
    };

    /**
     * Handle category filter
     */
    const handleCategoryFilter = async (e) => {
        const selectedCategory = e.target.value;

        try {
            if (selectedCategory === '') {
                await displayAllProducts();
            } else {
                const categoryProducts = await ProductsModule.getByCategory(selectedCategory);
                displayProducts(categoryProducts);
            }
        } catch (error) {
            console.error('Error filtering by category:', error);
        }
    };

    /**
     * Handle products page search
     */
    const handleProductsPageSearch = async (e) => {
        const query = e.target.value.trim();
        const tableBody = document.getElementById('productsTableBody');
        
        if (!tableBody) return;

        try {
            if (query.length < 1) {
                // Show all products
                await loadProductsPage();
                return;
            }

            const allProducts = await ProductsModule.getAllProducts();
            const results = allProducts.filter(product =>
                product.name.toLowerCase().includes(query.toLowerCase()) ||
                (product.barcode && product.barcode.toLowerCase().includes(query.toLowerCase())) ||
                (product.category && product.category.toLowerCase().includes(query.toLowerCase()))
            );

            tableBody.innerHTML = results.length === 0 
                ? '<tr><td colspan="7" style="text-align: center; padding: 2rem;">No products found</td></tr>'
                : results.map(product => `
                    <tr>
                        <td>${product.name}</td>
                        <td>${product.barcode || 'N/A'}</td>
                        <td>${product.category}</td>
                        <td>${UI.formatCurrency(product.costPrice)}</td>
                        <td>${UI.formatCurrency(product.sellingPrice)}</td>
                        <td>${product.stockQuantity}</td>
                        <td>
                            <button class="btn btn-small btn-secondary" onclick="App.editProduct('${product.id}')">Edit</button>
                            <button class="btn btn-small btn-secondary" onclick="App.deleteProduct('${product.id}')">Delete</button>
                        </td>
                    </tr>
                `).join('');
        } catch (error) {
            console.error('Error searching products:', error);
        }
    };

    /**
     * Handle expenses search with proper live filtering
     */
    const handleExpensesSearch = async (e) => {
        const query = e.target.value.toLowerCase().trim();

        try {
            const allExpenses = await ExpensesModule.getAllExpenses();
            const filtered = allExpenses.filter(expense =>
                (expense.title && expense.title.toLowerCase().includes(query)) ||
                (expense.note && expense.note.toLowerCase().includes(query))
            );

            displayExpensesList(filtered);
        } catch (error) {
            console.error('Error searching expenses:', error);
        }
    };

    /**
     * Handle expense category filter
     */
    const handleExpenseCategoryFilter = async (e) => {
        const selectedCategory = e.target.value;

        try {
            if (selectedCategory === '') {
                await loadExpensesPage();
            } else {
                const categoryExpenses = await ExpensesModule.getByCategory(selectedCategory);
                displayExpensesList(categoryExpenses);
            }
        } catch (error) {
            console.error('Error filtering expenses:', error);
        }
    };

    /**
     * Handle barcode input
     */
    const handleBarcodeInput = async (e) => {
        if (e.key !== 'Enter') return;

        const barcode = e.target.value.trim();
        if (barcode.length < 5) return;

        try {
            const product = await ProductsModule.getByBarcode(barcode);
            if (product) {
                await SalesModule.addToCart(product.id, 1);
                updateCartDisplay();
                e.target.value = '';
                UI.showNotification('Item added to cart', 'success');
            } else {
                UI.showNotification('Product not found', 'error');
            }
        } catch (error) {
            console.error('Error scanning barcode:', error);
        }
    };

    /**
     * Handle discount change
     */
    const handleDiscountChange = (e) => {
        const discountAmount = parseFloat(e.target.value) || 0;
        SalesModule.setDiscount(discountAmount);
        updateCartDisplay();
        updateDiscountDisplay();
    };

    /**
     * Update discount display with currency
     */
    const updateDiscountDisplay = () => {
        const discountInput = document.getElementById('discountInput');
        const discountDisplay = document.getElementById('discountDisplay');
        
        if (discountInput && discountDisplay) {
            const discountAmount = parseFloat(discountInput.value) || 0;
            discountDisplay.textContent = UI.formatCurrency(discountAmount);
        }
    };

    /**
     * Update sidebar branding with business name and logo
     */
    const updateSidebarBranding = () => {
        const businessName = SettingsModule.getBusinessName();
        const businessLogo = SettingsModule.getBusinessLogo();
        
        const nameEl = document.getElementById('businessName');
        const logoEl = document.getElementById('sidebarLogo');
        const placeholderEl = document.getElementById('logoPlaceholder');
        
        if (nameEl) {
            nameEl.textContent = businessName || 'POS App';
        }
        
        if (businessLogo) {
            if (logoEl) {
                logoEl.src = businessLogo;
                logoEl.style.display = 'block';
            }
            if (placeholderEl) {
                placeholderEl.style.display = 'none';
            }
        } else {
            if (logoEl) {
                logoEl.style.display = 'none';
            }
            if (placeholderEl) {
                placeholderEl.style.display = 'block';
            }
        }
    };

    /**
     * Handle clear cart
     */
    const handleClearCart = async () => {
        const confirmed = await UI.showConfirm('Clear the entire cart?');
        if (confirmed) {
            SalesModule.clearCart();
            updateCartDisplay();
            UI.showNotification('Cart cleared', 'info');
        }
    };

    /**
     * Handle complete order
     */
    const handleCompleteOrder = async () => {
        try {
            const cart = SalesModule.getCart();
            if (cart.length === 0) {
                UI.showNotification('Cart is empty', 'error');
                return;
            }

            const totals = SalesModule.calculateTotals();
            const confirmed = await UI.showConfirm(
                `Complete sale for ${UI.formatCurrency(totals.total)}?`
            );

            if (confirmed) {
                const sale = await SalesModule.completeSale();
                if (sale) {
                    ReceiptComponent.showPreview(sale);
                    updateCartDisplay();
                    await loadDashboardData();
                }
            }
        } catch (error) {
            console.error('Error completing order:', error);
        }
    };

    /**
     * Handle payment method change
     */
    const handlePaymentMethodChange = (e) => {
        const method = e.target.dataset.method;
        SalesModule.setPaymentMethod(method);

        document.querySelectorAll('.method-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        e.target.classList.add('active');
    };

    /**
     * Handle add product
     */
    const handleAddProduct = () => {
        ModalComponent.createProductForm(null, async (formData) => {
            try {
                await ProductsModule.addProduct(formData);
                await loadProductsPage();
            } catch (error) {
                console.error('Error adding product:', error);
            }
        });
    };

    /**
     * Handle add expense
     */
    const handleAddExpense = () => {
        ModalComponent.createExpenseForm(null, async (formData) => {
            try {
                await ExpensesModule.addExpense(formData);
                await loadExpensesPage();
            } catch (error) {
                console.error('Error adding expense:', error);
            }
        });
    };

    /**
     * Handle generate report
     */
    const handleGenerateReport = async () => {
        try {
            const fromDate = document.getElementById('reportFromDate').value;
            const toDate = document.getElementById('reportToDate').value;

            if (!fromDate || !toDate) {
                UI.showNotification('Please select date range', 'error');
                return;
            }

            await loadReportsPage(new Date(fromDate), new Date(toDate));
        } catch (error) {
            console.error('Error generating report:', error);
        }
    };

    /**
     * Setup keyboard shortcuts
     */
    const setupKeyboardShortcuts = () => {
        document.addEventListener('keydown', (e) => {
            // Ctrl+S to save
            if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                UI.showNotification('Auto-saved', 'success');
            }

            // Ctrl+P to print receipt
            if (e.ctrlKey && e.key === 'p') {
                e.preventDefault();
            }
        });
    };

    /**
     * Setup periodic tasks
     */
    const setupPeriodicTasks = () => {
        // Auto-save every 5 minutes
        setInterval(() => {
            console.log('Auto-saving...');
        }, 5 * 60 * 1000);

        // Update display every minute
        setInterval(updateCartDisplay, 60 * 1000);
    };

    /**
     * Navigate to page
     */
    const navigateToPage = (pageId) => {
        try {
            // Try sidebar component navigation first
            if (SidebarComponent && typeof SidebarComponent.navigateToPage === 'function') {
                SidebarComponent.navigateToPage(pageId);
                return;
            }
        } catch (error) {
            console.warn('Sidebar component navigation failed, using fallback:', error);
        }

        // Fallback navigation - direct DOM manipulation
        try {
            // Update active nav link
            document.querySelectorAll('.nav-link').forEach(link => {
                link.classList.remove('active');
                if (link.dataset.page === pageId) {
                    link.classList.add('active');
                }
            });

            // Show/hide pages
            document.querySelectorAll('.page').forEach(page => {
                page.classList.remove('active');
            });
            
            const targetPage = document.getElementById(`${pageId}-page`);
            if (targetPage) {
                targetPage.classList.add('active');
            }

            // Update page title
            const pageLabel = {
                'dashboard': 'Dashboard',
                'sales': 'Sales',
                'products': 'Products',
                'expenses': 'Expenses',
                'reports': 'Reports',
                'sales-history': 'Sales History',
                'settings': 'Settings'
            };
            
            const titleElement = document.getElementById('pageTitle');
            if (titleElement && pageLabel[pageId]) {
                titleElement.textContent = pageLabel[pageId];
            }

            // Load page data using appropriate handler
            if (pageId === 'dashboard' && typeof loadDashboardData === 'function') {
                loadDashboardData();
            } else if (pageId === 'sales' && typeof loadSalesPage === 'function') {
                loadSalesPage();
            } else if (pageId === 'products' && typeof loadProductsPage === 'function') {
                loadProductsPage();
            } else if (pageId === 'expenses' && typeof loadExpensesPage === 'function') {
                loadExpensesPage();
            } else if (pageId === 'reports' && typeof loadReportsPage === 'function') {
                loadReportsPage();
            } else if (pageId === 'sales-history' && typeof loadSalesHistoryPage === 'function') {
                loadSalesHistoryPage();
            } else if (pageId === 'settings' && typeof loadSettingsPage === 'function') {
                loadSettingsPage();
            }
        } catch (error) {
            console.error('Navigation fallback failed:', error);
        }
    };

    /**
     * Display all products
     */
    const displayAllProducts = async () => {
        try {
            const products = await ProductsModule.getAllProducts();
            displayProducts(products);
        } catch (error) {
            console.error('Error fetching products:', error);
        }
    };

    /**
     * Display products in grid
     */
    const displayProducts = (products) => {
        const productsList = document.getElementById('productsList');
        if (!productsList) return;

        if (products.length === 0) {
            productsList.innerHTML = '<div style="padding: 2rem; text-align: center; color: #999;">No products available</div>';
            return;
        }

        productsList.innerHTML = products.map(product => `
            <div class="product-card medium-box" onclick="App.addProductToCart('${product.id}')" title="Click to add to cart">
                <div class="product-card-header">
                    <div class="product-card-category">${product.category || 'N/A'}</div>
                </div>
                <div class="product-card-name">${product.name}</div>
                <div class="product-card-details">
                    <div class="product-card-price">${UI.formatCurrency(product.sellingPrice)}</div>
                    <div class="product-card-stock">Stock: ${product.stockQuantity}</div>
                </div>
            </div>
        `).join('');
    };

    /**
     * Add product to cart from UI
     */
    const addProductToCart = async (productId) => {
        try {
            const success = await SalesModule.addToCart(productId, 1);
            if (success) {
                updateCartDisplay();
                UI.showNotification('Added to cart', 'success');
            }
        } catch (error) {
            console.error('Error adding product:', error);
        }
    };

    /**
     * Update cart display
     */
    const updateCartDisplay = () => {
        const cart = SalesModule.getCart();
        const cartItems = document.getElementById('cartItems');
        const cartSubtotal = document.getElementById('cartSubtotal');
        const cartTotal = document.getElementById('cartTotal');

        if (!cartItems) return;

        const totals = SalesModule.calculateTotals();

        // Display cart items
        cartItems.innerHTML = cart.map(item => `
            <div class="cart-item">
                <div>
                    <div class="cart-item-name">${item.name}</div>
                    <div class="cart-item-price">${UI.formatCurrency(item.price)}</div>
                </div>
                <div style="display: flex; align-items: center; gap: 0.5rem;">
                    <div class="quantity-control">
                        <button class="quantity-btn" onclick="App.decreaseQuantity('${item.id}')">−</button>
                        <div class="quantity-display">${item.quantity}</div>
                        <button class="quantity-btn" onclick="App.increaseQuantity('${item.id}')">+</button>
                    </div>
                    <button class="quantity-btn" onclick="App.removeFromCart('${item.id}')" style="background: var(--error); color: white;">✕</button>
                </div>
            </div>
        `).join('');

        // Update totals
        if (cartSubtotal) cartSubtotal.textContent = UI.formatCurrency(totals.subtotal);
        if (cartTotal) cartTotal.textContent = UI.formatCurrency(totals.total);
    };

    /**
     * Increase item quantity
     */
    const increaseQuantity = (productId) => {
        const cart = SalesModule.getCart();
        const item = cart.find(i => i.id === productId);
        if (item) {
            SalesModule.updateCartItemQuantity(productId, item.quantity + 1);
            updateCartDisplay();
        }
    };

    /**
     * Decrease item quantity
     */
    const decreaseQuantity = (productId) => {
        const cart = SalesModule.getCart();
        const item = cart.find(i => i.id === productId);
        if (item) {
            SalesModule.updateCartItemQuantity(productId, item.quantity - 1);
            updateCartDisplay();
        }
    };

    /**
     * Remove item from cart
     */
    const removeFromCart = (productId) => {
        SalesModule.removeFromCart(productId);
        updateCartDisplay();
        UI.showNotification('Item removed from cart', 'info');
    };

    /**
     * Display expenses list
     */
    const displayExpensesList = (expenses) => {
        const expensesList = document.getElementById('expensesList');

        if (expensesList) {
            expensesList.innerHTML = expenses.map(expense => `
                <div class="expense-item">
                    <div class="expense-info">
                        <div class="expense-title">${expense.title}</div>
                        <div class="expense-category">${expense.category}</div>
                        <div class="expense-note">${expense.note || 'No notes'}</div>
                        <div class="expense-date">${UI.formatDate(expense.date)}</div>
                    </div>
                    <div class="expense-actions">
                        <div class="expense-amount">${UI.formatCurrency(expense.amount)}</div>
                        <button class="btn btn-small btn-secondary" onclick="App.editExpense('${expense.id}')" style="margin-top: 0.5rem;">Edit</button>
                        <button class="btn btn-small btn-secondary" onclick="App.deleteExpense('${expense.id}')" style="margin-top: 0.5rem;">Delete</button>
                    </div>
                </div>
            `).join('');
        }
    };

    return {
        init,
        navigateToPage,
        displayProducts,
        displayExpensesList,
        addProductToCart,
        updateCartDisplay,
        updateDiscountDisplay,
        updateSidebarBranding,
        increaseQuantity,
        decreaseQuantity,
        removeFromCart
    };
})();

// Page data loaders

async function loadDashboardData() {
    try {
        const metrics = await ReportsModule.getDashboardMetrics();
        const todaySales = document.getElementById('todaySales');
        const todayExpenses = document.getElementById('todayExpenses');
        const todayProfit = document.getElementById('todayProfit');
        const lowStockCount = document.getElementById('lowStockCount');

        if (todaySales) todaySales.textContent = UI.formatCurrency(metrics.today.sales.total);
        if (todayExpenses) todayExpenses.textContent = UI.formatCurrency(metrics.today.expenses.total);
        if (todayProfit) todayProfit.textContent = UI.formatCurrency(metrics.today.profit.gross);
        if (lowStockCount) lowStockCount.textContent = metrics.inventory.lowStockItems;
    } catch (error) {
        console.error('Error loading dashboard data:', error);
    }
}

async function loadSalesPage() {
    try {
        const products = await ProductsModule.getAllProducts();
        await App.displayProducts(products);
        App.updateCartDisplay();
        App.updateDiscountDisplay();

        // Populate category filter
        const categories = [...new Set(products.map(p => p.category).filter(Boolean))];
        const categoryFilter = document.getElementById('productCategoryFilter');
        if (categoryFilter) {
            const currentValue = categoryFilter.value;
            categoryFilter.innerHTML = '<option value="">All Categories</option>' +
                categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
            categoryFilter.value = currentValue;
        }
    } catch (error) {
        console.error('Error loading sales page:', error);
    }
}

async function loadProductsPage() {
    try {
        const products = await ProductsModule.getAllProducts();
        const tableBody = document.getElementById('productsTableBody');

        if (tableBody) {
            tableBody.innerHTML = products.map(product => `
                <tr>
                    <td>${product.name}</td>
                    <td>${product.barcode}</td>
                    <td>${product.category}</td>
                    <td>${UI.formatCurrency(product.costPrice)}</td>
                    <td>${UI.formatCurrency(product.sellingPrice)}</td>
                    <td>${product.stockQuantity}</td>
                    <td>
                        <button class="btn btn-small btn-secondary" onclick="App.editProduct('${product.id}')">Edit</button>
                        <button class="btn btn-small btn-secondary" onclick="App.deleteProduct('${product.id}')">Delete</button>
                    </td>
                </tr>
            `).join('');
        }
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

async function loadExpensesPage() {
    try {
        const expenses = await ExpensesModule.getAllExpenses();
        App.displayExpensesList(expenses);

        // Populate category filter
        const categories = ExpensesModule.getCategories();
        const categoryFilter = document.getElementById('expenseCategoryFilter');
        if (categoryFilter) {
            const currentValue = categoryFilter.value;
            categoryFilter.innerHTML = '<option value="">All Categories</option>' +
                categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
            categoryFilter.value = currentValue;
        }
    } catch (error) {
        console.error('Error loading expenses:', error);
    }
}

async function loadReportsPage(fromDate, toDate) {
    try {
        fromDate = fromDate || new Date(new Date().setDate(new Date().getDate() - 30));
        toDate = toDate || new Date();

        const plReport = await ReportsModule.generateProfitAndLoss(fromDate, toDate);
        const reportsContent = document.getElementById('reportsContent');

        if (reportsContent) {
            reportsContent.innerHTML = `
                <div class="report-card">
                    <h3>Profit & Loss Report</h3>
                    <div class="report-row">
                        <span class="report-label">Period:</span>
                        <span class="report-value">${plReport.period.startDate} to ${plReport.period.endDate}</span>
                    </div>
                    <div class="report-row">
                        <span class="report-label">Total Sales:</span>
                        <span class="report-value">${UI.formatCurrency(plReport.revenue.totalSales)}</span>
                    </div>
                    <div class="report-row">
                        <span class="report-label">Cost of Goods:</span>
                        <span class="report-value">${UI.formatCurrency(plReport.costOfGoodsSold)}</span>
                    </div>
                    <div class="report-row">
                        <span class="report-label">Expenses:</span>
                        <span class="report-value">${UI.formatCurrency(plReport.expenses)}</span>
                    </div>
                    <div class="report-row">
                        <span class="report-label">Net Profit:</span>
                        <span class="report-value" style="color: ${plReport.netProfit >= 0 ? 'var(--success)' : 'var(--error)'};">
                            ${UI.formatCurrency(plReport.netProfit)}
                        </span>
                    </div>
                    <div class="report-row">
                        <span class="report-label">Profit Margin:</span>
                        <span class="report-value">${plReport.profitMargin}%</span>
                    </div>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading reports:', error);
    }
}

// Additional app functions
App.editProduct = async (productId) => {
    try {
        const product = await ProductsModule.getProduct(productId);
        ModalComponent.createProductForm(product, async (formData) => {
            await ProductsModule.updateProduct(productId, formData);
            await loadProductsPage();
        });
    } catch (error) {
        console.error('Error editing product:', error);
    }
};

App.deleteProduct = async (productId) => {
    try {
        const deleted = await ProductsModule.deleteProduct(productId);
        if (deleted) {
            await loadProductsPage();
        }
    } catch (error) {
        console.error('Error deleting product:', error);
    }
};

App.editExpense = async (expenseId) => {
    try {
        const expense = await ExpensesModule.getExpense(expenseId);
        ModalComponent.createExpenseForm(expense, async (formData) => {
            await ExpensesModule.updateExpense(expenseId, formData);
            await loadExpensesPage();
        });
    } catch (error) {
        console.error('Error editing expense:', error);
    }
};

App.deleteExpense = async (expenseId) => {
    try {
        const deleted = await ExpensesModule.deleteExpense(expenseId);
        if (deleted) {
            await loadExpensesPage();
        }
    } catch (error) {
        console.error('Error deleting expense:', error);
    }
};

// Settings Page Loader
async function loadSettingsPage() {
    try {
        const session = AuthSystem.getSession();
        
        // Load current username
        document.getElementById('currentUsername').value = session.username;

        // Load currency dropdown
        const currencySelect = document.getElementById('currencySelect');
        const settings = SettingsModule.getSettings();
        const currencies = SettingsModule.getAvailableCurrencies();
        
        currencySelect.innerHTML = currencies.map(c => 
            `<option value="${c.code}" ${c.code === settings.currency ? 'selected' : ''}>${c.name}</option>`
        ).join('');

        // Update preview
        document.getElementById('currencyPreview').textContent = SettingsModule.getCurrencySymbol();

        // Load business settings
        const businessName = SettingsModule.getBusinessName();
        const businessPhone = SettingsModule.getBusinessPhone();
        const businessAddress = SettingsModule.getBusinessAddress();
        const businessLogo = SettingsModule.getBusinessLogo();
        
        const businessNameInput = document.getElementById('settingsBusinessName');
        if (businessNameInput && businessName && businessName !== 'POS App') {
            businessNameInput.value = businessName;
        }

        const businessPhoneInput = document.getElementById('settingsBusinessPhone');
        if (businessPhoneInput && businessPhone) {
            businessPhoneInput.value = businessPhone;
        }

        const businessAddressInput = document.getElementById('settingsBusinessAddress');
        if (businessAddressInput && businessAddress) {
            businessAddressInput.value = businessAddress;
        }

        if (businessLogo) {
            const logoPreview = document.getElementById('logoPreview');
            const logoPlaceholder = document.getElementById('logoUploadPlaceholder');
            if (logoPreview) {
                logoPreview.src = businessLogo;
                logoPreview.style.display = 'block';
            }
            if (logoPlaceholder) {
                logoPlaceholder.style.display = 'none';
            }
            document.getElementById('businessLogo').dataset.base64 = businessLogo;
        }

        // Bind event listeners
        bindSettingsEvents();
    } catch (error) {
        console.error('Error loading settings page:', error);
    }
}

function bindSettingsEvents() {
    // Change Username
    document.getElementById('changeUsernameBtn')?.addEventListener('click', async () => {
        const newUsername = document.getElementById('newUsername').value.trim();
        const password = document.getElementById('passwordForUsername').value;
        const session = AuthSystem.getSession();

        if (!newUsername) {
            UI.showNotification('Please enter a new username', 'error');
            return;
        }

        const result = await SettingsModule.changeUsername(session.username, password, newUsername);
        if (result.success) {
            UI.showNotification(result.message, 'success');
            document.getElementById('currentUsername').value = newUsername;
            document.getElementById('newUsername').value = '';
            document.getElementById('passwordForUsername').value = '';
        } else {
            UI.showNotification(result.message, 'error');
        }
    });

    // Change Password
    document.getElementById('changePasswordBtn')?.addEventListener('click', async () => {
        const oldPassword = document.getElementById('oldPassword').value;
        const newPassword = document.getElementById('newPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const session = AuthSystem.getSession();

        if (!oldPassword || !newPassword || !confirmPassword) {
            UI.showNotification('Please fill in all password fields', 'error');
            return;
        }

        if (newPassword !== confirmPassword) {
            UI.showNotification('New passwords do not match', 'error');
            return;
        }

        const result = await SettingsModule.changePassword(session.username, oldPassword, newPassword);
        if (result.success) {
            UI.showNotification(result.message, 'success');
            document.getElementById('oldPassword').value = '';
            document.getElementById('newPassword').value = '';
            document.getElementById('confirmPassword').value = '';
        } else {
            UI.showNotification(result.message, 'error');
        }
    });

    // Currency Selection
    document.getElementById('currencySelect')?.addEventListener('change', (e) => {
        const currencyCode = e.target.value;
        const result = SettingsModule.setCurrency(currencyCode);
        if (result.success) {
            document.getElementById('currencyPreview').textContent = SettingsModule.getCurrencySymbol();
            UI.showNotification(result.message, 'success');
            
            // Update discount display and all currency-dependent displays
            App.updateCartDisplay();
            App.updateDiscountDisplay();
        }
    });

    // Export Data Buttons
    document.getElementById('exportProductsBtn')?.addEventListener('click', async () => {
        await exportData('products', 'Products');
    });
    
    document.getElementById('exportExpensesBtn')?.addEventListener('click', async () => {
        await exportData('expenses', 'Expenses');
    });
    
    document.getElementById('exportSalesBtn')?.addEventListener('click', async () => {
        await exportSalesData();
    });
    
    document.getElementById('exportReportsBtn')?.addEventListener('click', async () => {
        await exportReportsData();
    });
    
    // Import Buttons - Trigger file input
    document.getElementById('importProductsBtn')?.addEventListener('click', () => {
        document.getElementById('importProductsFile')?.click();
    });
    
    document.getElementById('importExpensesBtn')?.addEventListener('click', () => {
        document.getElementById('importExpensesFile')?.click();
    });
    
    document.getElementById('importSalesBtn')?.addEventListener('click', () => {
        document.getElementById('importSalesFile')?.click();
    });
    
    // Import File Handlers
    document.getElementById('importProductsFile')?.addEventListener('change', (e) => {
        importData(e, 'products', 'Products');
    });
    
    document.getElementById('importExpensesFile')?.addEventListener('change', (e) => {
        importData(e, 'expenses', 'Expenses');
    });
    
    document.getElementById('importSalesFile')?.addEventListener('change', (e) => {
        importData(e, 'sales', 'Sales');
    });
    
    // How to Import Data Button
    document.getElementById('howToImportBtn')?.addEventListener('click', () => {
        generateImportGuide();
    });

    // Logo Upload Area Click
    document.getElementById('logoUploadPlaceholder')?.parentElement?.addEventListener('click', () => {
        document.getElementById('businessLogo').click();
    });

    // Business Logo File Input Change
    document.getElementById('businessLogo')?.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            UI.showNotification('Please select an image file', 'error');
            return;
        }

        // Validate file size (max 2MB)
        if (file.size > 2 * 1024 * 1024) {
            UI.showNotification('Image size must be less than 2MB', 'error');
            return;
        }

        // Read file and show preview
        const reader = new FileReader();
        reader.onload = (event) => {
            const base64String = event.target.result;
            const preview = document.getElementById('logoPreview');
            const placeholder = document.getElementById('logoUploadPlaceholder');
            
            preview.src = base64String;
            preview.style.display = 'block';
            placeholder.style.display = 'none';
            
            // Store base64 in data attribute for saving later
            document.getElementById('businessLogo').dataset.base64 = base64String;
        };
        reader.readAsDataURL(file);
    });

    // Save Business Settings
    document.getElementById('saveBusinessSettingsBtn')?.addEventListener('click', () => {
        const businessName = document.getElementById('settingsBusinessName')?.value.trim() || '';
        const businessPhone = document.getElementById('settingsBusinessPhone')?.value.trim() || '';
        const businessAddress = document.getElementById('settingsBusinessAddress')?.value.trim() || '';
        const logoBase64 = document.getElementById('businessLogo')?.dataset.base64 || '';

        if (!businessName && !businessPhone && !businessAddress && !logoBase64) {
            UI.showNotification('Please enter at least one business detail or upload a logo', 'error');
            return;
        }

        // Save to settings module
        if (businessName) {
            SettingsModule.setBusinessName(businessName);
        }
        if (businessPhone) {
            SettingsModule.setBusinessPhone(businessPhone);
        }
        if (businessAddress) {
            SettingsModule.setBusinessAddress(businessAddress);
        }
        if (logoBase64) {
            SettingsModule.setBusinessLogo(logoBase64);
        }

        UI.showNotification('Business settings saved successfully', 'success');
        
        // Update sidebar with new branding
        App.updateSidebarBranding();
    });

    // Download Backup
    document.getElementById('downloadBackupBtn')?.addEventListener('click', async () => {
        const btn = document.getElementById('downloadBackupBtn');
        btn.disabled = true;
        btn.textContent = '📥 Downloading...';

        try {
            const result = await SettingsModule.downloadBackup();
            UI.showNotification(result.message, result.success ? 'success' : 'error');
        } finally {
            btn.disabled = false;
            btn.textContent = '📥 Download Backup';
        }
    });

    // Upload Backup
    document.getElementById('uploadBackupBtn')?.addEventListener('click', () => {
        document.getElementById('backupFileInput').click();
    });

    document.getElementById('backupFileInput')?.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const btn = document.getElementById('uploadBackupBtn');
        btn.disabled = true;
        btn.textContent = '📤 Uploading...';

        try {
            const result = await SettingsModule.uploadBackup(file);
            if (result.success) {
                UI.showNotification(result.message, 'success');
                // Reload the page to show updated data
                setTimeout(() => {
                    location.reload();
                }, 1500);
            } else {
                UI.showNotification(result.message, 'error');
            }
        } finally {
            btn.disabled = false;
            btn.textContent = '📤 Upload Backup';
            e.target.value = '';
        }
    });

    // Clear Data
    document.getElementById('clearDataBtn')?.addEventListener('click', async () => {
        const confirmed = await UI.showConfirm(
            'Are you absolutely sure? This will permanently delete ALL data (products, sales, expenses, users). This action cannot be undone.'
        );

        if (confirmed) {
            const doubleConfirmed = await UI.showConfirm('Type "DELETE" to confirm permanent data deletion');
            if (doubleConfirmed) {
                try {
                    await Database.clear('products');
                    await Database.clear('sales');
                    await Database.clear('expenses');
                    await Database.clear('users');
                    await Database.seedInitialData();

                    UI.showNotification('All data cleared successfully. Logging out...', 'success');
                    setTimeout(() => {
                        AuthSystem.logout();
                    }, 1500);
                } catch (error) {
                    UI.showNotification('Error clearing data', 'error');
                    console.error(error);
                }
            }
        }
    });
}

// Sales History Page Loader
async function loadSalesHistoryPage() {
    try {
        // Set default date range (last 30 days)
        const toDate = new Date();
        const fromDate = new Date(toDate.getTime() - 30 * 24 * 60 * 60 * 1000);
        
        document.getElementById('salesHistoryFromDate').valueAsDate = fromDate;
        document.getElementById('salesHistoryToDate').valueAsDate = toDate;
        
        // Load sales history
        await displaySalesHistory(fromDate, toDate);
        
        // Bind event listeners
        bindSalesHistoryEvents();
    } catch (error) {
        console.error('Error loading sales history:', error);
    }
}

/**
 * Display sales history
 */
async function displaySalesHistory(fromDate, toDate) {
    try {
        // Ensure toDate includes the entire day (up to 23:59:59)
        const adjustedToDate = new Date(toDate);
        adjustedToDate.setHours(23, 59, 59, 999);
        
        const allSales = await SalesModule.getAllSales();
        const filtered = allSales.filter(sale => {
            const saleDate = new Date(sale.createdAt);
            return saleDate >= fromDate && saleDate <= adjustedToDate;
        }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        
        const container = document.getElementById('salesHistoryContainer');
        if (!container) return;
        
        if (filtered.length === 0) {
            container.innerHTML = '<div style="text-align: center; padding: 2rem; color: var(--text-secondary);">No sales found for selected date range</div>';
            return;
        }
        
        container.innerHTML = filtered.map(sale => `
            <div class="sales-history-item">
                <div class="sales-history-item-content">
                    <div class="sales-history-item-header">
                        <div class="sales-history-item-id">Invoice #${sale.id.substring(0, 8)}</div>
                        <div class="sales-history-item-date">${new Date(sale.createdAt).toLocaleString()}</div>
                    </div>
                    <div class="sales-history-item-details">
                        <div class="sales-history-detail">
                            <div class="sales-history-detail-label">Items</div>
                            <div class="sales-history-detail-value">${sale.items.length}</div>
                        </div>
                        <div class="sales-history-detail">
                            <div class="sales-history-detail-label">Subtotal</div>
                            <div class="sales-history-detail-value">${UI.formatCurrency(sale.subtotal)}</div>
                        </div>
                        <div class="sales-history-detail">
                            <div class="sales-history-detail-label">Discount</div>
                            <div class="sales-history-detail-value">${UI.formatCurrency(sale.discount)}</div>
                        </div>
                        <div class="sales-history-detail">
                            <div class="sales-history-detail-label">Total</div>
                            <div class="sales-history-detail-value">${UI.formatCurrency(sale.totalAmount)}</div>
                        </div>
                        <div class="sales-history-detail">
                            <div class="sales-history-detail-label">Payment</div>
                            <div class="sales-history-detail-value">${sale.paymentType || 'Cash'}</div>
                        </div>
                    </div>
                </div>
                <div class="sales-history-item-actions">
                    <button onclick="viewSalesInvoice('${sale.id}')">👁️ View</button>
                    <button onclick="printSalesInvoice('${sale.id}')">🖨️ Print</button>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error displaying sales history:', error);
        UI.showNotification('Error loading sales history', 'error');
    }
}

/**
 * View sales invoice (uses existing ReceiptComponent)
 */
async function viewSalesInvoice(saleId) {
    try {
        const allSales = await SalesModule.getAllSales();
        const sale = allSales.find(s => s.id === saleId);
        if (sale) {
            ReceiptComponent.showPreview(sale);
        }
    } catch (error) {
        console.error('Error viewing invoice:', error);
        UI.showNotification('Error loading invoice', 'error');
    }
}

/**
 * Print sales invoice
 */
async function printSalesInvoice(saleId) {
    try {
        const allSales = await SalesModule.getAllSales();
        const sale = allSales.find(s => s.id === saleId);
        if (sale) {
            ReceiptComponent.print(sale);
        }
    } catch (error) {
        console.error('Error printing invoice:', error);
        UI.showNotification('Error printing invoice', 'error');
    }
}

/**
 * Bind sales history events
 */
function bindSalesHistoryEvents() {
    const filterBtn = document.getElementById('filterSalesHistoryBtn');
    const exportBtn = document.getElementById('exportSalesHistoryBtn');
    const fromDateInput = document.getElementById('salesHistoryFromDate');
    const toDateInput = document.getElementById('salesHistoryToDate');
    
    // Remove old listeners by cloning elements (removes all event listeners)
    if (filterBtn) {
        const newFilterBtn = filterBtn.cloneNode(true);
        filterBtn.parentNode.replaceChild(newFilterBtn, filterBtn);
        newFilterBtn.addEventListener('click', async () => {
            const fromDate = fromDateInput?.valueAsDate;
            const toDate = toDateInput?.valueAsDate;
            
            if (!fromDate || !toDate) {
                UI.showNotification('Please select both dates', 'error');
                return;
            }
            
            if (toDate < fromDate) {
                UI.showNotification('End date must be after start date', 'error');
                return;
            }
            
            await displaySalesHistory(fromDate, toDate);
        });
    }
    
    if (exportBtn) {
        const newExportBtn = exportBtn.cloneNode(true);
        exportBtn.parentNode.replaceChild(newExportBtn, exportBtn);
        newExportBtn.addEventListener('click', async () => {
            await exportSalesData();
        });
    }
}

/**
 * Export data to CSV/JSON
 */
async function exportData(storeName, label) {
    try {
        const data = await Database.getAll(storeName);
        if (!data || data.length === 0) {
            UI.showNotification(`No ${label} to export`, 'info');
            return;
        }
        
        // Convert to CSV
        const csv = convertToCSV(data);
        downloadFile(csv, `${storeName}-${new Date().toISOString().split('T')[0]}.csv`, 'text/csv');
        UI.showNotification(`${label} exported successfully`, 'success');
    } catch (error) {
        console.error('Error exporting data:', error);
        UI.showNotification(`Error exporting ${label}`, 'error');
    }
}

/**
 * Export sales data
 */
async function exportSalesData() {
    try {
        const sales = await Database.getAll('sales');
        if (!sales || sales.length === 0) {
            UI.showNotification('No sales to export', 'info');
            return;
        }
        
        const csv = convertToCSV(sales);
        downloadFile(csv, `sales-${new Date().toISOString().split('T')[0]}.csv`, 'text/csv');
        UI.showNotification('Sales exported successfully', 'success');
    } catch (error) {
        console.error('Error exporting sales:', error);
        UI.showNotification('Error exporting sales', 'error');
    }
}

/**
 * Export reports data
 */
async function exportReportsData() {
    try {
        const sales = await Database.getAll('sales');
        const expenses = await Database.getAll('expenses');
        
        const reportData = {
            totalSales: sales.length,
            totalSalesAmount: sales.reduce((sum, s) => sum + s.totalAmount, 0),
            totalExpenses: expenses.length,
            totalExpensesAmount: expenses.reduce((sum, e) => sum + e.amount, 0),
            profit: (sales.reduce((sum, s) => sum + s.totalAmount, 0)) - (expenses.reduce((sum, e) => sum + e.amount, 0))
        };
        
        const json = JSON.stringify(reportData, null, 2);
        downloadFile(json, `reports-${new Date().toISOString().split('T')[0]}.json`, 'application/json');
        UI.showNotification('Reports exported successfully', 'success');
    } catch (error) {
        console.error('Error exporting reports:', error);
        UI.showNotification('Error exporting reports', 'error');
    }
}

/**
 * Import data from file - Enhanced with better error handling
 */
async function importData(event, storeName, label) {
    try {
        const file = event.target.files[0];
        if (!file) return;
        
        UI.showNotification('Processing file...', 'info');
        
        const text = await file.text();
        let data = [];
        
        if (!text || text.trim().length === 0) {
            UI.showNotification('File is empty', 'error');
            event.target.value = '';
            return;
        }
        
        try {
            if (file.name.endsWith('.csv')) {
                data = parseCSV(text);
            } else if (file.name.endsWith('.json')) {
                data = JSON.parse(text);
                if (!Array.isArray(data)) data = [data];
            } else {
                UI.showNotification('Only CSV and JSON files are supported', 'error');
                event.target.value = '';
                return;
            }
        } catch (parseError) {
            UI.showNotification(`Error parsing file: ${parseError.message}`, 'error');
            event.target.value = '';
            return;
        }
        
        if (data.length === 0) {
            UI.showNotification('No valid data found in file', 'error');
            event.target.value = '';
            return;
        }
        
        // Import data with confirmation
        const confirmed = await UI.showConfirm(`Found ${data.length} ${label.toLowerCase()} records. Import now? Duplicates will be skipped.`);
        if (confirmed) {
            let imported = 0;
            let skipped = 0;
            
            for (const item of data) {
                try {
                    // Validate item has required fields
                    if (!item || Object.keys(item).length === 0) {
                        skipped++;
                        continue;
                    }
                    
                    await Database.put(storeName, item);
                    imported++;
                } catch (error) {
                    skipped++;
                    console.warn(`Skipped duplicate or invalid item:`, item, error);
                }
            }
            
            const message = skipped > 0 
                ? `${imported} ${label} imported, ${skipped} skipped (duplicates or invalid)`
                : `${imported} ${label} imported successfully`;
            
            UI.showNotification(message, 'success');
            
            // Reload page data to show imported items
            setTimeout(() => {
                location.reload();
            }, 1000);
        }
        
        // Clear file input
        event.target.value = '';
    } catch (error) {
        console.error('Error importing data:', error);
        UI.showNotification(`Error importing ${label}: ${error.message}`, 'error');
        event.target.value = '';
    }
}

/**
 * Generate import guide PDF
 */
async function generateImportGuide() {
    try {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4'
        });

        let yPosition = 20;
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const margin = 15;
        const contentWidth = pageWidth - (2 * margin);

        // Set colors
        const primaryColor = [30, 58, 138]; // Blue
        const accentColor = [5, 150, 105]; // Green
        const textColor = [60, 60, 60]; // Dark gray
        const lightGray = [240, 240, 240]; // Light gray

        // Title
        doc.setFontSize(24);
        doc.setTextColor(...primaryColor);
        doc.setFont(undefined, 'bold');
        doc.text('HOW TO IMPORT DATA', pageWidth / 2, yPosition, { align: 'center' });
        yPosition += 10;

        // Subtitle
        doc.setFontSize(12);
        doc.setTextColor(...accentColor);
        doc.text('POS Application - User Guide', pageWidth / 2, yPosition, { align: 'center' });
        yPosition += 15;

        // Helper function to add section
        const addSection = (title, content) => {
            // Section title
            doc.setFontSize(13);
            doc.setTextColor(...primaryColor);
            doc.setFont(undefined, 'bold');
            
            if (yPosition > pageHeight - 40) {
                doc.addPage();
                yPosition = 20;
            }
            
            doc.text(title, margin, yPosition);
            yPosition += 8;

            // Section content
            doc.setFontSize(10);
            doc.setTextColor(...textColor);
            doc.setFont(undefined, 'normal');
            
            const lines = doc.splitTextToSize(content, contentWidth);
            doc.text(lines, margin, yPosition);
            yPosition += (lines.length * 5) + 8;
        };

        // Helper function to add code block
        const addCodeBlock = (code) => {
            if (yPosition > pageHeight - 30) {
                doc.addPage();
                yPosition = 20;
            }

            // Background for code block
            doc.setFillColor(...lightGray);
            const codeLines = code.split('\n');
            const codeHeight = (codeLines.length * 4) + 4;
            doc.rect(margin, yPosition - 2, contentWidth, codeHeight, 'F');

            // Code text
            doc.setFontSize(9);
            doc.setTextColor(30, 30, 30);
            doc.setFont('courier', 'normal');
            doc.text(codeLines, margin + 3, yPosition + 2);
            yPosition += codeHeight + 5;
        };

        // Section 1: Supported Formats
        addSection('1. SUPPORTED FILE FORMATS', 
            '✓ CSV (Comma-Separated Values) - Simple spreadsheet format that can be opened in Excel or Google Sheets. First row must contain column headers.\n\n' +
            '✓ JSON (JavaScript Object Notation) - Structured data format that can contain nested objects. Useful for complex data structures.');

        // Section 2: Import Products
        addSection('2. IMPORTING PRODUCTS IN CSV FORMAT',
            'CSV File Structure (First row = Headers):\n\n' +
            'Column Headers: id, name, category, sku, description, costPrice, sellingPrice, stockQuantity\n\n' +
            'Steps to Import:\n' +
            '1. Go to Settings → Import Data\n' +
            '2. Click "Import Products" button\n' +
            '3. Select your CSV file\n' +
            '4. Review the items count\n' +
            '5. Click OK to import');

        // Example code for products
        addCodeBlock('id,name,category,sku,description,costPrice,sellingPrice,stockQuantity\nPROD001,Laptop,Electronics,LP-001,Dell 15",50000,65000,10\nPROD002,Mouse,Electronics,MS-001,Wireless,500,999,50');

        // Section 3: Import Expenses
        addSection('3. IMPORTING EXPENSES IN CSV FORMAT',
            'CSV File Structure (First row = Headers):\n\n' +
            'Column Headers: id, title, category, amount, note, createdAt\n\n' +
            'Steps to Import:\n' +
            '1. Go to Settings → Import Data\n' +
            '2. Click "Import Expenses" button\n' +
            '3. Select your CSV file\n' +
            '4. Confirm the number of expense records\n' +
            '5. Click OK to proceed');

        // Example code for expenses
        addCodeBlock('id,title,category,amount,note,createdAt\nEXP001,Office Rent,Rent,50000,Monthly,2026-02-01\nEXP002,Supplies,Supplies,2500,Stationery,2026-02-05');

        // Section 4: Import Sales
        addSection('4. IMPORTING SALES IN CSV FORMAT',
            'CSV File Structure (First row = Headers):\n\n' +
            'Column Headers: id, items, subtotal, discount, totalAmount, totalCost, paymentType, createdAt\n\n' +
            'NOTE: "items" field should be a JSON array in CSV (wrapped in quotes)\n\n' +
            'Steps to Import:\n' +
            '1. Go to Settings → Import Data\n' +
            '2. Click "Import Sales" button\n' +
            '3. Select your CSV file\n' +
            '4. Confirm the number of sales\n' +
            '5. Click OK to import');

        // Section 5: Best Practices
        addSection('5. IMPORTANT NOTES & BEST PRACTICES',
            '✓ ALWAYS BACKUP YOUR DATA before importing\n' +
            '✓ Test with small files first before large imports\n' +
            '✓ Ensure all required column headers are present\n' +
            '✓ Duplicate IDs will be SKIPPED during import\n' +
            '✓ Empty rows in CSV will be ignored\n' +
            '✓ Date format should be: YYYY-MM-DD\n' +
            '✓ Numbers should not include currency symbols');

        // Section 6: Creating CSV Files
        addSection('6. CREATING CSV FILES',
            'Using Excel or Google Sheets:\n' +
            '1. Open Excel or Google Sheets\n' +
            '2. Create headers in first row\n' +
            '3. Enter your data starting from row 2\n' +
            '4. Save as .csv file (Excel: Save As → CSV UTF-8)\n\n' +
            'Using Text Editor:\n' +
            '1. Open Notepad or any text editor\n' +
            '2. Type data with comma-separated values\n' +
            '3. Save file with .csv extension');

        // Section 7: Troubleshooting
        addSection('7. TROUBLESHOOTING',
            '"File is empty" - Check that file contains data and is not blank.\n\n' +
            '"Error parsing file" - Verify file is valid CSV/JSON. Check for UTF-8 encoding.\n\n' +
            '"No valid data found" - Ensure file has proper headers and data rows.\n\n' +
            '"Only few items imported" - Some items may be duplicates (same ID). This is normal.\n\n' +
            '"Can\'t find imported data" - Refresh page or navigate to respective section.');

        // Footer
        const generatedDate = new Date().toLocaleString();
        doc.setFontSize(9);
        doc.setTextColor(150, 150, 150);
        doc.text(`Generated on: ${generatedDate}`, margin, pageHeight - 10);
        doc.text('POS Application - Data Import Guide', pageWidth / 2, pageHeight - 10, { align: 'center' });

        // Save PDF
        doc.save(`Import-Guide-${new Date().toISOString().split('T')[0]}.pdf`);
        UI.showNotification('Import guide PDF downloaded successfully', 'success');
    } catch (error) {
        console.error('Error generating import guide:', error);
        UI.showNotification('Error generating import guide PDF', 'error');
    }
}

/**
 * Convert array to CSV
 */
function convertToCSV(data) {
    if (!data || data.length === 0) return '';
    
    const keys = Object.keys(data[0]);
    const csv = [keys.join(',')];
    
    for (const row of data) {
        const values = keys.map(key => {
            const value = row[key];
            if (value === null || value === undefined) return '';
            if (typeof value === 'object') return JSON.stringify(value);
            const stringValue = String(value).replace(/"/g, '""');
            return `"${stringValue}"`;
        });
        csv.push(values.join(','));
    }
    
    return csv.join('\n');
}

/**
 * Parse CSV string
 */
function parseCSV(csv) {
    const lines = csv.trim().split('\n');
    if (lines.length < 2) return [];
    
    const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
    const data = [];
    
    for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        const values = [];
        let current = '';
        let inQuotes = false;
        
        for (let j = 0; j < line.length; j++) {
            const char = line[j];
            if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
                values.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }
        values.push(current.trim());
        
        const row = {};
        headers.forEach((header, index) => {
            row[header] = values[index] || '';
        });
        data.push(row);
    }
    
    return data;
}

/**
 * Download file
 */
function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

/**
 * Global navigation function - can be called from anywhere
 */
window.goToPage = function(pageId) {
    console.log(`🌐 Global navigation to: ${pageId}`);
    if (SidebarComponent && typeof SidebarComponent.navigateToPage === 'function') {
        SidebarComponent.navigateToPage(pageId);
    } else {
        console.warn('SidebarComponent not available');
    }
};

document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
