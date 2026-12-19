export interface User {
  id: number;
  email: string;
  full_name: string;
  role: string;
  created_at: string;
}

export interface Transaction {
  id: number;
  time_feature: number;
  amount: number;
  risk_score: number;
  prediction_label: "NORMAL" | "SUSPICIOUS";
  model_version: string;
  source: string;
  created_at: string;
}

export interface FraudAlert {
  id: number;
  transaction_id: number;
  review_status: "PENDING" | "REVIEWED_SAFE" | "CONFIRMED_SUSPICIOUS";
  reviewer_notes: string | null;
  updated_at: string;
}

export interface AnalyticsSummary {
  total_transactions: number;
  normal_transactions: number;
  suspicious_transactions: number;
  suspicious_percentage: number;
  best_model: string | null;
  model_metrics: Array<Record<string, string | number>>;
}