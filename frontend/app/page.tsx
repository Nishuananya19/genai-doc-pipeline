"use client";

import { useState } from "react";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [docInfo, setDocInfo] = useState<any>(null);

  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [answerData, setAnswerData] = useState<any>(null);

  const handleUpload = async () => {
    if (!file) return alert("Please select a PDF file first.");
    setUploading(true);
    setDocInfo(null);
    setAnswerData(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("http://localhost:8000/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      setDocInfo(data);
    } catch (err) {
      alert("Error connecting to FastAPI backend. Make sure uvicorn is running.");
    } finally {
      setUploading(false);
    }
  };

  const handleAsk = async () => {
    if (!question.trim()) return;
    setAsking(true);

    try {
      const res = await fetch("http://localhost:8000/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      setAnswerData(data);
    } catch (err) {
      alert("Failed to fetch answer.");
    } finally {
      setAsking(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 p-8 text-gray-900">
      <div className="max-w-3xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">GenAI Document Classification & RAG Q&A</h1>
        <p className="text-gray-600">
          Upload any PDF to automatically classify it and ask questions grounded in its content.
        </p>

        {/* Step 1: Upload & Classify */}
        <div className="bg-white p-6 rounded-xl shadow-sm border space-y-4">
          <h2 className="text-lg font-semibold">1. Upload & Classify PDF</h2>
          <input
            type="file"
            accept=".pdf"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="block w-full text-sm text-gray-600"
          />
          <button
            onClick={handleUpload}
            disabled={uploading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {uploading ? "Processing & Embedding..." : "Upload & Classify"}
          </button>

          {docInfo && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm space-y-1">
              <p><strong>File:</strong> {docInfo.filename} ({docInfo.total_pages} pages, {docInfo.total_chunks} vector chunks)</p>
              <p><strong>AI Classification:</strong> {docInfo.classification}</p>
            </div>
          )}
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border space-y-4">
          <h2 className="text-lg font-semibold">2. Ask Questions About Your Document</h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., What are the key skills or summary?"
              className="flex-1 border rounded-lg px-3 py-2 text-sm"
            />
            <button
              onClick={handleAsk}
              disabled={asking}
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50"
            >
              {asking ? "Searching..." : "Ask AI"}
            </button>
          </div>

          {answerData && (
            <div className="space-y-3 pt-2">
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-sm">
                <p className="font-semibold mb-1">Answer:</p>
                <p>{answerData.answer}</p>
              </div>
              <div className="text-xs text-gray-500 space-y-1">
                <p className="font-semibold">Retrieved Sources:</p>
                {answerData.sources?.map((s: any, idx: number) => (
                  <p key={idx}>• <strong>Page {s.page}:</strong> {s.snippet}</p>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
