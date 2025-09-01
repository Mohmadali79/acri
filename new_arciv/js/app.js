// نظام الأرشفة الإلكترونية - ملف الجافا سكريبت

class ArchiveApp {
    constructor() {
        this.documents = [];
        this.filteredDocuments = [];
        this.autoRefreshInterval = null;
        this.lastUpdate = null;
        this.isLoading = false;

        // متغيرات التصفح
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.totalPages = 1;
        this.totalCount = 0;
        this.searchTerm = '';
        this.categoryFilter = '';

        this.init();
    }

    init() {
        console.log('🔄 بدء تهيئة تطبيق الأرشفة...');

        // فحص وجود العناصر الأساسية
        this.checkElements();

        this.bindEvents();
        this.initializeStats(); // تهيئة الإحصائيات بقيم افتراضية
        this.loadDocuments();
        this.setupLucideIcons();
        this.startAutoRefresh();

        console.log('✅ تم تهيئة التطبيق بنجاح');
    }

    initializeStats() {
        // تهيئة الإحصائيات بقيم افتراضية عند تحميل الصفحة
        const statsSummary = document.getElementById('statsSummary');
        if (statsSummary) {
            statsSummary.innerHTML = `
                <div class="stat-item">
                    <span class="stat-number">0</span>
                    <span class="stat-label">📊 إجمالي المستندات</span>
                </div>
                <div class="stat-item inbox-stat">
                    <span class="stat-number">0</span>
                    <span class="stat-label">📥 المستندات الواردة</span>
                </div>
                <div class="stat-item outbox-stat">
                    <span class="stat-number">0</span>
                    <span class="stat-label">📤 المستندات الصادرة</span>
                </div>
                <div class="stat-item">
                    <span class="stat-number">0 KB</span>
                    <span class="stat-label">💾 الحجم الإجمالي</span>
                </div>
            `;
        }
    }

