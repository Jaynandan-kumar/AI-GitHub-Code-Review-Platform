"use client";

import React, { useEffect, useState, useRef, use } from "react";
import Link from "next/link";
import api from "@/lib/api";
import DashboardLayout from "@/components/DashboardLayout";
import { 
  ArrowLeft, 
  Send, 
  Plus, 
  MessageSquare, 
  Bot, 
  User as UserIcon,
  RefreshCw,
  FileCode
} from "lucide-react";

interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
}

interface Message {
  id: string;
  role: string;
  content: string;
  createdAt: string;
}

export default function RAGChat({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); // Repository ID
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const fetchChatSessions = async (selectLatest = true) => {
    try {
      setLoadingHistory(true);
      const res = await api.get(`/chat/history?repositoryId=${id}`);
      if (res.data?.success) {
        setSessions(res.data.data);
        if (selectLatest && res.data.data.length > 0) {
          setActiveSession(res.data.data[0]);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingHistory(false);
    }
  };

  const createNewSession = async () => {
    try {
      const res = await api.post("/chat", {
        repositoryId: id,
        title: `Chat Session #${sessions.length + 1}`,
      });
      if (res.data?.success) {
        const newSession = res.data.data;
        setSessions([newSession, ...sessions]);
        setActiveSession(newSession);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchMessages = async (chatId: string) => {
    try {
      const res = await api.get(`/chat/${chatId}/messages`);
      if (res.data?.success) {
        setMessages(res.data.data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchChatSessions(true);
  }, [id]);

  useEffect(() => {
    if (activeSession) {
      fetchMessages(activeSession.id);
    } else {
      setMessages([]);
    }
  }, [activeSession]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !activeSession || sending) return;

    const userMessageContent = input.trim();
    setInput("");
    setSending(true);

    const tempUserMsg: Message = {
      id: Math.random().toString(),
      role: "user",
      content: userMessageContent,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const res = await api.post(`/chat/${activeSession.id}/message`, {
        content: userMessageContent,
      });

      if (res.data?.success) {
        await fetchMessages(activeSession.id);
      }
    } catch (error) {
      console.error(error);
      const tempErrorMsg: Message = {
        id: Math.random().toString(),
        role: "assistant",
        content: "Sorry, I encountered an error searching your repository code vectors. Make sure you indexed the codebase first.",
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, tempErrorMsg]);
    } finally {
      setSending(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 max-w-7xl mx-auto h-[82vh] overflow-hidden">
        {/* Header Toolbar */}
        <div className="flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-xl font-bold font-sans">Repository Chat (RAG)</h1>
              <p className="text-zinc-500 text-xs">Query vectors and inspect file snippets</p>
            </div>
          </div>
        </div>

        {/* Chat Pane Grid */}
        <div className="flex-1 flex flex-col md:flex-row border border-zinc-200/50 dark:border-zinc-800/50 rounded-2xl bg-white dark:bg-zinc-900/50 overflow-hidden min-h-0 shadow-sm">
          {/* History Sidebar */}
          <div className="w-full md:w-64 border-r border-zinc-200/50 dark:border-zinc-800/50 flex flex-col shrink-0 max-h-[160px] md:max-h-none">
            <div className="p-4 border-b border-zinc-200/50 dark:border-zinc-800/50 flex justify-between items-center shrink-0">
              <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">Sessions</span>
              <button
                onClick={createNewSession}
                className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-colors"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 flex flex-row md:flex-col gap-2">
              {loadingHistory ? (
                <div className="flex justify-center items-center py-6 w-full">
                  <RefreshCw className="h-4 w-4 animate-spin text-indigo-600" />
                </div>
              ) : sessions.length === 0 ? (
                <div className="text-center py-6 text-zinc-550 text-xs w-full">
                  No sessions.
                </div>
              ) : (
                sessions.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setActiveSession(s)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-medium transition-all w-full shrink-0 md:shrink-none ${
                      activeSession?.id === s.id
                        ? "bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-300"
                        : "text-zinc-550 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    <MessageSquare className="h-4 w-4 shrink-0" />
                    <span className="truncate">{s.title}</span>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Chat Interface Panel */}
          <div className="flex-1 flex flex-col min-h-0 bg-zinc-50/50 dark:bg-zinc-950/20">
            {activeSession ? (
              <>
                {/* Message Log */}
                <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-zinc-400 max-w-sm mx-auto">
                      <Bot className="h-12 w-12 mb-3 text-indigo-500" />
                      <h3 className="font-bold text-base text-zinc-800 dark:text-zinc-200">Ask anything about this repo</h3>
                      <p className="text-xs text-zinc-500 mt-1.5 leading-relaxed">
                        Query functions complexity, search JWT variables, or ask: <span className="italic">"Where is the prisma schema config?"</span>
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isUser = msg.role === "user";
                      return (
                        <div
                          key={msg.id}
                          className={`flex gap-3 max-w-[85%] ${
                            isUser ? "ml-auto flex-row-reverse" : "mr-auto"
                          }`}
                        >
                          <div className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 text-white ${
                            isUser ? "bg-indigo-600" : "bg-zinc-800"
                          }`}>
                            {isUser ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                          </div>

                          <div className={`p-4 rounded-2xl text-sm leading-relaxed ${
                            isUser
                              ? "bg-indigo-600 text-white shadow-sm rounded-tr-none"
                              : "bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800/50 rounded-tl-none text-zinc-805 dark:text-zinc-200 shadow-sm"
                          }`}>
                            <p className="whitespace-pre-wrap select-text">{msg.content}</p>
                          </div>
                        </div>
                      );
                    })
                  )}

                  {sending && (
                    <div className="flex gap-3 mr-auto items-center">
                      <div className="h-8 w-8 rounded-full bg-zinc-800 flex items-center justify-center text-white">
                        <Bot className="h-4 w-4" />
                      </div>
                      <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800/50 text-sm rounded-tl-none flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-zinc-400 animate-bounce" />
                        <span className="h-2 w-2 rounded-full bg-zinc-400 animate-bounce [animation-delay:0.2s]" />
                        <span className="h-2 w-2 rounded-full bg-zinc-400 animate-bounce [animation-delay:0.4s]" />
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Input Tray */}
                <form
                  onSubmit={handleSendMessage}
                  className="p-4 border-t border-zinc-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/50 flex gap-3 shrink-0"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask about variables, routing paths, cryptography algorithms..."
                    className="flex-1 h-11 px-4 rounded-xl border border-zinc-200/50 dark:border-zinc-800/50 bg-zinc-50/50 dark:bg-zinc-950/50 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600/50"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || sending}
                    className="flex items-center justify-center h-11 w-11 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/10 transition-colors disabled:opacity-50 disabled:pointer-events-none"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-zinc-400">
                <MessageSquare className="h-10 w-10 mb-2 text-zinc-500" />
                <span className="font-medium">No chat session selected</span>
                <span className="text-xs text-zinc-505 mt-1">Select a session from the sidebar or start a new one to begin.</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
