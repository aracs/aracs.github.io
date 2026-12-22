tailwind.config = {
            theme: {
                screens: {
                    'xs': '420px',
                    'sm': '640px',
                    'md': '768px',
                    'lg': '1024px',
                    'xl': '1280px',
                    '2xl': '1536px',
                    'tv': '1920px',
                },
                extend: {
                    colors: {
                        douroob: {
                            primary: '#1E5A68',
                            dark: '#0d2830',
                            accent: '#D4A15C',
                            light: '#F2C985',
                            bg: '#081422'
                        }
                    },
                    fontFamily: {
                        ar: ['Tajawal', 'Cairo', 'sans-serif'],
                        en: ['Plus Jakarta Sans', 'Inter', 'sans-serif']
                    }
                }
            }
        }
