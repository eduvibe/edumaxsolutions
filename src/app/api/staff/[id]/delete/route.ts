// POST /api/staff/:id/delete — super-admin removes an already-revoked staff identity.
import { deleteRevokedStaff, requireBravoStaff } from "@/lib/bravo/staff";
import { jsonNoStore } from "@/lib/bravo/http";
import { getBravoDb } from "@/lib/bravo/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireBravoStaff(req, getBravoDb());
  if ("error" in auth) return auth.error;
  if (!auth.ctx.isSuperAdmin) return jsonNoStore({ error: "forbidden", message: "Super admin required" }, 403);

  const { id } = await ctx.params;
  const deleted = await deleteRevokedStaff(getBravoDb(), decodeURIComponent(id));
  if (!deleted) return jsonNoStore({ error: "not_deletable", message: "Revoke the account first, or confirm that it still exists." }, 409);
  return jsonNoStore({ ok: true });
}
