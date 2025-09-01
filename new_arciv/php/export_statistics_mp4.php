<?php
// نظام الأرشفة الإلكترونية - العرض التقديمي للإحصائيات

require_once 'config.php';

try {
    // الحصول على البيانات من get_statistics.php
    $statisticsData = file_get_contents('http://' . $_SERVER['HTTP_HOST'] . dirname($_SERVER['PHP_SELF']) . '/get_statistics.php');
    $statistics = json_decode($statisticsData, true);

    if (!$statistics || !$statistics['success']) {
        echo '<h1>خطأ في تحميل البيانات</h1>';
        echo '<p>فشل في الحصول على بيانات الإحصائيات</p>';
        exit;
    }

    $data = $statistics['data'];

} catch (Exception $e) {
    echo '<h1>خطأ في النظام</h1>';
    echo '<p>' . $e->getMessage() . '</p>';
    exit;
}
?>

<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>عرض تقديمي - إحصائيات النظام</title>

    <!-- Chart.js للرسوم البيانية -->
    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>

    <!-- Lucide Icons -->
    <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.js"></script>

    <!-- Reveal.js للعرض التقديمي -->
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/reveal.js@4.3.1/dist/reveal.css">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/reveal.js@4.3.1/dist/theme/white.css">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700&display=swap">

    <style>
        .reveal {
            font-family: 'Cairo', sans-serif;
        }

        .reveal h1, .reveal h2, .reveal h3 {
            color: #2563eb;
            font-weight: 600;
        }

        .stat-card {
            background: white;
            border-radius: 12px;
            padding: 30px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            border: 1px solid #e5e7eb;
            text-align: center;
            margin: 20px auto;
            max-width: 400px;
        }

        .stat-value {
            font-size: 48px;
            font-weight: 700;
            color: #111827;
            margin: 10px 0;
        }

        .stat-label {
            font-size: 18px;
            color: #6b7280;
            margin-bottom: 20px;
        }

        .chart-container {
            background: white;
            border-radius: 12px;
            padding: 20px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            margin: 20px auto;
        }

        .stats-table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
            background: white;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }

        .stats-table th,
        .stats-table td {
            padding: 15px;
            text-align: center;
            border-bottom: 1px solid #e5e7eb;
        }

        .stats-table th {
            background: #f9fafb;
            font-weight: 600;
            color: #374151;
        }

        .stats-table tr:last-child td {
            border-bottom: none;
        }

        .slide-title {
            text-align: center;
            margin-bottom: 40px;
        }

        .highlight {
            background: linear-gradient(120deg, #a855f7 0%, #3b82f6 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
        }
    </style>
</head>
<body>
    <div class="reveal">
        <div class="slides">

            <!-- الشريحة الأولى: العنوان -->
            <section>
                <div class="slide-title">
                    <h1 class="highlight">📊 إحصائيات النظام</h1>
                    <h3>نظام الأرشفة الإلكترونية</h3>
                    <p>تاريخ التقرير: <?php echo date('Y/m/d'); ?></p>
                </div>
            </section>

            <!-- الشريحة الثانية: نظرة عامة -->
            <section>
                <div class="slide-title">
                    <h2>📈 نظرة عامة</h2>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                    <div class="stat-card">
                        <div class="stat-label">إجمالي المستندات</div>
                        <div class="stat-value"><?php echo number_format($data['totalDocuments']); ?></div>
                        <div>📄</div>
                    </div>

                    <div class="stat-card">
                        <div class="stat-label">عدد الفئات</div>
                        <div class="stat-value"><?php echo number_format($data['totalCategories']); ?></div>
                        <div>📂</div>
                    </div>

                    <div class="stat-card">
                        <div class="stat-label">المستخدمون النشطون</div>
                        <div class="stat-value"><?php echo number_format($data['activeUsers']); ?></div>
                        <div>👥</div>
                    </div>

                    <div class="stat-card">
                        <div class="stat-label">حجم التخزين (MB)</div>
                        <div class="stat-value"><?php echo number_format($data['storageUsed'], 1); ?></div>
                        <div>💾</div>
                    </div>
                </div>
            </section>

            <!-- الشريحة الثالثة: نشاط اليوم -->
            <section>
                <div class="slide-title">
                    <h2>📅 نشاط اليوم</h2>
                </div>

                <table class="stats-table">
                    <thead>
                        <tr>
                            <th>المؤشر</th>
                            <th>القيمة</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>عدد المستندات المرفوعة</td>
                            <td><?php echo number_format($data['uploadsToday']); ?></td>
                        </tr>
                        <tr>
                            <td>عدد مرات التحميل</td>
                            <td><?php echo number_format($data['downloadsToday']); ?></td>
                        </tr>
                        <tr>
                            <td>حجم التخزين المستخدم (MB)</td>
                            <td><?php echo number_format($data['todayStorage'], 2); ?></td>
                        </tr>
                        <tr>
                            <td>نشاط اليوم (%)</td>
                            <td><?php echo number_format($data['dailyActivity'], 1); ?>%</td>
                        </tr>
                    </tbody>
                </table>
            </section>

            <!-- الشريحة الرابعة: نشاط الأسبوع -->
            <section>
                <div class="slide-title">
                    <h2>📊 نشاط الأسبوع</h2>
                </div>

                <table class="stats-table">
                    <thead>
                        <tr>
                            <th>المؤشر</th>
                            <th>القيمة</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>عدد المستندات المرفوعة</td>
                            <td><?php echo number_format($data['weekUploads']); ?></td>
                        </tr>
                        <tr>
                            <td>عدد مرات التحميل</td>
                            <td><?php echo number_format($data['weekDownloads']); ?></td>
                        </tr>
                        <tr>
                            <td>حجم التخزين المستخدم (MB)</td>
                            <td><?php echo number_format($data['weekStorage'], 2); ?></td>
                        </tr>
                        <tr>
                            <td>معدل النمو (%)</td>
                            <td><?php echo number_format($data['growthRate'], 1); ?>%</td>
                        </tr>
                    </tbody>
                </table>
            </section>

            <!-- الشريحة الخامسة: نشاط الشهر -->
            <section>
                <div class="slide-title">
                    <h2>📉 نشاط الشهر</h2>
                </div>

                <table class="stats-table">
                    <thead>
                        <tr>
                            <th>المؤشر</th>
                            <th>القيمة</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>عدد المستندات المرفوعة</td>
                            <td><?php echo number_format($data['monthUploads']); ?></td>
                        </tr>
                        <tr>
                            <td>عدد مرات التحميل</td>
                            <td><?php echo number_format($data['monthDownloads']); ?></td>
                        </tr>
                        <tr>
                            <td>حجم التخزين المستخدم (MB)</td>
                            <td><?php echo number_format($data['monthStorage'], 2); ?></td>
                        </tr>
                    </tbody>
                </table>
            </section>

            <!-- الشريحة السادسة: الإحصائيات الإجمالية -->
            <section>
                <div class="slide-title">
                    <h2>🏆 الإحصائيات الإجمالية</h2>
                </div>

                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
                    <div class="stat-card">
                        <div class="stat-label">إجمالي عمليات الرفع</div>
                        <div class="stat-value"><?php echo number_format($data['totalUploads']); ?></div>
                        <div>⬆️</div>
                    </div>

                    <div class="stat-card">
                        <div class="stat-label">إجمالي عمليات التحميل</div>
                        <div class="stat-value"><?php echo number_format($data['totalDownloads']); ?></div>
                        <div>⬇️</div>
                    </div>

                    <div class="stat-card">
                        <div class="stat-label">إجمالي حجم التخزين (MB)</div>
                        <div class="stat-value"><?php echo number_format($data['totalStorage'], 1); ?></div>
                        <div>💾</div>
                    </div>

                    <div class="stat-card">
                        <div class="stat-label">متوسط النشاط اليومي (%)</div>
                        <div class="stat-value"><?php echo number_format($data['dailyActivity'], 1); ?></div>
                        <div>📊</div>
                    </div>
                </div>
            </section>

            <!-- الشريحة السابعة: الخاتمة -->
            <section>
                <div class="slide-title">
                    <h2>✅ الخاتمة</h2>
                </div>

                <div style="text-align: center; margin: 40px 0;">
                    <h3>شكراً للمتابعة</h3>
                    <p style="font-size: 20px; color: #6b7280; margin: 20px 0;">
                        تم إنشاء هذا التقرير في <?php echo date('Y/m/d H:i'); ?>
                    </p>

                    <div style="margin-top: 40px;">
                        <p style="font-size: 18px;">نظام الأرشفة الإلكترونية</p>
                        <p style="font-size: 16px; color: #9ca3af;">نظام شامل لإدارة وأرشفة المستندات</p>
                    </div>
                </div>
            </section>

        </div>
    </div>

    <!-- Reveal.js JavaScript -->
    <script src="https://cdn.jsdelivr.net/npm/reveal.js@4.3.1/dist/reveal.js"></script>
    <script>
        Reveal.initialize({
            hash: true,
            slideNumber: true,
            transition: 'slide',
            backgroundTransition: 'slide',
            rtl: true,
            width: 1200,
            height: 700,
            margin: 0.1,
            minScale: 0.2,
            maxScale: 1.0
        });

        // إضافة أزرار التحكم
        Reveal.addEventListener('ready', function() {
            // إضافة زر للطباعة
            const printButton = document.createElement('button');
            printButton.innerHTML = '🖨️ طباعة';
            printButton.style.cssText = `
                position: fixed;
                top: 20px;
                left: 20px;
                z-index: 1000;
                padding: 10px 20px;
                background: #2563eb;
                color: white;
                border: none;
                border-radius: 5px;
                cursor: pointer;
                font-family: 'Cairo', sans-serif;
            `;
            printButton.onclick = function() {
                window.print();
            };
            document.body.appendChild(printButton);
        });
    </script>
</body>
</html>
