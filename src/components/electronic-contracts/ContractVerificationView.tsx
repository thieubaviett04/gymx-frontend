'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { electronicContractService } from '@/lib/api';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type { ContractVerificationResult } from '@/types/electronicContract';

interface ContractVerificationViewProps {
  initialContractCode?: string;
}

export function ContractVerificationView({ initialContractCode = '' }: ContractVerificationViewProps) {
  const [activeMode, setActiveMode] = useState<'pdf' | 'code'>(initialContractCode ? 'code' : 'pdf');
  const [contractCode, setContractCode] = useState(initialContractCode);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isVerifying, setIsVerifying] = useState(Boolean(initialContractCode));
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<ContractVerificationResult | null>(null);

  const verifyByCode = useCallback(async (codeToVerify: string) => {
    const trimmed = codeToVerify.trim();
    if (!trimmed) {
      setErrorMessage('Vui lòng nhập số hợp đồng cần tra cứu.');
      return;
    }
    setIsVerifying(true);
    setErrorMessage(null);
    try {
      const response = await electronicContractService.verifyByContractNumber(trimmed);
      setResult(response.data);
    } catch (error) {
      setErrorMessage(getErrorMessage(error) || 'Không thể tra cứu thông tin hợp đồng.');
      setResult(null);
    } finally {
      setIsVerifying(false);
    }
  }, []);

  useEffect(() => {
    const trimmedInitial = initialContractCode.trim();
    if (!trimmedInitial) return;
    let isCancelled = false;
    electronicContractService
      .verifyByContractNumber(trimmedInitial)
      .then((response) => {
        if (!isCancelled) {
          setResult(response.data);
          setErrorMessage(null);
        }
      })
      .catch((error) => {
        if (!isCancelled) {
          setErrorMessage(getErrorMessage(error) || 'Không thể tra cứu thông tin hợp đồng.');
          setResult(null);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsVerifying(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [initialContractCode]);

  const handleVerifyPdf = async () => {
    if (!selectedFile) {
      setErrorMessage('Vui lòng chọn tệp PDF hợp đồng đã ký để kiểm tra.');
      return;
    }
    setIsVerifying(true);
    setErrorMessage(null);
    try {
      const response = await electronicContractService.verifyUploadedPdf(selectedFile);
      setResult(response.data);
    } catch (error) {
      setErrorMessage(getErrorMessage(error) || 'Không thể xác thực tệp PDF.');
      setResult(null);
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F1F5F9] py-8 px-3 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-[#064343] text-white rounded-2xl p-6 sm:p-8 shadow-sm space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-emerald-200 text-xs font-semibold">
            <ShieldCheck className="w-4 h-4" />
            GYMX E-CONTRACT INTEGRITY VERIFIER
          </div>
          <h1 className="text-xl sm:text-2xl font-bold">
            Xác thực Chữ ký số X.509 &amp; Toàn vẹn Hợp đồng
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed">
            Tải lên tệp PDF hợp đồng nhận từ Email hoặc tra cứu theo mã hợp đồng để kiểm tra chữ ký mật mã
            PAdES/PKCS#7 và đối chiếu mã băm SHA-256 từng byte với bản gốc trên máy chủ GymX.
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F1F5F9]">
            <button
              type="button"
              onClick={() => {
                setActiveMode('pdf');
                setErrorMessage(null);
              }}
              className={`h-10 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${
                activeMode === 'pdf'
                  ? 'bg-white text-[#064343] shadow-sm'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Upload className="w-4 h-4" />
              Kiểm tra tệp PDF
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveMode('code');
                setErrorMessage(null);
              }}
              className={`h-10 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${
                activeMode === 'code'
                  ? 'bg-white text-[#064343] shadow-sm'
                  : 'text-[#64748B] hover:text-[#0F172A]'
              }`}
            >
              <Search className="w-4 h-4" />
              Tra cứu mã hợp đồng
            </button>
          </div>

          {activeMode === 'pdf' ? (
            <div className="space-y-4">
              <label className="block border-2 border-dashed border-[#CBD5E1] hover:border-[#064343] rounded-xl p-6 text-center cursor-pointer bg-[#F8FAFC] transition-colors">
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0] || null;
                    setSelectedFile(file);
                    setErrorMessage(null);
                  }}
                />
                <FileCheck2 className="w-9 h-9 text-[#064343] mx-auto mb-2" />
                {selectedFile ? (
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#0F172A]">{selectedFile.name}</p>
                    <p className="text-xs text-[#64748B]">
                      {(selectedFile.size / 1024).toFixed(1)} KB — Bấm để chọn tệp khác
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#0F172A]">
                      Chọn tệp PDF hợp đồng điện tử cần xác thực
                    </p>
                    <p className="text-xs text-[#64748B]">
                      Hệ thống sẽ kiểm tra chữ ký số X.509 nhúng trong PDF và so khớp SHA-256 (tối đa 15MB)
                    </p>
                  </div>
                )}
              </label>

              <Button
                type="button"
                disabled={isVerifying || !selectedFile}
                onClick={handleVerifyPdf}
                className="w-full h-11 bg-[#064343] hover:bg-[#053535] text-white font-semibold gap-2"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Đang giải mã &amp; kiểm tra chữ ký số...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    Xác thực toàn vẹn PDF ngay
                  </>
                )}
              </Button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-3">
              <Input
                value={contractCode}
                onChange={(event) => setContractCode(event.target.value)}
                placeholder="Nhập số hợp đồng (ví dụ: HD-20261214-0001)"
                className="h-11 flex-1"
              />
              <Button
                type="button"
                disabled={isVerifying || !contractCode.trim()}
                onClick={() => verifyByCode(contractCode)}
                className="h-11 px-6 bg-[#064343] hover:bg-[#053535] text-white font-semibold gap-2"
              >
                {isVerifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                Tra cứu
              </Button>
            </div>
          )}

          {errorMessage && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {result && (
          <div
            className={`rounded-2xl border p-5 sm:p-6 shadow-sm space-y-4 ${
              result.isValid
                ? 'bg-emerald-50 border-emerald-300'
                : 'bg-red-50 border-red-300'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-white ${
                  result.isValid ? 'bg-emerald-600' : 'bg-red-600'
                }`}
              >
                {result.isValid ? <CheckCircle2 className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
              </div>
              <div className="space-y-1">
                <h2
                  className={`text-base sm:text-lg font-bold ${
                    result.isValid ? 'text-emerald-950' : 'text-red-950'
                  }`}
                >
                  {result.isValid ? 'HỢP ĐỒNG HỢP LỆ & NGUYÊN VẸN 100%' : 'CẢNH BÁO: KHÔNG ĐẠT XÁC THỰC TOÀN VẸN'}
                </h2>
                <p className={`text-xs sm:text-sm ${result.isValid ? 'text-emerald-800' : 'text-red-800'}`}>
                  {result.message}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-white/90 border border-[#E2E8F0] p-3 flex items-center justify-between">
                <span className="text-[#475569]">Chứa chữ ký số X.509</span>
                <span className={result.hasDigitalSignature ? 'font-bold text-emerald-700' : 'font-bold text-red-600'}>
                  {result.hasDigitalSignature ? 'Có' : 'Không'}
                </span>
              </div>
              <div className="rounded-xl bg-white/90 border border-[#E2E8F0] p-3 flex items-center justify-between">
                <span className="text-[#475569]">Toàn vẹn mật mã PDF</span>
                <span className={result.isCryptographicallyValid ? 'font-bold text-emerald-700' : 'font-bold text-red-600'}>
                  {result.isCryptographicallyValid ? 'Hợp lệ' : 'Bị thay đổi / Lỗi'}
                </span>
              </div>
              <div className="rounded-xl bg-white/90 border border-[#E2E8F0] p-3 flex items-center justify-between">
                <span className="text-[#475569]">Chứng thư số GymX</span>
                <span className={result.matchesConfiguredCertificate ? 'font-bold text-emerald-700' : 'font-bold text-red-600'}>
                  {result.matchesConfiguredCertificate ? 'Khớp chứng thư' : 'Không khớp'}
                </span>
              </div>
              <div className="rounded-xl bg-white/90 border border-[#E2E8F0] p-3 flex items-center justify-between">
                <span className="text-[#475569]">Đối chiếu bản gốc DB</span>
                <span className={result.matchesDatabaseRecord ? 'font-bold text-emerald-700' : 'font-bold text-red-600'}>
                  {result.matchesDatabaseRecord ? 'Khớp 100%' : 'Không khớp'}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-white/95 border border-[#E2E8F0] p-4 space-y-2 text-xs text-[#334155]">
              {result.documentType && (
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="text-[#64748B]">Loại văn bản:</span>
                  <span className="font-semibold text-[#0F172A]">
                    {result.documentType === 'RENEWAL'
                      ? 'Phụ lục gia hạn hợp đồng'
                      : result.documentType === 'TRANSFER'
                        ? 'Biên bản chuyển nhượng hợp đồng (3 bên)'
                        : 'Hợp đồng hội viên điện tử'}
                  </span>
                </div>
              )}
              {result.contractNumber && (
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="text-[#64748B]">Số văn bản:</span>
                  <span className="font-semibold text-[#0F172A]">{result.contractNumber}</span>
                </div>
              )}
              {result.memberFullName && (
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="text-[#64748B]">
                    {result.documentType === 'TRANSFER' ? 'Bên chuyển nhượng:' : 'Hội viên:'}
                  </span>
                  <span className="font-semibold text-[#0F172A]">{result.memberFullName}</span>
                </div>
              )}
              {result.secondaryMemberFullName && (
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="text-[#64748B]">Bên nhận chuyển nhượng:</span>
                  <span className="font-semibold text-[#0F172A]">{result.secondaryMemberFullName}</span>
                </div>
              )}
              {result.packageName && (
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="text-[#64748B]">Gói dịch vụ:</span>
                  <span className="font-semibold text-[#0F172A]">{result.packageName}</span>
                </div>
              )}
              {result.signedAtUtc && (
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="text-[#64748B]">Thời điểm ký số:</span>
                  <span className="font-semibold text-[#0F172A]">
                    {new Date(result.signedAtUtc).toLocaleString('vi-VN')}
                  </span>
                </div>
              )}
              {result.certificateSubject && (
                <div className="space-y-0.5 pt-1 border-t border-[#F1F5F9]">
                  <span className="text-[#64748B] block">Chủ thể chứng thư X.509:</span>
                  <span className="font-mono text-[11px] text-[#0F172A] break-all">{result.certificateSubject}</span>
                </div>
              )}
              {result.computedHashSha256 && (
                <div className="space-y-0.5 pt-1 border-t border-[#F1F5F9]">
                  <span className="text-[#64748B] block">SHA-256 tính từ tệp PDF:</span>
                  <span className="font-mono text-[11px] text-[#0F172A] break-all">{result.computedHashSha256}</span>
                </div>
              )}
              {result.storedHashSha256 && (
                <div className="space-y-0.5 pt-1 border-t border-[#F1F5F9]">
                  <span className="text-[#64748B] block">SHA-256 lưu trên hệ thống GymX:</span>
                  <span className="font-mono text-[11px] text-[#0F172A] break-all">{result.storedHashSha256}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
