export type Trip = {
  id: number;
  name: string;
  currency: string;
  archived: boolean | number;
  created_at: string;
  total_spent: number;
  transaction_count: number;
  participant_count: number;
};

export type Tag = {
  id: number;
  name: string;
  trip_id: number;
};

export type SplitType = 'equal' | 'exact' | 'percentage';
export type Category = 'food' | 'transport' | 'lodging' | 'activities' | 'other';

export type TransactionSplit = Tag & { value: number | null };

export type Transaction = {
  id: number;
  trip_id: number;
  amount: number;
  description: string;
  category: Category;
  split_type: SplitType;
  receipt_url: string | null;
  owner_tag_id: number;
  owner_name: string;
  occurred_at: string;
  splits: TransactionSplit[];
  split_tag_ids: number[];
};

export type Balance = {
  id: number;
  name: string;
  balance: number;
};

export type SettlementSuggestion = {
  from: Tag;
  to: Tag;
  amount: number;
};

export type SettlementRecord = {
  id: number;
  trip_id: number;
  from_tag_id: number;
  to_tag_id: number;
  amount: number;
  settled_at: string;
  from: Tag;
  to: Tag;
};

export type TripStats = {
  total_spent: number;
  transaction_count: number;
  average_transaction: number;
  by_category: { category: string; total: number }[];
  by_participant: { name: string; total: number }[];
  date_range: { start: string; end: string } | null;
};

export type ReceiptScanResult = {
  merchant: string | null;
  date: string | null;
  total: number | null;
  currency: string | null;
  line_items: { description: string; amount: number }[];
  confidence: 'high' | 'low';
};
