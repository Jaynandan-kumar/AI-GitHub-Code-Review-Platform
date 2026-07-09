"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import api from "@/lib/api";
import DashboardLayout from "@/components/DashboardLayout";
import { 
  Folder, 
  FileCode, 
  ChevronRight, 
  Sparkles, 
  Database,
  ArrowLeft,
  ChevronDown,
  FileText,
  Wrench,
  GraduationCap,
  BookOpen,
  GitPullRequest,
  CheckCircle,
  XCircle,
  Loader2
} from "lucide-react";

interface Branch {
  name: string;
}

interface FileNode {
  name: string;
  path: string;
  type: "file" | "dir" | "blob" | "tree";
  size: number;
}

export default function RepositoryExplorer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [activeBranch, setActiveBranch] = useState("main");
  const [currentPath, setCurrentPath] = useState("");
  const [files, setFiles] = useState<FileNode[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [selectedFile, setSelectedFile] = useState<{ name: string; path: string; content: string } | null>(null);
  const [loadingFileContent, setLoadingFileContent] = useState(false);
  const [actionMessage, setActionMessage] = useState("");

  // AI Actions States
  const [activeAiModal, setActiveAiModal] = useState<null | "fix" | "tests" | "docs" | "pr_review">(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [issueInput, setIssueInput] = useState("");
  const [prNumberInput, setPrNumberInput] = useState("");
  const [aiOutput, setAiOutput] = useState<any>(null);

  const fetchBranches = async () => {
    try {
      const res = await api.get(`/repositories/${id}/branches`);
      if (res.data?.success && res.data.data.length > 0) {
        setBranches(res.data.data);
        setActiveBranch(res.data.data[0].name);
      }
    } catch (e) {
      console.error("Failed to fetch branches", e);
    }
  };

  const fetchFiles = async (path: string, branch: string) => {
    try {
      setLoadingFiles(true);
      const res = await api.get(`/repositories/${id}/contents?path=${path}&branch=${branch}`);
      if (res.data?.success) {
        const rawFiles = res.data.data as Array<any>;
        const mapped = rawFiles.map((f) => ({
          name: f.name,
          path: f.path,
          type: f.type === "tree" || f.type === "dir" ? "dir" : "file",
          size: f.size || 0,
        })) as FileNode[];

        mapped.sort((a, b) => (a.type === "dir" ? -1 : 1));
        setFiles(mapped);
      }
    } catch (e) {
      console.error("Failed to fetch file structure", e);
    } finally {
      setLoadingFiles(false);
    }
  };

  useEffect(() => {
    fetchBranches();
  }, [id]);

  useEffect(() => {
    if (activeBranch) {
      fetchFiles(currentPath, activeBranch);
      setSelectedFile(null);
    }
  }, [currentPath, activeBranch]);

  const selectNode = async (node: FileNode) => {
    if (node.type === "dir") {
      setCurrentPath(node.path);
    } else {
      try {
        setLoadingFileContent(true);
        const res = await api.get(`/repositories/${id}/contents?path=${node.path}&branch=${activeBranch}`);
        if (res.data?.success && res.data.data.content !== undefined) {
          setSelectedFile({
            name: node.name,
            path: node.path,
            content: res.data.data.content,
          });
        }
      } catch (e) {
        console.error("Failed to fetch file content", e);
      } finally {
        setLoadingFileContent(false);
      }
    }
  };

  const navigateBreadcrumb = (index: number) => {
    if (index === -1) {
      setCurrentPath("");
      return;
    }
    const parts = currentPath.split("/");
    const newPath = parts.slice(0, index + 1).join("/");
    setCurrentPath(newPath);
  };

  const triggerReview = async () => {
    try {
      setActionMessage("Triggering AI Code Review job...");
      const res = await api.post(`/repositories/${id}/review`, {
        branch: activeBranch,
      });
      if (res.data?.success) {
        setActionMessage("AI Code Review completed successfully!");
      }
    } catch (e: any) {
      setActionMessage(`Review failed: ${e.response?.data?.message || e.message}`);
    }
  };

  const triggerIndexing = async () => {
    try {
      setActionMessage("Triggering RAG Vector Indexing...");
      const res = await api.post(`/chat/index/${id}`, {
        branch: activeBranch,
      });
      if (res.data?.success) {
        setActionMessage("Repository vector indexing completed successfully!");
      }
    } catch (e: any) {
      setActionMessage(`Indexing failed: ${e.response?.data?.message || e.message}`);
    }
  };

  // AI Operations Handlers
  const handlePrReview = async () => {
    if (!prNumberInput.trim()) return;
    try {
      setLoadingAi(true);
      setAiOutput(null);
      const res = await api.post(`/actions/repositories/${id}/pulls/${prNumberInput}/review`);
      if (res.data?.success && res.data.data) {
        setAiOutput(res.data.data.report);
      }
    } catch (error: any) {
      setAiOutput({ error: error.response?.data?.message || error.message });
    } finally {
      setLoadingAi(false);
    }
  };

  const handleAutoFix = async () => {
    if (!selectedFile || !issueInput.trim()) return;
    try {
      setLoadingAi(true);
      setAiOutput(null);
      const res = await api.post(`/actions/repositories/${id}/fix`, {
        filename: selectedFile.name,
        code: selectedFile.content,
        issue: issueInput,
      });
      if (res.data?.success && res.data.data) {
        setAiOutput(res.data.data);
      }
    } catch (error: any) {
      setAiOutput({ error: error.response?.data?.message || error.message });
    } finally {
      setLoadingAi(false);
    }
  };

  const handleGenerateTests = async () => {
    if (!selectedFile) return;
    try {
      setLoadingAi(true);
      setAiOutput(null);
      const res = await api.post(`/actions/repositories/${id}/generate-tests`, {
        filename: selectedFile.name,
        code: selectedFile.content,
      });
      if (res.data?.success && res.data.data) {
        setAiOutput(res.data.data);
      }
    } catch (error: any) {
      setAiOutput({ error: error.response?.data?.message || error.message });
    } finally {
      setLoadingAi(false);
    }
  };

  const handleGenerateDocs = async () => {
    if (!selectedFile) return;
    try {
      setLoadingAi(true);
      setAiOutput(null);
      const res = await api.post(`/actions/repositories/${id}/generate-docs`, {
        filename: selectedFile.name,
        code: selectedFile.content,
      });
      if (res.data?.success && res.data.data) {
        setAiOutput(res.data.data);
      }
    } catch (error: any) {
      setAiOutput({ error: error.response?.data?.message || error.message });
    } finally {
      setLoadingAi(false);
    }
  };

  const openAiAction = (mode: "fix" | "tests" | "docs" | "pr_review") => {
    setAiOutput(null);
    setIssueInput("");
    setPrNumberInput("");
    setActiveAiModal(mode);
  };

  const pathParts = currentPath ? currentPath.split("/") : [];

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto h-full overflow-hidden relative">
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
              <h1 className="text-xl font-bold font-sans">Repository Explorer</h1>
              <p className="text-zinc-500 text-xs">Browse files and run audits</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Branch Selector */}
            <div className="relative">
              <select
                value={activeBranch}
                onChange={(e) => setActiveBranch(e.target.value)}
                className="appearance-none h-10 pl-4 pr-10 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-600/50 cursor-pointer"
              >
                {branches.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 pointer-events-none" />
            </div>

            {/* AI PR Review */}
            <button
              onClick={() => openAiAction("pr_review")}
              className="flex items-center gap-2 h-10 px-4 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-150 dark:hover:bg-zinc-900 text-zinc-700 dark:text-zinc-300 font-medium text-xs md:text-sm transition-all"
            >
              <GitPullRequest className="h-4 w-4 text-indigo-500" />
              Review Pull Request
            </button>

            {/* Run Review */}
            <button
              onClick={triggerReview}
              className="flex items-center gap-2 h-10 px-4 rounded-xl bg-gradient-to-tr from-pink-600 to-indigo-600 hover:from-pink-500 hover:to-indigo-500 text-white font-medium text-xs md:text-sm transition-all shadow-md shadow-indigo-600/10"
            >
              <Sparkles className="h-4 w-4" />
              Code Review
            </button>

            {/* Run Indexing */}
            <button
              onClick={triggerIndexing}
              className="flex items-center gap-2 h-10 px-4 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-700 dark:text-zinc-300 font-medium text-xs md:text-sm transition-all"
            >
              <Database className="h-4 w-4" />
              Index Codebase (RAG)
            </button>
          </div>
        </div>

        {/* Action feedback message */}
        {actionMessage && (
          <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-200/50 dark:border-indigo-800/30 text-indigo-700 dark:text-indigo-300 text-sm font-medium shrink-0 animate-fade-in flex justify-between items-center">
            <span>{actionMessage}</span>
            <button onClick={() => setActionMessage("")} className="text-xs text-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-200">
              Dismiss
            </button>
          </div>
        )}

        {/* Breadcrumb bread crumbs */}
        <div className="flex flex-wrap items-center gap-1.5 text-sm font-medium border-b border-zinc-200/50 dark:border-zinc-800/50 pb-4 shrink-0">
          <button
            onClick={() => navigateBreadcrumb(-1)}
            className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
          >
            root
          </button>
          {pathParts.map((part, index) => (
            <React.Fragment key={part}>
              <ChevronRight className="h-4 w-4 text-zinc-400 shrink-0" />
              <button
                onClick={() => navigateBreadcrumb(index)}
                className={`transition-colors truncate max-w-[150px] ${
                  index === pathParts.length - 1
                    ? "text-zinc-900 dark:text-zinc-100 font-semibold"
                    : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                {part}
              </button>
            </React.Fragment>
          ))}
        </div>

        {/* Explorer Split Panel Pane */}
        <div className="flex-1 flex flex-col md:flex-row gap-6 min-h-0">
          {/* File Trees List */}
          <div className="w-full md:w-80 border border-zinc-200/50 dark:border-zinc-800/50 rounded-2xl bg-white dark:bg-zinc-900/50 overflow-y-auto p-4 shrink-0 flex flex-col gap-1 min-h-[250px] md:min-h-0">
            {loadingFiles ? (
              <div className="flex items-center justify-center py-10">
                <div className="h-6 w-6 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent"></div>
              </div>
            ) : files.length === 0 ? (
              <div className="text-center py-10 text-zinc-500 text-sm">
                No files found in this folder.
              </div>
            ) : (
              files.map((file) => (
                <button
                  key={file.path}
                  onClick={() => selectNode(file)}
                  className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800/50 text-left transition-colors w-full group"
                >
                  {file.type === "dir" ? (
                    <Folder className="h-4 w-5 text-indigo-500 shrink-0 group-hover:scale-105 transition-transform" />
                  ) : (
                    <FileCode className="h-4 w-5 text-zinc-400 shrink-0 group-hover:scale-105 transition-transform" />
                  )}
                  <span className="truncate">{file.name}</span>
                </button>
              ))
            )}
          </div>

          {/* Editor/Viewer Panel */}
          <div className="flex-1 border border-zinc-200/50 dark:border-zinc-800/50 rounded-2xl bg-white dark:bg-zinc-900/50 flex flex-col overflow-hidden min-h-0">
            {selectedFile ? (
              <>
                <div className="p-4 border-b border-zinc-200/50 dark:border-zinc-800/50 bg-zinc-50/50 dark:bg-zinc-900/30 flex justify-between items-center gap-4 shrink-0">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <FileText className="h-4 w-4 text-zinc-400" />
                    <span className="font-semibold text-sm truncate">{selectedFile.name}</span>
                  </div>

                  {/* AI Quick Actions inside File Panel */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => openAiAction("fix")}
                      className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold text-zinc-650 dark:text-zinc-350 transition-all"
                    >
                      <Wrench className="h-3.5 w-3.5 text-pink-500" />
                      Auto Fix
                    </button>
                    <button
                      onClick={() => openAiAction("tests")}
                      className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold text-zinc-650 dark:text-zinc-350 transition-all"
                    >
                      <GraduationCap className="h-3.5 w-3.5 text-amber-500" />
                      Generate Tests
                    </button>
                    <button
                      onClick={() => openAiAction("docs")}
                      className="flex items-center gap-1.5 h-8 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold text-zinc-650 dark:text-zinc-350 transition-all"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-cyan-500" />
                      Generate Docs
                    </button>
                  </div>
                </div>
                <div className="flex-1 overflow-auto p-6 bg-zinc-950 text-zinc-200 font-mono text-sm leading-relaxed whitespace-pre select-text selection:bg-indigo-500/30 selection:text-indigo-200">
                  <code>{selectedFile.content}</code>
                </div>
              </>
            ) : loadingFileContent ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-2">
                <div className="h-8 w-8 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent"></div>
                <span className="text-zinc-550 text-sm">Loading file content...</span>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-zinc-400">
                <FileCode className="h-10 w-10 mb-2.5 text-zinc-500" />
                <span className="font-medium">No file selected</span>
                <span className="text-xs text-zinc-550 mt-1">Click a file from the explorer pane to inspect its contents.</span>
              </div>
            )}
          </div>
        </div>

        {/* Global AI Floating Action Modal Overlay */}
        {activeAiModal && (
          <div className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm z-50 flex justify-end">
            <div className="w-full max-w-xl h-full border-l border-zinc-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900 shadow-2xl flex flex-col p-6 overflow-hidden animate-slide-in">
              
              {/* Modal Header */}
              <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-4 shrink-0">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-indigo-500" />
                  <h3 className="font-bold text-base font-sans capitalize">
                    {activeAiModal.replace("_", " ")}
                  </h3>
                </div>
                <button
                  onClick={() => setActiveAiModal(null)}
                  className="p-1 rounded-lg border hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-500"
                >
                  <XCircle className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 overflow-y-auto py-6 flex flex-col gap-6">
                {/* PR Review Inputs */}
                {activeAiModal === "pr_review" && !aiOutput && (
                  <div className="flex flex-col gap-4">
                    <div>
                      <span className="text-sm font-semibold">Enter Pull Request Number</span>
                      <span className="text-zinc-550 text-xs block mt-1">Specify which PR number from GitHub to scan changes and score</span>
                    </div>
                    <input
                      type="number"
                      placeholder="e.g. 1"
                      value={prNumberInput}
                      onChange={(e) => setPrNumberInput(e.target.value)}
                      className="h-10 px-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/50"
                    />
                    <button
                      onClick={handlePrReview}
                      disabled={loadingAi}
                      className="h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs tracking-wide uppercase transition-all flex items-center justify-center gap-2"
                    >
                      {loadingAi ? <Loader2 className="h-4 w-4 animate-spin" /> : "Review PR Changes"}
                    </button>
                  </div>
                )}

                {/* Code Auto-Fix Inputs */}
                {activeAiModal === "fix" && !aiOutput && (
                  <div className="flex flex-col gap-4">
                    <div>
                      <span className="text-sm font-semibold">Describe issue to fix</span>
                      <span className="text-zinc-550 text-xs block mt-1">Provide instructions or describe what bug to resolve in this file</span>
                    </div>
                    <textarea
                      rows={4}
                      placeholder="e.g. Extract hardcoded secrets to environment variables, handle async rejections"
                      value={issueInput}
                      onChange={(e) => setIssueInput(e.target.value)}
                      className="p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/50 resize-none font-sans"
                    />
                    <button
                      onClick={handleAutoFix}
                      disabled={loadingAi}
                      className="h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs tracking-wide uppercase transition-all flex items-center justify-center gap-2"
                    >
                      {loadingAi ? <Loader2 className="h-4 w-4 animate-spin" /> : "Generate Auto Fix"}
                    </button>
                  </div>
                )}

                {/* Loader State */}
                {loadingAi && activeAiModal !== "fix" && activeAiModal !== "pr_review" && (
                  <div className="flex-1 flex flex-col items-center justify-center gap-2">
                    <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
                    <span className="text-zinc-500 text-sm">Processing code changes...</span>
                  </div>
                )}

                {/* AI Output Renderers */}
                {aiOutput && (
                  <div className="flex flex-col gap-6">
                    {/* Error rendering */}
                    {aiOutput.error && (
                      <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-650 text-xs leading-relaxed">
                        {aiOutput.error}
                      </div>
                    )}

                    {/* Git Diff Output Rendering */}
                    {activeAiModal === "fix" && aiOutput.diff && (
                      <div className="flex flex-col gap-4">
                        <div className="p-3.5 rounded-xl bg-green-500/10 border border-green-500/20 text-green-700 dark:text-green-400 text-xs font-semibold flex items-center gap-2">
                          <CheckCircle className="h-4 w-4" />
                          <span>AI Auto Fix Diff generated!</span>
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Unified Git Diff</span>
                          <div className="p-4 rounded-xl bg-zinc-950 font-mono text-xs text-zinc-200 overflow-auto max-h-72 leading-normal select-text whitespace-pre">
                            {aiOutput.diff}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1">
                          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Technical Explanation</span>
                          <p className="text-zinc-650 dark:text-zinc-350 text-xs leading-relaxed">{aiOutput.explanation}</p>
                        </div>
                      </div>
                    )}

                    {/* PR Review Output Rendering */}
                    {activeAiModal === "pr_review" && aiOutput.readiness && (
                      <div className="flex flex-col gap-6">
                        {/* Summary panel */}
                        <div className="p-4 rounded-xl border border-zinc-150 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/20 flex items-center justify-between gap-4">
                          <div>
                            <span className="font-semibold text-sm">PR Merge Readiness</span>
                            <span className="text-zinc-500 text-xs mt-0.5 block">AI safety rating</span>
                          </div>
                          <span className={`px-3 py-1 rounded text-xs font-semibold ${
                            aiOutput.readiness === "READY_TO_MERGE" 
                              ? "bg-green-500/10 text-green-600 dark:text-green-400"
                              : aiOutput.readiness === "NEEDS_CHANGES"
                              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                              : "bg-red-500/10 text-red-6-50"
                          }`}>
                            {aiOutput.readiness.replace(/_/g, " ")}
                          </span>
                        </div>

                        {/* Files changed list */}
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Files Changed</span>
                          <div className="flex flex-wrap gap-2">
                            {aiOutput.files_changed.map((f: string) => (
                              <span key={f} className="px-2.5 py-1 rounded-md bg-zinc-100 dark:bg-zinc-800 font-mono text-[10px] text-zinc-550 dark:text-zinc-350">
                                {f}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Risks logs */}
                        <div className="flex flex-col gap-2">
                          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Security & Correctness Risks</span>
                          <ul className="flex flex-col gap-2">
                            {aiOutput.risks.map((r: string, index: number) => (
                              <li key={index} className="p-3 rounded-xl bg-red-500/5 border border-red-500/10 text-xs text-red-750 flex gap-2">
                                <span className="h-1.5 w-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                                <span className="leading-relaxed">{r}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Recommended Improvements */}
                        <div className="flex flex-col gap-2">
                          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Recommended Improvements</span>
                          <ul className="flex flex-col gap-2">
                            {aiOutput.improvements.map((imp: string, index: number) => (
                              <li key={index} className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 border border-zinc-150 dark:border-zinc-800 text-xs text-zinc-650 dark:text-zinc-350 flex gap-2">
                                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                                <span className="leading-relaxed">{imp}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    {/* Unit Test Output Rendering */}
                    {activeAiModal === "tests" && aiOutput.tests && (
                      <div className="flex flex-col gap-5">
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Generated Unit Tests</span>
                          <div className="p-4 rounded-xl bg-zinc-950 font-mono text-xs text-zinc-200 overflow-auto max-h-60 leading-normal select-text whitespace-pre">
                            {aiOutput.tests}
                          </div>
                        </div>

                        <div className="flex flex-col gap-2">
                          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Edge Cases Checked</span>
                          <ul className="flex flex-col gap-1.5">
                            {aiOutput.edge_cases.map((e: string, index: number) => (
                              <li key={index} className="flex gap-2.5 items-start text-xs">
                                <span className="h-2 w-2 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                                <span className="text-zinc-650 dark:text-zinc-350 leading-relaxed">{e}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Mock Payloads JSON</span>
                          <div className="p-4 rounded-xl bg-zinc-950 font-mono text-xs text-zinc-400 overflow-auto max-h-40 leading-normal select-text whitespace-pre">
                            {aiOutput.mock_data}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Docs Output Rendering */}
                    {activeAiModal === "docs" && aiOutput.readme && (
                      <div className="flex flex-col gap-5">
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Markdown README Snippet</span>
                          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 border border-zinc-200/50 dark:border-zinc-800/50 font-sans text-xs text-zinc-750 dark:text-zinc-300 overflow-auto max-h-48 leading-relaxed select-text whitespace-pre-wrap">
                            {aiOutput.readme}
                          </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">API Schemas Documentation</span>
                          <div className="p-4 rounded-xl bg-zinc-950 font-mono text-xs text-zinc-200 overflow-auto max-h-48 leading-normal select-text whitespace-pre">
                            {aiOutput.api_docs}
                          </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Function Scopes Documentation</span>
                          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 border border-zinc-200/50 dark:border-zinc-800/50 font-sans text-xs text-zinc-750 dark:text-zinc-300 overflow-auto max-h-48 leading-relaxed select-text whitespace-pre-wrap">
                            {aiOutput.function_docs}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              {activeAiModal === "fix" && !aiOutput && (
                <div className="flex justify-end border-t border-zinc-100 dark:border-zinc-800 pt-4 shrink-0">
                  <button
                    onClick={handleAutoFix}
                    disabled={loadingAi}
                    className="flex items-center gap-2 h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs tracking-wider uppercase transition-all shadow-md shadow-indigo-600/10"
                  >
                    {loadingAi && <Loader2 className="h-4 w-4 animate-spin" />}
                    Compile Fix
                  </button>
                </div>
              )}
              {activeAiModal === "pr_review" && !aiOutput && (
                <div className="flex justify-end border-t border-zinc-100 dark:border-zinc-800 pt-4 shrink-0">
                  <button
                    onClick={handlePrReview}
                    disabled={loadingAi}
                    className="flex items-center gap-2 h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs tracking-wider uppercase transition-all shadow-md shadow-indigo-600/10"
                  >
                    {loadingAi && <Loader2 className="h-4 w-4 animate-spin" />}
                    Review PR
                  </button>
                </div>
              )}
              {activeAiModal === "tests" && !aiOutput && (
                <div className="flex flex-col gap-4 border-t border-zinc-100 dark:border-zinc-800 pt-4 shrink-0">
                  <button
                    onClick={handleGenerateTests}
                    disabled={loadingAi}
                    className="h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 shadow-md shadow-indigo-600/10"
                  >
                    {loadingAi ? <Loader2 className="h-4 w-4 animate-spin" /> : "Generate Unit Tests"}
                  </button>
                </div>
              )}
              {activeAiModal === "docs" && !aiOutput && (
                <div className="flex flex-col gap-4 border-t border-zinc-100 dark:border-zinc-800 pt-4 shrink-0">
                  <button
                    onClick={handleGenerateDocs}
                    disabled={loadingAi}
                    className="h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 shadow-md shadow-indigo-600/10"
                  >
                    {loadingAi ? <Loader2 className="h-4 w-4 animate-spin" /> : "Generate Documentation"}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
