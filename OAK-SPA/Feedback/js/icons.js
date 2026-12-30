/** OAK Serinity SPA — Minimalist thin-stroke serenity icons & botanical oak leaves */

export function getOverallIconSvg(value, sizeClass = 'w-7 h-7') {
  const common = `class="${sizeClass}" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
  switch (value) {
    case 1:
      return `<svg ${common}>
        <circle cx="14" cy="14" r="10.2" />
        <circle cx="10.4" cy="12" r="0.85" fill="currentColor" stroke="none" />
        <circle cx="17.6" cy="12" r="0.85" fill="currentColor" stroke="none" />
        <path d="M10.2 18.4C11.5 16.6 16.5 16.6 17.8 18.4" />
      </svg>`;
    case 2:
      return `<svg ${common}>
        <circle cx="14" cy="14" r="10.2" />
        <circle cx="10.4" cy="12" r="0.85" fill="currentColor" stroke="none" />
        <circle cx="17.6" cy="12" r="0.85" fill="currentColor" stroke="none" />
        <line x1="10.4" y1="17.4" x2="17.6" y2="17.4" />
      </svg>`;
    case 3:
      return `<svg ${common}>
        <circle cx="14" cy="14" r="10.2" />
        <circle cx="10.4" cy="12" r="0.85" fill="currentColor" stroke="none" />
        <circle cx="17.6" cy="12" r="0.85" fill="currentColor" stroke="none" />
        <path d="M10.2 16.4C11.6 18.2 16.4 18.2 17.8 16.4" />
      </svg>`;
    case 4:
      return `<svg ${common}>
        <circle cx="14" cy="14" r="10.2" />
        <path d="M9.1 12.6Q10.6 11.1 12.1 12.6" />
        <path d="M15.9 12.6Q17.4 11.1 18.9 12.6" />
        <path d="M10.2 16.2C11.8 18.4 16.2 18.4 17.8 16.2" />
      </svg>`;
    case 5:
    default:
      return `<svg ${common}>
        <circle cx="13.5" cy="14.8" r="9.6" />
        <path d="M9.1 13.4Q10.5 11.9 11.9 13.4" />
        <path d="M15.1 13.4Q16.5 11.9 17.9 13.4" />
        <path d="M9.9 16.8C11.5 19.1 15.5 19.1 17.1 16.8" />
        <path d="M22.5 3.4V7.2M20.6 5.3H24.4" stroke-width="1.35" />
      </svg>`;
  }
}

export function getOakLeafSvg(filled, sizeClass = 'w-5 h-5') {
  if (filled) {
    return `<svg class="${sizeClass}" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 17.8C7.7 17.8 5.2 14.5 6.1 10.3C7 6.1 10.2 4.1 12 2.6C13.8 4.1 17 6.1 17.9 10.3C18.8 14.5 16.3 17.8 12 17.8Z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" />
      <path d="M12 21.2V17.4" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" />
      <path d="M12 16.4V9.2M12 12.6L9.4 10.4M12 14.6L14.6 12.4" stroke="#FBF9F5" stroke-width="1.15" stroke-linecap="round" stroke-opacity="0.88" />
    </svg>`;
  }
  return `<svg class="${sizeClass}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 21.2V9.2" />
    <path d="M12 17.8C7.7 17.8 5.2 14.5 6.1 10.3C7 6.1 10.2 4.1 12 2.6C13.8 4.1 17 6.1 17.9 10.3C18.8 14.5 16.3 17.8 12 17.8Z" />
    <path d="M12 12.6L9.4 10.4" />
    <path d="M12 14.6L14.6 12.4" />
  </svg>`;
}

export function renderLeafRowHtml(score, sizeClass = 'w-4 h-4') {
  let html = `<span class="inline-flex items-center gap-0.5" aria-label="${score} / 5">`;
  for (let i = 1; i <= 5; i++) {
    html += `<span class="${i <= score ? 'text-oak' : 'text-sand'}">${getOakLeafSvg(i <= score, sizeClass)}</span>`;
  }
  return html + '</span>';
}
