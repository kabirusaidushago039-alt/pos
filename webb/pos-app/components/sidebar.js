/**
 * SIDEBAR.JS - Sidebar Navigation Component
 * Handles navigation and mobile menu
 */

const SidebarComponent = (() => {
    const PAGES = [
        { id: 'dashboard', label: 'Dashboard', icon: '📊' },
        { id: 'sales', label: 'Sales', icon: '🛒' },
        { id: 'products', label: 'Products', icon: '📦' },
        { id: 'expenses', label: 'Expenses', icon: '💰' },
        { id: 'reports', label: 'Reports', icon: '📈' },
        { id: 'sales-history', label: 'Sales History', icon: '📄' },
        { id: 'settings', label: 'Settings', icon: '⚙️' }
    ];

    /**
     * Initialize sidebar
     */
    const init = () => {
        console.log('\n╔════════════════════════════════════╗');
        console.log('║  SIDEBAR COMPONENT INITIALIZING    ║');
        console.log('╚════════════════════════════════════╝\n');
        setupNavigation();
        setupMobileMenu();
        setupUserInfo();
        setupLogout();
        console.log('✓ Sidebar initialization complete\n');
    };

    /**
     * Setup navigation - Direct listener on each link
     */
    const setupNavigation = () => {
        console.log('🔧 SETUP NAV - Starting');
        
        const trySetup = () => {
            const navLinks = document.querySelectorAll('.nav-link');
            console.log(`✓ Found ${navLinks.length} nav links`);
            
            if (navLinks.length === 0) {
                console.warn('❌ NO NAV LINKS FOUND - Retrying...');
                setTimeout(trySetup, 50);
                return;
            }
            
            // List all nav links for debugging
            navLinks.forEach((link, i) => {
                const pageId = link.getAttribute('data-page');
                console.log(`  [${i}] data-page="${pageId}"`);
            });
            
            // Attach click listeners to each link
            navLinks.forEach((link) => {
                const pageId = link.getAttribute('data-page');
                
                // Add the listener - CAPTURE clicks on this link
                link.addEventListener('click', function(event) {
                    console.log(`\n🖱️ CLICK DETECTED on: ${pageId}`);
                    
                    // MUST prevent default before doing anything else
                    event.preventDefault();
                    if (event.stopPropagation) event.stopPropagation();
                    if (event.stopImmediatePropagation) event.stopImmediatePropagation();
                    
                    console.log(`✅ Calling navigateToPage('${pageId}')`);
                    navigateToPage(pageId);
                    
                    return false;
                });
            });
            
            console.log(`✓ Attached listeners to ${navLinks.length} nav links\n`);
        };
        
        // Start immediately or wait for document
        if (document.readyState === 'loading') {
            console.log('Document still loading, waiting...');
            setTimeout(trySetup, 100);
        } else {
            console.log('Document ready, setting up immediately');
            trySetup();
        }
    };

    /**
     * Navigate to page
     */
    const navigateToPage = (pageId) => {
        if (!pageId) {
            console.error('❌ navigateToPage called with no pageId');
            return;
        }
        
        console.log(`\n═══════════════════════════════════════`);
        console.log(`🚀 NAVIGATE TO PAGE: ${pageId}`);
        console.log(`═══════════════════════════════════════`);
        
        // 1. Hide all pages
        console.log(`\n1️⃣  Hiding all pages...`);
        const allPages = document.querySelectorAll('.page');
        console.log(`   Found ${allPages.length} pages total`);
        allPages.forEach((page, i) => {
            const had_active = page.classList.contains('active');
            page.classList.remove('active');
        });
        
        // 2. Show target page
        console.log(`\n2️⃣  Showing target page...`);
        const targetId = `${pageId}-page`;
        const targetPage = document.getElementById(targetId);
        
        if (!targetPage) {
            console.error(`❌ PAGE NOT FOUND: #${targetId}`);
            console.error(`   Available pages: ${Array.from(allPages).map(p => p.id).join(', ')}`);
            return;
        }
        targetPage.classList.add('active');
        const computedDisplay = window.getComputedStyle(targetPage).display;
        console.log(`   ✓ Added active to #${targetId}, display=${computedDisplay}`);
        
        // 3. Update nav
        console.log(`\n3️⃣  Updating nav link states...`);
        document.querySelectorAll('.nav-link').forEach(link => {
            const linkPageId = link.getAttribute('data-page');
            if (linkPageId === pageId) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
        
        // 4. Update title
        console.log(`\n4️⃣  Updating page title...`);
        const pageObj = PAGES.find(p => p.id === pageId);
        if (pageObj) {
            const titleEl = document.getElementById('pageTitle');
            if (titleEl) {
                titleEl.textContent = pageObj.label;
                console.log(`   ✓ Title: "${pageObj.label}"`);
            }
        }
        
        // 5. Load data
        console.log(`\n5️⃣  Loading page data...`);
        loadPageData(pageId).catch(err => {
            console.warn('Data load warning:', err);
        });
        
        console.log(`\n✅ NAVIGATION COMPLETE\n`);
    };

    /**
     * Load page-specific data
     */
    const loadPageData = async (pageId) => {
        try {
            switch (pageId) {
                case 'dashboard':
                    if (typeof loadDashboardData === 'function') {
                        await loadDashboardData();
                    }
                    break;
                case 'sales':
                    if (typeof loadSalesPage === 'function') {
                        await loadSalesPage();
                    }
                    break;
                case 'products':
                    if (typeof loadProductsPage === 'function') {
                        await loadProductsPage();
                    }
                    break;
                case 'expenses':
                    if (typeof loadExpensesPage === 'function') {
                        await loadExpensesPage();
                    }
                    break;
                case 'reports':
                    if (typeof loadReportsPage === 'function') {
                        await loadReportsPage();
                    }
                    break;
                case 'sales-history':
                    if (typeof loadSalesHistoryPage === 'function') {
                        await loadSalesHistoryPage();
                    }
                    break;
                case 'settings':
                    if (typeof loadSettingsPage === 'function') {
                        await loadSettingsPage();
                    }
                    break;
            }
        } catch (error) {
            console.error(`Error loading ${pageId} data:`, error);
            // Don't throw - page should still be visible even if data fails to load
        }
    };

    /**
     * Setup mobile menu
     */
    const setupMobileMenu = () => {
        const mobileMenuBtn = document.getElementById('mobileMenuBtn');
        const sidebar = document.getElementById('sidebar');
        const sidebarToggle = document.getElementById('sidebarToggle');

        // Open sidebar on mobile menu button click
        if (mobileMenuBtn) {
            mobileMenuBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                sidebar.classList.add('active');
                document.body.classList.add('sidebar-open');
            });
        }

        // Close sidebar on toggle button click
        if (sidebarToggle) {
            sidebarToggle.addEventListener('click', (e) => {
                e.stopPropagation();
                sidebar.classList.remove('active');
                document.body.classList.remove('sidebar-open');
            });
        }

        // Close sidebar when clicking backdrop overlay
        document.addEventListener('click', (e) => {
            if (document.body.classList.contains('sidebar-open')) {
                if (!sidebar.contains(e.target) && !mobileMenuBtn?.contains(e.target)) {
                    sidebar.classList.remove('active');
                    document.body.classList.remove('sidebar-open');
                }
            }
        });

        // Close sidebar when window resizes to desktop size
        window.addEventListener('resize', () => {
            if (window.innerWidth > 768) {
                sidebar.classList.remove('active');
                document.body.classList.remove('sidebar-open');
            }
        });
    };

    /**
     * Setup user info
     */
    const setupUserInfo = () => {
        const session = AuthSystem.getSession();
        if (!session) return;

        const userInfoContainer = document.getElementById('userInfo');
        if (userInfoContainer) {
            const avatar = UI.createBadge(session.name.charAt(0).toUpperCase(), 'primary');
            userInfoContainer.innerHTML = `
                <div class="user-info">
                    <div>
                        <div style="font-weight: 600; color: var(--text-primary);">${session.name}</div>
                        <div style="font-size: 0.75rem; color: var(--text-tertiary); text-transform: capitalize;">${session.role}</div>
                    </div>
                </div>
            `;
        }
    };

    /**
     * Setup logout - SIMPLE onclick
     */
    const setupLogout = () => {
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.onclick = function(e) {
                e.preventDefault();
                console.log('🚪 LOGOUT');
                
                const confirmed = confirm('Are you sure?');
                if (confirmed) {
                    if (AuthSystem && AuthSystem.logout) {
                        AuthSystem.logout();
                    } else {
                        window.location.href = 'login.html';
                    }
                }
                return false;
            };
        }
    };

    return {
        init,
        navigateToPage
    };
})();
