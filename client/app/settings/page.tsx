"use client";

import React, { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { 
  Settings, 
  Bell, 
  Moon, 
  Sun, 
  Key, 
  Lock, 
  CheckCircle,
  Database,
  GitBranch,
  Save
} from "lucide-react";

export default function SettingsPage() {
  const [theme, setTheme] = useState("dark");
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [slackAlerts, setSlackAlerts] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const saveSettings = () => {
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-8 max-w-4xl mx-auto">
        {/* Settings Panel Title */}
        <div>
          <h1 className="text-xl font-bold font-sans">Settings & Preferences</h1>
          <p className="text-zinc-550 text-xs">Configure your notification streams, theme modes, and API keys</p>
        </div>

        {/* Action feedback */}
        {saveSuccess && (
          <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-200/50 dark:border-indigo-800/30 text-indigo-700 dark:text-indigo-300 text-sm font-semibold flex items-center gap-2 animate-fade-in shrink-0">
            <CheckCircle className="h-4 w-4" />
            <span>Preferences saved successfully!</span>
          </div>
        )}

        <div className="flex flex-col gap-6">
          {/* Theme Settings Card */}
          <div className="p-6 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 shadow-sm flex flex-col gap-4">
            <h3 className="flex items-center gap-2 font-bold text-base font-sans">
              <Sun className="h-5 w-5 text-indigo-500 dark:hidden" />
              <Moon className="h-5 w-5 text-indigo-400 hidden dark:block" />
              Interface Theme
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                  theme === "light"
                    ? "border-indigo-600 bg-indigo-50/10 text-indigo-650"
                    : "border-zinc-150 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 text-zinc-500"
                }`}
              >
                <Sun className="h-5 w-5" />
                <span className="text-xs font-semibold uppercase tracking-wider">Light Theme</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`p-4 rounded-xl border flex flex-col items-center gap-2 transition-all ${
                  theme === "dark"
                    ? "border-indigo-600 bg-indigo-50/10 text-indigo-400"
                    : "border-zinc-150 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 text-zinc-505"
                }`}
              >
                <Moon className="h-5 w-5" />
                <span className="text-xs font-semibold uppercase tracking-wider">Dark Theme</span>
              </button>
            </div>
          </div>

          {/* Notifications Card */}
          <div className="p-6 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 shadow-sm flex flex-col gap-5">
            <h3 className="flex items-center gap-2 font-bold text-base font-sans">
              <Bell className="h-5 w-5 text-indigo-500" />
              Event Notifications
            </h3>
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="font-semibold text-sm block">Email Scan Alerts</span>
                  <span className="text-zinc-550 text-xs mt-0.5 block">Dispatch summary report PDF when reviews complete</span>
                </div>
                <input
                  type="checkbox"
                  checked={emailAlerts}
                  onChange={(e) => setEmailAlerts(e.target.checked)}
                  className="h-5 w-5 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-600 cursor-pointer"
                />
              </div>

              <div className="border-t border-zinc-100 dark:border-zinc-800/80 my-1" />

              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="font-semibold text-sm block">Slack Integrations</span>
                  <span className="text-zinc-555 text-xs mt-0.5 block">Send message warning logs to workspace channels</span>
                </div>
                <input
                  type="checkbox"
                  checked={slackAlerts}
                  onChange={(e) => setSlackAlerts(e.target.checked)}
                  className="h-5 w-5 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-600 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Connected APIs Card */}
          <div className="p-6 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 shadow-sm flex flex-col gap-4">
            <h3 className="flex items-center gap-2 font-bold text-base font-sans">
              <Key className="h-5 w-5 text-indigo-500" />
              Connected Configurations (Read-Only)
            </h3>
            <div className="flex flex-col gap-3">
              <div className="p-4 rounded-xl border border-zinc-150 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/20 flex justify-between items-center gap-4">
                <div className="flex items-center gap-3 overflow-hidden">
                  <Database className="h-5 w-5 text-zinc-400 shrink-0" />
                  <div className="overflow-hidden">
                    <span className="font-semibold text-sm block">Neon Cloud PostgreSQL</span>
                    <span className="text-zinc-500 text-xs truncate block">postgresql://neondb_owner:***@ep-old-feather.neon.tech</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 bg-green-500/10 text-green-600 dark:text-green-400 px-2.5 py-1 rounded-md text-xs font-semibold shrink-0">
                  <Lock className="h-3.5 w-3.5" />
                  Active
                </div>
              </div>

              <div className="p-4 rounded-xl border border-zinc-150 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/20 flex justify-between items-center gap-4">
                <div className="flex items-center gap-3 overflow-hidden">
                  <GitBranch className="h-5 w-5 text-zinc-400 shrink-0" />
                  <div className="overflow-hidden">
                    <span className="font-semibold text-sm block">GitHub OAuth 2.0 Integration</span>
                    <span className="text-zinc-500 text-xs truncate block">Access Scope: user:email, repo read/write permissions</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 bg-green-500/10 text-green-600 dark:text-green-400 px-2.5 py-1 rounded-md text-xs font-semibold shrink-0">
                  <Lock className="h-3.5 w-3.5" />
                  Connected
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Save footer */}
        <div className="flex justify-end border-t border-zinc-200/50 dark:border-zinc-800/50 pt-6">
          <button
            onClick={saveSettings}
            className="flex items-center gap-2 h-11 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-all shadow-md shadow-indigo-600/10"
          >
            <Save className="h-4 w-4" />
            Save Preferences
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}
