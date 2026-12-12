'use client';
import { useState } from 'react';

export function ThemeToggle() {
  const [dark, setDark] = useState(true);
  return (
    <button
      className="btn-ghost px-3"
      onClick={() => {
        const next = !dark;
        setDark(next);
        document.documentElement.classList.toggle('dark', next);
        document.documentElement.style.colorScheme = next ? 'dark' : 'light';
      }}
      title="Alternar tema"
    >
      {dark ? '🌙 Escuro' : '☀️ Claro'}
    </button>
  );
}
