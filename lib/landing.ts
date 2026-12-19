/**
 * SEO landing pages for high-intent local searches (Dec 2026 audit).
 * Every fact here comes from the hotel's own verified data (lib/config.ts,
 * lib/data.ts, About page distances). No prices are stated: rates are live
 * in Stayflexi. Keep claims factual — no "best/cheapest" superlatives.
 */
import type { Img } from "@/lib/images";
import { v2, roomPhotos } from "@/lib/photos";

export type LandingFaq = { q: string; a: string };
export type LandingPoint = { title: string; desc: string };
export type LandingDistance = { place: string; dist: string; time: string };

export type Landing = {
  slug: string;
  metaTitle: string;        // <= 60 chars; template appends nothing (absolute)
  metaDescription: string;  // <= 155 chars
  breadcrumb: string;
  h1: string;
  heroSubtitle: string;
  heroImage: string;
  intro: string[];          // answer-first paragraphs (AEO/GEO)
  pointsTitle: string;
  points: LandingPoint[];
  distances?: LandingDistance[];
  roomSlugs: string[];      // which room categories to feature
  photo: Img;
  faqs: LandingFaq[];
  ctaLine: string;
};

const station: LandingDistance = { place: "Jodhpur Railway Station (Jodhpur Junction)", dist: "≈ 350 m", time: "5 min walk" };
const airport: LandingDistance = { place: "Jodhpur Airport (JDH)", dist: "≈ 5 km", time: "20 min drive" };
const clock: LandingDistance = { place: "Clock Tower & Sardar Market", dist: "≈ 3 km", time: "12 min drive" };
const fort: LandingDistance = { place: "Mehrangarh Fort", dist: "≈ 4 km", time: "15 min drive" };
const thada: LandingDistance = { place: "Jaswant Thada", dist: "≈ 4.5 km", time: "15 min drive" };
const umaid: LandingDistance = { place: "Umaid Bhawan Palace", dist: "≈ 6 km", time: "20 min drive" };
const mgh: LandingDistance = { place: "M.G. Hospital", dist: "Opposite the hotel", time: "1–2 min walk" };

const bookingFaq: LandingFaq = {
  q: "How do I get the best rate?",
  a: "Book direct on this website, or message us on WhatsApp. Direct bookings carry no OTA commission, and the booking engine shows live rates and availability with instant confirmation.",
};

