"use client";

import { useAuth } from "@/components/AuthContext";
import { Code2 } from "lucide-react";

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

export default function LoginPage() {
  const { loginWithGithub, loading } = useAuth();

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-white font-sans relative px-6">
      {/* Background gradients */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[350px] h-[350px] bg-indigo-500/10 blur-3xl pointer-events-none -z-10" />

      {/* Login Card */}
      <div className="w-full max-w-md p-8 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 backdrop-blur-md flex flex-col gap-6 text-center shadow-xl">
        {/* Logo */}
        <div className="flex flex-col items-center gap-3">
          <div className="p-3.5 rounded-2xl bg-gradient-to-tr from-indigo-600 to-violet-500 text-white shadow-lg shadow-indigo-600/10">
            <Code2 className="h-7 w-7" />
          </div>
          <h2 className="font-extrabold text-2xl tracking-tight">CodeScan<span className="text-indigo-500">.ai</span></h2>
          <p className="text-zinc-400 text-sm">AI Code Reviews, Security Scans, and RAG Chat</p>
        </div>

        <div className="border-t border-zinc-800/80 my-2" />

        <div className="flex flex-col gap-4">
          <p className="text-zinc-300 text-sm leading-relaxed">
            Connect your GitHub account to import repositories, inspect branches, run AI code audits, and collaborate with your team.
          </p>

          <button
            onClick={loginWithGithub}
            disabled={loading}
            className="flex items-center justify-center gap-3 h-12 w-full mt-2 rounded-xl bg-white hover:bg-zinc-200 text-zinc-950 font-semibold transition-all duration-200 shadow-md disabled:opacity-50 disabled:pointer-events-none"
          >
            <GithubIcon />
            <span>Sign In with GitHub</span>
          </button>
        </div>

        <p className="text-zinc-500 text-xs mt-2">
          By signing in, you authorize CodeScan.ai to view your public email and access repository code.
        </p>
      </div>
    </div>
  );
}
