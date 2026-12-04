import { axiosClient } from "./axiosClient";

export interface LoginRequest {
  userName: string;
  password: string;
}

export interface LoginResponse {
  token: string;
}

export interface RegisterRequest {
  name: string;
  userName: string;
  password: string;
  rePassword: string;
  email: string;
  numberPhone: string;
  roleId: number;
  unitId: number;
  counterId: number;
}

export interface AuthMessageResponse {
  message: string;
}

export async function login(payload: LoginRequest): Promise<LoginResponse> {
  const response = await axiosClient.post<{
    token?: string;
    Token?: string;
  }>("/Auth/login", payload);
  const token = response.data.token ?? response.data.Token;

  if (!token?.trim()) {
    throw new Error("API đăng nhập không trả về access token.");
  }

  return { token };
}

export async function register(
  payload: RegisterRequest,
): Promise<RegisterRequest> {
  const response = await axiosClient.post<RegisterRequest>(
    "/Auth/register",
    payload,
  );
  return response.data;
}

export async function logout(): Promise<AuthMessageResponse> {
  const response = await axiosClient.post<AuthMessageResponse>("/Auth/logout");
  return response.data;
}

export async function forgotPassword(
  email: string,
): Promise<AuthMessageResponse> {
  const response = await axiosClient.post<AuthMessageResponse>(
    "/Auth/forgot-password",
    { email },
  );
  return response.data;
}

export async function verifyOtp(
  email: string,
  otp: string,
): Promise<AuthMessageResponse> {
  const response = await axiosClient.post<AuthMessageResponse>(
    "/Auth/verify-otp",
    { email, otp },
  );
  return response.data;
}

export async function resetPassword(payload: {
  email: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<AuthMessageResponse> {
  const response = await axiosClient.post<AuthMessageResponse>(
    "/Auth/reset-password",
    payload,
  );
  return response.data;
}