    bindEvents() {
        // رفع الملف
        const uploadForm = document.getElementById('uploadForm');
        if (uploadForm) {
            uploadForm.addEventListener('submit', (e) => this.handleUpload(e));
        }

        // تحسين تجربة رفع الملفات
        this.setupFileUploadEnhancements();

        // إعداد عداد الأحرف للوصف
        this.setupDescriptionCounter();

        // البحث والتصفية
        const searchInput = document.getElementById('searchInput');
        const categoryFilter = document.getElementById('categoryFilter');
        const refreshBtn = document.getElementById('refreshBtn');

        if (searchInput) {
            searchInput.addEventListener('input', () => {
                this.filterDocuments();
                this.toggleClearButton();
            });
            // مسح البحث عند الضغط على Escape
            searchInput.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    searchInput.value = '';
                    this.filterDocuments();
                    this.toggleClearButton();
                }
            });
        }

        if (categoryFilter) categoryFilter.addEventListener('change', () => this.filterDocuments());
        if (refreshBtn) refreshBtn.addEventListener('click', () => this.manualRefresh());

        // زر مسح البحث
        const clearSearchBtn = document.getElementById('clearSearchBtn');
        if (clearSearchBtn) {
            clearSearchBtn.addEventListener('click', () => {
                if (searchInput) searchInput.value = '';
                if (categoryFilter) categoryFilter.value = '';
                this.filterDocuments();
                this.toggleClearButton();
            });
        }
    }

    toggleClearButton() {
        const searchInput = document.getElementById('searchInput');
        const clearSearchBtn = document.getElementById('clearSearchBtn');
        
        if (searchInput && clearSearchBtn) {
            if (searchInput.value.trim() !== '') {
                clearSearchBtn.style.display = 'block';
            } else {
                clearSearchBtn.style.display = 'none';
            }
        }
    }

    setupFileUploadEnhancements() {
        const fileInput = document.getElementById('documentFile');
        const fileUploadArea = document.querySelector('.file-upload-area');

        if (fileInput && fileUploadArea) {
            // عند النقر على منطقة الرفع
            fileUploadArea.addEventListener('click', () => {
                fileInput.click();
            });

            // عند تغيير الملف
            fileInput.addEventListener('change', (e) => {
                this.handleFileSelection(e.target.files[0]);
            });

            // دعم السحب والإفلات
            fileUploadArea.addEventListener('dragover', (e) => {
                e.preventDefault();
                fileUploadArea.classList.add('drag-over');
            });

            fileUploadArea.addEventListener('dragleave', () => {
                fileUploadArea.classList.remove('drag-over');
            });

            fileUploadArea.addEventListener('drop', (e) => {
                e.preventDefault();
                fileUploadArea.classList.remove('drag-over');
                const files = e.dataTransfer.files;
                if (files.length > 0) {
                    fileInput.files = files;
                    this.handleFileSelection(files[0]);
                }
            });

            // منع السلوك الافتراضي للأحداث
            ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
                fileUploadArea.addEventListener(eventName, (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                });
            });
        }
    }

    handleFileSelection(file) {
        const fileUploadArea = document.querySelector('.file-upload-area');

        if (file && fileUploadArea) {
            // التحقق من صحة نوع الملف
            const allowedExtensions = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'jpg', 'jpeg', 'png', 'gif'];
            const fileExtension = file.name.split('.').pop().toLowerCase();

            // تسجيل معلومات الملف للتشخيص
            console.log('File selected:', {
                name: file.name,
                type: file.type,
                size: file.size,
                extension: fileExtension,
                isAllowed: allowedExtensions.includes(fileExtension)
            });

            if (!allowedExtensions.includes(fileExtension)) {
                this.showNotification(`نوع الملف غير مدعوم: ${fileExtension}`, 'error');
                // إعادة تعيين حقل الملف
                document.getElementById('documentFile').value = '';
                return;
            }

            const fileSize = this.formatFileSize(file.size);
            const fileName = file.name;

            fileUploadArea.innerHTML = `
                <i data-lucide="file-check"></i>
                <h3>تم اختيار الملف</h3>
                <p><strong>${fileName}</strong></p>
                <span>حجم الملف: ${fileSize}</span>
                <span>نوع الملف: ${fileExtension.toUpperCase()}</span>
            `;

            // إعادة تحديث الأيقونات
            this.setupLucideIcons();
        }
    }

    setupLucideIcons() {
        // إعداد الأيقونات
        lucide.createIcons();
    }

    async handleUpload(e) {
        e.preventDefault();

        const formData = new FormData();
        formData.append('title', document.getElementById('documentTitle').value);
        formData.append('category', document.getElementById('documentCategory').value);
        formData.append('description', document.getElementById('documentDescription').value);
        formData.append('file', document.getElementById('documentFile').files[0]);

        try {
            this.showNotification('جاري رفع المستند...', 'success');

            const response = await fetch('php/upload.php', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();

            if (result.success) {
                this.showNotification('تم رفع المستند بنجاح!', 'success');
                this.resetUploadForm();
                this.loadDocuments();
            } else {
                this.showNotification(result.message || 'فشل في رفع المستند', 'error');
            }
        } catch (error) {
            console.error('Upload error:', error);
            this.showNotification('حدث خطأ أثناء رفع المستند', 'error');
        }
    }

    resetUploadForm() {
        document.getElementById('uploadForm').reset();
        
        // إعادة تعيين منطقة رفع الملفات
        const fileUploadArea = document.querySelector('.file-upload-area');
        if (fileUploadArea) {
            fileUploadArea.innerHTML = `
                <i data-lucide="upload-cloud"></i>
                <h3>اسحب وأفلت الملف هنا</h3>
                <p>أو انقر لاختيار ملف من جهازك</p>
                <span>PDF, DOC, DOCX, XLS, XLSX, PPT, PPTX, TXT, JPG, PNG, GIF</span>
            `;
            this.setupLucideIcons();
        }
    }

    async loadDocuments(silent = false) {
        if (this.isLoading) return;

        this.isLoading = true;
        const documentsList = document.getElementById('documentsList');

        try {
            if (!silent) {
                documentsList.innerHTML = '<div class="loading"><i data-lucide="loader-2"></i><p>جاري تحميل المستندات...</p></div>';
                this.setupLucideIcons();
            }

            // بناء URL مع معايير البحث والتصفح
            let url = `php/get_documents.php?page=${this.currentPage}&limit=${this.itemsPerPage}`;

            // إضافة معايير البحث إذا وجدت
            if (this.searchTerm) {
                url += `&search=${encodeURIComponent(this.searchTerm)}`;
            }
            if (this.categoryFilter) {
                url += `&category=${encodeURIComponent(this.categoryFilter)}`;
            }

            const response = await fetch(url);
            const result = await response.json();

            if (result.success && result.data) {
                this.documents = result.data.documents || [];
                this.filteredDocuments = [...this.documents];
                this.lastUpdate = new Date();

                // تحديث معلومات التصفح
                if (result.data.pagination) {
                    this.totalPages = result.data.pagination.total_pages;
                    this.totalCount = result.data.pagination.total_count;
                    this.updatePaginationControls();
                }

                this.renderDocuments();
                this.updateStats(); // تأكيد تحديث الإحصائيات

                // إشعار بتحديث المستندات إذا كان هناك مستندات جديدة
                if (silent && this.documents.length > 0) {
                    this.showNotification(`تم تحديث المستندات`, 'success');
                }
            } else {
                this.documents = [];
                this.filteredDocuments = [];
                this.updateStats(); // تحديث الإحصائيات حتى لو لم توجد مستندات
                
                if (!silent) {
                    documentsList.innerHTML = '<div class="empty-state"><i data-lucide="file-x"></i><h3>لا توجد مستندات</h3><p>ابدأ برفع أول مستند لك</p></div>';
                    this.setupLucideIcons();
                }
            }
        } catch (error) {
            console.error('Load documents error:', error);
            if (!silent) {
                documentsList.innerHTML = '<div class="empty-state"><i data-lucide="alert-circle"></i><h3>خطأ في تحميل المستندات</h3><p>حاول مرة أخرى لاحقاً</p></div>';
                this.setupLucideIcons();
                this.showNotification('فشل في تحديث المستندات', 'error');
            }
        } finally {
            this.isLoading = false;
        }
    }

    manualRefresh() {
        this.showNotification('جاري التحديث...', 'info');
        this.loadDocuments(false);
    }

    startAutoRefresh() {
        // تحديث تلقائي كل 30 ثانية
        this.autoRefreshInterval = setInterval(() => {
            this.loadDocuments(true); // silent refresh
        }, 30000);

        // إضافة مؤشر آخر تحديث
        this.updateLastUpdateDisplay();
        setInterval(() => this.updateLastUpdateDisplay(), 1000);
    }

    stopAutoRefresh() {
        if (this.autoRefreshInterval) {
            clearInterval(this.autoRefreshInterval);
            this.autoRefreshInterval = null;
        }
    }

    updateLastUpdateDisplay() {
        const lastUpdateElement = document.getElementById('lastUpdate');
        if (lastUpdateElement && this.lastUpdate) {
            const now = new Date();
            const diff = Math.floor((now - this.lastUpdate) / 1000);
            let display = '';

            if (diff < 60) {
                display = `آخر تحديث منذ ${diff} ثانية`;
            } else if (diff < 3600) {
                display = `آخر تحديث منذ ${Math.floor(diff / 60)} دقيقة`;
            } else {
                display = `آخر تحديث منذ ${Math.floor(diff / 3600)} ساعة`;
            }

            lastUpdateElement.textContent = display;
        }
    }

    updateDocumentsCount() {
        // تحديث عداد النتائج
        const resultsCount = document.getElementById('resultsCount');
        if (resultsCount) {
            const totalCount = this.documents.length;
            const filteredCount = this.filteredDocuments.length;
            
            if (totalCount === 0) {
                resultsCount.textContent = 'لا توجد مستندات';
            } else if (totalCount === filteredCount) {
                resultsCount.textContent = `${totalCount} مستند`;
            } else {
                resultsCount.textContent = `${filteredCount} من ${totalCount}`;
            }
        }
    }

    updateStats() {
        const statsSummary = document.getElementById('statsSummary');
        if (!statsSummary) return;

        // عرض إحصائيات التصفح والمستندات
        statsSummary.innerHTML = `
            <div class="stat-item">
                <span class="stat-number">${this.totalCount}</span>
                <span class="stat-label">📊 إجمالي المستندات</span>
            </div>
            <div class="stat-item">
                <span class="stat-number">${this.totalPages}</span>
                <span class="stat-label">📄 عدد الصفحات</span>
            </div>
            <div class="stat-item">
                <span class="stat-number">${this.currentPage}</span>
                <span class="stat-label">📍 الصفحة الحالية</span>
            </div>
            <div class="stat-item">
                <span class="stat-number">${this.documents.length}</span>
                <span class="stat-label">📋 مستندات في الصفحة</span>
            </div>
        `;

        // تسجيل الإحصائيات في وحدة التحكم للتشخيص
        console.log('إحصائيات التصفح:', {
            totalCount: this.totalCount,
            totalPages: this.totalPages,
            currentPage: this.currentPage,
            itemsPerPage: this.itemsPerPage,
            documentsInPage: this.documents.length,
            searchTerm: this.searchTerm,
            categoryFilter: this.categoryFilter
        });
    }

    filterDocuments() {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const categoryFilter = document.getElementById('categoryFilter').value;

        // تحديث متغيرات البحث
        this.searchTerm = searchTerm;
        this.categoryFilter = categoryFilter;

        // إعادة تعيين الصفحة إلى 1 عند البحث
        this.currentPage = 1;

        // إعادة تحميل المستندات من الخادم مع معايير البحث الجديدة
        this.loadDocuments(false);
    }

    // دوال التنقل بين الصفحات
    goToPage(page) {
        if (page >= 1 && page <= this.totalPages) {
            this.currentPage = page;
            this.loadDocuments(false);
        }
    }

    nextPage() {
        if (this.currentPage < this.totalPages) {
            this.currentPage++;
            this.loadDocuments(false);
        }
    }

    prevPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.loadDocuments(false);
        }
    }

    updatePaginationControls() {
        const paginationContainer = document.getElementById('paginationContainer');
        const pageInfo = document.getElementById('pageInfo');
        const prevPageBtn = document.getElementById('prevPage');
        const nextPageBtn = document.getElementById('nextPage');

        if (!paginationContainer || !pageInfo || !prevPageBtn || !nextPageBtn) return;

        // إظهار أو إخفاء شريط التصفح
        if (this.totalCount > this.itemsPerPage) {
            paginationContainer.style.display = 'flex';

            // تحديث معلومات الصفحة
            pageInfo.textContent = `الصفحة ${this.currentPage} من ${this.totalPages}`;

            // تفعيل/تعطيل أزرار التنقل
            prevPageBtn.disabled = this.currentPage <= 1;
            nextPageBtn.disabled = this.currentPage >= this.totalPages;

            // إضافة event listeners للأزرار
            prevPageBtn.onclick = () => this.prevPage();
            nextPageBtn.onclick = () => this.nextPage();
        } else {
            paginationContainer.style.display = 'none';
        }
    }



    renderDocuments() {
        const documentsList = document.getElementById('documentsList');

        if (this.filteredDocuments.length === 0) {
            if (this.documents.length === 0) {
                documentsList.innerHTML = `
                    <div class="empty-state">
                        <i data-lucide="file-plus"></i>
                        <h3>مرحباً بك في نظام الأرشفة!</h3>
                        <p>لا توجد مستندات مؤرشفة حتى الآن</p>
                        <p>ابدأ برفع أول مستند لك باستخدام النموذج أعلاه</p>
                    </div>
                `;
            } else {
                documentsList.innerHTML = `
                    <div class="empty-state">
                        <i data-lucide="search-x"></i>
                        <h3>لا توجد نتائج مطابقة</h3>
                        <p>لم يتم العثور على مستندات تطابق معايير البحث</p>
                        <p>جرب تغيير كلمات البحث أو الفئة المحددة</p>
                    </div>
                `;
            }
            this.setupLucideIcons();
            return;
        }

        documentsList.innerHTML = this.filteredDocuments.map(doc => this.createDocumentCard(doc)).join('');
        this.setupLucideIcons();
        
        // تحديث عداد المستندات
        this.updateDocumentsCount();
        
        // تحديث الإحصائيات
        this.updateStats();
    }

    createDocumentCard(doc) {
        const uploadDate = new Date(doc.upload_date).toLocaleDateString('ar-LY');
        const fileSize = this.formatFileSize(doc.file_size);
        const fileIcon = this.getFileIcon(doc.file_type);

        return `
            <div class="document-card" data-category="${doc.category}">
                <div class="document-title">
                    <i data-lucide="${fileIcon}"></i>
                    ${doc.title}
                </div>
                <span class="document-category">${doc.category}</span>
                <div class="document-description">${doc.description || 'لا يوجد وصف'}</div>
                <div class="document-meta">
                    <span><i data-lucide="calendar"></i> ${uploadDate}</span>
                    <span><i data-lucide="hard-drive"></i> ${fileSize}</span>
                    <span><i data-lucide="file"></i> ${doc.file_type.toUpperCase()}</span>
                </div>
                <div class="document-actions">
                    <a href="php/download.php?id=${doc.id}" class="btn btn-download" title="تحميل المستند">
                        <i data-lucide="download"></i>
                        تحميل
                    </a>
                    <button onclick="app.deleteDocument(${doc.id})" class="btn btn-delete" title="حذف المستند">
                        <i data-lucide="trash-2"></i>
                        حذف
                    </button>
                </div>
            </div>
        `;
    }

    async deleteDocument(id) {
        if (!confirm('هل أنت متأكد من حذف هذا المستند؟')) {
            return;
        }

        try {
            const response = await fetch(`php/delete.php?id=${id}`, {
                method: 'DELETE'
            });

            const result = await response.json();

            if (result.success) {
                this.showNotification('تم حذف المستند بنجاح!', 'success');
                this.loadDocuments();
            } else {
                this.showNotification(result.message || 'فشل في حذف المستند', 'error');
            }
        } catch (error) {
            console.error('Delete error:', error);
            this.showNotification('حدث خطأ أثناء حذف المستند', 'error');
        }
    }

    getFileIcon(fileType) {
        const iconMap = {
            'pdf': 'file-text',
            'doc': 'file-text',
            'docx': 'file-text',
            'xls': 'file-spreadsheet',
            'xlsx': 'file-spreadsheet',
            'ppt': 'presentation',
            'pptx': 'presentation',
            'txt': 'file-text',
            'jpg': 'image',
            'jpeg': 'image',
            'png': 'image',
            'gif': 'image'
        };
        
        return iconMap[fileType.toLowerCase()] || 'file';
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 بايت';

        const k = 1024;
        const sizes = ['بايت', 'كيلوبايت', 'ميجابايت', 'جيجابايت'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));

        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    setupDescriptionCounter() {
        const descriptionField = document.getElementById('documentDescription');
        if (!descriptionField) return;

        const maxLength = 100;

        // إنشاء عنصر عداد الأحرف
        const counterElement = document.createElement('div');
        counterElement.id = 'descriptionCounter';
        counterElement.style.cssText = `
            font-size: 12px;
            color: #666;
            text-align: right;
            margin-top: 5px;
            font-family: 'Cairo', sans-serif;
        `;

        // إدراج العداد بعد حقل الوصف
        descriptionField.parentNode.insertBefore(counterElement, descriptionField.nextSibling);

        // تحديث العداد عند الكتابة
        const updateCounter = () => {
            const currentLength = descriptionField.value.length;
            const remaining = maxLength - currentLength;

            if (remaining < 0) {
                counterElement.innerHTML = `<span style="color: #e74c3c; font-weight: bold;">تم تجاوز الحد المسموح: ${Math.abs(remaining)} حرف</span>`;
                counterElement.style.color = '#e74c3c';
            } else if (remaining <= 10) {
                counterElement.innerHTML = `<span style="color: #f39c12; font-weight: bold;">متبقي ${remaining} حرف</span>`;
                counterElement.style.color = '#f39c12';
            } else {
                counterElement.innerHTML = `متبقي ${remaining} حرف`;
                counterElement.style.color = '#666';
            }
        };

        // إضافة event listeners
        descriptionField.addEventListener('input', updateCounter);
        descriptionField.addEventListener('keyup', updateCounter);
        descriptionField.addEventListener('paste', () => setTimeout(updateCounter, 0));

        // تحديث عداد عند التحميل الأولي
        updateCounter();
    }

    checkElements() {
        console.log('🔍 فحص العناصر الأساسية...');

        const criticalElements = [
            'uploadForm',
            'documentTitle',
            'documentCategory',
            'documentDescription',
            'documentFile',
            'searchInput',
            'categoryFilter',
            'refreshBtn',
            'logoutBtn',
            'notification',
            'documentsList'
        ];

        const missingElements = [];
        const foundElements = [];

        criticalElements.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                foundElements.push(id);
                console.log(`✅ العنصر ${id} موجود`);

                // فحص إضافي للأزرار
                if (id.includes('Btn') || id.includes('Button')) {
                    console.log(`   - نوع العنصر: ${element.tagName}`);
                    console.log(`   - النص: ${element.textContent?.trim()}`);
                    console.log(`   - مرئي: ${element.offsetWidth > 0 && element.offsetHeight > 0}`);
                    console.log(`   - له event listeners: ${element.onclick || element.hasAttribute('onclick')}`);
                }
            } else {
                missingElements.push(id);
                console.error(`❌ العنصر ${id} مفقود`);
            }
        });

        console.log(`📊 ملخص الفحص:`);
        console.log(`   - العناصر الموجودة: ${foundElements.length}`);
        console.log(`   - العناصر المفقودة: ${missingElements.length}`);

        if (missingElements.length > 0) {
            console.error('العناصر المفقودة:', missingElements);
        }

        // فحص أزرار الصلاحيات إذا كانت في index.html
        const permissionsElements = [
            'permissionsToggle',
            'addUserBtn',
            'togglePermissions'
        ];

        permissionsElements.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                console.log(`🔐 زر الصلاحيات ${id} موجود`);
            }
        });

        return {
            found: foundElements,
            missing: missingElements
        };
    }

    showNotification(message, type = 'success') {
        const notification = document.getElementById('notification');
        if (!notification) return;

        notification.textContent = message;
        notification.className = `notification ${type}`;

        // إظهار الإشعار
        setTimeout(() => notification.classList.add('show'), 100);

        // إخفاء الإشعار
        const duration = type === 'error' ? 5000 : 3000;
        setTimeout(() => {
            notification.classList.remove('show');
        }, duration);
    }
}

// تهيئة التطبيق عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
    window.app = new ArchiveApp();
});

// تنظيف عند مغادرة الصفحة
window.addEventListener('beforeunload', () => {
    if (window.app) {
        window.app.stopAutoRefresh();
    }
});

// دوال مساعدة للتفاعل من HTML
function deleteDocument(id) {
    if (window.app) {
        window.app.deleteDocument(id);
    }
}
