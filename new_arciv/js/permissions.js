// نظام الأرشفة الإلكترونية - إدارة الصلاحيات
class PermissionsManager {
    constructor() {
        this.selectedUser = null;
        this.selectedRole = null;
        this.currentPermissions = {};
        this.init();
    }

    init() {
        this.bindEvents();
        this.loadInitialData();
        this.loadIcons();
    }

    bindEvents() {
        // User management events
        document.getElementById('addUserBtn').addEventListener('click', () => this.showModal('addUserModal'));
        document.getElementById('addUserForm').addEventListener('submit', (e) => this.handleAddUser(e));

        // Role management events
        document.getElementById('addRoleBtn').addEventListener('click', () => this.showModal('addRoleModal'));
        document.getElementById('addRoleForm').addEventListener('submit', (e) => this.handleAddRole(e));

        // Permission events
        document.getElementById('savePermissionsBtn').addEventListener('click', () => this.savePermissions());

        // Modal close events
        document.querySelectorAll('.close-modal').forEach(btn => {
            btn.addEventListener('click', () => this.closeModals());
        });

        // Logout event
        document.getElementById('logoutBtn').addEventListener('click', () => this.handleLogout());
    }

    async loadInitialData() {
        await Promise.all([
            this.loadUsers(),
            this.loadRoles(),
            this.loadOverviewStats()
        ]);
    }

    async loadUsers() {
        try {
            const response = await fetch('php/get_users.php');
            const users = await response.json();

            if (users.success) {
                this.renderUsers(users.data);
                document.getElementById('totalUsers').textContent = users.data.length;
            } else {
                this.showNotification('فشل في تحميل المستخدمين', 'error');
            }
        } catch (error) {
            console.error('Error loading users:', error);
            this.showNotification('خطأ في تحميل المستخدمين', 'error');
        }
    }

    async loadRoles() {
        try {
            const response = await fetch('php/get_roles.php');
            const roles = await response.json();

            if (roles.success) {
                this.renderRoles(roles.data);
                document.getElementById('activeRoles').textContent = roles.data.length;
            } else {
                this.showNotification('فشل في تحميل الأدوار', 'error');
            }
        } catch (error) {
            console.error('Error loading roles:', error);
            this.showNotification('خطأ في تحميل الأدوار', 'error');
        }
    }

