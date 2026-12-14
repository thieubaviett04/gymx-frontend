'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { Alert, FolderOpenIcon } from '@/components/ui';
import { ConnectionErrorState } from '@/components/shared';
import { useRegisterMemberPackage } from './register-package/useRegisterMemberPackage';
import { MemberAndPackageSection } from './register-package/MemberAndPackageSection';
import { StaffAssignmentSection } from './register-package/StaffAssignmentSection';
import { PricingAndPromoSection } from './register-package/PricingAndPromoSection';
import { RegisterPaymentModal } from './register-package/RegisterPaymentModal';

interface RegisterMemberPackagePageProps {
  id?: string;
  title?: string;
  onSuccess?: () => void;
}

export function RegisterMemberPackagePage({
  id: propId,
  title = 'Hợp đồng gói tập',
  onSuccess,
}: RegisterMemberPackagePageProps) {
  const state = useRegisterMemberPackage(propId, onSuccess);

  if (state.activeMemberId && state.isMemberError) {
    return (
      <div className="w-full bg-white rounded-[12px] p-8 border border-[#E2E8F0] min-h-[460px] flex flex-col justify-center">
        <ConnectionErrorState onRetry={() => state.refetchMember()} />
      </div>
    );
  }

  return (
    <div className="w-full flex-1 flex flex-col min-h-full">
      {typeof document !== 'undefined' &&
        state.toast &&
        createPortal(
          <div className="fixed top-3.5 md:top-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-[200] max-w-[90vw] md:max-w-[560px] w-auto pointer-events-auto animate-in fade-in slide-in-from-top-3 duration-200">
            <Alert
              size="sm"
              variant={state.toast.type === 'success' ? 'success' : 'danger'}
              onClose={() => state.setToast(null)}
              className="w-auto min-w-[280px] max-w-[90vw] md:max-w-[560px] shadow-[0px_8px_24px_rgba(0,0,0,0.15)] border border-[#E5E5E5] bg-white pr-3"
            >
              <p className="text-[13px] font-normal text-[#202939] leading-snug break-words">
                {state.toast.message}
              </p>
            </Alert>
          </div>,
          document.body
        )}

      <div className="bg-white rounded-[8px] border border-[#E2E8F0] px-4 sm:px-5 min-[1680px]:px-8 pt-4 min-[1680px]:pt-6 pb-12 min-[1680px]:pb-16 shadow-xs space-y-4 min-[1680px]:space-y-6 relative overflow-hidden flex-1 min-h-[calc(100vh-140px)] min-[1680px]:min-h-[calc(100vh-150px)] flex flex-col">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 min-[1680px]:gap-4 pb-3 min-[1680px]:pb-4 border-b border-[#F1F5F9]">
          <div className="relative flex items-center min-h-[24px] min-[1680px]:min-h-[28px]">
            <span className="absolute -left-4 sm:-left-5 min-[1680px]:-left-8 top-1/2 -translate-y-1/2 w-[4px] h-5 min-[1680px]:h-6 bg-[#064343] rounded-none pointer-events-none" />
            <h2 className="text-[17px] min-[1680px]:text-[20px] font-bold text-[#011010] leading-none tracking-[-0.025em]">
              {title}
            </h2>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={state.handleResetForm}
              className="h-[34px] min-[1680px]:h-[38px] px-4 min-[1680px]:px-5 min-w-[76px] min-[1680px]:min-w-[80px] bg-white border border-[#CDD5DF] text-[#525252] text-[12.5px] min-[1680px]:text-[13px] font-medium rounded-[8px] hover:bg-slate-50 transition-colors cursor-pointer flex items-center justify-center active:scale-[0.98]"
            >
              Đặt lại
            </button>

            <button
              type="button"
              onClick={state.handleOpenPaymentPopup}
              className="h-[34px] min-[1680px]:h-[38px] px-4 min-[1680px]:px-5 min-w-[92px] min-[1680px]:min-w-[100px] bg-[#064343] hover:bg-[#053737] text-white text-[12.5px] min-[1680px]:text-[13px] font-normal rounded-[8px] shadow-2xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.98]"
            >
              <FolderOpenIcon className="w-4 h-4 text-white" />
              <span>Đăng ký</span>
            </button>
          </div>
        </div>

        <div className="space-y-5 min-[1680px]:space-y-8">
          <MemberAndPackageSection
            activeMemberId={state.activeMemberId}
            member={state.member}
            memberCandidates={state.memberCandidates}
            isLoadingMembers={state.isLoadingMembers}
            memberComboboxOpen={state.memberComboboxOpen}
            setMemberComboboxOpen={state.setMemberComboboxOpen}
            memberSearch={state.memberSearch}
            setMemberSearch={state.setMemberSearch}
            onSelectMember={state.handleSelectMember}
            onClearMember={state.handleClearMember}
            onViewMemberProfile={() =>
              state.member && state.router.push(`${state.baseMembersPath}/${state.member.id}`)
            }
            selectedPackage={state.selectedPackage}
            filteredPackages={state.filteredPackages}
            isLoadingPackages={state.isLoadingPackages}
            packageComboboxOpen={state.packageComboboxOpen}
            setPackageComboboxOpen={state.setPackageComboboxOpen}
            packageSearch={state.packageSearch}
            setPackageSearch={state.setPackageSearch}
            onSelectPackage={state.handleSelectPackage}
            onClearPackage={state.handleClearPackage}
            duplicateActivePackage={state.duplicateActivePackage}
            isPt={state.isPt}
            durationDays={state.durationDays}
            startDate={state.startDate}
            todayDate={state.todayDate}
            todayStr={state.todayStr}
            isActivateNow={state.isActivateNow}
            calculatedEndDate={state.calculatedEndDate}
            bonusMonths={state.bonusMonths}
            setBonusMonths={state.setBonusMonths}
            bonusSessions={state.bonusSessions}
            setBonusSessions={state.setBonusSessions}
            onToggleActivateNow={(val) => {
              state.setIsActivateNow(val);
              if (val) {
                state.setStartDate(state.todayStr);
                state.setFieldErrors((prev) => ({ ...prev, startDate: undefined }));
              }
            }}
            onStartDateChange={(val) => {
              state.setStartDate(val);
              state.setIsActivateNow(val === state.todayStr);
              state.setFieldErrors((prev) => ({ ...prev, startDate: undefined }));
            }}
            onStartDateFocus={() => state.setFieldErrors((prev) => ({ ...prev, startDate: undefined }))}
            fieldErrors={state.fieldErrors}
          />

          <StaffAssignmentSection
            isPt={state.isPt}
            employeeList={state.employeeList}
            salesEmployeeId={state.salesEmployeeId}
            setSalesEmployeeId={state.setSalesEmployeeId}
            creatorEmployeeId={state.creatorEmployeeId}
            setCreatorEmployeeId={state.setCreatorEmployeeId}
            trainerList={state.trainerList}
            selectedTrainerId={state.selectedTrainerId}
            setSelectedTrainerId={state.setSelectedTrainerId}
            onClearTrainerError={() => state.setFieldErrors((prev) => ({ ...prev, trainer: undefined }))}
            trainerError={state.fieldErrors.trainer}
            creatorRequired={state.isDeskAccount}
            creatorError={state.fieldErrors.creator}
            onClearCreatorError={() => state.setFieldErrors((prev) => ({ ...prev, creator: undefined }))}
          />

          <PricingAndPromoSection
            selectedPackage={state.selectedPackage}
            hasPtDynamicPricing={state.hasPtDynamicPricing}
            selectedTrainer={state.selectedTrainer}
            basePrice={state.basePrice}
            finalTotalAmount={state.finalTotalAmount}
            discountAmount={state.discountAmount}
            setDiscountAmount={state.setDiscountAmount}
            promotionName={state.promotionName}
            setPromotionName={state.setPromotionName}
            promotionOptions={state.promotionOptions}
            setPromotionOptions={state.setPromotionOptions}
            applyVat={state.applyVat}
            setApplyVat={state.setApplyVat}
            vatPercent={state.vatPercent}
            setVatPercent={state.setVatPercent}
          />
        </div>
      </div>

      <RegisterPaymentModal
        isOpen={state.showPaymentModal}
        onClose={() => {
          if (state.pendingPayment) state.handleGatewayCancelled();
          state.setShowPaymentModal(false);
        }}
        paymentStep={state.paymentStep}
        setPaymentStep={state.setPaymentStep}
        electronicContract={state.electronicContract}
        isInitiatingSigning={state.isInitiatingSigning}
        isResendingSigningLink={state.isResendingSigningLink}
        onStartElectronicSigning={state.handleStartElectronicSigning}
        onResendElectronicSigningLink={state.handleResendElectronicSigningLink}
        onCloseDeferredSigning={state.handleCloseDeferredSigning}
        member={state.member}
        selectedPackage={state.selectedPackage}
        isPt={state.isPt}
        selectedTrainer={state.selectedTrainer}
        startDate={state.startDate}
        durationDays={state.durationDays}
        bonusMonths={state.bonusMonths}
        bonusSessions={state.bonusSessions}
        calculatedEndDate={state.calculatedEndDate}
        basePrice={state.basePrice}
        hasPtDynamicPricing={state.hasPtDynamicPricing}
        discountAmount={state.discountAmount}
        couponCode={state.couponCode}
        promotionName={state.promotionName}
        applyVat={state.applyVat}
        vatPercent={state.vatPercent}
        vatAmount={state.vatAmount}
        finalTotalAmount={state.finalTotalAmount}
        paymentMethod={state.paymentMethod}
        onPaymentMethodChange={(method) => {
          state.setPaymentMethod(method);
          state.setCashError(null);
        }}
        cashGiven={state.cashGiven}
        onCashGivenChange={(val) => {
          state.setCashGiven(val);
          state.setCashError(null);
        }}
        cashError={state.cashError}
        quickCashOptions={state.quickCashOptions}
        changeAmount={state.changeAmount}
        isSubmitting={state.isSubmitting}
        pendingPayment={state.pendingPayment}
        onSubmitPayment={state.handleSubmitPayment}
        onGatewayPaid={state.handleGatewayPaid}
        onGatewayCancelled={state.handleGatewayCancelled}
        onCloseDeferredPayment={state.handleCloseDeferredPayment}
        onQrReady={(qrUrl) =>
          state.broadcastPaymentPending(state.selectedPackage, 'VIETQR', '', state.pendingPayment, qrUrl)
        }
      />
    </div>
  );
}

export default RegisterMemberPackagePage;
