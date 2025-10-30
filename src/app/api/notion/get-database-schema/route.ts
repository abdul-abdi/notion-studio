import { NextRequest, NextResponse } from "next/server";
import { getDatabaseSchema } from "@/lib/notion";

export async function POST(req: NextRequest) {
  try {
    const { token, databaseId } = await req.json();
    
    if (!token) {
      return NextResponse.json({ error: "Missing token" }, { status: 400 });
    }
    if (!databaseId) {
      return NextResponse.json({ error: "Missing databaseId" }, { status: 400 });
    }

    const schema = await getDatabaseSchema(token, databaseId);
    return NextResponse.json({ success: true, schema });
    
  } catch (error: any) {
    console.error("Schema fetch failed:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch database schema" }, 
      { status: 500 }
    );
  }
}
