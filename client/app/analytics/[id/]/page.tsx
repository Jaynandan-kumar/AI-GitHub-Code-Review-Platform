"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import api from "@/lib/api";
import DashboardLayout from "@/components/DashboardLayout";
import { 
  ArrowLeft, 
  LineChart, 
  Shield, 
  AlertTriangle, 
  Lightbulb, 
  Activity, 
  CheckCircle2, 
  Zap, 
  BookOpen, 
  Sparkles,
  Award
} from "lucide-react";

interface HealthResult {
  repositoryId: string;
  overallScore: number;
  qualityScore: number;
  securityScore: number;
  performanceScore: number;
  documentationScore: number;
  testingScore: number;
  architectureScore: number;
  bugsCount: number;
  securityIssuesCount: number;
  strengths: string[];
  improvements: string[];
  reviewId?: string;
}

export default function AnalyticsDashboard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); // Repository ID
  const [health, setHealth] = useState<HealthResult | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchHealthData = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/analytics/health?repositoryId=${id}`);
      if (res.data?.success && res.data.data) {
        setHealth(res.data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealthData();
  }, [id]);

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 max-w-6xl mx-auto">
        {/* Header Toolbar */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            href="/dashboard"
            className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold font-sans">Repository Health Analytics</h1>
            <p className="text-zinc-550 text-xs">Overview metrics, breakdown scores, and action items</p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
          </div>
        ) : !health ? (
          <div className="text-center py-20 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white/30 dark:bg-zinc-900/10 backdrop-blur-sm flex flex-col justify-center items-center">
            <LineChart className="h-12 w-12 text-zinc-400 mb-4" />
            <h3 className="font-semibold text-lg">No analytics data found</h3>
            <p className="text-zinc-550 text-sm mt-1 mb-6">Run your first AI Code Review scan to generate health metrics reports.</p>
            <Link
              href={`/repos/${id}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all"
            >
              Open Repo Explorer
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {/* Overview Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              {/* Radial Glowing Core Score Card */}
              <div className="p-6 rounded-2xl bg-zinc-950 text-white flex flex-col items-center justify-center text-center shadow-lg relative overflow-hidden md:col-span-1 min-h-[180px]">
                <div className="absolute inset-0 bg-gradient-to-tr from-indigo-600/30 to-cyan-500/30 blur-2xl opacity-50" />
                <Award className="h-6 w-6 text-indigo-400 mb-2" />
                <span className="text-xs text-zinc-400 uppercase tracking-widest font-semibold">Health Score</span>
                <span className="text-5xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mt-1.5">
                  {health.overallScore.toFixed(1)}
                </span>
                <span className="text-[10px] text-zinc-500 mt-2 font-medium">Out of 10.0</span>
              </div>

              {/* Bugs Stat */}
              <div className="p-6 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 flex items-center gap-5 shadow-sm">
                <div className="p-4 rounded-xl bg-red-500/10 text-red-500">
                  <AlertTriangle className="h-6 w-6 animate-pulse" />
                </div>
                <div>
                  <span className="text-zinc-550 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">Bug Warnings</span>
                  <h3 className="text-3xl font-extrabold mt-1.5 tracking-tight">{health.bugsCount}</h3>
                </div>
              </div>

              {/* Security Issues Stat */}
              <div className="p-6 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 flex items-center gap-5 shadow-sm">
                <div className="p-4 rounded-xl bg-amber-500/10 text-amber-500">
                  <Shield className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-zinc-550 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">Security Risks</span>
                  <h3 className="text-3xl font-extrabold mt-1.5 tracking-tight">{health.securityIssuesCount}</h3>
                </div>
              </div>

              {/* Review Run Reference Stat */}
              <div className="p-6 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 flex items-center gap-5 shadow-sm">
                <div className="p-4 rounded-xl bg-indigo-500/10 text-indigo-500">
                  <Activity className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-zinc-550 dark:text-zinc-400 text-xs font-semibold uppercase tracking-wider">Status Run</span>
                  <h3 className="text-sm font-bold text-green-600 dark:text-green-400 mt-2 uppercase tracking-wider">Active Analysis</h3>
                </div>
              </div>
            </div>

            {/* Health Scores Breakdown Card Grid */}
            <div className="p-6 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 shadow-sm flex flex-col gap-6">
              <h3 className="font-bold text-sm text-zinc-400 uppercase tracking-wider">Metric Dimension breakdown</h3>
              <div className="grid grid-cols-2 md:grid-cols-6 gap-6">
                <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 text-center flex flex-col items-center gap-2">
                  <Sparkles className="h-5 w-5 text-indigo-500" />
                  <span className="text-zinc-500 text-xs font-medium">Quality</span>
                  <span className="font-extrabold text-lg">{health.qualityScore.toFixed(1)}</span>
                </div>
                <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 text-center flex flex-col items-center gap-2">
                  <Shield className="h-5 w-5 text-red-500" />
                  <span className="text-zinc-550 text-xs font-medium">Security</span>
                  <span className="font-extrabold text-lg">{health.securityScore.toFixed(1)}</span>
                </div>
                <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 text-center flex flex-col items-center gap-2">
                  <Zap className="h-5 w-5 text-amber-500" />
                  <span className="text-zinc-555 text-xs font-medium">Performance</span>
                  <span className="font-extrabold text-lg">{health.performanceScore.toFixed(1)}</span>
                </div>
                <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 text-center flex flex-col items-center gap-2">
                  <BookOpen className="h-5 w-5 text-cyan-500" />
                  <span className="text-zinc-550 text-xs font-medium">Documentation</span>
                  <span className="font-extrabold text-lg">{health.documentationScore.toFixed(1)}</span>
                </div>
                <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 text-center flex flex-col items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="text-zinc-550 text-xs font-medium">Testing</span>
                  <span className="font-extrabold text-lg">{health.testingScore.toFixed(1)}</span>
                </div>
                <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 text-center flex flex-col items-center gap-2">
                  <Activity className="h-5 w-5 text-violet-500" />
                  <span className="text-zinc-550 text-xs font-medium">Architecture</span>
                  <span className="font-extrabold text-lg">{health.architectureScore.toFixed(1)}</span>
                </div>
              </div>
            </div>

            {/* Recommendations Panels */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Strengths Card */}
              <div className="p-6 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 shadow-sm flex flex-col gap-4">
                <h3 className="flex items-center gap-2 font-bold text-base text-green-600 dark:text-green-450">
                  <CheckCircle2 className="h-5 w-5" />
                  Key Strengths
                </h3>
                <ul className="flex flex-col gap-2">
                  {health.strengths.map((str, index) => (
                    <li key={index} className="flex gap-2.5 items-start text-sm">
                      <span className="h-2 w-2 rounded-full bg-green-500 mt-1.5 shrink-0" />
                      <span className="text-zinc-700 dark:text-zinc-300 leading-relaxed">{str}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Improvements Card */}
              <div className="p-6 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 shadow-sm flex flex-col gap-4">
                <h3 className="flex items-center gap-2 font-bold text-base text-amber-600 dark:text-amber-450">
                  <Lightbulb className="h-5 w-5" />
                  Recommended Improvements
                </h3>
                <ul className="flex flex-col gap-2">
                  {health.improvements.map((imp, index) => (
                    <li key={index} className="flex gap-2.5 items-start text-sm">
                      <span className="h-2 w-2 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                      <span className="text-zinc-700 dark:text-zinc-300 leading-relaxed">{imp}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
