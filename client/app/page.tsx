"use client";

import Link from "next/link";
import { useAuth } from "@/components/AuthContext";
import { 
  Code2, 
  ShieldAlert, 
  MessageSquareCode, 
  LineChart, 
  ArrowRight
} from "lucide-react";

// Inline GitHub SVG Icon
const GithubIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    viewBox="0 0 24 24"
    width="20"
    height="20"
    stroke="currentColor"
    strokeWidth="2"
    fill="none"
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

export default function LandingPage() {
  const { user, loginWithGithub } = useAuth();

  return (
    <div className="flex flex-col min-h-screen bg-zinc-950 text-white font-sans overflow-x-hidden selection:bg-indigo-500 selection:text-white">
      {/* Background Gradients */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[500px] bg-gradient-to-b from-indigo-500/10 via-violet-500/5 to-transparent blur-3xl pointer-events-none -z-10" />

      {/* Top Navbar */}
      <header className="flex h-20 w-full items-center justify-between px-6 md:px-12 max-w-7xl mx-auto shrink-0">
        <div className="flex items-center gap-2 font-bold text-xl">
          <div className="p-2 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 text-white">
            <Code2 className="h-5 w-5" />
          </div>
          <span>CodeScan<span className="text-indigo-500">.ai</span></span>
        </div>

        <div>
          {user ? (
            <Link
              href="/dashboard"
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-medium text-sm transition-all duration-200 shadow-md shadow-indigo-600/15"
            >
              Go to Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              href="/login"
              className="px-5 py-2.5 rounded-xl border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900/50 font-medium text-sm transition-all"
            >
              Sign In
            </Link>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-6 max-w-5xl mx-auto py-20 md:py-32 gap-8">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/5 text-indigo-400 font-medium text-xs md:text-sm tracking-wide uppercase animate-pulse">
          ✨ Next-Gen Code Analysis
        </div>

        <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-tight bg-gradient-to-b from-white via-zinc-100 to-zinc-500 bg-clip-text text-transparent max-w-4xl">
          Supercharge Your Code Quality with AI Reviewers
        </h1>

        <p className="text-zinc-400 text-lg md:text-xl max-w-2xl leading-relaxed">
          Automate reviews, detect zero-day security vulnerabilities, inspect dependencies, and chat directly with your codebase using local RAG databases.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 mt-4 w-full sm:w-auto">
          {user ? (
            <Link
              href="/dashboard"
              className="flex items-center justify-center gap-2 h-12 px-8 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-medium transition-all shadow-md shadow-indigo-600/15"
            >
              Get Started
              <ArrowRight className="h-5 w-5" />
            </Link>
          ) : (
            <button
              onClick={loginWithGithub}
              className="flex items-center justify-center gap-3 h-12 px-8 rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 font-medium transition-all shadow-md"
            >
              <GithubIcon />
              Sign In with GitHub
            </button>
          )}
          <a
            href="#features"
            className="flex items-center justify-center h-12 px-8 rounded-xl border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900/50 font-medium transition-all"
          >
            Learn More
          </a>
        </div>

        {/* Feature Highlights Grid */}
        <section id="features" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full mt-24">
          <div className="p-6 rounded-2xl border border-zinc-800/80 bg-zinc-900/30 text-left flex flex-col gap-4 hover:border-zinc-700 hover:bg-zinc-900/50 transition-all duration-300">
            <div className="p-3 rounded-xl bg-indigo-600/10 text-indigo-400 w-fit">
              <Code2 className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-lg">AI Code Review</h3>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Provides deep inspection checking style issues, duplicate logic, and code quality scoring.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-zinc-800/80 bg-zinc-900/30 text-left flex flex-col gap-4 hover:border-zinc-700 hover:bg-zinc-900/50 transition-all duration-300">
            <div className="p-3 rounded-xl bg-red-600/10 text-red-400 w-fit">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-lg">Security Scanner</h3>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Detects SQL Injection, XSS risks, hardcoded credentials, and outdated dependencies.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-zinc-800/80 bg-zinc-900/30 text-left flex flex-col gap-4 hover:border-zinc-700 hover:bg-zinc-900/50 transition-all duration-300">
            <div className="p-3 rounded-xl bg-violet-600/10 text-violet-400 w-fit">
              <MessageSquareCode className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-lg">Codebase Chat</h3>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Chat directly with your repository using local Qdrant vector-search retrieval context.
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-zinc-800/80 bg-zinc-900/30 text-left flex flex-col gap-4 hover:border-zinc-700 hover:bg-zinc-900/50 transition-all duration-300">
            <div className="p-3 rounded-xl bg-cyan-600/10 text-cyan-400 w-fit">
              <LineChart className="h-6 w-6" />
            </div>
            <h3 className="font-bold text-lg">Insights Hub</h3>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Track overall quality scores, technical debt estimates, and download review summaries.
            </p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="h-20 w-full border-t border-zinc-900 flex items-center justify-between px-6 md:px-12 max-w-7xl mx-auto shrink-0 text-zinc-500 text-sm">
        <span>© 2026 CodeScan.ai. All rights reserved.</span>
        <span>Built with Next.js & Gemini API</span>
      </footer>
    </div>
  );
}
