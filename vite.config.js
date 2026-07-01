import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Replace "options-dashboard" with your actual GitHub repo name
export default defineConfig({
  plugins: [react()],
  base: "/options-dashboard/",
  test: {
    environment: "node",
  },
});
