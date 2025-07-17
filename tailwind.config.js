import { config } from "tailwindcss"

const config = {
  darkMode: "class", 
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}", // Adjust to your folder structure
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
export default config
