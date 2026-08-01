// vite.config.ts
import { defineConfig } from "file:///C:/Users/J.Gaztambide/Documents/Repositorios/App%20Gest%C3%A3o%20financeira/remix-of-mamut-rebuild-project-main/node_modules/vite/dist/node/index.js";
import react from "file:///C:/Users/J.Gaztambide/Documents/Repositorios/App%20Gest%C3%A3o%20financeira/remix-of-mamut-rebuild-project-main/node_modules/@vitejs/plugin-react-swc/index.js";
import path from "path";
import { componentTagger } from "file:///C:/Users/J.Gaztambide/Documents/Repositorios/App%20Gest%C3%A3o%20financeira/remix-of-mamut-rebuild-project-main/node_modules/lovable-tagger/dist/index.js";
var __vite_injected_original_dirname = "C:\\Users\\J.Gaztambide\\Documents\\Repositorios\\App Gest\xE3o financeira\\remix-of-mamut-rebuild-project-main";
var vite_config_default = defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080
  },
  plugins: [
    react(),
    mode === "development" && componentTagger()
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__vite_injected_original_dirname, "./src")
    }
  },
  // Deixa o Vite gerenciar o cache de deps automaticamente
  // NÃO usar force:true — causa re-otimização a cada startup (lento)
  // NÃO usar include extenso — causa conflitos de versão (504 errors)
  optimizeDeps: {
    // Apenas as libs que o Vite não consegue detectar automaticamente
    include: [
      "date-fns",
      "date-fns/locale"
    ]
  }
}));
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCJDOlxcXFxVc2Vyc1xcXFxKLkdhenRhbWJpZGVcXFxcRG9jdW1lbnRzXFxcXFJlcG9zaXRvcmlvc1xcXFxBcHAgR2VzdFx1MDBFM28gZmluYW5jZWlyYVxcXFxyZW1peC1vZi1tYW11dC1yZWJ1aWxkLXByb2plY3QtbWFpblwiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiQzpcXFxcVXNlcnNcXFxcSi5HYXp0YW1iaWRlXFxcXERvY3VtZW50c1xcXFxSZXBvc2l0b3Jpb3NcXFxcQXBwIEdlc3RcdTAwRTNvIGZpbmFuY2VpcmFcXFxccmVtaXgtb2YtbWFtdXQtcmVidWlsZC1wcm9qZWN0LW1haW5cXFxcdml0ZS5jb25maWcudHNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL0M6L1VzZXJzL0ouR2F6dGFtYmlkZS9Eb2N1bWVudHMvUmVwb3NpdG9yaW9zL0FwcCUyMEdlc3QlQzMlQTNvJTIwZmluYW5jZWlyYS9yZW1peC1vZi1tYW11dC1yZWJ1aWxkLXByb2plY3QtbWFpbi92aXRlLmNvbmZpZy50c1wiO2ltcG9ydCB7IGRlZmluZUNvbmZpZyB9IGZyb20gXCJ2aXRlXCI7XG5pbXBvcnQgcmVhY3QgZnJvbSBcIkB2aXRlanMvcGx1Z2luLXJlYWN0LXN3Y1wiO1xuaW1wb3J0IHBhdGggZnJvbSBcInBhdGhcIjtcbmltcG9ydCB7IGNvbXBvbmVudFRhZ2dlciB9IGZyb20gXCJsb3ZhYmxlLXRhZ2dlclwiO1xuXG5leHBvcnQgZGVmYXVsdCBkZWZpbmVDb25maWcoKHsgbW9kZSB9KSA9PiAoe1xuICBzZXJ2ZXI6IHtcbiAgICBob3N0OiBcIjo6XCIsXG4gICAgcG9ydDogODA4MCxcbiAgfSxcbiAgcGx1Z2luczogW1xuICAgIHJlYWN0KCksXG4gICAgbW9kZSA9PT0gJ2RldmVsb3BtZW50JyAmJiBjb21wb25lbnRUYWdnZXIoKSxcbiAgXS5maWx0ZXIoQm9vbGVhbiksXG4gIHJlc29sdmU6IHtcbiAgICBhbGlhczoge1xuICAgICAgXCJAXCI6IHBhdGgucmVzb2x2ZShfX2Rpcm5hbWUsIFwiLi9zcmNcIiksXG4gICAgfSxcbiAgfSxcbiAgLy8gRGVpeGEgbyBWaXRlIGdlcmVuY2lhciBvIGNhY2hlIGRlIGRlcHMgYXV0b21hdGljYW1lbnRlXG4gIC8vIE5cdTAwQzNPIHVzYXIgZm9yY2U6dHJ1ZSBcdTIwMTQgY2F1c2EgcmUtb3RpbWl6YVx1MDBFN1x1MDBFM28gYSBjYWRhIHN0YXJ0dXAgKGxlbnRvKVxuICAvLyBOXHUwMEMzTyB1c2FyIGluY2x1ZGUgZXh0ZW5zbyBcdTIwMTQgY2F1c2EgY29uZmxpdG9zIGRlIHZlcnNcdTAwRTNvICg1MDQgZXJyb3JzKVxuICBvcHRpbWl6ZURlcHM6IHtcbiAgICAvLyBBcGVuYXMgYXMgbGlicyBxdWUgbyBWaXRlIG5cdTAwRTNvIGNvbnNlZ3VlIGRldGVjdGFyIGF1dG9tYXRpY2FtZW50ZVxuICAgIGluY2x1ZGU6IFtcbiAgICAgICdkYXRlLWZucycsXG4gICAgICAnZGF0ZS1mbnMvbG9jYWxlJyxcbiAgICBdLFxuICB9LFxufSkpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjtBQUEyZixTQUFTLG9CQUFvQjtBQUN4aEIsT0FBTyxXQUFXO0FBQ2xCLE9BQU8sVUFBVTtBQUNqQixTQUFTLHVCQUF1QjtBQUhoQyxJQUFNLG1DQUFtQztBQUt6QyxJQUFPLHNCQUFRLGFBQWEsQ0FBQyxFQUFFLEtBQUssT0FBTztBQUFBLEVBQ3pDLFFBQVE7QUFBQSxJQUNOLE1BQU07QUFBQSxJQUNOLE1BQU07QUFBQSxFQUNSO0FBQUEsRUFDQSxTQUFTO0FBQUEsSUFDUCxNQUFNO0FBQUEsSUFDTixTQUFTLGlCQUFpQixnQkFBZ0I7QUFBQSxFQUM1QyxFQUFFLE9BQU8sT0FBTztBQUFBLEVBQ2hCLFNBQVM7QUFBQSxJQUNQLE9BQU87QUFBQSxNQUNMLEtBQUssS0FBSyxRQUFRLGtDQUFXLE9BQU87QUFBQSxJQUN0QztBQUFBLEVBQ0Y7QUFBQTtBQUFBO0FBQUE7QUFBQSxFQUlBLGNBQWM7QUFBQTtBQUFBLElBRVosU0FBUztBQUFBLE1BQ1A7QUFBQSxNQUNBO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFDRixFQUFFOyIsCiAgIm5hbWVzIjogW10KfQo=
