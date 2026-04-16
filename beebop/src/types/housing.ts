// Core enums

export type ListingType = "shortlet" | "sale" | "rent" | "student";

export type StudentUnitType =
  | "studio"
  | "two_man"
  | "three_man"
  | "four_man"
  | "five_man"
  | "six_man";

export interface StudentRoomInput {
  unit_type: StudentUnitType;
  label?: string | null;
  total_beds: number;
  beds_available: number;
  price_per_bed?: number | null;
  notes?: string | null;
}

export interface StudentRoom extends StudentRoomInput {
  id: string;
  property_id: string;
  created_at: string;
  updated_at: string;
}
export type PropertyStatus = "draft" | "active" | "under_offer" | "sold" | "delisted";
export type PricePeriod = "per_night" | "per_year" | "total";
export type ListingSource = "owner_self_serve" | "broker_uploaded" | "internal_ops";
export type TrustTier = "bronze" | "silver" | "gold";
export type VerificationStatus =
  | "unverified"
  | "pending"
  | "in_review"
  | "verified"
  | "rejected"
  | "expired";
export type VerificationCheckType =
  | "landlord_identity"
  | "property_visit"
  | "beacon_validation"
  | "walkthrough_capture"
  | "utilities_audit"
  | "service_charge_audit"
  | "title_review"
  | "agis_search"
  | "encumbrance_check"
  | "document_custody";
export type VerificationCheckStatus =
  | "pending"
  | "in_progress"
  | "passed"
  | "failed"
  | "waived";
export type TitleStatus =
  | "unknown"
  | "owner_claimed"
  | "under_review"
  | "agis_verified"
  | "issue_found";
export type EncumbranceStatus =
  | "unknown"
  | "not_checked"
  | "clear"
  | "encumbered"
  | "disputed";
export type DocumentCustodyStatus =
  | "not_applicable"
  | "not_collected"
  | "pending_intake"
  | "in_custody"
  | "released"
  | "returned";
export type DocumentType =
  | "certificate_of_occupancy"
  | "deed_of_assignment"
  | "survey_plan"
  | "power_of_attorney"
  | "building_approval"
  | "service_charge_schedule"
  | "tenancy_agreement"
  | "means_of_id"
  | "other";
export type TrustEventType =
  | "listing_submitted"
  | "verification_requested"
  | "verification_started"
  | "tier_changed"
  | "visit_completed"
  | "walkthrough_published"
  | "title_cleared"
  | "encumbrance_flagged"
  | "documents_received"
  | "documents_released"
  | "escrow_enabled"
  | "escrow_disabled";
export type HousingBookingStatus =
  | "pending_payment"
  | "confirmed"
  | "checked_in"
  | "completed"
  | "cancelled";

// Property

export interface PropertyPhoto {
  url: string;
  caption?: string;
}

export interface HousingProperty {
  id: string;
  owner_id?: string | null;
  listing_type: ListingType;
  status: PropertyStatus;
  listing_source?: ListingSource;
  title: string;
  address: string;
  area: string;
  city: string;
  lat?: number | null;
  lng?: number | null;
  price: number;
  price_period: PricePeriod;
  bedrooms: number;
  bathrooms: number;
  beds?: number | null;
  plot_size_sqm?: number | null;
  building_size_sqm?: number | null;
  description?: string | null;
  amenities?: string[] | null;
  photos: PropertyPhoto[];
  thumbnail_url?: string | null;
  verified: boolean;
  verification_date?: string | null;
  trust_tier?: TrustTier;
  verification_status?: VerificationStatus;
  verification_summary?: string | null;
  trust_public_note?: string | null;
  walkthrough_url?: string | null;
  walkthrough_generated_at?: string | null;
  service_charge_amount?: number | null;
  service_charge_currency?: string;
  title_status?: TitleStatus;
  encumbrance_status?: EncumbranceStatus;
  document_custody_status?: DocumentCustodyStatus;
  escrow_enabled?: boolean;
  agis_verified_at?: string | null;
  knowledge_document?: string | null;
  created_at: string;
  updated_at: string;
}

