import apiClient from '@/lib/api/core/client';
import { ENDPOINTS } from '@/lib/api/endpoints';

export interface MyUserProfile {
  id: string;
  email: string;
  fullName: string;
  phoneNumber?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  address?: string | null;
  avatarUrl?: string | null;
  status: string;
  emailVerifiedAt?: string | null;
  roles: string[];
  employeeInfo?: {
    employeeCode?: string;
    position?: string;
    hiredAt?: string;
    nationalId?: string | null;
    employmentStatus?: string;
  } | null;
}

export interface UpdateMyProfilePayload {
  fullName?: string;
  phoneNumber?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  address?: string | null;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface UpdateMyEmployeePayload {
  nationalId?: string | null;
}

interface ApiEnvelope<T> {
  success?: boolean;
  data?: T;
  message?: string;
}

export const userService = {
  getMyProfile: async (): Promise<MyUserProfile> => {
    const res = await apiClient.get<unknown, ApiEnvelope<MyUserProfile> | MyUserProfile>(
      ENDPOINTS.users.me,
    );
    return (res && typeof res === 'object' && 'data' in res && res.data ? res.data : res) as MyUserProfile;
  },

  updateMyProfile: async (payload: UpdateMyProfilePayload): Promise<{ data: MyUserProfile; message?: string }> => {
    const res = await apiClient.patch<unknown, ApiEnvelope<MyUserProfile>>(
      ENDPOINTS.users.updateMe,
      payload,
    );
    return {
      data: res.data as MyUserProfile,
      message: res.message,
    };
  },

  updateMyEmployeeProfile: async (payload: UpdateMyEmployeePayload): Promise<{ message?: string }> => {
    const res = await apiClient.patch<unknown, ApiEnvelope<unknown>>(
      ENDPOINTS.users.updateMyEmployee,
      payload,
    );
    return {
      message: res.message,
    };
  },

  uploadAvatar: async (file: File): Promise<{ avatarUrl: string; message?: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiClient.put<unknown, ApiEnvelope<{ avatarUrl: string }>>(
      ENDPOINTS.users.uploadAvatar,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
    return {
      avatarUrl: res.data?.avatarUrl || '',
      message: res.message,
    };
  },

  changePassword: async (payload: ChangePasswordPayload): Promise<{ message: string }> => {
    const res = await apiClient.put<unknown, ApiEnvelope<unknown>>(
      ENDPOINTS.users.changePassword,
      payload,
    );
    return {
      message: res.message || 'Đổi mật khẩu thành công.',
    };
  },
};

export default userService;
