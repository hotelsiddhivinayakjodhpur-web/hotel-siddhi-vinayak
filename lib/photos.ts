/**
 * v2 photo library — curated REAL property photos (owner's "PERFECT PHOTOS"
 * set), resized to ≤1600 px WebP in public/images/v2. next/image serves
 * responsive variants. Room categories are never mixed.
 */
import type { Img } from "@/lib/images";

const P = (src: string, alt: string, width: number, height: number): Img => ({ src: `/images/v2/${src}`, alt, width, height });
const H = "Hotel Siddhi Vinayak, Jodhpur";

export const v2 = {
  heroNight: P("hero/rooftop-mehrangarh-night.webp", `Rooftop terrace at ${H} with Mehrangarh Fort lit up at night`, 1448, 1086),
  lobby: P("hero/reception-lobby.webp", `Reception and lobby at ${H}`, 1537, 1023),
  entrance: P("property/hotel-entrance.webp", `Entrance of ${H}`, 1023, 1537),
  building: P("property/hotel-building.webp", `${H} building on MG Hospital Road`, 1333, 2000),
  receptionDesk: P("property/reception-desk.webp", `24-hour front desk at ${H}`, 1536, 1024),
  receptionFront: P("property/reception-front.webp", `Lobby and lift at ${H}`, 1600, 900),
  corridor: P("property/corridor.webp", `Room corridor at ${H}`, 1536, 1024),
  terraceNight: P("rooftop/rooftop-terrace-night.webp", `Rooftop seating at night, ${H}`, 1448, 1086),
  parkingCars: P("parking/parking-cars-v2.webp", `Free in-house parking, 150 m walk from ${H}`, 1195, 1600),
  parkingDriveway: P("parking/parking-driveway-v2.webp", `In-house parking area of ${H}, 150 m from the hotel`, 1195, 1600),
  parkingEntry: P("parking/parking-entry-v2.webp", `Entry to the free in-house parking of ${H}`, 1195, 1600),
  parkingLane: P("parking/parking-lane-v2.webp", `Parking lane at ${H} in-house parking, Jodhpur`, 1195, 1600),
  rooftopDining: P("rooftop/rooftop-dining.webp", `Rooftop dining tables, ${H}`, 1448, 1086),
  fortViewDay: P("rooftop/mehrangarh-view-day.webp", `View of Mehrangarh Fort from the rooftop of ${H}`, 1448, 1086),
  terraceDay: P("rooftop/rooftop-terrace-day.webp", `Rooftop terrace by day with fort view, ${H}`, 1448, 1086),
  menu: P("rooftop/menu-card.webp", `Restaurant menu card, ${H}`, 1369, 1149),
};

