<?php
// إعداد رأس الاستجابة ل JSON
header("Content-Type: application/json; charset=UTF-8");

// تضمين ملف الاتصال بقاعدة البيانات
require_once "db_connection.php";

// الحصول على البيانات المرسلة
$data = json_decode(file_get_contents("php://input"), true);

// التحقق من وجود البيانات المطلوبة
if (!isset($data['action']) || !isset($data['data'])) {
    echo json_encode([
        "success" => false,
        "message" => "بيانات غير مكتملة"
    ]);
    exit;
}

$action = $data['action'];
$dataArray = $data['data'];

try {
    switch ($action) {
        case 'add_permission':
            // إضافة صلاحية جديدة
            if (!isset($dataArray['name']) || !isset($dataArray['description'])) {
                throw new Exception("بيانات الصلاحية غير مكتملة");
            }

            $stmt = $conn->prepare("INSERT INTO permissions (name, description) VALUES (?, ?)");
            $stmt->bind_param("ss", $dataArray['name'], $dataArray['description']);
            $stmt->execute();

            $permissionId = $conn->insert_id;

            // إذا تم تحديد أدوار، أضف الصلاحية إليها
            if (isset($dataArray['roles']) && is_array($dataArray['roles'])) {
                foreach ($dataArray['roles'] as $roleId) {
                    $stmt = $conn->prepare("INSERT INTO permission_roles (permission_id, role_id) VALUES (?, ?)");
                    $stmt->bind_param("ii", $permissionId, $roleId);
                    $stmt->execute();
                }
            }

            // إذا تم تحديد مستخدمين، أضف الصلاحية إليهم
            if (isset($dataArray['users']) && is_array($dataArray['users'])) {
                foreach ($dataArray['users'] as $userId) {
                    $stmt = $conn->prepare("INSERT INTO permission_users (permission_id, user_id) VALUES (?, ?)");
                    $stmt->bind_param("ii", $permissionId, $userId);
                    $stmt->execute();
                }
            }

            echo json_encode([
                "success" => true,
                "message" => "تمت إضافة الصلاحية بنجاح",
                "permission_id" => $permissionId
            ]);
            break;

        case 'update_permission':
            // تحديث صلاحية موجودة
            if (!isset($dataArray['id']) || !isset($dataArray['name']) || !isset($dataArray['description'])) {
                throw new Exception("بيانات الصلاحية غير مكتملة");
            }

            // تحديث بيانات الصلاحية
            $stmt = $conn->prepare("UPDATE permissions SET name = ?, description = ? WHERE id = ?");
            $stmt->bind_param("ssi", $dataArray['name'], $dataArray['description'], $dataArray['id']);
            $stmt->execute();

            // حذف الروابط القديمة مع الأدوار
            $stmt = $conn->prepare("DELETE FROM permission_roles WHERE permission_id = ?");
            $stmt->bind_param("i", $dataArray['id']);
            $stmt->execute();

            // إضافة الروابط الجديدة مع الأدوار
            if (isset($dataArray['roles']) && is_array($dataArray['roles'])) {
                foreach ($dataArray['roles'] as $roleId) {
                    $stmt = $conn->prepare("INSERT INTO permission_roles (permission_id, role_id) VALUES (?, ?)");
                    $stmt->bind_param("ii", $dataArray['id'], $roleId);
                    $stmt->execute();
                }
            }

            // حذف الروابط القديمة مع المستخدمين
            $stmt = $conn->prepare("DELETE FROM permission_users WHERE permission_id = ?");
            $stmt->bind_param("i", $dataArray['id']);
            $stmt->execute();

            // إضافة الروابط الجديدة مع المستخدمين
            if (isset($dataArray['users']) && is_array($dataArray['users'])) {
                foreach ($dataArray['users'] as $userId) {
                    $stmt = $conn->prepare("INSERT INTO permission_users (permission_id, user_id) VALUES (?, ?)");
                    $stmt->bind_param("ii", $dataArray['id'], $userId);
                    $stmt->execute();
                }
            }

            echo json_encode([
                "success" => true,
                "message" => "تم تحديث الصلاحية بنجاح"
            ]);
            break;

        case 'delete_permission':
            // حذف صلاحية موجودة
            if (!isset($dataArray['id'])) {
                throw new Exception("معرّف الصلاحية مطلوب");
            }

            // حذف الروابط مع الأدوار
            $stmt = $conn->prepare("DELETE FROM permission_roles WHERE permission_id = ?");
            $stmt->bind_param("i", $dataArray['id']);
            $stmt->execute();

            // حذف الروابط مع المستخدمين
            $stmt = $conn->prepare("DELETE FROM permission_users WHERE permission_id = ?");
            $stmt->bind_param("i", $dataArray['id']);
            $stmt->execute();

            // حذف الصلاحية
            $stmt = $conn->prepare("DELETE FROM permissions WHERE id = ?");
            $stmt->bind_param("i", $dataArray['id']);
            $stmt->execute();

            echo json_encode([
                "success" => true,
                "message" => "تم حذف الصلاحية بنجاح"
            ]);
            break;

        case 'assign_permission_to_role':
            // تعيين صلاحية لدور
            if (!isset($dataArray['permission_id']) || !isset($dataArray['role_id'])) {
                throw new Exception("بيانات غير مكتملة");
            }

            $stmt = $conn->prepare("INSERT INTO permission_roles (permission_id, role_id) VALUES (?, ?)");
            $stmt->bind_param("ii", $dataArray['permission_id'], $dataArray['role_id']);
            $stmt->execute();

            echo json_encode([
                "success" => true,
                "message" => "تمت إضافة الصلاحية للدور بنجاح"
            ]);
            break;

        case 'remove_permission_from_role':
            // إزالة صلاحية من دور
            if (!isset($dataArray['permission_id']) || !isset($dataArray['role_id'])) {
                throw new Exception("بيانات غير مكتملة");
            }

            $stmt = $conn->prepare("DELETE FROM permission_roles WHERE permission_id = ? AND role_id = ?");
            $stmt->bind_param("ii", $dataArray['permission_id'], $dataArray['role_id']);
            $stmt->execute();

            echo json_encode([
                "success" => true,
                "message" => "تمت إزالة الصلاحية من الدور بنجاح"
            ]);
            break;

        case 'assign_permission_to_user':
            // تعيين صلاحية لمستخدم
            if (!isset($dataArray['permission_id']) || !isset($dataArray['user_id'])) {
                throw new Exception("بيانات غير مكتملة");
            }

            $stmt = $conn->prepare("INSERT INTO permission_users (permission_id, user_id) VALUES (?, ?)");
            $stmt->bind_param("ii", $dataArray['permission_id'], $dataArray['user_id']);
            $stmt->execute();

            echo json_encode([
                "success" => true,
                "message" => "تمت إضافة الصلاحية للمستخدم بنجاح"
            ]);
            break;

        case 'remove_permission_from_user':
            // إزالة صلاحية من مستخدم
            if (!isset($dataArray['permission_id']) || !isset($dataArray['user_id'])) {
                throw new Exception("بيانات غير مكتملة");
            }

            $stmt = $conn->prepare("DELETE FROM permission_users WHERE permission_id = ? AND user_id = ?");
            $stmt->bind_param("ii", $dataArray['permission_id'], $dataArray['user_id']);
            $stmt->execute();

            echo json_encode([
                "success" => true,
                "message" => "تمت إزالة الصلاحية من المستخدم بنجاح"
            ]);
            break;

        default:
            throw new Exception("العملية غير معروفة");
    }
} catch (Exception $e) {
    echo json_encode([
        "success" => false,
        "message" => "فشل في العملية: " . $e->getMessage()
    ]);
}

// إغلاق الاتصال
$conn->close();
?>