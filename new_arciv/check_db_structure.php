<?php
require_once 'php/config.php';

try {
    $pdo = connectDB();
    echo "✅ اتصال قاعدة البيانات: نجح\n\n";
    
    // فحص هيكل جدول documents
    echo "📋 هيكل جدول documents:\n";
    $stmt = $pdo->query("DESCRIBE documents");
    $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($columns as $column) {
        echo "- {$column['Field']}: {$column['Type']} " . 
             ($column['Null'] == 'NO' ? '(مطلوب)' : '(اختياري)') . 
             ($column['Default'] ? " [افتراضي: {$column['Default']}]" : '') . "\n";
    }
    
    echo "\n📊 عدد المستندات الحالية: ";
    $stmt = $pdo->query("SELECT COUNT(*) as count FROM documents");
    $result = $stmt->fetch();
    echo $result['count'] . "\n\n";
    
    // اختبار إدراج بيانات تجريبية
    echo "🧪 اختبار إدراج مستند تجريبي...\n";
    
    $testData = [
        'title' => 'مستند تجريبي',
        'description' => 'وصف تجريبي',
        'category' => 'إداري',
        'file_name' => 'test.txt',
        'file_path' => 'uploads/test.txt',
        'file_size' => 100,
        'file_type' => 'txt',
        'uploaded_by' => null
    ];
    
    $stmt = $pdo->prepare("
        INSERT INTO documents (title, description, category, file_name, file_path, file_size, file_type, uploaded_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ");
    
    $result = $stmt->execute([
        $testData['title'],
        $testData['description'],
        $testData['category'],
        $testData['file_name'],
        $testData['file_path'],
        $testData['file_size'],
        $testData['file_type'],
        $testData['uploaded_by']
    ]);
    
    if ($result) {
        $insertId = $pdo->lastInsertId();
        echo "✅ نجح إدراج المستند التجريبي (ID: $insertId)\n";
        
        // حذف المستند التجريبي
        $stmt = $pdo->prepare("DELETE FROM documents WHERE id = ?");
        $stmt->execute([$insertId]);
        echo "🗑️ تم حذف المستند التجريبي\n";
    } else {
        echo "❌ فشل إدراج المستند التجريبي\n";
    }
    
} catch (PDOException $e) {
    echo "❌ خطأ في قاعدة البيانات: " . $e->getMessage() . "\n";
    echo "📝 كود الخطأ: " . $e->getCode() . "\n";
} catch (Exception $e) {
    echo "❌ خطأ عام: " . $e->getMessage() . "\n";
}
?>