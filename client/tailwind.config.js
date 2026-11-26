/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // ═══════════════════════════════════════════
        // CryptoPilot — Deep Emerald & Gold Theme
        // ═══════════════════════════════════════════
        background: "#0E3B2E",           // Deep Emerald
        "background-dark": "#081F18",     // Darker shade for contrast
        "background-light": "#154D3C",    // Lighter emerald
        card: "rgba(14, 59, 46, 0.75)",   // Glass card on emerald
        "card-solid": "#0F3D30",          // Solid card
        border: "rgba(201, 162, 39, 0.15)",      // Gold tint border
        "border-hover": "rgba(201, 162, 39, 0.30)",
        primary: {
          DEFAULT: "#C9A227",             // Gold accent
          hover: "#D4B23A",              // Lighter gold
          dark: "#A88520",               // Deeper gold
        },
        secondary: {
          DEFAULT: "#D7B9A6",            // Rose Gold (secondary accent)
          hover: "#E0C5B5",
        },
        success: "#2ECC71",              // Emerald success (harmonizes with bg)
        danger: "#722F37",               // Rich Burgundy
        warning: "#E8A838",              // Warm amber
        text: {
          primary: "#F2E8D8",            // Ivory
          secondary: "#C4B8A5",          // Muted ivory
          muted: "#8E8477",              // Faded warm
        },
        gold: {
          50: "#FDF8E8",
          100: "#F9EDCC",
          200: "#F0D88A",
          300: "#E5C04E",
          400: "#D4AC30",
          500: "#C9A227",
          600: "#A88520",
          700: "#86691A",
          800: "#6B5316",
          900: "#503D11",
        },
        emerald: {
          50: "#E8F5F0",
          100: "#C4E5D8",
          200: "#8DCBB2",
          300: "#55B08B",
          400: "#2E9A6F",
          500: "#1A7A55",
          600: "#154D3C",
          700: "#0E3B2E",
          800: "#0A2B22",
          900: "#081F18",
        },
      },
      fontFamily: {
        sans: ['Outfit', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      backdropBlur: {
        xs: "2px",
      },
      boxShadow: {
        "glass-sm": "0 2px 8px 0 rgba(0, 0, 0, 0.4)",
        "glass-md": "0 8px 32px 0 rgba(0, 0, 0, 0.45)",
        "glass-lg": "0 16px 48px 0 rgba(0, 0, 0, 0.5)",
        "glow-primary": "0 0 20px rgba(201, 162, 39, 0.20)",
        "glow-gold": "0 0 30px rgba(201, 162, 39, 0.15)",
        "glow-success": "0 0 20px rgba(46, 204, 113, 0.15)",
        "glow-danger": "0 0 20px rgba(114, 47, 55, 0.20)",
      },
      backgroundImage: {
        'emerald-gradient': 'linear-gradient(135deg, #0E3B2E 0%, #154D3C 50%, #0A2B22 100%)',
        'gold-gradient': 'linear-gradient(135deg, #C9A227 0%, #D4B23A 50%, #A88520 100%)',
        'card-gradient': 'linear-gradient(135deg, rgba(14,59,46,0.8) 0%, rgba(10,43,34,0.9) 100%)',
      },
    },
  },
  plugins: [],
}
