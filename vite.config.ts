import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === 'development' && componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  // Deixa o Vite gerenciar o cache de deps automaticamente
  // NÃO usar force:true — causa re-otimização a cada startup (lento)
  // NÃO usar include extenso — causa conflitos de versão (504 errors)
  optimizeDeps: {
    // Apenas as libs que o Vite não consegue detectar automaticamente
    include: [
      'date-fns',
      'date-fns/locale',
    ],
  },
}));
