<?php
// نظام الأرشفة الإلكترونية - تحميل الملفات

require_once 'config.php';

// التحقق من وجود معرف المستند
if (!isset($_GET['id']) || empty($_GET['id'])) {
    die('معرف المستند مطلوب');
}

$documentId = (int)$_GET['id'];

try {
    $pdo = connectDB();

    // الحصول على معلومات المستند
    $stmt = $pdo->prepare("
        SELECT id, title, file_name, file_path, file_size, file_type
        FROM documents
        WHERE id = ?
    ");

    $stmt->execute([$documentId]);
    $document = $stmt->fetch();

    if (!$document) {
        die('المستند غير موجود');
    }

    // التحقق من وجود الملف مع آلية بحث محسنة
    $filePath = $document['file_path'];
    $found = false;

    // المحاولة الأولى: المسار الأصلي المحفوظ
    if (file_exists($filePath)) {
        $found = true;
        error_log("File found at original path: " . $filePath);
    } else {
        // المحاولة الثانية: البحث في مجلد uploads
        $uploadsDir = __DIR__ . '/../uploads/';
        $fileName = basename($filePath);
        $correctPath = $uploadsDir . $fileName;

        if (file_exists($correctPath)) {
            $filePath = $correctPath;
            $found = true;
            error_log("File found in uploads directory: " . $correctPath);

            // تحديث المسار في قاعدة البيانات لتجنب البحث مستقبلاً
            try {
                $updateStmt = $pdo->prepare("
                    UPDATE documents
                    SET file_path = ?
                    WHERE id = ?
                ");
                $updateStmt->execute([$correctPath, $documentId]);
                error_log("Updated file path in database for document ID: " . $documentId);
            } catch (Exception $e) {
                error_log("Failed to update file path in database: " . $e->getMessage());
            }
        } else {
            // المحاولة الثالثة: البحث المتقدم في مجلد uploads
            if (is_dir($uploadsDir)) {
                $files = scandir($uploadsDir);
                foreach ($files as $file) {
                    if ($file !== '.' && $file !== '..') {
                        $fullPath = $uploadsDir . $file;
                        if (is_file($fullPath)) {
                            // مقارنة أسماء الملفات
                            if ($file === $fileName) {
                                $filePath = $fullPath;
                                $found = true;
                                error_log("File found via advanced search: " . $fullPath);

                                // تحديث المسار في قاعدة البيانات
                                try {
                                    $updateStmt = $pdo->prepare("
                                        UPDATE documents
                                        SET file_path = ?
                                        WHERE id = ?
                                    ");
                                    $updateStmt->execute([$fullPath, $documentId]);
                                    error_log("Updated file path in database via advanced search for document ID: " . $documentId);
                                } catch (Exception $e) {
                                    error_log("Failed to update file path in database via advanced search: " . $e->getMessage());
                                }
                                break;
                            }

                            // مقارنة الأحجام إذا كان متاحاً
                            if (isset($document['file_size']) && $document['file_size'] == filesize($fullPath)) {
                                // يمكن إضافة منطق إضافي هنا للتحقق من المحتوى
                                error_log("File with matching size found: " . $fullPath . " (size: " . filesize($fullPath) . ")");
                            }
                        }
                    }
                }
            }
        }
    }

    // إذا لم يتم العثور على الملف
    if (!$found) {
        error_log("File not found after all search attempts. Document ID: " . $documentId);
        error_log("Original path: " . $document['file_path']);
        error_log("Searched in: " . $uploadsDir);

        // عرض قائمة الملفات المتاحة للمساعدة في التشخيص
        $availableFiles = [];
        if (is_dir($uploadsDir)) {
            $files = array_diff(scandir($uploadsDir), ['.', '..']);
            $availableFiles = array_filter($files, function($file) use ($uploadsDir) {
                return is_file($uploadsDir . $file);
            });
        }

        error_log("Available files in uploads directory: " . implode(", ", $availableFiles));
        die('الملف غير موجود على الخادم: ' . $fileName . '<br>الملفات المتاحة: ' . implode(', ', $availableFiles));
    }

    // التحقق من وضع العرض أو التحميل
    $isView = isset($_GET['view']) && $_GET['view'] == '1';

    // تحديد نوع المحتوى بناءً على نوع الملف
    $fileExtension = strtolower(pathinfo($document['file_name'], PATHINFO_EXTENSION));
    $mimeTypes = [
        // Microsoft Office
        'doc' => 'application/msword',
        'docx' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'xls' => 'application/vnd.ms-excel',
        'xlsx' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'ppt' => 'application/vnd.ms-powerpoint',
        'pptx' => 'application/vnd.openxmlformats-officedocument.presentationml.presentation',

        // PDF و النصوص
        'pdf' => 'application/pdf',
        'txt' => 'text/plain',
        'rtf' => 'application/rtf',

        // الصور
        'jpg' => 'image/jpeg',
        'jpeg' => 'image/jpeg',
        'png' => 'image/png',
        'gif' => 'image/gif',
        'bmp' => 'image/bmp',
        'svg' => 'image/svg+xml',
        'webp' => 'image/webp',

        // الويب
        'html' => 'text/html',
        'htm' => 'text/html',
        'css' => 'text/css',
        'js' => 'application/javascript',

        // الأرشيفات
        'zip' => 'application/zip',
        'rar' => 'application/x-rar-compressed',
        '7z' => 'application/x-7z-compressed',

        // الفيديو
        'mp4' => 'video/mp4',
        'avi' => 'video/x-msvideo',
        'mov' => 'video/quicktime',

        // الصوت
        'mp3' => 'audio/mpeg',
        'wav' => 'audio/wav',
        'ogg' => 'audio/ogg'
    ];

    $contentType = isset($mimeTypes[$fileExtension]) ? $mimeTypes[$fileExtension] : 'application/octet-stream';

    // تعيين رؤوس HTTP
    header('Content-Type: ' . $contentType);
    header('Content-Length: ' . $document['file_size']);
    header('Cache-Control: no-cache, must-revalidate');
    header('Expires: 0');

    // تحديد نوع التصرف (عرض أو تحميل)
    if ($isView) {
        // للعرض في المتصفح
        header('Content-Disposition: inline; filename="' . $document['file_name'] . '"');
    } else {
        // للتحميل
        header('Content-Disposition: attachment; filename="' . $document['file_name'] . '"');
    }

    // إرسال الملف
    readfile($filePath);
    exit;

    } catch (PDOException $e) {
        error_log('Download error: ' . $e->getMessage());
        die('حدث خطأ في قاعدة البيانات أثناء تحميل الملف: ' . $e->getMessage());
    } catch (Exception $e) {
        error_log('General download error: ' . $e->getMessage());
        die('حدث خطأ غير متوقع أثناء تحميل الملف: ' . $e->getMessage());
    }