export const landings: Landing[] = [
  {
    slug: "hotel-near-jodhpur-railway-station",
    metaTitle: "Hotel Near Jodhpur Railway Station | 350 m Walk",
    metaDescription:
      "Hotel Siddhi Vinayak is about 350 m (5 min walk) from Jodhpur Railway Station. Clean AC rooms, 24-hour front desk, free Wi-Fi & parking. Book direct.",
    breadcrumb: "Hotel near Jodhpur Railway Station",
    h1: "Hotel near Jodhpur Railway Station, 350 m away",
    heroSubtitle: "Step off the train and reach your room in about five minutes, at any hour.",
    heroImage: v2.building.src,
    intro: [
      "Hotel Siddhi Vinayak is about 350 metres from Jodhpur Railway Station (Jodhpur Junction): roughly a 5-minute walk, or a 2-minute auto-rickshaw ride. We are on MG Hospital Road, opposite M.G. Hospital near Jalori Gate.",
      "Our front desk is open 24 hours, so late-night and early-morning train arrivals are welcome. Every room is air-conditioned, with free Wi-Fi, hot water and daily housekeeping, and free parking if you are driving (right outside the hotel, plus our own guest parking about 150 m away).",
    ],
    pointsTitle: "Why train travellers stay with us",
    points: [
      { title: "Walk from the platform", desc: "About 350 m from Jodhpur Junction. No long taxi ride after a long journey." },
      { title: "24-hour check-in help", desc: "The desk is staffed all night for late or early trains." },
      { title: "Early check-in", desc: "Complimentary from 9 AM to 12 noon when rooms are free; earlier arrivals can be arranged at a charge." },
      { title: "Station pickup on request", desc: "Heavy luggage or elders with you? WhatsApp us your train details and we'll arrange a paid pickup." },
    ],
    distances: [station, airport, clock, fort, umaid],
    roomSlugs: ["deluxe-room", "super-deluxe-room", "triple-deluxe-room", "family-four-bed-room"],
    photo: v2.receptionDesk,
    faqs: [
      { q: "How far is Hotel Siddhi Vinayak from Jodhpur Railway Station?", a: "About 350 metres. It is a 5-minute walk or a 2-minute auto-rickshaw ride from Jodhpur Junction." },
      { q: "Can I check in late at night after my train arrives?", a: "Yes. The front desk is open 24 hours, so you can check in at any time. Message us your train and arrival time so we can keep your room ready." },
      { q: "Is early check-in possible for morning trains?", a: "Early check-in between 9:00 AM and 12:00 noon is complimentary when a room is free. Between 5:00 and 9:00 AM it is charged at 30% of the room rent." },
      { q: "Do you offer pickup from Jodhpur station?", a: "Yes, a paid pickup can be arranged. Share your train details on WhatsApp or by phone in advance." },
      bookingFaq,
    ],
    ctaLine: "Arriving by train? Check today's live rates and book your room near the station.",
  },
  {
    slug: "budget-hotel-in-jodhpur",
    metaTitle: "Budget Hotel in Jodhpur | Clean AC Rooms, Book Direct",
    metaDescription:
      "Value-for-money hotel in central Jodhpur: clean AC rooms, free Wi-Fi & parking, 350 m from the railway station. Live rates, no OTA commission. Book direct.",
    breadcrumb: "Budget Hotel in Jodhpur",
    h1: "Budget hotel in Jodhpur with clean, air-conditioned rooms",
    heroSubtitle: "Good value without cutting corners: clean rooms, a central location and honest live rates.",
    heroImage: roomPhotos["deluxe-room"][0].src,
    intro: [
      "Hotel Siddhi Vinayak is a family-run, value-for-money hotel in central Jodhpur, about 350 m from the railway station. Our Deluxe Room is the most economical choice: a cosy air-conditioned room with a double bed, private bathroom, free Wi-Fi and daily housekeeping.",
      "We do not print fixed prices because rates change with dates and season. Tap “Check availability” to see today's live rate. Booking direct means no OTA commission is added.",
    ],
    pointsTitle: "What you get for your money",
    points: [
      { title: "Clean AC rooms", desc: "Every room has air conditioning, hot water round the clock, a TV and fresh linen." },
      { title: "Free extras", desc: "Free Wi-Fi throughout the hotel and free parking outside the hotel or at our own guest parking 150 m away." },
      { title: "Central location", desc: "Near the station, the old city and the Clock Tower market, so you save on taxis." },
      { title: "Pure-veg restaurant", desc: "In-house vegetarian meals and room service, with a rooftop that looks at Mehrangarh Fort." },
    ],
    distances: [station, clock, fort, airport],
    roomSlugs: ["deluxe-room", "super-deluxe-room"],
    photo: roomPhotos["deluxe-room"][1],
    faqs: [
      { q: "What is the room rate?", a: "Rates are dynamic and change with dates and demand. Tap Check availability to see the live rate for your dates, or WhatsApp us for the best available rate." },
      { q: "Which is the most affordable room?", a: "The Deluxe Room: 220 sq ft for 2 guests, with one double bed, AC, free Wi-Fi, TV and hot water." },
      { q: "Are there any hidden charges?", a: "No. The booking engine shows the full price before you pay. Our standard tariff is room-only (EP); meals can be added if you want them." },
      { q: "Is parking free?", a: "Yes, parking is free for guests: general parking right outside the hotel, plus our own guest parking about 150 metres away (2-minute walk). There is also an EV charging point." },
      bookingFaq,
    ],
    ctaLine: "See today's live rate for your dates and book direct with no commission added.",
  },
  {
    slug: "family-hotel-in-jodhpur",
    metaTitle: "Family Hotel in Jodhpur | Triple & Four-Bed Rooms",
    metaDescription:
      "Family-friendly hotel in Jodhpur with Triple Deluxe and Family Four Bed rooms, pure-veg food, room service and a 24-hour desk. 350 m from the station.",
    breadcrumb: "Family Hotel in Jodhpur",
    h1: "Family hotel in Jodhpur with rooms for 3 and 4 guests",
    heroSubtitle: "Space for the whole family, vegetarian food and a team that knows Jodhpur.",
    heroImage: roomPhotos["family-four-bed-room"][0].src,
    intro: [
      "Hotel Siddhi Vinayak is a family-run hotel in central Jodhpur that is built around families. The Family Four Bed Room (450 sq ft, two double beds) sleeps four, and the Triple Deluxe Room (one double + one single bed) suits three guests or a small family.",
      "Food in our restaurant is pure vegetarian, room service runs through the day, and the front desk is open 24 hours. For larger families or functions we can hold several rooms together: send a group inquiry.",
    ],
    pointsTitle: "Made easy for families",
    points: [
      { title: "Rooms for 3 and 4", desc: "Triple Deluxe and Family Four Bed rooms, so the family can stay together." },
      { title: "Vegetarian kitchen", desc: "Fresh Indian and Marwari vegetarian meals, served on the rooftop or in your room." },
      { title: "Safe, calm stay", desc: "24-hour front desk, valid photo ID for every adult, and a quiet family atmosphere." },
      { title: "Sightseeing planned", desc: "Our travel desk arranges taxis and day trips to the fort, palaces and lakes." },
    ],
    distances: [station, fort, umaid, clock],
    roomSlugs: ["family-four-bed-room", "triple-deluxe-room"],
    photo: roomPhotos["family-four-bed-room"][1],
    faqs: [
      { q: "Which room is best for a family of four?", a: "The Family Four Bed Room: 450 sq ft with two double beds, AC, Smart TV, mini fridge and space to spread out." },
      { q: "Which room suits three people?", a: "The Triple Deluxe Room, with one double bed and one single bed, sleeps three comfortably." },
      { q: "Is the food vegetarian?", a: "Yes. Our in-house restaurant serves only vegetarian Indian and Marwari food, with room service through the day." },
      { q: "Can we book several rooms together for a family function?", a: "Yes. Use the booking inquiry form or WhatsApp us with your dates and number of guests, and we will hold rooms together where available." },
      bookingFaq,
    ],
    ctaLine: "Planning a family trip? Check live rates, or send us your group size for several rooms.",
  },
  {
    slug: "hotel-near-mg-hospital-jodhpur",
    metaTitle: "Hotel Near MG Hospital Jodhpur | Opposite the Hospital",
    metaDescription:
      "Hotel Siddhi Vinayak is opposite M.G. Hospital, Jodhpur. Clean AC rooms for patients' families, 24-hour desk, veg food & room service. Book direct.",
    breadcrumb: "Hotel near MG Hospital Jodhpur",
    h1: "Hotel opposite M.G. Hospital, Jodhpur",
    heroSubtitle: "A clean, quiet room right across the road when your family needs you close by.",
    heroImage: v2.entrance.src,
    intro: [
      "Hotel Siddhi Vinayak is on MG Hospital Road in Medical Market, directly opposite M.G. Hospital, Jodhpur. Family members of patients can reach the hospital on foot in a minute or two, at any hour.",
      "Our front desk is open 24 hours, rooms are air-conditioned with hot water round the clock, and vegetarian meals are available from our kitchen or through room service. If you expect a longer stay, WhatsApp us and we will help you plan it.",
    ],
    pointsTitle: "Practical help for hospital visits",
    points: [
      { title: "Across the road", desc: "Opposite M.G. Hospital, so you can go back and forth quickly, day or night." },
      { title: "24-hour front desk", desc: "Late returns and early starts are no problem." },
      { title: "Home-style veg food", desc: "Freshly cooked vegetarian meals and room service through the day." },
      { title: "Near the station", desc: "About 350 m from Jodhpur Railway Station for family arriving by train." },
    ],
    distances: [mgh, station, airport, clock],
    roomSlugs: ["deluxe-room", "super-deluxe-room", "triple-deluxe-room"],
    photo: v2.receptionFront,
    faqs: [
      { q: "How far is the hotel from M.G. Hospital, Jodhpur?", a: "The hotel is directly opposite M.G. Hospital on MG Hospital Road, a 1–2 minute walk." },
      { q: "Can I check in or come back late at night?", a: "Yes. The front desk is staffed 24 hours." },
      { q: "Is food available at the hotel?", a: "Yes. Our in-house restaurant serves vegetarian meals, and room service is available through the day." },
      { q: "Can I extend my stay at short notice?", a: "Usually yes, subject to availability. Tell the front desk or WhatsApp us as early as you can." },
      bookingFaq,
    ],
    ctaLine: "Need a room close to M.G. Hospital? Check availability now or call the front desk.",
  },
  {
    slug: "hotel-near-mehrangarh-fort-jodhpur",
    metaTitle: "Hotel Near Mehrangarh Fort | Rooftop Fort View",
    metaDescription:
      "Stay 4 km (15 min) from Mehrangarh Fort, with a rooftop view of the fort lit up at night. Clean AC rooms, veg food, travel desk. Book direct.",
    breadcrumb: "Hotel near Mehrangarh Fort",
    h1: "Hotel near Mehrangarh Fort, with the fort on our skyline",
    heroSubtitle: "See Mehrangarh glow gold from our rooftop, then reach it in about 15 minutes.",
    heroImage: v2.heroNight.src,
    intro: [
      "Hotel Siddhi Vinayak is about 4 km from Mehrangarh Fort, roughly a 15-minute drive. Our rooftop terrace looks straight across the old city to the fort, which is lit up gold after dark.",
      "Jaswant Thada (≈ 4.5 km), the Clock Tower market (≈ 3 km) and Umaid Bhawan Palace (≈ 6 km) are also close, and our travel desk can arrange a taxi or a full sightseeing day.",
    ],
    pointsTitle: "A good base for the fort and old city",
    points: [
      { title: "Fort view from the rooftop", desc: "Morning chai or dinner with Mehrangarh on the skyline." },
      { title: "15 minutes to the fort", desc: "About 4 km by auto or taxi; we can book one for you." },
      { title: "Sightseeing desk", desc: "Day plans for the fort, Jaswant Thada, the blue lanes, lakes and Mandore." },
      { title: "Easy arrival", desc: "About 350 m from the railway station and 5 km from the airport." },
    ],
    distances: [fort, thada, clock, umaid, station],
    roomSlugs: ["super-deluxe-room", "deluxe-room", "triple-deluxe-room", "family-four-bed-room"],
    photo: v2.fortViewDay,
    faqs: [
      { q: "How far is Hotel Siddhi Vinayak from Mehrangarh Fort?", a: "About 4 km, roughly a 15-minute drive by auto-rickshaw or taxi." },
      { q: "Can I see Mehrangarh Fort from the hotel?", a: "Yes. Our rooftop terrace has a direct view of Mehrangarh Fort, which is lit up at night." },
      { q: "How far is the fort from Jodhpur Railway Station?", a: "The hotel is about 350 m from the station, and the fort is about 4 km from the hotel, so roughly 15–20 minutes by road from the station." },
      { q: "Can you arrange a sightseeing taxi?", a: "Yes. Our travel desk arranges taxis and day trips to Mehrangarh, Jaswant Thada, Umaid Bhawan, Mandore and more." },
      bookingFaq,
    ],
    ctaLine: "Stay close to the fort and wake up to the view. Check live rates for your dates.",
  },
];

export const landingBySlug = (slug: string) => landings.find((l) => l.slug === slug);
