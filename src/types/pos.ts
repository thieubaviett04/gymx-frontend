import type { PaymentGatewayInfo } from './payment';

export interface PosItem {
  id: string;
  name: string;
  code?: string;
  category: 'DAY_PASS' | 'DRINK' | 'DRINKS' | 'SUPPLEMENT' | 'SUPPLEMENTS' | 'ACCESSORY' | 'ACCESSORIES' | string;
  price: number;
  imageUrl?: string;
  icon?: string;
  description?: string;
  stock?: number;
  unit?: string;
  isAvailable?: boolean;
}

export interface PosCartItem {
  item: PosItem;
  quantity: number;
  subtotal: number;
}

export interface PosCatalogCategory {
  id?: string;
  name: string;
  code?: string;
  category?: string;
  icon?: string;
  items: PosItem[];
}

export interface PosCatalogDto {
  categories: PosCatalogCategory[];
  items: PosItem[];
}

export interface PosCheckoutItemPayload {
  itemId?: string;
  itemCode?: string;
  itemName: string;
  category: string;
  unitPrice: number;
  quantity: number;
  totalPrice?: number;
}

export interface PosCheckoutPayload {
  customerType: 'GUEST' | 'MEMBER' | string;
  guestName?: string;
  guestPhone?: string;
  memberId?: string;
  memberName?: string;
  memberCode?: string;
  paymentMethod: 'CASH' | 'VIETQR' | string;
  amountPaid?: number;
  cashGiven?: number;
  changeAmount?: number;
  note?: string;
  items: PosCheckoutItemPayload[];
}

export interface DayTicket {
  id: string;
  ticketCode: string;
  guestName?: string;
  guestPhone?: string;
  price?: number;
  priceAtPurchase?: number;
  ticketDate?: string;
  status: 'ACTIVE' | 'USED' | 'EXPIRED' | 'PENDING_PAYMENT' | 'CANCELLED' | string;
  createdAt?: string;
  usedAt?: string | null;
  memberId?: string | null;
  invoiceId?: string;
  notes?: string;
  soldByName?: string;
  soldBy?: string;
  creatorId?: string;
  branchId?: string;
}

export interface PosCheckoutResponse {
  invoiceId: string;
  invoiceNumber: string;
  invoiceStatus?: string;
  paymentId?: string;
  totalAmount: number;
  paymentMethod: string;
  createdAt?: string;
  issuedAt?: string;
  customerName?: string;
  customerPhone?: string;
  tickets?: DayTicket[];
  dayTicketsCreated?: DayTicket[];
  paymentInfo?: PaymentGatewayInfo | null;
}

export interface DayTicketQueryParams {
  search?: string;
  status?: string;
  date?: string;
  pageNumber?: number;
  pageSize?: number;
  pageIndex?: number;
}

export interface PosQuickStats {
  todayRevenue: number;
  todayOrdersCount: number;
  todayTicketsCount: number;
  activeTicketsCount: number;
}
