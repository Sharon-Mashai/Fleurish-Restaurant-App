
import api from "./api";

export type AdminOrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "completed"
  | "cancelled";

export type AdminPaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "refunded";

export interface AdminOrderFilters {
  status?: AdminOrderStatus;
  paymentStatus?: AdminPaymentStatus;
}

export interface AdminOrder {
  id: number;
  userId: number;
  firstName: string;
  lastName: string;
  customerEmail: string;
  recipientName: string;
  contactNumber: string;
  streetAddress: string;
  suburb: string;
  city: string;
  province: string;
  postalCode: string | null;
  country: string;
  status: AdminOrderStatus;
  paymentStatus: AdminPaymentStatus;
  subtotal: number | string;
  deliveryFee: number | string;
  discount: number | string;
  total: number | string;
  specialInstructions: string | null;
  createdAt: string;
  updatedAt: string;
  itemCount: number;
}

export interface AdminOrderItem {
  id: number;
  menuItemId: number;
  itemName: string;
  unitPrice: number | string;
  quantity: number;
  selectedCustomizations: unknown;
  lineTotal: number | string;
  createdAt: string;
}

export interface AdminOrderPayment {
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
  updatedAt: string;
}

export interface AdminOrderDetails extends AdminOrder {
  customerContactNumber: string | null;
  addressId: number | null;
  items: AdminOrderItem[];
  payments: AdminOrderPayment[];
}

export interface AdminOrdersResponse {
  status: "success";
  data: {
    orders: AdminOrder[];
  };
}

export interface AdminOrderResponse {
  status: "success";
  data: {
    order: AdminOrderDetails;
  };
}

export const getAdminOrders = async (
  filters: AdminOrderFilters = {},
): Promise<AdminOrdersResponse> => {
  const response = await api.get<AdminOrdersResponse>("/admin/orders", {
    params: filters,
  });

  return response.data;
};

export const getAdminOrderById = async (
  orderId: number,
): Promise<AdminOrderResponse> => {
  const response = await api.get<AdminOrderResponse>(
    `/admin/orders/${orderId}`,
  );

  return response.data;
};