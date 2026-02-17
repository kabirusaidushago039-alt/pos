/**
 * DATABASE.JS - IndexedDB Management
 * Handles all database operations for POS App
 */

const Database = (() => {
    const DB_NAME = 'posDB';
    const DB_VERSION = 1;
    let db = null;

    /**
     * Initialize database
     */
    const init = async () => {
        return new Promise((resolve, reject) => {
            console.log('📂 Opening IndexedDB:', DB_NAME, 'Version:', DB_VERSION);
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onerror = () => {
                console.error('❌ Database open error:', request.error);
                reject(request.error);
            };
            
            request.onsuccess = () => {
                db = request.result;
                console.log('✓ Database opened successfully');
                console.log('📦 Object Stores:', Array.from(db.objectStoreNames));
                resolve(db);
            };

            request.onupgradeneeded = (e) => {
                console.log('🔄 Database upgrade triggered');
                db = e.target.result;
                createStores(db);
            };
        });
    };

    /**
     * Create database stores
     */
    const createStores = (database) => {
        console.log('🏗️ Creating database stores...');
        
        // Users Store
        if (!database.objectStoreNames.contains('users')) {
            const usersStore = database.createObjectStore('users', { keyPath: 'id' });
            usersStore.createIndex('username', 'username', { unique: true });
            console.log('✓ Users store created');
        } else {
            console.log('✓ Users store already exists');
        }

        // Products Store
        if (!database.objectStoreNames.contains('products')) {
            const productsStore = database.createObjectStore('products', { keyPath: 'id' });
            productsStore.createIndex('barcode', 'barcode', { unique: false });
            productsStore.createIndex('category', 'category', { unique: false });
            console.log('✓ Products store created');
        }

        // Sales Store
        if (!database.objectStoreNames.contains('sales')) {
            const salesStore = database.createObjectStore('sales', { keyPath: 'id' });
            salesStore.createIndex('date', 'createdAt', { unique: false });
            console.log('✓ Sales store created');
        }

        // Expenses Store
        if (!database.objectStoreNames.contains('expenses')) {
            const expensesStore = database.createObjectStore('expenses', { keyPath: 'id' });
            expensesStore.createIndex('date', 'date', { unique: false });
            expensesStore.createIndex('category', 'category', { unique: false });
            console.log('✓ Expenses store created');
        }
        
        console.log('✓ All stores created/verified');
    };

    /**
     * Get transaction
     */
    const getTransaction = (storeName, mode = 'readonly') => {
        if (!db) throw new Error('Database not initialized');
        return db.transaction(storeName, mode).objectStore(storeName);
    };

    /**
     * Add or update record
     */
    const put = async (storeName, data) => {
        return new Promise((resolve, reject) => {
            const transaction = getTransaction(storeName, 'readwrite');
            const request = transaction.put(data);
            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
        });
    };

    /**
     * Get record by key
     */
    const get = async (storeName, key) => {
        return new Promise((resolve, reject) => {
            const transaction = getTransaction(storeName);
            const request = transaction.get(key);
            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
        });
    };

    /**
     * Get all records
     */
    const getAll = async (storeName) => {
        return new Promise((resolve, reject) => {
            const transaction = getTransaction(storeName);
            const request = transaction.getAll();
            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
        });
    };

    /**
     * Query by index
     */
    const query = async (storeName, indexName, value) => {
        return new Promise((resolve, reject) => {
            const transaction = getTransaction(storeName);
            const index = transaction.index(indexName);
            const request = index.getAll(value);
            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
        });
    };

    /**
     * Delete record
     */
    const delete_ = async (storeName, key) => {
        return new Promise((resolve, reject) => {
            const transaction = getTransaction(storeName, 'readwrite');
            const request = transaction.delete(key);
            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve();
        });
    };

    /**
     * Clear all records in store
     */
    const clear = async (storeName) => {
        return new Promise((resolve, reject) => {
            const transaction = getTransaction(storeName, 'readwrite');
            const request = transaction.clear();
            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve();
        });
    };

    /**
     * Get records by date range
     */
    const getByDateRange = async (storeName, indexName, startDate, endDate) => {
        return new Promise((resolve, reject) => {
            const transaction = getTransaction(storeName);
            const index = transaction.index(indexName);
            const range = IDBKeyRange.bound(startDate, endDate);
            const request = index.getAll(range);
            request.onerror = () => reject(request.error);
            request.onsuccess = () => resolve(request.result);
        });
    };

    /**
     * Seed initial data
     */
    const seedInitialData = async () => {
        try {
            console.log('🌱 Checking for existing users...');
            const existingUsers = await getAll('users');
            console.log('📊 Existing users count:', existingUsers.length);
            
            if (existingUsers.length === 0) {
                console.log('📝 No users found. Seeding initial data...');
                
                // Seed admin user
                const adminUser = {
                    id: 1,
                    username: 'admin',
                    password: 'admin123',
                    role: 'admin',
                    name: 'Administrator',
                    createdAt: new Date()
                };
                await put('users', adminUser);
                console.log('✓ Admin user created');

                // Seed cashier user
                const cashierUser = {
                    id: 2,
                    username: 'cashier',
                    password: 'cashier123',
                    role: 'cashier',
                    name: 'Cashier',
                    createdAt: new Date()
                };
                await put('users', cashierUser);
                console.log('✓ Cashier user created');

                // Verify seeding
                const verifyUsers = await getAll('users');
                console.log('✓ Initial data seeded successfully. Total users:', verifyUsers.length);
                return verifyUsers;
            } else {
                console.log('✓ Users already exist. Skipping seed.');
                return existingUsers;
            }
        } catch (error) {
            console.error('❌ Error seeding data:', error);
            throw error;
        }
    };

    /**
     * Export data to JSON
     */
    const exportData = async () => {
        try {
            const data = {
                users: await getAll('users'),
                products: await getAll('products'),
                sales: await getAll('sales'),
                expenses: await getAll('expenses'),
                exportedAt: new Date().toISOString()
            };
            return data;
        } catch (error) {
            console.error('Error exporting data:', error);
            throw error;
        }
    };

    /**
     * Import data from JSON
     */
    const importData = async (data) => {
        try {
            if (data.users) {
                for (const user of data.users) {
                    await put('users', user);
                }
            }
            if (data.products) {
                for (const product of data.products) {
                    await put('products', product);
                }
            }
            if (data.sales) {
                for (const sale of data.sales) {
                    await put('sales', sale);
                }
            }
            if (data.expenses) {
                for (const expense of data.expenses) {
                    await put('expenses', expense);
                }
            }
            console.log('✓ Data imported');
        } catch (error) {
            console.error('Error importing data:', error);
            throw error;
        }
    };

    return {
        init,
        put,
        get,
        getAll,
        query,
        delete: delete_,
        clear,
        getByDateRange,
        seedInitialData,
        exportData,
        importData
    };
})();