// Property specs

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

export interface HousingPropertyWithSpecs extends HousingProperty {
  specs?: HousingPropertySpecs | null;
}

// Trust model

export interface HousingVerificationCase {
  id: string;
  property_id: string;
  target_tier: TrustTier;
  status: VerificationStatus;
  requested_by?: string | null;
  assigned_to?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  expires_at?: string | null;
  summary?: string | null;
  internal_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface HousingVerificationCheck {
  id: string;
  verification_case_id: string;
  property_id: string;
  check_type: VerificationCheckType;
  status: VerificationCheckStatus;
  performed_by?: string | null;
  performed_at?: string | null;
  due_at?: string | null;
  evidence_urls?: string[] | null;
  findings?: Record<string, unknown> | null;
  summary?: string | null;
  created_at: string;
  updated_at: string;
}

export interface HousingPropertyDocument {
  id: string;
  property_id: string;
  verification_case_id?: string | null;
  document_type: DocumentType;
  document_name: string;
  issuer?: string | null;
  document_number?: string | null;
  file_url?: string | null;
  custody_status: DocumentCustodyStatus;
  received_at?: string | null;
  released_at?: string | null;
  held_by?: string | null;
  is_primary_title: boolean;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface HousingTrustEvent {
  id: string;
  property_id: string;
  verification_case_id?: string | null;
  event_type: TrustEventType;
  actor_id?: string | null;
  public_note?: string | null;
  internal_note?: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

// Owner profile

export type HousingOwnerRole = "owner" | "broker";
export type HousingOwnerKycStatus =
  | "unverified"
  | "pending"
  | "verified"
  | "rejected";

export interface HousingOwnerProfile {
  id: string;
  display_name: string;
  legal_name?: string | null;
  phone?: string | null;
  role: HousingOwnerRole;
  kyc_status: HousingOwnerKycStatus;
  kyc_submitted_at?: string | null;
  kyc_verified_at?: string | null;
  kyc_notes?: string | null;
  created_at: string;
  updated_at: string;
}

// Bookings

export interface HousingBooking {
  id: string;
  property_id: string;
  guest_name: string;
  guest_email: string;
  guest_phone: string;
  check_in: string;
  check_out: string;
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

// Escrow transactions

export type HousingTxType = "sale_purchase" | "rent_lease";

export type HousingTxStage =
  | "draft"
  | "reservation_pending"
  | "reservation_paid"
  | "kyc_pending"
  | "kyc_verified"
  | "legal_review"
  | "deposit_pending"
  | "deposit_paid"
  | "agreement_pending"
  | "final_payment_pending"
  | "perfection"
  | "completed"
  | "cancelled"
  | "refunded";

export type HousingTxEventType =
  | "transaction_created"
  | "stage_advanced"
  | "payment_initiated"
  | "payment_succeeded"
  | "payment_failed"
  | "kyc_submitted"
  | "kyc_approved"
  | "kyc_rejected"
  | "legal_review_started"
  | "legal_cleared"
  | "agreement_signed"
  | "funds_released"
  | "funds_refunded"
  | "cancelled";

export type HousingPartyDocType =
  | "government_id"
  | "proof_of_funds"
  | "employment_letter"
  | "tenant_reference"
  | "sale_agreement"
  | "tenancy_agreement"
  | "other";

export type HousingPartyDocStatus = "pending" | "approved" | "rejected";

export interface HousingTransaction {
  id: string;
  reference: string;
  tx_type: HousingTxType;
  property_id: string;
  owner_id?: string | null;
  buyer_id?: string | null;
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string;
  target_amount: number;
  reservation_amount: number;
  deposit_amount?: number | null;
  balance_amount?: number | null;
  currency: string;
  stage: HousingTxStage;
  escrow_balance: number;
  reservation_paid_at?: string | null;
  deposit_paid_at?: string | null;
  escrow_released_at?: string | null;
  cancelled_at?: string | null;
  completed_at?: string | null;
  refunded_at?: string | null;
  notes?: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface HousingEscrowEvent {
  id: string;
  transaction_id: string;
  event_type: HousingTxEventType;
  from_stage?: HousingTxStage | null;
  to_stage?: HousingTxStage | null;
  amount?: number | null;
  payment_reference?: string | null;
  actor_id?: string | null;
  public_note?: string | null;
  internal_note?: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface HousingPartyDocument {
  id: string;
  transaction_id: string;
  document_type: HousingPartyDocType;
  document_name: string;
  file_url?: string | null;
  status: HousingPartyDocStatus;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

// Site visits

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

// Chat

export type HousingMessageRole = "user" | "assistant";

export interface HousingChatMessage {
  id: string;
  role: HousingMessageRole;
  content: string;
  search_results?: HousingProperty[] | null;
  created_at: string;
}

// Conversations + leads

export type HousingConversationMode = "search" | "property";
export type HousingLeadStatus =
  | "new"
  | "qualifying"
  | "hot"
  | "booked"
  | "cold"
  | "closed";

export interface HousingConversation {
  id: string;
  anon_session_id: string;
  mode: HousingConversationMode;
  property_id?: string | null;
  buyer_id?: string | null;
  title?: string | null;
  last_message_at: string;
  message_count: number;
  lead_name?: string | null;
  lead_email?: string | null;
  lead_phone?: string | null;
  lead_intent?: string | null;
  lead_status: HousingLeadStatus;
  lead_owner?: string | null;
  lead_notes?: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface HousingConversationMessage {
  id: string;
  conversation_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface HousingSavedSearch {
  id: string;
  anon_session_id?: string | null;
  buyer_id?: string | null;
  label: string;
  query: string;
  filters: Record<string, unknown>;
  notify_phone?: string | null;
  notify_email?: string | null;
  created_at: string;
}

// Student vertical

export type StudentRoomType =
  | "self_contained"
  | "shared_room"
  | "single_room"
  | "ensuite"
  | "studio";

export type StudentLeaseTerm = "per_semester" | "per_session" | "per_year";

export type RoommateSleepSchedule = "early_bird" | "night_owl" | "flexible";
export type RoommateCleanliness = "very_tidy" | "tidy" | "relaxed";

export interface HousingCampus {
  id: string;
  name: string;
  short_code: string;
  city: string;
  state: string;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  term_starts?: string[] | null;
  website?: string | null;
  created_at: string;
}

export interface HousingStudentUnit {
  id: string;
  property_id: string;
  campus_id: string;
  room_type: StudentRoomType;
  lease_term: StudentLeaseTerm;
  occupancy: number;
  beds_available: number;
  distance_to_gate_m?: number | null;
  furnished: boolean;
  meals_included: boolean;
  gender_policy?: "male" | "female" | "mixed" | null;
  curfew?: string | null;
  included_utilities?: string[] | null;
  created_at: string;
  updated_at: string;
}

export interface HousingRoommateProfile {
  id: string;
  anon_session_id?: string | null;
  buyer_id?: string | null;
  campus_id: string;
  display_name: string;
  gender?: "male" | "female" | "other" | null;
  year_of_study?: number | null;
  course?: string | null;
  budget_max?: number | null;
  sleep_schedule?: RoommateSleepSchedule | null;
  cleanliness?: RoommateCleanliness | null;
  smoker: boolean;
  interests?: string[] | null;
  bio?: string | null;
  contact_phone?: string | null;
  contact_email?: string | null;
  published: boolean;
  created_at: string;
  updated_at: string;
}

// AI tool args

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
  check_in: string;
  check_out: string;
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
