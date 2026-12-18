import { logout } from "@/lib/auth/login";
import { requireSession } from "@/lib/auth/session";
import { assertSameOrigin, errorResponse } from "@/lib/http";

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    await requireSession();
    await logout();
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}
