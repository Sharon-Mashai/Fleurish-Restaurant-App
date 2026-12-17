
interface PaystackApiResponse<T> {
  status: boolean;
  message: string;
  data: T;
}

interface PaystackInitializationData {
  authorization_url: string;
  access_code: string;
  reference: string;
}

export interface PaystackVerifiedTransaction {
  id: number;
  status: string;
  reference: string;
  amount: number;
  currency: string;
  channel: string;
  paid_at: string | null;
}

const PAYSTACK_API_URL = "https://api.paystack.co";

const getSecretKey = (): string => {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey) {
    throw new Error("PAYSTACK_NOT_CONFIGURED");
  }

  return secretKey;
};

const getPaystackData = async <T>(
  response: Response,
): Promise<T> => {
  let result: PaystackApiResponse<T>;

  try {
    result = (await response.json()) as PaystackApiResponse<T>;
  } catch {
    throw new Error("PAYSTACK_REQUEST_FAILED");
  }

  if (!response.ok || result.status !== true || !result.data) {
    throw new Error("PAYSTACK_REQUEST_FAILED");
  }

  return result.data;
};

export const initializePaystackTransaction = async (
  email: string,
  amountInCents: number,
  reference: string,
  orderId: number,
): Promise<PaystackInitializationData> => {
  const secretKey = getSecretKey();
  const callbackUrl = process.env.PAYSTACK_CALLBACK_URL;

  if (!callbackUrl || !callbackUrl.startsWith("https://")) {
    throw new Error("PAYSTACK_CALLBACK_URL_NOT_CONFIGURED");
  }

  const response = await fetch(
    `${PAYSTACK_API_URL}/transaction/initialize`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        amount: amountInCents,
        currency: "ZAR",
        reference,
        callback_url: callbackUrl,
        channels: ["card"],
        metadata: {
          orderId,
        },
      }),
    },
  );

  return getPaystackData<PaystackInitializationData>(response);
};

export const verifyPaystackTransaction = async (
  reference: string,
): Promise<PaystackVerifiedTransaction> => {
  const secretKey = getSecretKey();

  const response = await fetch(
    `${PAYSTACK_API_URL}/transaction/verify/${encodeURIComponent(reference)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${secretKey}`,
      },
    },
  );

  return getPaystackData<PaystackVerifiedTransaction>(response);
};
