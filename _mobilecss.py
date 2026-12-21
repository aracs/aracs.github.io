import pathlib
t = pathlib.Path('index.html').read_text(encoding='utf-8')

old = """        .orbit-stage {
            position: relative;
            width: 220px;
            height: 220px;
            flex-shrink: 0;
        }
        @media (min-width: 640px) {
            .orbit-stage {
                width: 280px;
                height: 280px;
            }
        }"""
new = """        .orbit-stage {
            position: relative;
            width: 152px;
            height: 152px;
            flex-shrink: 0;
        }
        @media (min-width: 400px) {
            .orbit-stage {
                width: 176px;
                height: 176px;
            }
        }
        @media (min-width: 640px) {
            .orbit-stage {
                width: 280px;
                height: 280px;
            }
        }"""
if old not in t:
    print('NOT FOUND')
    raise SystemExit(1)
t = t.replace(old, new, 1)

# smaller badge on mobile
old = """        .orbit-num-badge {
            width: 66px;
            height: 76px;
            border-radius: 18px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 3px;
            position: relative;
            z-index: 10;
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.65), 0 8px 18px -12px rgba(15, 53, 96, 0.25);
        }"""
new = """        .orbit-num-badge {
            width: 56px;
            height: 64px;
            border-radius: 16px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            gap: 2px;
            position: relative;
            z-index: 10;
            box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.65), 0 8px 18px -12px rgba(15, 53, 96, 0.25);
        }
        @media (min-width: 640px) {
            .orbit-num-badge { width: 66px; height: 76px; border-radius: 18px; gap: 3px; }
        }"""
if old not in t:
    print('NOT FOUND BADGE')
    raise SystemExit(1)
t = t.replace(old, new, 1)

# smaller disc padding on mobile
old = """        .orbit-disc {
            width: 100%;
            height: 100%;
            border-radius: 9999px;
            background: radial-gradient(circle at 32% 28%, #FFFFFF 0%, #FAF9F6 75%, #F1F5F9 100%);
            padding: 18px;
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
            box-shadow:
                0 30px 56px -22px rgba(15, 53, 96, 0.28),
                0 10px 22px -12px rgba(15, 53, 96, 0.16),
                inset 0 2px 6px rgba(255, 255, 255, 0.9);
            border: 7px solid #FFFFFF;
            user-select: none;
            -webkit-user-drag: none;
        }"""
new = """        .orbit-disc {
            width: 100%;
            height: 100%;
            border-radius: 9999px;
            background: radial-gradient(circle at 32% 28%, #FFFFFF 0%, #FAF9F6 75%, #F1F5F9 100%);
            padding: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
            box-shadow:
                0 30px 56px -22px rgba(15, 53, 96, 0.28),
                0 10px 22px -12px rgba(15, 53, 96, 0.16),
                inset 0 2px 6px rgba(255, 255, 255, 0.9);
            border: 5px solid #FFFFFF;
            user-select: none;
            -webkit-user-drag: none;
        }
        @media (min-width: 640px) {
            .orbit-disc { padding: 18px; border-width: 7px; }
        }"""
if old not in t:
    print('NOT FOUND DISC')
    raise SystemExit(1)
t = t.replace(old, new, 1)

# line-clamp fallback (in case not in compiled css)
old = """        .no-scrollbar::-webkit-scrollbar {
            display: none;
        }"""
new = """        .no-scrollbar::-webkit-scrollbar {
            display: none;
        }
        .line-clamp-3 {
            display: -webkit-box;
            -webkit-line-clamp: 3;
            -webkit-box-orient: vertical;
            overflow: hidden;
        }
        @media (min-width: 640px) {
            .sm\\:line-clamp-none {
                display: block;
                -webkit-line-clamp: unset;
                overflow: visible;
            }
        }"""
if old not in t:
    print('NOT FOUND clamp')
else:
    t = t.replace(old, new, 1)

# tighten thumb buttons on mobile
old = """        .orbit-thumb-btn {
            background-color: rgba(255, 255, 255, 0.72);
            border: 1px solid rgba(15, 53, 96, 0.08);
            transition: background-color 0.28s ease, border-color 0.28s ease, transform 0.28s ease, box-shadow 0.28s ease;
        }"""
new = """        .orbit-thumb-btn {
            background-color: rgba(255, 255, 255, 0.72);
            border: 1px solid rgba(15, 53, 96, 0.08);
            transition: background-color 0.28s ease, border-color 0.28s ease, transform 0.28s ease, box-shadow 0.28s ease;
        }
        @media (max-width: 639px) {
            .orbit-thumb-btn { width: 72px !important; padding-top: 6px !important; padding-bottom: 6px !important; gap: 4px !important; }
            .orbit-thumb-btn .w-11 { width: 34px !important; height: 34px !important; }
            .orbit-thumb-btn span { font-size: 9px !important; }
        }"""
if old in t:
    t = t.replace(old, new, 1)

pathlib.Path('index.html').write_text(t, encoding='utf-8')
print('ok')
