import type { FormErrors } from './validators';
import type { EmployeeFormErrors } from '@/types/employee';
import type { PenaltyRuleFormErrors } from '@/types/penaltyRule';
import type { PackageFormErrors } from '@/types/package';

export const KPI_ERROR_MESSAGES: Record<string, string> = {
  'EmployeeKpi.EmptyEmployees': 'Chưa chọn nhân viên giao KPI.',
  'EmployeeKpi.RoleMismatch': 'Chức vụ không khớp với mẫu KPI.',
  'EmployeeKpi.NotFound': 'Phiếu KPI không tồn tại.',
  'EmployeeKpi.AssignFailed': 'Giao chỉ tiêu KPI thất bại.',
  'KpiTemplate.NotFound': 'Mẫu KPI không tồn tại.',
  'KpiTemplate.NameExists': 'Tên mẫu KPI đã tồn tại.',
};

export const FACE_ERROR_MESSAGES: Record<string, string> = {
  'FaceRecognition.NoFaceFound': 'Không tìm thấy khuôn mặt trong ảnh.',
  'FaceRecognition.MultipleFacesDetected': 'Phát hiện nhiều khuôn mặt trong ảnh.',
  'FaceRegistration.InvalidFileFormat': 'Định dạng ảnh không hợp lệ (JPG, PNG).',
  'FaceRegistration.FileTooLarge': 'Dung lượng ảnh vượt quá 5MB.',
  'FaceRegistration.FileEmpty': 'Vui lòng chọn ảnh khuôn mặt.',
  'FaceRecognition.DetectFailed': 'Không thể nhận diện khuôn mặt.',
  'FaceRecognition.AddFaceFailed': 'Lỗi lưu dữ liệu khuôn mặt.',
  'FaceRecognition.ServiceUnavailable': 'Dịch vụ FaceID tạm thời không khả dụng.',
  'FaceRecognition.FaceAlreadyEnrolledToAnother': 'Khuôn mặt đã được đăng ký cho nhân viên khác.',
  'FaceRecognition.FaceImageBlurry': 'Ảnh bị mờ hoặc rung lắc. Vui lòng giữ yên.',
  'FaceRecognition.FaceQualityLow': 'Chất lượng ảnh không đạt tiêu chuẩn.',
  'FaceData.NotFound': 'Nhân viên chưa đăng ký FaceID.',
  'Attendance.FaceNotRecognized': 'Không nhận diện được khuôn mặt.',
  'Attendance.FaceNotRegistered': 'Khuôn mặt chưa liên kết nhân viên.',
};

export function getErrorMessage(err: unknown): string {
  if (typeof err === 'string') return err;
  if (err && typeof err === 'object') {
    const axiosErr = err as {
      response?: {
        data?: {
          message?: string;
          detail?: string;
          title?: string;
          error?: { description?: string; message?: string; code?: string };
          errors?: Record<string, unknown>;
          code?: string;
        };
      };
      message?: string;
    };

    const code = axiosErr.response?.data?.error?.code || axiosErr.response?.data?.code;
    const rawDesc =
      axiosErr.response?.data?.error?.description ??
      axiosErr.response?.data?.error?.message ??
      axiosErr.response?.data?.detail ??
      axiosErr.response?.data?.message;

    if (code === 'FaceRecognition.FaceAlreadyEnrolledToAnother' && rawDesc) {
      return rawDesc
        .replace('Khuôn mặt này đã được đăng ký cho nhân viên ', 'Khuôn mặt đã đăng ký cho ')
        .replace('Khuôn mặt này đã được đăng ký cho ', 'Khuôn mặt đã đăng ký cho ')
        .replace('. Mỗi nhân viên chỉ được sử dụng một khuôn mặt duy nhất.', '.');
    }

    if (code && FACE_ERROR_MESSAGES[code]) {
      return FACE_ERROR_MESSAGES[code];
    }

    if (code && KPI_ERROR_MESSAGES[code]) {
      return KPI_ERROR_MESSAGES[code];
    }

    if (axiosErr.response?.data?.errors && typeof axiosErr.response.data.errors === 'object') {
      const firstEntry = Object.values(axiosErr.response.data.errors)[0];
      if (Array.isArray(firstEntry) && firstEntry.length > 0) return String(firstEntry[0]);
      if (typeof firstEntry === 'string') return firstEntry;
    }

    return (
      axiosErr.response?.data?.error?.description ??
      axiosErr.response?.data?.error?.message ??
      axiosErr.response?.data?.detail ??
      axiosErr.response?.data?.message ??
      axiosErr.response?.data?.title ??
      axiosErr.message ??
      'Đã có lỗi xảy ra. Vui lòng thử lại.'
    );
  }
  return 'Đã có lỗi xảy ra. Vui lòng thử lại.';
}

