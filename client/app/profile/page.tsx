"use client";

import React from "react";
import { useAuth } from "@/components/AuthContext";
import DashboardLayout from "@/components/DashboardLayout";
import { 
  User, 
  Mail, 
  Calendar, 
  ShieldCheck, 
  Sparkles, 
  MessageSquare,
  FileCode
} from "lucide-react";

// Inline GitHub SVG Icon
const GithubIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg
    viewBox="0 0 24 24"
    width="16"
    height="16"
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

export default function UserProfile() {
  const { user } = useAuth();

  if (!user) return null;

  const stats = [
    { label: "Repositories Imported", value: 3, icon: <FileCode className="h-5 w-5 text-indigo-500" /> },
    { label: "AI Code Reviews Run", value: 12, icon: <Sparkles className="h-5 w-5 text-pink-500" /> },
    { label: "RAG Vector Chats", value: 24, icon: <MessageSquare className="h-5 w-5 text-violet-500" /> },
    { label: "Security Scanning Reports", value: 8, icon: <ShieldCheck className="h-5 w-5 text-red-500" /> },
  ];

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8 max-w-4xl mx-auto">
        {/* Profile Header card */}
        <div className="p-6 md:p-8 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 shadow-sm flex flex-col md:flex-row items-center md:items-start gap-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/5 to-transparent blur-3xl pointer-events-none" />
          
          {user.avatar ? (
            <img
              src={user.avatar}
              alt={user.name}
              className="h-24 w-24 rounded-2xl border-2 border-indigo-500/20 shadow-md ring-4 ring-indigo-500/5"
            />
          ) : (
            <div className="h-24 w-24 rounded-2xl bg-indigo-600/10 text-indigo-650 flex items-center justify-center font-bold text-4xl shadow-sm border border-indigo-200/20">
              {user.name.charAt(0)}
            </div>
          )}

          <div className="flex-1 flex flex-col items-center md:items-start gap-4 text-center md:text-left">
            <div>
              <h2 className="text-2xl font-bold font-sans tracking-tight">{user.name}</h2>
              <span className="text-zinc-550 dark:text-zinc-400 text-sm mt-1 block">Software Developer</span>
            </div>

            <div className="flex flex-wrap justify-center md:justify-start gap-x-6 gap-y-2 border-t border-zinc-100 dark:border-zinc-800/80 pt-4 w-full text-zinc-500 text-sm">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                <span>{user.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <GithubIcon />
                <span>github.com/{user.githubId || "github_user"}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <span>Joined July 2026</span>
              </div>
            </div>
          </div>
        </div>

        {/* Developer Performance Statistics Grid */}
        <div className="flex flex-col gap-4">
          <h3 className="font-bold text-base font-sans">Developer Activity Summary</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {stats.map((st, index) => (
              <div
                key={index}
                className="p-5 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 shadow-sm flex flex-col gap-4 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
              >
                <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/40 w-fit">
                  {st.icon}
                </div>
                <div>
                  <span className="text-zinc-500 text-xs font-semibold uppercase tracking-wider">{st.label}</span>
                  <h3 className="text-2xl font-extrabold mt-1 tracking-tight">{st.value}</h3>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
