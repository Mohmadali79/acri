// نظام الأرشفة الإلكترونية - ملف المستندات

class DocumentsApp {
    constructor() {
        this.documents = [];
        this.filteredDocuments = [];
        this.currentDocuments = []; // المستندات الحالية للصفحة
        this.pagination = null; // معلومات التصفح من API
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.autoRefreshInterval = null;
        this.lastUpdate = null;
        this.isLoading = false;
        this.init();
    }

    init() {
        console.log('📁 بدء تهيئة نظام إدارة المستندات...');

        // تأخير صغير للتأكد من تحميل DOM
        setTimeout(() => {
            // فحص العناصر الأساسية
            this.checkElements();

            this.bindEvents();
            this.loadDocuments();
            this.setupLucideIcons();
            this.startAutoRefresh();
            this.initializeFilters();
        }, 100);
    }

    checkElements() {
        console.log('🔍 فحص العناصر الأساسية في صفحة المستندات...');

        const criticalElements = [
            'searchInput',
            'categoryFilter',
            'fileTypeFilter',
            'fileSizeFilter',
            'searchBtn',
            'refreshBtn',
            'selectAllBtn',
            'bulkDeleteBtn',
            'filterUploadedToday',
            'filterThisWeek',
            'filterThisMonth',
            'documentsList',
            'notification',
            'prevPage',
            'nextPage',
            'pageInfo'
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

        return {
            found: foundElements,
            missing: missingElements
        };
    }

    bindEvents() {
        try {
            // التحقق من توفر document object
            if (typeof document === 'undefined' || !document) {
                console.error('Document object is not available in bindEvents');
                return;
            }

            // التحقق من توفر document.getElementById
            if (typeof document.getElementById !== 'function') {
                console.error('document.getElementById is not a function');
                return;
            }

            // التأكد من أن DOM محمل بالكامل
            if (document.readyState !== 'complete' && document.readyState !== 'interactive') {
                console.log('DOM not ready, waiting...');
                document.addEventListener('DOMContentLoaded', () => this.bindEvents());
                return;
            }

            // البحث والتصفية
            const searchInput = document.getElementById('searchInput');
            const categoryFilter = document.getElementById('categoryFilter');
            const fileTypeFilter = document.getElementById('fileTypeFilter');
            const fileSizeFilter = document.getElementById('fileSizeFilter');
            const searchBtn = document.getElementById('searchBtn');
            const refreshBtn = document.getElementById('refreshBtn');
            const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');

            // فلاتر إضافية
            const filterUploadedToday = document.getElementById('filterUploadedToday');
            const filterThisWeek = document.getElementById('filterThisWeek');
            const filterThisMonth = document.getElementById('filterThisMonth');

            // التصفح
            const prevPage = document.getElementById('prevPage');
            const nextPage = document.getElementById('nextPage');

            if (searchInput) searchInput.addEventListener('input', () => this.filterDocuments());
            if (categoryFilter) categoryFilter.addEventListener('change', () => this.filterDocuments());
            if (searchBtn) searchBtn.addEventListener('click', () => this.filterDocuments());
            if (refreshBtn) refreshBtn.addEventListener('click', () => this.manualRefresh());

            if (filterUploadedToday) filterUploadedToday.addEventListener('change', () => this.applyAllFilters());
            if (filterThisWeek) filterThisWeek.addEventListener('change', () => this.applyAllFilters());
            if (filterThisMonth) filterThisMonth.addEventListener('change', () => this.applyAllFilters());
            if (fileTypeFilter) fileTypeFilter.addEventListener('change', () => this.applyAllFilters());
            if (fileSizeFilter) fileSizeFilter.addEventListener('change', () => this.applyAllFilters());

            if (prevPage) prevPage.addEventListener('click', () => this.changePage(-1));
            if (nextPage) nextPage.addEventListener('click', () => this.changePage(1));

            if (bulkDeleteBtn) bulkDeleteBtn.addEventListener('click', () => this.bulkDelete());

            // إضافة event listener لـ "تحديد الكل"
            const selectAllBtn = document.getElementById('selectAllBtn');
            if (selectAllBtn) selectAllBtn.addEventListener('click', () => this.toggleSelectAll());

            // إضافة event listener لزر الفلاتر المتقدمة
            const advancedSearchToggle = document.getElementById('advancedSearchToggle');
            if (advancedSearchToggle) advancedSearchToggle.addEventListener('click', () => this.toggleAdvancedFilters());

            // تم إزالة event listeners للتعديل التلقائي

        } catch (error) {
            console.error('Error in bindEvents:', error);
            this.showNotification('حدث خطأ في تهيئة الأحداث', 'error');
        }
    }

    setupLucideIcons() {
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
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

            // إضافة معايير البحث إذا كانت موجودة
            const searchInput = document.getElementById('searchInput');
            if (searchInput && searchInput.value.trim()) {
                url += `&search=${encodeURIComponent(searchInput.value.trim())}`;
            }

            // إضافة فلتر الفئة إذا كان محدد
            const categoryFilter = document.getElementById('categoryFilter');
            if (categoryFilter && categoryFilter.value) {
                url += `&category=${encodeURIComponent(categoryFilter.value)}`;
            }

            // إضافة فلاتر إضافية
            const fileTypeFilter = document.getElementById('fileTypeFilter');
            if (fileTypeFilter && fileTypeFilter.value) {
                url += `&file_type=${encodeURIComponent(fileTypeFilter.value)}`;
            }

            // إضافة فلتر حجم الملف
            const fileSizeFilter = document.getElementById('fileSizeFilter');
            if (fileSizeFilter && fileSizeFilter.value) {
                url += `&file_size=${encodeURIComponent(fileSizeFilter.value)}`;
            }

            // إضافة فلاتر التاريخ
            const filterToday = document.getElementById('filterUploadedToday');
            if (filterToday && filterToday.checked) {
                url += `&uploaded_today=1`;
            }

            const filterWeek = document.getElementById('filterThisWeek');
            if (filterWeek && filterWeek.checked) {
                url += `&uploaded_this_week=1`;
            }

            const filterMonth = document.getElementById('filterThisMonth');
            if (filterMonth && filterMonth.checked) {
                url += `&uploaded_this_month=1`;
            }

            const response = await fetch(url);
            const result = await response.json();

            if (result.success) {
                const newCount = result.data.documents.length;
                const oldCount = this.documents.length;

                // حفظ المستندات الحالية (للصفحة الحالية فقط)
                this.currentDocuments = result.data.documents;

                // حفظ معلومات التصفح
                this.pagination = result.data.pagination;

                // حفظ جميع المستندات فقط إذا كنا في الصفحة الأولى وبدون فلاتر
                if (this.currentPage === 1 && !this.hasActiveFilters()) {
                    this.documents = result.data.documents;
                    this.filteredDocuments = [...this.documents];
                } else {
                    // للصفحات الأخرى أو مع الفلاتر، نحتفظ بالمستندات المفلترة السابقة
                    this.filteredDocuments = this.currentDocuments;
                }

                this.lastUpdate = new Date();

                this.renderDocuments();
                this.updateFilterStatus();

                // إشعار بتحديث المستندات إذا كان هناك مستندات جديدة
                if (silent && newCount > oldCount) {
                    this.showNotification(`تم تحديث ${newCount - oldCount} مستند جديد`, 'success');
                }

                // تحديث حالة أزرار الحذف المتعدد
                setTimeout(() => this.updateBulkDeleteButton(), 100);
            } else {
                if (!silent) {
                    documentsList.innerHTML = '<div class="empty-state"><i data-lucide="file-x"></i><h3>لا توجد مستندات</h3><p>ابدأ برفع أول مستند لك</p></div>';
                    this.setupLucideIcons();
                    this.updateBulkDeleteButton(); // تحديث حالة الأزرار حتى عند عدم وجود مستندات
                }
            }
        } catch (error) {
            console.error('Load documents error:', error);
            if (!silent) {
                documentsList.innerHTML = '<div class="empty-state"><i data-lucide="alert-circle"></i><h3>خطأ في تحميل المستندات</h3><p>حاول مرة أخرى لاحقاً</p></div>';
                this.setupLucideIcons();
                this.showNotification('فشل في تحديث المستندات', 'error');
                this.updateBulkDeleteButton(); // تحديث حالة الأزرار حتى في حالة الخطأ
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

    filterDocuments() {
        this.applyAllFilters();
    }

    applyDateFilters() {
        this.applyAllFilters();
    }

    applyAllFilters() {
        // إعادة تعيين الصفحة الحالية إلى الأولى عند تطبيق فلاتر جديدة
        this.currentPage = 1;
        
        // تحميل المستندات من الخادم مع الفلاتر الجديدة
        this.loadDocuments(false);
    }

    updateFilterStatus() {
        // استخدام معلومات التصفح من الخادم إذا كانت متوفرة
        let totalDocuments, filteredCount;
        
        if (this.pagination) {
            totalDocuments = this.pagination.total_count;
            filteredCount = this.pagination.total_count;
        } else {
            totalDocuments = this.documents.length;
            filteredCount = this.filteredDocuments.length;
        }
        
        // تحديث عداد النتائج
        let statusText = `عرض ${filteredCount} مستند`;
        
        // إضافة معلومات الفلاتر النشطة
        const activeFilters = this.getActiveFilters();
        if (activeFilters.length > 0) {
            statusText += ` (مفلتر: ${activeFilters.join(', ')})`;
        }

        // عرض الحالة
        const filterStatus = document.getElementById('filterStatus');
        if (filterStatus) {
            filterStatus.textContent = statusText;
        }

        // إضافة زر مسح الفلاتر إذا كانت هناك فلاتر نشطة
        this.updateClearFiltersButton(activeFilters.length > 0);
    }

    getActiveFilters() {
        const activeFilters = [];
        
        const searchTerm = document.getElementById('searchInput')?.value || '';
        const categoryFilter = document.getElementById('categoryFilter')?.value || '';
        const fileTypeFilter = document.getElementById('fileTypeFilter')?.value || '';
        const fileSizeFilter = document.getElementById('fileSizeFilter')?.value || '';
        const filterToday = document.getElementById('filterUploadedToday')?.checked;
        const filterWeek = document.getElementById('filterThisWeek')?.checked;
        const filterMonth = document.getElementById('filterThisMonth')?.checked;

        if (searchTerm) activeFilters.push(`البحث: "${searchTerm}"`);
        if (categoryFilter) activeFilters.push(`الفئة: ${categoryFilter}`);
        if (fileTypeFilter) activeFilters.push(`النوع: ${fileTypeFilter.toUpperCase()}`);
        if (fileSizeFilter) {
            const sizeLabels = {
                'small': 'صغير',
                'medium': 'متوسط', 
                'large': 'كبير'
            };
            activeFilters.push(`الحجم: ${sizeLabels[fileSizeFilter]}`);
        }
        if (filterToday) activeFilters.push('اليوم');
        if (filterWeek) activeFilters.push('هذا الأسبوع');
        if (filterMonth) activeFilters.push('هذا الشهر');

        return activeFilters;
    }

    updateClearFiltersButton(show) {
        let clearBtn = document.getElementById('clearFiltersBtn');
        
        if (show && !clearBtn) {
            // إنشاء زر مسح الفلاتر
            clearBtn = document.createElement('button');
            clearBtn.id = 'clearFiltersBtn';
            clearBtn.className = 'btn-secondary clear-filters-btn';
            clearBtn.innerHTML = '<i data-lucide="x-circle"></i> مسح الفلاتر';
            clearBtn.addEventListener('click', () => this.clearAllFilters());
            
            // إضافة الزر بجانب أزرار التحكم الأخرى
            const sectionActions = document.querySelector('.section-actions');
            if (sectionActions) {
                sectionActions.insertBefore(clearBtn, sectionActions.firstChild);
                this.setupLucideIcons();
            }
        } else if (!show && clearBtn) {
            // إزالة زر مسح الفلاتر
            clearBtn.remove();
        }
    }

    clearAllFilters() {
        // مسح جميع الفلاتر
        const searchInput = document.getElementById('searchInput');
        const categoryFilter = document.getElementById('categoryFilter');
        const fileTypeFilter = document.getElementById('fileTypeFilter');
        const fileSizeFilter = document.getElementById('fileSizeFilter');
        const filterToday = document.getElementById('filterUploadedToday');
        const filterWeek = document.getElementById('filterThisWeek');
        const filterMonth = document.getElementById('filterThisMonth');

        if (searchInput) searchInput.value = '';
        if (categoryFilter) categoryFilter.value = '';
        if (fileTypeFilter) fileTypeFilter.value = '';
        if (fileSizeFilter) fileSizeFilter.value = '';
        if (filterToday) filterToday.checked = false;
        if (filterWeek) filterWeek.checked = false;
        if (filterMonth) filterMonth.checked = false;

        // تطبيق الفلاتر المحدثة
        this.applyAllFilters();
        
        // إظهار إشعار
        this.showNotification('تم مسح جميع الفلاتر', 'info');
    }

    toggleAdvancedFilters() {
        const filterSection = document.querySelector('.filter-section');
        const toggleBtn = document.getElementById('advancedSearchToggle');
        
        if (filterSection && toggleBtn) {
            const isHidden = filterSection.style.display === 'none';
            
            if (isHidden) {
                filterSection.style.display = 'block';
                toggleBtn.innerHTML = '<i data-lucide="sliders-horizontal"></i> إخفاء الفلاتر';
                toggleBtn.classList.add('active');
            } else {
                filterSection.style.display = 'none';
                toggleBtn.innerHTML = '<i data-lucide="sliders-horizontal"></i> فلاتر متقدمة';
                toggleBtn.classList.remove('active');
            }
            
            this.setupLucideIcons();
        }
    }

    initializeFilters() {
        // إظهار الفلاتر المتقدمة بشكل افتراضي للاختبار
        const filterSection = document.querySelector('.filter-section');
        if (filterSection) {
            filterSection.style.display = 'block';
        }
        
        // تحديث زر الفلاتر المتقدمة
        const toggleBtn = document.getElementById('advancedSearchToggle');
        if (toggleBtn) {
            toggleBtn.innerHTML = '<i data-lucide="sliders-horizontal"></i> إخفاء الفلاتر';
            toggleBtn.classList.add('active');
        }
    }

    updateFilterStatistics() {
        // إحصائيات سريعة للفلاتر
        const stats = this.calculateFilterStatistics();
        this.displayFilterStatistics(stats);
    }

    calculateFilterStatistics() {
        const stats = {
            total: this.documents.length,
            filtered: this.filteredDocuments.length,
            categories: {},
            fileTypes: {},
            sizes: { small: 0, medium: 0, large: 0 },
            dates: { today: 0, week: 0, month: 0 }
        };

        // إحصائيات الفئات وأنواع الملفات
        this.filteredDocuments.forEach(doc => {
            // الفئات
            stats.categories[doc.category] = (stats.categories[doc.category] || 0) + 1;
            
            // أنواع الملفات
            const fileType = doc.file_type.toLowerCase();
            stats.fileTypes[fileType] = (stats.fileTypes[fileType] || 0) + 1;
            
            // أحجام الملفات
            const fileSizeBytes = parseInt(doc.file_size) || 0;
            const fileSizeMB = fileSizeBytes / (1024 * 1024);
            
            if (fileSizeMB < 1) stats.sizes.small++;
            else if (fileSizeMB <= 10) stats.sizes.medium++;
            else stats.sizes.large++;
            
            // التواريخ
            const uploadDate = new Date(doc.upload_date);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            
            const weekAgo = new Date(today);
            weekAgo.setDate(today.getDate() - 7);
            
            const monthAgo = new Date(today);
            monthAgo.setMonth(today.getMonth() - 1);
            
            if (uploadDate >= today) stats.dates.today++;
            if (uploadDate >= weekAgo) stats.dates.week++;
            if (uploadDate >= monthAgo) stats.dates.month++;
        });

        return stats;
    }

    displayFilterStatistics(stats) {
        // عرض الإحصائيات في tooltip أو في منطقة مخصصة
        const filterStatus = document.getElementById('filterStatus');
        if (filterStatus && stats.filtered < stats.total) {
            const percentage = Math.round((stats.filtered / stats.total) * 100);
            
            // إحصائيات مفصلة للفئات
            let categoryStats = '';
            if (Object.keys(stats.categories).length > 0) {
                categoryStats = '\nتوزيع الفئات:\n';
                Object.entries(stats.categories).forEach(([category, count]) => {
                    categoryStats += `• ${category}: ${count}\n`;
                });
            }
            
            filterStatus.title = `إحصائيات الفلترة:\n` +
                `المجموع: ${stats.total}\n` +
                `المفلتر: ${stats.filtered} (${percentage}%)\n` +
                `الفئات: ${Object.keys(stats.categories).length}\n` +
                `أنواع الملفات: ${Object.keys(stats.fileTypes).length}` +
                categoryStats;
        }
    }

    quickFilterByCategory(category) {
        const categoryFilter = document.getElementById('categoryFilter');
        if (categoryFilter) {
            categoryFilter.value = category;
            this.applyAllFilters();
            this.showNotification(`تم الفلترة حسب الفئة: ${category}`, 'info');
        }
    }

    quickFilterByFileType(fileType) {
        const fileTypeFilter = document.getElementById('fileTypeFilter');
        if (fileTypeFilter) {
            // إظهار الفلاتر المتقدمة إذا كانت مخفية
            const filterSection = document.querySelector('.filter-section');
            if (filterSection && filterSection.style.display === 'none') {
                this.toggleAdvancedFilters();
            }
            
            fileTypeFilter.value = fileType;
            this.applyAllFilters();
            this.showNotification(`تم الفلترة حسب نوع الملف: ${fileType.toUpperCase()}`, 'info');
        }
    }

    getCategoryIcon(category) {
        const icons = {
            'وارد': 'inbox',
            'صادر': 'send',
            'إداري': 'briefcase',
            'مالي': 'dollar-sign',
            'تقني': 'cpu',
            'قانوني': 'scale',
            'أخرى': 'file-text'
        };
        return icons[category] || 'file-text';
    }

    hasActiveFilters() {
        const searchInput = document.getElementById('searchInput');
        const categoryFilter = document.getElementById('categoryFilter');
        const fileTypeFilter = document.getElementById('fileTypeFilter');
        const fileSizeFilter = document.getElementById('fileSizeFilter');
        const filterToday = document.getElementById('filterUploadedToday');
        const filterWeek = document.getElementById('filterThisWeek');
        const filterMonth = document.getElementById('filterThisMonth');

        return (
            (searchInput && searchInput.value.trim()) ||
            (categoryFilter && categoryFilter.value) ||
            (fileTypeFilter && fileTypeFilter.value) ||
            (fileSizeFilter && fileSizeFilter.value) ||
            (filterToday && filterToday.checked) ||
            (filterWeek && filterWeek.checked) ||
            (filterMonth && filterMonth.checked)
        );
    }

    changePage(direction) {
        // التحقق من معلومات التصفح من API أولاً
        if (this.pagination) {
            const totalPages = this.pagination.total_pages;
            const newPage = this.currentPage + direction;

            if (newPage >= 1 && newPage <= totalPages) {
                this.currentPage = newPage;
                // إعادة تحميل البيانات من API للصفحة الجديدة
                this.loadDocuments(false);
            } else {
                console.log('Page out of bounds:', { newPage, totalPages, direction });
            }
        } else {
            // الرجوع للتصفح المحلي إذا لم تكن هناك معلومات تصفح من API
            const totalPages = Math.ceil(this.filteredDocuments.length / this.itemsPerPage);
            const newPage = this.currentPage + direction;

            if (newPage >= 1 && newPage <= totalPages) {
                this.currentPage = newPage;
                this.renderDocuments();
                this.updatePagination(this.filteredDocuments.length);
            } else {
                console.log('Local page out of bounds:', { newPage, totalPages, direction });
            }
        }
    }

    renderDocuments() {
        const documentsList = document.getElementById('documentsList');

        // استخدام المستندات الحالية من API إذا كانت متوفرة
        const currentDocs = this.currentDocuments || this.filteredDocuments;

        if (currentDocs.length === 0) {
            documentsList.innerHTML = '<div class="empty-state"><i data-lucide="search"></i><h3>لا توجد نتائج</h3><p>جرب تغيير معايير البحث</p></div>';
            this.setupLucideIcons();
            this.updatePagination(0);
            this.updateBulkDeleteButton(); // تحديث حالة الأزرار حتى عند عدم وجود مستندات
            return;
        }

        // إنشاء جدول المستندات
        const tableHTML = this.createDocumentsTable(currentDocs);
        documentsList.innerHTML = tableHTML;

        this.setupLucideIcons();
        this.updatePagination(this.pagination ? this.pagination.total_count : currentDocs.length);
        this.setupCheckboxEvents();
        this.updateBulkDeleteButton();
    }

    createDocumentsTable(documents) {
        const tableHeader = `
            <div class="documents-table-container">
                <table class="documents-table">
                    <thead>
                        <tr>
                            <th class="select-column">
                                <input type="checkbox" id="selectAllTableCheckbox" class="table-select-all">
                            </th>
                            <th class="title-column">العنوان</th>
                            <th class="category-column">الفئة</th>
                            <th class="description-column">الوصف</th>
                            <th class="date-column">تاريخ الرفع</th>
                            <th class="size-column">الحجم</th>
                            <th class="type-column">النوع</th>
                            <th class="actions-column">الإجراءات</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        const tableRows = documents.map(doc => this.createDocumentRow(doc)).join('');
        
        const tableFooter = `
                    </tbody>
                </table>
            </div>
        `;

        return tableHeader + tableRows + tableFooter;
    }

    createDocumentRow(doc) {
        console.log(`📝 إنشاء صف للمستند: ${doc.id} - ${doc.title}`);
        const uploadDate = new Date(doc.upload_date).toLocaleDateString('ar-LY');
        const fileSize = this.formatFileSize(doc.file_size);

        return `
            <tr class="document-row">
                <td class="select-cell">
                    <input type="checkbox" class="document-checkbox" data-id="${doc.id}" id="doc-${doc.id}">
                </td>
                <td class="title-cell">
                    <div class="document-title">
                        <i data-lucide="${this.getCategoryIcon(doc.category)}"></i>
                        <span>${doc.title}</span>
                    </div>
                </td>
                <td class="category-cell">
                    <span class="category-badge category-${doc.category.toLowerCase()}"
                          onclick="documentsApp.quickFilterByCategory('${doc.category}')"
                          title="انقر للفلترة حسب هذه الفئة">${doc.category}</span>
                </td>
                <td class="description-cell">
                    <span class="description-text">${doc.description || 'لا يوجد وصف'}</span>
                </td>
                <td class="date-cell">
                    <span class="date-text">
                        <i data-lucide="calendar"></i>
                        ${uploadDate}
                    </span>
                </td>
                <td class="size-cell">
                    <span class="size-text">
                        <i data-lucide="hard-drive"></i>
                        ${fileSize}
                    </span>
                </td>
                <td class="type-cell">
                    <span class="type-badge"
                          onclick="documentsApp.quickFilterByFileType('${doc.file_type.toLowerCase()}')"
                          title="انقر للفلترة حسب نوع الملف">
                        <i data-lucide="file-type"></i>
                        ${doc.file_type.toUpperCase()}
                    </span>
                </td>
                <td class="actions-cell">
                    <div class="table-actions">
                        <button onclick="documentsApp.viewDocument(${doc.id})" class="btn-table-action btn-view" title="عرض">
                            <i data-lucide="eye"></i>
                        </button>
                        <button onclick="documentsApp.editDocument(${doc.id})" class="btn-table-action btn-edit" title="تعديل">
                            <i data-lucide="edit"></i>
                        </button>
                        <button onclick="documentsApp.printDocument(${doc.id})" class="btn-table-action btn-print" title="طباعة">
                            <i data-lucide="printer"></i>
                        </button>
                        <a href="php/download.php?id=${doc.id}" class="btn-table-action btn-download" title="تحميل">
                            <i data-lucide="download"></i>
                        </a>
                        <button onclick="documentsApp.deleteDocument(${doc.id})" class="btn-table-action btn-delete" title="حذف">
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }

    createDocumentCard(doc) {
        const uploadDate = new Date(doc.upload_date).toLocaleDateString('ar-LY');
        const fileSize = this.formatFileSize(doc.file_size);

        return `
            <div class="document-card">
                <div class="document-header">
                    <div class="document-select">
                        <input type="checkbox" class="document-checkbox" data-id="${doc.id}" id="doc-${doc.id}">
                        <label for="doc-${doc.id}" class="checkbox-label"></label>
                    </div>
                    <div class="document-title">
                        <i data-lucide="file-text"></i>
                        <span>${doc.title}</span>
                    </div>
                    <span class="document-category">${doc.category}</span>
                </div>
                <div class="document-description">${doc.description || 'لا يوجد وصف'}</div>
                <div class="document-meta">
                    <span><i data-lucide="calendar"></i> ${uploadDate}</span>
                    <span><i data-lucide="hard-drive"></i> ${fileSize}</span>
                    <span><i data-lucide="file-type"></i> ${doc.file_type.toUpperCase()}</span>
                </div>
                <div class="document-actions">
                    <button onclick="documentsApp.viewDocument(${doc.id})" class="btn btn-view" title="عرض">
                        <i data-lucide="eye"></i>
                    </button>
                    <a href="php/download.php?id=${doc.id}" class="btn btn-download" title="تحميل">
                        <i data-lucide="download"></i>
                    </a>
                    <button onclick="documentsApp.deleteDocument(${doc.id})" class="btn btn-delete" title="حذف">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            </div>
        `;
    }

    updatePagination(totalItems) {
        let totalPages, hasNext, hasPrev;

        // استخدام معلومات التصفح من API إذا كانت متوفرة
        if (this.pagination) {
            totalPages = this.pagination.total_pages;
            hasNext = this.pagination.has_next;
            hasPrev = this.pagination.has_prev;

            console.log('Using API pagination:', {
                currentPage: this.currentPage,
                totalPages: totalPages,
                hasNext: hasNext,
                hasPrev: hasPrev,
                totalCount: this.pagination.total_count
            });
        } else {
            // الرجوع للحسابات المحلية إذا لم تكن هناك معلومات من API
            totalPages = Math.ceil(totalItems / this.itemsPerPage);
            hasNext = this.currentPage < totalPages;
            hasPrev = this.currentPage > 1;

            console.log('Using local pagination:', {
                currentPage: this.currentPage,
                totalPages: totalPages,
                hasNext: hasNext,
                hasPrev: hasPrev,
                totalItems: totalItems
            });
        }

        const pageInfo = document.getElementById('pageInfo');
        const prevPage = document.getElementById('prevPage');
        const nextPage = document.getElementById('nextPage');

        if (pageInfo) {
            pageInfo.textContent = `الصفحة ${this.currentPage} من ${totalPages}`;
        }

        if (prevPage) {
            prevPage.disabled = !hasPrev;
            console.log('Prev button disabled:', !hasPrev);
        }

        if (nextPage) {
            nextPage.disabled = !hasNext;
            console.log('Next button disabled:', !hasNext);
        }
    }

    setupCheckboxEvents() {
        // إضافة event listeners للـ checkboxes
        const checkboxes = document.querySelectorAll('.document-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.addEventListener('change', () => this.updateBulkDeleteButton());
        });

        // إضافة event listener لـ checkbox "تحديد الكل" في الجدول
        const selectAllTableCheckbox = document.getElementById('selectAllTableCheckbox');
        if (selectAllTableCheckbox) {
            selectAllTableCheckbox.addEventListener('change', () => this.toggleSelectAllTable());
        }
    }

    toggleSelectAll() {
        const checkboxes = document.querySelectorAll('.document-checkbox');
        const selectAllBtn = document.getElementById('selectAllBtn');
        
        if (checkboxes.length === 0) return;
        
        // التحقق من حالة التحديد الحالية
        const checkedCount = document.querySelectorAll('.document-checkbox:checked').length;
        const shouldCheck = checkedCount === 0;
        
        // تحديد/إلغاء تحديد جميع الـ checkboxes
        checkboxes.forEach(checkbox => {
            checkbox.checked = shouldCheck;
        });
        
        // تحديث checkbox "تحديد الكل" في الجدول
        const selectAllTableCheckbox = document.getElementById('selectAllTableCheckbox');
        if (selectAllTableCheckbox) {
            selectAllTableCheckbox.checked = shouldCheck;
        }
        
        // تحديث نص الزر
        if (selectAllBtn) {
            selectAllBtn.textContent = shouldCheck ? 'إلغاء تحديد الكل' : 'تحديد الكل';
        }
        
        this.updateBulkDeleteButton();
    }

    toggleSelectAllTable() {
        const selectAllTableCheckbox = document.getElementById('selectAllTableCheckbox');
        const checkboxes = document.querySelectorAll('.document-checkbox');
        const selectAllBtn = document.getElementById('selectAllBtn');
        
        if (!selectAllTableCheckbox || checkboxes.length === 0) return;
        
        const shouldCheck = selectAllTableCheckbox.checked;
        
        // تحديد/إلغاء تحديد جميع الـ checkboxes
        checkboxes.forEach(checkbox => {
            checkbox.checked = shouldCheck;
        });
        
        // تحديث نص الزر
        if (selectAllBtn) {
            selectAllBtn.textContent = shouldCheck ? 'إلغاء تحديد الكل' : 'تحديد الكل';
        }
        
        this.updateBulkDeleteButton();
    }

    updateBulkDeleteButton() {
        const selectedCount = document.querySelectorAll('.document-checkbox:checked').length;
        const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
        const selectAllBtn = document.getElementById('selectAllBtn');
        const selectAllTableCheckbox = document.getElementById('selectAllTableCheckbox');
        
        if (bulkDeleteBtn) {
            if (selectedCount > 0) {
                bulkDeleteBtn.disabled = false;
                bulkDeleteBtn.textContent = `حذف المحدد (${selectedCount})`;
            } else {
                bulkDeleteBtn.disabled = true;
                bulkDeleteBtn.textContent = 'حذف المحدد';
            }
        }
        
        // تحديث نص زر "تحديد الكل"
        const totalCheckboxes = document.querySelectorAll('.document-checkbox').length;
        if (selectAllBtn) {
            if (selectedCount === totalCheckboxes && totalCheckboxes > 0) {
                selectAllBtn.textContent = 'إلغاء تحديد الكل';
            } else {
                selectAllBtn.textContent = 'تحديد الكل';
            }
        }
        
        // تحديث checkbox "تحديد الكل" في الجدول
        if (selectAllTableCheckbox) {
            selectAllTableCheckbox.checked = selectedCount === totalCheckboxes && totalCheckboxes > 0;
        }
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

    async bulkDelete() {
        const selectedDocuments = document.querySelectorAll('.document-checkbox:checked');
        if (selectedDocuments.length === 0) {
            this.showNotification('لم يتم اختيار أي مستند', 'warning');
            return;
        }

        if (!confirm(`هل أنت متأكد من حذف ${selectedDocuments.length} مستند؟`)) {
            return;
        }

        try {
            const deletePromises = Array.from(selectedDocuments).map(checkbox => {
                const id = checkbox.dataset.id;
                return fetch(`php/delete.php?id=${id}`, { method: 'DELETE' });
            });

            const responses = await Promise.all(deletePromises);
            const results = await Promise.all(responses.map(r => r.json()));

            const successCount = results.filter(r => r.success).length;
            const failCount = results.length - successCount;

            if (successCount > 0) {
                this.showNotification(`تم حذف ${successCount} مستند بنجاح`, 'success');
            }
            if (failCount > 0) {
                this.showNotification(`فشل في حذف ${failCount} مستند`, 'error');
            }

            this.loadDocuments();
            
            // إعادة تعيين حالة الأزرار
            setTimeout(() => {
                this.updateBulkDeleteButton();
                const selectAllBtn = document.getElementById('selectAllBtn');
                if (selectAllBtn) {
                    selectAllBtn.textContent = 'تحديد الكل';
                }
            }, 100);
            
        } catch (error) {
            console.error('Bulk delete error:', error);
            this.showNotification('حدث خطأ أثناء الحذف', 'error');
        }
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 بايت';

        const k = 1024;
        const sizes = ['بايت', 'كيلوبايت', 'ميجابايت', 'جيجابايت'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));

        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    viewDocument(id) {
        // البحث عن المستند
        const docData = this.documents.find(doc => doc.id == id);
        if (!docData) {
            this.showNotification('المستند غير موجود', 'error');
            return;
        }

        console.log('Viewing document:', docData);

        // فتح المستند في نافذة جديدة أو تبويب
        const downloadUrl = `php/download.php?id=${id}&view=1`;
        console.log('Download URL:', downloadUrl);

        // قائمة الملفات التي يمكن عرضها مباشرة في المتصفح
        const viewableExtensions = ['pdf', 'jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'txt', 'html', 'htm', 'css', 'js'];

        // استخراج امتداد الملف بشكل صحيح
        let fileExtension = '';
        if (docData.file_type) {
            fileExtension = docData.file_type.toLowerCase().replace('.', '');
        } else if (docData.file_name) {
            fileExtension = docData.file_name.split('.').pop().toLowerCase();
        }

        console.log('File extension:', fileExtension);
        console.log('Is viewable:', viewableExtensions.includes(fileExtension));

        try {
            // التحقق من إمكانية العرض المباشر
            if (viewableExtensions.includes(fileExtension)) {
                console.log('Attempting to open document in new window');

                // عرض المستند في نافذة جديدة
                const newWindow = window.open(downloadUrl, '_blank', 'width=900,height=700,scrollbars=yes,resizable=yes,status=yes,toolbar=yes,menubar=yes,location=yes');

                if (!newWindow) {
                    console.error('Failed to open new window - popup blocker may be active');
                    this.showNotification('تم حظر النافذة المنبثقة. يرجى السماح بالنوافذ المنبثقة لهذا الموقع أو استخدم خيار التحميل', 'warning');
                    // عرض معلومات المستند كبديل
                    setTimeout(() => this.showDocumentInfo(docData), 1000);
                    return;
                }

                // التحقق من تحميل النافذة
                let loadTimeout = setTimeout(() => {
                    console.warn('Document load timeout - closing window');
                    try {
                        newWindow.close();
                    } catch (e) {
                        console.warn('Could not close window:', e);
                    }
                    this.showNotification('انتهت مهلة تحميل المستند. قد يكون الملف تالف أو الاتصال بطيء', 'warning');
                }, 15000); // 15 ثانية مهلة

                // مراقبة تحميل النافذة
                let hasLoaded = false;
                newWindow.onload = () => {
                    clearTimeout(loadTimeout);
                    hasLoaded = true;
                    console.log('Document loaded successfully');
                };

                newWindow.onerror = (error) => {
                    clearTimeout(loadTimeout);
                    console.error('Error loading document in window:', error);
                    if (!hasLoaded) {
                        try {
                            newWindow.close();
                        } catch (e) {
                            console.warn('Could not close window:', e);
                        }
                        this.showNotification('فشل في تحميل المستند. قد يكون الملف غير مدعوم أو تالف', 'error');
                    }
                };

                // التركيز على النافذة الجديدة
                newWindow.focus();

            } else {
                console.log('Document not viewable directly, showing info modal');
                // للملفات الأخرى، عرض معلومات المستند مع خيار التحميل
                // تأخير عرض الـ modal لضمان جاهزية DOM
                setTimeout(() => {
                    this.showDocumentInfo(docData);
                }, 100);
            }
        } catch (error) {
            console.error('Error in viewDocument method:', error);
            this.showNotification('حدث خطأ أثناء محاولة فتح المستند: ' + error.message, 'error');

            // عرض معلومات المستند كبديل
            setTimeout(() => this.showDocumentInfo(docData), 1000);
        }
    }

    showDocumentInfo(docData) {
        // استدعاء الدالة الجديدة المحسنة
        this.showDocumentModal(docData);
    }

    showDocumentModal(docData) {
        // التحقق من توفر document object
        if (typeof document === 'undefined' || !document) {
            console.error('Document object is not available');
            this.showNotification('خطأ في النظام: كائن المستند غير متوفر', 'error');
            return;
        }

        // التحقق من وجود document.body
        if (!document.body) {
            console.error('document.body is not available');
            this.showNotification('خطأ في النظام: جسم المستند غير جاهز بعد', 'error');
            return;
        }

        // التحقق من توفر document.createElement
        if (typeof document.createElement !== 'function') {
            console.error('document.createElement is not a function');
            this.showNotification('خطأ في النظام: لا يمكن إنشاء عناصر DOM', 'error');
            return;
        }

        // التحقق من أن الصفحة جاهزة للاستخدام
        if (document.readyState !== 'complete' && document.readyState !== 'interactive') {
            console.warn('Document not ready, retrying in 100ms');
            setTimeout(() => this.showDocumentModal(document), 100);
            return;
        }

        try {
            const uploadDate = new Date(docData.upload_date).toLocaleString('ar-LY');
            const fileSize = this.formatFileSize(docData.file_size);
            const fileExtension = docData.file_type ? docData.file_type.toLowerCase().replace('.', '') : 'unknown';

            // إنشاء HTML للـ modal الجديد المحسن
            const modalHtml = `
                <div class="document-modal-overlay" id="documentModal">
                    <div class="document-modal">
                        <div class="document-modal-header">
                            <h3 class="document-modal-title">
                                <i data-lucide="file-text"></i>
                                ${docData.title}
                            </h3>
                            <button class="document-modal-close" onclick="documentsApp.closeDocumentModal()">
                                <i data-lucide="x"></i>
                            </button>
                        </div>
                        <div class="document-modal-body">
                            <div class="document-info-grid">
                                <div class="info-item">
                                    <div class="info-label">
                                        <i data-lucide="tag"></i>
                                        الفئة
                                    </div>
                                    <div class="info-value category">${docData.category}</div>
                                </div>
                                <div class="info-item">
                                    <div class="info-label">
                                        <i data-lucide="file-type"></i>
                                        نوع الملف
                                    </div>
                                    <div class="info-value file-type">${fileExtension.toUpperCase()}</div>
                                </div>
                                <div class="info-item">
                                    <div class="info-label">
                                        <i data-lucide="hard-drive"></i>
                                        حجم الملف
                                    </div>
                                    <div class="info-value file-size">${fileSize}</div>
                                </div>
                                <div class="info-item">
                                    <div class="info-label">
                                        <i data-lucide="calendar"></i>
                                        تاريخ الرفع
                                    </div>
                                    <div class="info-value upload-date">${uploadDate}</div>
                                </div>
                            </div>
                            ${docData.description ? `
                                <div class="info-item" style="grid-column: 1 / -1;">
                                    <div class="info-label">
                                        <i data-lucide="align-left"></i>
                                        الوصف
                                    </div>
                                    <div class="info-value">${docData.description}</div>
                                </div>
                            ` : ''}
                        </div>
                        <div class="document-modal-actions">
                            <a href="php/download.php?id=${docData.id}&view=1"
                               class="btn-document-action btn-view-document"
                               target="_blank"
                               onclick="this.target='_blank'; this.rel='noopener noreferrer';">
                                <i data-lucide="eye"></i>
                                فتح المستند
                            </a>
                            <a href="php/download.php?id=${docData.id}"
                               class="btn-document-action btn-download-document"
                               target="_blank">
                                <i data-lucide="download"></i>
                                تحميل المستند
                            </a>
                            <button class="btn-document-action btn-close-modal"
                                    onclick="documentsApp.closeDocumentModal()">
                                <i data-lucide="x"></i>
                                إغلاق
                            </button>
                        </div>
                    </div>
                </div>
            `;

            // إنشاء overlay للـ modal
            const overlay = document.createElement('div');
            overlay.innerHTML = modalHtml;

            // التحقق من وجود document.body
            if (!document.body) {
                console.error('document.body is not available');
                this.showNotification('خطأ في النظام: جسم المستند غير متوفر', 'error');
                return;
            }

            document.body.appendChild(overlay);

            // إضافة class show للـ animation
            setTimeout(() => {
                const modal = document.getElementById('documentModal');
                if (modal) {
                    modal.classList.add('show');
                }
            }, 10);

            // إعداد الأيقونات
            this.setupLucideIcons();

            // إضافة event listeners للـ modal
            this.setupModalEvents();

        } catch (error) {
            console.error('Error in showDocumentModal:', error);
            this.showNotification('حدث خطأ أثناء عرض المستند: ' + error.message, 'error');

            // محاولة عرض بديل إذا فشل الـ modal
            setTimeout(() => {
                try {
                    // إنشاء رابط تحميل مباشر كبديل
                    const downloadLink = `php/download.php?id=${docData.id}`;
                    const link = document.createElement('a');
                    link.href = downloadLink;
                    link.download = docData.title || 'document';
                    link.style.display = 'none';

                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);

                    this.showNotification('تم بدء تحميل المستند كبديل للعرض', 'info');
                } catch (fallbackError) {
                    console.error('Fallback download also failed:', fallbackError);
                    this.showNotification('فشل في فتح المستند. يرجى المحاولة مرة أخرى', 'error');
                }
            }, 2000);
        }
    }

    setupModalEvents() {
        const modal = document.getElementById('documentModal');
        if (!modal) return;

        // إغلاق الـ modal عند النقر خارج المحتوى
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeDocumentModal();
            }
        });

        // إغلاق الـ modal عند الضغط على ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal && modal.classList.contains('show')) {
                this.closeDocumentModal();
            }
        });
    }

    closeDocumentModal() {
        const modal = document.getElementById('documentModal');
        if (modal) {
            modal.classList.remove('show');
            // انتظار انتهاء animation قبل الحذف
            setTimeout(() => {
                modal.remove();
            }, 300);
        }
    }

    printDocument(id) {
        // البحث عن المستند
        const docData = this.documents.find(doc => doc.id == id);
        if (!docData) {
            this.showNotification('المستند غير موجود', 'error');
            return;
        }

        try {
            // قائمة الملفات التي يمكن طباعتها مباشرة
            const printableExtensions = ['pdf', 'jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'txt', 'html', 'htm'];

            // استخراج امتداد الملف بشكل صحيح
            let fileExtension = '';
            if (docData.file_type) {
                fileExtension = docData.file_type.toLowerCase().replace('.', '');
            } else if (docData.file_name) {
                fileExtension = docData.file_name.split('.').pop().toLowerCase();
            }

            if (printableExtensions.includes(fileExtension)) {
                // للملفات القابلة للطباعة المباشرة
                this.showNotification('جاري تحضير المستند للطباعة...', 'info');

                // إنشاء iframe مخفي للطباعة
                const printFrame = document.createElement('iframe');
                printFrame.style.display = 'none';
                printFrame.src = `php/print.php?id=${id}`;

                // إضافة iframe للصفحة
                document.body.appendChild(printFrame);

                // انتظار تحميل المستند ثم الطباعة
                printFrame.onload = () => {
                    try {
                        // طباعة المستند
                        printFrame.contentWindow.print();

                        // إزالة iframe بعد الطباعة
                        setTimeout(() => {
                            document.body.removeChild(printFrame);
                        }, 1000);

                        this.showNotification('تم إرسال المستند للطباعة', 'success');
                    } catch (printError) {
                        console.error('Print error:', printError);
                        document.body.removeChild(printFrame);

                        // بديل للطباعة: فتح في نافذة جديدة
                        this.openPrintWindow(id);
                    }
                };

                printFrame.onerror = () => {
                    document.body.removeChild(printFrame);
                    this.openPrintWindow(id);
                };

            } else {
                // للملفات الأخرى، فتح في نافذة جديدة
                this.openPrintWindow(id);
            }

        } catch (error) {
            console.error('Print document error:', error);
            this.showNotification('حدث خطأ أثناء محاولة طباعة المستند', 'error');
        }
    }

    openPrintWindow(id) {
        const printWindow = window.open(`php/print.php?id=${id}`, '_blank', 'width=800,height=600,scrollbars=yes,resizable=yes,status=yes,toolbar=yes,menubar=yes');

        if (printWindow) {
            printWindow.onload = () => {
                // محاولة الطباعة التلقائية
                try {
                    printWindow.print();
                } catch (e) {
                    console.warn('Auto-print failed, user will need to print manually');
                }
            };
            this.showNotification('تم فتح المستند في نافذة جديدة. استخدم Ctrl+P للطباعة', 'info');
        } else {
            this.showNotification('فشل في فتح نافذة الطباعة. قد يكون المتصفح يحظر النوافذ المنبثقة', 'warning');
        }
    }

    editDocument(id) {
        console.log('🔍 محاولة تعديل المستند:', id);
        console.log('📋 المستندات المتاحة:', this.documents.length);
        console.log('📋 المستندات الحالية:', this.currentDocuments.length);
        
        // البحث عن المستند في المستندات الحالية أولاً
        let docData = this.currentDocuments.find(doc => doc.id == id);
        
        // إذا لم يوجد، ابحث في جميع المستندات
        if (!docData) {
            docData = this.documents.find(doc => doc.id == id);
        }
        
        // إذا لم يوجد، ابحث في المستندات المفلترة
        if (!docData) {
            docData = this.filteredDocuments.find(doc => doc.id == id);
        }
        
        if (!docData) {
            console.error('❌ المستند غير موجود في أي من المصفوفات');
            console.log('🔍 البحث في المستندات:', this.documents.map(d => d.id));
            console.log('🔍 البحث في المستندات الحالية:', this.currentDocuments.map(d => d.id));
            console.log('🔍 البحث في المستندات المفلترة:', this.filteredDocuments.map(d => d.id));
            
            // محاولة الحصول على المستند مباشرة من الخادم
            this.showEditModalDirectly(id);
            return;
        }

        console.log('✅ تم العثور على المستند:', docData);

        // عرض نموذج التعديل
        this.showEditModal(docData);
    }

    async showEditModalDirectly(id) {
        console.log('🔄 محاولة الحصول على المستند مباشرة من الخادم:', id);
        
        try {
            // الحصول على بيانات المستند من API
            const response = await fetch(`php/get_document.php?id=${id}`);
            const result = await response.json();

            if (!result.success) {
                console.error('❌ فشل في الحصول على بيانات المستند من الخادم:', result.message);
                this.showNotification('فشل في الحصول على بيانات المستند', 'error');
                return;
            }

            console.log('✅ تم الحصول على المستند من الخادم:', result.data);
            
            // عرض نموذج التعديل مباشرة
            this.showEditModal(result.data);

        } catch (error) {
            console.error('❌ خطأ في الحصول على المستند:', error);
            this.showNotification('حدث خطأ أثناء تحميل بيانات المستند', 'error');
        }
    }

    async showEditModal(docData) {
        console.log('🎭 بدء عرض نموذج التعديل للمستند:', docData.id);
        
        try {
            // الحصول على بيانات المستند الحديثة من API
            console.log('📡 طلب بيانات المستند من الخادم...');
            const response = await fetch(`php/get_document.php?id=${docData.id}`);
            const result = await response.json();

            if (!result.success) {
                console.error('❌ فشل في الحصول على بيانات المستند:', result.message);
                this.showNotification('فشل في الحصول على بيانات المستند', 'error');
                return;
            }

            console.log('✅ تم الحصول على بيانات المستند الحديثة:', result.data);
            const freshDocData = result.data;

            // إنشاء HTML لنموذج التعديل
            const modalHtml = `
                <div class="document-modal-overlay" id="editDocumentModal">
                    <div class="document-modal edit-modal">
                        <div class="document-modal-header">
                            <h3 class="document-modal-title">
                                <i data-lucide="edit"></i>
                                تعديل المستند
                            </h3>
                            <button class="document-modal-close" onclick="documentsApp.closeEditModal()">
                                <i data-lucide="x"></i>
                            </button>
                        </div>
                        <div class="document-modal-body">
                            <form id="editDocumentForm" class="edit-form">
                                <div class="form-group">
                                    <label for="editTitle" class="form-label">
                                        <i data-lucide="file-text"></i>
                                        العنوان *
                                    </label>
                                    <input type="text" id="editTitle" name="title" class="form-input"
                                           value="${freshDocData.title}" maxlength="255" required>
                                    <div class="form-help">الحد الأقصى 255 حرف</div>
                                </div>

                                <div class="form-group">
                                    <label for="editCategory" class="form-label">
                                        <i data-lucide="tag"></i>
                                        الفئة *
                                    </label>
                                    <select id="editCategory" name="category" class="form-input" required>
                                        <option value="وارد" ${freshDocData.category === 'وارد' ? 'selected' : ''}>وارد</option>
                                        <option value="صادر" ${freshDocData.category === 'صادر' ? 'selected' : ''}>صادر</option>
                                        <option value="إداري" ${freshDocData.category === 'إداري' ? 'selected' : ''}>إداري</option>
                                        <option value="مالي" ${freshDocData.category === 'مالي' ? 'selected' : ''}>مالي</option>
                                        <option value="تقني" ${freshDocData.category === 'تقني' ? 'selected' : ''}>تقني</option>
                                        <option value="قانوني" ${freshDocData.category === 'قانوني' ? 'selected' : ''}>قانوني</option>
                                        <option value="أخرى" ${freshDocData.category === 'أخرى' ? 'selected' : ''}>أخرى</option>
                                    </select>
                                </div>

                                <div class="form-group">
                                    <label for="editDescription" class="form-label">
                                        <i data-lucide="align-left"></i>
                                        الوصف
                                    </label>
                                    <textarea id="editDescription" name="description" class="form-input form-textarea"
                                              maxlength="1000" rows="4">${freshDocData.description || ''}</textarea>
                                    <div class="form-help">الحد الأقصى 1000 حرف</div>
                                </div>

                                <div class="document-info-section">
                                    <h4>معلومات الملف (للقراءة فقط)</h4>
                                    <div class="info-grid">
                                        <div class="info-item">
                                            <span class="info-label">اسم الملف:</span>
                                            <span class="info-value">${freshDocData.file_name}</span>
                                        </div>
                                        <div class="info-item">
                                            <span class="info-label">نوع الملف:</span>
                                            <span class="info-value">${freshDocData.file_type.toUpperCase()}</span>
                                        </div>
                                        <div class="info-item">
                                            <span class="info-label">حجم الملف:</span>
                                            <span class="info-value">${this.formatFileSize(freshDocData.file_size)}</span>
                                        </div>
                                        <div class="info-item">
                                            <span class="info-label">تاريخ الرفع:</span>
                                            <span class="info-value">${new Date(freshDocData.upload_date).toLocaleString('ar-LY')}</span>
                                        </div>
                                    </div>
                                </div>

                                <div class="document-modal-actions" style="display: flex; justify-content: center; gap: 15px; padding: 25px 35px; border-top: 1px solid #e2e8f0; background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);">
                                    <button type="submit" class="btn-document-action btn-save-edit"
                                            id="saveBtn-${freshDocData.id}"
                                            style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; border: none; padding: 12px 24px; border-radius: 12px; font-size: 0.95rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; min-width: 140px; justify-content: center; transition: all 0.3s ease; box-shadow: 0 4px 15px rgba(16, 185, 129, 0.2);">
                                        <i data-lucide="save"></i>
                                        حفظ التغييرات
                                    </button>
                                    <button type="button" class="btn-document-action btn-cancel-edit"
                                            onclick="documentsApp.closeEditModal()"
                                            style="background: linear-gradient(135deg, #6b7280 0%, #4b5563 100%); color: white; border: none; padding: 12px 24px; border-radius: 12px; font-size: 0.95rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 8px; min-width: 140px; justify-content: center; transition: all 0.3s ease; box-shadow: 0 4px 15px rgba(107, 114, 128, 0.2);">
                                        <i data-lucide="x"></i>
                                        إلغاء
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            `;

            // إنشاء overlay للـ modal
            console.log('🏗️ إنشاء عنصر الـ modal...');
            const overlay = document.createElement('div');
            overlay.innerHTML = modalHtml;
            document.body.appendChild(overlay);
            console.log('✅ تم إضافة الـ modal إلى الصفحة');

            // فحص وجود الـ modal
            const modal = document.getElementById('editDocumentModal');
            if (modal) {
                console.log('✅ تم العثور على الـ modal في DOM');
            } else {
                console.error('❌ لم يتم العثور على الـ modal في DOM');
                return;
            }

            // فحص وجود زر الحفظ
            const saveBtn = document.querySelector('.btn-save-edit');
            if (saveBtn) {
                console.log('✅ تم العثور على زر الحفظ');
                console.log('   - النص:', saveBtn.textContent.trim());
                console.log('   - مرئي:', saveBtn.offsetWidth > 0 && saveBtn.offsetHeight > 0);
                console.log('   - الكلاسات:', saveBtn.className);
            } else {
                console.error('❌ لم يتم العثور على زر الحفظ');
            }

            // فحص منطقة الأزرار
            const actionsArea = document.querySelector('.document-modal-actions');
            if (actionsArea) {
                console.log('✅ تم العثور على منطقة الأزرار');
                console.log('   - عدد الأزرار:', actionsArea.children.length);
                console.log('   - مرئية:', actionsArea.offsetWidth > 0 && actionsArea.offsetHeight > 0);
            } else {
                console.error('❌ لم يتم العثور على منطقة الأزرار');
            }

            // إضافة class show للـ animation
            setTimeout(() => {
                const modal = document.getElementById('editDocumentModal');
                if (modal) {
                    modal.classList.add('show');
                    console.log('✅ تم إضافة class show للـ modal');
                } else {
                    console.error('❌ فشل في إضافة class show - الـ modal غير موجود');
                }
            }, 10);

            // إعداد الأيقونات
            console.log('🎨 إعداد الأيقونات...');
            this.setupLucideIcons();

            // إضافة event listeners للـ modal
            console.log('🔗 إعداد event listeners...');
            this.setupEditModalEvents();

            // التركيز على حقل العنوان
            setTimeout(() => {
                const titleInput = document.getElementById('editTitle');
                if (titleInput) {
                    titleInput.focus();
                    titleInput.select();
                    console.log('✅ تم التركيز على حقل العنوان');
                } else {
                    console.error('❌ لم يتم العثور على حقل العنوان');
                }
                
            // فحص نهائي لزر الحفظ بعد التحميل الكامل
                const finalSaveBtn = document.querySelector('.btn-save-edit');
                if (finalSaveBtn) {
                    console.log('🎯 الفحص النهائي لزر الحفظ:');
                    console.log('   - موجود: ✅');
                    console.log('   - النص:', finalSaveBtn.textContent.trim());
                    console.log('   - مرئي:', finalSaveBtn.offsetWidth > 0 && finalSaveBtn.offsetHeight > 0);
                    console.log('   - له onclick:', finalSaveBtn.onclick !== null);
                    console.log('   - الكلاسات:', finalSaveBtn.className);
                    console.log('   - معرف فريد:', finalSaveBtn.id);

                    const computedStyle = window.getComputedStyle(finalSaveBtn);
                    console.log('   - display:', computedStyle.display);
                    console.log('   - visibility:', computedStyle.visibility);
                    console.log('   - opacity:', computedStyle.opacity);

                    // اختبار النقر على الزر
                    finalSaveBtn.addEventListener('click', function(e) {
                        console.log('🎉 تم النقر على زر الحفظ!');
                        console.log('معرف الزر:', this.id);
                        console.log('نص الزر:', this.textContent.trim());
                    });

                    // إضافة تأثير بصري للتأكيد
                    finalSaveBtn.style.border = '2px solid #10b981';
                    finalSaveBtn.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.2)';

                    setTimeout(() => {
                        finalSaveBtn.style.border = '';
                        finalSaveBtn.style.boxShadow = '';
                    }, 2000);

                } else {
                    console.error('❌ الفحص النهائي: زر الحفظ غير موجود');
                }
            }, 100);

            console.log('🎉 تم إكمال إنشاء نموذج التعديل بنجاح');

        } catch (error) {
            console.error('❌ خطأ في showEditModal:', error);
            console.error('تفاصيل الخطأ:', error.stack);
            this.showNotification('حدث خطأ أثناء تحميل نموذج التعديل', 'error');
        }
    }

    setupEditModalEvents() {
        const modal = document.getElementById('editDocumentModal');
        if (!modal) return;

        // إغلاق الـ modal عند النقر خارج المحتوى
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeEditModal();
            }
        });

        // إغلاق الـ modal عند الضغط على ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal && modal.classList.contains('show')) {
                this.closeEditModal();
            }
        });

        // إضافة event listener للنموذج
        const form = document.getElementById('editDocumentForm');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                const id = form.closest('.document-modal-overlay').querySelector('.btn-save-edit').getAttribute('onclick').match(/\d+/)[0];
                this.updateDocument(parseInt(id));
            });
        }
    }

    closeEditModal() {
        const modal = document.getElementById('editDocumentModal');
        if (modal) {
            modal.classList.remove('show');
            // انتظار انتهاء animation قبل الحذف
            setTimeout(() => {
                modal.remove();
            }, 300);
        }
    }

    async updateDocument(id) {
        try {
            // التحقق من صحة النموذج
            const form = document.getElementById('editDocumentForm');
            if (!form) {
                this.showNotification('نموذج التعديل غير موجود', 'error');
                return;
            }

            if (!form.checkValidity()) {
                form.reportValidity();
                return;
            }

            // جمع البيانات من النموذج
            const formData = new FormData(form);
            formData.append('id', id);

            // عرض مؤشر التحميل
            const saveBtn = document.querySelector('.btn-save-edit');
            const originalText = saveBtn.innerHTML;
            saveBtn.innerHTML = '<i data-lucide="loader-2"></i> جاري الحفظ...';
            saveBtn.disabled = true;
            this.setupLucideIcons();

            // إرسال البيانات للخادم
            const response = await fetch('php/update_document.php', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();

            if (result.success) {
                this.showNotification('تم تحديث المستند بنجاح', 'success');
                this.closeEditModal();

                // إعادة تحميل المستندات
                setTimeout(() => {
                    this.loadDocuments();
                }, 500);
            } else {
                this.showNotification(result.message || 'فشل في تحديث المستند', 'error');
                // إعادة تفعيل الزر
                saveBtn.innerHTML = originalText;
                saveBtn.disabled = false;
                this.setupLucideIcons();
            }

        } catch (error) {
            console.error('Error in updateDocument:', error);
            this.showNotification('حدث خطأ أثناء تحديث المستند', 'error');

            // إعادة تفعيل الزر
            const saveBtn = document.querySelector('.btn-save-edit');
            if (saveBtn) {
                saveBtn.innerHTML = '<i data-lucide="save"></i> حفظ التغييرات';
                saveBtn.disabled = false;
                this.setupLucideIcons();
            }
        }
    }

    // تم إزالة دوال التعديل التلقائي والتحليل

    // إضافة أزرار التعديل التلقائي للجدول
    createDocumentRow(doc) {
        console.log(`📝 إنشاء صف للمستند: ${doc.id} - ${doc.title}`);
        const uploadDate = new Date(doc.upload_date).toLocaleDateString('ar-LY');
        const fileSize = this.formatFileSize(doc.file_size);

        return `
            <tr class="document-row">
                <td class="select-cell">
                    <input type="checkbox" class="document-checkbox" data-id="${doc.id}" id="doc-${doc.id}">
                </td>
                <td class="title-cell">
                    <div class="document-title">
                        <i data-lucide="${this.getCategoryIcon(doc.category)}"></i>
                        <span>${doc.title}</span>
                    </div>
                </td>
                <td class="category-cell">
                    <span class="category-badge category-${doc.category.toLowerCase()}"
                          onclick="documentsApp.quickFilterByCategory('${doc.category}')" 
                          title="انقر للفلترة حسب هذه الفئة">${doc.category}</span>
                </td>
                <td class="description-cell">
                    <span class="description-text">${doc.description || 'لا يوجد وصف'}</span>
                </td>
                <td class="date-cell">
                    <span class="date-text">
                        <i data-lucide="calendar"></i>
                        ${uploadDate}
                    </span>
                </td>
                <td class="size-cell">
                    <span class="size-text">
                        <i data-lucide="hard-drive"></i>
                        ${fileSize}
                    </span>
                </td>
                <td class="type-cell">
                    <span class="type-badge"
                          onclick="documentsApp.quickFilterByFileType('${doc.file_type.toLowerCase()}')" 
                          title="انقر للفلترة حسب نوع الملف">
                        <i data-lucide="file-type"></i>
                        ${doc.file_type.toUpperCase()}
                    </span>
                </td>
                <td class="actions-cell">
                    <div class="table-actions">
                        <button onclick="documentsApp.viewDocument(${doc.id})" class="btn-table-action btn-view" title="عرض">
                            <i data-lucide="eye"></i>
                        </button>
                        <button onclick="documentsApp.editDocument(${doc.id})" class="btn-table-action btn-edit" title="تعديل">
                            <i data-lucide="edit"></i>
                        </button>
                        <button onclick="documentsApp.printDocument(${doc.id})" class="btn-table-action btn-print" title="طباعة">
                            <i data-lucide="printer"></i>
                        </button>
                        <a href="php/download.php?id=${doc.id}" class="btn-table-action btn-download" title="تحميل">
                            <i data-lucide="download"></i>
                        </a>
                        <button onclick="documentsApp.deleteDocument(${doc.id})" class="btn-table-action btn-delete" title="حذف">
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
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
    window.documentsApp = new DocumentsApp();
});

// تنظيف عند مغادرة الصفحة
window.addEventListener('beforeunload', () => {
    if (window.documentsApp) {
        window.documentsApp.stopAutoRefresh();
    }
});

// دوال مساعدة للتفاعل من HTML
function deleteDocument(id) {
    if (window.documentsApp) {
        window.documentsApp.deleteDocument(id);
    }
}

// معالجة الأخطاء العامة
window.addEventListener('error', (e) => {
    console.error('JavaScript Error:', e.error);
    console.error('Error message:', e.message);
    console.error('Error filename:', e.filename);
    console.error('Error line:', e.lineno);
    console.error('Error column:', e.colno);

    // إخفاء الخطأ من المستخدم لتجربة أفضل، لكن تسجيله في console
    e.preventDefault();
});

window.addEventListener('unhandledrejection', (e) => {
    console.error('Unhandled Promise Rejection:', e.reason);

    // إخفاء الخطأ من المستخدم
    e.preventDefault();
});

// فحص سلامة البيئة عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
    console.log('Environment check:');
    console.log('document available:', typeof document !== 'undefined');
    console.log('document.createElement available:', typeof document !== 'undefined' && typeof document.createElement === 'function');
    console.log('document.getElementById available:', typeof document !== 'undefined' && typeof document.getElementById === 'function');
    console.log('document.body available:', typeof document !== 'undefined' && !!document.body);
    console.log('window available:', typeof window !== 'undefined');
    console.log('fetch available:', typeof fetch !== 'function');
});
