"use client";

import { useEffect, useState } from "react";

/**
 * ThemePanel
 * ----------
 * A small popover/panel letting the student pick:
 *   - a color theme (light, dark, sepia)
 *   - a background texture (none, paper, dots, gradient, campus photo)
 *
 * Choices are saved to localStorage and applied via two attributes on
 * <html>: data-theme="..." and data-texture="...". Add the matching CSS
 * (see chat-theme.css in this same folder) to your global stylesheet.
 *
 * Usage in your chat page header:
 *
 *   import ThemePanel from "@/components/ThemePanel";
 *   ...
 *   <ThemePanel />
 */

const THEMES = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "sepia", label: "Sepia" },
] as const;

const TEXTURES = [
  { id: "none", label: "Plain" },
  { id: "paper", label: "Paper" },
  { id: "dots", label: "Dotted" },
  { id: "gradient", label: "Gradient" },
  { id: "campus", label: "Campus photo" },
] as const;

type ThemeId = (typeof THEMES)[number]["id"];
type TextureId = (typeof TEXTURES)[number]["id"];

export default function ThemePanel() {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeId>("light");
  const [texture, setTexture] = useState<TextureId>("none");

  // Load saved preference on mount
  useEffect(() => {
    const savedTheme = (localStorage.getItem("unibot_theme") as ThemeId) || "light";
    const savedTexture = (localStorage.getItem("unibot_texture") as TextureId) || "none";
    setTheme(savedTheme);
    setTexture(savedTexture);
    document.documentElement.setAttribute("data-theme", savedTheme);
    document.documentElement.setAttribute("data-texture", savedTexture);
  }, []);

  function applyTheme(id: ThemeId) {
    setTheme(id);
    localStorage.setItem("unibot_theme", id);
    document.documentElement.setAttribute("data-theme", id);
  }

  function applyTexture(id: TextureId) {
    setTexture(id);
    localStorage.setItem("unibot_texture", id);
    document.documentElement.setAttribute("data-texture", id);
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-9 h-9 rounded-full flex items-center justify-center bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-colors"
        aria-label="Appearance settings"
        title="Appearance"
      >
        🎨
      </button>

      {open && (
        <>
          {/* backdrop to close on outside click */}
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />

          <div className="absolute right-0 mt-2 w-64 z-20 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 shadow-lg p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400 mb-2">
              Color theme
            </p>
            <div className="flex gap-2 mb-4">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => applyTheme(t.id)}
                  className={`flex-1 text-xs py-1.5 rounded-md border transition-colors ${
                    theme === t.id
                      ? "border-blue-500 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300"
                      : "border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400 mb-2">
              Background texture
            </p>
            <div className="grid grid-cols-2 gap-2">
              {TEXTURES.map((tx) => (
                <button
                  key={tx.id}
                  onClick={() => applyTexture(tx.id)}
                  className={`text-xs py-1.5 rounded-md border transition-colors ${
                    texture === tx.id
                      ? "border-blue-500 bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300"
                      : "border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300"
                  }`}
                >
                  {tx.label}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
