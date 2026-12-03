import QRCode from 'qrcode';
import type { PaymentGatewayInfo } from '@/types/payment';

export function getPaymentHubUrl(): string {
  const rawBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5113/api';
  const origin = rawBase
    .replace(/\/+$/, '')
    .replace(/\/v1$/, '')
    .replace(/\/api$/, '');
  return `${origin}/hubs/payment`;
}

export async function generateQrDataUrl(text: string): Promise<string> {
  if (!text) return '';
  try {
    return await QRCode.toDataURL(text, {
      width: 400,
      margin: 1,
      errorCorrectionLevel: 'H',
      color: {
        dark: '#011010',
        light: '#FFFFFF',
      },
    });
  } catch {
    return '';
  }
}

export function formatPaymentMethodLabel(method?: string | null): string {
  switch ((method || '').toUpperCase()) {
    case 'CASH':
      return 'Tiền mặt';
    case 'VIETQR':
    case 'ONLINE_GATEWAY':
    case 'PAYOS':
    case 'QR':
    case 'QR_CODE':
    case 'BANK_TRANSFER':
    case 'TRANSFER':
      return 'Chuyển khoản VietQR';
    default:
      return method || '—';
  }
}
