import { login } from "@/lib/auth/login";
import { assertSameOrigin, errorResponse, readJson } from "@/lib/http";

export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    const actor = await login(await readJson(request));
    return Response.json({ user: { id: actor.id, role: actor.role, fullName: actor.fullName } });
  } catch (error) {
    return errorResponse(error);
  }
}
