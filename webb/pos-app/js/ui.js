/**
 * UI.JS - UI Utilities and Helper Functions
 * Handles DOM manipulation, notifications, formatting, etc.
 */

const UI = (() => {
    /**
     * Format currency
     */
    const formatCurrency = (amount) => {
        // Use currency from settings if available, otherwise default to ₹
        const currencySymbol = typeof SettingsModule !== 'undefined' 
            ? SettingsModule.getCurrencySymbol() 
            : '₹';
        
        return currencySymbol + parseFloat(amount).toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    };

    /**
     * Format date
     */
    const formatDate = (date) => {
        if (!(date instanceof Date)) date = new Date(date);
        return date.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    /**
     * Format time
     */
    const formatTime = (date) => {
        if (!(date instanceof Date)) date = new Date(date);
        return date.toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    /**
     * Show notification
     */
    const showNotification = (message, type = 'info', duration = 3000) => {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            background: var(--${type === 'success' ? 'success' : type === 'error' ? 'error' : 'info'});
            color: white;
            border-radius: var(--radius-lg);
            box-shadow: var(--shadow-lg);
            z-index: calc(var(--z-notification) + 1);
            animation: slideInRight 300ms ease;
        `;

        document.body.appendChild(notification);
        setTimeout(() => notification.remove(), duration);
    };

    /**
     * Show confirm dialog
     */
    const showConfirm = (message) => {
        return new Promise((resolve) => {
            const confirmed = confirm(message);
            resolve(confirmed);
        });
    };

    /**
     * Debounce function
     */
    const debounce = (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    };

    /**
     * Throttle function
     */
    const throttle = (func, limit) => {
        let inThrottle;
        return function(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    };

    /**
     * Generate unique ID
     */
    const generateId = () => {
        return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
    };

    /**
     * Validate email
     */
    const isValidEmail = (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    /**
     * Validate barcode
     */
    const isValidBarcode = (barcode) => {
        return barcode.length >= 5 && barcode.length <= 20;
    };

    /**
     * Get element or create if not exists
     */
    const getOrCreate = (id, type = 'div') => {
        let element = document.getElementById(id);
        if (!element) {
            element = document.createElement(type);
            element.id = id;
        }
        return element;
    };

    /**
     * Clear form
     */
    const clearForm = (formElement) => {
        if (formElement.reset) {
            formElement.reset();
        } else {
            formElement.querySelectorAll('input, textarea, select').forEach(field => {
                if (field.type === 'checkbox' || field.type === 'radio') {
                    field.checked = false;
                } else {
                    field.value = '';
                }
            });
        }
    };

    /**
     * Get form data as object
     */
    const getFormData = (formElement) => {
        const formData = new FormData(formElement);
        const data = {};
        for (let [key, value] of formData) {
            data[key] = value;
        }
        return data;
    };

    /**
     * Print receipt
     */
    const printReceipt = (receiptHTML) => {
        const printWindow = window.open('', '_blank');
        printWindow.document.write(receiptHTML);
        printWindow.document.close();
        printWindow.focus();
        printWindow.print();
    };

    /**
     * Download file
     */
    const downloadFile = (data, filename, type = 'application/json') => {
        const blob = new Blob([typeof data === 'string' ? data : JSON.stringify(data)], { type });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    /**
     * Show loading state
     */
    const showLoading = (element, show = true) => {
        if (show) {
            element.dataset.originalContent = element.innerHTML;
            element.innerHTML = '<span style="display: inline-block; width: 16px; height: 16px; border: 2px solid rgba(255,255,255,.3); border-radius: 50%; border-top-color: white; animation: spin 1s linear infinite;"></span> Loading...';
            element.disabled = true;
        } else {
            element.innerHTML = element.dataset.originalContent || '';
            element.disabled = false;
        }
    };

    /**
     * Animate number increment
     */
    const animateNumber = (element, startValue, endValue, duration = 1000) => {
        const startTime = performance.now();
        
        const animate = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const value = Math.floor(startValue + (endValue - startValue) * progress);
            element.textContent = formatCurrency(value);
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };
        
        requestAnimationFrame(animate);
    };

    /**
     * Create badge element
     */
    const createBadge = (text, color = 'primary') => {
        const badge = document.createElement('span');
        badge.className = `badge badge-${color}`;
        badge.textContent = text;
        badge.style.cssText = `
            display: inline-block;
            padding: 0.25rem 0.75rem;
            background: var(--${color});
            color: white;
            border-radius: var(--radius-sm);
            font-size: 0.75rem;
            font-weight: 600;
        `;
        return badge;
    };

    return {
        formatCurrency,
        formatDate,
        formatTime,
        showNotification,
        showConfirm,
        debounce,
        throttle,
        generateId,
        isValidEmail,
        isValidBarcode,
        getOrCreate,
        clearForm,
        getFormData,
        printReceipt,
        downloadFile,
        showLoading,
        animateNumber,
        createBadge
    };
})();

// Add CSS for animations
const style = document.createElement('style');
style.textContent = `
    @keyframes spin {
        to { transform: rotate(360deg); }
    }
    @keyframes slideInRight {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
`;
document.head.appendChild(style);
