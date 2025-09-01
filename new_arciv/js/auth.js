// نظام المصادقة - Authentication System
class Auth {
    constructor() {
        this.init();
    }

    init() {
        this.checkAuthStatus();
        this.setupEventListeners();
    }

    setupEventListeners() {
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        }

        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.handleLogout());
        }
    }

    async handleLogin(e) {
        e.preventDefault();

        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;

        if (!username || !password) {
            this.showNotification('يرجى إدخال اسم المستخدم وكلمة المرور', 'error');
            return;
        }

        try {
            const response = await fetch('php/auth.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: `action=login&username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`
            });

            const data = await response.json();

            if (data.success) {
                this.setAuthStatus(true, data.user);
                this.showNotification('تم تسجيل الدخول بنجاح', 'success');
                setTimeout(() => {
                    window.location.href = 'documents.html';
                }, 1000);
            } else {
                this.showNotification(data.message || 'فشل في تسجيل الدخول', 'error');
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showNotification('حدث خطأ في الاتصال', 'error');
        }
    }

    handleLogout() {
        this.setAuthStatus(false);
        this.showNotification('تم تسجيل الخروج', 'success');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1000);
    }

    setAuthStatus(isLoggedIn, user = null) {
        if (isLoggedIn) {
            localStorage.setItem('isLoggedIn', 'true');
            if (user) {
                localStorage.setItem('user', JSON.stringify(user));
            }
        } else {
            localStorage.removeItem('isLoggedIn');
            localStorage.removeItem('user');
        }
    }

    getAuthStatus() {
        return localStorage.getItem('isLoggedIn') === 'true';
    }

    getUser() {
        const user = localStorage.getItem('user');
        return user ? JSON.parse(user) : null;
    }

    checkAuthStatus() {
        const currentPage = window.location.pathname.split('/').pop();

        // إعادة تفعيل التحقق من المصادقة بعد إصلاح قاعدة البيانات
        if ((currentPage === 'index.html' || currentPage === 'documents.html') && !this.getAuthStatus()) {
            // Redirect to login if not authenticated and trying to access main page
            window.location.href = 'login.html';
        } else if (currentPage === 'login.html' && this.getAuthStatus()) {
            // Redirect to documents page if already authenticated and on login page
            window.location.href = 'documents.html';
        }
    }

    showNotification(message, type = 'info') {
        const notification = document.getElementById('notification');
        if (!notification) return;

        notification.textContent = message;
        notification.className = `notification ${type}`;
        notification.classList.add('show');

        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }
}

// Initialize authentication system
document.addEventListener('DOMContentLoaded', () => {
    new Auth();
});
