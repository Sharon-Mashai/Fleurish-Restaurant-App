import api from "./api";

export interface CustomerOrder {
  id: number;
  status: string;
  paymentStatus: string;
  subtotal: number | string;
  deliveryFee: number | string;
  discount: number | string;
  total: number | string;
  createdAt: string;
  itemCount: number;
}

export interface CustomerOrderItem {
  id: number;
  menuItemId: number;
  itemName: string;
  unitPrice: number | string;
  quantity: number;
  selectedCustomizations: unknown;
  lineTotal: number | string;
  createdAt: string;
}

export interface CustomerOrderPayment {
  id: number;
  provider: string;
  amount: number | string;
  currency: string;
  status: string;
  paymentMethod: string | null;
  cardBrand: string | null;
  cardLastFour: string | null;
  paidAt: string | null;
  createdAt: string;
}

export interface CustomerOrderDetails extends CustomerOrder {
  addressId: number | null;
  recipientName: string;
  contactNumber: string;
  streetAddress: string;
  suburb: string;
  city: string;
  province: string;
  postalCode: string | null;
  country: string;
  specialInstructions: string | null;
  updatedAt: string;
  items: CustomerOrderItem[];
  payments: CustomerOrderPayment[];
}

export interface CustomerOrdersResponse {
  status: "success";
  message: string;
  data: CustomerOrder[];
}

export interface CustomerOrderResponse {
  status: "success";
  message: string;
  data: CustomerOrderDetails;
}

export const getCustomerOrders = async (): Promise<CustomerOrdersResponse> => {
  const response = await api.get<CustomerOrdersResponse>("/customer/orders");

  return response.data;
};

export const getCustomerOrderById = async (
  orderId: number,
): Promise<CustomerOrderResponse> => {
  const response = await api.get<CustomerOrderResponse>(
    `/customer/orders/${orderId}`,
  );

  return response.data;
};