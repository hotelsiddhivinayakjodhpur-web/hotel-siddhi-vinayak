import type { Metadata } from "next";
import { rooms } from "@/lib/data";
import { bookingMode, CHECK_IN_TIME, MAX_ROOMS } from "@/lib/booking/settings";
import { addDays, todayIST } from "@/lib/booking/rules";
import { BreadcrumbSchema } from "@/components/Schema";
import StayflexiBooking from "@/components/booking/StayflexiBooking";
import BookingFlow from "@/components/booking/BookingFlow";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({
  title: "Book Your Stay",
  description:
    "Book Hotel Siddhi Vinayak, Jodhpur directly online with real-time availability and instant confirmation. Secure online payment, or book on Call / WhatsApp for the best direct rate.",
  path: "/booking",
});
export const dynamic = "force-dynamic";

export default function BookingPage() {
  const mode = bookingMode();
  if (mode === "off") return <StayflexiBooking />;
  const today = todayIST();
  return (
    <>
      <BreadcrumbSchema items={[{ name: "Home", path: "/" }, { name: "Book Now", path: "/booking" }]} />
      <BookingFlow
        mode={mode}
        today={today}
        start={{ checkin: addDays(today, 1), checkout: addDays(today, 2) }}
        maxRooms={MAX_ROOMS}
        checkInTime={CHECK_IN_TIME}
        photos={rooms.map((r) => ({ name: r.name, image: r.image, bed: r.bed, size: r.size }))}
      />
    </>
  );
}
