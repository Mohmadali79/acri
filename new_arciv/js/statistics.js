// نظام الأرشفة الإلكترونية - إدارة الإحصائيات
class StatisticsManager {
    constructor() {
        this.charts = {};
        this.isLoading = false;
        this.init();
    }

    async init() {
        // عرض حالة التحميل
        this.showLoadingState();

        // انتظار تحميل Chart.js إذا لم يكن متوفراً
        await this.waitForChartJS();

        await this.loadStatistics();
        this.initializeCharts();
        this.setupEventListeners();
        this.enhanceUX();
        this.setupAutoRefresh();

        // تحديث الإحصائيات كل 5 دقائق
        setInterval(() => this.loadStatistics(), 5 * 60 * 1000);
    }

    async waitForChartJS() {
        return new Promise((resolve) => {
            if (typeof Chart !== 'undefined') {
                resolve();
                return;
            }

            let attempts = 0;
            const checkChart = setInterval(() => {
                attempts++;
                if (typeof Chart !== 'undefined' || attempts > 100) {
                    clearInterval(checkChart);
                    resolve();
                }
            }, 100);
        });
    }

    showLoadingState() {
        // عرض حالة التحميل في البطاقات
        const statElements = [
            'totalDocuments', 'totalCategories', 'uploadsToday', 'downloadsToday',
            'storageUsed', 'activeUsers', 'todayUploads', 'todayDownloads', 'todayStorage',
            'weekUploads', 'weekDownloads', 'weekStorage', 'monthUploads', 'monthDownloads',
            'monthStorage', 'totalUploads', 'totalDownloads', 'totalStorage'
        ];

        statElements.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = 'جاري التحميل...';
                element.style.color = '#9ca3af';
            }
        });

        // عرض حالة التحميل في الرسوم البيانية
        const chartContainers = document.querySelectorAll('.chart-container canvas');
        chartContainers.forEach(canvas => {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#f3f4f6';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#9ca3af';
            ctx.font = '14px Cairo, Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('جاري تحميل البيانات...', canvas.width / 2, canvas.height / 2);
        });
    }

    async loadStatistics() {
        try {
            const response = await fetch('php/get_statistics.php');
            const result = await response.json();

            if (result.success) {
                this.updateStatisticsDisplay(result.data);
                this.updateCharts(result.data);
            } else {
                this.showNotification('فشل في تحميل الإحصائيات: ' + result.message, 'error');
            }
        } catch (error) {
            console.error('Error loading statistics:', error);
            this.showNotification('خطأ في تحميل الإحصائيات', 'error');
        }
    }

    updateStatisticsDisplay(data) {
        // تحديث البطاقات الرئيسية
        document.getElementById('totalDocuments').textContent = this.formatNumber(data.totalDocuments || 0);
        document.getElementById('totalCategories').textContent = this.formatNumber(data.totalCategories || 0);
        document.getElementById('uploadsToday').textContent = this.formatNumber(data.uploadsToday || 0);
        document.getElementById('downloadsToday').textContent = this.formatNumber(data.downloadsToday || 0);
        document.getElementById('storageUsed').textContent = this.formatStorage(data.storageUsed || 0);
        document.getElementById('activeUsers').textContent = this.formatNumber(data.activeUsers || 0);

        // تحديث الجدول المفصل
        document.getElementById('todayUploads').textContent = this.formatNumber(data.uploadsToday || 0);
        document.getElementById('todayDownloads').textContent = this.formatNumber(data.downloadsToday || 0);
        document.getElementById('todayStorage').textContent = this.formatStorage(data.todayStorage || 0);

        document.getElementById('weekUploads').textContent = this.formatNumber(data.weekUploads || 0);
        document.getElementById('weekDownloads').textContent = this.formatNumber(data.weekDownloads || 0);
        document.getElementById('weekStorage').textContent = this.formatStorage(data.weekStorage || 0);

        document.getElementById('monthUploads').textContent = this.formatNumber(data.monthUploads || 0);
        document.getElementById('monthDownloads').textContent = this.formatNumber(data.monthDownloads || 0);
        document.getElementById('monthStorage').textContent = this.formatStorage(data.monthStorage || 0);

        document.getElementById('totalUploads').textContent = this.formatNumber(data.totalDocuments || 0);
        document.getElementById('totalDownloads').textContent = this.formatNumber(data.totalDownloads || 0);
        document.getElementById('totalStorage').textContent = this.formatStorage(data.totalStorage || 0);

        // تحديث الإحصائيات المحسنة
        this.updateEnhancedStatistics(data);

        // تحديث معدل النمو
        const growthRateElement = document.getElementById('growthRate');
        const growthTrendElement = document.getElementById('growthTrend');

        if (growthRateElement && data.growthRate !== undefined) {
            const growthRate = data.growthRate;
            const trend = data.growthTrend;

            growthRateElement.textContent = growthRate + '%';

            // تحديث لون معدل النمو حسب الاتجاه
            if (trend === 'up') {
                growthRateElement.style.color = '#10b981';
                growthRateElement.innerHTML = growthRate + '% <i data-lucide="trending-up"></i>';
            } else if (trend === 'down') {
                growthRateElement.style.color = '#ef4444';
                growthRateElement.innerHTML = growthRate + '% <i data-lucide="trending-down"></i>';
            } else {
                growthRateElement.style.color = '#6b7280';
                growthRateElement.innerHTML = growthRate + '% <i data-lucide="minus"></i>';
            }

            if (growthTrendElement) {
                growthTrendElement.textContent = this.getGrowthTrendText(growthRate, trend);
                growthTrendElement.style.color = growthRateElement.style.color;
            }

            // إعادة تهيئة الأيقونات بعد التحديث
            if (typeof lucide !== 'undefined') {
                lucide.createIcons();
            }
        }

        // تحديث نشاط اليوم
        const dailyActivityElement = document.getElementById('dailyActivity');
        const dailyActivityTrendElement = document.getElementById('dailyActivityTrend');

        if (dailyActivityElement && data.dailyActivity !== undefined) {
            const dailyActivity = data.dailyActivity;
            const trend = data.dailyActivityTrend;
            const level = data.dailyActivityLevel;
            const color = data.dailyActivityColor;

            dailyActivityElement.textContent = dailyActivity + '%';
            dailyActivityElement.style.color = color;

            if (dailyActivityTrendElement) {
                dailyActivityTrendElement.textContent = level || 'غير محدد';
                dailyActivityTrendElement.style.color = color;
            }
        }

        // تحديث وقت آخر تحديث
        const lastUpdateElement = document.getElementById('lastUpdate');
        if (lastUpdateElement) {
            const now = new Date();
            const timeString = now.toLocaleTimeString('ar-SA', {
                hour: '2-digit',
                minute: '2-digit'
            });
            lastUpdateElement.textContent = timeString;
        }

        // تحديث وقت آخر تحديث في الجدول التفصيلي
        const tableLastUpdateElement = document.getElementById('tableLastUpdate');
        if (tableLastUpdateElement) {
            const now = new Date();
            const timeString = now.toLocaleTimeString('ar-SA', {
                hour: '2-digit',
                minute: '2-digit'
            });
            tableLastUpdateElement.textContent = timeString;
        }
    }

    // تحديث الإحصائيات المحسنة
    updateEnhancedStatistics(data) {
        // تحديث البطاقات الإضافية
        this.updateOverviewCards(data);

        // تحديث الجدولة الزمنية
        this.updateTimelineVisualization(data);

        // تحديث مؤشرات الأداء
        this.updatePerformanceIndicators(data);

        // تحديث الرسوم البيانية للمقارنة
        this.updateComparisonCharts(data);
    }

    // تحديث بطاقات النظرة العامة
    updateOverviewCards(data) {
        console.log('Updating overview cards with data:', data); // للتأكد من وصول البيانات

        // وقت الذروة
        const peakTimeElement = document.getElementById('peakTime');
        if (peakTimeElement) {
            const peakHour = data.peakHour || 9;
            const peakTime = `${peakHour}:00 ${peakHour >= 12 ? 'م' : 'ص'}`;
            peakTimeElement.textContent = peakTime;
            console.log('Updated peak time:', peakTime);
        } else {
            console.log('Peak time element not found');
        }

        // الفئة الأكثر استخداماً
        const topCategoryElement = document.getElementById('topCategory');
        if (topCategoryElement) {
            const topCategory = data.topCategory || 'غير محدد';
            topCategoryElement.textContent = topCategory;
            console.log('Updated top category:', topCategory);
        } else {
            console.log('Top category element not found');
        }

        // كفاءة النظام
        const systemEfficiencyElement = document.getElementById('systemEfficiency');
        if (systemEfficiencyElement) {
            const efficiency = data.systemEfficiency || 95.5;
            systemEfficiencyElement.textContent = efficiency + '%';
            console.log('Updated system efficiency:', efficiency);
        } else {
            console.log('System efficiency element not found');
        }

        // الاتجاه العام
        const generalTrendElement = document.getElementById('generalTrend');
        if (generalTrendElement) {
            const trend = data.generalTrend || 'مستقر';
            generalTrendElement.textContent = trend;
            console.log('Updated general trend:', trend);
        } else {
            console.log('General trend element not found');
        }
    }

    // تحديث الجدولة الزمنية
    updateTimelineVisualization(data) {
        // تحديث القيم الرقمية
        document.getElementById('todayUploads2').textContent = this.formatNumber(data.uploadsToday || 0);
        document.getElementById('todayDownloads2').textContent = this.formatNumber(data.downloadsToday || 0);
        document.getElementById('todayStorage2').textContent = this.formatStorage(data.todayStorage || 0);

        document.getElementById('weekUploads2').textContent = this.formatNumber(data.weekUploads || 0);
        document.getElementById('weekDownloads2').textContent = this.formatNumber(data.weekDownloads || 0);
        document.getElementById('weekStorage2').textContent = this.formatStorage(data.weekStorage || 0);

        document.getElementById('monthUploads2').textContent = this.formatNumber(data.monthUploads || 0);
        document.getElementById('monthDownloads2').textContent = this.formatNumber(data.monthDownloads || 0);
        document.getElementById('monthStorage2').textContent = this.formatStorage(data.monthStorage || 0);

        document.getElementById('totalUploads2').textContent = this.formatNumber(data.totalDocuments || 0);
        document.getElementById('totalDownloads2').textContent = this.formatNumber(data.totalDownloads || 0);
        document.getElementById('totalStorage2').textContent = this.formatStorage(data.totalStorage || 0);

        // تحديث الأشرطة المئوية
        this.updateProgressBars(data);
    }

    // تحديث الأشرطة المئوية
    updateProgressBars(data) {
        const maxUploads = Math.max(data.uploadsToday || 0, data.weekUploads || 0, data.monthUploads || 0, data.totalDocuments || 0);
        const maxDownloads = Math.max(data.downloadsToday || 0, data.weekDownloads || 0, data.monthDownloads || 0, data.totalDownloads || 0);
        const maxStorage = Math.max(data.todayStorage || 0, data.weekStorage || 0, data.monthStorage || 0, data.totalStorage || 0);

        // تحديث أشرطة الرفع
        this.setProgressBar('todayUploadsBar', (data.uploadsToday || 0) / maxUploads * 100);
        this.setProgressBar('weekUploadsBar', (data.weekUploads || 0) / maxUploads * 100);
        this.setProgressBar('monthUploadsBar', (data.monthUploads || 0) / maxUploads * 100);
        this.setProgressBar('totalUploadsBar', (data.totalDocuments || 0) / maxUploads * 100);

        // تحديث أشرطة التحميل
        this.setProgressBar('todayDownloadsBar', (data.downloadsToday || 0) / maxDownloads * 100);
        this.setProgressBar('weekDownloadsBar', (data.weekDownloads || 0) / maxDownloads * 100);
        this.setProgressBar('monthDownloadsBar', (data.monthDownloads || 0) / maxDownloads * 100);
        this.setProgressBar('totalDownloadsBar', (data.totalDownloads || 0) / maxDownloads * 100);

        // تحديث أشرطة التخزين
        this.setProgressBar('todayStorageBar', (data.todayStorage || 0) / maxStorage * 100);
        this.setProgressBar('weekStorageBar', (data.weekStorage || 0) / maxStorage * 100);
        this.setProgressBar('monthStorageBar', (data.monthStorage || 0) / maxStorage * 100);
        this.setProgressBar('totalStorageBar', (data.totalStorage || 0) / maxStorage * 100);
    }

    // تعيين شريط التقدم
    setProgressBar(elementId, percentage) {
        const element = document.getElementById(elementId);
        if (element) {
            element.style.width = Math.max(percentage, 5) + '%'; // الحد الأدنى 5%
        }
    }

    // تحديث مؤشرات الأداء
    updatePerformanceIndicators(data) {
        const periods = ['today', 'week', 'month', 'total'];

        periods.forEach(period => {
            const performance = this.calculatePerformance(data, period);
            const barElement = document.getElementById(`${period}Performance`);
            const textElement = document.getElementById(`${period}PerformanceText`);

            if (barElement) {
                barElement.style.width = performance + '%';
            }

            if (textElement) {
                textElement.textContent = performance + '%';
            }
        });
    }

    // حساب الأداء لكل فترة
    calculatePerformance(data, period) {
        const uploads = data[`${period}Uploads`] || data[`${period === 'total' ? 'totalDocuments' : period === 'today' ? 'uploadsToday' : period + 'Uploads'}`] || 0;
        const downloads = data[`${period}Downloads`] || data[`${period === 'total' ? 'totalDownloads' : period === 'today' ? 'downloadsToday' : period + 'Downloads'}`] || 0;
        const storage = data[`${period}Storage`] || data[`${period === 'today' ? 'todayStorage' : period + 'Storage'}`] || 0;

        // حساب الأداء بناءً على نسبة الاستخدام والنشاط
        const basePerformance = 70; // أساسي
        const uploadBonus = Math.min(uploads / 10, 15); // مكافأة للرفع
        const downloadBonus = Math.min(downloads / 20, 10); // مكافأة للتحميل
        const storageEfficiency = storage > 0 ? Math.min(storage / 100, 5) : 0; // كفاءة التخزين

        return Math.min(Math.round(basePerformance + uploadBonus + downloadBonus + storageEfficiency), 100);
    }

    // تحديث الرسوم البيانية للمقارنة
    updateComparisonCharts(data) {
        this.createComparisonChart('uploadsComparison', {
            today: data.uploadsToday || 0,
            week: data.weekUploads || 0,
            month: data.monthUploads || 0,
            total: data.totalDocuments || 0
        }, 'المستندات المرفوعة');

        this.createComparisonChart('downloadsComparison', {
            today: data.downloadsToday || 0,
            week: data.weekDownloads || 0,
            month: data.monthDownloads || 0,
            total: data.totalDownloads || 0
        }, 'التحميلات');

        this.createComparisonChart('storageComparison', {
            today: data.todayStorage || 0,
            week: data.weekStorage || 0,
            month: data.monthStorage || 0,
            total: data.totalStorage || 0
        }, 'مساحة التخزين (MB)');
    }

    // إنشاء رسم بياني للمقارنة
    createComparisonChart(containerId, data, label) {
        const container = document.getElementById(containerId);
        if (!container) return;

        // تنظيف المحتوى السابق
        container.innerHTML = '';

        // إنشاء عناصر الرسم البياني البسيط
        const chartContent = document.createElement('div');
        chartContent.className = 'comparison-chart-content';

        // إضافة العناوين والقيم
        Object.entries(data).forEach(([period, value]) => {
            const item = document.createElement('div');
            item.className = 'comparison-item';

            const periodName = this.getPeriodName(period);
            const formattedValue = typeof value === 'number' && value > 1000 ? this.formatNumber(value) : value;

            item.innerHTML = `
                <div class="comparison-label">${periodName}</div>
                <div class="comparison-value">${formattedValue}</div>
                <div class="comparison-bar">
                    <div class="comparison-fill" style="width: ${Math.min((value / Math.max(...Object.values(data))) * 100, 100)}%"></div>
                </div>
            `;

            chartContent.appendChild(item);
        });

        container.appendChild(chartContent);
    }

    // الحصول على اسم الفترة
    getPeriodName(period) {
        const names = {
            'today': 'اليوم',
            'week': 'الأسبوع',
            'month': 'الشهر',
            'total': 'الإجمالي'
        };
        return names[period] || period;
    }

    initializeCharts() {
        // رسم بياني لتوزيع الفئات - محسن
        const categoryCtx = document.getElementById('categoryChart');
        if (categoryCtx) {
            this.charts.category = new Chart(categoryCtx, {
                type: 'doughnut',
                data: {
                    labels: [],
                    datasets: [{
                        data: [],
                        backgroundColor: [
                            '#667eea', '#764ba2', '#f093fb', '#f5576c',
                            '#4facfe', '#00f2fe', '#43e97b', '#38f9d7',
                            '#fa709a', '#fee140', '#a8edea', '#fed6e3'
                        ],
                        borderWidth: 3,
                        borderColor: '#fff',
                        hoverBorderWidth: 4,
                        hoverBorderColor: '#fff',
                        hoverOffset: 15
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    aspectRatio: 1.2,
                    cutout: '60%',
                    plugins: {
                        legend: {
                            position: 'right',
                            align: 'center',
                            labels: {
                                padding: 25,
                                usePointStyle: true,
                                font: {
                                    size: 12,
                                    family: 'Cairo, Arial, sans-serif'
                                },
                                generateLabels: function(chart) {
                                    const data = chart.data;
                                    if (data.labels.length && data.datasets.length) {
                                        return data.labels.map((label, i) => {
                                            const dataset = data.datasets[0];
                                            const value = dataset.data[i];
                                            const total = dataset.data.reduce((a, b) => a + b, 0);
                                            const percentage = ((value / total) * 100).toFixed(1);

                                            return {
                                                text: `${label}: ${value} (${percentage}%)`,
                                                fillStyle: dataset.backgroundColor[i],
                                                strokeStyle: dataset.borderColor,
                                                lineWidth: dataset.borderWidth,
                                                hidden: false,
                                                index: i
                                            };
                                        });
                                    }
                                    return [];
                                }
                            }
                        },
                        tooltip: {
                            backgroundColor: 'rgba(0, 0, 0, 0.8)',
                            titleColor: '#fff',
                            bodyColor: '#fff',
                            borderColor: '#fff',
                            borderWidth: 1,
                            cornerRadius: 8,
                            displayColors: true,
                            callbacks: {
                                title: function(context) {
                                    return context[0].label;
                                },
                                label: function(context) {
                                    const label = context.label || '';
                                    const value = context.parsed;
                                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = ((value / total) * 100).toFixed(1);
                                    return [
                                        `العدد: ${value} مستند`,
                                        `النسبة: ${percentage}%`,
                                        `من إجمالي: ${total} مستند`
                                    ];
                                }
                            }
                        }
                    },
                    onClick: (event, elements) => {
                        if (elements.length > 0) {
                            const dataIndex = elements[0].index;
                            const category = this.charts.category.data.labels[dataIndex];
                            this.filterByCategory(category);
                        }
                    }
                }
            });
        }

        // رسم بياني للنشاط الأسبوعي - محسن
        const activityCtx = document.getElementById('activityChart');
        if (activityCtx) {
            this.charts.activity = new Chart(activityCtx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'المستندات المرفوعة',
                        data: [],
                        borderColor: '#667eea',
                        backgroundColor: 'rgba(102, 126, 234, 0.1)',
                        borderWidth: 4,
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: '#667eea',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 3,
                        pointRadius: 8,
                        pointHoverRadius: 12,
                        pointHoverBackgroundColor: '#fff',
                        pointHoverBorderColor: '#667eea',
                        pointHoverBorderWidth: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    aspectRatio: 1.5,
                    interaction: {
                        mode: 'index',
                        intersect: false,
                    },
                    plugins: {
                        legend: {
                            display: true,
                            position: 'top',
                            labels: {
                                usePointStyle: true,
                                padding: 20,
                                font: {
                                    size: 14,
                                    family: 'Cairo, Arial, sans-serif',
                                    weight: '600'
                                }
                            }
                        },
                        tooltip: {
                            backgroundColor: 'rgba(0, 0, 0, 0.9)',
                            titleColor: '#fff',
                            bodyColor: '#fff',
                            borderColor: '#667eea',
                            borderWidth: 2,
                            cornerRadius: 12,
                            displayColors: true,
                            padding: 15,
                            titleFont: {
                                size: 16,
                                weight: 'bold'
                            },
                            bodyFont: {
                                size: 14
                            },
                            callbacks: {
                                title: function(context) {
                                    const date = new Date(context[0].label);
                                    return date.toLocaleDateString('ar-SA', {
                                        weekday: 'long',
                                        year: 'numeric',
                                        month: 'long',
                                        day: 'numeric'
                                    });
                                },
                                label: function(context) {
                                    const value = context.parsed.y;
                                    const dayName = context.label;
                                    return [
                                        `📊 المستندات المرفوعة: ${value}`,
                                        `📅 اليوم: ${dayName}`,
                                        value > 0 ? `✨ نشاط: مرتفع` : `📉 نشاط: منخفض`
                                    ];
                                }
                            }
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                stepSize: 1,
                                font: {
                                    size: 12,
                                    family: 'Cairo, Arial, sans-serif'
                                },
                                color: '#6b7280'
                            },
                            grid: {
                                color: 'rgba(0, 0, 0, 0.1)',
                                borderDash: [5, 5]
                            }
                        },
                        x: {
                            grid: {
                                display: false
                            },
                            ticks: {
                                font: {
                                    size: 12,
                                    family: 'Cairo, Arial, sans-serif'
                                },
                                color: '#6b7280',
                                maxRotation: 45,
                                minRotation: 45
                            }
                        }
                    },
                    elements: {
                        point: {
                            hoverBorderWidth: 4
                        }
                    }
                }
            });
        }
    }

    updateCharts(data) {
        // تحديث رسم الفئات
        if (this.charts.category && data.categoryDistribution) {
            const labels = data.categoryDistribution.map(item => item.category);
            const values = data.categoryDistribution.map(item => parseInt(item.count));
            
            this.charts.category.data.labels = labels;
            this.charts.category.data.datasets[0].data = values;
            this.charts.category.update();
        }

        // تحديث رسم النشاط الأسبوعي
        if (this.charts.activity && data.weeklyActivity) {
            const labels = data.weeklyActivity.map(item => {
                const date = new Date(item.date);
                return date.toLocaleDateString('ar-SA', { 
                    weekday: 'short', 
                    month: 'short', 
                    day: 'numeric' 
                });
            });
            const values = data.weeklyActivity.map(item => parseInt(item.uploads));
            
            this.charts.activity.data.labels = labels;
            this.charts.activity.data.datasets[0].data = values;
            this.charts.activity.update();
        }
    }

    setupEventListeners() {
        // أزرار التصدير
        document.getElementById('exportPdf')?.addEventListener('click', () => this.exportReport('pdf'));
        document.getElementById('exportExcel')?.addEventListener('click', () => this.exportReport('excel'));
        document.getElementById('exportCsv')?.addEventListener('click', () => this.exportReport('csv'));
        document.getElementById('exportMp4')?.addEventListener('click', () => this.exportPresentation());

        // أزرار التحكم الجديدة
        document.getElementById('refreshBtn')?.addEventListener('click', () => this.manualRefresh());
        document.getElementById('autoRefreshToggle')?.addEventListener('click', () => this.toggleAutoRefresh());

        // أزرار الجدولة الزمنية
        document.querySelectorAll('.timeline-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleTimelineClick(e));
        });
    }

    async exportReport(format) {
        try {
            this.showNotification('جاري تحضير التقرير...', 'info');

            const response = await fetch(`php/export_statistics.php?format=${format}`);

            if (response.ok) {
                const blob = await response.blob();
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `statistics_report_${new Date().toISOString().split('T')[0]}.${format}`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);

                this.showNotification('تم تصدير التقرير بنجاح', 'success');
            } else {
                throw new Error('فشل في تصدير التقرير');
            }
        } catch (error) {
            console.error('Export error:', error);
            this.showNotification('خطأ في تصدير التقرير', 'error');
        }
    }

    async exportPresentation() {
        try {
            this.showNotification('جاري تحضير العرض التقديمي...', 'info');

            // فتح العرض التقديمي في نافذة جديدة
            const presentationWindow = window.open('php/export_statistics_mp4.php', '_blank');

            if (presentationWindow) {
                // التأكد من تحميل الصفحة
                presentationWindow.onload = () => {
                    this.showNotification('تم فتح العرض التقديمي بنجاح', 'success');
                };
            } else {
                throw new Error('فشل في فتح نافذة العرض التقديمي');
            }
        } catch (error) {
            console.error('Presentation export error:', error);
            this.showNotification('خطأ في فتح العرض التقديمي', 'error');
        }
    }

    formatNumber(num) {
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M';
        } else if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K';
        }
        return num.toString();
    }

    formatStorage(sizeInMB) {
        if (sizeInMB >= 1024) {
            return (sizeInMB / 1024).toFixed(2) + ' GB';
        } else if (sizeInMB >= 1) {
            return sizeInMB.toFixed(2) + ' MB';
        } else {
            return (sizeInMB * 1024).toFixed(0) + ' KB';
        }
    }

    getGrowthTrendText(growthRate, trend) {
        if (trend === 'up') {
            if (growthRate >= 50) return 'نمو ممتاز';
            if (growthRate >= 20) return 'نمو جيد';
            return 'نمو طفيف';
        } else if (trend === 'down') {
            if (growthRate <= -50) return 'انخفاض كبير';
            if (growthRate <= -20) return 'انخفاض ملحوظ';
            return 'انخفاض طفيف';
        } else {
            return 'ثابت';
        }
    }

    // تصفية المستندات حسب الفئة
    filterByCategory(category) {
        // إنشاء إشعار للمستخدم
        this.showNotification(`جاري تصفية المستندات حسب فئة: ${category}`, 'info');

        // هنا يمكن إضافة منطق التصفية الفعلي
        // يمكن ربط هذا مع صفحة المستندات لعرض المستندات المصفاة

        // مثال على كيفية فتح صفحة المستندات مع فلتر الفئة
        setTimeout(() => {
            const documentsUrl = `/new_arciv/documents.html?category=${encodeURIComponent(category)}`;
            window.open(documentsUrl, '_blank');

            this.showNotification(`تم فتح المستندات المصفاة لفئة: ${category}`, 'success');
        }, 1000);
    }

    // تحسين تجربة المستخدم مع تأثيرات بصرية
    enhanceUX() {
        // إضافة تأثيرات hover لعناصر الإحصائيات
        const statCards = document.querySelectorAll('.stat-card');
        statCards.forEach(card => {
            card.addEventListener('mouseenter', () => {
                card.style.transform = 'translateY(-8px) scale(1.02)';
            });

            card.addEventListener('mouseleave', () => {
                card.style.transform = 'translateY(0) scale(1)';
            });
        });

        // إضافة تأثيرات للجداول
        const tableRows = document.querySelectorAll('.stats-table tbody tr');
        tableRows.forEach(row => {
            row.addEventListener('mouseenter', () => {
                row.style.backgroundColor = 'rgba(102, 126, 234, 0.05)';
                row.style.transform = 'scale(1.01)';
            });

            row.addEventListener('mouseleave', () => {
                row.style.backgroundColor = '';
                row.style.transform = 'scale(1)';
            });
        });

        // إضافة تفاعل للجدول المفصل
        this.setupDetailedTableInteractions();
    }

    // إعداد تفاعل الجدول المفصل
    setupDetailedTableInteractions() {
        const tableRows = document.querySelectorAll('.stats-table tbody tr[data-period]');

        tableRows.forEach(row => {
            // إضافة تأثير النقر
            row.addEventListener('click', () => {
                this.handleRowClick(row);
            });

            // إضافة تأثير النقر المزدوج للتفاصيل
            row.addEventListener('dblclick', () => {
                this.showDetailedView(row);
            });

            // إضافة تأثيرات بصرية متقدمة
            row.addEventListener('mouseenter', () => {
                this.enhanceRowHover(row);
            });

            row.addEventListener('mouseleave', () => {
                this.resetRowHover(row);
            });
        });

        // إضافة تفاعل للخلايا
        const valueCells = document.querySelectorAll('.value-content .value');
        valueCells.forEach(cell => {
            cell.addEventListener('mouseenter', () => {
                cell.style.transform = 'scale(1.1)';
                cell.style.color = '#4f46e5';
                cell.style.fontWeight = '700';
            });

            cell.addEventListener('mouseleave', () => {
                cell.style.transform = 'scale(1)';
                cell.style.color = '#1f2937';
                cell.style.fontWeight = '700';
            });
        });
    }

    // معالج النقر على الصف
    handleRowClick(row) {
        const period = row.getAttribute('data-period');
        const periodName = this.getPeriodDisplayName(period);

        // إزالة التحديد من جميع الصفوف
        document.querySelectorAll('.stats-table tbody tr').forEach(r => {
            r.classList.remove('selected-row');
        });

        // تحديد الصف الحالي
        row.classList.add('selected-row');

        // عرض إشعار
        this.showNotification(`تم تحديد فترة: ${periodName}`, 'info');

        // هنا يمكن إضافة منطق إضافي مثل تصفية البيانات أو عرض تفاصيل إضافية
        this.highlightRelatedData(period);
    }

    // عرض عرض مفصل للبيانات
    showDetailedView(row) {
        const period = row.getAttribute('data-period');
        const periodName = this.getPeriodDisplayName(period);

        // إنشاء نافذة منبثقة أو منطقة تفاصيل
        this.showNotification(`عرض تفاصيل فترة: ${periodName}`, 'info');

        // هنا يمكن إضافة منطق لعرض تفاصيل أكثر
        setTimeout(() => {
            this.displayDetailedStatistics(period);
        }, 500);
    }

    // تعزيز تأثير hover للصف
    enhanceRowHover(row) {
        row.style.backgroundColor = 'rgba(102, 126, 234, 0.08)';
        row.style.transform = 'translateY(-2px) scale(1.005)';
        row.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.15)';
        row.style.cursor = 'pointer';

        // تعزيز الشارة
        const badge = row.querySelector('.period-badge');
        if (badge) {
            badge.style.transform = 'scale(1.1)';
            badge.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.2)';
        }

        // تعزيز الأيقونة
        const icon = row.querySelector('.period-content i');
        if (icon) {
            icon.style.transform = 'scale(1.2)';
            icon.style.color = '#4f46e5';
        }
    }

    // إعادة تعيين تأثير hover للصف
    resetRowHover(row) {
        row.style.backgroundColor = '';
        row.style.transform = '';
        row.style.boxShadow = '';
        row.style.cursor = '';

        // إعادة تعيين الشارة
        const badge = row.querySelector('.period-badge');
        if (badge) {
            badge.style.transform = '';
            badge.style.boxShadow = '';
        }

        // إعادة تعيين الأيقونة
        const icon = row.querySelector('.period-content i');
        if (icon) {
            icon.style.transform = '';
            icon.style.color = '';
        }
    }

    // الحصول على اسم الفترة للعرض
    getPeriodDisplayName(period) {
        const names = {
            'today': 'اليوم',
            'week': 'هذا الأسبوع',
            'month': 'هذا الشهر',
            'total': 'الإجمالي'
        };
        return names[period] || period;
    }

    // تمييز البيانات ذات الصلة
    highlightRelatedData(period) {
        // إزالة التمييز السابق
        document.querySelectorAll('.stats-table tbody tr').forEach(r => {
            r.classList.remove('related-highlight');
        });

        // تمييز الصف المحدد
        const selectedRow = document.querySelector(`.stats-table tbody tr[data-period="${period}"]`);
        if (selectedRow) {
            selectedRow.classList.add('related-highlight');
        }
    }

    // عرض إحصائيات مفصلة
    displayDetailedStatistics(period) {
        // هنا يمكن إضافة منطق لعرض إحصائيات أكثر تفصيلاً
        const details = this.getPeriodDetails(period);

        // عرض التفاصيل في إشعار أو منطقة مخصصة
        this.showDetailedNotification(details);
    }

    // الحصول على تفاصيل الفترة
    getPeriodDetails(period) {
        const details = {
            'today': {
                title: 'إحصائيات اليوم',
                description: 'البيانات الخاصة باليوم الحالي',
                metrics: ['الرفع', 'التحميل', 'التخزين']
            },
            'week': {
                title: 'إحصائيات الأسبوع',
                description: 'البيانات الخاصة بالأسبوع الحالي',
                metrics: ['الرفع الأسبوعي', 'التحميل الأسبوعي', 'التخزين الأسبوعي']
            },
            'month': {
                title: 'إحصائيات الشهر',
                description: 'البيانات الخاصة بالشهر الحالي',
                metrics: ['الرفع الشهري', 'التحميل الشهري', 'التخزين الشهري']
            },
            'total': {
                title: 'الإحصائيات الإجمالية',
                description: 'البيانات الإجمالية للنظام',
                metrics: ['إجمالي الرفع', 'إجمالي التحميل', 'إجمالي التخزين']
            }
        };

        return details[period] || {
            title: 'تفاصيل غير متوفرة',
            description: 'لا توجد تفاصيل إضافية',
            metrics: []
        };
    }

    // عرض إشعار مفصل
    showDetailedNotification(details) {
        const notification = document.getElementById('notification');
        if (notification) {
            notification.innerHTML = `
                <div style="text-align: right;">
                    <div style="font-weight: bold; margin-bottom: 8px;">${details.title}</div>
                    <div style="margin-bottom: 8px;">${details.description}</div>
                    <div style="font-size: 0.9rem; color: #6b7280;">
                        ${details.metrics.join(' • ')}
                    </div>
                </div>
            `;
            notification.className = `notification info show`;

            setTimeout(() => {
                notification.classList.remove('show');
            }, 5000);
        }
    }

    // إضافة تحديث تلقائي للرسوم البيانية
    setupAutoRefresh() {
        // تحديث البيانات كل 30 ثانية للرسوم البيانية فقط
        setInterval(() => {
            if (!document.hidden) {
                this.refreshCharts();
            }
        }, 30000);
    }

    // تحديث الرسوم البيانية فقط
    async refreshCharts() {
        try {
            const response = await fetch('php/get_statistics.php');
            const result = await response.json();

            if (result.success) {
                this.updateCharts(result.data);
            }
        } catch (error) {
            console.error('Error refreshing charts:', error);
        }
    }

    // تحديث يدوي للبيانات
    async manualRefresh() {
        if (this.isLoading) {
            this.showNotification('جاري التحديث بالفعل...', 'info');
            return;
        }

        const refreshBtn = document.getElementById('refreshBtn');
        if (refreshBtn) {
            refreshBtn.disabled = true;
            refreshBtn.innerHTML = '<i data-lucide="refresh-cw"></i> جاري التحديث...';

            // تحريك الأيقونة
            const icon = refreshBtn.querySelector('i');
            if (icon) {
                icon.style.animation = 'spin 1s linear infinite';
            }
        }

        this.showNotification('جاري تحديث البيانات...', 'info');

        try {
            await this.loadStatistics();
            this.showNotification('تم تحديث البيانات بنجاح', 'success');
        } catch (error) {
            console.error('Manual refresh error:', error);
            this.showNotification('فشل في تحديث البيانات', 'error');
        } finally {
            if (refreshBtn) {
                refreshBtn.disabled = false;
                refreshBtn.innerHTML = '<i data-lucide="refresh-cw"></i> تحديث البيانات';

                const icon = refreshBtn.querySelector('i');
                if (icon) {
                    icon.style.animation = '';
                }

                // إعادة تهيئة الأيقونات
                if (typeof lucide !== 'undefined') {
                    lucide.createIcons();
                }
            }
        }
    }

    // تبديل التحديث التلقائي
    toggleAutoRefresh() {
        const toggleBtn = document.getElementById('autoRefreshToggle');
        const textElement = document.getElementById('autoRefreshText');

        if (!toggleBtn || !textElement) return;

        const isActive = toggleBtn.classList.contains('active');

        if (isActive) {
            // إيقاف التحديث التلقائي
            toggleBtn.classList.remove('active');
            toggleBtn.innerHTML = '<i data-lucide="pause"></i>';
            textElement.textContent = 'التحديث متوقف';

            // إيقاف التحديث التلقائي
            if (this.autoRefreshInterval) {
                clearInterval(this.autoRefreshInterval);
                this.autoRefreshInterval = null;
            }

            this.showNotification('تم إيقاف التحديث التلقائي', 'info');
        } else {
            // تشغيل التحديث التلقائي
            toggleBtn.classList.add('active');
            toggleBtn.innerHTML = '<i data-lucide="play"></i>';
            textElement.textContent = 'التحديث التلقائي';

            // بدء التحديث التلقائي
            this.autoRefreshInterval = setInterval(() => {
                if (!document.hidden) {
                    this.loadStatistics();
                }
            }, 5 * 60 * 1000); // كل 5 دقائق

            this.showNotification('تم تشغيل التحديث التلقائي', 'success');
        }

        // إعادة تهيئة الأيقونات
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    }

    // معالج النقر على أزرار الجدولة الزمنية
    handleTimelineClick(event) {
        const button = event.currentTarget;
        const period = button.getAttribute('data-period');

        // إزالة التحديد من جميع الأزرار
        document.querySelectorAll('.timeline-btn').forEach(btn => {
            btn.classList.remove('active');
        });

        // تحديد الزر الحالي
        button.classList.add('active');

        // عرض إشعار حسب الفترة المحددة
        const periodNames = {
            'daily': 'يومي',
            'weekly': 'أسبوعي',
            'monthly': 'شهري',
            'yearly': 'سنوي'
        };

        const periodName = periodNames[period] || period;
        this.showNotification(`تم تحديد العرض: ${periodName}`, 'info');

        // هنا يمكن إضافة منطق لتغيير البيانات المعروضة حسب الفترة
        this.filterDataByPeriod(period);
    }

    // تصفية البيانات حسب الفترة الزمنية
    filterDataByPeriod(period) {
        // هنا يمكن إضافة منطق لتصفية البيانات المعروضة
        // بناءً على الفترة الزمنية المحددة

        switch (period) {
            case 'daily':
                this.showDailyData();
                break;
            case 'weekly':
                this.showWeeklyData();
                break;
            case 'monthly':
                this.showMonthlyData();
                break;
            case 'yearly':
                this.showYearlyData();
                break;
            default:
                this.showDailyData();
        }
    }

    // عرض البيانات اليومية
    showDailyData() {
        // إظهار جميع البيانات اليومية
        this.showNotification('عرض البيانات اليومية', 'info');
    }

    // عرض البيانات الأسبوعية
    showWeeklyData() {
        // إظهار البيانات الأسبوعية
        this.showNotification('عرض البيانات الأسبوعية', 'info');
    }

    // عرض البيانات الشهرية
    showMonthlyData() {
        // إظهار البيانات الشهرية
        this.showNotification('عرض البيانات الشهرية', 'info');
    }

    // عرض البيانات السنوية
    showYearlyData() {
        // إظهار البيانات السنوية
        this.showNotification('عرض البيانات السنوية', 'info');
    }

    showNotification(message, type = 'info') {
        const notification = document.getElementById('notification');
        if (notification) {
            notification.textContent = message;
            notification.className = `notification ${type} show`;

            setTimeout(() => {
                notification.classList.remove('show');
            }, 3000);
        }
    }
}

// تهيئة مدير الإحصائيات عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
    new StatisticsManager();
    
    // تهيئة أيقونات Lucide
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
});

// تحديث الإحصائيات عند العودة للصفحة
document.addEventListener('visibilitychange', () => {
    if (!document.hidden && window.statisticsManager) {
        window.statisticsManager.loadStatistics();
    }
});
