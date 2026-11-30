'use client';

import React, { useState } from 'react';
import { useRouter } from '@/i18n/routing';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, ConfirmDialog } from '@/components/ui';
import { adminMemberService } from '@/lib/api';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type {
  MemberDetail,
  MemberSummary,
  MemberStatus,
  CreateMemberRequest,
  UpdateMemberProfileRequest,
} from '@/types/member';
import {
  MemberToolbar,
  MemberTable,
  MemberPagination,
  CreateMemberModal,
  EditMemberModal,
} from '@/components/admin/members';
import { ConnectionErrorState } from '@/components/shared';

export default function AdminMembersPage() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<MemberStatus | ''>('');
  const [pageIndex, setPageIndex] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<MemberDetail | null>(null);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingMember, setDeletingMember] = useState<MemberSummary | null>(null);

  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [
      'admin-members',
      { search, status, pageIndex, pageSize },
    ],
    queryFn: async () => {
      const res = await adminMemberService.list({
        search: search.trim() || undefined,
        status: status || undefined,
        pageIndex,
        pageSize,
      });
      return res.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateMemberRequest) => adminMemberService.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      showToast('success', 'Thêm mới hội viên thành công');
      setIsCreateOpen(false);
    },
    onError: (err: unknown) => {
      showToast('error', getErrorMessage(err));
    },
  });

  const editMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateMemberProfileRequest }) =>
      adminMemberService.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      showToast('success', 'Cập nhật thông tin hội viên thành công');
      setIsEditOpen(false);
      setEditingMember(null);
    },
    onError: (err: unknown) => {
      showToast('error', getErrorMessage(err));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminMemberService.delete(id),
    onSuccess: () => {
      if (data?.items && data.items.length === 1 && pageIndex > 1) {
        setPageIndex((prev) => prev - 1);
      }
      queryClient.invalidateQueries({ queryKey: ['admin-members'] });
      showToast('success', 'Xóa hội viên thành công');
      setIsDeleteOpen(false);
      setDeletingMember(null);
    },
    onError: (err: any) => {
      const msg = err?.response?.status === 409
        ? 'Hội viên vẫn còn gói tập đang hoạt động hoặc bảo lưu, không thể xóa!'
        : getErrorMessage(err);
      showToast('error', msg);
    },
  });

  const handleOpenEdit = async (member: MemberSummary) => {
    try {
      const res = await adminMemberService.byId(member.id);
      setEditingMember(res.data);
      setIsEditOpen(true);
    } catch (err) {
      showToast('error', 'Không thể tải thông tin chi tiết hội viên');
    }
  };

  const handleOpenView = (member: MemberSummary) => {
    router.push(`/admin/members/${member.id}`);
  };

  const handleOpenDelete = (member: MemberSummary) => {
    setDeletingMember(member);
    setIsDeleteOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingMember) return;
    try {
      await deleteMutation.mutateAsync(deletingMember.id);
    } catch {}
  };

  const totalCount = data?.totalCount ?? 0;
  const totalPages = data?.totalPages ?? Math.ceil(totalCount / pageSize);

  return (
    <div className="w-full flex-1 flex flex-col space-y-6">
      {toast && (
        <div className="fixed top-3.5 md:top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[100] max-w-[90vw] md:max-w-[620px] w-auto pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
          <Alert
            size="sm"
            variant={toast.type === 'success' ? 'success' : 'danger'}
            onClose={() => setToast(null)}
            className="w-auto min-w-[280px] max-w-[90vw] md:max-w-[620px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5] bg-white pr-3"
          >
            <p className="text-[13px] font-normal text-[#202939] leading-snug break-words">
              {toast.message}
            </p>
          </Alert>
        </div>
      )}

      <MemberToolbar
        searchValue={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPageIndex(1);
        }}
        selectedStatus={status}
        onStatusChange={(st) => {
          setStatus(st as MemberStatus | '');
          setPageIndex(1);
        }}
        onAddNew={() => setIsCreateOpen(true)}
      />

      <div className="bg-white rounded-[8px] p-4 sm:p-[16px_24px] shadow-xs flex-1 flex flex-col justify-between">
        {isError ? (
          <ConnectionErrorState onRetry={() => refetch()} />
        ) : (
          <>
            <div className="flex-1 flex flex-col">
              <MemberTable
                items={data?.items || []}
                isLoading={isLoading}
                pageIndex={pageIndex}
                pageSize={pageSize}
                onView={handleOpenView}
                onEdit={handleOpenEdit}
                onDelete={handleOpenDelete}
                onClearFilter={
                  search || status
                    ? () => {
                        setSearch('');
                        setStatus('');
                        setPageIndex(1);
                      }
                    : undefined
                }
              />
            </div>

            {totalCount > 0 && (
              <MemberPagination
                pageIndex={pageIndex}
                pageSize={pageSize}
                totalCount={totalCount}
                totalPages={totalPages}
                hasPreviousPage={pageIndex > 1}
                hasNextPage={pageIndex < totalPages}
                onPageChange={(page) => setPageIndex(page)}
                onPageSizeChange={(size) => {
                  setPageSize(size);
                  setPageIndex(1);
                }}
              />
            )}
          </>
        )}
      </div>

      <CreateMemberModal
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={async (payload) => {
          await createMutation.mutateAsync(payload);
        }}
        isLoading={createMutation.isPending}
      />

      <EditMemberModal
        open={isEditOpen}
        member={editingMember}
        onClose={() => {
          setIsEditOpen(false);
          setEditingMember(null);
        }}
        onSubmit={async (payload) => {
          if (!editingMember) return;
          await editMutation.mutateAsync({ id: editingMember.id, payload });
        }}
        isLoading={editMutation.isPending}
      />

      <ConfirmDialog
        isOpen={isDeleteOpen}
        size="sm"
        onClose={() => {
          if (deleteMutation.isPending) return;
          setIsDeleteOpen(false);
          setDeletingMember(null);
        }}
        onConfirm={handleConfirmDelete}
        state="delete"
        title="Xác nhận xóa hội viên"
        description={
          deletingMember ? (
            <span>
              Bạn có chắc muốn xóa hội viên{' '}
              <span className="text-[#064343] font-medium">
                &quot;{deletingMember.fullName} ({deletingMember.memberCode})&quot;
              </span>{' '}
              chứ? Hành động này sẽ khóa tài khoản và không thể hoàn tác nếu không có gói hoạt động.
            </span>
          ) : (
            'Bạn có chắc muốn xóa hội viên này chứ?'
          )
        }
        confirmText="Xác nhận xóa"
        cancelText="Hủy bỏ"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
