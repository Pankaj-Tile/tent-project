export interface UserResponse {
  id: number;
  name: string;
  email: string;
  mobileNumber: string;
  address: string;
  username: string;
  role: string;
}

export interface AdminUserResponse {
  id: number;
  name: string;
  email: string;
  mobileNumber: string;
  address: string;
  username: string;
  role: string;
  status: string;
  isSuperAdmin: boolean;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  username: string;
  role: string;
  refreshToken: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  mobileNumber: string;
  address: string;
  username: string;
  password: string;
  role: string;
}

export interface ChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

export interface UpdateUserStatusRequest {
  status: string;
}
