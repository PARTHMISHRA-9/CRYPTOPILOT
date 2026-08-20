/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#09090b", // zinc-950
        card: "rgba(17, 17, 19, 0.7)", // glass card
        border: "rgba(255, 255, 255, 0.08)",
        "border-hover": "rgba(255, 255, 255, 0.15)",
        primary: {
          DEFAULT: "#6366f1", // indigo-500
          hover: "#4f46e5", // indigo-600
        },
        success: "#10b981", // emerald-500
        danger: "#f43f5e", // rose-500
        text: {
          primary: "#f4f4f5", // zinc-100
          secondary: "#a1a1aa", // zinc-400
          muted: "#71717a", // zinc-500
        }
      },
      backdropBlur: {
        xs: "2px",
      },
      boxShadow: {
        "glass-sm": "0 2px 8px 0 rgba(0, 0, 0, 0.3)",
        "glass-md": "0 8px 32px 0 rgba(0, 0, 0, 0.37)",
        "glow-primary": "0 0 20px rgba(99, 102, 241, 0.15)",
        "glow-success": "0 0 20px rgba(16, 185, 129, 0.15)",
        "glow-danger": "0 0 20px rgba(244, 63, 94, 0.15)",
      }
    },
  },
  plugins: [],
}
