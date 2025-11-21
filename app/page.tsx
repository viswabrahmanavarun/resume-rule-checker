"use client";

import { useState, useRef } from "react";

type RuleResult = {
  rule: string;
  status: string;
  evidence: string;
  reasoning: string;
  confidence: number;
};

export default function Home() {
  const [pdf, setPdf] = useState<File | null>(null);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [rules, setRules] = useState(["", "", ""]);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<RuleResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement | null>(null);

  const exampleUploadedFilePath =
    "/mnt/data/3d28ca13-3ccc-42a8-8fe1-16803ae2c190.png";

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    setPdf(f);
    setResults([]);
    setError(null);

    if (f) {
      const url = URL.createObjectURL(f);
      setPdfPreviewUrl(url);
    } else {
      setPdfPreviewUrl(null);
    }
  };

  const useExampleFile = () => {
    setPdfPreviewUrl(exampleUploadedFilePath);
    setPdf(null);
    setResults([]);
    setError(null);

    if (fileRef.current) fileRef.current.value = "";
  };

  const handleSubmit = async () => {
    setError(null);

    if (!pdf && !pdfPreviewUrl)
      return setError("Please upload a PDF or click 'Use example file'.");

    if (!rules.every((r) => r.trim() !== ""))
      return setError("Please enter all 3 rules.");

    setLoading(true);
    setResults([]);

    try {
      const form = new FormData();
      if (pdf) form.append("pdf", pdf);
      else if (pdfPreviewUrl) form.append("examplePath", pdfPreviewUrl);

      form.append("rules", JSON.stringify(rules));

      const res = await fetch("/api/check", {
        method: "POST",
        body: form,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || `Server returned ${res.status}`);
      }

      const data = await res.json();
      setResults(data);
    } catch (err: any) {
      setError(err.message || "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6 md:p-10">
      <div className="max-w-5xl mx-auto">
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            NIYAMR AI — PDF Rule Checker
          </h1>
          <p className="text-sm text-slate-500">Polished • Modern • Clean UI</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT PANEL */}
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <label className="text-sm font-semibold text-slate-700">
              Upload PDF / Image
            </label>

            <input
              ref={fileRef}
              type="file"
              accept="application/pdf,image/*"
              onChange={onFileChange}
              className="mt-3 block w-full text-sm text-slate-600 
              file:border-0 file:bg-slate-200 file:py-2 
              file:px-3 file:rounded file:mr-3"
            />

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={useExampleFile}
                className="px-3 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700"
              >
                Use Example File
              </button>

              <button
                type="button"
                onClick={() => {
                  setPdf(null);
                  setPdfPreviewUrl(null);
                  if (fileRef.current) fileRef.current.value = "";
                }}
                className="px-3 py-2 bg-gray-100 text-slate-700 rounded text-sm hover:bg-gray-200"
              >
                Clear
              </button>
            </div>

            <hr className="my-5" />

            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Enter 3 Rules
            </label>

            {rules.map((r, i) => (
              <input
                key={i}
                type="text"
                value={r}
                onChange={(e) => {
                  const copy = [...rules];
                  copy[i] = e.target.value;
                  setRules(copy);
                }}
                placeholder={
                  i === 0
                    ? "Example: The document must contain one date."
                    : `Rule ${i + 1}`
                }
                className="mb-3 w-full border border-slate-200 rounded p-2 text-sm 
                focus:ring-2 focus:ring-indigo-200 outline-none"
              />
            ))}

            {error && (
              <p className="mt-2 text-sm text-red-600 font-medium">{error}</p>
            )}

            <button
              onClick={handleSubmit}
              disabled={loading}
              className={`mt-4 w-full py-3 rounded-lg text-white text-sm font-medium 
              ${loading ? "bg-indigo-300" : "bg-indigo-600 hover:bg-indigo-700"}`}
            >
              {loading ? "Checking..." : "Check Document"}
            </button>
          </div>

          {/* RIGHT SECTION */}
          <div className="lg:col-span-2 space-y-6">
            {/* PREVIEW */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <h2 className="text-lg font-semibold mb-4">Preview</h2>

              <div className="flex flex-col md:flex-row gap-6">
                {/* FILE PREVIEW */}
                <div className="w-full md:w-1/2 border border-dashed border-slate-300 rounded-lg p-4 flex items-center justify-center">
                  {pdfPreviewUrl ? (
                    <div className="w-full">
                      <img
                        src={pdfPreviewUrl}
                        alt="Preview"
                        className="max-h-72 object-contain mx-auto"
                        onError={(e) =>
                          ((e.currentTarget as HTMLImageElement).style.display =
                            "none")
                        }
                      />
                      <div className="mt-2 text-xs text-slate-500 break-all">
                        {pdf?.name ?? pdfPreviewUrl}
                      </div>
                    </div>
                  ) : (
                    <p className="text-slate-400 text-sm text-center">
                      No file selected.
                      <br />
                      Upload a file or click “Use example file”.
                    </p>
                  )}
                </div>

                {/* RULES PREVIEW */}
                <div className="w-full md:w-1/2">
                  <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <h3 className="text-sm font-semibold mb-2">Current Rules</h3>
                    <ol className="list-decimal list-inside text-slate-700 text-sm space-y-1">
                      {rules.map((r, i) => (
                        <li key={i} className="truncate">
                          {r || `Rule ${i + 1} (empty)`}
                        </li>
                      ))}
                    </ol>

                    <p className="mt-4 text-xs text-slate-500">
                      Tip: Write short, clear rules for best AI accuracy.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* RESULTS */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <h2 className="text-lg font-semibold mb-4">Results</h2>

              {results.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No results yet — run a check.
                </p>
              ) : (
                <div className="space-y-4">
                  {results.map((r, i) => (
                    <div
                      key={i}
                      className="border border-slate-200 rounded-lg p-4 flex justify-between items-start gap-4"
                    >
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-sm">{r.rule}</span>

                          <span
                            className={`px-2 py-1 rounded-full text-xs ${
                              r.status === "pass"
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {r.status.toUpperCase()}
                          </span>
                        </div>

                        <p className="text-sm text-slate-700">
                          <strong>Evidence:</strong> {r.evidence || "—"}
                        </p>

                        <p className="text-sm text-slate-600">
                          <strong>Reasoning:</strong> {r.reasoning || "—"}
                        </p>

                        {/* CONFIDENCE BAR */}
                        <div className="mt-3">
                          <div className="flex items-center justify-between text-xs mb-1 text-slate-500">
                            <span>Confidence</span>
                            <span>{r.confidence}%</span>
                          </div>

                          <div className="w-full bg-slate-200 h-2 rounded">
                            <div
                              className={`h-2 rounded ${
                                r.confidence >= 70
                                  ? "bg-emerald-500"
                                  : r.confidence >= 40
                                  ? "bg-amber-500"
                                  : "bg-red-500"
                              }`}
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(0, r.confidence)
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="w-12 flex-shrink-0">
                        <div
                          className={`p-2 rounded text-white text-center ${
                            r.status === "pass" ? "bg-green-600" : "bg-red-600"
                          }`}
                        >
                          {r.status === "pass" ? "✓" : "✕"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <p className="mt-8 text-xs text-slate-400">
          Example file path:{" "}
          <code className="bg-slate-200 px-2 py-1 rounded text-slate-800">
            {exampleUploadedFilePath}
          </code>
        </p>
      </div>
    </div>
  );
}
