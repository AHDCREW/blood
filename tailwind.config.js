/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    DEFAULT: '#B71C1C',
                    hover: '#8B0000',
                },
                secondary: '#FFFFFF',
                accent: {
                    DEFAULT: '#1a237e',
                    muted: '#37474f',
                },
                surface: '#f5f5f5',
                card: '#ffffff',
            },
            animation: {
                'sos-pulse': 'sos-pulse 2s ease-in-out infinite',
            },
            keyframes: {
                'sos-pulse': {
                    '0%, 100%': { opacity: '1', boxShadow: '0 0 0 0 rgba(183, 28, 28, 0.4)' },
                    '50%': { opacity: '0.95', boxShadow: '0 0 0 12px rgba(183, 28, 28, 0)' },
                }
            }
        },
    },
    plugins: [],
}
