import type { EmployeeDetail, UpdateEmployeePayload } from "@/types/employee";

export type EmployeeDetailTab = "general" | "trainer" | "schedule" | "notes";

export interface EmployeeEditFormState {
  fullName: string;
  email: string;
  position: string;
  phoneNumber: string;
  baseSalaryRate: number | string;
  dateOfBirth: string;
  gender: string;
  address: string;
  employmentStatus: string;
  specializationId: string;
  experienceYears: number | string;
  pricePerSession: number | string;
  description: string;
}

export interface EmployeeDetailToast {
  type: "success" | "error";
  message: string;
}

export const INITIAL_FORM_STATE: EmployeeEditFormState = {
  fullName: "",
  email: "",
  position: "",
  phoneNumber: "",
  baseSalaryRate: "",
  dateOfBirth: "",
  gender: "",
  address: "",
  employmentStatus: "ACTIVE",
  specializationId: "",
  experienceYears: "",
  pricePerSession: "",
  description: "",
};

export function formatPosition(pos?: string | null): string {
  if (!pos) return "—";
  const upper = pos.toUpperCase().trim();
  switch (upper) {
    case "TRAINER":
      return "Huấn luyện viên";
    case "RECEPTIONIST":
      return "Lễ tân";
    case "ADMIN":
      return "Quản trị viên";
    case "MANAGER":
      return "Quản lý";
    case "STAFF":
      return "Tạp vụ / Nhân viên";
    default:
      return pos;
  }
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return dateStr;
  }
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${day}/${month}/${year} • ${hours}:${minutes}`;
  } catch {
    return dateStr;
  }
}

export function formatSalary(val?: number | null): string {
  if (val === undefined || val === null) return "—";
  return new Intl.NumberFormat("vi-VN").format(val) + " ₫";
}

export function buildFormStateFromEmployee(
  emp: EmployeeDetail
): EmployeeEditFormState {
  return {
    fullName: emp.fullName || "",
    email: emp.email || "",
    position: (emp.position || "").toUpperCase(),
    phoneNumber: emp.phoneNumber || "",
    baseSalaryRate:
      emp.baseSalaryRate !== undefined && emp.baseSalaryRate !== null
        ? emp.baseSalaryRate
        : "",
    dateOfBirth: emp.dateOfBirth ? emp.dateOfBirth.split("T")[0] : "",
    gender: emp.gender || "",
    address: emp.address || "",
    employmentStatus: (emp.employmentStatus || "ACTIVE").toUpperCase(),
    specializationId: emp.trainerInfo?.specializationId || "",
    experienceYears:
      emp.trainerInfo?.experienceYears !== undefined &&
      emp.trainerInfo?.experienceYears !== null
        ? emp.trainerInfo.experienceYears
        : "",
    pricePerSession:
      emp.trainerInfo?.pricePerSession !== undefined &&
      emp.trainerInfo?.pricePerSession !== null
        ? emp.trainerInfo.pricePerSession
        : "",
    description: emp.trainerInfo?.description || "",
  };
}

export function validateEmployeeForm(
  form: EmployeeEditFormState
): Record<string, string> {
  const newErrors: Record<string, string> = {};

  if (!form.fullName.trim()) {
    newErrors.fullName = "Họ tên không được để trống.";
  }
  if (!form.email.trim()) {
    newErrors.email = "Email không được để trống.";
  }
  if (!form.position) {
    newErrors.position = "Vui lòng chọn vai trò làm việc.";
  }
  if (
    form.baseSalaryRate === "" ||
    isNaN(Number(form.baseSalaryRate)) ||
    Number(form.baseSalaryRate) < 0
  ) {
    newErrors.baseSalaryRate = "Mức lương cơ bản phải là số không âm.";
  }

  if (form.position === "TRAINER") {
    if (!form.specializationId) {
      newErrors.specializationId = "Vui lòng chọn chuyên môn huấn luyện viên.";
    }
    if (
      form.experienceYears === "" ||
      isNaN(Number(form.experienceYears)) ||
      Number(form.experienceYears) <= 0
    ) {
      newErrors.experienceYears = "Năm kinh nghiệm của huấn luyện viên phải lớn hơn 0.";
    }
  }

  return newErrors;
}

export function buildUpdateEmployeePayload(
  form: EmployeeEditFormState
): UpdateEmployeePayload {
  const payload: UpdateEmployeePayload = {
    fullName: form.fullName.trim(),
    email: form.email.trim(),
    position: form.position.toUpperCase(),
    baseSalaryRate: Number(form.baseSalaryRate),
    employmentStatus: form.employmentStatus.toUpperCase(),
    phoneNumber: form.phoneNumber.trim() || undefined,
    gender: form.gender || undefined,
    dateOfBirth: form.dateOfBirth || undefined,
    address: form.address.trim() || undefined,
  };

  if (form.position === "TRAINER") {
    payload.specializationId = form.specializationId;
    payload.experienceYears = Number(form.experienceYears);
    payload.pricePerSession =
      form.pricePerSession !== "" ? Number(form.pricePerSession) : undefined;
    payload.description = form.description.trim() || undefined;
  }

  return payload;
}

const BACKEND_ERROR_KEY_MAP: Record<string, keyof EmployeeEditFormState> = {
  fullname: "fullName",
  email: "email",
  phonenumber: "phoneNumber",
  position: "position",
  basesalaryrate: "baseSalaryRate",
  address: "address",
  specializationid: "specializationId",
  experienceyears: "experienceYears",
  pricepersession: "pricePerSession",
  salarycoefficient: "pricePerSession",
};

export function mapApiFieldErrors(
  rawErrors: Record<string, unknown>
): Record<string, string> {
  const mapped: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawErrors)) {
    const targetKey = BACKEND_ERROR_KEY_MAP[k.toLowerCase()];
    if (targetKey) {
      mapped[targetKey] = Array.isArray(v) ? String(v[0]) : String(v);
    }
  }
  return mapped;
}
