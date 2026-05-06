export interface User {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  is_active: boolean;
  is_verified: boolean;
  created_at: string;
}

export interface TokenBalance {
  user_id: string;
  balance: number;
  updated_at: string;
}

export interface Widget {
  id: string;
  user_id: string;
  widget_type: "analytics" | "text_generator" | "chart";
  title: string;
  config: Record<string, unknown>;
  token_cost: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LayoutItem {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
}

export interface DashboardLayout {
  user_id: string;
  layout: LayoutItem[];
  updated_at: string;
}

export interface Payment {
  id: string;
  amount_cents: number;
  currency: string;
  tokens_purchased: number;
  status: string;
  created_at: string;
}

export interface TokenTransaction {
  id: string;
  amount: number;
  transaction_type: string;
  description: string | null;
  reference_id: string | null;
  created_at: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface WidgetActionResult {
  job_id: string;
  status: string;
  tokens_consumed: number;
  remaining_balance: number;
}
