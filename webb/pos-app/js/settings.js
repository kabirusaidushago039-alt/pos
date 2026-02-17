/**
 * SETTINGS.JS - User Settings Management
 * Handles currency preferences, account settings, and data backup/restore
 */

const SettingsModule = (() => {
    const SETTINGS_KEY = 'pos_settings';
    const DEFAULT_CURRENCY = 'INR';
    const CURRENCY_SYMBOLS = {
        'USD': '$',
        'EUR': '€',
        'GBP': '£',
        'INR': '₹',
        'JPY': '¥',
        'AUD': 'A$',
        'CAD': 'C$',
        'CHF': 'CHF',
        'CNY': '¥',
        'SEK': 'kr',
        'NZD': 'NZ$',
        'MXN': '$',
        'SGD': 'S$',
        'HKD': 'HK$',
        'NOK': 'kr',
        'KRW': '₩',
        'TRY': '₺',
        'RUB': '₽',
        'BRL': 'R$',
        'NGN': '₦'
    };

    /**
     * Get all settings
     */
    const getSettings = () => {
        const settings = localStorage.getItem(SETTINGS_KEY);
        return settings ? JSON.parse(settings) : getDefaultSettings();
    };

    /**
     * Get default settings
     */
    const getDefaultSettings = () => {
        return {
            currency: DEFAULT_CURRENCY,
            currencySymbol: CURRENCY_SYMBOLS[DEFAULT_CURRENCY],
            language: 'en',
            theme: 'light',
            notifications: true,
            autoBackup: true,
            backupFrequency: 'weekly'
        };
    };

    /**
     * Update settings
     */
    const updateSettings = (updates) => {
        try {
            const current = getSettings();
            const updated = { ...current, ...updates };
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
            console.log('✓ Settings updated');
            return updated;
        } catch (error) {
            console.error('Error updating settings:', error);
            throw error;
        }
    };

    /**
     * Get currency symbol
     */
    const getCurrencySymbol = () => {
        const settings = getSettings();
        return settings.currencySymbol || CURRENCY_SYMBOLS[DEFAULT_CURRENCY];
    };

    /**
     * Set currency
     */
    const setCurrency = (currencyCode) => {
        if (!CURRENCY_SYMBOLS[currencyCode]) {
            return { success: false, message: 'Invalid currency code' };
        }
        try {
            updateSettings({
                currency: currencyCode,
                currencySymbol: CURRENCY_SYMBOLS[currencyCode]
            });
            return { success: true, message: 'Currency updated successfully' };
        } catch (error) {
            return { success: false, message: error.message };
        }
    };

    /**
     * Get available currencies
     */
    const getAvailableCurrencies = () => {
        return Object.keys(CURRENCY_SYMBOLS).map(code => ({
            code,
            symbol: CURRENCY_SYMBOLS[code],
            name: `${code} - ${CURRENCY_SYMBOLS[code]}`
        }));
    };

    /**
     * Change password
     */
    const changePassword = async (username, oldPassword, newPassword) => {
        try {
            const users = await Database.getAll('users');
            const user = users.find(u => u.username === username);

            if (!user) {
                return { success: false, message: 'User not found' };
            }

            if (user.password !== oldPassword) {
                return { success: false, message: 'Old password is incorrect' };
            }

            if (newPassword.length < 6) {
                return { success: false, message: 'Password must be at least 6 characters' };
            }

            user.password = newPassword;
            await Database.put('users', user);
            return { success: true, message: 'Password changed successfully' };
        } catch (error) {
            console.error('Error changing password:', error);
            return { success: false, message: 'Failed to change password' };
        }
    };

    /**
     * Change username
     */
    const changeUsername = async (currentUsername, currentPassword, newUsername) => {
        try {
            const users = await Database.getAll('users');
            const user = users.find(u => u.username === currentUsername);

            if (!user) {
                return { success: false, message: 'User not found' };
            }

            if (user.password !== currentPassword) {
                return { success: false, message: 'Password is incorrect' };
            }

            // Check if new username already exists
            const existingUser = users.find(u => u.username === newUsername);
            if (existingUser) {
                return { success: false, message: 'Username already exists' };
            }

            if (newUsername.length < 3) {
                return { success: false, message: 'Username must be at least 3 characters' };
            }

            // Update user
            user.username = newUsername;
            await Database.put('users', user);

            // Update session
            const session = AuthSystem.getSession();
            session.username = newUsername;
            sessionStorage.setItem('pos_session', JSON.stringify(session));

            return { success: true, message: 'Username changed successfully' };
        } catch (error) {
            console.error('Error changing username:', error);
            return { success: false, message: 'Failed to change username' };
        }
    };

    /**
     * Create backup
     */
    const createBackup = async () => {
        try {
            const data = {
                backup: {
                    version: '1.0',
                    timestamp: new Date().toISOString(),
                    database: {}
                }
            };

            // Backup all database stores
            const stores = ['users', 'products', 'sales', 'expenses'];
            for (const store of stores) {
                data.backup.database[store] = await Database.getAll(store);
            }

            // Backup settings
            data.backup.settings = getSettings();

            return {
                success: true,
                data: data,
                filename: `pos-backup-${new Date().toISOString().split('T')[0]}.json`
            };
        } catch (error) {
            console.error('Error creating backup:', error);
            return { success: false, message: 'Failed to create backup' };
        }
    };

    /**
     * Restore backup
     */
    const restoreBackup = async (backupData) => {
        try {
            // Validate backup data
            if (!backupData.backup || !backupData.backup.database) {
                return { success: false, message: 'Invalid backup file' };
            }

            // Restore each database store
            for (const [storeName, records] of Object.entries(backupData.backup.database)) {
                for (const record of records) {
                    await Database.put(storeName, record);
                }
            }

            // Restore settings if available
            if (backupData.backup.settings) {
                updateSettings(backupData.backup.settings);
            }

            return {
                success: true,
                message: `Backup restored successfully. ${Object.keys(backupData.backup.database).length} tables restored.`
            };
        } catch (error) {
            console.error('Error restoring backup:', error);
            return { success: false, message: 'Failed to restore backup' };
        }
    };

    /**
     * Download backup file
     */
    const downloadBackup = async () => {
        try {
            const backup = await createBackup();
            if (!backup.success) {
                return backup;
            }

            const dataStr = JSON.stringify(backup.data, null, 2);
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(dataBlob);
            const link = document.createElement('a');
            link.href = url;
            link.download = backup.filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);

            return {
                success: true,
                message: `Backup downloaded successfully as ${backup.filename}`
            };
        } catch (error) {
            console.error('Error downloading backup:', error);
            return { success: false, message: 'Failed to download backup' };
        }
    };

    /**
     * Upload and restore backup
     */
    const uploadBackup = (file) => {
        return new Promise((resolve) => {
            const reader = new FileReader();

            reader.onload = async (e) => {
                try {
                    const backupData = JSON.parse(e.target.result);
                    const result = await restoreBackup(backupData);
                    resolve(result);
                } catch (error) {
                    resolve({
                        success: false,
                        message: 'Invalid file format. Please select a valid backup file.'
                    });
                }
            };

            reader.onerror = () => {
                resolve({
                    success: false,
                    message: 'Failed to read file'
                });
            };

            reader.readAsText(file);
        });
    };

    /**
     * Set business name
     */
    const setBusinessName = (name) => {
        try {
            updateSettings({ businessName: name });
            return { success: true, message: 'Business name updated' };
        } catch (error) {
            return { success: false, message: error.message };
        }
    };

    /**
     * Get business name
     */
    const getBusinessName = () => {
        const settings = getSettings();
        return settings.businessName || 'POS App';
    };

    /**
     * Set business logo
     */
    const setBusinessLogo = (base64String) => {
        try {
            updateSettings({ businessLogo: base64String });
            return { success: true, message: 'Business logo updated' };
        } catch (error) {
            return { success: false, message: error.message };
        }
    };

    /**
     * Get business logo
     */
    const getBusinessLogo = () => {
        const settings = getSettings();
        return settings.businessLogo || '';
    };

    /**
     * Set business phone
     */
    const setBusinessPhone = (phone) => {
        try {
            updateSettings({ businessPhone: phone });
            return { success: true, message: 'Business phone updated' };
        } catch (error) {
            return { success: false, message: error.message };
        }
    };

    /**
     * Get business phone
     */
    const getBusinessPhone = () => {
        const settings = getSettings();
        return settings.businessPhone || '';
    };

    /**
     * Set business address
     */
    const setBusinessAddress = (address) => {
        try {
            updateSettings({ businessAddress: address });
            return { success: true, message: 'Business address updated' };
        } catch (error) {
            return { success: false, message: error.message };
        }
    };

    /**
     * Get business address
     */
    const getBusinessAddress = () => {
        const settings = getSettings();
        return settings.businessAddress || '';
    };

    return {
        getSettings,
        getDefaultSettings,
        updateSettings,
        getCurrencySymbol,
        setCurrency,
        getAvailableCurrencies,
        changePassword,
        changeUsername,
        createBackup,
        restoreBackup,
        downloadBackup,
        uploadBackup,
        setBusinessName,
        getBusinessName,
        setBusinessLogo,
        getBusinessLogo,
        setBusinessPhone,
        getBusinessPhone,
        setBusinessAddress,
        getBusinessAddress,
        CURRENCY_SYMBOLS
    };
})();
