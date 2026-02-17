/**
 * PRODUCTS.JS - Product Management
 * Handles CRUD operations for products
 */

const ProductsModule = (() => {
    /**
     * Add product
     */
    const addProduct = async (productData) => {
        try {
            const product = {
                id: UI.generateId(),
                ...productData,
                costPrice: parseFloat(productData.costPrice),
                sellingPrice: parseFloat(productData.sellingPrice),
                stockQuantity: parseInt(productData.stockQuantity),
                lowStockThreshold: parseInt(productData.lowStockThreshold || 10),
                createdAt: new Date(),
                updatedAt: new Date()
            };

            await Database.put('products', product);
            UI.showNotification('Product added successfully', 'success');
            return product;
        } catch (error) {
            console.error('Error adding product:', error);
            UI.showNotification('Failed to add product', 'error');
            throw error;
        }
    };

    /**
     * Update product
     */
    const updateProduct = async (id, productData) => {
        try {
            const product = await Database.get('products', id);
            if (!product) throw new Error('Product not found');

            const updated = {
                ...product,
                ...productData,
                costPrice: parseFloat(productData.costPrice),
                sellingPrice: parseFloat(productData.sellingPrice),
                stockQuantity: parseInt(productData.stockQuantity),
                lowStockThreshold: parseInt(productData.lowStockThreshold),
                updatedAt: new Date()
            };

            await Database.put('products', updated);
            UI.showNotification('Product updated successfully', 'success');
            return updated;
        } catch (error) {
            console.error('Error updating product:', error);
            UI.showNotification('Failed to update product', 'error');
            throw error;
        }
    };

    /**
     * Delete product
     */
    const deleteProduct = async (id) => {
        try {
            const confirmed = await UI.showConfirm('Are you sure you want to delete this product?');
            if (!confirmed) return false;

            await Database.delete('products', id);
            UI.showNotification('Product deleted successfully', 'success');
            return true;
        } catch (error) {
            console.error('Error deleting product:', error);
            UI.showNotification('Failed to delete product', 'error');
            throw error;
        }
    };

    /**
     * Get product by ID
     */
    const getProduct = async (id) => {
        try {
            return await Database.get('products', id);
        } catch (error) {
            console.error('Error fetching product:', error);
            throw error;
        }
    };

    /**
     * Get all products
     */
    const getAllProducts = async () => {
        try {
            return await Database.getAll('products');
        } catch (error) {
            console.error('Error fetching products:', error);
            throw error;
        }
    };

    /**
     * Search products - case insensitive, searches name, barcode, and category
     */
    const searchProducts = async (query) => {
        try {
            const products = await getAllProducts();
            const lowerQuery = query.toLowerCase().trim();

            if (lowerQuery.length === 0) {
                return products;
            }

            return products.filter(product =>
                product.name.toLowerCase().includes(lowerQuery) ||
                (product.barcode && product.barcode.toLowerCase().includes(lowerQuery)) ||
                (product.category && product.category.toLowerCase().includes(lowerQuery))
            );
        } catch (error) {
            console.error('Error searching products:', error);
            throw error;
        }
    };

    /**
     * Get product by barcode
     */
    const getByBarcode = async (barcode) => {
        try {
            const results = await Database.query('products', 'barcode', barcode);
            return results.length > 0 ? results[0] : null;
        } catch (error) {
            console.error('Error fetching product by barcode:', error);
            throw error;
        }
    };

    /**
     * Get products by category
     */
    const getByCategory = async (category) => {
        try {
            return await Database.query('products', 'category', category);
        } catch (error) {
            console.error('Error fetching products by category:', error);
            throw error;
        }
    };

    /**
     * Get low stock products
     */
    const getLowStockProducts = async () => {
        try {
            const products = await getAllProducts();
            return products.filter(p => p.stockQuantity <= p.lowStockThreshold);
        } catch (error) {
            console.error('Error fetching low stock products:', error);
            throw error;
        }
    };

    /**
     * Update stock quantity
     */
    const updateStock = async (productId, quantity) => {
        try {
            const product = await getProduct(productId);
            if (!product) throw new Error('Product not found');

            product.stockQuantity = parseInt(product.stockQuantity) + quantity;
            if (product.stockQuantity < 0) {
                UI.showNotification('Insufficient stock', 'error');
                throw new Error('Stock cannot be negative');
            }

            await Database.put('products', product);
            return product;
        } catch (error) {
            console.error('Error updating stock:', error);
            throw error;
        }
    };

    /**
     * Get product statistics
     */
    const getStatistics = async () => {
        try {
            const products = await getAllProducts();
            const lowStock = await getLowStockProducts();

            const totalProducts = products.length;
            const totalValue = products.reduce((sum, p) => 
                sum + (p.stockQuantity * p.sellingPrice), 0
            );
            const totalCost = products.reduce((sum, p) => 
                sum + (p.stockQuantity * p.costPrice), 0
            );

            return {
                totalProducts,
                totalValue,
                totalCost,
                lowStockCount: lowStock.length,
                categories: [...new Set(products.map(p => p.category))].length
            };
        } catch (error) {
            console.error('Error getting statistics:', error);
            throw error;
        }
    };

    /**
     * Bulk import products
     */
    const bulkImportProducts = async (products) => {
        try {
            for (const product of products) {
                await addProduct(product);
            }
            UI.showNotification(`${products.length} products imported successfully`, 'success');
        } catch (error) {
            console.error('Error importing products:', error);
            UI.showNotification('Failed to import products', 'error');
            throw error;
        }
    };

    /**
     * Export products
     */
    const exportProducts = async () => {
        try {
            const products = await getAllProducts();
            UI.downloadFile(products, `products-${UI.formatDate(new Date())}.json`);
        } catch (error) {
            console.error('Error exporting products:', error);
            UI.showNotification('Failed to export products', 'error');
            throw error;
        }
    };

    return {
        addProduct,
        updateProduct,
        deleteProduct,
        getProduct,
        getAllProducts,
        searchProducts,
        getByBarcode,
        getByCategory,
        getLowStockProducts,
        updateStock,
        getStatistics,
        bulkImportProducts,
        exportProducts
    };
})();
