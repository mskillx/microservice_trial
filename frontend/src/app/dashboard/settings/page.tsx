"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { User, Save } from "lucide-react";
import { api } from "@/lib/api";
import { useStore } from "@/store/useStore";
import DashboardLayout from "@/components/layout/DashboardLayout";

export default function SettingsPage() {
  const { user, setUser } = useStore();
  const queryClient = useQueryClient();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [saved, setSaved] = useState(false);

  const updateMutation = useMutation({
    mutationFn: (data: { full_name: string }) => api.patch("/users/me", data).then((r) => r.data),
    onSuccess: (data) => {
      setUser(data);
      queryClient.invalidateQueries({ queryKey: ["me"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    },
  });

  return (
    <DashboardLayout>
      <div className="max-w-lg">
        <h1 className="text-2xl font-bold text-white mb-1">Settings</h1>
        <p className="text-gray-400 text-sm mb-8">Manage your account preferences</p>

        <div className="card space-y-5">
          <div className="flex items-center gap-4 pb-5 border-b border-dark-600">
            {user?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.avatar_url} alt="Avatar" className="w-16 h-16 rounded-full" />
            ) : (
              <div className="w-16 h-16 rounded-full bg-accent/20 flex items-center justify-center">
                <User className="w-7 h-7 text-accent" />
              </div>
            )}
            <div>
              <p className="font-semibold text-white">{user?.full_name || "—"}</p>
              <p className="text-sm text-gray-400">{user?.email}</p>
              <p className="text-xs text-gray-500 mt-0.5">Signed in with Google</p>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Display Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-dark-700 border border-dark-500 rounded-xl px-4 py-2.5 text-sm text-white
                         placeholder:text-gray-600 focus:outline-none focus:border-accent/60 transition-colors"
              placeholder="Your name"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">Email</label>
            <input
              type="email"
              value={user?.email || ""}
              disabled
              className="w-full bg-dark-700/50 border border-dark-600 rounded-xl px-4 py-2.5 text-sm text-gray-500 cursor-not-allowed"
            />
            <p className="text-xs text-gray-600">Email cannot be changed for OAuth accounts</p>
          </div>

          <button
            onClick={() => updateMutation.mutate({ full_name: fullName })}
            disabled={updateMutation.isPending}
            className="btn-primary"
          >
            {saved ? (
              <>Saved!</>
            ) : (
              <>
                <Save className="w-4 h-4" />
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </>
            )}
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}
