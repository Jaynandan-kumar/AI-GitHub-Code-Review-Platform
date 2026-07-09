"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import DashboardLayout from "@/components/DashboardLayout";
import { 
  FolderPlus, 
  Search, 
  GitBranch, 
  Sparkles, 
  MessageSquare, 
  LineChart, 
  ShieldAlert, 
  Folder,
  RefreshCw,
  Plus
} from "lucide-react";

interface Repository {
  id: string;
  githubRepoId: number;
  name: string;
  fullName: string;
  description?: string;
  language?: string;
  stars: number;
}

interface GithubRepo {
  githubRepoId: number;
  name: string;
  fullName: string;
  description: string | null;
  isPrivate: boolean;
  language: string | null;
}

export default function Dashboard() {
  const [repos, setRepos] = useState<Repository[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [githubRepos, setGithubRepos] = useState<GithubRepo[]>([]);
  const [loadingGithub, setLoadingGithub] = useState(false);
  const [importingId, setImportingId] = useState<number | null>(null);

  const fetchImportedRepos = async () => {
    try {
      setLoading(true);
      const res = await api.get("/repositories");
      if (res.data?.success) {
        setRepos(res.data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchImportedRepos();
  }, []);

  const openImportModal = async () => {
    setModalOpen(true);
    setLoadingGithub(true);
    try {
      const res = await api.get("/repositories/github");
      if (res.data?.success) {
        setGithubRepos(res.data.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingGithub(false);
    }
  };

  const importRepository = async (githubRepo: GithubRepo) => {
    try {
      setImportingId(githubRepo.githubRepoId);
      const res = await api.post("/repositories/import", {
        githubRepoId: githubRepo.githubRepoId,
        name: githubRepo.name,
        fullName: githubRepo.fullName,
        description: githubRepo.description,
      });
      if (res.data?.success) {
        // Refresh imported list
        fetchImportedRepos();
        setModalOpen(false);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setImportingId(null);
    }
  };

  const filteredRepos = repos.filter((r) =>
    r.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.fullName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 max-w-6xl mx-auto">
        {/* Page Title & Import Action */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold font-sans">Imported Repositories</h1>
            <p className="text-zinc-500 dark:text-zinc-400 text-sm">Select a codebase to explore or start AI audits</p>
          </div>
          <button
            onClick={openImportModal}
            className="flex items-center gap-2 h-11 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all shadow-md shadow-indigo-600/10"
          >
            <FolderPlus className="h-4 w-4" />
            Import Repository
          </button>
        </div>

        {/* Search Filter */}
        <div className="relative w-full max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" />
          <input
            type="text"
            placeholder="Search imported repositories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-11 pl-12 pr-4 rounded-xl border border-zinc-200/50 dark:border-zinc-800/50 bg-white/50 dark:bg-zinc-900/50 backdrop-blur-sm text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/50"
          />
        </div>

        {/* Repos Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
          </div>
        ) : filteredRepos.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl bg-white/30 dark:bg-zinc-900/10 backdrop-blur-sm">
            <Folder className="h-12 w-12 text-zinc-400 mx-auto mb-4" />
            <h3 className="font-semibold text-lg">No repositories imported yet</h3>
            <p className="text-zinc-500 text-sm mt-1 mb-6">Import your first GitHub repository to start AI Code Reviews</p>
            <button
              onClick={openImportModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all"
            >
              <Plus className="h-4 w-4" />
              Import Now
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRepos.map((repo) => (
              <div
                key={repo.id}
                className="p-6 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 flex flex-col justify-between gap-5 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all duration-300 shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-2 text-zinc-500 text-xs mb-2">
                    <Folder className="h-4 w-4" />
                    <span>{repo.language || "Unknown Language"}</span>
                  </div>
                  <h3 className="font-bold text-lg leading-tight tracking-tight mb-2 truncate">{repo.name}</h3>
                  <p className="text-zinc-500 dark:text-zinc-400 text-xs line-clamp-2 h-8">
                    {repo.description || "No repository description provided."}
                  </p>
                </div>

                {/* Actions Grid */}
                <div className="grid grid-cols-5 gap-2 border-t border-zinc-100 dark:border-zinc-800/80 pt-4">
                  <Link
                    href={`/repos/${repo.id}`}
                    title="Code Explorer"
                    className="p-2.5 rounded-xl hover:bg-indigo-50 dark:hover:bg-indigo-950/20 text-zinc-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors flex justify-center"
                  >
                    <GitBranch className="h-5 w-5" />
                  </Link>

                  <Link
                    href={`/reviews/${repo.id}`}
                    title="AI Code Review"
                    className="p-2.5 rounded-xl hover:bg-pink-50 dark:hover:bg-pink-950/20 text-zinc-500 hover:text-pink-600 dark:hover:text-pink-400 transition-colors flex justify-center"
                  >
                    <Sparkles className="h-5 w-5" />
                  </Link>

                  <Link
                    href={`/chat/${repo.id}`}
                    title="RAG Repository Chat"
                    className="p-2.5 rounded-xl hover:bg-violet-50 dark:hover:bg-violet-950/20 text-zinc-500 hover:text-violet-600 dark:hover:text-violet-400 transition-colors flex justify-center"
                  >
                    <MessageSquare className="h-5 w-5" />
                  </Link>

                  <Link
                    href={`/analytics/${repo.id}`}
                    title="Insights Analytics"
                    className="p-2.5 rounded-xl hover:bg-cyan-50 dark:hover:bg-cyan-950/20 text-zinc-500 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors flex justify-center"
                  >
                    <LineChart className="h-5 w-5" />
                  </Link>

                  <Link
                    href={`/security/${repo.id}`}
                    title="Security Scan"
                    className="p-2.5 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/20 text-zinc-500 hover:text-red-600 dark:hover:text-red-400 transition-colors flex justify-center"
                  >
                    <ShieldAlert className="h-5 w-5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Import Modal */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/30 backdrop-blur-sm">
            <div className="w-full max-w-lg bg-white dark:bg-zinc-900 border border-zinc-205 dark:border-zinc-800 rounded-2xl shadow-xl flex flex-col max-h-[80vh] overflow-hidden">
              <div className="p-6 border-b border-zinc-150 dark:border-zinc-800 flex justify-between items-center">
                <h3 className="font-bold text-lg">Import from GitHub</h3>
                <button
                  onClick={() => setModalOpen(false)}
                  className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  Close
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
                {loadingGithub ? (
                  <div className="flex flex-col items-center justify-center py-20 gap-3">
                    <RefreshCw className="h-8 w-8 animate-spin text-indigo-600" />
                    <span className="text-zinc-500 text-sm">Fetching repositories from GitHub...</span>
                  </div>
                ) : githubRepos.length === 0 ? (
                  <div className="text-center py-10">
                    <p className="text-zinc-500 text-sm">No repositories found in your GitHub account.</p>
                  </div>
                ) : (
                  githubRepos.map((repo) => {
                    const isAlreadyImported = repos.some((r) => r.githubRepoId === repo.githubRepoId);
                    return (
                      <div
                        key={repo.githubRepoId}
                        className="p-4 rounded-xl border border-zinc-200/50 dark:border-zinc-800/50 bg-zinc-50/50 dark:bg-zinc-900/30 flex justify-between items-center gap-4 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
                      >
                        <div className="overflow-hidden">
                          <h4 className="font-semibold text-sm truncate">{repo.fullName}</h4>
                          <span className="text-zinc-550 text-xs">{repo.language || "No language"}</span>
                        </div>
                        <button
                          disabled={isAlreadyImported || importingId !== null}
                          onClick={() => importRepository(repo)}
                          className={`px-4 py-2 rounded-xl text-xs font-semibold tracking-wide shadow-sm transition-all shrink-0 ${
                            isAlreadyImported
                              ? "bg-zinc-100 dark:bg-zinc-800 text-zinc-400 border border-zinc-200 dark:border-zinc-700 cursor-not-allowed shadow-none"
                              : "bg-indigo-600 hover:bg-indigo-500 text-white"
                          }`}
                        >
                          {importingId === repo.githubRepoId ? (
                            <RefreshCw className="h-3 w-3 animate-spin mx-auto" />
                          ) : isAlreadyImported ? (
                            "Imported"
                          ) : (
                            "Import"
                          )}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
