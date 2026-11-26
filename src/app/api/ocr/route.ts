import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "No bill image uploaded" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    // Graceful demo fallback if GEMINI_API_KEY is not configured yet
    if (!apiKey) {
      return NextResponse.json({
        mode: "DEMO_FALLBACK",
        message: "GEMINI_API_KEY not set in .env.local — returned sample OCR extraction.",
        data: {
          vendorName: "Reliance Digital Retail Ltd",
          vendorGstin: "29AABCR1234A1Z9",
          invoiceNo: `RD-${Math.floor(1000 + Math.random() * 9000)}`,
          invoiceDate: new Date().toISOString().slice(0, 10),
          hsnSac: "84713010",
          description: "Office Router & Ethernet Cables (Sample OCR)",
          taxableValue: 3800,
          gstRate: 18,
          isInterState: false,
          suggestedClaimType: "ITC_ELIGIBLE_INPUT",
        },
      });
    }

    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
    const ai = new GoogleGenAI({ apiKey });

    const prompt = `You are an Indian GST accounting OCR extractor. Extract these fields from the uploaded purchase bill/invoice image and return ONLY valid JSON (no markdown fences):
{
  "vendorName": "string",
  "vendorGstin": "15-char GSTIN or empty string",
  "invoiceNo": "string",
  "invoiceDate": "YYYY-MM-DD",
  "hsnSac": "4 to 8 digit HSN/SAC or empty string",
  "description": "short summary of items/services",
  "taxableValue": number,
  "gstRate": number (0, 5, 12, 18, or 28),
  "isInterState": boolean,
  "suggestedClaimType": "ITC_ELIGIBLE_INPUT" | "ITC_ELIGIBLE_CAPITAL" | "ITC_ELIGIBLE_SERVICE" | "BLOCKED_CREDIT_17_5" | "ITR_DEDUCTIBLE_ONLY"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            { inlineData: { mimeType: file.type || "image/jpeg", data: base64 } },
          ],
        },
      ],
    });

    const rawText = (response.text || "{}")
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();
    const parsed = JSON.parse(rawText);

    return NextResponse.json({ mode: "GEMINI_LIVE", data: parsed });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "OCR extraction failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
