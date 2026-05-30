"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef } from "react";
import {
  ArrowRight,
  CloudUpload,
  Database,
  ShieldCheck,
  Star,
  WandSparkles,
} from "lucide-react";
import { LanguageSwitcher } from "@/src/components/language/language-switcher";

const VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260329_050842_be71947f-f16e-4a14-810c-06e83d23ddb5.mp4";

function VideoBackground() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<number | null>(null);
  const currentOpacityRef = useRef(0);
  const fadingOutRef = useRef(false);
  const startedRef = useRef(false);
  const resetTimerRef = useRef<number | null>(null);

  const cancelFade = useCallback(() => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
  }, []);

  const fadeTo = useCallback(
    (targetOpacity: number) => {
      const video = videoRef.current;
      if (!video) return;

      cancelFade();

      const duration = 250;
      const startOpacity = currentOpacityRef.current;
      const delta = targetOpacity - startOpacity;
      const startTime = performance.now();

      const step = (now: number) => {
        const progress = Math.min((now - startTime) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const nextOpacity = startOpacity + delta * eased;

        currentOpacityRef.current = nextOpacity;
        video.style.opacity = String(nextOpacity);

        if (progress < 1) {
          frameRef.current = requestAnimationFrame(step);
          return;
        }

        currentOpacityRef.current = targetOpacity;
        video.style.opacity = String(targetOpacity);
        frameRef.current = null;
      };

      frameRef.current = requestAnimationFrame(step);
    },
    [cancelFade],
  );

  const fadeInFromCurrent = useCallback(() => {
    fadingOutRef.current = false;
    fadeTo(1);
  }, [fadeTo]);

  useEffect(() => {
    const handleRejectedBackgroundPlay = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const message =
        reason instanceof Error || reason instanceof DOMException
          ? reason.message.toLowerCase()
          : String(reason ?? "").toLowerCase();
      if (
        message.includes("play() request was interrupted") ||
        message.includes("background media was paused") ||
        message.includes("video-only background media was paused")
      ) {
        event.preventDefault();
      }
    };

    window.addEventListener("unhandledrejection", handleRejectedBackgroundPlay);

    return () => {
      window.removeEventListener("unhandledrejection", handleRejectedBackgroundPlay);
      cancelFade();
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, [cancelFade]);

  const handleLoadedData = () => {
    if (startedRef.current) return;
    startedRef.current = true;
    currentOpacityRef.current = 0;
    if (videoRef.current) {
      videoRef.current.style.opacity = "0";
    }
    fadeInFromCurrent();
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;

    const secondsRemaining = video.duration - video.currentTime;
    if (secondsRemaining <= 0.55 && !fadingOutRef.current) {
      fadingOutRef.current = true;
      fadeTo(0);
    }
  };

  const handleEnded = () => {
    const video = videoRef.current;
    if (!video) return;

    cancelFade();
    fadingOutRef.current = false;
    currentOpacityRef.current = 0;
    video.style.opacity = "0";

    resetTimerRef.current = window.setTimeout(() => {
      const currentVideo = videoRef.current;
      if (!currentVideo) return;

      currentVideo.currentTime = 0;
      currentVideo.play().catch(() => {
        // Some browsers pause background media to save power; fade logic can resume on replay.
      });
      fadeInFromCurrent();
    }, 100);
  };

  return (
    <video
      ref={videoRef}
      className="absolute left-1/2 top-0 h-[115%] w-[115%] -translate-x-1/2 object-cover object-top opacity-0"
      src={VIDEO_URL}
      autoPlay
      muted
      playsInline
      preload="auto"
      onLoadedData={handleLoadedData}
      onTimeUpdate={handleTimeUpdate}
      onEnded={handleEnded}
      aria-hidden="true"
    />
  );
}

function Navigation() {
  const menuItems = [
    { label: "Workspace", href: "/workspace" },
    { label: "Profile", href: "/workspace/profile" },
    { label: "Data Inputs", href: "/examples" },
    { label: "Docs", href: "/docs" },
  ];

  return (
    <nav className="relative z-10 flex items-center justify-between px-5 py-4 sm:px-8 xl:px-[120px]">
      <Link href="/" className="flex items-center gap-3">
        <span className="relative grid size-10 place-items-center rounded-xl border border-black/10 bg-white/86 shadow-sm backdrop-blur">
          <span className="grid size-4 grid-cols-2 gap-0.5">
            <span className="rounded-[2px] bg-black" />
            <span className="rounded-[2px] bg-black/20" />
            <span className="rounded-[2px] bg-black/20" />
            <span className="rounded-[2px] bg-black" />
          </span>
          <WandSparkles className="absolute -right-1 -top-1 size-3.5 text-emerald-600" />
        </span>
        <span className="font-[var(--font-schibsted-grotesk)] text-2xl font-semibold tracking-[-1.44px] text-black">
          CleanSet AI
        </span>
      </Link>

      <div className="hidden items-center gap-9 md:flex">
        {menuItems.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="inline-flex items-center gap-1.5 font-[var(--font-schibsted-grotesk)] text-base font-medium tracking-[-0.2px] text-black"
          >
            {item.label}
          </Link>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <LanguageSwitcher compact />
        <Link
          href="/workspace"
          className="flex h-11 w-[126px] items-center justify-center rounded-full bg-black font-[var(--font-schibsted-grotesk)] text-sm font-medium text-white shadow-sm"
        >
          Start Cleaning
        </Link>
      </div>
    </nav>
  );
}

function HeroBadge() {
  return (
    <div className="inline-flex items-center rounded-[14px] bg-white/92 p-1 font-[var(--font-inter)] text-sm font-normal text-black shadow-[0_16px_40px_rgba(0,0,0,0.08)] backdrop-blur">
      <span className="inline-flex h-8 items-center gap-1.5 rounded-[10px] bg-[#0e1311] px-3 text-white">
        <Star className="size-3.5 fill-white" />
        New
      </span>
      <span className="px-3 text-black">AI Data Cleaning Workspace</span>
    </div>
  );
}

function DatasetCommandCard() {
  const workflowPills = ["CSV", "Missing Values", "AI Recommendation", "Clean Export"];

  return (
    <div className="w-full max-w-[728px] rounded-[18px] bg-black/25 p-3 shadow-[0_24px_70px_rgba(0,0,0,0.16)] backdrop-blur-xl sm:min-h-[236px] sm:p-4">
      <div className="flex items-center justify-between gap-3 px-1 font-[var(--font-schibsted-grotesk)] text-xs font-medium text-white">
        <div className="flex items-center gap-2">
          <Database className="size-4" />
          <span>CSV workspace preview</span>
          <button
            type="button"
            className="rounded-full bg-[rgba(90,225,76,0.89)] px-3 py-1 text-[11px] font-semibold text-black"
          >
            Ready
          </button>
        </div>
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <WandSparkles className="size-4" />
          Powered by Gemini
        </div>
      </div>

      <div className="mt-3 w-full rounded-xl bg-white p-3 text-left shadow-[0_18px_48px_rgba(0,0,0,0.16)]">
        <Link
          href="/workspace"
          className="flex min-h-24 w-full items-center gap-4 rounded-lg border border-dashed border-neutral-300 bg-[#f8f8f8] px-4 py-4 text-left outline-none ring-offset-2 ring-offset-white transition-colors hover:border-neutral-500 focus-visible:ring-2 focus-visible:ring-black"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-full bg-black text-white">
            <CloudUpload className="size-5" />
          </span>

          <div>
            <p className="font-[var(--font-schibsted-grotesk)] text-base font-semibold text-black">
              Drop your CSV file here
            </p>
            <p className="mt-1 font-[var(--font-schibsted-grotesk)] text-sm font-medium text-black/55">
              Open the upload workspace to profile, clean, and export your file
            </p>
          </div>
        </Link>

        <div className="mt-3 flex flex-col gap-3 border-t border-black/5 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {workflowPills.map((pill) => (
              <span
                key={pill}
                className="inline-flex h-8 items-center rounded-md bg-[#f8f8f8] px-3 font-[var(--font-schibsted-grotesk)] text-xs font-medium text-black/70"
              >
                {pill}
              </span>
            ))}
          </div>
          <Link
            href="/workspace"
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full bg-black px-3 font-[var(--font-schibsted-grotesk)] text-xs font-semibold text-white"
          >
            Start Cleaning
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </div>

      <div className="grid gap-2 px-1 pt-3 font-[var(--font-schibsted-grotesk)] text-xs font-medium text-white/80 sm:grid-cols-3">
        {["No account required", "Private by default", "Report included"].map((item) => (
          <div key={item} className="flex items-center justify-center gap-1.5">
            <ShieldCheck className="size-3.5 text-emerald-300" />
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

function HeroContent() {
  return (
    <section className="relative z-10 flex flex-1 items-center justify-center px-5 pb-10 pt-[60px] sm:px-8 xl:px-[120px]">
      <div className="-mt-[50px] flex w-full max-w-5xl flex-col items-center text-center">
        <HeroBadge />

        <div className="mt-[34px] flex flex-col items-center gap-[34px]">
          <h1 className="font-[var(--font-fustat)] text-[48px] font-bold leading-none tracking-[-2.4px] text-black sm:text-[64px] sm:tracking-[-3.8px] lg:text-[80px] lg:tracking-[-4.8px]">
            Clean Messy Dataset
            <span className="block">with AI Precision</span>
          </h1>
          <p className="w-full max-w-[542px] font-[var(--font-fustat)] text-lg font-medium leading-7 tracking-[-0.4px] text-[#505050] sm:text-xl">
            Upload a CSV, detect missing values, get method recommendations, apply safe
            cleaning, and export a ready-to-use dataset with a clear report.
          </p>
        </div>

        <div className="mt-11 flex w-full justify-center">
          <DatasetCommandCard />
        </div>
      </div>
    </section>
  );
}

export function HeroSection() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#f8f8f8]">
      <VideoBackground />
      <div className="absolute inset-0 bg-white/34" aria-hidden="true" />
      <Navigation />
      <HeroContent />
    </div>
  );
}
