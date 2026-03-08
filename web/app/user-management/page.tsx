'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import {
  useUserListQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useUpdateUserRoleMutation,
  useResetUserPasswordMutation,
  useDeleteUserMutation,
  User,
  UserRole,
  UserStatus,
  CreateUserRequest,
  UpdateUserRequest,
  UpdateUserRoleRequest,
  ResetUserPasswordRequest,
  UserListTable,
  UserFilters,
  UserPagination,
  CreateUserDialog,
  EditUserDialog,
  ChangeUserRoleDialog,
  ResetUserPasswordDialog,
  DeleteUserDialog,
} from '@/features/users';

const UserManagementPage: React.FC = () => {
  // 状态管理
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(20);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole | ''>('');
  const [selectedStatus, setSelectedStatus] = useState<UserStatus | ''>('');
  
  // 对话框状态
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [changeRoleDialogOpen, setChangeRoleDialogOpen] = useState(false);
  const [resetPasswordDialogOpen, setResetPasswordDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // 查询用户列表
  const { data: userListData, isLoading, refetch } = useUserListQuery({
    page: currentPage,
    perPage,
    role: selectedRole || undefined,
    status: selectedStatus || undefined,
    sortBy: 'created_at',
    sortOrder: 'desc',
  });

  // 变更操作
  const createUserMutation = useCreateUserMutation({
    onSuccess: (data, variables, context) => {
      setCreateDialogOpen(false);
      refetch();
    },
  });

  const updateUserMutation = useUpdateUserMutation({
    onSuccess: (data, variables, context) => {
      setEditDialogOpen(false);
      setSelectedUser(null);
      refetch();
    },
  });

  const updateUserRoleMutation = useUpdateUserRoleMutation({
    onSuccess: (data, variables, context) => {
      setChangeRoleDialogOpen(false);
      setSelectedUser(null);
      refetch();
    },
  });

  const resetUserPasswordMutation = useResetUserPasswordMutation({
    onSuccess: (data, variables, context) => {
      setResetPasswordDialogOpen(false);
      setSelectedUser(null);
      refetch();
    },
  });

  const deleteUserMutation = useDeleteUserMutation({
    onSuccess: (data, variables, context) => {
      setDeleteDialogOpen(false);
      setSelectedUser(null);
      refetch();
    },
  });

  // 事件处理
  const handleCreateUser = (userData: CreateUserRequest) => {
    createUserMutation.mutate(userData);
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setEditDialogOpen(true);
  };

  const handleUpdateUser = (userId: string, userData: UpdateUserRequest) => {
    updateUserMutation.mutate({ userId, userData });
  };

  const handleChangeUserRole = (user: User) => {
    setSelectedUser(user);
    setChangeRoleDialogOpen(true);
  };

  const handleUpdateUserRole = (userId: string, roleData: UpdateUserRoleRequest) => {
    updateUserRoleMutation.mutate({ userId, roleData });
  };

  const handleResetPassword = (user: User) => {
    setSelectedUser(user);
    setResetPasswordDialogOpen(true);
  };

  const handleConfirmResetPassword = (userId: string, passwordData: ResetUserPasswordRequest) => {
    resetUserPasswordMutation.mutate({ userId, passwordData });
  };

  const handleDeleteUser = (user: User) => {
    setSelectedUser(user);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = (userId: string) => {
    deleteUserMutation.mutate(userId);
  };

  const handleResetFilters = () => {
    setSearchKeyword('');
    setSelectedRole('');
    setSelectedStatus('');
    setCurrentPage(1);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePerPageChange = (newPerPage: number) => {
    setPerPage(newPerPage);
    setCurrentPage(1);
  };

  return (
    <ProtectedRoute requiredRole={UserRole.SYSTEM_ADMIN}>
      <div className="container mx-auto py-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">用户管理</h1>
            <p className="text-muted-foreground">管理系统用户、角色分配和权限控制</p>
          </div>
          <Button onClick={() => setCreateDialogOpen(true)} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            创建用户
          </Button>
        </div>

        {/* 过滤器 */}
        <UserFilters
          searchKeyword={searchKeyword}
          onSearchChange={setSearchKeyword}
          selectedRole={selectedRole}
          onRoleChange={setSelectedRole}
          selectedStatus={selectedStatus}
          onStatusChange={setSelectedStatus}
          onReset={handleResetFilters}
        />

        {/* 用户列表 */}
        <UserListTable
          users={(userListData as any)?.items || []}
          onEditUser={handleEditUser}
          onDeleteUser={handleDeleteUser}
          onChangeUserRole={handleChangeUserRole}
          onResetPassword={handleResetPassword}
          isLoading={isLoading}
        />

        {/* 分页 */}
        {userListData && (
          <UserPagination
            currentPage={currentPage}
            totalPages={(userListData as any)?.pages || 1}
            perPage={perPage}
            onPageChange={handlePageChange}
            onPerPageChange={handlePerPageChange}
            hasPrev={(userListData as any)?.hasPrev || false}
            hasNext={(userListData as any)?.hasNext || false}
          />
        )}

        {/* 创建用户对话框 */}
        <CreateUserDialog
          open={createDialogOpen}
          onOpenChange={setCreateDialogOpen}
          onSubmit={handleCreateUser}
          isLoading={createUserMutation.isPending}
        />

        {/* 编辑用户对话框 */}
        <EditUserDialog
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          user={selectedUser}
          onSubmit={handleUpdateUser}
          isLoading={updateUserMutation.isPending}
        />

        {/* 修改角色对话框 */}
        <ChangeUserRoleDialog
          open={changeRoleDialogOpen}
          onOpenChange={setChangeRoleDialogOpen}
          user={selectedUser}
          onSubmit={handleUpdateUserRole}
          isLoading={updateUserRoleMutation.isPending}
        />

        {/* 重置密码对话框 */}
        <ResetUserPasswordDialog
          open={resetPasswordDialogOpen}
          onOpenChange={setResetPasswordDialogOpen}
          user={selectedUser}
          onSubmit={handleConfirmResetPassword}
          isLoading={resetUserPasswordMutation.isPending}
        />

        {/* 删除用户对话框 */}
        <DeleteUserDialog
          open={deleteDialogOpen}
          onOpenChange={setDeleteDialogOpen}
          user={selectedUser}
          onConfirm={handleConfirmDelete}
          isLoading={deleteUserMutation.isPending}
        />
      </div>
    </ProtectedRoute>
  );
};

export default UserManagementPage;