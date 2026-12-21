import api from "./api";

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  contactNumber?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisteredUser {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  contact_number: string | null;
  role: string;
}

export interface AuthResponse {
  status: "success";
  message: string;
  data: {
    user: RegisteredUser;
    accessToken: string;
    refreshToken: string;
  };
}

export const registerUser = async (
  payload: RegisterPayload,
): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>(
    "/auth/register",
    payload,
  );

  return response.data;
};

export const loginUser = async (
  payload: LoginPayload,
): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>(
    "/auth/login",
    payload,
  );

  return response.data;
};

export const logoutUser = async (refreshToken: string): Promise<void> => {
  await api.post("/auth/logout", { refreshToken });
};
