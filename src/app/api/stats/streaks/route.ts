import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getStreaksForUser } from "@/lib/streak";
import { parsePerspective, parseSeason } from "@/lib/api";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sp = new URL(req.url).searchParams;
    const season = parseSeason(sp.get("season"));
    const perspective = parsePerspective(sp.get("perspective"));
    const payload = await getStreaksForUser(session.user.id, season, perspective);
    return NextResponse.json(payload);
  } catch (e) {
    console.error("streaks route failed", e);
    return NextResponse.json(
      { error: "Failed to fetch streaks" },
      { status: 500 }
    );
  }
}
