import { requireRole } from "@/lib/auth/session";
import { listMyBookings } from "@/lib/data/bookings";
import { errorResponse } from "@/lib/http";

export async function GET(): Promise<Response> {
  try {
    const actor = await requireRole("MEMBER");
    const bookings = await listMyBookings(actor);
    return Response.json({ bookings }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}
