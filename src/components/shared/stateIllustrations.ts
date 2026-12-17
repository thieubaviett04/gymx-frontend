export type EmptyIllustration =
  | 'default'
  | 'search'
  | 'calendar'
  | 'users'
  | 'finance'
  | 'clipboard'
  | 'box'
  | 'notifications';

export const EMPTY_ILLUSTRATION_MAP: Record<EmptyIllustration, string> = {
  default: '/images/states/empty-inbox.svg',
  search: '/images/states/empty-search.svg',
  calendar: '/images/states/empty-calendar.svg',
  users: '/images/states/empty-users.svg',
  finance: '/images/states/empty-finance.svg',
  clipboard: '/images/states/empty-clipboard.svg',
  box: '/images/states/empty-box.svg',
  notifications: '/images/states/empty-notifications.svg',
};

export type ErrorStateVariant =
  | 'connection'
  | 'server'
  | 'bad-request'
  | 'not-found'
  | 'forbidden';

export const ERROR_ILLUSTRATION_MAP: Record<ErrorStateVariant, string> = {
  connection: '/images/states/error-connection.svg',
  server: '/images/states/error-server.svg',
  'bad-request': '/images/states/error-bad-request.svg',
  'not-found': '/images/states/error-not-found.svg',
  forbidden: '/images/states/error-forbidden.svg',
};

export interface ResolvedErrorMeta {
  variant: ErrorStateVariant;
  statusCode?: number;
  illustrationSrc: string;
  defaultTitle: string;
  defaultMessage: string;
}

export function extractHttpStatusCode(error: unknown): number | undefined {
  if (!error || typeof error !== 'object') return undefined;
  const err = error as {
    status?: unknown;
    statusCode?: unknown;
    response?: { status?: unknown };
  };
  const candidate = err.response?.status ?? err.status ?? err.statusCode;
  return typeof candidate === 'number' && Number.isFinite(candidate)
    ? candidate
    : undefined;
}

export function resolveErrorStateMeta(options: {
  error?: unknown;
  statusCode?: number;
  variant?: ErrorStateVariant;
  resourceLabel?: string;
}): ResolvedErrorMeta {
  const detectedStatus = options.statusCode ?? extractHttpStatusCode(options.error);
  const resource = options.resourceLabel?.trim();

  let variant: ErrorStateVariant = options.variant ?? 'connection';
  if (!options.variant && detectedStatus) {
    if (detectedStatus === 400 || detectedStatus === 422) {
      variant = 'bad-request';
    } else if (detectedStatus === 403) {
      variant = 'forbidden';
    } else if (detectedStatus === 404) {
      variant = 'not-found';
    } else if (detectedStatus >= 500) {
      variant = 'server';
    }
  }

  switch (variant) {
    case 'bad-request':
      return {
        variant,
        statusCode: detectedStatus ?? 400,
        illustrationSrc: ERROR_ILLUSTRATION_MAP['bad-request'],
        defaultTitle: 'Yêu cầu không hợp lệ',
        defaultMessage: resource
          ? `Thông tin truy vấn ${resource} không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra và thử lại.`
          : 'Thông tin truy vấn không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra và thử lại.',
      };
    case 'forbidden':
      return {
        variant,
        statusCode: detectedStatus ?? 403,
        illustrationSrc: ERROR_ILLUSTRATION_MAP.forbidden,
        defaultTitle: 'Không có quyền truy cập',
        defaultMessage: resource
          ? `Tài khoản của bạn chưa được cấp quyền xem ${resource}.`
          : 'Tài khoản của bạn chưa được cấp quyền xem nội dung này.',
      };
    case 'not-found':
      return {
        variant,
        statusCode: detectedStatus ?? 404,
        illustrationSrc: ERROR_ILLUSTRATION_MAP['not-found'],
        defaultTitle: 'Không tìm thấy dữ liệu',
        defaultMessage: resource
          ? `Không tìm thấy ${resource} hoặc dữ liệu đã bị xóa khỏi hệ thống.`
          : 'Nội dung bạn đang tìm không tồn tại hoặc đã bị xóa khỏi hệ thống.',
      };
    case 'server':
      return {
        variant,
        statusCode: detectedStatus ?? 500,
        illustrationSrc: ERROR_ILLUSTRATION_MAP.server,
        defaultTitle: 'Hệ thống đang gặp sự cố',
        defaultMessage: resource
          ? `Máy chủ không thể tải ${resource} lúc này. Vui lòng thử lại sau ít phút.`
          : 'Máy chủ không thể xử lý yêu cầu lúc này. Vui lòng thử lại sau ít phút.',
      };
    case 'connection':
    default:
      return {
        variant: 'connection',
        statusCode: detectedStatus,
        illustrationSrc: ERROR_ILLUSTRATION_MAP.connection,
        defaultTitle: resource ? `Không thể tải ${resource}` : 'Không thể tải dữ liệu',
        defaultMessage:
          'Kết nối đến máy chủ bị gián đoạn. Vui lòng kiểm tra mạng và thử lại.',
      };
  }
}
