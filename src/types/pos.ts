import type { PaymentGatewayInfo } from './payment';

export type PosCustomerType = 'GUEST' | 'MEMBER';
export type DayTicketStatus = 'PENDING_PAYMENT' | 'ACTIVE' | 'USED' | 'CANCELLED' | 'EXPIRED';

export interface PosCatalogItem {
  id: string;
  code: string;
  name: string;
  price: number;
  category: string;
  icon: string;
  description: string;
}

export interface PosCatalogCategory {
  category: string;
  name: string;
  items: PosCatalogItem[];
}

export interface PosCatalogResponse {
  categories: PosCatalogCategory[];
  items: PosCatalogItem[];
}

export interface PosCheckoutItemRequest {
  itemCode: string;
  itemName: string;
  category: string;
  quantity: number;
  unitPrice: number;
}

export interface PosCheckoutRequest {
  items?: PosCheckoutItemRequest[];
  customerType: PosCustomerType;
  memberId?: string | null;
  guestName?: string | null;
  guestPhone?: string | null;
  ticketTypeCode: string;
  ticketDate?: string;
  quantity: number;
  isGrouped: boolean;
  applyVat: boolean;
  vatPercent: number;
  priceIncludesVat: boolean;
  paymentMethod: 'CASH' | 'VIETQR';
  note?: string | null;
  salesEmployeeId?: string | null;
}

export interface DayTicket {
  id: string;
  ticketCode: string;
  customerType: PosCustomerType;
  memberId?: string | null;
  memberCode?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  customerEmail?: string | null;
  guestName?: string | null;
  guestPhone?: string | null;
  ticketTypeCode: string;
  ticketTypeName: string;
  quantity: number;
  isGrouped: boolean;
  unitPrice: number;
  applyVat: boolean;
  vatPercent: number;
  vatAmount: number;
  priceIncludesVat: boolean;
  priceAtPurchase: number;
  paymentMethod: string;
  invoiceId?: string | null;
  invoiceNumber?: string | null;
  invoiceStatus?: string | null;
  ticketDate: string;
  status: DayTicketStatus | string;
  usedAt?: string | null;
  soldByName?: string | null;
  soldBy?: string;
  createdDate: string;
  cancelledAt?: string | null;
  cancelReason?: string | null;
  cancelledByName?: string | null;
  note?: string | null;
}

export interface PosCheckoutResponse {
  invoiceId: string;
  invoiceNumber: string;
  invoiceStatus: string;
  subtotal: number;
  vatAmount: number;
  totalAmount: number;
  paymentMethod: string;
  issuedAt: string;
  customerName?: string | null;
  customerPhone?: string | null;
  dayTicketsCreated: DayTicket[];
  paymentInfo?: PaymentGatewayInfo | null;
}

export interface DayTicketPaymentResult {
  ticketId: string;
  ticketCode: string;
  status: string;
  invoiceId?: string | null;
  invoiceNumber?: string | null;
  totalAmount: number;
  paymentInfo?: PaymentGatewayInfo | null;
}

export interface DayTicketQueryParams {
  date?: string;
  fromDate?: string;
  toDate?: string;
  search?: string;
  status?: string;
  customerType?: string;
  page?: number;
  pageSize?: number;
}
