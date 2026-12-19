import axios from 'axios';
import apiClient from '@/lib/api/core/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type {
  AuthApiResponse,
  AuthTokenData,
  ForgotPasswordRequest,
  LoginRequest,
  RefreshTokenRequest,
  RefreshTokenResponse,
  ResetPasswordRequest,
  VerifyOtpRequest,
} from '@/types/auth';

export const authService = {
  // Đăng nhập qua Route Handler BFF để set HttpOnly Cookie cho refreshToken
  login: async (payload: LoginRequest): Promise<AuthApiResponse<AuthTokenData>> => {
    const res = await axios.post<AuthApiResponse<AuthTokenData>>('/api/auth/login', payload);
    return res.data;
  },

  forgotPassword: (payload: ForgotPasswordRequest) =>
    apiClient.post<unknown, { message: string }>(ENDPOINTS.auth.forgotPassword, payload),

  verifyOtp: (payload: VerifyOtpRequest) =>
    apiClient.post<unknown, { token: string; expiresAt?: string }>(ENDPOINTS.auth.verifyOtp, {
      email: payload.email,
      otpCode: payload.otpCode ?? payload.otp,
    }),

  resetPassword: (payload: ResetPasswordRequest) =>
    apiClient.post<unknown, { email?: string; message?: string } | string>(ENDPOINTS.auth.resetPassword, {
      token: payload.token,
      newPassword: payload.newPassword,
    }),

  refreshToken: async (_payload?: RefreshTokenRequest): Promise<RefreshTokenResponse> => {
    const res = await axios.post<{ success: boolean; data: RefreshTokenResponse }>('/api/auth/refresh');
    return res.data.data;
  },

  getProfile: () =>
    apiClient.get<
      unknown,
      {
        userId?: string;
        email?: string;
        fullName?: string;
        roles?: string[];
        hasEmployeeProfile?: boolean;
      }
    >(ENDPOINTS.auth.profile),

  logout: async (_refreshToken?: string): Promise<{ message: string }> => {
    const res = await axios.post<{ success: boolean; message?: string }>('/api/auth/logout');
    return { message: res.data.message || 'Đăng xuất thành công' };
  },
};

export default authService;
