/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Green gradient palette (dark forest → emerald → lime)
        primary: {
          DEFAULT: '#059669', // Emerald green
          light: '#10b981',   // Lighter emerald
          dark: '#065f46',    // Dark forest green
        },
        secondary: {
          DEFAULT: '#84cc16', // Lime green
          light: '#a3e635',   // Lighter lime
          dark: '#65a30d',    // Darker lime
        },
        accent: {
          DEFAULT: '#FFE082', // Bright light amber/yellow
          light: '#FFF3CD',   // Very light yellow
          dark: '#FFC107',    // Golden yellow
        },
        neutral: {
          light: '#f0fdf4',   // Very light green-tinted white
          dark: '#1b4332',    // Dark green-tinted gray
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
