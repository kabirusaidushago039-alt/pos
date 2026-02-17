/**
 * SALES.JS - Sales/Transactions Management
 * Handles cart operations, sales creation, and payment processing
 */

const SalesModule = (() => {
    // Cart state
    let cart = [];
    let selectedPaymentMethod = 'cash';
    let appliedDiscount = 0;

    /**
     * Add item to cart
     */
    const addToCart = async (productId, quantity = 1) => {
        try {
            const product = await ProductsModule.getProduct(productId);
            if (!product) throw new Error('Product not found');

            if (product.stockQuantity < quantity) {
                UI.showNotification('Insufficient stock', 'error');
                return false;
            }

            // Check if product already in cart
            const existingItem = cart.find(item => item.id === productId);
            if (existingItem) {
                existingItem.quantity += quantity;
            } else {
                cart.push({
                    id: productId,
                    name: product.name,
                    price: product.sellingPrice,
                    costPrice: product.costPrice,
                    quantity
                });
            }

            return true;
        } catch (error) {
            console.error('Error adding to cart:', error);
            throw error;
        }
    };

    /**
     * Remove item from cart
     */
    const removeFromCart = (productId) => {
        cart = cart.filter(item => item.id !== productId);
    };

    /**
     * Update cart item quantity
     */
    const updateCartItemQuantity = (productId, quantity) => {
        const item = cart.find(item => item.id === productId);
        if (item) {
            if (quantity <= 0) {
                removeFromCart(productId);
            } else {
                item.quantity = quantity;
            }
        }
    };

    /**
     * Get cart
     */
    const getCart = () => {
        return [...cart];
    };

    /**
     * Clear cart
     */
    const clearCart = () => {
        cart = [];
        appliedDiscount = 0;
    };

    /**
     * Set payment method
     */
    const setPaymentMethod = (method) => {
        if (['cash', 'transfer', 'pos'].includes(method)) {
            selectedPaymentMethod = method;
        }
    };

    /**
     * Set discount
     */
    const setDiscount = (amount) => {
        appliedDiscount = Math.max(0, parseFloat(amount) || 0);
    };

    /**
     * Calculate cart totals
     */
    const calculateTotals = () => {
        const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const totalCost = cart.reduce((sum, item) => sum + (item.costPrice * item.quantity), 0);
        const discount = Math.min(appliedDiscount, subtotal);
        const total = subtotal - discount;

        return {
            subtotal,
            discount,
            total,
            totalCost,
            itemCount: cart.reduce((sum, item) => sum + item.quantity, 0)
        };
    };

    /**
     * Complete sale - create transaction
     */
    const completeSale = async () => {
        try {
            if (cart.length === 0) {
                UI.showNotification('Cart is empty', 'error');
                return false;
            }

            const totals = calculateTotals();
            const sale = {
                id: UI.generateId(),
                items: [...cart],
                subtotal: totals.subtotal,
                discount: totals.discount,
                totalAmount: totals.total,
                totalCost: totals.totalCost,
                paymentType: selectedPaymentMethod,
                createdAt: new Date(),
                cashierInfo: AuthSystem.getSession()
            };

            // Update product stock
            for (const item of cart) {
                await ProductsModule.updateStock(item.id, -item.quantity);
            }

            // Save sale
            await Database.put('sales', sale);
            UI.showNotification('Sale completed successfully', 'success');

            clearCart();
            return sale;
        } catch (error) {
            console.error('Error completing sale:', error);
            UI.showNotification('Failed to complete sale', 'error');
            throw error;
        }
    };

    /**
     * Get all sales
     */
    const getAllSales = async () => {
        try {
            return await Database.getAll('sales');
        } catch (error) {
            console.error('Error fetching sales:', error);
            throw error;
        }
    };

    /**
     * Get sales by date
     */
    const getSalesByDate = async (date) => {
        try {
            const allSales = await getAllSales();
            const targetDate = new Date(date);
            
            return allSales.filter(sale => {
                const saleDate = new Date(sale.createdAt);
                return saleDate.toDateString() === targetDate.toDateString();
            });
        } catch (error) {
            console.error('Error fetching sales by date:', error);
            throw error;
        }
    };

    /**
     * Get daily sales total
     */
    const getDailySalesTotal = async (date = new Date()) => {
        try {
            const sales = await getSalesByDate(date);
            return sales.reduce((sum, sale) => sum + sale.totalAmount, 0);
        } catch (error) {
            console.error('Error calculating daily sales:', error);
            throw error;
        }
    };

    /**
     * Get monthly sales
     */
    const getMonthlySales = async (year = new Date().getFullYear(), month = new Date().getMonth() + 1) => {
        try {
            const allSales = await getAllSales();
            
            return allSales.filter(sale => {
                const saleDate = new Date(sale.createdAt);
                return saleDate.getFullYear() === year && 
                       (saleDate.getMonth() + 1) === month;
            });
        } catch (error) {
            console.error('Error fetching monthly sales:', error);
            throw error;
        }
    };

    /**
     * Get sales statistics
     */
    const getSalesStatistics = async (startDate, endDate) => {
        try {
            const allSales = await getAllSales();
            const filteredSales = allSales.filter(sale => {
                const saleDate = new Date(sale.createdAt);
                return saleDate >= new Date(startDate) && saleDate <= new Date(endDate);
            });

            const totalSales = filteredSales.reduce((sum, sale) => sum + sale.totalAmount, 0);
            const totalDiscount = filteredSales.reduce((sum, sale) => sum + sale.discount, 0);
            const totalCost = filteredSales.reduce((sum, sale) => sum + sale.totalCost, 0);
            const totalProfit = totalSales - totalCost;
            const profitMargin = totalSales > 0 ? (totalProfit / totalSales * 100).toFixed(2) : 0;

            const paymentBreakdown = {
                cash: 0,
                transfer: 0,
                pos: 0
            };

            filteredSales.forEach(sale => {
                paymentBreakdown[sale.paymentType] = (paymentBreakdown[sale.paymentType] || 0) + sale.totalAmount;
            });

            // Top selling products
            const productSales = {};
            filteredSales.forEach(sale => {
                sale.items.forEach(item => {
                    if (!productSales[item.id]) {
                        productSales[item.id] = { name: item.name, quantity: 0, revenue: 0 };
                    }
                    productSales[item.id].quantity += item.quantity;
                    productSales[item.id].revenue += item.price * item.quantity;
                });
            });

            const topProducts = Object.values(productSales)
                .sort((a, b) => b.revenue - a.revenue)
                .slice(0, 10);

            return {
                totalTransactions: filteredSales.length,
                totalSales,
                totalDiscount,
                totalCost,
                totalProfit,
                profitMargin,
                averageTransaction: filteredSales.length > 0 ? (totalSales / filteredSales.length).toFixed(2) : 0,
                paymentBreakdown,
                topProducts
            };
        } catch (error) {
            console.error('Error getting sales statistics:', error);
            throw error;
        }
    };

    /**
     * Refund sale
     */
    const refundSale = async (saleId) => {
        try {
            const sale = await Database.get('sales', saleId);
            if (!sale) throw new Error('Sale not found');

            // Restore stock
            for (const item of sale.items) {
                await ProductsModule.updateStock(item.id, item.quantity);
            }

            // Mark as refunded
            sale.refunded = true;
            sale.refundedAt = new Date();
            await Database.put('sales', sale);

            UI.showNotification('Sale refunded successfully', 'success');
            return sale;
        } catch (error) {
            console.error('Error refunding sale:', error);
            UI.showNotification('Failed to refund sale', 'error');
            throw error;
        }
    };

    return {
        addToCart,
        removeFromCart,
        updateCartItemQuantity,
        getCart,
        clearCart,
        setPaymentMethod,
        setDiscount,
        calculateTotals,
        completeSale,
        getAllSales,
        getSalesByDate,
        getDailySalesTotal,
        getMonthlySales,
        getSalesStatistics,
        refundSale
    };
})();
