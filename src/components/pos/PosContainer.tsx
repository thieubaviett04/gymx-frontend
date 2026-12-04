'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ShoppingBag,
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  Ticket,
  Coffee,
  Sparkles,
  Package,
  Dumbbell,
  Tv,
  CheckCircle2,
  RefreshCw,
  Banknote,
  Copy,
  Check,
  User,
  Users,
  AlertCircle,
  Phone,
  CreditCard,
  Loader2,
  Flame,
  ArrowRight,
} from 'lucide-react';
import { adminPosService, adminMemberService, paymentService } from '@/lib/api';
import { GatewayPaymentPanel } from '@/components/shared';
import { VietQRIcon } from '@/components/ui';
import { formatVNDShort } from '@/lib/utils';
import { getErrorMessage } from '@/lib/utils/error-helper';
import type {
  PosItem,
  PosCartItem,
  PosCatalogCategory,
  PosCheckoutPayload,
  PosCheckoutResponse,
  DayTicket,
} from '@/types/pos';
import type { MemberSummary } from '@/types/member';
import type {
  PaymentGatewayInfo,
  PaymentMethodType,
  PaymentNotificationPayload,
} from '@/types/payment';
import { PosReceiptModal } from './PosReceiptModal';
import { DayTicketsDrawer } from './DayTicketsDrawer';

type CategoryFilter = 'ALL' | 'DAY_PASS' | 'DRINK' | 'SUPPLEMENT' | 'ACCESSORY';
type CustomerType = 'GUEST' | 'MEMBER';

const DEFAULT_CATALOG_ITEMS: PosItem[] = [
  {
    id: 'dp-1',
    name: 'Vé ngày Tiêu chuẩn (Gym & Locker)',
    code: 'VTN-STD',
    category: 'DAY_PASS',
    price: 80000,
    unit: 'vé',
    description: 'Tập Gym không giới hạn giờ + tủ locker an toàn trong ngày',
    isAvailable: true,
  },
  {
    id: 'dp-2',
    name: 'Vé ngày Full Service (Gym, Sauna, Khăn)',
    code: 'VTN-VIP',
    category: 'DAY_PASS',
    price: 120000,
    unit: 'vé',
    description: 'Trọn gói Gym + Phòng xông hơi khô/ướt Sauna + Mượn khăn',
    isAvailable: true,
  },
  {
    id: 'dp-3',
    name: 'Vé ngày Yoga & Group-X Drop-in',
    code: 'VTN-YOGA',
    category: 'DAY_PASS',
    price: 150000,
    unit: 'vé',
    description: 'Tham gia 1 lớp Yoga / Zumba / Cycling cùng HLV trong ngày',
    isAvailable: true,
  },
  {
    id: 'dr-1',
    name: 'Nước khoáng Aquafina 500ml',
    code: 'DU-AQUA',
    category: 'DRINK',
    price: 10000,
    unit: 'chai',
    description: 'Nước tinh khiết ướp lạnh giải khát nhanh',
    isAvailable: true,
  },
  {
    id: 'dr-2',
    name: 'Nước bù điện giải Pocari Sweat 500ml',
    code: 'DU-POCARI',
    category: 'DRINK',
    price: 22000,
    unit: 'chai',
    description: 'Bù nước ion và khoáng chất chống kiệt sức',
    isAvailable: true,
  },
  {
    id: 'dr-3',
    name: 'Nước tăng lực RedBull Thái',
    code: 'DU-REDBULL',
    category: 'DRINK',
    price: 20000,
    unit: 'lon',
    description: 'Nạp năng lượng tức thì trước buổi tập cường độ cao',
    isAvailable: true,
  },
  {
    id: 'dr-4',
    name: 'Whey Isolate Shake Socola (1 Scoop)',
    code: 'DU-WHEY-CHOCO',
    category: 'DRINK',
    price: 45000,
    unit: 'ly',
    description: '27g Protein tinh khiết pha lạnh phục hồi cơ bắp',
    isAvailable: true,
  },
  {
    id: 'dr-5',
    name: 'Whey Isolate Shake Vani Chuối (1 Scoop)',
    code: 'DU-WHEY-VANI',
    category: 'DRINK',
    price: 45000,
    unit: 'ly',
    description: 'Protein Isolate thơm ngon giàu BCAA nạp cơ sau tập',
    isAvailable: true,
  },
  {
    id: 'dr-6',
    name: 'Pre-workout C4 Energy Shot',
    code: 'DU-PREWORKOUT',
    category: 'DRINK',
    price: 35000,
    unit: 'chai',
    description: 'Bơm năng lượng và tăng khả năng tập trung cao độ',
    isAvailable: true,
  },
  {
    id: 'sp-1',
    name: 'Thanh Protein Bar MyProtein 60g',
    code: 'DD-PROTBAR',
    category: 'SUPPLEMENT',
    price: 55000,
    unit: 'thanh',
    description: '20g protein tiện lợi, ít đường, chống đói trước tập',
    isAvailable: true,
  },
  {
    id: 'sp-2',
    name: 'Ức gà ăn liền đóng gói CP 150g',
    code: 'DD-UCGA',
    category: 'SUPPLEMENT',
    price: 35000,
    unit: 'gói',
    description: 'Ức gà xé tiêu thơm ngon ăn liền tiện dụng',
    isAvailable: true,
  },
  {
    id: 'sp-3',
    name: 'Bánh ngũ cốc yến mạch dinh dưỡng',
    code: 'DD-YENMACH',
    category: 'SUPPLEMENT',
    price: 25000,
    unit: 'gói',
    description: 'Carb phức chuyển hóa chậm duy trì sức bền bỉ',
    isAvailable: true,
  },
  {
    id: 'ac-1',
    name: 'Găng tay tập GymX Grip Pro',
    code: 'PK-GANGTAY',
    category: 'ACCESSORY',
    price: 150000,
    unit: 'đôi',
    description: 'Bảo vệ lòng bàn tay, chống chai tay và trơn trượt',
    isAvailable: true,
  },
  {
    id: 'ac-2',
    name: 'Dây kháng lực Mini Band GymX',
    code: 'PK-BAND',
    category: 'ACCESSORY',
    price: 80000,
    unit: 'cái',
    description: 'Hỗ trợ khởi động và kích hoạt nhóm cơ mông đùi',
    isAvailable: true,
  },
  {
    id: 'ac-3',
    name: 'Bình lắc Shaker GymX 700ml',
    code: 'PK-SHAKER',
    category: 'ACCESSORY',
    price: 95000,
    unit: 'bình',
    description: 'Chất liệu nhựa Tritan BPA-Free kèm bi lò xo inox',
    isAvailable: true,
  },
  {
    id: 'ac-4',
    name: 'Khăn tập thể thao thấm mồ hôi GymX',
    code: 'PK-KHAN',
    category: 'ACCESSORY',
    price: 60000,
    unit: 'chiếc',
    description: 'Sợi Microfiber siêu mềm mịn thấm hút nước gấp 5 lần',
    isAvailable: true,
  },
  {
    id: 'ac-5',
    name: 'Dây quấn cổ tay Wrist Wraps',
    code: 'PK-WRIST',
    category: 'ACCESSORY',
    price: 110000,
    unit: 'đôi',
    description: 'Khóa chặt khớp cổ tay an toàn khi đẩy ngực tạ nặng',
    isAvailable: true,
  },
];

