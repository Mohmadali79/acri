// نظام الأرشفة الإلكترونية - ملف التحكم في نافذة التطبيق (محسن)

class WindowControls {
    constructor() {
        this.isMaximized = false;
        this.isMinimized = false;
        this.init();
    }

    init() {
        this.bindEvents();
        this.setupFullscreenAPI();
    }

    bindEvents() {
        // زر التصغير
        const minimizeBtn = document.getElementById('minimizeBtn');
        if (minimizeBtn) {
            minimizeBtn.addEventListener('click', () => this.minimizeWindow());
        }

        // زر التكبير/الاستعادة
        const maximizeBtn = document.getElementById('maximizeBtn');
        if (maximizeBtn) {
            maximizeBtn.addEventListener('click', () => this.toggleMaximize());
        }

        // زر الإغلاق
        const closeBtn = document.getElementById('closeBtn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.closeWindow());
        }

        // تحديث أيقونة التكبير عند تغيير حجم النافذة
        window.addEventListener('resize', () => this.updateMaximizeIcon());

        // التعامل مع مفتاح Escape للخروج من وضع ملء الشاشة
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isMaximized) {
                this.restoreWindow();
            }
        });
    }

    setupFullscreenAPI() {
        // التحقق من دعم Fullscreen API
        this.hasFullscreenSupport = !!(
            document.documentElement.requestFullscreen ||
            document.documentElement.mozRequestFullScreen ||
            document.documentElement.webkitRequestFullscreen ||
            document.documentElement.msRequestFullscreen
        );

        // التحقق من دعم Page Visibility API للتصغير
        this.hasVisibilitySupport = typeof document.hidden !== 'undefined';
    }

    minimizeWindow() {
        // محاولة تصغير النافذة في المتصفح
        if (this.hasVisibilitySupport) {
            // إخفاء التطبيق باستخدام Page Visibility API
            this.minimizeToTray();
        } else if (window.blur) {
            // محاولة إزالة التركيز من النافذة
            try {
                window.blur();
                this.showNotification('تم تصغير النافذة', 'success');
            } catch (error) {
                this.fallbackMinimize();
            }
        } else {
            this.fallbackMinimize();
        }
    }

    minimizeToTray() {
        // إخفاء المحتوى الرئيسي
        const container = document.querySelector('.container');
        const navbar = document.querySelector('.navbar');
        const windowControls = document.querySelector('.window-controls');

        if (container) container.style.opacity = '0.3';
        if (navbar) navbar.style.opacity = '0.3';
        if (windowControls) windowControls.style.opacity = '0.3';

        this.isMinimized = true;
        this.showNotification('تم تصغير التطبيق. انقر في أي مكان للاستعادة', 'info');

        // استعادة عند النقر
        const restoreHandler = () => {
            this.restoreFromTray();
            document.removeEventListener('click', restoreHandler);
        };

        setTimeout(() => {
            document.addEventListener('click', restoreHandler);
        }, 100);
    }

    restoreFromTray() {
        const container = document.querySelector('.container');
        const navbar = document.querySelector('.navbar');
        const windowControls = document.querySelector('.window-controls');

        if (container) container.style.opacity = '1';
        if (navbar) navbar.style.opacity = '1';
        if (windowControls) windowControls.style.opacity = '1';

        this.isMinimized = false;
        this.showNotification('تم استعادة التطبيق', 'success');
    }

    fallbackMinimize() {
        // عرض رسالة تأكيد للتصغير
        if (confirm('هل تريد تصغير التطبيق؟ (سيتم إخفاء المحتوى مؤقتاً)')) {
            this.minimizeToTray();
        }
    }

    toggleMaximize() {
        if (this.isMaximized) {
            this.restoreWindow();
        } else {
            this.maximizeWindow();
        }
    }

    async maximizeWindow() {
        if (this.hasFullscreenSupport) {
            try {
                const elem = document.documentElement;

                if (elem.requestFullscreen) {
                    await elem.requestFullscreen();
                } else if (elem.mozRequestFullScreen) {
                    await elem.mozRequestFullScreen();
                } else if (elem.webkitRequestFullscreen) {
                    await elem.webkitRequestFullscreen();
                } else if (elem.msRequestFullscreen) {
                    await elem.msRequestFullscreen();
                }

                this.isMaximized = true;
                this.updateMaximizeIcon();
                this.showNotification('تم تكبير النافذة', 'success');
            } catch (error) {
                console.error('Fullscreen error:', error);
                this.fallbackMaximize();
            }
        } else {
            this.fallbackMaximize();
        }
    }

    async restoreWindow() {
        if (this.hasFullscreenSupport) {
            try {
                if (document.exitFullscreen) {
                    await document.exitFullscreen();
                } else if (document.mozCancelFullScreen) {
                    await document.mozCancelFullScreen();
                } else if (document.webkitExitFullscreen) {
                    await document.webkitExitFullscreen();
                } else if (document.msExitFullscreen) {
                    await document.msExitFullscreen();
                }

                this.isMaximized = false;
                this.updateMaximizeIcon();
                this.showNotification('تم استعادة النافذة', 'success');
            } catch (error) {
                console.error('Exit fullscreen error:', error);
                this.fallbackRestore();
            }
        } else {
            this.fallbackRestore();
        }
    }

    fallbackMaximize() {
        // بديل محسن للتكبير في المتصفحات التي لا تدعم Fullscreen API
        const originalStyles = {
            position: document.body.style.position,
            top: document.body.style.top,
            left: document.body.style.left,
            width: document.body.style.width,
            height: document.body.style.height,
            zIndex: document.body.style.zIndex
        };

        // حفظ الأسلوب الأصلي
        document.body.setAttribute('data-original-styles', JSON.stringify(originalStyles));

        // تطبيق أسلوب التكبير
        document.body.style.position = 'fixed';
        document.body.style.top = '0';
        document.body.style.left = '0';
        document.body.style.width = '100vw';
        document.body.style.height = '100vh';
        document.body.style.zIndex = '9999';
        document.body.style.backgroundColor = '#ffffff';

        this.isMaximized = true;
        this.updateMaximizeIcon();
        this.showNotification('تم تكبير النافذة (بديل)', 'success');
    }

    fallbackRestore() {
        // استعادة الأسلوب الأصلي
        const originalStyles = document.body.getAttribute('data-original-styles');

        if (originalStyles) {
            const styles = JSON.parse(originalStyles);
            Object.assign(document.body.style, styles);
            document.body.removeAttribute('data-original-styles');
        } else {
            // استعادة افتراضية
            document.body.style.position = '';
            document.body.style.top = '';
            document.body.style.left = '';
            document.body.style.width = '';
            document.body.style.height = '';
            document.body.style.zIndex = '';
            document.body.style.backgroundColor = '';
        }

        this.isMaximized = false;
        this.updateMaximizeIcon();
        this.showNotification('تم استعادة النافذة', 'success');
    }

    updateMaximizeIcon() {
        const maximizeBtn = document.getElementById('maximizeBtn');
        if (!maximizeBtn) return;

        const icon = maximizeBtn.querySelector('i');
        if (!icon) {
            console.warn('Maximize button icon not found');
            return;
        }

        if (this.isMaximized) {
            icon.setAttribute('data-lucide', 'minimize-2');
            maximizeBtn.title = 'استعادة';
        } else {
            icon.setAttribute('data-lucide', 'maximize-2');
            maximizeBtn.title = 'تكبير';
        }

        // إعادة إنشاء الأيقونات
        if (typeof lucide !== 'undefined' && lucide.createIcons) {
            lucide.createIcons();
        }
    }

    closeWindow() {
        // عرض رسالة تأكيد محسنة
        const confirmation = confirm('هل أنت متأكد من إغلاق التطبيق؟\n\nسيتم تسجيل الخروج وحفظ البيانات.');

        if (confirmation) {
            // محاولة إغلاق النافذة مباشرة
            try {
                // حفظ البيانات المهمة قبل الإغلاق
                this.saveBeforeClose();

                // محاولة إغلاق النافذة
                window.close();

                // التحقق من إغلاق النافذة بعد ثانية واحدة
                setTimeout(() => {
                    if (!window.closed) {
                        // إذا لم تغلق النافذة، نعيد توجيه إلى صفحة تسجيل الدخول
                        this.redirectToLogin();
                    }
                }, 1000);
            } catch (error) {
                console.warn('Cannot close window directly:', error);
                this.redirectToLogin();
            }
        }
    }

    saveBeforeClose() {
        // حفظ البيانات المهمة قبل الإغلاق
        try {
            // حفظ حالة التطبيق في localStorage
            const appState = {
                lastPage: window.location.pathname,
                timestamp: new Date().toISOString(),
                userAgent: navigator.userAgent
            };

            localStorage.setItem('app_last_state', JSON.stringify(appState));

            // إرسال إشارة للخادم عن الإغلاق (اختياري)
            if (navigator.sendBeacon) {
                const logoutData = new FormData();
                logoutData.append('action', 'logout');
                logoutData.append('timestamp', new Date().toISOString());

                navigator.sendBeacon('php/auth.php', logoutData);
            }
        } catch (error) {
            console.warn('Error saving before close:', error);
        }
    }

    redirectToLogin() {
        // إظهار رسالة قبل إعادة التوجيه
        this.showNotification('جاري تسجيل الخروج...', 'info');

        // تأخير قصير قبل إعادة التوجيه
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 500);
    }

    showNotification(message, type = 'success') {
        const notification = document.getElementById('notification');
        if (notification) {
            notification.textContent = message;
            notification.className = `notification ${type} show`;

            // إخفاء الإشعار تلقائياً بعد 3 ثوان
            setTimeout(() => {
                notification.classList.remove('show');
            }, 3000);
        }
    }
}

