/**
 * Booking Inquiry — shared types + option lists.
 *
 * This is a LEAD CAPTURE system, deliberately independent of the Stayflexi
 * booking engine. It NEVER checks availability and NEVER rejects an inquiry for
 * being "sold out": any number of rooms, guests or nights is accepted and the
 * Reservation Team verifies manually.
 *
 * These option lists are the single source of truth shared by the form UI and
 * the server-side validator, so the two can never drift apart.
 */

export const BOOKING_CATEGORIES = [
  "Individual Stay", "Family Stay", "Couple Stay", "Group Booking",
  "Corporate Booking", "Wedding Guests", "Conference", "School Tour",
  "College Tour", "Travel Agency", "Government Booking", "Religious Tour",
  "Medical Visit", "VIP Stay", "Long Stay", "Other",
] as const;

export const ROOM_PREFERENCES = [
  "Deluxe", "Super Deluxe", "Triple Deluxe", "Family Room", "No Preference",
] as const;

export const MEAL_PLANS = [
  "Room Only", "Breakfast", "MAP", "Full Board", "No Preference",
] as const;

export const TRANSPORTATION = [
  "Railway Pickup", "Airport Pickup", "Bus Stand Pickup", "Taxi Required",
  "Sightseeing Required", "Self Arrival",
] as const;

export const SPECIAL_OCCASIONS = [
  "Birthday", "Anniversary", "Wedding", "Corporate Event", "Conference",
  "Festival", "Other",
] as const;

export const PARKING_OPTIONS = [
  "Car", "SUV", "Tempo Traveller", "Bus", "No Vehicle",
] as const;

export const ACCESSIBILITY_OPTIONS = [
  "Wheelchair", "Ground Floor", "Lift Access", "Senior Citizen Assistance",
  "Medical Assistance",
] as const;

export const EXTRA_REQUIREMENTS = [
  "Extra Mattress", "Driver Accommodation", "Pet", "Laundry",
  "Room Decoration", "Cake", "Flower Decoration", "Welcome Drink",
  "Late Checkout", "Early Check-in",
] as const;

export const BUDGET_RANGES = [
  "Under ₹2,000", "₹2,000–₹3,000", "₹3,000–₹5,000", "Above ₹5,000",
  "Flexible", "No Preference",
] as const;

export const CONTACT_METHODS = ["Call", "WhatsApp", "Email"] as const;
export const CONTACT_TIMES = ["Morning", "Afternoon", "Evening", "Anytime"] as const;

export const HOW_FOUND_US = [
  "Google Search", "Google Maps", "Instagram", "Facebook", "YouTube",
  "WhatsApp", "Returning Guest", "Friend", "Travel Agent", "OTA", "Other",
] as const;

/** Rooms dropdown: 1–20. Not an availability list — purely a convenience picker. */
export const ROOM_COUNTS = Array.from({ length: 20 }, (_, i) => i + 1);
export const ADULT_COUNTS = Array.from({ length: 60 }, (_, i) => i + 1);
export const CHILD_COUNTS = Array.from({ length: 21 }, (_, i) => i);

export type LeadTier = "Normal" | "Warm" | "Hot" | "VIP";
export type InquiryPriority = "Low" | "Medium" | "High" | "Urgent";

/** Attribution captured client-side and passed through untouched. */
export type InquiryTracking = {
  landing_page?: string;
  current_url?: string;
  referrer?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  gclid?: string;
  fbclid?: string;
  device_type?: string;
  browser?: string;
  os?: string;
  language?: string;
  session_id?: string;
};

/** The payload the form POSTs to /api/inquiry. */
export type InquiryInput = {
  // Mandatory
  full_name: string;
  mobile: string;
  checkin: string;
  checkout: string;
  rooms: number;
  adults: number;
  consent: boolean;

  // Optional — everything below
  whatsapp?: string;
  email?: string;
  city?: string;
  state?: string;
  country?: string;
  pin_code?: string;

  flexible_dates?: boolean;
  arrival_time?: string;
  preferred_checkin_time?: string;
  preferred_checkout_time?: string;

  children?: number;
  child_ages?: string;
  senior_citizens?: number;

  booking_category?: string;
  room_preference?: string[];
  meal_plan?: string;
  transportation?: string[];
  special_occasion?: string;

  gst_required?: boolean;
  company_name?: string;
  gst_number?: string;

  parking?: string[];
  accessibility?: string[];
  extra_requirements?: string[];
  budget_range?: string;

  preferred_contact_method?: string;
  preferred_contact_time?: string;
  how_found_us?: string;
  message?: string;

  tracking?: InquiryTracking;

  /** Honeypot — must stay empty. Bots fill it. */
  company_website?: string;
};

/** A fully-resolved inquiry row as stored in Supabase / used by email + GA4. */
export type BookingInquiry = InquiryInput & {
  lead_id: string;
  status: string;
  nights: number;
  total_guests: number;
  lead_score: number;
  lead_tier: LeadTier;
  inquiry_priority: InquiryPriority;
  estimated_revenue: number;
  created_at: string;
};

/** Whole nights between two ISO dates; 0 when unparseable or non-positive. */
export function nightsBetween(checkin: string, checkout: string): number {
  const a = Date.parse(checkin);
  const b = Date.parse(checkout);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  const n = Math.round((b - a) / 86_400_000);
  return n > 0 ? n : 0;
}

/** Adults + children + senior citizens. */
export function totalGuests(adults: number, children = 0, seniors = 0): number {
  return Math.max(0, adults) + Math.max(0, children) + Math.max(0, seniors);
}
