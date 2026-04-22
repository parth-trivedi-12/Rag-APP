"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { isAuthenticated } from "@/lib/auth";

export default function HomePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    const checkAuth = () => {
      const isAuth = isAuthenticated();
      if (isAuth) {
        router.push("/dashboard");
      } else {
        setAuthenticated(false);
      }
      setLoading(false);
    };

    checkAuth();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950">
        <div className="flex gap-1">
          <div className="w-3 h-3 rounded-full bg-primary-500 typing-dot" />
          <div className="w-3 h-3 rounded-full bg-primary-400 typing-dot" />
          <div className="w-3 h-3 rounded-full bg-primary-300 typing-dot" />
        </div>
      </div>
    );
  }

  if (authenticated) {
    return null; // Will redirect in useEffect
  }

  return <LandingPage />;
}

import LandingPage from "@/components/LandingPage";
import { useState } from "react";
