
import api from "./api";

export interface CartItem {
  id: string | number;
  menuItemId: string | number;
  name: string;
  description: string | null;
  price: string | number;
  quantity: number;
  selectedCustomizations: unknown[];
  imageUrl: string | null;
  lineTotal: string | number;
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
