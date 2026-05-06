"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useStore } from "@/store/useStore";
import DashboardLayout from "@/components/layout/DashboardLayout";
import WidgetGrid from "@/components/widgets/WidgetGrid";
import Cookies from "js-cookie";

export default function DashboardPage() {
  const router = useRouter();
  const { setUser, setTokenBalance } = useStore();

  // Redirect if no token
  useEffect(() => {
    if (!Cookies.get("access_token") && !Cookies.get("refresh_token")) {
      router.push("/login");
    }
  }, [router]);

  const { data: user, isError: userError } = useQuery({
    queryKey: ["me"],
    queryFn: () => api.get("/auth/me").then((r) => r.data),
    retry: false,
  });

  const { data: balance } = useQuery({
    queryKey: ["token-balance"],
    queryFn: () => api.get("/tokens/balance").then((r) => r.data),
    refetchInterval: 30_000,
  });

  useEffect(() => {
    if (user) setUser(user);
  }, [user, setUser]);

  useEffect(() => {
    if (balance) setTokenBalance(balance);
  }, [balance, setTokenBalance]);

  useEffect(() => {
    if (userError) router.push("/login");
  }, [userError, router]);

  return (
    <DashboardLayout>
      <WidgetGrid />
    </DashboardLayout>
  );
}
