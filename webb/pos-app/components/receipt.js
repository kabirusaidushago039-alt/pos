/**
 * RECEIPT.JS - Receipt Component
 * Handles receipt generation and printing
 */

const ReceiptComponent = (() => {
    /**
     * Generate receipt HTML
     */
    const generateReceiptHTML = (sale) => {
        // Get business info from settings
        const businessName = SettingsModule.getBusinessName();
        const businessPhone = SettingsModule.getBusinessPhone();
        const businessAddress = SettingsModule.getBusinessAddress();
        const businessLogo = SettingsModule.getBusinessLogo();

        let itemsHTML = sale.items.map(item => `
            <tr>
                <td>${item.name}</td>
                <td style="text-align: right;">${item.quantity}</td>
                <td style="text-align: right;">${UI.formatCurrency(item.price)}</td>
                <td style="text-align: right;">${UI.formatCurrency(item.price * item.quantity)}</td>
            </tr>
        `).join('');

        const receiptHTML = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>Receipt</title>
                <style>
                    body {
                        font-family: Arial, sans-serif;
                        max-width: 80mm;
                        margin: 0;
                        padding: 0;
                        background: white;
                    }
                    .receipt {
                        padding: 20px;
                        background: white;
                    }
                    h1 {
                        text-align: center;
                        font-size: 18px;
                        margin: 0 0 5px 0;
                    }
                    .header-info {
                        text-align: center;
                        font-size: 11px;
                        margin-bottom: 20px;
                        border-bottom: 2px dashed #000;
                        padding-bottom: 10px;
                    }
                    .receipt-info {
                        font-size: 10px;
                        margin-bottom: 15px;
                    }
                    .receipt-info div {
                        margin: 2px 0;
                    }
                    table {
                        width: 100%;
                        font-size: 10px;
                        margin: 15px 0;
                        border-collapse: collapse;
                    }
                    th {
                        background: #f0f0f0;
                        padding: 5px;
                        text-align: left;
                        font-weight: bold;
                        border-bottom: 1px dashed #000;
                    }
                    td {
                        padding: 5px;
                        border-bottom: 1px dotted #ccc;
                    }
                    .totals {
                        font-size: 11px;
                        margin: 15px 0;
                        border-top: 2px dashed #000;
                        border-bottom: 2px dashed #000;
                        padding: 10px 0;
                    }
                    .total-row {
                        display: flex;
                        justify-content: space-between;
                        margin: 5px 0;
                    }
                    .total-final {
                        font-weight: bold;
                        font-size: 14px;
                        margin-top: 10px;
                    }
                    .footer {
                        text-align: center;
                        font-size: 9px;
                        margin-top: 20px;
                        padding-top: 10px;
                        border-top: 1px dashed #000;
                    }
                    .receipt-logo {
                        text-align: center;
                        margin-bottom: 10px;
                    }
                    .receipt-logo img {
                        max-width: 30mm;
                        max-height: 20mm;
                        width: auto;
                        height: auto;
                        object-fit: contain;
                        display: block;
                        margin: 0 auto;
                    }
                    @media print {
                        body { margin: 0; padding: 0; }
                        .receipt { padding: 0; }
                    }
                </style>
            </head>
            <body>
                <div class="receipt">
                    ${businessLogo ? `<div class="receipt-logo"><img src="${businessLogo}" alt="Business Logo"></div>` : ''}
                    <h1>${businessName}</h1>
                    <div class="header-info">
                        ${businessAddress ? `<div>${businessAddress}</div>` : ''}
                        ${businessPhone ? `<div>${businessPhone}</div>` : ''}
                    </div>

                    <div class="receipt-info">
                        <div><strong>Receipt #:</strong> ${sale.id.substring(0, 8).toUpperCase()}</div>
                        <div><strong>Date:</strong> ${UI.formatDate(sale.createdAt)}</div>
                        <div><strong>Time:</strong> ${UI.formatTime(sale.createdAt)}</div>
                        <div><strong>Cashier:</strong> ${sale.cashierInfo?.name || 'Unknown'}</div>
                        <div><strong>Payment:</strong> ${sale.paymentType?.toUpperCase()}</div>
                    </div>

                    <table>
                        <thead>
                            <tr>
                                <th>Item</th>
                                <th style="text-align: right;">Qty</th>
                                <th style="text-align: right;">Price</th>
                                <th style="text-align: right;">Total</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${itemsHTML}
                        </tbody>
                    </table>

                    <div class="totals">
                        <div class="total-row">
                            <span>Subtotal:</span>
                            <span>${UI.formatCurrency(sale.subtotal)}</span>
                        </div>
                        ${sale.discount > 0 ? `
                            <div class="total-row">
                                <span>Discount:</span>
                                <span>-${UI.formatCurrency(sale.discount)}</span>
                            </div>
                        ` : ''}
                        <div class="total-row total-final">
                            <span>TOTAL:</span>
                            <span>${UI.formatCurrency(sale.totalAmount)}</span>
                        </div>
                    </div>

                    <div class="footer">
                        <div>Thank you for your purchase!</div>
                        <div>Please visit again</div>
                        <div style="margin-top: 10px;">${new Date().toLocaleString()}</div>
                    </div>
                </div>
            </body>
            </html>
        `;

        return receiptHTML;
    };

    /**
     * Print receipt
     */
    const print = (sale) => {
        const receiptHTML = generateReceiptHTML(sale);
        UI.printReceipt(receiptHTML);
    };

    /**
     * Show receipt preview
     */
    const showPreview = (sale) => {
        const receiptHTML = generateReceiptHTML(sale);

        const preview = document.createElement('div');
        preview.style.cssText = `
            max-height: 600px;
            overflow-y: auto;
            border: 1px solid var(--border);
            border-radius: var(--radius-md);
            padding: 1rem;
            background: white;
        `;
        preview.innerHTML = `
            <iframe style="width: 100%; height: 600px; border: none; border-radius: var(--radius-md);" srcdoc="${receiptHTML.replace(/"/g, '&quot;')}"></iframe>
        `;

        const buttons = [
            {
                label: 'Print',
                class: 'btn btn-primary',
                action: () => print(sale)
            },
            {
                label: 'Close',
                class: 'btn btn-secondary',
                action: null
            }
        ];

        ModalComponent.create('Receipt Preview', preview, { buttons, size: 'md' });
    };

    /**
     * Download receipt as PDF
     */
    const downloadPDF = (sale) => {
        // Note: For production, use a proper PDF library like jsPDF
        // This is a placeholder for MVP
        UI.showNotification('PDF download coming soon', 'info');
    };

    /**
     * Email receipt
     */
    const emailReceipt = (sale, email) => {
        // Note: For production, implement with backend email service
        UI.showNotification('Email feature coming soon', 'info');
    };

    return {
        generateReceiptHTML,
        print,
        showPreview,
        downloadPDF,
        emailReceipt
    };
})();
