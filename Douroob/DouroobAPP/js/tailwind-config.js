        tailwind.config = {
            darkMode: 'class',
            theme: {
                extend: {
                    fontFamily: {
                        sans: ['Outfit', 'sans-serif'],
                        arabic: ['Cairo', 'sans-serif'],
                    },
                    colors: {
                        dz: {
                            bg: 'var(--dz-bg, #0f172a)',
                            card: 'var(--dz-card, #1e293b)',
                            primary: '#275c6d',
                            primaryDark: '#00365c',
                            secondary: '#b2814a',
                            ink: '#0b193e',
                            accent: '#b2814a',
                            text: 'var(--dz-text, #f8fafc)',
                            muted: 'var(--dz-muted, #94a3b8)'
                        }
                    },
                    animation: {
                        'pulse-fast': 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                    }
                }
            }
        }
    
