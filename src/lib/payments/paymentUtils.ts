import QRCode from 'qrcode';

function getHubBaseOrigin(): string {
  const rawBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5113/api';
  return rawBase
    .replace(/\/+$/, '')
    .replace(/\/v1$/, '')
    .replace(/\/api$/, '');
}

export function getPaymentHubUrl(): string {
  return `${getHubBaseOrigin()}/hubs/payment`;
}

export function getNotificationHubUrl(): string {
  return `${getHubBaseOrigin()}/hubs/notifications`;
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

const handledPopupOrders = new Set<number>();

export function markOrderHandledInPopup(orderCode?: number | string | null): void {
  const numeric = Number(orderCode);
  if (!Number.isFinite(numeric) || numeric <= 0) return;
  handledPopupOrders.add(numeric);
  setTimeout(() => {
    handledPopupOrders.delete(numeric);
  }, 30_000);
}

export function consumeOrderHandledInPopup(orderCode?: number | string | null): boolean {
  const numeric = Number(orderCode);
  if (!Number.isFinite(numeric) || numeric <= 0) return false;
  if (!handledPopupOrders.has(numeric)) return false;
  handledPopupOrders.delete(numeric);
  return true;
}

export function showFlashToast(
  type: 'success' | 'error',
  message: string,
  persist = false
): void {
  if (typeof window === 'undefined' || !message) return;
  if (persist) {
    try {
      sessionStorage.setItem('gymx_flash_toast', JSON.stringify({ type, message }));
    } catch {
      // Ignore storage errors
    }
  }
  window.dispatchEvent(
    new CustomEvent('gymx:flash-toast', {
      detail: { type, message },
    })
  );
}
