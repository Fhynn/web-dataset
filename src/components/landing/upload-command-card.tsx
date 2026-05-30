"use client";

import { motion } from "framer-motion";
import { CloudUpload, Database } from "lucide-react";
import Link from "next/link";

const pills = ["CSV", "Missing Values", "AI Recommendation", "Clean Export"];
const trustItems = ["No account required", "Powered by Gemini", "Private by default"];

export function UploadCommandCard() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.55, ease: "easeOut" }}
      className="rounded-[28px] border border-neutral-900/20 bg-neutral-950/95 p-2 shadow-2xl shadow-neutral-950/20"
    >
      <Link
        href="/workspace"
        className="group block w-full rounded-[22px] border border-white/12 bg-white p-5 text-left outline-none transition-transform focus-visible:ring-2 focus-visible:ring-emerald-400 sm:p-6"
      >
        <div className="flex min-h-[330px] flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-[linear-gradient(180deg,#ffffff,#fafafa)] px-5 py-8 text-center transition-colors group-hover:border-neutral-500">
          <div className="grid size-14 place-items-center rounded-full bg-neutral-950 text-white shadow-lg shadow-neutral-950/20">
            <CloudUpload className="size-6" />
          </div>

          <h2 className="mt-6 text-2xl font-semibold tracking-tight text-neutral-950">
            Drop your CSV file here
          </h2>
          <p className="mt-2 text-sm text-neutral-500">Open the upload workspace</p>

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {pills.map((pill) => (
              <span
                key={pill}
                className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-700 shadow-sm"
              >
                {pill}
              </span>
            ))}
          </div>
        </div>
      </Link>

      <div className="grid gap-2 px-3 py-4 text-xs font-medium text-white/78 sm:grid-cols-3">
        {trustItems.map((item) => (
          <div key={item} className="flex items-center justify-center gap-2">
            <Database className="size-3.5 text-emerald-300" />
            {item}
          </div>
        ))}
      </div>
    </motion.div>
  );
}
