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
        obsidian: {
          bg: "#000000",
          surface: "#09090d",
          card: "#121215",
          elevated: "#18181d",
          border: "rgba(255, 255, 255, 0.12)",
          sky: "#78b8f9",
          indigo: "#5667ff",
          deep: "#4d2ff9",
          text: "#ededef",
          muted: "#9ca3af"
        }
      },
      fontFamily: {
        sans: ["Inter", "Segoe UI", "system-ui", "sans-serif"],
        display: ["Space Grotesk", "Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "Consolas", "ui-monospace", "monospace"]
      },
      keyframes: {
        "floo-orb-spin": {
          to: { transform: "rotate(360deg)" }
        },
        "floo-underline-draw": {
          to: { strokeDashoffset: "0" }
        },
        "floo-button-sweep": {
          "0%, 60%": { left: "-60%" },
          "100%": { left: "130%" }
        },
        "floo-caret-blink": {
          "50%": { opacity: "0" }
        },
        "floo-rise": {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" }
        }
      },
      animation: {
        "orb-spin": "floo-orb-spin 18s linear infinite",
        "underline-draw": "floo-underline-draw 1.1s cubic-bezier(0.22, 1, 0.36, 1) 0.25s forwards",
        "button-sweep": "floo-button-sweep 3.4s ease-in-out infinite",
        "caret-blink": "floo-caret-blink 0.9s steps(1) infinite",
        rise: "floo-rise 0.65s cubic-bezier(0.22, 1, 0.36, 1) both"
      }
    }
  },
  plugins: []
};

export default config;
