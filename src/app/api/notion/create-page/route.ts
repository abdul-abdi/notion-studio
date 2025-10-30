import { NextRequest, NextResponse } from "next/server";
import { createBasicPage, type IconInput } from "@/lib/notion";

export async function POST(req: NextRequest) {
  try {
    const { token, title, workspace, parentPageId, icon } = (await req.json()) as {
      token?: string;
      title?: string;
      workspace?: boolean;
      parentPageId?: string;
      icon?: IconInput;
    };

    if (!token) return NextResponse.json({ error: "Missing token" }, { status: 400 });
    if (!title) return NextResponse.json({ error: "Missing title" }, { status: 400 });

    const page = await createBasicPage({ token, title, workspace, parentPageId, icon });
    return NextResponse.json({ ok: true, page });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message ?? "Unknown error" }, { status: 500 });
  }
}
