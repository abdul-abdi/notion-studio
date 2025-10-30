import { NextRequest, NextResponse } from "next/server";
import { createDatabaseEntry, type IconInput } from "@/lib/notion";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { token, databaseId, values, title, icon } = body;

    // Basic validation
    if (!token) {
      return NextResponse.json({ error: "Missing token" }, { status: 400 });
    }
    if (!databaseId) {
      return NextResponse.json({ error: "Missing databaseId" }, { status: 400 });
    }
    if (!values || typeof values !== "object") {
      return NextResponse.json({ error: "Missing or invalid values" }, { status: 400 });
    }

    // Create the database entry using simplified function
    const page = await createDatabaseEntry({
      token,
      databaseId,
      values,
      title,
      icon,
    });

    return NextResponse.json({ success: true, page });
    
  } catch (error: any) {
    console.error("Database entry creation failed:", error);
    
    // Return detailed error information
    return NextResponse.json(
      { 
        error: error.message || "Failed to create database entry",
        details: error.code || null
      }, 
      { status: 500 }
    );
  }
}
