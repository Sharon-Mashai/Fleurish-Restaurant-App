
import api from "./api";

export interface InitializeCheckoutPayload {
  addressId: number;
  specialInstructions?: string;
}

export interface CheckoutInitialization {
  orderId: number;
  amount: string;
  currency: string;
  reference: string;
  authorizationUrl: string;
  accessCode: string;
}

export interface InitializeCheckoutResponse {
  status: "success";
  message: string;
  data: CheckoutInitialization;
}

export interface VerifyCheckoutResponse {
  status: "success";
  message: string;
  data: {
    orderId: number;
    paymentStatus: string;
  };
}

export const initializeCheckout = async (
  payload: InitializeCheckoutPayload,
): Promise<InitializeCheckoutResponse> => {
  const response = await api.post<InitializeCheckoutResponse>(
    "/customer/checkout/initialize",
    payload,
  );

  return response.data;
};

export const verifyCheckoutPayment = async (
  reference: string,
): Promise<VerifyCheckoutResponse> => {
  const response = await api.post<VerifyCheckoutResponse>(
    "/customer/checkout/verify",
    { reference },
  );

  return response.data;
};