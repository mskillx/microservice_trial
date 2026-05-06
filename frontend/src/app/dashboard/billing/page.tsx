"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CreditCard, Zap, Check } from "lucide-react";
import { api } from "@/lib/api";
import DashboardLayout from "@/components/layout/DashboardLayout";
import type { Payment } from "@/types";

const PACKAGES = [
  { id: "100", tokens: 100, price: "$4.99", popular: false, perToken: "$0.050" },
  { id: "500", tokens: 500, price: "$19.99", popular: true, perToken: "$0.040" },
  { id: "2000", tokens: 2000, price: "$69.99", popular: false, perToken: "$0.035" },
];

export default function BillingPage() {
  const [purchasing, setPurchasing] = useState<string | null>(null);

  const { data: payments = [] } = useQuery<Payment[]>({
    queryKey: ["payments"],
    queryFn: () => api.get("/payments/history").then((r) => r.data),
  });

  const handlePurchase = async (packageId: string) => {
    setPurchasing(packageId);
    try {
      const { data } = await api.post("/payments/checkout", {
        package: packageId,
        success_url: `${window.location.origin}/dashboard?payment=success`,
        cancel_url: `${window.location.origin}/dashboard/billing`,
      });
      window.location.href = data.checkout_url;
    } catch (error) {
      console.error("Checkout failed", error);
      setPurchasing(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-1">Billing</h1>
        <p className="text-gray-400 text-sm mb-8">Purchase tokens to use dashboard features</p>

        {/* Token Packages */}
        <div className="grid grid-cols-3 gap-4 mb-10">
          {PACKAGES.map((pkg) => (
            <div
              key={pkg.id}
              className={`card relative flex flex-col ${
                pkg.popular ? "border-accent/50 ring-1 ring-accent/20" : ""
              }`}
            >
              {pkg.popular && (
                <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-xs font-semibold bg-accent text-white">
                  Most Popular
                </span>
              )}

              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-accent/15 flex items-center justify-center">
                  <Zap className="w-4 h-4 text-accent" />
                </div>
                <span className="text-lg font-bold text-white">{pkg.tokens.toLocaleString()}</span>
                <span className="text-gray-400 text-sm">tokens</span>
              </div>

              <p className="text-2xl font-bold text-white mb-1">{pkg.price}</p>
              <p className="text-xs text-gray-500 mb-4">{pkg.perToken} per token</p>

              <ul className="space-y-1.5 mb-5 flex-1">
                {["Unlimited widget usage", "Background job processing", "Priority support"].map((f) => (
                  <li key={f} className="flex items-center gap-2 text-xs text-gray-400">
                    <Check className="w-3 h-3 text-green-400 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handlePurchase(pkg.id)}
                disabled={!!purchasing}
                className={`w-full py-2.5 rounded-xl text-sm font-medium transition-all ${
                  pkg.popular
                    ? "bg-accent hover:bg-accent-hover text-white"
                    : "bg-dark-600 hover:bg-dark-500 text-gray-200"
                } disabled:opacity-50`}
              >
                {purchasing === pkg.id ? "Redirecting..." : "Buy Now"}
              </button>
            </div>
          ))}
        </div>

        {/* Payment History */}
        <div>
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-gray-400" />
            Payment History
          </h2>

          {payments.length === 0 ? (
            <div className="card text-center py-10 text-gray-500">No payments yet.</div>
          ) : (
            <div className="card divide-y divide-dark-600 p-0 overflow-hidden">
              {payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-sm text-white font-medium">{p.tokens_purchased} tokens</p>
                    <p className="text-xs text-gray-500">{new Date(p.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-white">
                      ${(p.amount_cents / 100).toFixed(2)}
                    </p>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full ${
                        p.status === "completed"
                          ? "bg-green-500/15 text-green-400"
                          : p.status === "pending"
                          ? "bg-yellow-500/15 text-yellow-400"
                          : "bg-red-500/15 text-red-400"
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
