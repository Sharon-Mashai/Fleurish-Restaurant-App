
import api from "./api";

export interface DashboardSummary {
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  totalRevenue: number | string;
  paidOrders: number;
}

export interface OrdersByStatus {
  status: string;
  count: number;
}

export interface RevenueByDay {
  date: string;
  revenue: number | string;
}

export interface BestSellingItem {
  itemName: string;
  quantitySold: number;
  totalSales: number | string;
}

export interface DashboardAnalytics {
  summary: DashboardSummary;
  ordersByStatus: OrdersByStatus[];
  revenueByDay: RevenueByDay[];
  bestSellingItems: BestSellingItem[];
}

export interface DashboardAnalyticsResponse {
  status: "success";
  data: {
    analytics: DashboardAnalytics;
  };
}

export const getDashboardAnalytics =
  async (): Promise<DashboardAnalyticsResponse> => {
    const response = await api.get<DashboardAnalyticsResponse>(
      "/admin/analytics",
    );

    return response.data;
  };