export const roomPhotos: Record<string, Img[]> = {
  "super-deluxe-room": [
    P("super-deluxe-room/super-deluxe-01.webp", `Super Deluxe Room with queen bed and seating, ${H}`, 1537, 1023),
    P("super-deluxe-room/super-deluxe-02.webp", `Super Deluxe Room bed and wood-panel wall, ${H}`, 1537, 1023),
    P("super-deluxe-room/super-deluxe-03.webp", `Super Deluxe Room with sofa and TV, ${H}`, 1537, 1023),
    P("super-deluxe-room/super-deluxe-04.webp", `Super Deluxe Room with towel-swan welcome, ${H}`, 1450, 1085),
    P("super-deluxe-room/super-deluxe-05.webp", `Super Deluxe Room with feature wall, ${H}`, 1536, 1024),
    P("super-deluxe-room/super-deluxe-06.webp", `Super Deluxe Room with tufted headboard, ${H}`, 1537, 1023),
    P("super-deluxe-room/super-deluxe-07.webp", `Super Deluxe Room seating and TV, ${H}`, 1537, 1023),
    P("super-deluxe-room/super-deluxe-08.webp", `Super Deluxe Room with work chair, ${H}`, 1537, 1023),
    P("super-deluxe-room/super-deluxe-09.webp", `Super Deluxe Room with desk, ${H}`, 1537, 1023),
    P("super-deluxe-room/super-deluxe-bath.webp", `Super Deluxe Room bathroom, ${H}`, 1537, 1023),
  ],
  "deluxe-room": [
    P("deluxe-room/deluxe-01.webp", `Deluxe Room double bed, ${H}`, 1537, 1023),
    P("deluxe-room/deluxe-02.webp", `Deluxe Room with fresh linen, ${H}`, 1448, 1086),
    P("deluxe-room/deluxe-03.webp", `Deluxe Room interior, ${H}`, 1448, 1086),
    P("deluxe-room/deluxe-04.webp", `Deluxe Room bed and side tables, ${H}`, 1536, 1024),
    P("deluxe-room/deluxe-05.webp", `Deluxe Room with blue accent wall, ${H}`, 1448, 1086),
    P("deluxe-room/deluxe-06.webp", `Deluxe Room with wood panelling, ${H}`, 1448, 1086),
  ],
  "triple-deluxe-room": [
    P("triple-deluxe-room/triple-deluxe-01.webp", `Triple Deluxe Room with double and single bed, ${H}`, 1447, 1087),
    P("triple-deluxe-room/triple-deluxe-02.webp", `Triple Deluxe Room with sofa and beds, ${H}`, 1536, 1024),
    P("triple-deluxe-room/triple-deluxe-03.webp", `Triple Deluxe Room for three guests, ${H}`, 1536, 1024),
    P("triple-deluxe-room/triple-deluxe-04.webp", `Triple Deluxe Room with feature wallpaper, ${H}`, 1448, 1086),
    P("triple-deluxe-room/triple-deluxe-05.webp", `Triple Deluxe Room interior, ${H}`, 1449, 1085),
    P("triple-deluxe-room/triple-deluxe-06.webp", `Triple Deluxe Room with seating, ${H}`, 1535, 1024),
    P("triple-deluxe-room/triple-deluxe-bath.webp", `Triple Deluxe Room bathroom, ${H}`, 1536, 1024),
  ],
  "family-four-bed-room": [
    P("family-four-bed-room/family-01.webp", `Family Four Bed Room with two double beds, ${H}`, 1537, 1023),
    P("family-four-bed-room/family-02.webp", `Family Four Bed Room with sofa set, ${H}`, 1536, 1024),
    P("family-four-bed-room/family-03.webp", `Family Four Bed Room beds, ${H}`, 1196, 1315),
    P("family-four-bed-room/family-04.webp", `Family Four Bed Room seating area, ${H}`, 1536, 1024),
    P("family-four-bed-room/family-05.webp", `Family Four Bed Room overview, ${H}`, 1195, 1316),
    P("family-four-bed-room/family-bath.webp", `Family Four Bed Room bathroom, ${H}`, 1537, 1023),
  ],
};

export const roomCover = (slug: string): Img | undefined => roomPhotos[slug]?.[0];

export type V2GalleryImage = Img & { category: string };
export const v2GalleryCategories = ["All", "Rooms", "Rooftop", "Property", "Parking"] as const;
export const v2Gallery: V2GalleryImage[] = [
  { ...v2.heroNight, category: "Rooftop" },
  { ...roomPhotos["super-deluxe-room"][0], category: "Rooms" },
  { ...v2.lobby, category: "Property" },
  { ...roomPhotos["family-four-bed-room"][0], category: "Rooms" },
  { ...v2.fortViewDay, category: "Rooftop" },
  { ...roomPhotos["deluxe-room"][0], category: "Rooms" },
  { ...v2.entrance, category: "Property" },
  { ...roomPhotos["triple-deluxe-room"][0], category: "Rooms" },
  { ...v2.terraceNight, category: "Rooftop" },
  { ...roomPhotos["super-deluxe-room"][2], category: "Rooms" },
  { ...v2.receptionDesk, category: "Property" },
  { ...roomPhotos["super-deluxe-room"][3], category: "Rooms" },
  { ...v2.rooftopDining, category: "Rooftop" },
  { ...roomPhotos["triple-deluxe-room"][1], category: "Rooms" },
  { ...v2.corridor, category: "Property" },
  { ...roomPhotos["family-four-bed-room"][1], category: "Rooms" },
  { ...v2.terraceDay, category: "Rooftop" },
  { ...roomPhotos["deluxe-room"][1], category: "Rooms" },
  { ...v2.building, category: "Property" },
  { ...roomPhotos["super-deluxe-room"][5], category: "Rooms" },
  { ...roomPhotos["super-deluxe-room"][9], category: "Rooms" },
  { ...v2.receptionFront, category: "Property" },
  { ...v2.parkingCars, category: "Parking" },
  { ...v2.parkingDriveway, category: "Parking" },
  { ...v2.parkingEntry, category: "Parking" },
  { ...v2.parkingLane, category: "Parking" },
];
