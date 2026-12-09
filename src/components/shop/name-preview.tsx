"use client";

import { useEffect, useRef, useState } from "react";
import {
  isArabicName,
  normalizePersonalizationValue,
  type PersonalizationField,
} from "@/lib/validation/personalization";

/** Logical poster size (3:4, like 30×40 cm). The backing store is scaled by devicePixelRatio. */
const WIDTH = 600;
const HEIGHT = 800;

const COLORS = { sand: "#EFE6D8", night: "#1F2A44", gold: "#C9A45C", placeholder: "#1F2A4433" };

type Line = { text: string; script: "arabic" | "latin"; placeholder: boolean };

/** Which lines the poster shows: Arabic first (large, Ruqaa), Latin below (Fraunces). */
export function previewLines(
  fields: PersonalizationField[],
  values: Record<string, string>,
  samples: { arabic: string; latin: string },
): Line[] {
  const lines: Line[] = fields.slice(0, 2).map((field) => {
    const value = normalizePersonalizationValue(values[field.key] ?? "");
    const script = field.script === "both" ? (value && isArabicName(value) ? "arabic" : "latin") : field.script;
    return value
      ? { text: value, script, placeholder: false }
      : { text: script === "arabic" ? samples.arabic : samples.latin, script, placeholder: true };
  });
  return lines.sort((a, b) => (a.script === b.script ? 0 : a.script === "arabic" ? -1 : 1));
}

function cssFontFamily(variable: string, fallback: string) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  return value || fallback;
}

/** Largest font size (≤ max) at which the text fits the given width. */
function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  family: string,
  weight: number,
  max: number,
  width: number,
) {
  let size = max;
  while (size > 18) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= width) break;
    size -= 4;
  }
  return size;
}

function drawCrescent(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.save();
  ctx.fillStyle = COLORS.gold;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // Overpaint with the background colour (destination-out would cut through the sand too).
  ctx.fillStyle = COLORS.sand;
  ctx.beginPath();
  ctx.arc(x + r * 0.42, y - r * 0.12, r * 0.86, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function draw(canvas: HTMLCanvasElement, lines: Line[], fonts: { arabic: string; latin: string }) {
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = WIDTH * ratio;
  canvas.height = HEIGHT * ratio;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  ctx.fillStyle = COLORS.sand;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.strokeStyle = COLORS.gold;
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, WIDTH - 72, HEIGHT - 72);

  drawCrescent(ctx, WIDTH / 2, 170, 34);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const maxWidth = WIDTH - 140;
  const slots = lines.length === 1 ? [430] : [400, 560];

  lines.forEach((line, i) => {
    const isArabic = line.script === "arabic";
    // Arabic must be shaped right-to-left so the letters join correctly.
    ctx.direction = isArabic ? "rtl" : "ltr";
    const family = isArabic ? fonts.arabic : fonts.latin;
    const weight = isArabic ? 700 : 400;
    const size = fitFont(ctx, line.text, family, weight, isArabic ? 132 : 64, maxWidth);
    ctx.font = `${weight} ${size}px ${family}`;
    ctx.fillStyle = line.placeholder ? COLORS.placeholder : COLORS.night;
    ctx.fillText(line.text, WIDTH / 2, slots[i] ?? slots[slots.length - 1]);
  });

  if (lines.length > 1) {
    ctx.strokeStyle = COLORS.gold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(WIDTH / 2 - 40, 485);
    ctx.lineTo(WIDTH / 2 + 40, 485);
    ctx.stroke();
  }
}

/**
 * Live poster preview of the personalisation, drawn on <canvas> with the brand fonts:
 * the Arabic name in Aref Ruqaa (right-to-left, joined letters), the Latin name in Fraunces.
 */
export function NamePreview({
  fields,
  values,
  label,
  note,
  samples,
}: {
  fields: PersonalizationField[];
  values: Record<string, string>;
  label: string;
  note: string;
  samples: { arabic: string; latin: string };
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const lines = previewLines(fields, values, samples);
  const key = JSON.stringify(lines);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    const fonts = {
      arabic: cssFontFamily("--font-aref-ruqaa", "serif"),
      latin: cssFontFamily("--font-fraunces", "serif"),
    };
    const parsed = JSON.parse(key) as Line[];
    // Draw immediately, then again once the web fonts for these glyphs are loaded.
    draw(canvas, parsed, fonts);
    const text = parsed.map((l) => l.text).join(" ");
    Promise.all([
      document.fonts.load(`700 64px ${fonts.arabic}`, text),
      document.fonts.load(`400 64px ${fonts.latin}`, text),
    ])
      .catch(() => undefined)
      .then(() => {
        if (cancelled) return;
        draw(canvas, parsed, fonts);
        setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  const description = lines
    .filter((l) => !l.placeholder)
    .map((l) => l.text)
    .join(" – ");

  return (
    <figure className="flex flex-col gap-2">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={description ? `${label}: ${description}` : label}
        data-ready={ready ? "true" : undefined}
        data-testid="name-preview"
        className="aspect-[3/4] w-full max-w-sm rounded-lg border border-border shadow-sm"
        width={WIDTH}
        height={HEIGHT}
      />
      <figcaption className="text-xs text-night/70">{note}</figcaption>
    </figure>
  );
}
