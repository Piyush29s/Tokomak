import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { usd } from "@/lib/format";

import type { DashboardReport } from "./snapshot";

export async function reportImage(report: DashboardReport) {
  const [display, mono] = await Promise.all([
    readFile(
      join(
        process.cwd(),
        "node_modules/@fontsource/anton/files/anton-latin-400-normal.woff",
      ),
    ),
    readFile(
      join(
        process.cwd(),
        "node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff",
      ),
    ),
  ]);
  const annual = usd(report.technicalSavings.annualUsd, "compact");
  const monthly = [
    ["CURRENT / MONTH", usd(report.baseline.totalUsd, "compact")],
    ["OPTIMIZED / MONTH", usd(report.recommended.totalUsd, "compact")],
  ];
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#0a0a0c",
        backgroundImage:
          "linear-gradient(to right, #1b1b20 1px, transparent 1px), linear-gradient(to bottom, #1b1b20 1px, transparent 1px)",
        backgroundSize: "54px 54px",
        color: "#f2f2f5",
        padding: "48px 68px",
        fontFamily: "Mono",
        borderTop: "10px solid #d91e2a",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          fontFamily: "Anton",
          fontSize: 47,
          letterSpacing: 2,
        }}
      >
        <svg width="60" height="60" viewBox="0 0 44 44" fill="#ed2332">
          <path d="M20.6 0 2 10.7v8.1L20.6 8zm2.8 0v8L42 18.8v-8.1zM2 22v11.3L19 43v-8.1L9 29.2V18zm40 0-7-4v11.2l-10 5.7V43l17-9.7z" />
          <path d="m12 16 10-5.8L32 16v8l-6.5-3.8V31L22 33l-3.5-2V20.2L12 24z" />
        </svg>
        <span style={{ marginLeft: 15 }}>TOKOMAK</span>
        <span
          style={{ marginLeft: "auto", fontSize: 30, letterSpacing: 1, color: "#c4c4ce" }}
        >
          LLM COST OPTIMIZATION REPORT
        </span>
      </div>
      <div style={{ fontFamily: "Anton", fontSize: 52, marginTop: 63 }}>
        ESTIMATED ANNUAL SAVINGS
      </div>
      <div
        style={{
          fontSize: Math.min(144, Math.floor(1640 / annual.length)),
          color: "#74d6aa",
          letterSpacing: -5,
          lineHeight: 1.25,
        }}
      >
        {annual}
      </div>
      <div
        style={{
          display: "flex",
          marginTop: "auto",
          borderTop: "2px solid #4a4e58",
          paddingTop: 24,
        }}
      >
        {monthly.map(([label, value]) => (
          <div
            key={label}
            style={{ width: "50%", display: "flex", flexDirection: "column" }}
          >
            <span style={{ fontSize: 25, color: "#c4c4ce" }}>{label}</span>
            <span style={{ fontSize: Math.min(51, Math.floor(800 / value.length)) }}>
              {value}
            </span>
          </div>
        ))}
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Anton", data: display, style: "normal", weight: 400 },
        { name: "Mono", data: mono, style: "normal", weight: 700 },
      ],
      headers: { "Cache-Control": "public, max-age=3600", "X-Robots-Tag": "noindex" },
    },
  );
}
