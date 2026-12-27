
import api from "./api";

export interface CartItem {
  id: string | number;
  menuItemId: string | number;
  name: string;
  description: string | null;
  price: string | number;
  quantity: number;
  selectedCustomizations: CartExtra[];
  imageUrl: string | null;
  lineTotal: string | number;
}

export interface CartExtra {
  type: "extra";
  id: string;
  name: string;
  price: string;
}

export interface CartData {
  id: string | number;
  items: CartItem[];
  subtotal: string | number;
  itemCount: number;
}

export interface CartResponse {
  status: "success";
  message: string;
  data: CartData;
}

export interface AddToCartPayload {
  menuItemId: number;
  quantity: number;
  selectedExtras?: string[];
}

export const getCart = async (): Promise<CartResponse> => {
  const response = await api.get<CartResponse>("/customer/cart");
  return response.data;
};

export const addToCart = async (
  payload: AddToCartPayload,
): Promise<CartResponse> => {
  const response = await api.post<CartResponse>(
    "/customer/cart/items",
    payload,
  );
  return response.data;
};

export const updateCartItem = async (
  cartItemId: string | number,
  quantity?: number,
  selectedExtras?: string[],
): Promise<CartResponse> => {
  const response = await api.patch<CartResponse>(
    `/customer/cart/items/${cartItemId}`,
    { quantity, selectedExtras },
  );
  return response.data;
};

export const removeCartItem = async (
  cartItemId: string | number,
): Promise<CartResponse> => {
  const response = await api.delete<CartResponse>(
    `/customer/cart/items/${cartItemId}`,
  );
  return response.data;
};

export const clearCart = async (): Promise<CartResponse> => {
  const response = await api.delete<CartResponse>("/customer/cart");
  return response.data;
};
