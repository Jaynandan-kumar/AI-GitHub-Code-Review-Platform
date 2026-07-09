"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import api from "@/lib/api";
import DashboardLayout from "@/components/DashboardLayout";
import { 
  ArrowLeft, 
  ShieldAlert, 
  RefreshCw, 
  Play, 
  CheckCircle, 
  Package, 
  FileCode,
  AlertOctagon,
  ShieldCheck
} from "lucide-react";

interface Vulnerability {
  file: string;
  type: string;
  description: string;
  severity: "Critical" | "High" | "Medium" | "Low";
}

interface Dependency {
  package: string;
  version: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  description: string;
  upgrade: string;
}

interface SecurityReport {
  repositoryId: string;
  vulnerabilities: Vulnerability[];
  dependencies: Dependency[];
  scannedFilesCount: number;
  vulnerabilitiesSummary: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
}

export default function SecurityDashboard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); // Repository ID
  const [report, setReport] = useState<SecurityReport | null>(null);
  const [loading, setLoading] = useState(true);

  const [runningJobId, setRunningJobId] = useState<string | null>(null);
  const [jobProgress, setJobProgress] = useState(0);
  const [jobStatus, setJobStatus] = useState("");

  const fetchReport = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const res = await api.get(`/security/report/${id}`);
      if (res.data?.success && res.data.data) {
        setReport(res.data.data);
      }
    } catch (e) {
      console.error(e);
      setReport(null);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport(true);
  }, [id]);

  useEffect(() => {
    if (!runningJobId) return;

    const interval = setInterval(async () => {
      try {
        const res = await api.get(`/jobs/status/${runningJobId}`);
        if (res.data?.success) {
          const { status, progress } = res.data.data;
          setJobStatus(status);
          setJobProgress(progress);

          if (status === "COMPLETED") {
            setRunningJobId(null);
            clearInterval(interval);
            fetchReport(true);
          } else if (status === "FAILED") {
            setRunningJobId(null);
            clearInterval(interval);
          }
        }
      } catch (e) {
        console.error(e);
        setRunningJobId(null);
        clearInterval(interval);
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [runningJobId]);

  const triggerScan = async () => {
    try {
      setJobProgress(0);
      setJobStatus("PENDING");
      const res = await api.post("/security/scan", {
        repositoryId: id,
        branch: "main",
      });

      if (res.data?.success && res.data.data) {
        setRunningJobId(res.data.data.id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 max-w-6xl mx-auto">
        {/* Header Toolbar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-xl font-bold font-sans">Security Audit Scanner</h1>
              <p className="text-zinc-550 text-xs">Analyze code vulnerabilities and inspect dependency manifests</p>
            </div>
          </div>

          <button
            onClick={triggerScan}
            disabled={runningJobId !== null}
            className="flex items-center gap-2 h-11 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all shadow-md shadow-indigo-600/10 disabled:opacity-50 disabled:pointer-events-none"
          >
            {runningJobId ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Scanning... ({jobProgress}%)
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-white" />
                Start Security Scan
              </>
            )}
          </button>
        </div>

        {/* Live Scan Progress Panel */}
        {runningJobId && (
          <div className="p-5 rounded-2xl border border-indigo-200 dark:border-indigo-850 bg-indigo-50/20 dark:bg-indigo-950/10 shadow-sm flex flex-col gap-3">
            <div className="flex justify-between items-center text-sm font-semibold text-indigo-700 dark:text-indigo-300">
              <span>Security Auditing Sandbox: {jobStatus}</span>
              <span>{jobProgress}%</span>
            </div>
            <div className="w-full bg-zinc-200 dark:bg-zinc-800 h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${jobProgress}%` }}
              />
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
          </div>
        ) : !report ? (
          <div className="text-center py-20 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white/30 dark:bg-zinc-900/10 backdrop-blur-sm flex flex-col justify-center items-center">
            <ShieldAlert className="h-12 w-12 text-zinc-400 mb-4" />
            <h3 className="font-semibold text-lg">No security report generated</h3>
            <p className="text-zinc-550 text-sm mt-1 mb-6">Start a new security scan to inspect credentials and dependencies.</p>
            <button
              onClick={triggerScan}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all"
            >
              Run Security Scan
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-8">
            {/* Summary Box Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div className="p-5 rounded-2xl border border-zinc-250/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 shadow-sm text-center">
                <span className="text-xs font-bold text-red-600 uppercase tracking-wide">Critical</span>
                <h3 className="text-3xl font-extrabold mt-1.5">{report.vulnerabilitiesSummary.critical}</h3>
              </div>
              <div className="p-5 rounded-2xl border border-zinc-250/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 shadow-sm text-center">
                <span className="text-xs font-bold text-orange-500 uppercase tracking-wide">High</span>
                <h3 className="text-3xl font-extrabold mt-1.5">{report.vulnerabilitiesSummary.high}</h3>
              </div>
              <div className="p-5 rounded-2xl border border-zinc-250/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 shadow-sm text-center">
                <span className="text-xs font-bold text-amber-500 uppercase tracking-wide">Medium</span>
                <h3 className="text-3xl font-extrabold mt-1.5">{report.vulnerabilitiesSummary.medium}</h3>
              </div>
              <div className="p-5 rounded-2xl border border-zinc-250/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 shadow-sm text-center">
                <span className="text-xs font-bold text-zinc-550 uppercase tracking-wide">Low</span>
                <h3 className="text-3xl font-extrabold mt-1.5">{report.vulnerabilitiesSummary.low}</h3>
              </div>
            </div>

            {/* Vulnerability Scanning Results */}
            <div className="flex flex-col gap-4">
              <h3 className="flex items-center gap-2 font-bold text-base">
                <AlertOctagon className="h-5 w-5 text-red-500" />
                Vulnerability Scan Findings ({report.vulnerabilities.length})
              </h3>

              {report.vulnerabilities.length === 0 ? (
                <div className="p-6 rounded-2xl border border-green-200 dark:border-green-950/20 bg-green-50/5 dark:bg-green-950/10 flex items-center gap-3">
                  <ShieldCheck className="h-6 w-6 text-green-500" />
                  <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    Excellent! No code injection risks, weak cryptography patterns, or exposed API credentials detected.
                  </span>
                </div>
              ) : (
                <div className="flex flex-col gap-4">
                  {report.vulnerabilities.map((vuln, index) => (
                    <div
                      key={index}
                      className="p-5 rounded-xl border border-zinc-250/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-sm flex flex-col gap-2"
                    >
                      <div className="flex justify-between items-start gap-4">
                        <div className="flex items-center gap-2">
                          <FileCode className="h-4 w-4 text-zinc-400" />
                          <span className="font-mono text-xs font-semibold break-all text-zinc-655 dark:text-zinc-400">
                            {vuln.file}
                          </span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                          vuln.severity === "Critical" || vuln.severity === "High"
                            ? "bg-red-500/10 text-red-500"
                            : "bg-amber-500/10 text-amber-500"
                        }`}>
                          {vuln.severity}
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-zinc-850 dark:text-zinc-100 mt-1">{vuln.type}</h4>
                      <p className="text-xs text-zinc-550 dark:text-zinc-400 leading-relaxed mt-1">{vuln.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Dependency Vulnerability Audits */}
            <div className="flex flex-col gap-4">
              <h3 className="flex items-center gap-2 font-bold text-base">
                <Package className="h-5 w-5 text-indigo-500" />
                Vulnerable Dependency Manifests ({report.dependencies.length})
              </h3>

              {report.dependencies.length === 0 ? (
                <div className="p-6 rounded-2xl border border-green-200 dark:border-green-950/20 bg-green-50/5 dark:bg-green-950/10 flex items-center gap-3">
                  <ShieldCheck className="h-6 w-6 text-green-500" />
                  <span className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                    No vulnerable packages or outdated dependency files flagged.
                  </span>
                </div>
              ) : (
                <div className="overflow-x-auto border border-zinc-200/50 dark:border-zinc-800/50 rounded-2xl bg-white dark:bg-zinc-900/50 shadow-sm">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-zinc-200/50 dark:border-zinc-800/50 bg-zinc-50/50 dark:bg-zinc-900/30 font-semibold text-zinc-500 text-xs uppercase tracking-wider">
                        <th className="p-4">Package</th>
                        <th className="p-4">Current Version</th>
                        <th className="p-4">Risk Severity</th>
                        <th className="p-4">Advisory</th>
                        <th className="p-4">Upgrade Path</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.dependencies.map((dep, index) => (
                        <tr
                          key={index}
                          className="border-b border-zinc-100 dark:border-zinc-850 last:border-none hover:bg-zinc-50/50 dark:hover:bg-zinc-800/10 transition-colors"
                        >
                          <td className="p-4 font-semibold text-indigo-600 dark:text-indigo-400">{dep.package}</td>
                          <td className="p-4 font-mono text-xs">{dep.version}</td>
                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                              dep.severity === "High" || dep.severity === "Critical"
                                ? "bg-red-500/10 text-red-500"
                                : "bg-amber-500/10 text-amber-500"
                            }`}>
                              {dep.severity}
                            </span>
                          </td>
                          <td className="p-4 text-xs text-zinc-500 dark:text-zinc-400 max-w-xs">{dep.description}</td>
                          <td className="p-4 font-mono text-xs text-green-600 dark:text-green-400 font-bold">{dep.upgrade}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
