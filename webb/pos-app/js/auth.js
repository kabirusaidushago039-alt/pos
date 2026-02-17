/**
 * AUTH.JS - Authentication System
 * Handles user login, session management, and role-based access
 */

const AuthSystem = (() => {
    const SESSION_KEY = 'pos_session';
    const HASH_ALGORITHM = 'SHA-256';

    /**
     * Hash password (simple SHA-256 for MVP)
     */
    const hashPassword = async (password) => {
        const encoder = new TextEncoder();
        const data = encoder.encode(password);
        const hashBuffer = await crypto.subtle.digest(HASH_ALGORITHM, data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    };

    /**
     * Login user
     */
    const login = async (username, password) => {
        try {
            console.log('🔐 Attempting login for username:', username);
            
            // Get all users
            const users = await Database.getAll('users');
            console.log('📊 Total users in database:', users.length);
            console.log('👥 Users data:', users);
            
            // Find matching user
            const user = users.find(u => u.username === username);
            console.log('🔍 User search result:', user ? 'Found' : 'Not found');

            if (!user) {
                console.warn('❌ User not found:', username);
                return { success: false, message: 'User not found' };
            }

            // For MVP, comparing plain text. In production, use bcrypt
            if (user.password !== password) {
                console.warn('❌ Invalid password for user:', username);
                return { success: false, message: 'Invalid password' };
            }

            // Create session
            const session = {
                userId: user.id,
                username: user.username,
                role: user.role,
                name: user.name,
                loginTime: new Date(),
                lastActivityTime: new Date()
            };

            sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
            console.log('✓ Session created for user:', username);
            return { success: true, session };
        } catch (error) {
            console.error('❌ Login error:', error);
            return { success: false, message: error.message || 'Login failed' };
        }
    };

    /**
     * Logout user
     */
    const logout = () => {
        sessionStorage.removeItem(SESSION_KEY);
        window.location.href = 'login.html';
    };

    /**
     * Check if user is logged in
     */
    const isLoggedIn = async () => {
        const session = sessionStorage.getItem(SESSION_KEY);
        return !!session;
    };

    /**
     * Get current session
     */
    const getSession = () => {
        const session = sessionStorage.getItem(SESSION_KEY);
        return session ? JSON.parse(session) : null;
    };

    /**
     * Update last activity time
     */
    const updateActivity = () => {
        const session = getSession();
        if (session) {
            session.lastActivityTime = new Date();
            sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
        }
    };

    /**
     * Check if user has role
     */
    const hasRole = (requiredRole) => {
        const session = getSession();
        if (!session) return false;
        return session.role === requiredRole || session.role === 'admin';
    };

    /**
     * Protect route - redirect to login if not authenticated
     */
    const protectRoute = async () => {
        const isLoggedInCheck = await isLoggedIn();
        if (!isLoggedInCheck && !window.location.pathname.includes('login')) {
            window.location.href = 'login.html';
        }
    };

    /**
     * Change password
     */
    const changePassword = async (username, oldPassword, newPassword) => {
        try {
            const user = await Database.get('users', username);
            if (!user) {
                return { success: false, message: 'User not found' };
            }

            if (user.password !== oldPassword) {
                return { success: false, message: 'Old password is incorrect' };
            }

            user.password = newPassword;
            await Database.put('users', user);
            return { success: true, message: 'Password changed successfully' };
        } catch (error) {
            console.error('Error changing password:', error);
            return { success: false, message: 'Failed to change password' };
        }
    };

    // Check authentication on page load
    document.addEventListener('DOMContentLoaded', async () => {
        // Protect main app (index.html or /)
        if (window.location.pathname === '/' || window.location.pathname.includes('index.html')) {
            await protectRoute();
        }
    });

    // Update activity on user interaction
    document.addEventListener('click', updateActivity);
    document.addEventListener('keypress', updateActivity);

    return {
        login,
        logout,
        isLoggedIn,
        getSession,
        updateActivity,
        hasRole,
        protectRoute,
        changePassword
    };
})();
