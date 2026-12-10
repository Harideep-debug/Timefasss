import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        volty: {
          paper: "#f4efe5",
          shell: "#fffdf8",
          field: "#faf7f0",
          ink: "#23252d",
          accent: "#ff6b4b",
          accentDeep: "#e5532f",
          teal: "#2ec4b6",
          yellow: "#ffc53d",
          muted: "#5c574f"
        }
      },
      fontFamily: {
        sans: ["Sora", "Segoe UI", "system-ui", "sans-serif"],
        display: ["Sora", "Segoe UI", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "Consolas", "ui-monospace", "monospace"]
      },
      boxShadow: {
        ink: "4px 5px 0 rgba(35, 37, 45, 0.9)",
        "ink-sm": "3px 3px 0 rgba(35, 37, 45, 0.9)",
        "ink-lg": "8px 9px 0 rgba(35, 37, 45, 0.9)"
      }
    }
  },
  plugins: []
};

export default config;
