(function () {
  try {
    function hexToHsl(hex) {
      if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return null;
      var n = parseInt(hex.slice(1), 16);
      var r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
      var max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, h = 0, s = 0;
      if (max !== min) {
        var d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
        h /= 6;
      }
      return Math.round(h * 360) + ' ' + Math.round(s * 100) + '% ' + Math.round(l * 100) + '%';
    }
    function isLight(hex) {
      if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return false;
      var n = parseInt(hex.slice(1), 16);
      return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255 > 0.55;
    }

    var rawTheme = localStorage.getItem('portfolio-theme-config-v1');
    var pub = null;
    if (rawTheme) {
      var parsed = JSON.parse(rawTheme);
      pub = parsed && parsed.published ? parsed.published : parsed && parsed.colors ? parsed : null;
    }
    var storedPolarity = localStorage.getItem('portfolio-theme');
    var c = pub && pub.colors ? pub.colors : null;
    var root = document.documentElement;
    var useLightClass = storedPolarity === 'light' ? true : storedPolarity === 'dark' ? false : (c ? isLight(c.mainBg) : false);
    root.classList.remove('dark', 'light');
    root.classList.add(useLightClass ? 'light' : 'dark');

    if (c) {
      var mainHex = c.mainBg, sectionHex = c.sectionBg, cardHex = c.cardBg, fgHex = c.textPrimary, mutedHex = c.textSecondary, borderHex = c.border;
      if (storedPolarity === 'light' && !isLight(c.mainBg)) {
        mainHex = '#F8FAFC'; sectionHex = '#F1F5F9'; cardHex = '#FFFFFF'; fgHex = '#0F172A'; mutedHex = '#475569'; borderHex = '#CBD5E1';
      } else if (storedPolarity === 'dark' && isLight(c.mainBg)) {
        mainHex = '#080D1A'; sectionHex = '#0D1424'; cardHex = '#111C30'; fgHex = '#F8FAFC'; mutedHex = '#94A3B8'; borderHex = '#263449';
      }
      var map = {
        '--background': hexToHsl(mainHex),
        '--section-bg': hexToHsl(sectionHex),
        '--card': hexToHsl(cardHex),
        '--card-foreground': hexToHsl(c.textPrimary),
        '--foreground': hexToHsl(fgHex),
        '--muted-foreground': hexToHsl(mutedHex),
        '--border': hexToHsl(borderHex),
        '--primary': hexToHsl(c.primary),
        '--accent': hexToHsl(c.secondary),
        '--highlight': hexToHsl(c.highlight),
        '--ring': hexToHsl(c.primary)
      };
      for (var k in map) { if (map[k]) root.style.setProperty(k, map[k]); }
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', mainHex);
    }
    if (pub && pub.appearance) {
      var app = pub.appearance;
      var btnR = { sharp: '0.25rem', rounded: '0.75rem', soft: '1rem', pill: '9999px' }[app.buttonRadius];
      var cardR = { subtle: '0.5rem', balanced: '1rem', large: '1.5rem' }[app.cardRadius];
      if (btnR) root.style.setProperty('--btn-radius', btnR);
      if (cardR) { root.style.setProperty('--card-radius', cardR); root.style.setProperty('--radius', cardR); }
      if (app.headingFont) root.style.setProperty('--font-heading', "'" + app.headingFont + "', system-ui, -apple-system, sans-serif");
      if (app.bodyFont) root.style.setProperty('--font-body', "'" + app.bodyFont + "', system-ui, -apple-system, sans-serif");
    }
  } catch (e) {}
})();
