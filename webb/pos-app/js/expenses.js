/**
 * EXPENSES.JS - Expense Management
 * Handles expense tracking and categorization
 */

const ExpensesModule = (() => {
    const CATEGORIES = [
        'Rent',
        'Utilities',
        'Inventory',
        'Salaries',
        'Marketing',
        'Maintenance',
        'Transportation',
        'Miscellaneous'
    ];

    /**
     * Add expense
     */
    const addExpense = async (expenseData) => {
        try {
            const expense = {
                id: UI.generateId(),
                title: expenseData.title,
                amount: parseFloat(expenseData.amount),
                category: expenseData.category,
                note: expenseData.note || '',
                date: expenseData.date || new Date(),
                createdAt: new Date(),
                recurring: expenseData.recurring || false
            };

            await Database.put('expenses', expense);
            UI.showNotification('Expense added successfully', 'success');
            return expense;
        } catch (error) {
            console.error('Error adding expense:', error);
            UI.showNotification('Failed to add expense', 'error');
            throw error;
        }
    };

    /**
     * Update expense
     */
    const updateExpense = async (id, expenseData) => {
        try {
            const expense = await Database.get('expenses', id);
            if (!expense) throw new Error('Expense not found');

            const updated = {
                ...expense,
                title: expenseData.title,
                amount: parseFloat(expenseData.amount),
                category: expenseData.category,
                note: expenseData.note || '',
                date: expenseData.date || expense.date,
                updatedAt: new Date()
            };

            await Database.put('expenses', updated);
            UI.showNotification('Expense updated successfully', 'success');
            return updated;
        } catch (error) {
            console.error('Error updating expense:', error);
            UI.showNotification('Failed to update expense', 'error');
            throw error;
        }
    };

    /**
     * Delete expense
     */
    const deleteExpense = async (id) => {
        try {
            const confirmed = await UI.showConfirm('Are you sure you want to delete this expense?');
            if (!confirmed) return false;

            await Database.delete('expenses', id);
            UI.showNotification('Expense deleted successfully', 'success');
            return true;
        } catch (error) {
            console.error('Error deleting expense:', error);
            UI.showNotification('Failed to delete expense', 'error');
            throw error;
        }
    };

    /**
     * Get expense by ID
     */
    const getExpense = async (id) => {
        try {
            return await Database.get('expenses', id);
        } catch (error) {
            console.error('Error fetching expense:', error);
            throw error;
        }
    };

    /**
     * Get all expenses
     */
    const getAllExpenses = async () => {
        try {
            return await Database.getAll('expenses');
        } catch (error) {
            console.error('Error fetching expenses:', error);
            throw error;
        }
    };

    /**
     * Get expenses by date range
     */
    const getExpensesByDateRange = async (startDate, endDate) => {
        try {
            const allExpenses = await getAllExpenses();
            const start = new Date(startDate);
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);

            return allExpenses.filter(expense => {
                const expenseDate = new Date(expense.date);
                return expenseDate >= start && expenseDate <= end;
            });
        } catch (error) {
            console.error('Error fetching expenses by date range:', error);
            throw error;
        }
    };

    /**
     * Get daily expenses total
     */
    const getDailyExpensesTotal = async (date = new Date()) => {
        try {
            const start = new Date(date);
            start.setHours(0, 0, 0, 0);
            const end = new Date(date);
            end.setHours(23, 59, 59, 999);

            const expenses = await getExpensesByDateRange(start, end);
            return expenses.reduce((sum, expense) => sum + expense.amount, 0);
        } catch (error) {
            console.error('Error calculating daily expenses:', error);
            throw error;
        }
    };

    /**
     * Get monthly expenses
     */
    const getMonthlyExpenses = async (year = new Date().getFullYear(), month = new Date().getMonth() + 1) => {
        try {
            const allExpenses = await getAllExpenses();
            
            return allExpenses.filter(expense => {
                const expenseDate = new Date(expense.date);
                return expenseDate.getFullYear() === year && 
                       (expenseDate.getMonth() + 1) === month;
            });
        } catch (error) {
            console.error('Error fetching monthly expenses:', error);
            throw error;
        }
    };

    /**
     * Get expenses by category
     */
    const getByCategory = async (category) => {
        try {
            const expenses = await getAllExpenses();
            return expenses.filter(expense => expense.category === category);
        } catch (error) {
            console.error('Error fetching expenses by category:', error);
            throw error;
        }
    };

    /**
     * Get expense summary
     */
    const getSummary = async (startDate, endDate) => {
        try {
            const expenses = await getExpensesByDateRange(startDate, endDate);
            const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);

            const byCategory = {};
            CATEGORIES.forEach(cat => byCategory[cat] = 0);

            expenses.forEach(expense => {
                if (byCategory.hasOwnProperty(expense.category)) {
                    byCategory[expense.category] += expense.amount;
                }
            });

            return {
                total,
                count: expenses.length,
                average: expenses.length > 0 ? (total / expenses.length).toFixed(2) : 0,
                byCategory,
                topCategory: Object.keys(byCategory).reduce((a, b) => 
                    byCategory[a] > byCategory[b] ? a : b, Object.keys(byCategory)[0])
            };
        } catch (error) {
            console.error('Error getting expense summary:', error);
            throw error;
        }
    };

    /**
     * Export expenses
     */
    const exportExpenses = async () => {
        try {
            const expenses = await getAllExpenses();
            UI.downloadFile(expenses, `expenses-${UI.formatDate(new Date())}.json`);
        } catch (error) {
            console.error('Error exporting expenses:', error);
            UI.showNotification('Failed to export expenses', 'error');
            throw error;
        }
    };

    /**
     * Get categories
     */
    const getCategories = () => {
        return [...CATEGORIES];
    };

    return {
        addExpense,
        updateExpense,
        deleteExpense,
        getExpense,
        getAllExpenses,
        getExpensesByDateRange,
        getDailyExpensesTotal,
        getMonthlyExpenses,
        getByCategory,
        getSummary,
        exportExpenses,
        getCategories
    };
})();
