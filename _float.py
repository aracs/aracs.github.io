import pathlib
t = pathlib.Path('index.html').read_text(encoding='utf-8')

old = """            <!-- زر الصوت + ملاحظة -->
            <div class="absolute top-4 left-4 sm:top-6 sm:left-6 z-20 flex items-center gap-2 sm:gap-3">
                <button
                    id="hero-sound-btn"
                    type="button"
                    aria-label="تشغيل الصوت"
                    aria-pressed="false"
                    class="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/35 hover:bg-black/50 border border-white/25 backdrop-blur-md text-white flex items-center justify-center transition shadow-lg"
                >
                    <!-- icon injected by JS -->
                    <svg id="hero-sound-icon" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M11 5 6 9H3v6h3l5 4V5Z"/>
                        <path stroke-linecap="round" stroke-linejoin="round" d="M16 9l4 4m0-4-4 4"/>
                    </svg>
                </button>
                <div id="hero-sound-note" class="max-w-[220px] sm:max-w-[280px] rounded-2xl bg-black/35 border border-white/15 backdrop-blur-md px-3 py-2 text-[11px] sm:text-xs text-white/95 leading-relaxed shadow-lg transition-opacity duration-500">
                    <span class="font-bold">التجربة أفضل بالصوت.</span>
                    <span class="text-white/80"> يمكنك كتمه في أي وقت.</span>
                </div>
            </div>"""

new = """            <!-- زر الصوت + ملاحظة (عائم أثناء التمرير) -->
            <div id="hero-sound-wrap" class="fixed top-20 left-4 sm:top-24 sm:left-6 z-[60] flex items-center gap-2 sm:gap-3">
                <button
                    id="hero-sound-btn"
                    type="button"
                    aria-label="تشغيل الصوت"
                    aria-pressed="false"
                    class="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-brand-navy/80 hover:bg-brand-navy border border-white/25 backdrop-blur-md text-white flex items-center justify-center transition shadow-[0_10px_24px_rgba(0,0,0,0.25)]"
                >
                    <!-- icon injected by JS -->
                    <svg id="hero-sound-icon" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M11 5 6 9H3v6h3l5 4V5Z"/>
                        <path stroke-linecap="round" stroke-linejoin="round" d="M16 9l4 4m0-4-4 4"/>
                    </svg>
                </button>
                <div id="hero-sound-note" class="max-w-[220px] sm:max-w-[280px] rounded-2xl bg-brand-navy/80 border border-white/15 backdrop-blur-md px-3 py-2 text-[11px] sm:text-xs text-white/95 leading-relaxed shadow-[0_10px_24px_rgba(0,0,0,0.2)] transition-opacity duration-500">
                    <span class="font-bold">التجربة أفضل بالصوت.</span>
                    <span class="text-white/80"> يمكنك كتمه في أي وقت.</span>
                </div>
            </div>"""
if old not in t:
    print('NOT FOUND')
    raise SystemExit(1)
pathlib.Path('index.html').write_text(t.replace(old, new, 1), encoding='utf-8')
print('ok')
