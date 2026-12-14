import { AppError } from "@/lib/errors";
import { updateMessageSchema } from "@/lib/validation";
import { errorResponse } from "@/server/http/respond";
import { deleteAnalysis, getAnalysis, updateApplicationMessage } from "@/server/repositories/analyses";
import { requireApiUser } from "@/server/session";

/** Szczegóły analizy — tylko właściciel. Cudza lub nieistniejąca analiza → 404. */
export async function GET(request: Request, ctx: RouteContext<"/api/analyses/[id]">) {
  try {
    const user = await requireApiUser(request);
    const { id } = await ctx.params;
    const analysis = await getAnalysis(user.id, id);
    if (!analysis) throw new AppError("NOT_FOUND");
    return Response.json({ analysis });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/analyses/[id]">) {
  try {
    const user = await requireApiUser(request);
    const { id } = await ctx.params;
    let json: unknown;
    try {
      json = await request.json();
    } catch {
      throw new AppError("VALIDATION", "Nieprawidłowy format żądania.");
    }
    const { applicationMessage } = updateMessageSchema.parse(json);
    await updateApplicationMessage(user.id, id, applicationMessage);
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/analyses/[id]">) {
  try {
    const user = await requireApiUser(request);
    const { id } = await ctx.params;
    await deleteAnalysis(user.id, id);
    return Response.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
