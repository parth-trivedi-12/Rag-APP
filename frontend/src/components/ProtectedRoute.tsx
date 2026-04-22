"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated } from "@/lib/auth";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push("/login");
    }
  }, [router]);

  if (!isAuthenticated()) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex gap-1">
          <div className="w-2 h-2 rounded-full bg-primary-500 typing-dot" />
          <div className="w-2 h-2 rounded-full bg-primary-500 typing-dot" />
          <div className="w-2 h-2 rounded-full bg-primary-500 typing-dot" />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
