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
      },
      keyframes: {
        "orb-spin": {
          to: { transform: "rotate(360deg)" }
        },
        "underline-draw": {
          to: { strokeDashoffset: "0" }
        },
        "button-sweep": {
          "0%, 60%": { left: "-60%" },
          "100%": { left: "130%" }
        },
        "caret-blink": {
          "50%": { opacity: "0" }
        },
        rise: {
          from: { opacity: "0", transform: "translateY(14px)" },
          to: { opacity: "1", transform: "translateY(0)" }
        }
      },
      animation: {
        "orb-spin": "orb-spin 18s linear infinite",
        "underline-draw": "underline-draw 1.1s cubic-bezier(0.22, 1, 0.36, 1) 0.15s forwards",
        "button-sweep": "button-sweep 3.2s ease-in-out infinite",
        "caret-blink": "caret-blink 0.95s steps(1) infinite",
        rise: "rise 0.55s cubic-bezier(0.22, 1, 0.36, 1) both"
      }
    }
  },
  plugins: []
};

export default config;
