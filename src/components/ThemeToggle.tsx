"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {}
  }

  return (
    <button
      onClick={toggle}
      className="btn-ghost w-full justify-start"
      aria-label="Toggle theme"
    >
      {dark ? <Moon size={18} /> : <Sun size={18} />}
      <span>{dark ? "Dark" : "Light"} mode</span>
    </button>
  );
}
