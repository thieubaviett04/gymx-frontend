'use client';

import React from 'react';
import type { ElectronicContractSnapshot } from '@/types/electronicContract';

interface ContractDocumentPreviewProps {
  snapshot: ElectronicContractSnapshot;
  isSigned?: boolean;
  signedAtUtc?: string | null;
  certificateSerialNumber?: string | null;
  partyBSignatureSlot?: React.ReactNode;
  footerActionSlot?: React.ReactNode;
}

const DEFAULT_LEGAL_BASES = [
  'Căn cứ Bộ luật Dân sự số 91/2015/QH13 ngày 24 tháng 11 năm 2015;',
  'Căn cứ Luật Giao dịch điện tử số 20/2023/QH15 ngày 22 tháng 06 năm 2023;',
  'Căn cứ Quy chế hoạt động, Nội quy vận hành và Chính sách Hội viên của Hệ thống GymX;',
  'Căn cứ nhu cầu và sự thỏa thuận tự nguyện của hai bên.',
];

const MONEY_TOKEN_REGEX = /(\d{1,3}(?:\.\d{3})+(?:\s?(?:VNĐ|VND|đ|₫)))/g;
const LEGACY_NUMBERED_PREFIX_REGEX = /^\d+\.\d+\.\s*/;
const SUB_CLAUSE_LETTERS = ['a', 'b', 'c', 'd', 'đ', 'e', 'g', 'h'];
const SERIF_FONT_STACK = '"Times New Roman", Times, Georgia, serif';

const PAPER_FONT_VARIABLES = {
  fontFamily: SERIF_FONT_STACK,
  '--font-family-h1': SERIF_FONT_STACK,
  '--font-family-h2': SERIF_FONT_STACK,
  '--font-family-h3': SERIF_FONT_STACK,
  '--font-family-h4': SERIF_FONT_STACK,
  '--font-family-p': SERIF_FONT_STACK,
  '--font-family-body': SERIF_FONT_STACK,
} as React.CSSProperties;

const SYSTEM_UI_FONT_VARIABLES = {
  fontFamily: 'var(--font-inter, "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif)',
  '--font-family-h1': "'Plus Jakarta Sans', 'Inter', sans-serif",
  '--font-family-h2': "'Plus Jakarta Sans', 'Inter', sans-serif",
  '--font-family-h3': "'Plus Jakarta Sans', 'Inter', sans-serif",
  '--font-family-h4': "'Plus Jakarta Sans', 'Inter', sans-serif",
  '--font-family-p': 'var(--font-inter, "Inter", sans-serif)',
  '--font-family-body': 'var(--font-inter, "Inter", sans-serif)',
  '--font-family-subtle': 'var(--font-inter, "Inter", sans-serif)',
  '--font-family-detail': 'var(--font-inter, "Inter", sans-serif)',
} as React.CSSProperties;

function parseDateParts(rawDate: string): { day: string; month: string; year: string } {
  const parts = rawDate.split('/');
  if (parts.length === 3) {
    return { day: parts[0], month: parts[1], year: parts[2] };
  }
  const now = new Date();
  return {
    day: String(now.getDate()).padStart(2, '0'),
    month: String(now.getMonth() + 1).padStart(2, '0'),
    year: String(now.getFullYear()),
  };
}

function normalizeSubClausePrefix(paragraph: string, index: number): string {
  if (/^[a-zđ]\)\s/i.test(paragraph)) {
    return paragraph;
  }

  if (LEGACY_NUMBERED_PREFIX_REGEX.test(paragraph)) {
    const letter = SUB_CLAUSE_LETTERS[index] || String.fromCharCode(97 + index);
    return paragraph.replace(LEGACY_NUMBERED_PREFIX_REGEX, `${letter}) `);
  }

  return paragraph;
}

