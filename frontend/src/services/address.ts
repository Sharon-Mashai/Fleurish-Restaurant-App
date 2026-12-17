
import api from "./api";

export type AddressLabel = "Home" | "Work" | "Other";

export interface CustomerAddress {
  id: number;
  user_id: number;
  label: AddressLabel;
  recipient_name: string;
  contact_number: string;
  street_address: string;
  suburb: string;
  city: string;
  province: string;
  postal_code: string | null;
  country: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface AddressPayload {
  label?: AddressLabel;
  recipientName: string;
  contactNumber: string;
  streetAddress: string;
  suburb: string;
  city: string;
  province: string;
  postalCode?: string | null;
  country?: string;
  isDefault?: boolean;
}

export type UpdateAddressPayload = Partial<AddressPayload>;

export interface AddressesResponse {
  status: "success";
  message: string;
  data: CustomerAddress[];
}

export interface AddressResponse {
  status: "success";
  message: string;
  data: CustomerAddress;
}

export interface AddressActionResponse {
  status: "success";
  message: string;
}

export const getCustomerAddresses = async (): Promise<AddressesResponse> => {
  const response = await api.get<AddressesResponse>("/customer/addresses");

  return response.data;
};

export const createCustomerAddress = async (
  payload: AddressPayload,
): Promise<AddressResponse> => {
  const response = await api.post<AddressResponse>(
    "/customer/addresses",
    payload,
  );

  return response.data;
};

export const updateCustomerAddress = async (
  addressId: number,
  payload: UpdateAddressPayload,
): Promise<AddressResponse> => {
  const response = await api.put<AddressResponse>(
    `/customer/addresses/${addressId}`,
    payload,
  );

  return response.data;
};

export const deleteCustomerAddress = async (
  addressId: number,
): Promise<AddressActionResponse> => {
  const response = await api.delete<AddressActionResponse>(
    `/customer/addresses/${addressId}`,
  );

  return response.data;
};

export const setDefaultCustomerAddress = async (
  addressId: number,
): Promise<AddressResponse> => {
  const response = await api.patch<AddressResponse>(
    `/customer/addresses/${addressId}/default`,
  );

  return response.data;
};
