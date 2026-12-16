import api from "./api";

export interface CustomerProfile {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  contact_number: string | null;
  role: "customer" | "admin";
  created_at: string;
  updated_at: string;
}

export interface UpdateProfilePayload {
  firstName?: string;
  lastName?: string;
  email?: string;
  contactNumber?: string | null;
}

export interface ProfileResponse {
  status: "success";
  message: string;
  data: CustomerProfile;
}

export const getCustomerProfile = async (): Promise<ProfileResponse> => {
  const response = await api.get<ProfileResponse>("/customer/profile");

  return response.data;
};

export const updateCustomerProfile = async (
  payload: UpdateProfilePayload,
): Promise<ProfileResponse> => {
  const response = await api.put<ProfileResponse>(
    "/customer/profile",
    payload,
  );

  return response.data;
};