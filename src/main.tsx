import { createRoot } from "react-dom/client";
import { ThemeProvider } from "next-themes";
import App from "./App.tsx";
import "./index.css";
import "./components/ui/animated-icon.css";

// Apply saved accent color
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

// Register service worker
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // SW registration failed silently
    });
  });
}

createRoot(document.getElementById("root")!).render(
  <ThemeProvider attribute="class" defaultTheme="dark" forcedTheme="dark">
    <App />
  </ThemeProvider>
);
