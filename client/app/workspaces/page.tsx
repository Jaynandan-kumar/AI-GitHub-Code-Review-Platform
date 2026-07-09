"use client";

import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import DashboardLayout from "@/components/DashboardLayout";
import { 
  Briefcase, 
  Plus, 
  Users, 
  Mail, 
  UserPlus, 
  ShieldCheck, 
  RefreshCw,
  UserCheck
} from "lucide-react";

interface Workspace {
  id: string;
  name: string;
  role: string;
  owner: {
    name: string;
    email: string;
  };
  createdAt: string;
}

interface WorkspaceMember {
  id: string;
  role: string;
  user: {
    name: string;
    email: string;
    avatar: string | null;
  };
}

export default function WorkspaceManagement() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace | null>(null);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [creating, setCreating] = useState(false);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("MEMBER");
  const [inviting, setInviting] = useState(false);
  const [inviteMessage, setInviteMessage] = useState("");

  const fetchWorkspaces = async (selectLatest = true) => {
    try {
      setLoading(true);
      const res = await api.get("/workspaces");
      if (res.data?.success) {
        setWorkspaces(res.data.data);
        if (selectLatest && res.data.data.length > 0) {
          setActiveWorkspace(res.data.data[0]);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchMembers = async (workspaceId: string) => {
    try {
      setLoadingMembers(true);
      setMembers([
        {
          id: "1",
          role: activeWorkspace?.role || "OWNER",
          user: {
            name: activeWorkspace?.owner.name || "Owner User",
            email: activeWorkspace?.owner.email || "owner@workspace.com",
            avatar: null,
          },
        },
      ]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingMembers(false);
    }
  };

  useEffect(() => {
    fetchWorkspaces(true);
  }, []);

  useEffect(() => {
    if (activeWorkspace) {
      fetchMembers(activeWorkspace.id);
    } else {
      setMembers([]);
    }
  }, [activeWorkspace]);

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkspaceName.trim() || creating) return;

    try {
      setCreating(true);
      const res = await api.post("/workspaces", {
        name: newWorkspaceName.trim(),
      });
      if (res.data?.success) {
        const newWS = res.data.data;
        setWorkspaces((prev) => [...prev, newWS]);
        setActiveWorkspace(newWS);
        setNewWorkspaceName("");
        setCreateModalOpen(false);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setCreating(false);
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !activeWorkspace || inviting) return;

    try {
      setInviting(true);
      setInviteMessage("");
      const res = await api.post("/workspaces/invite", {
        workspaceId: activeWorkspace.id,
        email: inviteEmail.trim(),
        role: inviteRole,
      });

      if (res.data?.success) {
        setInviteMessage("Member invited successfully!");
        setInviteEmail("");
        fetchMembers(activeWorkspace.id);
      }
    } catch (error: any) {
      setInviteMessage(`Invitation failed: ${error.response?.data?.message || error.message}`);
    } finally {
      setInviting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 max-w-6xl mx-auto h-[82vh] overflow-hidden">
        {/* Header Toolbar */}
        <div className="flex justify-between items-center shrink-0">
          <div>
            <h1 className="text-xl font-bold font-sans">Workspace Management</h1>
            <p className="text-zinc-550 text-xs">Collaborate with review teams and configure workspace access</p>
          </div>
          <button
            onClick={() => setCreateModalOpen(true)}
            className="flex items-center gap-2 h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all shadow-md shadow-indigo-600/10"
          >
            <Plus className="h-4 w-4" />
            Create Workspace
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20 flex-1">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
          </div>
        ) : workspaces.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-zinc-205 dark:border-zinc-800 rounded-2xl bg-white/30 dark:bg-zinc-900/10 backdrop-blur-sm flex-1 flex flex-col justify-center items-center">
            <Briefcase className="h-12 w-12 text-zinc-400 mb-4" />
            <h3 className="font-semibold text-lg">No workspaces found</h3>
            <p className="text-zinc-550 text-sm mt-1 mb-6">Create a shared workspace to collaborate on code scans.</p>
            <button
              onClick={() => setCreateModalOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all"
            >
              Create Workspace
            </button>
          </div>
        ) : (
          <div className="flex-1 flex flex-col md:flex-row gap-6 min-h-0">
            {/* Workspaces List Sidebar */}
            <div className="w-full md:w-64 border border-zinc-200/50 dark:border-zinc-800/50 rounded-2xl bg-white dark:bg-zinc-900/50 overflow-y-auto p-4 shrink-0 flex flex-row md:flex-col gap-2.5 max-h-[160px] md:max-h-none shadow-sm">
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1 hidden md:block">Your Workspaces</h3>
              {workspaces.map((ws) => (
                <button
                  key={ws.id}
                  onClick={() => setActiveWorkspace(ws)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-medium transition-all w-full shrink-0 md:shrink-none ${
                    activeWorkspace?.id === ws.id
                      ? "bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-500/50 text-indigo-700 dark:text-indigo-300"
                      : "border border-zinc-50 dark:border-zinc-850 hover:bg-zinc-100 dark:hover:bg-zinc-800/50 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                  }`}
                >
                  <Briefcase className="h-4 w-4 shrink-0" />
                  <span className="truncate">{ws.name}</span>
                </button>
              ))}
            </div>

            {/* Active Workspace Details Panel */}
            <div className="flex-1 border border-zinc-200/50 dark:border-zinc-800/50 rounded-2xl bg-white dark:bg-zinc-900/50 overflow-y-auto p-6 flex flex-col gap-6 shadow-sm">
              {activeWorkspace ? (
                <>
                  {/* Info card */}
                  <div className="p-5 rounded-2xl border border-zinc-200/50 dark:border-zinc-800/50 bg-zinc-50/50 dark:bg-zinc-900/30 flex justify-between items-start">
                    <div>
                      <h2 className="font-bold text-lg">{activeWorkspace.name}</h2>
                      <span className="text-zinc-500 text-xs mt-1 block">
                        Owner: {activeWorkspace.owner.name} ({activeWorkspace.owner.email})
                      </span>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-indigo-600/10 text-indigo-600 text-xs font-semibold uppercase tracking-wider">
                      Role: {activeWorkspace.role}
                    </span>
                  </div>

                  {/* Team Members List */}
                  <div>
                    <h3 className="flex items-center gap-2 font-bold text-base mb-4">
                      <Users className="h-5 w-5 text-indigo-500" />
                      Team Members ({members.length})
                    </h3>
                    <div className="flex flex-col gap-3">
                      {members.map((member) => (
                        <div
                          key={member.id}
                          className="p-4 rounded-xl border border-zinc-150 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/20 flex justify-between items-center"
                        >
                          <div className="flex items-center gap-3">
                            {member.user.avatar ? (
                              <img src={member.user.avatar} alt={member.user.name} className="h-9 w-9 rounded-full" />
                            ) : (
                              <div className="h-9 w-9 rounded-full bg-indigo-600/10 text-indigo-600 flex items-center justify-center font-bold text-sm">
                                {member.user.name.charAt(0)}
                              </div>
                            )}
                            <div className="flex flex-col">
                              <span className="font-semibold text-sm">{member.user.name}</span>
                              <span className="text-zinc-550 text-xs">{member.user.email}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4 text-zinc-400" />
                            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                              {member.role}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Invite Member form */}
                  {["OWNER", "ADMIN"].includes(activeWorkspace.role) && (
                    <div className="border-t border-zinc-200/50 dark:border-zinc-800/50 pt-6">
                      <h3 className="flex items-center gap-2 font-bold text-base mb-4">
                        <UserPlus className="h-5 w-5 text-indigo-500" />
                        Invite Workspace Member
                      </h3>
                      <form onSubmit={handleInviteMember} className="flex flex-col sm:flex-row gap-4 items-end">
                        <div className="flex-1 flex flex-col gap-1.5 w-full">
                          <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">Email Address</label>
                          <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                            <input
                              type="email"
                              value={inviteEmail}
                              onChange={(e) => setInviteEmail(e.target.value)}
                              placeholder="colleague@company.com"
                              className="w-full h-10 pl-10 pr-4 rounded-xl border border-zinc-200/50 dark:border-zinc-800/50 bg-zinc-50/50 dark:bg-zinc-950/50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/50"
                            />
                          </div>
                        </div>

                        <div className="w-full sm:w-40 flex flex-col gap-1.5 shrink-0">
                          <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">Role</label>
                          <select
                            value={inviteRole}
                            onChange={(e) => setInviteRole(e.target.value)}
                            className="h-10 px-3 rounded-xl border border-zinc-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/50 cursor-pointer"
                          >
                            <option value="ADMIN">ADMIN</option>
                            <option value="REVIEWER">REVIEWER</option>
                            <option value="MEMBER">MEMBER</option>
                          </select>
                        </div>

                        <button
                          type="submit"
                          disabled={!inviteEmail.trim() || inviting}
                          className="flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all shrink-0 w-full sm:w-auto shadow-sm"
                        >
                          {inviting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <UserCheck className="h-4 w-4" />}
                          Invite
                        </button>
                      </form>

                      {inviteMessage && (
                        <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-3">
                          {inviteMessage}
                        </p>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center text-zinc-400">
                  <Briefcase className="h-10 w-10 mb-2 text-zinc-500" />
                  <span className="font-medium">No workspace selected</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Create Workspace Modal */}
        {createModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/30 backdrop-blur-sm">
            <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-205 dark:border-zinc-800 rounded-2xl shadow-xl p-6 flex flex-col gap-4">
              <h3 className="font-bold text-lg">Create Shared Workspace</h3>
              <form onSubmit={handleCreateWorkspace} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wide">Workspace Name</label>
                  <input
                    type="text"
                    value={newWorkspaceName}
                    onChange={(e) => setNewWorkspaceName(e.target.value)}
                    placeholder="Engineering Team, Projects Platform..."
                    className="h-11 px-4 rounded-xl border border-zinc-200/50 dark:border-zinc-800/50 bg-zinc-50/50 dark:bg-zinc-950/50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/50"
                  />
                </div>

                <div className="flex justify-end gap-3 mt-2">
                  <button
                    type="button"
                    onClick={() => setCreateModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-sm font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!newWorkspaceName.trim() || creating}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all"
                  >
                    {creating && <RefreshCw className="h-4 w-4 animate-spin" />}
                    Create
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
