import { createRoot } from "react-dom/client";
import { ThemeProvider } from "next-themes";
import App from "./App.tsx";
import "./index.css";
import "./components/ui/animated-icon.css";

// Apply saved accent color before render to avoid flash
const savedAccent = localStorage.getItem('accent_color');
if (savedAccent) {
  const accentColors: Record<string, string> = {
    tyrion: '152 100% 50%',
    green: '142 71% 45%',
    blue: '217 91% 60%',
    orange: '25 95% 53%',
    pink: '330 81% 60%',
  };
  if (accentColors[savedAccent]) {
    document.documentElement.style.setProperty('--primary', accentColors[savedAccent]);
  }
}

// Apply saved theme immediately to avoid flash of wrong theme
const savedTheme = localStorage.getItem('theme') ?? 'dark';
document.documentElement.classList.add(savedTheme === 'light' ? 'light' : 'dark');

// Clear old bloated query cache (key changed from finset-query-cache to tyrion-query-cache-v2)
try {
  const oldKey = 'finset-query-cache';
  if (localStorage.getItem(oldKey)) {
    localStorage.removeItem(oldKey);
  }
} catch {}

// Register service worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

createRoot(document.getElementById("root")!).render(
  <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark">
    <App />
  </ThemeProvider>
);

// Basic Behavioral Security — Requested by User
// Using capture phase to ensure they intercept before any child component handles it
document.addEventListener('contextmenu', (e) => e.preventDefault(), true);
document.addEventListener('copy', (e) => e.preventDefault(), true);
document.addEventListener('cut', (e) => e.preventDefault(), true);

// Desktop Zoom Blocker (Intercepts Ctrl+Wheel and Ctrl+/-)
document.addEventListener('wheel', (e) => {
  if (e.ctrlKey) {
    e.preventDefault();
  }
}, { passive: false });

document.addEventListener('keydown', (e) => {
  if (
    e.ctrlKey &&
    (e.key === '=' || e.key === '-' || e.key === '0' || e.key === '+')
  ) {
    e.preventDefault();
  }
});

// Remove the HTML loading screen once React has mounted
requestAnimationFrame(() => {
  (window as any).__removeLoadingScreen?.();
});
