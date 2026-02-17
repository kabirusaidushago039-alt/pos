/**
 * MODAL.JS - Modal Component
 * Reusable modal dialog system
 */

const ModalComponent = (() => {
    /**
     * Create and show modal
     */
    const create = (title, content, options = {}) => {
        const {
            size = 'md',
            buttons = [],
            onClose = null,
            closeOnOverlay = true
        } = options;

        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';

        const modal = document.createElement('div');
        modal.className = `modal modal-${size}`;

        // Header
        const header = document.createElement('div');
        header.className = 'modal-header';
        header.innerHTML = `
            <h2>${title}</h2>
            <button class="modal-close-btn">✕</button>
        `;

        // Body
        const body = document.createElement('div');
        body.className = 'modal-body';
        if (typeof content === 'string') {
            body.innerHTML = content;
        } else {
            body.appendChild(content);
        }

        // Footer with buttons
        let footer = null;
        if (buttons.length > 0) {
            footer = document.createElement('div');
            footer.className = 'modal-footer';
            buttons.forEach(btn => {
                const button = document.createElement('button');
                button.textContent = btn.label;
                button.className = btn.class || 'btn btn-secondary';
                button.onclick = () => {
                    if (btn.action) btn.action();
                    close();
                };
                footer.appendChild(button);
            });
        }

        modal.appendChild(header);
        modal.appendChild(body);
        if (footer) modal.appendChild(footer);
        overlay.appendChild(modal);

        const close = () => {
            overlay.remove();
            if (onClose) onClose();
        };

        // Close button
        header.querySelector('.modal-close-btn').onclick = close;

        // Close on overlay click
        if (closeOnOverlay) {
            overlay.onclick = (e) => {
                if (e.target === overlay) close();
            };
        }

        document.body.appendChild(overlay);
        return { overlay, modal, body, close };
    };

    /**
     * Form modal
     */
    const createForm = (title, fields, onSubmit) => {
        const form = document.createElement('form');

        fields.forEach(field => {
            const group = document.createElement('div');
            group.className = 'form-group';

            const label = document.createElement('label');
            label.htmlFor = field.name;
            label.textContent = field.label;

            let input;
            if (field.type === 'textarea') {
                input = document.createElement('textarea');
            } else if (field.type === 'select') {
                input = document.createElement('select');
                field.options.forEach(opt => {
                    const option = document.createElement('option');
                    option.value = opt.value;
                    option.textContent = opt.label;
                    input.appendChild(option);
                });
            } else {
                input = document.createElement('input');
                input.type = field.type || 'text';
            }

            input.name = field.name;
            input.id = field.name;
            input.required = field.required || false;
            if (field.value) input.value = field.value;

            group.appendChild(label);
            group.appendChild(input);
            form.appendChild(group);
        });

        const buttons = [
            {
                label: 'Cancel',
                class: 'btn btn-secondary',
                action: null
            },
            {
                label: 'Submit',
                class: 'btn btn-primary',
                action: () => {
                    const formData = UI.getFormData(form);
                    if (onSubmit) onSubmit(formData);
                }
            }
        ];

        return create(title, form, { buttons });
    };

    /**
     * Confirm modal
     */
    const createConfirm = (message, onConfirm, onCancel = null) => {
        const buttons = [
            {
                label: 'Cancel',
                class: 'btn btn-secondary',
                action: onCancel
            },
            {
                label: 'Confirm',
                class: 'btn btn-primary',
                action: onConfirm
            }
        ];

        return create('Confirm', message, { buttons });
    };

    /**
     * Alert modal
     */
    const createAlert = (title, message) => {
        const buttons = [
            {
                label: 'OK',
                class: 'btn btn-primary',
                action: null
            }
        ];

        return create(title, message, { buttons, size: 'sm' });
    };

    /**
     * Product form modal
     */
    const createProductForm = (product = null, onSubmit = null) => {
        const fields = [
            { name: 'name', label: 'Product Name', type: 'text', required: true, value: product?.name },
            { name: 'barcode', label: 'Barcode/SKU', type: 'text', required: true, value: product?.barcode },
            { name: 'category', label: 'Category', type: 'text', required: true, value: product?.category },
            { name: 'costPrice', label: 'Cost Price', type: 'number', required: true, value: product?.costPrice },
            { name: 'sellingPrice', label: 'Selling Price', type: 'number', required: true, value: product?.sellingPrice },
            { name: 'stockQuantity', label: 'Stock Quantity', type: 'number', required: true, value: product?.stockQuantity },
            { name: 'lowStockThreshold', label: 'Low Stock Threshold', type: 'number', required: false, value: product?.lowStockThreshold }
        ];

        return createForm(
            product ? 'Edit Product' : 'Add Product',
            fields,
            onSubmit
        );
    };

    /**
     * Expense form modal
     */
    const createExpenseForm = (expense = null, onSubmit = null) => {
        const fields = [
            { name: 'title', label: 'Expense Title', type: 'text', required: true, value: expense?.title },
            { 
                name: 'category', 
                label: 'Category', 
                type: 'select', 
                required: true,
                value: expense?.category,
                options: ExpensesModule.getCategories().map(cat => ({ value: cat, label: cat }))
            },
            { name: 'amount', label: 'Amount', type: 'number', required: true, value: expense?.amount },
            { name: 'date', label: 'Date', type: 'date', required: true, value: expense?.date },
            { name: 'note', label: 'Note', type: 'textarea', required: false, value: expense?.note }
        ];

        return createForm(
            expense ? 'Edit Expense' : 'Add Expense',
            fields,
            onSubmit
        );
    };

    return {
        create,
        createForm,
        createConfirm,
        createAlert,
        createProductForm,
        createExpenseForm
    };
})();
