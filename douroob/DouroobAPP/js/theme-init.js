        (function() {
            try {
                var theme = localStorage.getItem('dz-theme');
                if (theme === 'dark') {
                    document.documentElement.classList.remove('light', 'light-mode');
                    document.documentElement.classList.add('dark');
                } else {
                    document.documentElement.classList.remove('dark');
                    document.documentElement.classList.add('light', 'light-mode');
                }
            } catch(e) {}
        })();
    
