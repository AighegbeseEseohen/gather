import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In dev, /api requests are forwarded to the FastAPI server.
// 127.0.0.1 (not "localhost") avoids a Windows/Node issue where "localhost"
// resolves to IPv6 (::1) while the API listens on IPv4.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true, // fail loudly if 5173 is taken instead of silently moving
    open: true, // opens the browser once the dev server is actually ready
    proxy: { "/api": "http://127.0.0.1:8000", "/static": "http://127.0.0.1:8000" },
  },
});
