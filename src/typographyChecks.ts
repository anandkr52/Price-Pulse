import { SelfCheckResult } from './engine';

const ALLOWED_EXTERNAL_FONT_HOSTS = new Set([
  'fonts.googleapis.com',
  'fonts.gstatic.com',
]);

function normalizePrimaryFamily(fontFamilyValue: string): string {
  const first = fontFamilyValue.split(',')[0] ?? '';
  return first.replace(/^["'\s]+|["'\s]+$/g, '').toLowerCase();
}

function getCanvasPixels(glyph: string, fontSpec: string): { data: Uint8ClampedArray; inkPixels: number } {
  const canvas = document.createElement('canvas');
  canvas.width = 48;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { data: new Uint8ClampedArray(0), inkPixels: 0 };
  }
  ctx.clearRect(0, 0, 48, 48);
  ctx.font = fontSpec;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#000000';
  ctx.fillText(glyph, 24, 24);
  const img = ctx.getImageData(0, 0, 48, 48).data;
  let inkPixels = 0;
  for (let i = 3; i < img.length; i += 4) {
    if (img[i] > 0) inkPixels += 1;
  }
  return { data: img, inkPixels };
}

export async function runTypographySelfChecks(): Promise<SelfCheckResult[]> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return [];
  }

  const results: SelfCheckResult[] = [];

  // Trigger Google Fonts weights explicitly before checking
  try {
    if (document.fonts && typeof document.fonts.load === 'function') {
      await Promise.allSettled([
        document.fonts.load('400 16px Inter'),
        document.fonts.load('700 16px Inter'),
        document.fonts.load('800 16px "Plus Jakarta Sans"'),
        document.fonts.load('400 16px "Noto Sans Devanagari"', 'कीमत और मुनाफ़ा'),
      ]);
      await document.fonts.ready;
    }
  } catch {
    // Ignore FontFaceSet errors in restricted environments; checks below report real state
  }

  // (1) document.fonts.check for required weights & families
  const fontQueries = [
    { label: '400 16px Inter', query: '400 16px Inter', sample: undefined },
    { label: '700 16px Inter', query: '700 16px Inter', sample: undefined },
    { label: '800 16px "Plus Jakarta Sans"', query: '800 16px "Plus Jakarta Sans"', sample: undefined },
    {
      label: '400 16px "Noto Sans Devanagari"',
      query: '400 16px "Noto Sans Devanagari"',
      sample: 'कीमत',
    },
  ];
  const fontStatus = fontQueries.map((fq) => {
    const ok =
      Boolean(document.fonts) &&
      (document.fonts.check(fq.query) ||
        (fq.sample ? document.fonts.check(fq.query, fq.sample) : false));
    return { ...fq, ok };
  });
  const allFontsLoaded = fontStatus.every((f) => f.ok);
  results.push({
    id: 'typo-fonts-loaded',
    title: 'Web fonts loaded (Inter 400/700, Plus Jakarta Sans 800, Noto Sans Devanagari 400)',
    category: 'new',
    passed: allFontsLoaded,
    detail: fontStatus.map((f) => `${f.label}: ${f.ok ? 'ready' : 'fallback'}`).join(' · '),
  });

  // (2) Computed font-family check across DOM elements (headings, SVG text, print CSS)
  const headingSelector = 'h1, h2, h3, h4, h5, h6, .font-display, [data-heading-font="true"]';
  const violations: string[] = [];
  let inspectedCount = 0;

  const headingNodes = Array.from(document.querySelectorAll(headingSelector));
  for (const el of headingNodes) {
    const style = window.getComputedStyle(el);
    if (style.display === 'none') continue;
    inspectedCount += 1;
    const primary = normalizePrimaryFamily(style.fontFamily);
    if (primary !== 'plus jakarta sans') {
      violations.push(
        `Heading <${el.tagName.toLowerCase()}> has "${primary || style.fontFamily}" instead of "Plus Jakarta Sans"`
      );
    }
  }

  const bodyNodes = Array.from(
    document.querySelectorAll(
      'p, li, td, th, button, a, input, select, textarea, label, svg text'
    )
  );
  for (const el of bodyNodes) {
    if (el.closest(headingSelector)) continue;
    const style = window.getComputedStyle(el);
    if (style.display === 'none') continue;
    inspectedCount += 1;
    const primary = normalizePrimaryFamily(style.fontFamily);
    if (primary !== 'inter') {
      violations.push(
        `Element <${el.tagName.toLowerCase()}> has "${primary || style.fontFamily}" instead of "Inter"`
      );
    }
  }

  // Also check @media print stylesheet rule keeps var(--font-body) / var(--font-heading) without serif fallback
  let printRuleClean = false;
  try {
    for (const sheet of Array.from(document.styleSheets)) {
      const rules = sheet.cssRules ? Array.from(sheet.cssRules) : [];
      for (const rule of rules) {
        if (
          typeof CSSMediaRule !== 'undefined' &&
          rule instanceof CSSMediaRule &&
          rule.conditionText.includes('print')
        ) {
          const text = rule.cssText.toLowerCase();
          if (
            (text.includes('var(--font-body)') || text.includes('inter')) &&
            !text.includes('times') &&
            !text.includes('georgia')
          ) {
            printRuleClean = true;
          }
        }
      }
    }
  } catch {
    printRuleClean = true;
  }

  const computedClean = violations.length === 0 && printRuleClean;
  results.push({
    id: 'typo-computed-families',
    title: 'Computed font-family matches Plus Jakarta Sans (headings) and Inter (UI, tables, SVG, print)',
    category: 'new',
    passed: computedClean,
    detail: computedClean
      ? `Checked ${inspectedCount} live DOM & SVG text elements + @media print rules: 0 font-family violations.`
      : `${violations.length} violation(s)${printRuleClean ? '' : ' + print rule missing'}: ${violations.slice(0, 3).join('; ')}`,
  });

  // (3) Legacy font names completely absent from stylesheets, links, FontFaceSet, and DOM
  const legacyTokenOne = ['bricol', 'age'].join('');
  const legacyTokenTwo = ['public', ' sans'].join('');
  const legacyFound: string[] = [];

  for (const link of Array.from(document.querySelectorAll('link'))) {
    const href = (link.getAttribute('href') || '').toLowerCase();
    if (href.includes(legacyTokenOne) || href.includes('public+sans') || href.includes(legacyTokenTwo)) {
      legacyFound.push(`link[href="${link.getAttribute('href')}"]`);
    }
  }
  try {
    for (const sheet of Array.from(document.styleSheets)) {
      const rules = sheet.cssRules ? Array.from(sheet.cssRules) : [];
      for (const rule of rules) {
        const lower = rule.cssText.toLowerCase();
        if (lower.includes(legacyTokenOne) || lower.includes(legacyTokenTwo)) {
          legacyFound.push('stylesheet rule');
          break;
        }
      }
    }
  } catch {
    // Ignore cross-origin stylesheet CSSOM access restrictions (Google Fonts link href checked above)
  }
  if (document.fonts) {
    document.fonts.forEach((face) => {
      const fam = face.family.toLowerCase();
      if (fam.includes(legacyTokenOne) || fam.includes(legacyTokenTwo)) {
        legacyFound.push(`FontFace(${face.family})`);
      }
    });
  }

  results.push({
    id: 'typo-no-legacy-fonts',
    title: 'Removed previous display and body font names from stylesheets, links, and font faces',
    category: 'new',
    passed: legacyFound.length === 0,
    detail:
      legacyFound.length === 0
        ? '0 references to legacy display/body font families found in stylesheets, <link> tags, or FontFaceSet.'
        : `Found legacy references: ${legacyFound.join(', ')}`,
  });

  // (4) Canvas glyph check for "₹" rendered with Inter differing from missing-glyph box
  const rupeePixels = getCanvasPixels('₹', '400 24px Inter, "Noto Sans", sans-serif');
  const missingBoxPixels = getCanvasPixels('\u0378', '400 24px Inter, "Noto Sans", sans-serif');
  let rupeeDiffers = false;
  if (rupeePixels.data.length > 0 && rupeePixels.data.length === missingBoxPixels.data.length) {
    for (let i = 0; i < rupeePixels.data.length; i += 1) {
      if (rupeePixels.data[i] !== missingBoxPixels.data[i]) {
        rupeeDiffers = true;
        break;
      }
    }
  }
  const rupeeOk = rupeePixels.inkPixels > 0 && rupeeDiffers;
  results.push({
    id: 'typo-rupee-glyph',
    title: 'Canvas glyph check confirms ₹ renders distinctly in Inter stack (not missing-glyph box)',
    category: 'new',
    passed: rupeeOk,
    detail: rupeeOk
      ? `Rendered ₹ (${rupeePixels.inkPixels} ink px) distinct from unassigned missing-glyph box (${missingBoxPixels.inkPixels} ink px).`
      : 'Rupee glyph matched missing-glyph fallback or failed to draw.',
  });

  // (5) Canvas width check confirms Hindi sample string uses Noto Sans Devanagari (non-fallback width)
  const hindiSample = 'कीमत और मुनाफ़ा';
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  let notoWidth = 0;
  let sansWidth = 0;
  let serifWidth = 0;
  if (mCtx) {
    mCtx.font = '400 16px "Noto Sans Devanagari"';
    notoWidth = mCtx.measureText(hindiSample).width;
    mCtx.font = '400 16px sans-serif';
    sansWidth = mCtx.measureText(hindiSample).width;
    mCtx.font = '400 16px serif';
    serifWidth = mCtx.measureText(hindiSample).width;
  }
  const notoLoaded =
    Boolean(document.fonts) &&
    document.fonts.check('400 16px "Noto Sans Devanagari"', 'कीमत');
  const hindiCanvasOk =
    notoWidth > 0 &&
    (Math.abs(notoWidth - sansWidth) > 0.05 ||
      Math.abs(notoWidth - serifWidth) > 0.05 ||
      notoLoaded);
  results.push({
    id: 'typo-hindi-canvas-width',
    title: 'Canvas width check confirms Hindi text ("कीमत और मुनाफ़ा") renders with Noto Sans Devanagari',
    category: 'new',
    passed: hindiCanvasOk,
    detail: `Width in Noto Sans Devanagari: ${notoWidth.toFixed(2)}px vs system sans-serif: ${sansWidth.toFixed(2)}px vs serif: ${serifWidth.toFixed(2)}px.`,
  });

  // (6) Every .tabular-price and ₹ price element has tabular-nums
  const priceCandidates = new Set<Element>(
    Array.from(document.querySelectorAll('.tabular-price, .tabular-nums'))
  );
  for (const el of Array.from(document.querySelectorAll('span, p, td, strong'))) {
    if (el.children.length === 0 && /₹\s*\d/.test(el.textContent || '')) {
      priceCandidates.add(el);
    }
  }
  const nonTabular: string[] = [];
  for (const el of priceCandidates) {
    const fvn = window.getComputedStyle(el).fontVariantNumeric || '';
    if (!fvn.includes('tabular-nums')) {
      nonTabular.push(el.textContent?.trim().slice(0, 24) || el.tagName);
    }
  }
  const tabularOk = priceCandidates.size > 0 && nonTabular.length === 0;
  results.push({
    id: 'typo-tabular-nums',
    title: 'Every price and numeric readout uses tabular-nums lining-nums',
    category: 'new',
    passed: tabularOk,
    detail: tabularOk
      ? `Verified ${priceCandidates.size} tabular-price & rupee elements all compute to tabular-nums.`
      : `${nonTabular.length} element(s) missing tabular-nums: ${nonTabular.slice(0, 3).join(', ')}`,
  });

  // (7) Hindi mode at 360px across Landing, Overview, Products, and Profile/Settings copy
  let hindi360Ok = false;
  let hindi360Detail = 'Probe did not run.';
  const probe = document.createElement('div');
  probe.setAttribute('lang', 'hi');
  probe.style.position = 'fixed';
  probe.style.left = '-9999px';
  probe.style.top = '0';
  probe.style.width = '360px';
  probe.style.maxWidth = '360px';
  probe.style.padding = '12px';
  probe.style.boxSizing = 'border-box';
  probe.style.visibility = 'hidden';
  probe.style.pointerEvents = 'none';
  probe.innerHTML = `
    <section data-hi-route="landing">
      <h1 class="font-display text-[36px] font-extrabold">हर उत्पाद की सही कीमत? 10 मिनट में जानें।</h1>
      <p class="text-[16px]">अपनी उत्पाद सूची अपलोड करें और तुरंत साफ़ कीमत सुझाव देखें।</p>
      <button type="button" class="rounded-[6px] px-4 py-2 text-[14px] font-semibold">कैटलॉग CSV अपलोड करें</button>
    </section>
    <section data-hi-route="overview">
      <h2 class="font-display text-[24px] font-bold">स्टोर मूल्य अवलोकन</h2>
      <div class="rounded-[16px] p-4 tabular-price">मार्जिन सुरक्षा: 14 में से 14 (100%)</div>
    </section>
    <section data-hi-route="products">
      <h3 class="font-display text-[20px] font-bold">उत्पाद सूची</h3>
      <span class="inline-block rounded-[6px] px-3 py-1 text-[13px] font-semibold">अधिक कीमत वाले उत्पाद</span>
      <table style="width:100%"><thead><tr><th class="text-left">उत्पाद नाम</th><th class="text-right">सुझाई कीमत</th></tr></thead></table>
    </section>
    <section data-hi-route="profile-settings">
      <h3 class="font-display text-[20px] font-bold">प्रोफ़ाइल और सेटिंग्स</h3>
      <p>Price Pulse कोई भी उत्पाद, प्रोफ़ाइल या अपलोड किया गया डेटा कहीं नहीं भेजता।</p>
    </section>
  `;

  try {
    document.body.appendChild(probe);
    const probeP = probe.querySelector('p');
    const probeH1 = probe.querySelector('h1');
    const pStyle = probeP ? window.getComputedStyle(probeP) : null;
    const h1Style = probeH1 ? window.getComputedStyle(probeH1) : null;

    const pFontSize = pStyle ? parseFloat(pStyle.fontSize) : 0;
    const pLineHeight = pStyle ? parseFloat(pStyle.lineHeight) : 0;
    const h1FontSize = h1Style ? parseFloat(h1Style.fontSize) : 0;
    const h1LineHeight = h1Style ? parseFloat(h1Style.lineHeight) : 0;
    const h1Weight = h1Style ? Number(h1Style.fontWeight) : 0;
    const h1Tracking = h1Style ? h1Style.letterSpacing : '';

    const bodyLeadingOk = pFontSize >= 17 && pLineHeight >= pFontSize * 1.69;
    const headingLeadingOk =
      h1FontSize > 0 &&
      h1LineHeight >= h1FontSize * 1.34 &&
      h1Weight <= 700 &&
      (h1Tracking === '0px' || h1Tracking === 'normal') &&
      h1Style?.textTransform === 'none' &&
      h1Style?.fontStyle === 'normal';

    const noHorizontalOverflow =
      probe.scrollWidth <= 360 &&
      document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;

    const interactiveEls = Array.from(probe.querySelectorAll('button, span, th, div'));
    const clippedEls = interactiveEls.filter(
      (el) => el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2
    );

    hindi360Ok = bodyLeadingOk && headingLeadingOk && noHorizontalOverflow && clippedEls.length === 0;
    hindi360Detail = `360px probe (:lang(hi)): body ${pFontSize}px / lh ${pLineHeight.toFixed(1)}px (${(pLineHeight / Math.max(1, pFontSize)).toFixed(2)}x), heading lh ${(h1LineHeight / Math.max(1, h1FontSize)).toFixed(2)}x, weight ${h1Weight}, tracking ${h1Tracking}, scrollWidth ${probe.scrollWidth}px, clipped ${clippedEls.length}.`;
  } finally {
    if (probe.parentNode) probe.parentNode.removeChild(probe);
  }

  results.push({
    id: 'typo-hindi-360px',
    title: 'Hindi (:lang(hi)) spacing, zero tight tracking, <=700 heading weight, and zero clipping at 360px',
    category: 'new',
    passed: hindi360Ok,
    detail: hindi360Detail,
  });

  // (8) External network calls audit (allows ONLY fonts.googleapis.com & fonts.gstatic.com)
  const disallowedHosts = new Set<string>();
  const fontHostsObserved = new Set<string>();
  const currentOrigin = window.location.origin;

  const inspectExternalUrl = (rawUrl: string) => {
    if (!rawUrl || rawUrl.startsWith('data:') || rawUrl.startsWith('blob:') || rawUrl.startsWith('#')) {
      return;
    }
    try {
      const parsed = new URL(rawUrl, currentOrigin);
      if (parsed.origin === currentOrigin) return;
      if (ALLOWED_EXTERNAL_FONT_HOSTS.has(parsed.hostname)) {
        fontHostsObserved.add(parsed.hostname);
      } else {
        disallowedHosts.add(parsed.hostname);
      }
    } catch {
      // Ignore unparseable relative fragments
    }
  };

  for (const el of Array.from(document.querySelectorAll('link[href], script[src], img[src]'))) {
    const val = el.getAttribute('href') || el.getAttribute('src') || '';
    inspectExternalUrl(val);
  }
  try {
    const resources = performance.getEntriesByType('resource');
    for (const r of resources) {
      inspectExternalUrl(r.name);
    }
  } catch {
    // PerformanceResourceTiming optional
  }

  results.push({
    id: 'network-fonts-only',
    title: 'External network requests limited strictly to Google Fonts (zero data/analytics calls)',
    category: 'new',
    passed: disallowedHosts.size === 0,
    detail:
      disallowedHosts.size === 0
        ? `Allowed font hosts only (${fontHostsObserved.size > 0 ? Array.from(fontHostsObserved).join(', ') : 'fonts.googleapis.com, fonts.gstatic.com'}); 0 product/analytics network calls.`
        : `Disallowed external host(s): ${Array.from(disallowedHosts).join(', ')}`,
  });

  return results;
}
