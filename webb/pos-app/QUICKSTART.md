# 🚀 QUICK START GUIDE - POS App

## Getting Started in 3 Steps

### Step 1: Start a Local Server

**Option A: Python**
```bash
# Open terminal/cmd in the pos-app folder
python -m http.server 8000
```

**Option B: Node.js**
```bash
npx http-server
```

**Option C: PHP**
```bash
php -S localhost:8000
```

### Step 2: Open in Browser

Navigate to: **http://localhost:8000**

You'll see the login page.

### Step 3: Login with Demo Credentials

**Admin Account:**
- Username: `admin`
- Password: `admin123`

**Cashier Account:**
- Username: `cashier`  
- Password: `cashier123`

---

## 📍 What You Can Do

### For Admin Users
✓ Add/Edit/Delete Products  
✓ View all Reports  
✓ Manage Users  
✓ View Inventory  
✓ Create Sales  

### For Cashier Users
✓ Create Sales  
✓ View Dashboard  
✓ Print Receipts  
✓ Add Expenses  

---

## 🎮 Main Features to Try

### 1. Add a Product
1. Go to **Products** tab
2. Click **+ Add Product** button
3. Fill in the form:
   - Name: "Test Product"
   - Barcode: "123456"
   - Category: "Test"
   - Cost: 100
   - Selling: 150
   - Stock: 50
4. Click Submit

### 2. Create a Sale
1. Go to **Sales** tab
2. Search for a product or click on it
3. Adjust quantity with +/- buttons
4. Click "Complete Order"
5. View receipt and print if needed

### 3. Add an Expense
1. Go to **Expenses** tab
2. Click **+ Add Expense**
3. Fill details (title, amount, category, date)
4. Submit

### 4. View Reports
1. Go to **Reports** tab
2. Select date range
3. Click "Generate Report"
4. View Profit & Loss, Sales, Expenses

### 5. View Dashboard
1. Click **Dashboard** to see:
   - Today's Sales
   - Today's Expenses
   - Today's Profit
   - Low Stock Items
   - Monthly Charts

---

## 📱 Install as PWA (App)

1. Click the **Install button** in browser address bar
2. Or: Menu → Install App
3. App installs to home screen
4. Works like native app!

---

## 💡 Tips & Tricks

- **Barcode Scanner**: Type barcode in product search and press Enter
- **Keyboard Shortcuts**: Use Tab to navigate forms quickly
- **Mobile Friendly**: Rotate phone to see different layouts
- **Offline Mode**: Works without internet - data saved locally
- **Auto-save**: Any data entered is automatically saved
- **Receipt Print**: Click "Complete Order" then "Print" button

---

## 🔑 Key Pages

| Page | What You Can Do |
|------|-----------------|
| **Dashboard** | See daily/monthly stats and metrics |
| **Sales** | Add items to cart and checkout |
| **Products** | Manage product inventory |
| **Expenses** | Track business expenses |
| **Reports** | Generate P&L and analytics |

---

## ⚙️ First Time Setup (Adding Sample Data)

Want test data? Add a few products:

**Product 1:**
- Name: Laptop
- Barcode: 9001
- Category: Electronics
- Cost: 30,000
- Selling: 45,000
- Stock: 5

**Product 2:**
- Name: Mouse
- Barcode: 9002
- Category: Accessories
- Cost: 200
- Selling: 350
- Stock: 50

**Product 3:**
- Name: Keyboard
- Barcode: 9003
- Category: Accessories
- Cost: 500
- Selling: 800
- Stock: 30

---

## ❓ FAQ

**Q: Where is my data stored?**  
A: In your browser's IndexedDB (local storage on your device)

**Q: Can I backup my data?**  
A: Future feature - for now, export from Reports

**Q: Can multiple users access?**  
A: Current session only - future for multi-user sync

**Q: What if I clear browser data?**  
A: Data will be lost. Future cloud backup coming

**Q: Does it work offline?**  
A: Yes! 100% offline-first - works without internet

**Q: Can I use on mobile?**  
A: Yes! Install as PWA app on mobile

---

## 🐛 Common Issues

**App not loading?**
- Clear browser cache (Ctrl+Shift+Delete)
- Close and reopen browser
- Try different browser

**Service worker not working?**
- Make sure you're on http://localhost (not file://)
- Check DevTools → Application → Service Workers

**Data not showing?**
- Refresh page (F5)
- Check browser console for errors
- Clear IndexedDB and reload

---

## 📚 Next Steps

1. ✓ Explore all tabs and features
2. ✓ Try creating sales and viewing receipts
3. ✓ Generate some test reports
4. ✓ Install as PWA app
5. ✓ Test offline mode
6. ✓ Share feedback!

---

## 🎯 Production Deployment

When ready for production:

1. Get SSL certificate (HTTPS)
2. Upload to hosting (Netlify, Vercel, etc.)
3. Configure service worker
4. Test on real devices
5. Create backup system
6. Set up data persistence

---

**Need Help?** Check README.md for detailed documentation  
**Version:** 1.0 MVP  
**Status:** Ready to Use ✅