/**
 * Chuẩn hóa thông báo lỗi thân thiện cho người dùng
 */
export function formatErrorMessage(msg: string): string {
  if (!msg) return 'Có lỗi xảy ra. Vui lòng kiểm tra lại.';
  const trimmed = msg.trim();
  const lower = trimmed.toLowerCase();

  if (
    lower.includes('network error') ||
    lower.includes('err_network') ||
    lower.includes('connection refused') ||
    lower.includes('failed to fetch') ||
    lower === 'networkerror'
  ) {
    return 'Lỗi kết nối mạng: Không thể kết nối tới máy chủ. Vui lòng kiểm tra lại kết nối internet!';
  }
  if (lower.includes('timeout') || lower.includes('timed out')) {
    return 'Hết thời gian chờ phản hồi từ máy chủ. Vui lòng thử lại sau!';
  }
  if (lower.includes('status code 500') || lower === 'internal server error') {
    return 'Lỗi máy chủ nội bộ (500). Vui lòng thử lại sau hoặc liên hệ quản trị viên!';
  }
  if (lower.includes('status code 404') || lower === 'not found') {
    return 'Không tìm thấy dữ liệu hoặc dịch vụ yêu cầu (404).';
  }
  if (lower.includes('status code 401') || lower.includes('unauthorized')) {
    return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  }
  if (lower.includes('status code 403') || lower.includes('forbidden')) {
    return 'Bạn không có quyền thực hiện thao tác này (403).';
  }

  if (lower.includes('mỗi nhân viên chỉ được sử dụng một khuôn mặt duy nhất')) {
    const cleaned = trimmed
      .replace('. Mỗi nhân viên chỉ được sử dụng một khuôn mặt duy nhất.', '.')
      .replace('Khuôn mặt này đã được đăng ký cho nhân viên ', 'Khuôn mặt đã đăng ký cho ')
      .replace('Khuôn mặt này đã được đăng ký cho ', 'Khuôn mặt đã đăng ký cho ');
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }

  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/**
 * Bóc tách lỗi từ Backend ASP.NET Core (FluentValidation 400 + Business Error Codes)
 */
export function parseAuthBackendError(err: any): FormErrors {
  if (!err?.response) {
    return {
      general:
        'Không thể kết nối đến máy chủ backend (Network Error). Vui lòng đảm bảo backend API đang chạy.',
    };
  }

  const data = err.response?.data;

  // Case 1: Backend FluentValidation (ValidationProblemDetails 400)
  if (data?.errors && typeof data.errors === 'object') {
    const backendErrors: FormErrors = {};
    for (const [key, msgs] of Object.entries(data.errors)) {
      const msg = Array.isArray(msgs) ? msgs[0] : String(msgs);
      const lowerKey = key.toLowerCase();
      if (lowerKey === 'fullname') backendErrors.fullName = msg;
      else if (lowerKey === 'email') backendErrors.email = msg;
      else if (lowerKey === 'phonenumber' || lowerKey === 'phone') backendErrors.phoneNumber = msg;
      else if (lowerKey === 'password') backendErrors.password = msg;
      else backendErrors.general = msg;
    }
    return backendErrors;
  }

  // Case 2: Backend Business Error Code
  const errCode = data?.error?.code || data?.code;
  const errDesc =
    data?.error?.description ||
    data?.error?.message ||
    data?.message ||
    data?.detail ||
    data?.title;

  if (errCode === 'Auth.EmailExists') {
    return { email: errDesc || 'Email này đã được đăng ký. Vui lòng đăng nhập tài khoản.' };
  } else if (errCode === 'Auth.PhoneExists') {
    return { phoneNumber: errDesc || 'Số điện thoại này đã được sử dụng. Vui lòng dùng số khác.' };
  } else if (errCode === 'Auth.EmailFailed') {
    return { general: errDesc || 'Hệ thống đang gặp sự cố khi gửi email xác thực. Vui lòng thử lại sau.' };
  } else if (errCode === 'Auth.InvalidCredentials') {
    return {
      credentialsError: true,
      password: errDesc || 'Email hoặc mật khẩu không chính xác.',
    };
  } else if (errCode === 'Auth.UserNotFound' || errCode === 'Auth.EmailNotFound') {
    return { email: errDesc || 'Email không tồn tại trong hệ thống.' };
  } else if (errCode === 'Auth.EmailNotConfirmed' || errCode === 'Auth.UnverifiedEmail') {
    return {
      credentialsError: true,
      password: errDesc || 'Tài khoản chưa được xác thực email.',
      unverifiedEmail: true,
    };
  } else if (errCode === 'Auth.AccountLocked') {
    return {
      credentialsError: true,
      password: errDesc || 'Tài khoản của bạn tạm thời bị khóa. Vui lòng liên hệ quản trị viên.',
    };
  } else if (errCode === 'Auth.AccountInactive') {
    return {
      credentialsError: true,
      password: errDesc || 'Tài khoản chưa được kích hoạt. Vui lòng liên hệ quản trị viên.',
    };
  }

  return { general: errDesc || 'Đã có lỗi xảy ra. Vui lòng thử lại sau.' };
}

/**
 * Phân tích lỗi từ backend API trả về cho module Employee
 */
export function parseEmployeeBackendError(err: unknown): {
  fieldErrors: EmployeeFormErrors;
  generalError: string;
} {
  const errObj = err as {
    response?: {
      data?: {
        errors?: Record<string, unknown>;
        error?: { code?: string; description?: string; message?: string };
        code?: string;
        message?: string;
        detail?: string;
        title?: string;
      };
    };
    message?: string;
  };

  const data = errObj?.response?.data;
  const fieldErrors: EmployeeFormErrors = {};

  // 1. FluentValidation dictionary
  if (data?.errors && typeof data.errors === 'object') {
    for (const [key, msgs] of Object.entries(data.errors)) {
      const msg = Array.isArray(msgs) ? msgs[0] : String(msgs);
      const lowerKey = key.toLowerCase();
      if (lowerKey === 'email') fieldErrors.email = msg;
      else if (lowerKey === 'phonenumber' || lowerKey === 'phone') fieldErrors.phoneNumber = msg;
      else if (lowerKey === 'nationalid' || lowerKey === 'citizenid') fieldErrors.nationalId = msg;
      else if (lowerKey === 'fullname') fieldErrors.fullName = msg;
      else if (lowerKey === 'position') fieldErrors.position = msg;
      else if (lowerKey === 'basesalaryrate') fieldErrors.baseSalaryRate = msg;
      else if (lowerKey === 'address') fieldErrors.address = msg;
      else if (lowerKey === 'employmentstatus') fieldErrors.employmentStatus = msg;
      else if (lowerKey === 'specializationid') fieldErrors.specializationId = msg;
      else if (lowerKey === 'experienceyears') fieldErrors.experienceYears = msg;
      else if (lowerKey === 'pricepersession') fieldErrors.pricePerSession = msg;
      else if (lowerKey === 'salarycoefficient') {
        fieldErrors.salaryCoefficient = msg;
        fieldErrors.pricePerSession = msg;
      }
    }
  }

  // 2. Business Error Code & Detailed Messages từ Backend
  const errCode = String(data?.error?.code || data?.code || '');
  const rawDesc =
    data?.error?.description ||
    data?.error?.message ||
    data?.message ||
    data?.detail ||
    data?.title ||
    errObj?.message ||
    '';

  const formattedMsg = formatErrorMessage(rawDesc);

  if (
    errCode.includes('Email') ||
    /email/i.test(errCode) ||
    /email.*(tồn tại|sử dụng|đã có|trùng|exists|duplicate|already)/i.test(rawDesc)
  ) {
    fieldErrors.email = formatErrorMessage(rawDesc || 'Email này đã tồn tại trong hệ thống.');
  } else if (
    errCode.includes('Phone') ||
    /phone/i.test(errCode) ||
    /(sđt|số điện thoại).*(tồn tại|sử dụng|đã có|trùng|exists|duplicate|already)/i.test(rawDesc)
  ) {
    fieldErrors.phoneNumber = formatErrorMessage(rawDesc || 'Số điện thoại này đã tồn tại trong hệ thống.');
  } else if (
    errCode.includes('CitizenId') ||
    errCode.includes('NationalId') ||
    /cccd|citizen|national/i.test(errCode) ||
    /(cccd|căn cước).*(tồn tại|sử dụng|đã có|trùng|exists|duplicate|already)/i.test(rawDesc)
  ) {
    fieldErrors.nationalId = formatErrorMessage(rawDesc || 'Số CCCD này đã tồn tại trong hệ thống.');
  }

  return {
    fieldErrors,
    generalError: formattedMsg,
  };
}

export function parsePenaltyRuleBackendError(err: unknown): {
  fieldErrors: PenaltyRuleFormErrors;
  generalError: string;
} {
  const errObj = err as {
    response?: {
      data?: {
        errors?: Record<string, unknown>;
        error?: { code?: string; description?: string; message?: string };
        code?: string;
        message?: string;
        detail?: string;
        title?: string;
      };
    };
    message?: string;
  };

  const data = errObj?.response?.data;
  const fieldErrors: PenaltyRuleFormErrors = {};

  if (data?.errors && typeof data.errors === 'object') {
    for (const [key, msgs] of Object.entries(data.errors)) {
      const msg = Array.isArray(msgs) ? msgs[0] : String(msgs);
      const lowerKey = key.toLowerCase();
      if (lowerKey === 'name') fieldErrors.name = msg;
      else if (lowerKey === 'fineamount') fieldErrors.fineAmount = msg;
      else if (lowerKey === 'severitylevel') fieldErrors.severityLevel = msg;
      else if (lowerKey === 'effectivedate' || lowerKey === 'effectivefrom') fieldErrors.effectiveDate = msg;
      else if (lowerKey === 'status') fieldErrors.status = msg;
      else if (lowerKey === 'violationtype' || lowerKey === 'targetaudience') fieldErrors.violationType = msg;
      else if (lowerKey === 'description') fieldErrors.description = msg;
      else fieldErrors.general = msg;
    }
  }

  const rawDesc =
    data?.error?.description ||
    data?.error?.message ||
    data?.detail ||
    data?.message ||
    data?.title ||
    errObj?.message ||
    '';

  const formattedMsg = formatErrorMessage(rawDesc);
  if (/chưa áp dụng|đang áp dụng|ngày tương lai|hiện tại|quá khứ|chờ áp dụng|ngày hiệu lực|ngày bắt đầu/i.test(rawDesc) || /effectivedate|effectivefrom/i.test(rawDesc)) {
    fieldErrors.effectiveDate = rawDesc;
  } else if (/tiền phạt/i.test(rawDesc)) {
    fieldErrors.fineAmount = rawDesc;
  }

  return {
    fieldErrors,
    generalError: formattedMsg,
  };
}

export function parsePackageBackendError(err: unknown): {
  fieldErrors: PackageFormErrors;
  generalError: string;
} {
  const errObj = err as {
    response?: {
      data?: {
        errors?: Record<string, unknown>;
        error?: { code?: string; description?: string; message?: string };
        code?: string;
        message?: string;
        detail?: string;
        title?: string;
      };
    };
    message?: string;
  };

  const data = errObj?.response?.data;
  const fieldErrors: PackageFormErrors = {};

  if (data?.errors && typeof data.errors === 'object') {
    for (const [key, msgs] of Object.entries(data.errors)) {
      const msg = Array.isArray(msgs) ? msgs[0] : String(msgs);
      const lowerKey = key.toLowerCase();
      if (lowerKey === 'name') fieldErrors.name = msg;
      else if (lowerKey === 'price') fieldErrors.price = msg;
      else if (lowerKey === 'totalsessions') fieldErrors.totalSessions = msg;
      else if (lowerKey === 'durationmonths') fieldErrors.durationMonths = msg;
      else if (lowerKey === 'categoryid') fieldErrors.categoryId = msg;
      else if (lowerKey === 'status') fieldErrors.status = msg;
      else if (lowerKey === 'effectivestartdate') fieldErrors.effectiveStartDate = msg;
      else if (lowerKey === 'description') fieldErrors.description = msg;
      else fieldErrors.general = msg;
    }
  }

  const rawDesc =
    data?.error?.description ||
    data?.error?.message ||
    data?.detail ||
    data?.message ||
    data?.title ||
    errObj?.message ||
    '';

  const formattedMsg = formatErrorMessage(rawDesc);
  if (/chưa áp dụng|đang áp dụng|ngày tương lai|hiện tại|quá khứ|chờ áp dụng|ngày hiệu lực|ngày bắt đầu/i.test(rawDesc) || /effectivestartdate/i.test(rawDesc)) {
    fieldErrors.effectiveStartDate = rawDesc;
  }
  if (/số buổi/i.test(rawDesc) || /totalsessions/i.test(rawDesc)) {
    fieldErrors.totalSessions = rawDesc;
  }

  return {
    fieldErrors,
    generalError: formattedMsg,
  };
}

export function parseSalaryFormulaBackendError(err: unknown): {
  fieldErrors: Record<string, string>;
  generalError: string;
  isCannotModifyInUse?: boolean;
} {
  const fieldErrors: Record<string, string> = {};
  if (!err || typeof err !== 'object') {
    return { fieldErrors, generalError: 'Đã có lỗi xảy ra. Vui lòng thử lại.' };
  }

  const errObj = err as any;
  const data = errObj.response?.data;
  const errorCode = data?.error?.code || data?.code;

  let isCannotModifyInUse = false;

  if (errorCode === 'SalaryFormula.NameAlreadyExists') {
    fieldErrors.name = 'Tên công thức tính lương đã tồn tại trong hệ thống.';
  } else if (errorCode === 'SalaryFormula.CannotModifyInUse') {
    isCannotModifyInUse = true;
  }

  if (data?.errors && typeof data.errors === 'object') {
    for (const [key, msgs] of Object.entries(data.errors)) {
      const msg = Array.isArray(msgs) ? msgs[0] : String(msgs);
      const lowerKey = key.toLowerCase();
      if (lowerKey === 'name') fieldErrors.name = msg;
      else if (lowerKey === 'targetrole') fieldErrors.targetRole = msg;
      else if (lowerKey === 'baseratetype') fieldErrors.baseRateType = msg;
      else if (lowerKey === 'baserate') fieldErrors.baseRate = msg;
      else if (lowerKey === 'standardworkdays') fieldErrors.standardWorkDays = msg;
      else if (lowerKey === 'priceperptsession') fieldErrors.pricePerPtSession = msg;
      else if (lowerKey === 'salescommissionpercent') fieldErrors.salesCommissionPercent = msg;
      else if (lowerKey === 'effectivedate') fieldErrors.effectiveDate = msg;
      else if (lowerKey === 'description') fieldErrors.description = msg;
      else fieldErrors.general = msg;
    }
  }

  const rawDesc =
    data?.error?.description ||
    data?.error?.message ||
    data?.detail ||
    data?.message ||
    data?.title ||
    errObj?.message ||
    '';

  const formattedMsg = formatErrorMessage(rawDesc);

  return {
    fieldErrors,
    generalError: formattedMsg,
    isCannotModifyInUse,
  };
}


export function parsePayrollPeriodBackendError(err: unknown): {
  generalError: string;
  isPeriodAlreadyConfirmed?: boolean;
  isNoActiveFormula?: boolean;
} {
  if (!err || typeof err !== 'object') {
    return { generalError: 'Đã có lỗi xảy ra. Vui lòng thử lại.' };
  }

  const errObj = err as any;
  const data = errObj.response?.data;
  const errorCode = data?.error?.code || data?.code;

  if (errorCode === 'Payroll.PeriodAlreadyConfirmed') {
    return {
      generalError: 'Kỳ tính lương này đã được chốt và khóa. Không thể tính lại hoặc sửa đổi.',
      isPeriodAlreadyConfirmed: true,
    };
  }

  if (errorCode === 'Payroll.NoActiveEmployeesFound') {
    return {
      generalError: 'Không tìm thấy nhân viên nào đang hoạt động để tính lương.',
    };
  }

  if (errorCode === 'Payroll.NoActiveFormulaFound') {
    return {
      generalError: 'Chưa có công thức tính lương khả dụng cho nhân viên. Vui lòng thiết lập công thức trước.',
      isNoActiveFormula: true,
    };
  }

  if (errorCode === 'Violation.PayrollPeriodClosed') {
    return {
      generalError: 'Thời gian vi phạm thuộc kỳ tính lương đã chốt. Không thể tạo hoặc chỉnh sửa biên bản.',
    };
  }

  const rawDesc =
    data?.error?.description ||
    data?.error?.message ||
    data?.detail ||
    data?.message ||
    data?.title ||
    errObj?.message ||
    '';

  return {
    generalError: formatErrorMessage(rawDesc),
  };
}

export function parseKpiBackendError(err: unknown): {
  fieldErrors: Record<string, string>;
  generalError: string;
} {
  const fieldErrors: Record<string, string> = {};
  if (!err || typeof err !== 'object') {
    return { fieldErrors, generalError: 'Đã có lỗi xảy ra. Vui lòng thử lại.' };
  }

  const errObj = err as any;
  const data = errObj.response?.data;
  const errorCode = data?.error?.code || data?.code;

  if (errorCode && KPI_ERROR_MESSAGES[errorCode]) {
    const message = KPI_ERROR_MESSAGES[errorCode];
    if (errorCode === 'KpiTemplate.NameExists') {
      fieldErrors.name = message;
    }
    if (errorCode === 'EmployeeKpi.EmptyEmployees' || errorCode === 'EmployeeKpi.RoleMismatch') {
      fieldErrors.employeeIds = message;
    }
    return {
      fieldErrors,
      generalError: message,
    };
  }

  const rawDesc =
    data?.error?.description ||
    data?.error?.message ||
    data?.detail ||
    data?.message ||
    data?.title ||
    errObj?.message ||
    '';

  return {
    fieldErrors,
    generalError: formatErrorMessage(rawDesc),
  };
}
