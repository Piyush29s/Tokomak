import type { SavedSnapshot } from "@/features/reports/snapshot";
import { usd } from "@/lib/format";

const escapeHtml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export function reportEmail({ report }: SavedSnapshot, url: string) {
  const subject = "Your Tokomak LLM cost optimization report";
  const metrics = [
    ["Current monthly spend", usd(report.baseline.totalUsd)],
    ["Optimized monthly spend", usd(report.recommended.totalUsd)],
    ["Estimated annual savings", usd(report.technicalSavings.annualUsd)],
  ];
  const notice =
    "These estimates exclude the fictional Meterline discount. Actual costs may vary.";
  const privacy =
    "Anyone with this link can view usage, models and costs. Contact details are excluded. If you didn’t request this email, you can ignore it.";
  const link = escapeHtml(url);
  const text = [
    "TOKOMAK",
    "Your report is ready.",
    ...metrics.map(([label, value]) => label + "  " + value),
    notice,
    "View optimization report",
    url,
    privacy,
  ].join("\n\n");
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#0a0a0c;color:#f2f2f5;font:16px/1.5 Arial,sans-serif">
  <div style="max-width:560px;background:#16161a;margin:0 auto;border-top:5px solid #d91e2a;padding:26px">
  <strong style="letter-spacing:2px">TOKOMAK</strong><h1 style="font-size:26px">Your report is ready</h1>
  <table width="100%" cellspacing="0" cellpadding="6" style="color:#f2f2f5">
  ${metrics.map(([label, value]) => `<tr><th align="left" scope="row" style="font-weight:normal">${label}</th><td align="right" style="font-family:monospace;overflow-wrap:anywhere">${escapeHtml(value)}</td></tr>`).join("")}</table>
  <p style="color:#c9c9d0">${notice}</p>
  <a style="background:#d91e2a;color:#fff;text-decoration:none;display:inline-block;padding:12px 18px;font-weight:bold" href="${link}">View optimization report</a>
  <p style="font-size:14px">Or open <a href="${link}" style="word-break:break-all;color:#f2f2f5">${link}</a></p>
  <p style="color:#c9c9d0;font-size:14px">${privacy}</p></div></body></html>`;
  return { subject, html, text };
}
