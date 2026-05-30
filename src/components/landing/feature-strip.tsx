"use client";

import { motion } from "framer-motion";
import { AlertOctagon, Bot, Download, ScanSearch } from "lucide-react";

const features = [
  {
    title: "Detect Missing Values",
    description: "Spot incomplete cells across every column before they affect analysis.",
    icon: ScanSearch,
  },
  {
    title: "AI Method Recommendation",
    description: "Get a practical cleaning method matched to each column type and risk.",
    icon: Bot,
  },
  {
    title: "Risk Warnings",
    description: "See where imputation, dropping rows, or duplicates could bias the dataset.",
    icon: AlertOctagon,
  },
  {
    title: "Export Clean CSV",
    description: "Prepare a polished CSV handoff once the reviewed cleaning steps are applied.",
    icon: Download,
  },
];

export function FeatureStrip() {
  return (
    <section className="border-t border-neutral-200 bg-neutral-50/80 px-5 py-16 sm:px-6 lg:px-8">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-80px" }}
        variants={{
          hidden: {},
          visible: { transition: { staggerChildren: 0.08 } },
        }}
        className="mx-auto grid max-w-[1200px] gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {features.map(({ title, description, icon: Icon }) => (
          <motion.article
            key={title}
            variants={{
              hidden: { opacity: 0, y: 18 },
              visible: { opacity: 1, y: 0 },
            }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            whileHover={{ y: -4 }}
            className="rounded-[20px] border border-neutral-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-lg hover:shadow-neutral-950/[0.06]"
          >
            <div className="grid size-10 place-items-center rounded-2xl border border-neutral-200 bg-neutral-50">
              <Icon className="size-5 text-neutral-900" />
            </div>
            <h3 className="mt-5 text-base font-semibold tracking-tight text-neutral-950">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-neutral-600">{description}</p>
          </motion.article>
        ))}
      </motion.div>
    </section>
  );
}
