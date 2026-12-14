'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import {
  AlertCircle,
  Download,
  Loader2,
} from 'lucide-react';
import { Alert, Button, Checkbox, Input, PopPaperPlaneIcon } from '@/components/ui';
import { electronicContractService } from '@/lib/api';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type {
  PublicContractSigningData,
  SignElectronicContractResult,
} from '@/types/electronicContract';
import { ContractDocumentPreview } from './ContractDocumentPreview';
import { SignaturePadCanvas } from './SignaturePadCanvas';

interface PublicContractSigningViewProps {
  token: string;
}

function triggerBlobDownload(blob: Blob, fileName: string) {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(objectUrl);
}

export function PublicContractSigningView({ token }: PublicContractSigningViewProps) {
  const [contractData, setContractData] = useState<PublicContractSigningData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpRequestedEmail, setOtpRequestedEmail] = useState<string | null>(null);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [isRequestingOtp, setIsRequestingOtp] = useState(false);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);

  const [isSigning, setIsSigning] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionInfo, setActionInfo] = useState<string | null>(null);
  const [signedResult, setSignedResult] = useState<SignElectronicContractResult | null>(null);

  useEffect(() => {
    let isCancelled = false;
    const loadContract = async () => {
      setIsLoading(true);
      setLoadError(null);
      try {
        const response = await electronicContractService.getPublicContractByToken(token);
        if (!isCancelled) {
          setContractData(response.data ?? null);
        }
      } catch (error) {
        if (!isCancelled) {
          setLoadError(getErrorMessage(error) || 'Liên kết ký hợp đồng không hợp lệ hoặc đã hết hạn.');
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadContract();
    return () => {
      isCancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = setInterval(() => {
      setOtpCooldown((previous) => (previous <= 1 ? 0 : previous - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpCooldown]);

  const handleRequestOtp = async () => {
    setActionError(null);
    setActionInfo(null);
    setIsRequestingOtp(true);
    try {
      const response = await electronicContractService.requestContractOtp(token);
      const data = response.data;
      setOtpRequestedEmail(data.maskedEmail);
      setOtpCooldown(data.cooldownSeconds || 60);
      setActionInfo(`Đã gửi mã OTP 6 chữ số tới ${data.maskedEmail}. Vui lòng kiểm tra hộp thư.`);
    } catch (error) {
      setActionError(getErrorMessage(error) || 'Không thể gửi mã OTP. Vui lòng thử lại.');
    } finally {
      setIsRequestingOtp(false);
    }
  };

  const handleSubmitSignature = async () => {
    setActionError(null);
    setActionInfo(null);

    if (!acceptedTerms) {
      setActionError('Vui lòng xác nhận đồng ý với toàn bộ nội dung hợp đồng.');
      return;
    }

    if (otpCode.trim().length !== 6) {
      setActionError('Vui lòng nhập đầy đủ 6 chữ số mã OTP đã gửi về Email.');
      return;
    }

    if (!signatureDataUrl) {
      setActionError('Vui lòng ký tay vào ô chữ ký của Bên B trên văn bản hợp đồng.');
      return;
    }

    setIsSigning(true);
    try {
      const response = await electronicContractService.signContract(token, {
        otpCode: otpCode.trim(),
        signatureImageBase64: signatureDataUrl,
        acceptedTerms,
      });
      setSignedResult(response.data);
      setContractData((previous) =>
        previous
          ? {
              ...previous,
              status: 'SIGNED',
              isSigned: true,
              signedAtUtc: response.data.signedAtUtc,
              documentHashSha256: response.data.documentHashSha256,
              certificateSubject: response.data.certificateSubject,
              certificateSerialNumber: response.data.certificateSerialNumber,
              verifyUrl: response.data.verifyUrl,
            }
          : previous
      );
    } catch (error) {
      setActionError(getErrorMessage(error) || 'Không thể hoàn tất ký hợp đồng. Vui lòng kiểm tra mã OTP và thử lại.');
    } finally {
      setIsSigning(false);
    }
  };

  const handleDownloadPdf = async () => {
    setIsDownloadingPdf(true);
    setActionError(null);
    try {
      const blob = await electronicContractService.downloadPublicSignedPdf(token);
      const fileName = `HopDong_${contractData?.contractNumber || 'GymX'}.pdf`;
      triggerBlobDownload(blob, fileName);
    } catch (error) {
      setActionError(getErrorMessage(error) || 'Không thể tải tệp PDF hợp đồng lúc này.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#ECEFF3] flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-[#475569]">
          <Loader2 className="w-7 h-7 animate-spin text-[#064343]" />
          <p className="text-sm">Đang tải văn bản hợp đồng...</p>
        </div>
      </div>
    );
  }

  if (loadError || !contractData) {
    return (
      <div className="min-h-screen bg-[#ECEFF3] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#D4D4D8] p-6 text-center space-y-2.5 shadow-sm">
          <AlertCircle className="w-8 h-8 text-[#B91C1C] mx-auto" />
          <h1 className="text-base font-bold text-[#111827]">Không thể mở liên kết ký</h1>
          <p className="text-sm text-[#4B5563]">{loadError || 'Liên kết không tồn tại hoặc đã bị thay thế.'}</p>
        </div>
      </div>
    );
  }

  const isCompleted = contractData.isSigned || Boolean(signedResult);
  const finalSerial = signedResult?.certificateSerialNumber || contractData.certificateSerialNumber;
  const finalSignedAt = signedResult?.signedAtUtc || contractData.signedAtUtc;

  const partyBSignatureSlot = isCompleted ? (
    <div className="py-2 flex flex-col items-center justify-center min-h-[110px]">
      {signatureDataUrl ? (
        <Image
          src={signatureDataUrl}
          alt="Chữ ký hội viên"
          width={240}
          height={104}
          unoptimized
          className="max-h-[104px] max-w-[240px] w-auto h-auto object-contain"
        />
      ) : (
        <p className="text-[13px] italic text-[#064343] font-sans">
          Đã ký tay điện tử &amp; lưu vào bản PDF gốc
        </p>
      )}
    </div>
  ) : contractData.isExpired ? (
    <div className="py-6 border border-dashed border-[#D1D5DB] text-xs italic text-[#9CA3AF] font-sans">
      Liên kết ký đã hết hạn
    </div>
  ) : (
    <SignaturePadCanvas onChange={setSignatureDataUrl} disabled={isSigning} />
  );

  const footerActionSlot = isCompleted ? null : contractData.isExpired ? (
    <Alert variant="warning" size="sm" isDismissible={false}>
      Liên kết ký hợp đồng này đã hết hạn. Vui lòng yêu cầu quầy lễ tân GymX gửi lại liên kết mới.
    </Alert>
  ) : (
    <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 sm:p-5 space-y-4 font-sans">
      {actionError && (
        <Alert variant="error" size="sm" onClose={() => setActionError(null)}>
          {actionError}
        </Alert>
      )}

      {actionInfo && (
        <Alert variant="success" size="sm" onClose={() => setActionInfo(null)}>
          {actionInfo}
        </Alert>
      )}

      <Checkbox
        checked={acceptedTerms}
        onCheckedChange={setAcceptedTerms}
        className="items-start [&>div]:mt-0.5"
        label={
          <span className="text-sm font-normal text-[#1F2937] leading-5">
            Tôi đã đọc, kiểm tra chính xác thông tin và đồng ý ký kết Hợp đồng điện tử số{' '}
            <strong className="font-semibold text-[#111827]">{contractData.contractNumber}</strong>.
          </span>
        }
      />

      <div className="pt-3.5 border-t border-[#E5E7EB] flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1.5">
          <p className="text-[13px] font-normal text-[#525252] leading-5">
            Mã xác thực OTP gửi về{' '}
            <span className="text-[#111827]">
              {otpRequestedEmail || contractData.maskedMemberEmail}
            </span>
          </p>
          <div className="flex items-center gap-2">
            <Input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="Nhập mã OTP 6 số"
              value={otpCode}
              onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
              containerClassName="flex-1 sm:w-[172px] sm:flex-none"
              className={`h-10 bg-white font-sans text-sm font-normal ${
                otpCode.length > 0 ? 'font-mono tracking-[0.26em] text-center font-medium' : ''
              }`}
            />
            <Button
              type="button"
              variant="outline"
              size="default"
              disabled={isRequestingOtp || otpCooldown > 0}
              isLoading={isRequestingOtp}
              leftIcon={!isRequestingOtp ? <PopPaperPlaneIcon size={16} className="text-secondary" /> : undefined}
              onClick={handleRequestOtp}
              className="!text-sm !font-normal shadow-none border border-[#D1D5DB] bg-white"
            >
              {otpCooldown > 0 ? `Gửi lại (${otpCooldown}s)` : 'Gửi OTP'}
            </Button>
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="default"
          disabled={isSigning || !acceptedTerms || otpCode.trim().length !== 6 || !signatureDataUrl}
          isLoading={isSigning}
          onClick={handleSubmitSignature}
          className="w-full sm:w-auto px-6 !text-sm !font-normal !text-white shadow-none"
        >
          {isSigning ? 'Đang ký số...' : 'Xác nhận & Ký'}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#ECEFF3] py-6 sm:py-10 px-3 sm:px-6">
      <div className="max-w-[840px] mx-auto space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5563] px-1">
          <span>
            Văn bản Hợp đồng điện tử · <strong className="text-[#111827]">{contractData.contractNumber}</strong>
          </span>
          {isCompleted && (
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              className="inline-flex items-center gap-1.5 font-medium text-[#064343] hover:underline cursor-pointer"
            >
              {isDownloadingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              Tải PDF đã ký số
            </button>
          )}
        </div>

        {contractData.snapshot && (
          <ContractDocumentPreview
            snapshot={contractData.snapshot}
            isSigned={isCompleted}
            signedAtUtc={finalSignedAt}
            certificateSerialNumber={finalSerial}
            partyBSignatureSlot={partyBSignatureSlot}
            footerActionSlot={footerActionSlot}
          />
        )}
      </div>
    </div>
  );
}