// إضافة مستمعي أحداث لتتبع حالة ملء الشاشة
document.addEventListener('fullscreenchange', () => {
    if (window.windowControls) {
        window.windowControls.isMaximized = !!document.fullscreenElement;
        window.windowControls.updateMaximizeIcon();
    }
});

document.addEventListener('mozfullscreenchange', () => {
    if (window.windowControls) {
        window.windowControls.isMaximized = !!document.mozFullScreen;
        window.windowControls.updateMaximizeIcon();
    }
});

document.addEventListener('webkitfullscreenchange', () => {
    if (window.windowControls) {
        window.windowControls.isMaximized = !!document.webkitFullscreenElement;
        window.windowControls.updateMaximizeIcon();
    }
});

document.addEventListener('MSFullscreenChange', () => {
    if (window.windowControls) {
        window.windowControls.isMaximized = !!document.msFullscreenElement;
        window.windowControls.updateMaximizeIcon();
    }
});

// تهيئة التحكم في النافذة عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
    // التحقق من وجود عناصر التحكم قبل التهيئة
    const hasWindowControls = document.querySelector('.window-controls');
    if (hasWindowControls) {
        window.windowControls = new WindowControls();
        console.log('Window controls initialized');
    } else {
        console.log('No window controls found, skipping initialization');
    }
});
