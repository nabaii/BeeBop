// ─── Product Catalog ────────────────────────────────────────────────────────

export type Unit = "kg" | "crate" | "bag" | "litre" | "piece" | "bunch";

export interface Product {
  id: string;
  name: string;
  category: string;
  unit: Unit;
  price_per_unit: number; // NGN
  minimum_order_quantity: number;
  stock_level: number;
  is_available: boolean;
  is_seasonal: boolean;
  season_start_month?: number; // 1–12
  season_end_month?: number;
  image_url?: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

// ─── Cart ────────────────────────────────────────────────────────────────────

export interface CartItem {
  product_id: string;
  product_name: string;
  quantity: number;
  unit: Unit;
  price_per_unit: number;
  subtotal: number;
}

export interface Cart {
  items: CartItem[];
  total: number;
  item_count: number;
}

// ─── Orders ──────────────────────────────────────────────────────────────────

export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "sourcing"
  | "in_transit"
  | "delivered"
  | "cancelled";

export interface OrderItem {
  product_id: string;
  product_name: string;
  quantity: number;
  unit: Unit;
  price_per_unit: number;
  subtotal: number;
}

export interface Order {
  id: string;
  user_id: string;
  items: OrderItem[];
  total_amount: number; // NGN
  status: OrderStatus;
  delivery_address: string;
  delivery_date?: string;
  payment_reference?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

// ─── Users ───────────────────────────────────────────────────────────────────

export type BusinessType = "restaurant" | "hotel" | "vendor" | "other";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  business_name?: string;
  business_type?: BusinessType;
  phone?: string;
  delivery_address?: string;
  created_at: string;
}

// ─── Chat ────────────────────────────────────────────────────────────────────

export type MessageRole = "user" | "assistant" | "tool";

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  created_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  title?: string | null;
  messages: ChatMessage[];
  cart: Cart;
  created_at: string;
  updated_at: string;
}

// ─── LLM Tool Calls ──────────────────────────────────────────────────────────

export interface SearchProductsArgs {
  query: string;
  category?: string;
  max_results?: number;
}

export interface CheckAvailabilityArgs {
  product_id: string;
  quantity: number;
}

export interface AddToCartArgs {
  product_id: string;
  quantity: number;
}

export interface GetCartSummaryArgs {
  // no args required
}

export interface PlaceOrderArgs {
  delivery_address: string;
  delivery_date?: string;
  notes?: string;
  customer_email?: string;
  customer_phone?: string;
}

// ─── Farmers & Sourcing ───────────────────────────────────────────────────────

export interface Farmer {
  id: string;
  name: string;
  contact_name: string;
  phone: string;
  email?: string;
  state: string;
  lga?: string;
  is_active: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface FarmerProduct {
  id: string;
  farmer_id: string;
  product_id: string;
  available_quantity: number;
  price_per_unit: number;
  lead_time_days: number;
  is_available: boolean;
  notes?: string;
  updated_at: string;
}

export interface SourcingAssignment {
  farmer_id: string;
  farmer_name: string;
  farmer_phone: string;
  quantity: number;
  price_per_unit: number;
  lead_time_days: number;
}

export interface SourcingSplit {
  product_id: string;
  product_name: string;
  quantity: number;
  unit: Unit;
  total_available: number;
  fully_covered: boolean;
  assignments: SourcingAssignment[];
}

export interface OrderSourcing {
  id: string;
  order_id: string;
  suggested_splits: SourcingSplit[];
  status: "pending" | "approved" | "rejected";
  approved_by?: string;
  approved_at?: string;
  notes?: string;
  created_at: string;
}

// ─── Payments ─────────────────────────────────────────────────────────────────

export interface PaystackInitResponse {
  authorization_url: string;
  access_code: string;
  reference: string;
}

export interface PaystackVerifyResponse {
  status: "success" | "failed" | "abandoned";
  reference: string;
  amount: number; // in kobo
  paid_at: string;
  metadata?: Record<string, unknown>;
}
