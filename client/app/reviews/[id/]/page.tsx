"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import api from "@/lib/api";
import DashboardLayout from "@/components/DashboardLayout";
import { 
  ArrowLeft, 
  Download, 
  Sparkles, 
  Bug, 
  ShieldAlert, 
  Zap, 
  CheckCircle,
  FileDown
} from "lucide-react";

interface Review {
  id: string;
  score: number;
  summary: string;
  repositoryHealth?: string; // Stored JSON
  createdAt: string;
  pullRequest?: {
    number: number;
  };
}

interface ParsedReviewResult {
  score: number;
  summary: string;
  bugs: Array<{ file: string; line: number; detail: string; recommendation: string }>;
  security: Array<{ file: string; line: number; detail: string; recommendation: string }>;
  performance: Array<{ file: string; line: number; detail: string; recommendation: string }>;
}

export default function AIReview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); // Repository ID
  const [history, setHistory] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [parsedData, setParsedData] = useState<ParsedReviewResult | null>(null);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/reviews/history?repositoryId=${id}`);
      if (res.data?.success && res.data.data.length > 0) {
        setHistory(res.data.data);
        setSelectedReview(res.data.data[0]);
      }
    } catch (e) {
      console.error("Failed to fetch review history", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [id]);

  useEffect(() => {
    if (selectedReview) {
      try {
        const health = JSON.parse(selectedReview.repositoryHealth || "{}");
        setParsedData({
          score: selectedReview.score,
          summary: selectedReview.summary,
          bugs: health.bugs || [],
          security: health.security || [],
          performance: health.performance || [],
        });
      } catch (e) {
        setParsedData({
          score: selectedReview.score,
          summary: selectedReview.summary,
          bugs: [],
          security: [],
          performance: [],
        });
      }
    } else {
      setParsedData(null);
    }
  }, [selectedReview]);

  const exportReport = async (format: "json" | "markdown") => {
    if (!selectedReview) return;
    try {
      const res = await api.post("/reports/export", {
        reviewId: selectedReview.id,
        format,
      });
      if (res.data?.success) {
        const text = res.data.data;
        const blob = new Blob([format === "json" ? JSON.stringify(text, null, 2) : text], {
          type: format === "json" ? "application/json" : "text/markdown",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `review-report-${selectedReview.id}.${format === "json" ? "json" : "md"}`;
        a.click();
        URL.revokeObjectURL(url);
      }
    } catch (e) {
      console.error("Failed to export report", e);
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto h-full overflow-hidden">
        {/* Header toolbar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-xl font-bold font-sans">AI Code Reviews</h1>
              <p className="text-zinc-500 text-xs">Verify code issues and track quality scores</p>
            </div>
          </div>

          {selectedReview && (
            <div className="flex items-center gap-3">
              <button
                onClick={() => exportReport("markdown")}
                className="flex items-center gap-2 h-10 px-4 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-700 dark:text-zinc-300 font-semibold text-xs md:text-sm transition-all"
              >
                <FileDown className="h-4 w-4" />
                Export Markdown
              </button>
              <button
                onClick={() => exportReport("json")}
                className="flex items-center gap-2 h-10 px-4 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-700 dark:text-zinc-300 font-semibold text-xs md:text-sm transition-all"
              >
                <Download className="h-4 w-4" />
                Export JSON
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 flex-1">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
          </div>
        ) : history.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white/30 dark:bg-zinc-900/10 backdrop-blur-sm flex-1 flex flex-col justify-center items-center">
            <Sparkles className="h-12 w-12 text-zinc-400 mb-4" />
            <h3 className="font-semibold text-lg">No reviews found</h3>
            <p className="text-zinc-500 text-sm mt-1 mb-6">Go to the Repository Explorer page to start an AI audit run.</p>
            <Link
              href={`/repos/${id}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all shadow-md shadow-indigo-600/10"
            >
              Open Repo Explorer
            </Link>
          </div>
        ) : (
          <div className="flex-1 flex flex-col lg:flex-row gap-6 min-h-0">
            {/* Review History Sidebar List */}
            <div className="w-full lg:w-72 border border-zinc-200/50 dark:border-zinc-800/50 rounded-2xl bg-white dark:bg-zinc-900/50 overflow-y-auto p-4 shrink-0 flex flex-col gap-2.5 max-h-[300px] lg:max-h-none">
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2">Review Runs</h3>
              {history.map((rev) => (
                <button
                  key={rev.id}
                  onClick={() => setSelectedReview(rev)}
                  className={`flex flex-col p-4 rounded-xl text-left border transition-all duration-200 ${
                    selectedReview?.id === rev.id
                      ? "bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-500/50 text-indigo-950 dark:text-indigo-200 shadow-sm"
                      : "border-zinc-100 dark:border-zinc-850 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                  }`}
                >
                  <div className="flex justify-between items-center gap-2 mb-1.5">
                    <span className="font-semibold text-sm">
                      {rev.pullRequest ? `PR #${rev.pullRequest.number}` : "Full Scan"}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-indigo-600/10 text-indigo-600 text-xs font-semibold">
                      {rev.score.toFixed(1)}
                    </span>
                  </div>
                  <span className="text-zinc-550 text-xs truncate w-full">{rev.summary}</span>
                  <span className="text-[10px] text-zinc-400 mt-2 font-medium">
                    {new Date(rev.createdAt).toLocaleString()}
                  </span>
                </button>
              ))}
            </div>

            {/* Review Detailed Content Panel */}
            <div className="flex-1 border border-zinc-200/50 dark:border-zinc-800/50 rounded-2xl bg-white dark:bg-zinc-900/50 overflow-y-auto p-6 flex flex-col gap-6">
              {parsedData ? (
                <>
                  {/* Overview Stats Row */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-center">
                    {/* Radial Score Indicator Card */}
                    <div className="p-6 rounded-2xl bg-zinc-950 text-white flex flex-col items-center justify-center text-center shadow-lg relative overflow-hidden md:col-span-1 min-h-[160px]">
                      <div className="absolute inset-0 bg-gradient-to-tr from-indigo-600/20 to-pink-600/20 blur-xl opacity-50" />
                      <span className="text-xs text-zinc-400 uppercase tracking-widest font-semibold mb-2">Score</span>
                      <span className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 to-pink-400 bg-clip-text text-transparent">
                        {parsedData.score.toFixed(1)}
                      </span>
                      <span className="text-[10px] text-zinc-550 mt-1 font-medium">Out of 10.0</span>
                    </div>

                    {/* Summary Card */}
                    <div className="p-6 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 bg-zinc-50/50 dark:bg-zinc-900/30 md:col-span-3 flex flex-col justify-center min-h-[160px]">
                      <h3 className="font-bold text-sm text-zinc-400 uppercase tracking-wider mb-2">Review Summary</h3>
                      <p className="text-zinc-700 dark:text-zinc-300 text-sm leading-relaxed">{parsedData.summary}</p>
                    </div>
                  </div>

                  {/* Bugs Audited */}
                  <div>
                    <h3 className="flex items-center gap-2 font-bold text-base mb-4">
                      <Bug className="h-5 w-5 text-red-500" />
                      Bugs Detected ({parsedData.bugs.length})
                    </h3>
                    {parsedData.bugs.length === 0 ? (
                      <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30 text-zinc-505 text-sm flex items-center gap-2">
                        <CheckCircle className="h-5 w-5 text-green-500" />
                        No bug issues detected!
                      </div>
                    ) : (
                      <div className="flex flex-col gap-4">
                        {parsedData.bugs.map((bug, index) => (
                          <div
                            key={index}
                            className="p-5 rounded-xl border border-red-200/50 dark:border-red-950/20 bg-red-50/5 dark:bg-red-950/10 flex flex-col gap-2"
                          >
                            <div className="flex justify-between items-center gap-4">
                              <span className="font-mono text-xs text-red-650 dark:text-red-400 font-semibold break-all">
                                {bug.file} : L{bug.line}
                              </span>
                            </div>
                            <p className="text-sm font-medium">{bug.detail}</p>
                            <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-1 leading-relaxed">
                              💡 <span className="font-semibold text-zinc-700 dark:text-zinc-300">Recommendation:</span> {bug.recommendation}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Security Warnings */}
                  <div>
                    <h3 className="flex items-center gap-2 font-bold text-base mb-4">
                      <ShieldAlert className="h-5 w-5 text-amber-500" />
                      Security Risks ({parsedData.security.length})
                    </h3>
                    {parsedData.security.length === 0 ? (
                      <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30 text-zinc-505 text-sm flex items-center gap-2">
                        <CheckCircle className="h-5 w-5 text-green-500" />
                        No security warnings compiled.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-4">
                        {parsedData.security.map((sec, index) => (
                          <div
                            key={index}
                            className="p-5 rounded-xl border border-amber-200/50 dark:border-amber-950/20 bg-amber-50/5 dark:bg-amber-950/10 flex flex-col gap-2"
                          >
                            <div className="flex justify-between items-center gap-4">
                              <span className="font-mono text-xs text-amber-650 dark:text-amber-400 font-semibold break-all">
                                {sec.file} : L{sec.line}
                              </span>
                            </div>
                            <p className="text-sm font-medium">{sec.detail}</p>
                            <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-1 leading-relaxed">
                              💡 <span className="font-semibold text-zinc-700 dark:text-zinc-300">Recommendation:</span> {sec.recommendation}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Performance Issues */}
                  <div>
                    <h3 className="flex items-center gap-2 font-bold text-base mb-4">
                      <Zap className="h-5 w-5 text-indigo-500" />
                      Performance Optimizations ({parsedData.performance.length})
                    </h3>
                    {parsedData.performance.length === 0 ? (
                      <div className="p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30 text-zinc-505 text-sm flex items-center gap-2">
                        <CheckCircle className="h-5 w-5 text-green-500" />
                        No performance warnings recorded.
                      </div>
                    ) : (
                      <div className="flex flex-col gap-4">
                        {parsedData.performance.map((perf, index) => (
                          <div
                            key={index}
                            className="p-5 rounded-xl border border-indigo-200/50 dark:border-indigo-950/20 bg-indigo-50/5 dark:bg-indigo-950/10 flex flex-col gap-2"
                          >
                            <div className="flex justify-between items-center gap-4">
                              <span className="font-mono text-xs text-indigo-650 dark:text-indigo-400 font-semibold break-all">
                                {perf.file} : L{perf.line}
                              </span>
                            </div>
                            <p className="text-sm font-medium">{perf.detail}</p>
                            <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-1 leading-relaxed">
                              💡 <span className="font-semibold text-zinc-700 dark:text-zinc-300">Recommendation:</span> {perf.recommendation}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-zinc-400">
                  <Sparkles className="h-10 w-10 mb-2 text-zinc-500" />
                  <span className="font-medium">No review loaded</span>
                  <span className="text-xs text-zinc-550 mt-1">Select a review run from the history sidebar to view reports.</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
