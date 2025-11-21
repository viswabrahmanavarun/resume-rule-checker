/* eslint-disable @typescript-eslint/no-explicit-any */
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import Groq from "groq-sdk";
import pdf from "pdf-extraction";

// Initialize Groq client
const client = new Groq({
  apiKey: process.env.OPENAI_API_KEY!,
});

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const pdfFile = formData.get("pdf") as File;

    if (!pdfFile) {
      return NextResponse.json(
        { error: "No PDF uploaded" },
        { status: 400 }
      );
    }

    // Get rules array
    const rules = JSON.parse(formData.get("rules") as string);

    // Convert PDF to buffer
    const arrayBuffer = await pdfFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Extract PDF text safely
    const data = await pdf(buffer);
    const text = data.text || "";

    const results: any[] = [];

    // Check each rule using Groq LLM
    for (const rule of rules) {
      const prompt = `
You are an AI that checks whether a PDF document satisfies a specific rule.

Document Text:
${text}

Rule:
"${rule}"

Return JSON ONLY in this exact format:
{
 "rule": "${rule}",
 "status": "pass" or "fail",
 "evidence": "one matching sentence from the document",
 "reasoning": "short explanation",
 "confidence": 0-100
}
`;

      const completion = await client.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "user", content: prompt }],
        temperature: 0,
      });

      const output = completion.choices[0].message.content || "{}";

      let parsed;
      try {
        parsed = JSON.parse(output);
      } catch (_err) {
        parsed = {
          rule,
          status: "fail",
          evidence: "No valid evidence returned.",
          reasoning: "LLM returned invalid JSON.",
          confidence: 0,
        };
      }

      results.push(parsed);
    }

    return NextResponse.json(results);

  } catch (err: any) {
    console.log("🔥🔥🔥 PDF / GROQ ERROR 🔥🔥🔥");
    console.log(err);
    console.log("──────────── END ERROR ────────────");

    return NextResponse.json(
      { error: err?.message || "PDF parsing failed" },
      { status: 500 }
    );
  }
}
