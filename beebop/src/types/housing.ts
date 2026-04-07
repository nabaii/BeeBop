// ─── Enums ────────────────────────────────────────────────────────────────────

export type ListingType = "shortlet" | "sale" | "rent";
export type PropertyStatus = "draft" | "active" | "under_offer" | "sold" | "delisted";
export type PricePeriod = "per_night" | "per_year" | "total";
export type HousingBookingStatus =
  | "pending_payment"
  | "confirmed"
  | "checked_in"
  | "completed"
  | "cancelled";

// ─── Property ─────────────────────────────────────────────────────────────────

export interface PropertyPhoto {
  url: string;
  caption?: string;
}

export interface HousingProperty {
  id: string;
  owner_id?: string | null;
  listing_type: ListingType;
  status: PropertyStatus;
  title: string;
  address: string;
  area: string;           // neighbourhood
  city: string;
  lat?: number | null;
  lng?: number | null;
  price: number;          // NGN
  price_period: PricePeriod;
  bedrooms: number;
  bathrooms: number;
  plot_size_sqm?: number | null;
  building_size_sqm?: number | null;
  description?: string | null;
  amenities?: string[] | null;
  photos: PropertyPhoto[];
  thumbnail_url?: string | null;
  verified: boolean;
  verification_date?: string | null;
  knowledge_document?: string | null;
  created_at: string;
  updated_at: string;
}

// ─── Property Specs ───────────────────────────────────────────────────────────

export interface RoomSpec {
  name: string;
  width_m?: number;
  length_m?: number;
  height_m?: number;
  flooring?: string;
  windows?: number;
  notes?: string;
}

export interface PowerSpec {
  grid_hrs_avg?: number;
  generator_kva?: number;
  inverter?: boolean;
  solar?: boolean;
  avg_monthly_bill?: number;
}

export interface WaterSpec {
  source?: string;
  borehole_depth_m?: number;
  storage_liters?: number;
  pressure?: "poor" | "fair" | "good" | "excellent";
}

export interface SecuritySpec {
  gated_estate?: boolean;
  guards_24hr?: boolean;
  cctv?: boolean;
  perimeter_wall_m?: number;
  electric_fence?: boolean;
}

export interface ParkingSpec {
  covered_slots?: number;
  open_slots?: number;
}

export interface InternetSpec {
  fibre?: boolean;
  providers?: string[];
  avg_speed_mbps?: number | null;
}

export interface FinishesSpec {
  wall_finish?: string;
  ceiling_type?: string;
  kitchen_fittings?: string;
  bathroom_fittings?: string;
}

export interface CompoundSpec {
  boys_quarter?: boolean;
  bq_rooms?: number;
  garden?: boolean;
  swimming_pool?: boolean;
  fence_type?: string;
}

export interface AccessSpec {
  road_type?: string;
  road_condition?: string;
  nearest_major_road?: string;
  flood_risk?: boolean;
}

export interface NeighbourhoodSpec {
  nearby_schools?: string[];
  hospitals?: string[];
  markets?: string[];
  landmarks?: string[];
  noise_level?: "very low" | "low" | "moderate" | "high";
}

export interface HousingPropertySpecs {
  id: string;
  property_id: string;
  rooms?: RoomSpec[] | null;
  power?: PowerSpec | null;
  water?: WaterSpec | null;
  security?: SecuritySpec | null;
  parking?: ParkingSpec | null;
  internet?: InternetSpec | null;
  finishes?: FinishesSpec | null;
  compound?: CompoundSpec | null;
  access?: AccessSpec | null;
  neighbourhood?: NeighbourhoodSpec | null;
  created_at: string;
  updated_at: string;
}

// Property with specs joined
export interface HousingPropertyWithSpecs extends HousingProperty {
  specs?: HousingPropertySpecs | null;
}

// ─── Bookings ─────────────────────────────────────────────────────────────────

export interface HousingBooking {
  id: string;
  property_id: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  check_in: string;   // ISO date
  check_out: string;  // ISO date
  nights: number;
  price_per_night: number;
  total_amount: number;
  service_fee: number;
  status: HousingBookingStatus;
  payment_reference?: string | null;
  escrow_released: boolean;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

// ─── Site Visit Request ───────────────────────────────────────────────────────

export interface VisitRequest {
  id: string;
  property_id: string;
  requester_name: string;
  requester_email?: string | null;
  requester_phone: string;
  preferred_date?: string | null;
  status: "pending" | "scheduled" | "completed" | "cancelled";
  notes?: string | null;
  created_at: string;
}

// ─── Chat ─────────────────────────────────────────────────────────────────────

export type HousingMessageRole = "user" | "assistant";

export interface HousingChatMessage {
  id: string;
  role: HousingMessageRole;
  content: string;
  // Only on assistant messages returned from search
  search_results?: HousingProperty[] | null;
  created_at: string;
}

// ─── AI Tool Args ─────────────────────────────────────────────────────────────

export interface SearchPropertiesArgs {
  query: string;
  listing_type?: ListingType;
  area?: string;
  city?: string;
  min_price?: number;
  max_price?: number;
  bedrooms?: number;
  max_results?: number;
}

export interface GetPropertyDetailsArgs {
  property_id: string;
}

export interface CheckAvailabilityArgs {
  property_id: string;
  check_in: string;  // YYYY-MM-DD
  check_out: string; // YYYY-MM-DD
}

export interface InitiateBookingArgs {
  property_id: string;
  check_in: string;
  check_out: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  notes?: string;
}

export interface RequestSiteVisitArgs {
  property_id: string;
  requester_name: string;
  requester_phone: string;
  requester_email?: string;
  preferred_date?: string;
  notes?: string;
}