function renderTextWithBoldMoney(text: string, keyPrefix: string): React.ReactNode {
  const segments = text.split(MONEY_TOKEN_REGEX);
  if (segments.length === 1) {
    return text;
  }

  return segments.map((segment, index) => {
    if (!segment) return null;
    if (index % 2 === 1) {
      return (
        <strong key={`${keyPrefix}-m-${index}`} className="font-bold text-black">
          {segment}
        </strong>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${index}`}>{segment}</React.Fragment>;
  });
}

function formatShortOrganizationName(rawName: string): string {
  if (!rawName || rawName.trim().length > 30) {
    return 'Công ty TNHH GymX';
  }
  return rawName.trim();
}

function renderClauseParagraph(rawParagraph: string, index: number, key: string) {
  const paragraph = normalizeSubClausePrefix(rawParagraph, index);
  return (
    <p
      key={key}
      className="pl-4 sm:pl-6 text-[15.5px] text-[#111111] leading-[1.72] text-justify"
    >
      {renderTextWithBoldMoney(paragraph, key)}
    </p>
  );
}

function ContractFieldRow({
  label,
  value,
  boldValue = false,
}: {
  label: string;
  value?: string | null;
  boldValue?: boolean;
}) {
  if (!value || !value.trim()) {
    return null;
  }

  return (
    <div className="flex items-baseline gap-1.5 min-w-0 text-[14.5px] leading-[1.65]">
      <span className="w-[92px] shrink-0 text-[#374151]">{label}</span>
      <span className="shrink-0 text-[#374151]">:</span>
      <span className={`min-w-0 flex-1 break-words text-[#111111] ${boldValue ? 'font-bold text-black' : ''}`}>
        {value}
      </span>
    </div>
  );
}

export function ContractDocumentPreview({
  snapshot,
  isSigned = false,
  signedAtUtc,
  certificateSerialNumber,
  partyBSignatureSlot,
  footerActionSlot,
}: ContractDocumentPreviewProps) {
  const { day, month, year } = parseDateParts(snapshot.contractDate);
  const legalBases =
    snapshot.legalBases && snapshot.legalBases.length > 0
      ? snapshot.legalBases
      : DEFAULT_LEGAL_BASES;

  const formattedSignedTime = signedAtUtc
    ? new Date(signedAtUtc).toLocaleString('vi-VN')
    : null;

  return (
    <article
      className="bg-white border border-[#D4D4D8] shadow-[0_1px_16px_rgba(0,0,0,0.06)] text-[#111111]"
      style={PAPER_FONT_VARIABLES}
    >
      <div className="px-6 py-9 sm:px-16 sm:py-14 space-y-5">
        <header className="text-center space-y-1">
          <p className="text-[14.5px] sm:text-[15.5px] font-bold tracking-[0.02em] uppercase text-black leading-snug">
            CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
          </p>
          <p className="text-[14.5px] sm:text-[15.5px] font-bold text-black leading-snug">
            Độc lập – Tự do – Hạnh phúc
          </p>
          <div className="w-40 h-[1px] bg-black mx-auto my-2" />
          <h1 className="pt-4 text-[18px] sm:text-[21px] font-bold uppercase text-black leading-snug tracking-normal">
            HỢP ĐỒNG HỘI VIÊN PHÒNG TẬP GYMX
          </h1>
          <p className="text-[14.5px] italic text-[#222222] pt-0.5">
            Số: {snapshot.contractNumber}
          </p>
        </header>

        <ul className="space-y-1 pl-4 sm:pl-7 text-[14.5px] italic text-[#1F2937] leading-[1.65]">
          {legalBases.map((basis) => (
            <li key={basis}>- {basis}</li>
          ))}
        </ul>

        <p className="text-[15.5px] leading-[1.72] pt-1">
          Hôm nay, ngày <strong>{day}</strong> tháng <strong>{month}</strong> năm{' '}
          <strong>{year}</strong>, tại Cơ sở Hệ thống phòng tập GymX, hai bên tham gia ký kết gồm:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-0 border-y border-[#E5E7EB] py-4">
          <section className="flex flex-col justify-between md:border-r md:border-[#E5E7EB] md:pr-8">
            <div className="space-y-1.5">
              <h2 className="text-[15px] font-bold uppercase text-black tracking-normal pb-1">
                BÊN A: ĐƠN VỊ CUNG CẤP DỊCH VỤ
              </h2>
              <div className="space-y-1">
                <ContractFieldRow
                  label="Đơn vị"
                  value={formatShortOrganizationName(snapshot.organizationName)}
                  boldValue
                />
                <ContractFieldRow label="Đại diện" value={snapshot.representativeName} />
                <ContractFieldRow label="Mã số thuế" value={snapshot.organizationTaxCode || '0109886688'} />
                <ContractFieldRow label="Điện thoại" value={snapshot.organizationHotline} />
                <ContractFieldRow label="Email" value={snapshot.organizationEmail} />
                <ContractFieldRow label="Địa chỉ" value={snapshot.organizationAddress} />
              </div>
            </div>
            <p className="text-[13.5px] italic text-[#4B5563] pt-2">(Sau đây gọi tắt là Bên A)</p>
          </section>

          <section className="flex flex-col justify-between md:pl-12">
            <div className="space-y-1.5">
              <h2 className="text-[15px] font-bold uppercase text-black tracking-normal pb-1">
                BÊN B: HỘI VIÊN ĐĂNG KÝ
              </h2>
              <div className="space-y-1">
                <ContractFieldRow label="Họ và tên" value={snapshot.memberFullName} boldValue />
                <ContractFieldRow label="Mã hội viên" value={snapshot.memberCode} />
                <ContractFieldRow label="Gói dịch vụ" value={snapshot.packageName} />
                <ContractFieldRow label="Điện thoại" value={snapshot.memberPhone} />
                <ContractFieldRow label="Email" value={snapshot.memberEmail} />
                <ContractFieldRow label="CCCD/CMND" value={snapshot.memberNationalId} />
                <ContractFieldRow label="Địa chỉ" value={snapshot.memberAddress} />
                <ContractFieldRow label="Sức khỏe" value={snapshot.memberHealthNote || 'Bình thường'} />
              </div>
            </div>
            <p className="text-[13.5px] italic text-[#4B5563] pt-2">(Sau đây gọi tắt là Bên B)</p>
          </section>
        </div>

        <p className="text-[15.5px] leading-[1.72] text-justify pt-1">
          Hai Bên thống nhất giao kết Hợp đồng Hội viên phòng tập GymX với các điều khoản cụ thể sau:
        </p>

        <div className="space-y-4 pt-1">
          {snapshot.clauses.map((clause) => {
            const paragraphs = clause.content.split('\n').filter((line) => line.trim().length > 0);
            return (
              <section key={clause.heading} className="space-y-1.5">
                <h3 className="text-[15.5px] font-bold uppercase text-black tracking-normal">
                  {clause.heading}
                </h3>
                <div className="space-y-1.5">
                  {paragraphs.map((paragraph, index) =>
                    renderClauseParagraph(paragraph.trim(), index, `${clause.heading}-${index}`)
                  )}
                </div>
              </section>
            );
          })}

          {snapshot.additionalTerms && (
            <section className="space-y-1.5 pt-2">
              <h3 className="text-[15.5px] font-bold uppercase text-black tracking-normal">
                ĐIỀU KHOẢN BỔ SUNG THỎA THUẬN RIÊNG
              </h3>
              <p className="pl-4 sm:pl-6 text-[15.5px] leading-[1.72] whitespace-pre-wrap text-justify">
                {renderTextWithBoldMoney(snapshot.additionalTerms, 'additional-terms')}
              </p>
            </section>
          )}
        </div>

        <section className="pt-10 grid grid-cols-1 sm:grid-cols-2 gap-12 sm:gap-10 items-start">
          <div className="text-center space-y-1">
            <p className="text-[15.5px] font-bold uppercase text-black">ĐẠI DIỆN BÊN A</p>
            <p className="text-[14px] italic text-[#333333]">(Ký số và đóng dấu)</p>

            <div className="min-h-[116px] flex items-center justify-center py-2">
              {isSigned ? (
                <div
                  className="relative mx-auto w-full max-w-[270px] border-[1.5px] border-[#DC2626] rounded-[4px] bg-white px-4 py-3 text-center overflow-hidden select-none font-sans"
                  style={SYSTEM_UI_FONT_VARIABLES}
                >
                  <svg
                    viewBox="0 0 100 100"
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[92px] h-[92px] text-[#DC2626]/12"
                  >
                    <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="2.4" />
                    <circle cx="50" cy="50" r="41" fill="none" stroke="currentColor" strokeWidth="0.9" />
                    <circle cx="50" cy="50" r="26" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 2" />
                    <text
                      x="50"
                      y="47"
                      textAnchor="middle"
                      fill="currentColor"
                      fontSize="11.5"
                      fontWeight="700"
                      letterSpacing="1.5"
                    >
                      GYMX
                    </text>
                    <text
                      x="50"
                      y="60"
                      textAnchor="middle"
                      fill="currentColor"
                      fontSize="6.5"
                      fontWeight="600"
                      letterSpacing="0.6"
                    >
                      {snapshot.organizationTaxCode || '0109886688'}
                    </text>
                  </svg>

                  <div className="relative space-y-1">
                    <div className="inline-flex items-center justify-center gap-1.5">
                      <svg
                        viewBox="0 0 16 16"
                        className="w-3.5 h-3.5 shrink-0 text-[#16A34A]"
                        fill="none"
                        aria-hidden="true"
                      >
                        <circle cx="8" cy="8" r="7" fill="currentColor" />
                        <path
                          d="M5 8.2L7 10.2L11.2 5.8"
                          stroke="#FFFFFF"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      <span className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#B91C1C]">
                        Chữ ký số hợp lệ
                      </span>
                    </div>

                    <p className="text-[12px] font-bold uppercase text-[#991B1B] leading-snug">
                      Ký bởi: {formatShortOrganizationName(snapshot.organizationName)}
                    </p>
                    {formattedSignedTime && (
                      <p className="text-[11px] text-[#374151] leading-snug">
                        Ngày ký: {formattedSignedTime}
                      </p>
                    )}
                    {certificateSerialNumber && (
                      <p className="text-[10px] text-[#6B7280] font-mono leading-snug truncate">
                        Serial: {certificateSerialNumber}
                      </p>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-[13px] italic text-[#9CA3AF]">
                  (Chữ ký số Bên A được đóng khi Bên B hoàn tất ký)
                </p>
              )}
            </div>

            {isSigned && (
              <p className="text-[15.5px] font-bold text-black">{snapshot.representativeName}</p>
            )}
          </div>

          <div className="text-center space-y-1">
            <p className="text-[15.5px] font-bold uppercase text-black">ĐẠI DIỆN BÊN B</p>
            <p className="text-[14px] italic text-[#333333]">(Ký và ghi rõ họ tên)</p>

            <div className="mx-auto max-w-[280px] py-2">
              {partyBSignatureSlot}
            </div>

            {isSigned && (
              <p className="text-[15.5px] font-bold text-black">{snapshot.memberFullName}</p>
            )}
            {formattedSignedTime && (
              <p className="text-[12.5px] italic text-[#4B5563]">
                Đã xác thực OTP lúc {formattedSignedTime}
              </p>
            )}
          </div>
        </section>

        {footerActionSlot && (
          <div className="pt-6 font-sans" style={SYSTEM_UI_FONT_VARIABLES}>
            {footerActionSlot}
          </div>
        )}
      </div>
    </article>
  );
}