export function PosContainer() {
  const [catalogItems, setCatalogItems] = useState<PosItem[]>(DEFAULT_CATALOG_ITEMS);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [customerType, setCustomerType] = useState<CustomerType>('GUEST');
  const [guestName, setGuestName] = useState('Khách vãng lai');
  const [guestPhone, setGuestPhone] = useState('');

  const [memberSearch, setMemberSearch] = useState('');
  const [memberResults, setMemberResults] = useState<MemberSummary[]>([]);
  const [isSearchingMember, setIsSearchingMember] = useState(false);
  const [selectedMember, setSelectedMember] = useState<MemberSummary | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('VIETQR');
  const [cashGiven, setCashGiven] = useState<number | ''>('');
  const [note, setNote] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [pendingPayment, setPendingPayment] = useState<PaymentGatewayInfo | null>(null);
  const [pendingCheckout, setPendingCheckout] = useState<PosCheckoutResponse | null>(null);
  const [pendingCartSnapshot, setPendingCartSnapshot] = useState<PosCartItem[]>([]);

  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [receiptData, setReceiptData] = useState<PosCheckoutResponse | null>(null);
  const [lastCartSnapshot, setLastCartSnapshot] = useState<PosCartItem[]>([]);

  const [ticketsDrawerOpen, setTicketsDrawerOpen] = useState(false);
  const [todayTickets, setTodayTickets] = useState<DayTicket[]>([]);

  const channelRef = useRef<BroadcastChannel | null>(null);
  const POS_PAYMENT_SESSION_KEY = 'gymx_pending_pos_payment';

  // Khôi phục phiên QR POS nếu lễ tân chuyển trang rồi quay lại trong vòng 60s
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(POS_PAYMENT_SESSION_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (!data?.paymentInfo) return;

      const exp = data.paymentInfo.expiresAt ?? data.paymentInfo.expireAt ?? data.paymentInfo.expiredAt;
      let isStillValid = false;
      if (typeof exp === 'number') {
        const expMs = exp > 1_000_000_000_000 ? exp : exp > 1_000_000_000 ? exp * 1000 : (data.savedAt || Date.now()) + exp * 1000;
        isStillValid = expMs > Date.now();
      } else if (typeof exp === 'string') {
        const dt = new Date(exp).getTime();
        isStillValid = !isNaN(dt) && dt > Date.now();
      } else if (data.savedAt) {
        isStillValid = data.savedAt + 60_000 > Date.now();
      }

      if (isStillValid) {
        if (data.cart && Array.isArray(data.cart)) {
          setCart(data.cart);
          setPendingCartSnapshot([...data.cart]);
        }
        if (data.customerType) {
          setCustomerType(data.customerType);
        }
        if (data.selectedMember) {
          setSelectedMember(data.selectedMember);
        }
        if (data.pendingCheckout) {
          setPendingCheckout(data.pendingCheckout);
        }
        setPaymentMethod('VIETQR');
        setPendingPayment(data.paymentInfo);
      } else {
        sessionStorage.removeItem(POS_PAYMENT_SESSION_KEY);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        channelRef.current = new BroadcastChannel('gymx_pos_display');
      } catch {
        channelRef.current = null;
      }
    }
    return () => {
      if (channelRef.current) {
        try {
          channelRef.current.postMessage({ type: 'RESET_STANDBY' });
          channelRef.current.close();
        } catch {}
      }
    };
  }, []);

  const loadCatalog = async () => {
    setIsLoadingCatalog(true);
    try {
      const res = await adminPosService.getCatalog();
      if (res && res.data) {
        let items: PosItem[] = [];
        if (Array.isArray(res.data)) {
          if (res.data.length > 0 && 'items' in res.data[0]) {
            (res.data as PosCatalogCategory[]).forEach((cat) => {
              if (Array.isArray(cat.items)) {
                items.push(...cat.items);
              }
            });
          } else {
            items = res.data as unknown as PosItem[];
          }
        } else if (typeof res.data === 'object' && res.data !== null) {
          const raw = res.data as any;
          if (Array.isArray(raw.items)) {
            items = raw.items;
          } else if (Array.isArray(raw.categories)) {
            raw.categories.forEach((cat: PosCatalogCategory) => {
              if (Array.isArray(cat.items)) {
                items.push(...cat.items);
              }
            });
          }
        }
        if (items.length > 0) {
          setCatalogItems(items);
        }
      }
    } catch {
    } finally {
      setIsLoadingCatalog(false);
    }
  };

  const loadTodayTickets = async () => {
    try {
      const res = await adminPosService.getTickets({ pageSize: 100 });
      if (res && res.data) {
        let list: DayTicket[] = [];
        if (Array.isArray(res.data)) {
          list = res.data;
        } else if (Array.isArray((res.data as any).items)) {
          list = (res.data as any).items;
        }
        setTodayTickets(list);
      }
    } catch {}
  };

  useEffect(() => {
    loadCatalog();
    loadTodayTickets();
  }, []);

  useEffect(() => {
    if (customerType !== 'MEMBER' || !memberSearch.trim()) {
      setMemberResults([]);
      return;
    }
    const timeout = setTimeout(async () => {
      setIsSearchingMember(true);
      try {
        const res = await adminMemberService.list({ search: memberSearch.trim(), pageSize: 5 });
        if (res && res.data && Array.isArray(res.data.items)) {
          setMemberResults(res.data.items);
        } else {
          setMemberResults([]);
        }
      } catch {
        setMemberResults([]);
      } finally {
        setIsSearchingMember(false);
      }
    }, 300);
    return () => clearTimeout(timeout);
  }, [customerType, memberSearch]);

  const totalAmount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.subtotal, 0);
  }, [cart]);

  const totalItemsCount = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  }, [cart]);

  const transferContent = useMemo(() => {
    const code =
      customerType === 'MEMBER' && selectedMember
        ? selectedMember.memberCode
        : guestPhone
        ? guestPhone.slice(-4)
        : 'POS';
    const stamp = Date.now().toString().slice(-4);
    return `GYMX POS ${code} ${stamp}`;
  }, [customerType, selectedMember, guestPhone]);


  const changeAmount = useMemo(() => {
    if (cashGiven === '' || cashGiven === 0) return 0;
    return Number(cashGiven) - totalAmount;
  }, [cashGiven, totalAmount]);

  const broadcastPaymentState = (
    method: PaymentMethodType,
    currentCash: number | '',
    gatewayInfo?: PaymentGatewayInfo | null,
    qrDataUrl?: string
  ) => {
    if (!channelRef.current || totalAmount <= 0) return;
    const custName =
      customerType === 'MEMBER' && selectedMember
        ? selectedMember.fullName
        : guestName || 'Khách vãng lai';
    const custCode =
      customerType === 'MEMBER' && selectedMember
        ? selectedMember.memberCode
        : guestPhone;

    const itemsSummary = cart.map((c) => `${c.item.name} x${c.quantity}`).join(', ');

    try {
      channelRef.current.postMessage({
        type: 'PAYMENT_PENDING',
        data: {
          orderCode: gatewayInfo?.orderCode,
          memberName: custName,
          memberCode: custCode,
          packageName: itemsSummary,
          amount: gatewayInfo?.amount ?? totalAmount,
          paymentMethod: method,
          cashGiven: currentCash === '' ? totalAmount : Number(currentCash),
          changeAmount: currentCash === '' ? 0 : Math.max(0, Number(currentCash) - totalAmount),
          qrUrl: qrDataUrl,
          transferContent: gatewayInfo ? `Đơn #${gatewayInfo.orderCode}` : `GYMX POS ${custCode || 'VANG-LAI'}`,
          bankName: gatewayInfo ? 'PayOS VietQR' : 'VietQR 24/7',
          accountNo: gatewayInfo ? String(gatewayInfo.orderCode) : '',
          accountName: 'GYMX FITNESS AND YOGA',
          invoiceCode: gatewayInfo?.invoiceNumber,
        },
      });
    } catch {}
  };

  useEffect(() => {
    if (pendingPayment) return;
    if (cart.length > 0 && paymentMethod !== 'VIETQR') {
      broadcastPaymentState(paymentMethod, cashGiven);
    } else if (cart.length === 0) {
      if (channelRef.current) {
        try {
          channelRef.current.postMessage({ type: 'RESET_STANDBY' });
        } catch {}
      }
    }
  }, [cart, paymentMethod, cashGiven, totalAmount, pendingPayment]);

  const addToCart = (item: PosItem) => {
    setErrorMessage(null);
    setCart((prev) => {
      const existing = prev.find((i) => i.item.id === item.id);
      if (existing) {
        return prev.map((i) =>
          i.item.id === item.id
            ? { ...i, quantity: i.quantity + 1, subtotal: (i.quantity + 1) * i.item.price }
            : i
        );
      }
      return [...prev, { item, quantity: 1, subtotal: item.price }];
    });
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.item.id === itemId) {
            const newQty = i.quantity + delta;
            return {
              ...i,
              quantity: newQty,
              subtotal: newQty * i.item.price,
            };
          }
          return i;
        })
        .filter((i) => i.quantity > 0)
    );
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((i) => i.item.id !== itemId));
  };

  const clearCart = () => {
    setCart([]);
    setCashGiven('');
    setErrorMessage(null);
    if (channelRef.current) {
      try {
        channelRef.current.postMessage({ type: 'RESET_STANDBY' });
      } catch {}
    }
  };

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleAddQuickCash = (increment: number) => {
    const current = cashGiven === '' ? 0 : Number(cashGiven);
    const updated = current + increment;
    setCashGiven(updated);
    broadcastPaymentState(paymentMethod, updated);
  };

  const handleSetExactCash = () => {
    setCashGiven(totalAmount);
    broadcastPaymentState(paymentMethod, totalAmount);
  };

  const handleGatewayPaid = (payload: PaymentNotificationPayload) => {
    if (!pendingCheckout) return;

    const completedCheckout: PosCheckoutResponse = {
      ...pendingCheckout,
      invoiceStatus: 'PAID',
      invoiceNumber: payload.invoiceNumber || pendingCheckout.invoiceNumber,
      dayTicketsCreated: (pendingCheckout.dayTicketsCreated || []).map((t) => ({
        ...t,
        status: 'ACTIVE',
      })),
    };

    if (channelRef.current) {
      try {
        channelRef.current.postMessage({
          type: 'PAYMENT_SUCCESS',
          data: {
            orderCode: payload.orderCode,
            invoiceCode: completedCheckout.invoiceNumber,
            amount: completedCheckout.totalAmount,
          },
        });
      } catch {}
    }

    setLastCartSnapshot(pendingCartSnapshot);
    setReceiptData(completedCheckout);
    setReceiptModalOpen(true);

    setPendingPayment(null);
    setPendingCheckout(null);
    setPendingCartSnapshot([]);
    try {
      sessionStorage.removeItem(POS_PAYMENT_SESSION_KEY);
    } catch {}
    setCart([]);
    setCashGiven('');
    setNote('');
    loadTodayTickets();
  };

  const handleGatewayCancelled = (payload?: Partial<PaymentNotificationPayload>) => {
    const orderCode = payload?.orderCode || pendingPayment?.orderCode;
    if (orderCode) {
      paymentService.cancel(orderCode).catch(() => {});
    }
    setPendingPayment(null);
    setPendingCheckout(null);
    setPendingCartSnapshot([]);
    try {
      sessionStorage.removeItem(POS_PAYMENT_SESSION_KEY);
    } catch {}
    if (channelRef.current) {
      try {
        channelRef.current.postMessage({ type: 'RESET_STANDBY' });
      } catch {}
    }
    const isExp = payload?.status === 'EXPIRED';
    setErrorMessage(isExp ? 'Mã QR thanh toán đã hết hạn.' : 'Giao dịch thanh toán đã bị hủy.');
    loadTodayTickets();
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      setErrorMessage('Giỏ hàng đang trống. Vui lòng chọn ít nhất một sản phẩm.');
      return;
    }

    if (customerType === 'MEMBER' && !selectedMember) {
      setErrorMessage('Vui lòng tìm và chọn hội viên hoặc chuyển sang Khách vãng lai.');
      return;
    }

    if (paymentMethod === 'CASH') {
      const given = cashGiven === '' ? 0 : Number(cashGiven);
      if (given < totalAmount) {
        setErrorMessage('Tiền khách đưa chưa đủ để thanh toán đơn hàng.');
        return;
      }
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const payload: PosCheckoutPayload = {
      customerType,
      guestName: customerType === 'GUEST' ? guestName.trim() || 'Khách vãng lai' : undefined,
      guestPhone: customerType === 'GUEST' ? guestPhone.trim() : undefined,
      memberId: customerType === 'MEMBER' && selectedMember ? selectedMember.id : undefined,
      memberName: customerType === 'MEMBER' && selectedMember ? selectedMember.fullName : undefined,
      memberCode: customerType === 'MEMBER' && selectedMember ? selectedMember.memberCode : undefined,
      paymentMethod,
      amountPaid: totalAmount,
      cashGiven: paymentMethod === 'CASH' && cashGiven !== '' ? Number(cashGiven) : totalAmount,
      changeAmount: paymentMethod === 'CASH' ? Math.max(0, changeAmount) : 0,
      note: note.trim() || undefined,
      items: cart.map((c) => ({
        itemId: c.item.id,
        itemCode: c.item.code || c.item.id,
        itemName: c.item.name,
        category: c.item.category,
        unitPrice: c.item.price,
        quantity: c.quantity,
        totalPrice: c.subtotal,
      })),
    };

    try {
      const res = await adminPosService.checkout(payload);
      const checkoutRes: PosCheckoutResponse | undefined = res?.data;

      if (!checkoutRes) {
        throw new Error('Không nhận được phản hồi đơn hàng từ máy chủ.');
      }

      if (checkoutRes.paymentInfo) {
        setPendingCartSnapshot([...cart]);
        setPendingCheckout(checkoutRes);
        setPendingPayment(checkoutRes.paymentInfo);
        try {
          sessionStorage.setItem(
            POS_PAYMENT_SESSION_KEY,
            JSON.stringify({
              cart,
              customerType,
              selectedMember,
              pendingCheckout: checkoutRes,
              paymentInfo: checkoutRes.paymentInfo,
              savedAt: Date.now(),
            })
          );
        } catch {}
        broadcastPaymentState('VIETQR', '', checkoutRes.paymentInfo);
        loadTodayTickets();
        return;
      }

      if (channelRef.current) {
        try {
          channelRef.current.postMessage({
            type: 'PAYMENT_SUCCESS',
            data: {
              invoiceCode: checkoutRes.invoiceNumber,
              amount: totalAmount,
            },
          });
        } catch {}
      }

      setLastCartSnapshot([...cart]);
      setReceiptData(checkoutRes);
      setReceiptModalOpen(true);

      setCart([]);
      setCashGiven('');
      setNote('');
      loadTodayTickets();
    } catch (err: unknown) {
      setErrorMessage(
        getErrorMessage(err) || 'Không thể hoàn tất thanh toán. Vui lòng thử lại hoặc kiểm tra kết nối.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNewOrder = () => {
    setReceiptModalOpen(false);
    setReceiptData(null);
    setCart([]);
    setCashGiven('');
    setNote('');
    setErrorMessage(null);
    if (channelRef.current) {
      try {
        channelRef.current.postMessage({ type: 'RESET_STANDBY' });
      } catch {}
    }
  };

  const filteredCatalogItems = useMemo(() => {
    return catalogItems.filter((item) => {
      const matchCat = selectedCategory === 'ALL' || item.category === selectedCategory;
      const matchSearch =
        !searchTerm.trim() ||
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.code && item.code.toLowerCase().includes(searchTerm.toLowerCase()));
      return matchCat && matchSearch;
    });
  }, [catalogItems, selectedCategory, searchTerm]);

  const activeTicketsCount = useMemo(() => {
    return todayTickets.filter((t) => t.status === 'ACTIVE').length;
  }, [todayTickets]);

  const categoryPills: { id: CategoryFilter; label: string; icon: React.ElementType }[] = [
    { id: 'ALL', label: 'Tất cả', icon: ShoppingBag },
    { id: 'DAY_PASS', label: 'Vé ngày', icon: Ticket },
    { id: 'DRINK', label: 'Đồ uống & Whey', icon: Coffee },
    { id: 'SUPPLEMENT', label: 'Dinh dưỡng', icon: Sparkles },
    { id: 'ACCESSORY', label: 'Phụ kiện', icon: Dumbbell },
  ];

  return (
    <div className="w-full space-y-5">
      <div className="bg-white rounded-[16px] border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-[14px] bg-[#064343] flex items-center justify-center shadow-md shadow-emerald-950/20 text-white shrink-0">
              <ShoppingBag className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-slate-900 font-heading tracking-tight">
                  Quầy POS Bán lẻ &amp; Vé ngày
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold tracking-wide">
                  LIVE
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Bán lẻ nước uống, dinh dưỡng, phụ kiện &amp; phát hành vé ngày tức thì
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setTicketsDrawerOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-[12px] bg-emerald-50 hover:bg-emerald-100 text-[#064343] border border-emerald-200 text-xs font-bold transition-all shadow-xs"
            >
              <Ticket className="w-4 h-4 text-emerald-600" />
              <span>Vé ngày hôm nay</span>
              {activeTicketsCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold animate-pulse">
                  {activeTicketsCount}
                </span>
              )}
            </button>

            <a
              href="/receptionist/customer-display"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-3.5 py-2 rounded-[12px] bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-all"
            >
              <Tv className="w-4 h-4 text-slate-600" />
              <span>Màn hình phụ</span>
            </a>

            <button
              type="button"
              onClick={() => {
                loadCatalog();
                loadTodayTickets();
              }}
              disabled={isLoadingCatalog}
              title="Làm mới"
              className="p-2 rounded-[12px] border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isLoadingCatalog ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-100">
          <div className="bg-slate-50/80 p-3 rounded-[12px] border border-slate-200">
            <span className="text-[11px] text-slate-500 font-medium block">Số món trong giỏ</span>
            <span className="text-lg font-black text-slate-900 font-mono mt-0.5 block">
              {totalItemsCount} món
            </span>
          </div>
          <div className="bg-slate-50/80 p-3 rounded-[12px] border border-slate-200">
            <span className="text-[11px] text-slate-500 font-medium block">Tổng tiền giỏ hàng</span>
            <span className="text-lg font-black text-[#064343] font-mono mt-0.5 block">
              {formatVNDShort(totalAmount)}
            </span>
          </div>
          <div className="bg-slate-50/80 p-3 rounded-[12px] border border-slate-200">
            <span className="text-[11px] text-slate-500 font-medium block">Vé ngày hôm nay</span>
            <span className="text-lg font-black text-slate-900 font-mono mt-0.5 block">
              {todayTickets.length} vé
            </span>
          </div>
          <div className="bg-emerald-50/80 p-3 rounded-[12px] border border-emerald-200">
            <span className="text-[11px] text-emerald-800 font-medium block">Vé chờ check-in</span>
            <span className="text-lg font-black text-emerald-700 font-mono mt-0.5 block">
              {activeTicketsCount} vé
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          <div className="bg-white rounded-[16px] border border-slate-200 p-4 shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Tìm kiếm sản phẩm, đồ uống, vé ngày theo tên..."
                  className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-[12px] text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#064343] focus:bg-white transition-all"
                />
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <span className="text-xs text-slate-500 font-medium px-2 text-right sm:text-left">
                {filteredCatalogItems.length} mặt hàng
              </span>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {categoryPills.map((pill) => {
                const Icon = pill.icon;
                const active = selectedCategory === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setSelectedCategory(pill.id)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-[12px] text-xs font-bold whitespace-nowrap transition-all ${
                      active
                        ? 'bg-[#064343] text-white shadow-sm shadow-emerald-950/20'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${active ? 'text-emerald-300' : 'text-slate-500'}`} />
                    <span>{pill.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-3">
            {filteredCatalogItems.map((item) => {
              const inCart = cart.find((c) => c.item.id === item.id);
              const isDayPass = item.category === 'DAY_PASS';

              return (
                <div
                  key={item.id}
                  onClick={() => addToCart(item)}
                  className={`group relative bg-white rounded-[14px] p-3.5 border transition-all cursor-pointer flex flex-col justify-between hover:shadow-md ${
                    inCart
                      ? 'border-[#064343] ring-2 ring-[#064343]/20 bg-emerald-50/20'
                      : 'border-slate-200 hover:border-[#064343]'
                  }`}
                >
                  {inCart && (
                    <span className="absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-[#064343] text-white text-[10px] font-black shadow-md">
                      x{inCart.quantity}
                    </span>
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                          isDayPass
                            ? 'bg-emerald-100 text-emerald-800'
                            : item.category === 'DRINK'
                            ? 'bg-sky-100 text-sky-800'
                            : item.category === 'SUPPLEMENT'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-indigo-100 text-indigo-800'
                        }`}
                      >
                        {isDayPass
                          ? 'Vé ngày'
                          : item.category === 'DRINK'
                          ? 'Đồ uống'
                          : item.category === 'SUPPLEMENT'
                          ? 'Dinh dưỡng'
                          : 'Phụ kiện'}
                      </span>

                      {item.unit && (
                        <span className="text-[10px] text-slate-400 font-medium">
                          /{item.unit}
                        </span>
                      )}
                    </div>

                    <div className="w-10 h-10 rounded-xl bg-slate-100 group-hover:bg-[#064343]/10 flex items-center justify-center text-[#064343] mb-2.5 transition-colors">
                      {isDayPass ? (
                        <Ticket className="w-5 h-5 text-emerald-700" />
                      ) : item.category === 'DRINK' ? (
                        <Coffee className="w-5 h-5 text-sky-700" />
                      ) : item.category === 'SUPPLEMENT' ? (
                        <Sparkles className="w-5 h-5 text-amber-600" />
                      ) : (
                        <Dumbbell className="w-5 h-5 text-indigo-700" />
                      )}
                    </div>

                    <h3 className="text-xs font-bold text-slate-900 leading-snug line-clamp-2 min-h-[32px]">
                      {item.name}
                    </h3>

                    {item.description && (
                      <p className="text-[11px] text-slate-400 line-clamp-1 mt-1">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-black text-[#064343] font-mono">
                      {formatVNDShort(item.price)}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(item);
                      }}
                      className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-[#064343] hover:text-white text-slate-700 flex items-center justify-center transition-all shadow-xs"
                      title="Thêm vào giỏ"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div id="pos-cart-panel" className="lg:col-span-5 xl:col-span-4 bg-white rounded-[16px] border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          <div className="px-5 py-4 bg-[#064343] text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-emerald-300" />
              <h2 className="text-sm font-bold font-heading text-white">
                Giỏ hàng POS ({totalItemsCount})
              </h2>
            </div>
            {cart.length > 0 && !pendingPayment && (
              <button
                type="button"
                onClick={clearCart}
                className="text-[11px] font-semibold text-emerald-200 hover:text-white transition-colors"
              >
                Xóa giỏ
              </button>
            )}
          </div>

          <div className="p-4 bg-slate-50/80 border-b border-slate-200 space-y-3">
            <div className="flex rounded-[10px] bg-slate-200 p-1">
              <button
                type="button"
                onClick={() => setCustomerType('GUEST')}
                className={`flex-1 py-1.5 rounded-[8px] text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  customerType === 'GUEST'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Khách vãng lai</span>
              </button>
              <button
                type="button"
                onClick={() => setCustomerType('MEMBER')}
                className={`flex-1 py-1.5 rounded-[8px] text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  customerType === 'MEMBER'
                    ? 'bg-[#064343] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Hội viên</span>
              </button>
            </div>

            {customerType === 'GUEST' ? (
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="text-[11px] text-slate-500 font-semibold block mb-1">
                    Tên khách hàng
                  </label>
                  <input
                    type="text"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Tên khách"
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-[10px] text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#064343]"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-slate-500 font-semibold block mb-1">
                    Số điện thoại
                  </label>
                  <input
                    type="text"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="SĐT khách"
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-[10px] text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#064343]"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                {selectedMember ? (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-[10px] flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs">
                          {selectedMember.fullName}
                        </span>
                        <span className="font-mono text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.2 rounded">
                          {selectedMember.memberCode}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500">{selectedMember.phoneNumber || ''}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMember(null);
                        setMemberSearch('');
                      }}
                      className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder="Tìm hội viên theo mã hoặc SĐT..."
                      className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-[10px] text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#064343]"
                    />
                    {isSearchingMember && (
                      <Loader2 className="w-3.5 h-3.5 text-[#064343] animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                    )}

                    {memberResults.length > 0 && (
                      <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-[10px] shadow-lg z-20 overflow-hidden divide-y divide-slate-100 max-h-48 overflow-y-auto">
                        {memberResults.map((m) => (
                          <div
                            key={m.id}
                            onClick={() => {
                              setSelectedMember(m);
                              setMemberResults([]);
                              setMemberSearch('');
                            }}
                            className="p-2 hover:bg-slate-50 cursor-pointer flex items-center justify-between"
                          >
                            <div>
                              <span className="font-semibold text-slate-800 block text-xs">
                                {m.fullName}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {m.memberCode} {m.phoneNumber ? `- ${m.phoneNumber}` : ''}
                              </span>
                            </div>
                            <Plus className="w-3.5 h-3.5 text-slate-400" />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="p-4 flex-1 min-h-[220px] max-h-[340px] overflow-y-auto space-y-2.5">
            {cart.length === 0 ? (
              <div className="h-44 flex flex-col items-center justify-center text-slate-400 text-center p-4">
                <ShoppingBag className="w-8 h-8 text-slate-300 stroke-[1.5] mb-2" />
                <span className="text-xs font-semibold text-slate-600">Giỏ hàng đang trống</span>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Chọn mặt hàng bên danh mục để thêm vào đơn thanh toán
                </p>
              </div>
            ) : (
              cart.map((cartItem) => (
                <div
                  key={cartItem.item.id}
                  className="p-2.5 rounded-[12px] bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex-1 min-w-0">
                    <span className="font-bold text-slate-800 block truncate">
                      {cartItem.item.name}
                    </span>
                    <span className="text-[11px] text-slate-500 font-mono">
                      {formatVNDShort(cartItem.item.price)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 bg-white rounded-lg border border-slate-200 p-0.5">
                    <button
                      type="button"
                      onClick={() => updateQuantity(cartItem.item.id, -1)}
                      className="w-5 h-5 rounded flex items-center justify-center text-slate-600 hover:bg-slate-100"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center font-bold text-slate-800 font-mono text-xs">
                      {cartItem.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(cartItem.item.id, 1)}
                      className="w-5 h-5 rounded flex items-center justify-center text-slate-600 hover:bg-slate-100"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  <span className="font-mono font-bold text-slate-900 w-20 text-right">
                    {formatVNDShort(cartItem.subtotal)}
                  </span>

                  <button
                    type="button"
                    onClick={() => removeFromCart(cartItem.item.id)}
                    className="p-1 rounded text-slate-400 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-3.5">
            <div className="flex justify-between items-baseline">
              <span className="text-xs font-semibold text-slate-600">Tổng thanh toán:</span>
              <span className="text-2xl font-black text-[#064343] font-mono tracking-tight">
                {formatVNDShort(totalAmount)}
              </span>
            </div>

            <div className="space-y-2">
              <span className="text-[11px] text-slate-500 font-bold uppercase tracking-wider block">
                Phương thức thanh toán
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={Boolean(pendingPayment)}
                  onClick={() => {
                    setPaymentMethod('VIETQR');
                    setErrorMessage(null);
                  }}
                  className={`py-2 px-2 rounded-[10px] text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60 ${
                    paymentMethod === 'VIETQR'
                      ? 'bg-[#064343] text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <VietQRIcon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      paymentMethod === 'VIETQR' ? 'text-white' : 'text-[#064343]'
                    }`}
                  />
                  <span className="truncate">Chuyển khoản VietQR</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(pendingPayment)}
                  onClick={() => {
                    setPaymentMethod('CASH');
                    setErrorMessage(null);
                  }}
                  className={`py-2 px-2 rounded-[10px] text-[11px] font-bold transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60 ${
                    paymentMethod === 'CASH'
                      ? 'bg-[#064343] text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Banknote className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Tiền mặt</span>
                </button>
              </div>
            </div>

            {pendingPayment ? (
              <GatewayPaymentPanel
                compact
                paymentInfo={pendingPayment}
                onPaid={handleGatewayPaid}
                onCancelled={handleGatewayCancelled}
                onQrReady={(qrUrl) =>
                  broadcastPaymentState('VIETQR', '', pendingPayment, qrUrl)
                }
              />
            ) : paymentMethod === 'CASH' ? (
              <div className="p-3 bg-white rounded-[12px] border border-slate-200 space-y-2.5 text-xs">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[11px] text-slate-500 font-semibold">
                      Tiền khách đưa (VNĐ):
                    </label>
                    <button
                      type="button"
                      onClick={handleSetExactCash}
                      className="text-[10px] font-bold text-[#064343] hover:underline"
                    >
                      Đúng số tiền
                    </button>
                  </div>
                  <input
                    type="number"
                    value={cashGiven}
                    onChange={(e) => {
                      const val = e.target.value === '' ? '' : Number(e.target.value);
                      setCashGiven(val);
                      broadcastPaymentState('CASH', val);
                    }}
                    placeholder={totalAmount.toString()}
                    className="w-full px-3 py-2 border border-slate-200 rounded-[10px] text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-[#064343]"
                  />
                </div>

                <div className="flex flex-wrap gap-1">
                  {[10000, 20000, 50000, 100000, 200000, 500000].map((denom) => (
                    <button
                      key={denom}
                      type="button"
                      onClick={() => handleAddQuickCash(denom)}
                      className="py-1 px-2 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-mono font-bold"
                    >
                      +{formatVNDShort(denom)}
                    </button>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-500 font-medium">Tiền thối lại:</span>
                  <span
                    className={`font-mono font-bold text-sm ${
                      changeAmount >= 0 ? 'text-emerald-700' : 'text-amber-600'
                    }`}
                  >
                    {changeAmount >= 0
                      ? formatVNDShort(changeAmount)
                      : `Thiếu ${formatVNDShort(Math.abs(changeAmount))}`}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-white rounded-[12px] border border-slate-200 text-xs text-slate-600 leading-relaxed">
                Nhấn <span className="font-bold text-[#064343]">Tạo đơn thanh toán QR</span> bên dưới để tạo mã PayOS và đồng bộ trạng thái tự động qua SignalR.
              </div>
            )}

            {errorMessage && (
              <div className="p-2.5 rounded-[10px] bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{errorMessage}</span>
              </div>
            )}

            {!pendingPayment && (
              <button
                type="button"
                onClick={handleCheckout}
                disabled={cart.length === 0 || isSubmitting}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-[12px] bg-[#064343] hover:bg-[#085a5a] text-white text-xs font-bold transition-all shadow-md shadow-emerald-950/20 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-300" />
                    <span>Đang xử lý thanh toán &amp; xuất vé...</span>
                  </>
                ) : (
                  <>
                    <VietQRIcon className="w-4 h-4 text-white" />
                    <span>
                      {paymentMethod === 'VIETQR'
                        ? `Tạo đơn thanh toán QR (${formatVNDShort(totalAmount)})`
                        : `Thanh toán & Xuất vé (${formatVNDShort(totalAmount)})`}
                    </span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      <PosReceiptModal
        open={receiptModalOpen}
        onClose={() => setReceiptModalOpen(false)}
        onNewOrder={handleNewOrder}
        data={receiptData}
        items={lastCartSnapshot}
        customerType={customerType}
        customerName={customerType === 'MEMBER' && selectedMember ? selectedMember.fullName : guestName}
        customerPhone={customerType === 'MEMBER' && selectedMember ? (selectedMember.phoneNumber || '') : guestPhone}
        paymentMethod={paymentMethod}
        cashGiven={paymentMethod === 'CASH' && cashGiven !== '' ? Number(cashGiven) : undefined}
        changeAmount={paymentMethod === 'CASH' ? changeAmount : undefined}
      />

      <DayTicketsDrawer
        open={ticketsDrawerOpen}
        onClose={() => setTicketsDrawerOpen(false)}
        onTicketUpdated={loadTodayTickets}
      />

      {cart.length > 0 && (
        <div className="lg:hidden fixed bottom-4 left-4 right-4 z-40 bg-[#064343] text-white p-3.5 rounded-2xl shadow-2xl flex items-center justify-between border border-emerald-500/30 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
              <ShoppingCart className="w-4 h-4 text-emerald-300" />
            </div>
            <div>
              <p className="text-xs font-bold leading-tight">{totalItemsCount} món trong giỏ</p>
              <p className="text-[13px] font-black text-emerald-300 font-mono">{formatVNDShort(totalAmount)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('pos-cart-panel');
              el?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="px-4 py-2 bg-white text-[#064343] rounded-xl text-xs font-black shadow-sm flex items-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
          >
            <span>Xem giỏ hàng</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default PosContainer;
