'use client';

import React, { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { X, Loader2, Power } from 'lucide-react';
import { adminMemberPackageService } from '@/lib/api/modules/adminMemberPackageService';
import { electronicContractService } from '@/lib/api';
import { useContractSigningSync } from '@/lib/hooks';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type { ElectronicContractSummary } from '@/types/electronicContract';
import type {
  AdminMemberPackageDetailDto,
  AdminMemberPackageSummaryDto,
} from '@/types/memberPackage';
import type { PaymentMethod } from '@/types/payment';
import {
  Badge,
  Tabs,
  EditPencilIcon,
  FolderOpenIcon,
  TrashBinIcon,
  ContractReloadIcon,
  ContractLoopIcon,
  ContractPauseIcon,
  ContractDocumentIcon,
  PopLockOpenIcon,
  VietQRIcon,
} from '@/components/ui';
import {
  DETAIL_TABS,
  INITIAL_EDIT_FORM_STATE,
  TabEmptyState,
  getPackageStatusBadgeConfig,
  isFutureStartDate,
  type DetailTabKey,
  type MemberPackageActionType,
  type PackageEditFormState,
} from './detail/packageDetailHelpers';
import { PackageOverviewTabs } from './detail/PackageOverviewTabs';
import { PackageHistoryTabs } from './detail/PackageHistoryTabs';
import { PackageEditForm } from './detail/PackageEditForm';
import { PackageActionDialogs } from './detail/PackageActionDialogs';

export { isFutureStartDate, getPackageStatusBadgeConfig };
export type { MemberPackageActionType };

interface MemberPackageDetailSlidePanelProps {
  packageId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onNavigateAction?: (action: MemberPackageActionType, pkg: AdminMemberPackageSummaryDto) => void;
}

export function MemberPackageDetailSlidePanel({
  packageId,
  isOpen,
  onClose,
  onNavigateAction,
}: MemberPackageDetailSlidePanelProps) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<DetailTabKey>('general');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [activateModalOpen, setActivateModalOpen] = useState(false);
  const [reinstateModalOpen, setReinstateModalOpen] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [isOpeningPdf, setIsOpeningPdf] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [isEditing, setIsEditing] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editForm, setEditForm] = useState<PackageEditFormState>(INITIAL_EDIT_FORM_STATE);

  const { data: detailData, isLoading } = useQuery({
    queryKey: ['admin-member-package-detail', packageId],
    queryFn: async () => {
      if (!packageId) return null;
      const res = await adminMemberPackageService.getMemberPackageDetail(packageId);
      return res.data as AdminMemberPackageDetailDto;
    },
    enabled: isOpen && Boolean(packageId),
  });

  const { data: electronicContract = null, isLoading: isLoadingElectronicContract } = useQuery({
    queryKey: ['admin-electronic-contract', packageId],
    queryFn: async () => {
      if (!packageId) return null;
      const res = await electronicContractService.getByMemberPackageId(packageId);
      return (res.data ?? null) as ElectronicContractSummary | null;
    },
    enabled: isOpen && Boolean(packageId),
  });

  useContractSigningSync({
    memberPackageId: packageId,
    enabled: isOpen && Boolean(packageId) && electronicContract?.status !== 'SIGNED',
    onSigned: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-electronic-contract', packageId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail', packageId] });
      queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
    },
  });

  const pkg = detailData?.package;
  const invoices = detailData?.invoices || [];
  const statusBadge = pkg ? getPackageStatusBadgeConfig(pkg.status, pkg.daysRemaining, pkg.startDate) : null;
  const paymentSummary = detailData?.paymentSummary;
  const remainingDebtAmount = paymentSummary?.remainingDebt || pkg?.price || 0;
  const isPaid =
    pkg?.status !== 'PENDING_PAYMENT' &&
    pkg?.status !== 'PENDING_SIGNATURE' &&
    (paymentSummary?.remainingDebt === undefined || paymentSummary.remainingDebt <= 0);

  const isSignedElectronicContract = electronicContract?.status === 'SIGNED';
  const isWaitingElectronicSignature = Boolean(
    pkg?.status === 'PENDING_SIGNATURE' ||
      (electronicContract &&
        electronicContract.status !== 'SIGNED' &&
        electronicContract.status !== 'CANCELLED' &&
        pkg?.status !== 'CANCELLED' &&
        pkg?.status !== 'EXPIRED' &&
        pkg?.status !== 'TRANSFERRED_OUT' &&
        pkg?.status !== 'LOCKED')
  );

  useEffect(() => {
    setIsEditing(false);
    setResendCooldown(0);
  }, [packageId, isOpen]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((previous) => (previous <= 1 ? 0 : previous - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (pkg) {
      setEditForm({
        newPackageId: pkg.packageId || '',
        startDate: pkg.startDate ? pkg.startDate.substring(0, 10) : '',
        trainerId: pkg.trainerId || '',
        salesEmployeeId: pkg.salesEmployeeId || '',
        contractDate: pkg.contractDate ? pkg.contractDate.substring(0, 10) : '',
        bonusMonths: pkg.bonusMonths || 0,
        bonusDays: pkg.bonusDays || 0,
        bonusSessions: pkg.bonusSessions || 0,
        discountAmount: pkg.discountAmount || 0,
        discountPercent: pkg.discountPercent || 0,
        couponCode: pkg.couponCode || '',
        promotionName: pkg.promotionName || '',
        applyVat: detailData?.vatPercent !== undefined && detailData.vatPercent > 0,
        vatPercent: detailData?.vatPercent || 10,
        paymentMethod: (invoices[0]?.paymentMethod as PaymentMethod) || 'VIETQR',
        note: pkg.note || '',
        terms: pkg.terms || '',
      });
    }
  }, [pkg]);

  if (!isOpen || !packageId) return null;

  const handleClose = () => {
    setIsEditing(false);
    onClose();
  };

  const handleSaveEdit = async () => {
    if (!pkg || !pkg.memberId) return;
    setIsSavingEdit(true);
    try {
      await adminMemberPackageService.updatePackage(pkg.memberId, pkg.id, {
        newPackageId: editForm.newPackageId && editForm.newPackageId !== pkg.packageId ? editForm.newPackageId : undefined,
        startDate: editForm.startDate || undefined,
        trainerId: editForm.trainerId || null,
        salesEmployeeId: editForm.salesEmployeeId || null,
        contractDate: editForm.contractDate || null,
        bonusMonths: Number(editForm.bonusMonths) || 0,
        bonusDays: Number(editForm.bonusDays) || 0,
        bonusSessions: Number(editForm.bonusSessions) || 0,
        discountAmount: Number(editForm.discountAmount) || 0,
        discountPercent: Number(editForm.discountPercent) || 0,
        couponCode: editForm.couponCode || null,
        promotionName: editForm.promotionName || null,
        applyVat: editForm.applyVat,
        vatPercent: editForm.applyVat ? Number(editForm.vatPercent) || 10 : 0,
        paymentMethod: editForm.paymentMethod || null,
        note: editForm.note.trim(),
        terms: editForm.terms || null,
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-package-detail', packageId] });
      await queryClient.invalidateQueries({ queryKey: ['admin-electronic-contract', packageId] });
      await queryClient.invalidateQueries({ queryKey: ['admin-member-packages'] });
      setIsEditing(false);
      window.dispatchEvent(
        new CustomEvent('gymx:flash-toast', {
          detail: {
            type: 'success',
            message: `Cập nhật hợp đồng "${pkg.contractNumber || pkg.packageName}" thành công!`,
          },
        })
      );
      onClose();
    } catch (error) {
      window.dispatchEvent(
        new CustomEvent('gymx:flash-toast', {
          detail: {
            type: 'error',
            message: getErrorMessage(error) || 'Không thể cập nhật hợp đồng.',
          },
        })
      );
      setIsEditing(false);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleContractFooterAction = async () => {
    if (isSignedElectronicContract && electronicContract?.hasSignedPdf) {
      setIsOpeningPdf(true);
      try {
        const blob = await electronicContractService.downloadAdminSignedPdf(electronicContract.id);
        const objectUrl = URL.createObjectURL(blob);
        window.open(objectUrl, '_blank', 'noopener,noreferrer');
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
        return;
      } catch {
      } finally {
        setIsOpeningPdf(false);
      }
    }

    if (isWaitingElectronicSignature && pkg) {
      if (resendCooldown > 0) return;
      setIsOpeningPdf(true);
      try {
        const response = await electronicContractService.resendSigningLink(pkg.id);
        if (response.data) {
          queryClient.setQueryData(['admin-electronic-contract', packageId], response.data);
          setResendCooldown(60);
          window.dispatchEvent(
            new CustomEvent('gymx:flash-toast', {
              detail: {
                type: 'success',
                message: `Đã gửi email mời ký hợp đồng tới ${response.data.memberEmail}!`,
              },
            })
          );
          onClose();
        }
      } catch (error) {
        window.dispatchEvent(
          new CustomEvent('gymx:flash-toast', {
            detail: {
              type: 'error',
              message: getErrorMessage(error) || 'Không thể gửi email mời ký hợp đồng.',
            },
          })
        );
      } finally {
        setIsOpeningPdf(false);
      }
    }
  };

  const navigateAndClose = (action: MemberPackageActionType) => {
    if (!pkg) return;
    onClose();
    onNavigateAction?.(action, pkg);
  };

  const isActiveNow = Boolean(pkg && pkg.status === 'ACTIVE' && !isFutureStartDate(pkg.startDate));
  const isNotYetActive = Boolean(pkg && (pkg.status === 'PENDING' || (pkg.status === 'ACTIVE' && isFutureStartDate(pkg.startDate))));
  const secondaryBtnClass =
    'h-[36px] min-[1680px]:h-[40px] px-2.5 min-[1680px]:px-3.5 min-w-0 bg-white hover:bg-slate-50 border border-[#E2E8F0] text-[#202939] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs';
  const primaryBtnClass =
    'h-[36px] min-[1680px]:h-[40px] px-3 min-[1680px]:px-4.5 min-w-0 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.98]';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết hợp đồng"
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px] animate-in fade-in duration-200"
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[820px] min-[1680px]:w-[950px] max-w-full bg-white h-full shadow-[0px_25px_50px_-12px_rgba(0,0,0,0.25)] border-l border-[#E2E8F0] flex flex-col overflow-hidden animate-in slide-in-from-right duration-300"
      >
        <div className="pt-4 pb-3 min-[1680px]:pt-6 min-[1680px]:pb-4 pr-4 sm:pr-6 pl-0 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 shrink-0 bg-white border-b border-[#F1F5F9]">
          <div className="flex items-center min-h-[24px] min-[1680px]:min-h-[28px] border-l-[4px] border-[#064343] pl-4 min-[1680px]:pl-5 min-w-0">
            <h2 className="text-[17px] min-[1680px]:text-[22px] font-bold text-[#011010] leading-snug tracking-[-0.025em]">
              {isEditing ? 'Chỉnh sửa hợp đồng' : 'Chi tiết hợp đồng'}
            </h2>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0 ml-auto">
            {statusBadge && (
              <div className="flex items-center gap-2">
                <span className="text-[12.5px] min-[1680px]:text-[13px] font-medium text-[#64748B] hidden sm:inline">Trạng thái:</span>
                <Badge variant={statusBadge.variant}>
                  {statusBadge.label}
                </Badge>
              </div>
            )}

            <div className="hidden sm:block w-[1px] h-4 bg-[#E2E8F0]" />

            <button
              type="button"
              onClick={handleClose}
              className="w-8 h-8 rounded-full bg-[#F5F5F5] hover:bg-[#E5E5E5] text-[#525252] flex items-center justify-center transition-colors cursor-pointer ml-1"
              aria-label="Đóng"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-4 sm:px-5 min-[1680px]:px-6 py-3 min-[1680px]:py-5 shrink-0 bg-white">
          <Tabs
            tabs={DETAIL_TABS as unknown as { id: DetailTabKey; label: string }[]}
            activeTab={activeTab}
            onChange={(tab) => {
              if (!isEditing) setActiveTab(tab as DetailTabKey);
            }}
            className="gap-1.5 min-[1680px]:gap-2"
          />
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-5 min-[1680px]:px-6 pt-1 pb-6 min-[1680px]:pb-8 space-y-5 min-[1680px]:space-y-8">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 text-[#64748B]">
              <Loader2 className="w-8 h-8 animate-spin text-[#064343] mb-3" />
              <p className="text-[13px] min-[1680px]:text-[14px]">Đang tải dữ liệu chi tiết hợp đồng...</p>
            </div>
          ) : !pkg || !detailData ? (
            <TabEmptyState
              title="Không tìm thấy thông tin gói tập"
              subtitle="Dữ liệu gói tập không tồn tại hoặc đã bị xóa khỏi hệ thống."
            />
          ) : isEditing ? (
            <PackageEditForm
              editForm={editForm}
              setEditForm={setEditForm}
              packageType={detailData.packageType}
              currentPackagePrice={pkg.packageBasePrice ?? pkg.price}
              isPaid={isPaid}
              canChangePackage={
                pkg.status === 'PENDING_SIGNATURE' ||
                (pkg.status === 'PENDING_PAYMENT' && !isSignedElectronicContract)
              }
            />
          ) : activeTab === 'general' || activeTab === 'contract_benefits' ? (
            <PackageOverviewTabs
              activeTab={activeTab}
              detailData={detailData}
              pkg={pkg}
              electronicContract={electronicContract}
            />
          ) : (
            <PackageHistoryTabs
              activeTab={activeTab}
              packageId={packageId}
              isOpen={isOpen}
              detailData={detailData}
              pkg={pkg}
              onClose={onClose}
            />
          )}
        </div>

        <div className="min-h-[64px] min-[1680px]:min-h-[76px] py-2.5 min-[1680px]:py-3 px-4 sm:px-6 bg-[#F8FAFC] border-t border-[#E2E8F0] flex flex-wrap sm:flex-nowrap items-center justify-end gap-1.5 min-[1680px]:gap-2.5 shrink-0">
          {isEditing ? (
            <>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                disabled={isSavingEdit}
                className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-5 bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center shrink-0 whitespace-nowrap disabled:opacity-50"
              >
                <span className="truncate">Hủy bỏ</span>
              </button>

              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={isSavingEdit}
                title="Lưu thay đổi"
                className="h-[36px] min-[1680px]:h-[40px] px-3.5 min-[1680px]:px-5 min-w-0 bg-[#064343] hover:bg-[#053737] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] text-white shadow-[0px_1px_2px_rgba(0,0,0,0.05)] transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isSavingEdit ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white shrink-0" />
                    <span className="truncate">Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <FolderOpenIcon className="w-4 h-4 text-white shrink-0" />
                    <span className="truncate">Lưu thay đổi</span>
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              {pkg && pkg.status !== 'CANCELLED' && pkg.status !== 'TRANSFERRED_OUT' && pkg.status !== 'LOCKED' && (
                <button
                  type="button"
                  onClick={() => navigateAndClose('cancel')}
                  title="Hủy hợp đồng"
                  className="h-[36px] min-[1680px]:h-[40px] px-2.5 min-[1680px]:px-3.5 min-w-0 bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-[12.5px] min-[1680px]:text-[13px] font-normal leading-[20px] rounded-[10px] transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <TrashBinIcon className="w-4 h-4 text-rose-600 shrink-0" color="currentColor" />
                  <span className="truncate">Hủy hợp đồng</span>
                </button>
              )}

              {pkg && isSignedElectronicContract && electronicContract?.hasSignedPdf && (
                <button
                  type="button"
                  onClick={handleContractFooterAction}
                  disabled={isOpeningPdf}
                  title="Mở hợp đồng PDF đã ký số"
                  className={`${secondaryBtnClass} disabled:opacity-60`}
                >
                  {isOpeningPdf ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#202939] shrink-0" />
                  ) : (
                    <ContractDocumentIcon className="w-4 h-4 text-[#202939] shrink-0" />
                  )}
                  <span className="truncate">Mở PDF</span>
                </button>
              )}

              {pkg && isActiveNow && (
                <>
                  <button type="button" onClick={() => navigateAndClose('transfer')} title="Chuyển nhượng" className={secondaryBtnClass}>
                    <ContractLoopIcon className="w-4 h-4 text-[#202939] shrink-0" />
                    <span className="truncate">Chuyển nhượng</span>
                  </button>
                  <button type="button" onClick={() => navigateAndClose('freeze')} title="Bảo lưu" className={secondaryBtnClass}>
                    <ContractPauseIcon className="w-4 h-4 text-[#202939] shrink-0" />
                    <span className="truncate">Bảo lưu</span>
                  </button>
                  <button type="button" onClick={() => navigateAndClose('renew')} title="Gia hạn" className={secondaryBtnClass}>
                    <ContractReloadIcon className="w-4 h-4 text-[#202939] shrink-0" />
                    <span className="truncate">Gia hạn</span>
                  </button>
                </>
              )}

              {pkg && !isLoadingElectronicContract && (isNotYetActive || pkg.status === 'PENDING_SIGNATURE' || pkg.status === 'PENDING_PAYMENT' || (isActiveNow && isWaitingElectronicSignature)) && !isSignedElectronicContract && (
                <button type="button" onClick={() => setIsEditing(true)} title="Chỉnh sửa" className={secondaryBtnClass}>
                  <EditPencilIcon className="w-4 h-4 shrink-0" color="#202939" />
                  <span className="truncate">Chỉnh sửa</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="h-[36px] min-[1680px]:h-[40px] px-3 min-[1680px]:px-4 bg-white border border-[#E2E8F0] rounded-[10px] text-[12.5px] min-[1680px]:text-[13px] font-medium leading-[20px] text-[#202939] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center shrink-0 whitespace-nowrap"
              >
                <span>Đóng</span>
              </button>

              {pkg && !isLoadingElectronicContract && isWaitingElectronicSignature && (
                <button
                  type="button"
                  disabled={isOpeningPdf || resendCooldown > 0}
                  onClick={handleContractFooterAction}
                  title="Gửi email mời hội viên ký hợp đồng điện tử"
                  className={`${primaryBtnClass} disabled:opacity-60`}
                >
                  {isOpeningPdf ? (
                    <Loader2 className="w-4 h-4 animate-spin text-white shrink-0" />
                  ) : (
                    <EditPencilIcon className="w-4 h-4 shrink-0" color="#FFFFFF" />
                  )}
                  <span className="truncate">
                    {isOpeningPdf
                      ? 'Đang gửi...'
                      : resendCooldown > 0
                        ? `Đã gửi (${resendCooldown}s)`
                        : 'Ký hợp đồng'}
                  </span>
                </button>
              )}

              {pkg && !isLoadingElectronicContract && pkg.status === 'PENDING_PAYMENT' && !isWaitingElectronicSignature && (
                <button type="button" onClick={() => setShowPaymentModal(true)} title="Thanh toán" className={primaryBtnClass}>
                  <VietQRIcon className="w-4 h-4 text-white shrink-0" />
                  <span className="truncate">Thanh toán</span>
                </button>
              )}

              {pkg && !isLoadingElectronicContract && isNotYetActive && !isWaitingElectronicSignature && (
                <button
                  type="button"
                  disabled={isActivating}
                  onClick={() => setActivateModalOpen(true)}
                  title="Kích hoạt"
                  className={`${primaryBtnClass} disabled:opacity-50`}
                >
                  {isActivating ? <Loader2 className="w-4 h-4 animate-spin text-white shrink-0" /> : <Power className="w-4 h-4 text-white stroke-[2.2] shrink-0" />}
                  <span className="truncate">Kích hoạt</span>
                </button>
              )}

              {pkg && pkg.status === 'SUSPENDED' && !pkg.freezeReason?.startsWith('Tạm ngưng dịch vụ ') && (
                <button type="button" onClick={() => setReinstateModalOpen(true)} title="Mở bảo lưu" className={primaryBtnClass}>
                  <PopLockOpenIcon size={16} className="w-4 h-4 text-white shrink-0" />
                  <span className="truncate">Mở bảo lưu</span>
                </button>
              )}

              {pkg && pkg.status === 'EXPIRED' && (
                <button type="button" onClick={() => navigateAndClose('renew')} title="Gia hạn" className={primaryBtnClass}>
                  <ContractReloadIcon className="w-4 h-4 text-white shrink-0" />
                  <span className="truncate">Gia hạn</span>
                </button>
              )}

              {pkg && !isLoadingElectronicContract && isActiveNow && !isWaitingElectronicSignature && !isSignedElectronicContract && (
                <button type="button" onClick={() => setIsEditing(true)} title="Chỉnh sửa" className={primaryBtnClass}>
                  <EditPencilIcon className="w-4 h-4 shrink-0" color="#FFFFFF" />
                  <span className="truncate">Chỉnh sửa</span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <PackageActionDialogs
        packageId={packageId}
        pkg={pkg}
        remainingDebtAmount={remainingDebtAmount}
        paymentOpen={showPaymentModal}
        onPaymentOpenChange={setShowPaymentModal}
        activateOpen={activateModalOpen}
        onActivateOpenChange={setActivateModalOpen}
        reinstateOpen={reinstateModalOpen}
        onReinstateOpenChange={setReinstateModalOpen}
        onActivatingChange={setIsActivating}
        onClosePanel={onClose}
      />
    </div>
  );
}

export default MemberPackageDetailSlidePanel;
