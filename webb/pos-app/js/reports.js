/**
 * REPORTS.JS - Reporting and Analytics
 * Generates various reports and analytics
 */

const ReportsModule = (() => {
    /**
     * Generate P&L Report
     */
    const generateProfitAndLoss = async (startDate, endDate) => {
        try {
            const salesStats = await SalesModule.getSalesStatistics(startDate, endDate);
            const expensesStats = await ExpensesModule.getSummary(startDate, endDate);

            const grossProfit = salesStats.totalSales - salesStats.totalCost;
            const netProfit = grossProfit - expensesStats.total;
            const profitMargin = salesStats.totalSales > 0 ? 
                (netProfit / salesStats.totalSales * 100).toFixed(2) : 0;

            return {
                period: {
                    startDate: UI.formatDate(startDate),
                    endDate: UI.formatDate(endDate)
                },
                revenue: {
                    totalSales: salesStats.totalSales,
                    discount: -salesStats.totalDiscount
                },
                costOfGoodsSold: salesStats.totalCost,
                grossProfit,
                expenses: expensesStats.total,
                netProfit,
                profitMargin,
                transactions: salesStats.totalTransactions,
                expenseItems: expensesStats.count
            };
        } catch (error) {
            console.error('Error generating P&L report:', error);
            throw error;
        }
    };

    /**
     * Generate Sales Report
     */
    const generateSalesReport = async (startDate, endDate) => {
        try {
            const salesStats = await SalesModule.getSalesStatistics(startDate, endDate);

            return {
                period: {
                    startDate: UI.formatDate(startDate),
                    endDate: UI.formatDate(endDate)
                },
                summary: {
                    totalSales: salesStats.totalSales,
                    totalTransactions: salesStats.totalTransactions,
                    averageTransaction: salesStats.averageTransaction,
                    totalDiscount: salesStats.totalDiscount
                },
                paymentBreakdown: salesStats.paymentBreakdown,
                topProducts: salesStats.topProducts
            };
        } catch (error) {
            console.error('Error generating sales report:', error);
            throw error;
        }
    };

    /**
     * Generate Expense Report
     */
    const generateExpenseReport = async (startDate, endDate) => {
        try {
            const expensesStats = await ExpensesModule.getSummary(startDate, endDate);

            return {
                period: {
                    startDate: UI.formatDate(startDate),
                    endDate: UI.formatDate(endDate)
                },
                summary: {
                    totalExpenses: expensesStats.total,
                    itemCount: expensesStats.count,
                    averageExpense: expensesStats.average,
                    topCategory: expensesStats.topCategory
                },
                byCategory: expensesStats.byCategory
            };
        } catch (error) {
            console.error('Error generating expense report:', error);
            throw error;
        }
    };

    /**
     * Generate Daily Report
     */
    const generateDailyReport = async (date = new Date()) => {
        try {
            const dateStr = UI.formatDate(date);
            const dailySales = await SalesModule.getDailySalesTotal(date);
            const dailyExpenses = await ExpensesModule.getDailyExpensesTotal(date);
            const dailyProfit = dailySales - dailyExpenses;

            const salesToday = await SalesModule.getSalesByDate(date);
            const expensesToday = await ExpensesModule.getExpensesByDateRange(
                new Date(date).setHours(0, 0, 0, 0),
                new Date(date).setHours(23, 59, 59, 999)
            );

            return {
                date: dateStr,
                sales: {
                    total: dailySales,
                    transactions: salesToday.length,
                    average: salesToday.length > 0 ? (dailySales / salesToday.length).toFixed(2) : 0
                },
                expenses: {
                    total: dailyExpenses,
                    items: expensesToday.length
                },
                profit: {
                    gross: dailyProfit,
                    margin: dailySales > 0 ? ((dailyProfit / dailySales) * 100).toFixed(2) : 0
                }
            };
        } catch (error) {
            console.error('Error generating daily report:', error);
            throw error;
        }
    };

    /**
     * Generate Monthly Report
     */
    const generateMonthlyReport = async (year, month) => {
        try {
            const year_val = year || new Date().getFullYear();
            const month_val = month || (new Date().getMonth() + 1);

            const start = new Date(year_val, month_val - 1, 1);
            const end = new Date(year_val, month_val, 0);

            const plReport = await generateProfitAndLoss(start, end);
            const salesReport = await generateSalesReport(start, end);
            const expenseReport = await generateExpenseReport(start, end);

            return {
                month: `${month_val.toString().padStart(2, '0')}/${year_val}`,
                profitAndLoss: plReport,
                sales: salesReport,
                expenses: expenseReport
            };
        } catch (error) {
            console.error('Error generating monthly report:', error);
            throw error;
        }
    };

    /**
     * Generate Inventory Report
     */
    const generateInventoryReport = async () => {
        try {
            const products = await ProductsModule.getAllProducts();
            const lowStock = await ProductsModule.getLowStockProducts();

            const totalValue = products.reduce((sum, p) => 
                sum + (p.stockQuantity * p.sellingPrice), 0
            );
            const totalCost = products.reduce((sum, p) => 
                sum + (p.stockQuantity * p.costPrice), 0
            );

            return {
                totalProducts: products.length,
                totalItems: products.reduce((sum, p) => sum + p.stockQuantity, 0),
                totalValue,
                totalCost,
                averageValue: products.length > 0 ? (totalValue / products.length).toFixed(2) : 0,
                lowStockItems: lowStock.length,
                lowStockWarning: lowStock.slice(0, 10)
            };
        } catch (error) {
            console.error('Error generating inventory report:', error);
            throw error;
        }
    };

    /**
     * Export report to CSV
     */
    const exportReportCSV = (data, filename) => {
        try {
            const csv = convertToCSV(data);
            UI.downloadFile(csv, `${filename}.csv`, 'text/csv');
        } catch (error) {
            console.error('Error exporting report:', error);
            UI.showNotification('Failed to export report', 'error');
            throw error;
        }
    };

    /**
     * Convert object to CSV
     */
    const convertToCSV = (data) => {
        const flatData = flattenObject(data);
        const headers = Object.keys(flatData);
        const rows = [headers.join(',')];
        rows.push(Object.values(flatData).map(v => `"${v}"`).join(','));
        return rows.join('\n');
    };

    /**
     * Flatten nested object
     */
    const flattenObject = (obj, prefix = '') => {
        const flattened = {};
        for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
                const value = obj[key];
                const newKey = prefix ? `${prefix}_${key}` : key;
                if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
                    Object.assign(flattened, flattenObject(value, newKey));
                } else {
                    flattened[newKey] = value;
                }
            }
        }
        return flattened;
    };

    /**
     * Get dashboard metrics
     */
    const getDashboardMetrics = async () => {
        try {
            const today = new Date();
            const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

            const dailyReport = await generateDailyReport(today);
            const monthlyReport = await generateMonthlyReport(today.getFullYear(), today.getMonth() + 1);
            const inventoryReport = await generateInventoryReport();

            return {
                today: dailyReport,
                thisMonth: monthlyReport,
                inventory: inventoryReport
            };
        } catch (error) {
            console.error('Error getting dashboard metrics:', error);
            throw error;
        }
    };

    return {
        generateProfitAndLoss,
        generateSalesReport,
        generateExpenseReport,
        generateDailyReport,
        generateMonthlyReport,
        generateInventoryReport,
        exportReportCSV,
        getDashboardMetrics
    };
})();