    async loadOverviewStats() {
        try {
            const response = await fetch('php/get_permissions_stats.php');
            const stats = await response.json();

            if (stats.success) {
                document.getElementById('permissionsCount').textContent = stats.data.total_permissions || 0;
            }
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    }

    renderUsers(users) {
        const container = document.getElementById('usersContainer');

        if (users.length === 0) {
            container.innerHTML = `
                <div class="permissions-empty">
                    <i data-lucide="users"></i>
                    <h3>لا يوجد مستخدمون</h3>
                    <p>اضف أول مستخدم للبدء في إدارة الصلاحيات</p>
                </div>
            `;
            return;
        }

        container.innerHTML = users.map(user => `
            <div class="user-card" data-user-id="${user.id}">
                <div class="user-info">
                    <h4>${user.name}</h4>
                    <p>${user.email}</p>
                    <span class="user-role">${user.role}</span>
                </div>
                <div class="permission-actions">
                    <button class="btn-edit" onclick="permissionsManager.editUser(${user.id})">
                        <i data-lucide="edit"></i>
                    </button>
                    <button class="btn-delete" onclick="permissionsManager.deleteUser(${user.id})">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            </div>
        `).join('');

        // Add click event to user cards
        container.querySelectorAll('.user-card').forEach(card => {
            card.addEventListener('click', () => {
                const userId = card.dataset.userId;
                this.selectUser(userId);
            });
        });
    }

    renderRoles(roles) {
        const container = document.getElementById('rolesContainer');

        if (roles.length === 0) {
            container.innerHTML = `
                <div class="permissions-empty">
                    <i data-lucide="shield"></i>
                    <h3>لا توجد أدوار</h3>
                    <p>اضف أول دور للبدء في توزيع الصلاحيات</p>
                </div>
            `;
            return;
        }

        container.innerHTML = roles.map(role => `
            <div class="role-card" data-role-id="${role.id}">
                <div class="role-info">
                    <h4>${role.name}</h4>
                    <p>${role.description || 'لا يوجد وصف'}</p>
                </div>
                <div class="permission-actions">
                    <button class="btn-edit" onclick="permissionsManager.editRole(${role.id})">
                        <i data-lucide="edit"></i>
                    </button>
                    <button class="btn-delete" onclick="permissionsManager.deleteRole(${role.id})">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            </div>
        `).join('');

        // Add click event to role cards
        container.querySelectorAll('.role-card').forEach(card => {
            card.addEventListener('click', () => {
                const roleId = card.dataset.roleId;
                this.selectRole(roleId);
            });
        });
    }

    async selectUser(userId) {
        // Remove previous selection
        document.querySelectorAll('.user-card').forEach(card => {
            card.classList.remove('selected');
        });

        // Add selection to clicked user
        const selectedCard = document.querySelector(`[data-user-id="${userId}"]`);
        selectedCard.classList.add('selected');

        this.selectedUser = userId;

        // Load permissions for this user
        await this.loadUserPermissions(userId);
    }

    async selectRole(roleId) {
        // Remove previous selection
        document.querySelectorAll('.role-card').forEach(card => {
            card.classList.remove('selected');
        });

        // Add selection to clicked role
        const selectedCard = document.querySelector(`[data-role-id="${roleId}"]`);
        selectedCard.classList.add('selected');

        this.selectedRole = roleId;

        // Load permissions for this role
        await this.loadRolePermissions(roleId);
    }

    async loadUserPermissions(userId) {
        try {
            const response = await fetch(`php/get_user_permissions.php?user_id=${userId}`);
            const permissions = await response.json();

            if (permissions.success) {
                this.renderPermissions(permissions.data);
            }
        } catch (error) {
            console.error('Error loading user permissions:', error);
        }
    }

    async loadRolePermissions(roleId) {
        try {
            const response = await fetch(`php/get_role_permissions.php?role_id=${roleId}`);
            const permissions = await response.json();

            if (permissions.success) {
                this.renderPermissions(permissions.data);
            }
        } catch (error) {
            console.error('Error loading role permissions:', error);
        }
    }

    renderPermissions(permissions) {
        const container = document.getElementById('permissionsContainer');

        if (!permissions || permissions.length === 0) {
            container.innerHTML = `
                <div class="permissions-empty">
                    <i data-lucide="shield-off"></i>
                    <h3>لا توجد صلاحيات</h3>
                    <p>اختر مستخدماً أو دوراً لعرض الصلاحيات</p>
                </div>
            `;
            return;
        }

        // Group permissions by category
        const groupedPermissions = permissions.reduce((groups, permission) => {
            const category = permission.category || 'general';
            if (!groups[category]) {
                groups[category] = [];
            }
            groups[category].push(permission);
            return groups;
        }, {});

        // Category names in Arabic
        const categoryNames = {
            'documents': 'المستندات',
            'users': 'المستخدمين',
            'system': 'النظام',
            'permissions': 'الصلاحيات',
            'general': 'عام'
        };

        const title = this.selectedUser ? 'صلاحيات المستخدم' : 'صلاحيات الدور';

        container.innerHTML = `
            <div class="permissions-section">
                <div class="permissions-header">
                    <h3>${title}</h3>
                    <div class="permissions-summary">
                        <span class="active-permissions">${permissions.filter(p => p.has_permission).length}</span>
                        من <span class="total-permissions">${permissions.length}</span> صلاحية
                    </div>
                </div>
                
                ${Object.entries(groupedPermissions).map(([category, perms]) => `
                    <div class="permissions-category">
                        <h4 class="category-title">
                            <i data-lucide="${this.getCategoryIcon(category)}"></i>
                            ${categoryNames[category] || category}
                        </h4>
                        <div class="permissions-grid">
                            ${perms.map(perm => `
                                <div class="permission-item ${perm.has_permission ? 'active' : ''}">
                                    <label class="permission-checkbox">
                                        <input type="checkbox" 
                                               id="perm_${perm.id}" 
                                               data-permission-id="${perm.id}"
                                               ${perm.has_permission ? 'checked' : ''}
                                               ${perm.source === 'role' ? 'disabled' : ''}>
                                        <div class="permission-content">
                                            <div class="permission-label">${perm.name}</div>
                                            <div class="permission-description">${perm.description}</div>
                                            ${perm.source === 'role' ? '<div class="permission-source">من الدور</div>' : ''}
                                        </div>
                                    </label>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `).join('')}
                
                <div class="permissions-actions">
                    <button id="savePermissionsBtn" class="btn-save-permissions">
                        <i data-lucide="save"></i>
                        حفظ التغييرات
                    </button>
                </div>
            </div>
        `;

        // Re-bind save button event
        document.getElementById('savePermissionsBtn').addEventListener('click', () => this.savePermissions());
        
        // Load icons
        this.loadIcons();
    }

    getCategoryIcon(category) {
        const icons = {
            'documents': 'file-text',
            'users': 'users',
            'system': 'settings',
            'permissions': 'shield',
            'general': 'grid'
        };
        return icons[category] || 'circle';
    }

    async handleAddUser(e) {
        e.preventDefault();

        const formData = new FormData(e.target);
        const userData = {
            name: formData.get('name'),
            email: formData.get('email'),
            role: formData.get('role')
        };

        // Check if this is an edit operation
        const editId = e.target.dataset.editId;
        if (editId) {
            userData.id = editId;
        }

        try {
            const url = editId ? 'php/update_user.php' : 'php/add_user.php';
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(userData)
            });

            const result = await response.json();

            if (result.success) {
                const message = editId ? 'تم تحديث المستخدم بنجاح' : 'تم إضافة المستخدم بنجاح';
                this.showNotification(message, 'success');
                this.closeModals();
                e.target.reset();
                await this.loadUsers();
                await this.loadOverviewStats();
            } else {
                this.showNotification(result.message || 'فشل في العملية', 'error');
            }
        } catch (error) {
            console.error('Error with user operation:', error);
            this.showNotification('خطأ في العملية', 'error');
        }
    }

    async handleAddRole(e) {
        e.preventDefault();

        const formData = new FormData(e.target);
        const roleData = {
            name: formData.get('name'),
            description: formData.get('description')
        };

        // Check if this is an edit operation
        const editId = e.target.dataset.editId;
        if (editId) {
            roleData.id = editId;
        }

        try {
            const url = editId ? 'php/update_role.php' : 'php/add_role.php';
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(roleData)
            });

            const result = await response.json();

            if (result.success) {
                const message = editId ? 'تم تحديث الدور بنجاح' : 'تم إضافة الدور بنجاح';
                this.showNotification(message, 'success');
                this.closeModals();
                e.target.reset();
                await this.loadRoles();
                await this.loadOverviewStats();
            } else {
                this.showNotification(result.message || 'فشل في العملية', 'error');
            }
        } catch (error) {
            console.error('Error with role operation:', error);
            this.showNotification('خطأ في العملية', 'error');
        }
    }

    async savePermissions() {
        if (!this.selectedUser && !this.selectedRole) {
            this.showNotification('يرجى اختيار مستخدم أو دور أولاً', 'error');
            return;
        }

        const checkboxes = document.querySelectorAll('#permissionsContainer input[type="checkbox"]:not([disabled])');
        const permissions = Array.from(checkboxes)
            .filter(cb => cb.checked)
            .map(cb => cb.getAttribute('data-permission-id'));

        const data = {
            permissions: permissions
        };

        if (this.selectedUser) {
            data.user_id = this.selectedUser;
        } else if (this.selectedRole) {
            data.role_id = this.selectedRole;
        }

        try {
            const response = await fetch('php/save_permissions.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (result.success) {
                this.showNotification('تم حفظ الصلاحيات بنجاح', 'success');
            } else {
                this.showNotification(result.message || 'فشل في حفظ الصلاحيات', 'error');
            }
        } catch (error) {
            console.error('Error saving permissions:', error);
            this.showNotification('خطأ في حفظ الصلاحيات', 'error');
        }
    }

    async editUser(userId) {
        // Load user data and populate form
        try {
            const response = await fetch(`php/get_user.php?id=${userId}`);
            const user = await response.json();

            if (user.success) {
                // Populate form and show modal
                document.getElementById('userName').value = user.data.name;
                document.getElementById('userEmail').value = user.data.email;
                document.getElementById('userRole').value = user.data.role;

                // Change form action to update
                const form = document.getElementById('addUserForm');
                form.dataset.editId = userId;

                this.showModal('addUserModal');
            }
        } catch (error) {
            console.error('Error loading user for edit:', error);
        }
    }

    async editRole(roleId) {
        // Load role data and populate form
        try {
            const response = await fetch(`php/get_role.php?id=${roleId}`);
            const role = await response.json();

            if (role.success) {
                // Populate form and show modal
                document.getElementById('roleName').value = role.data.name;
                document.getElementById('roleDescription').value = role.data.description;

                // Change form action to update
                const form = document.getElementById('addRoleForm');
                form.dataset.editId = roleId;

                this.showModal('addRoleModal');
            }
        } catch (error) {
            console.error('Error loading role for edit:', error);
        }
    }

    async deleteUser(userId) {
        if (!confirm('هل أنت متأكد من حذف هذا المستخدم؟')) return;

        try {
            const response = await fetch('php/delete_user.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ id: userId })
            });

            const result = await response.json();

            if (result.success) {
                this.showNotification('تم حذف المستخدم بنجاح', 'success');
                await this.loadUsers();
                await this.loadOverviewStats();
            } else {
                this.showNotification(result.message || 'فشل في حذف المستخدم', 'error');
            }
        } catch (error) {
            console.error('Error deleting user:', error);
            this.showNotification('خطأ في حذف المستخدم', 'error');
        }
    }

    async deleteRole(roleId) {
        if (!confirm('هل أنت متأكد من حذف هذا الدور؟')) return;

        try {
            const response = await fetch('php/delete_role.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ id: roleId })
            });

            const result = await response.json();

            if (result.success) {
                this.showNotification('تم حذف الدور بنجاح', 'success');
                await this.loadRoles();
                await this.loadOverviewStats();
            } else {
                this.showNotification(result.message || 'فشل في حذف الدور', 'error');
            }
        } catch (error) {
            console.error('Error deleting role:', error);
            this.showNotification('خطأ في حذف الدور', 'error');
        }
    }

    showModal(modalId) {
        document.getElementById(modalId).classList.add('show');
    }

    closeModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('show');
        });

        // Reset forms
        document.getElementById('addUserForm').reset();
        document.getElementById('addRoleForm').reset();

        // Remove edit flags
        delete document.getElementById('addUserForm').dataset.editId;
        delete document.getElementById('addRoleForm').dataset.editId;
    }

    showNotification(message, type = 'success') {
        const notification = document.getElementById('notification');
        notification.textContent = message;
        notification.className = `notification ${type} show`;

        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }

    handleLogout() {
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    }

    loadIcons() {
        // Load Lucide icons
        if (typeof lucide !== 'undefined') {
            lucide.createIcons();
        }
    }
}

// Initialize permissions manager when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.permissionsManager = new PermissionsManager();
});
