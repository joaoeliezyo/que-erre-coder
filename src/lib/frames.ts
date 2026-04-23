export interface FrameDefinition {
  id: string;
  name: string;
  svgRaw: string;
  viewBox: { w: number, h: number };
  qrBox: { x: number, y: number, w: number, h: number };
  textBox: { x: number, y: number, w: number, h: number };
}

// Carrega todos os SVGs da pasta
const frameModules = import.meta.glob('../assets/frames/*.svg', { eager: true, query: '?raw', import: 'default' });

export const FRAMES: FrameDefinition[] = [];

Object.entries(frameModules).forEach(([path, rawSvg]) => {
  const id = path.split('/').pop()?.replace('.svg', '') || 'unknown';
  const name = id.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawSvg as string, "image/svg+xml");
  const svgEl = doc.documentElement;
  
  const vb = svgEl.getAttribute('viewBox')?.split(/[\s,]+/).map(Number);
  const viewBox = vb && vb.length === 4 ? { w: vb[2], h: vb[3] } : { w: 100, h: 100 };
  
  // Encontra a área do QR Code
  const qrRect = doc.querySelector('#qr-area') || doc.querySelector('[fill="#FF0000"]') || doc.querySelector('[fill="#ff0000"]') || doc.querySelector('[fill="red"]');
  let qrBox = { x: 0, y: 0, w: viewBox.w, h: viewBox.h };
  if (qrRect) {
    qrBox = {
      x: parseFloat(qrRect.getAttribute('x') || '0'),
      y: parseFloat(qrRect.getAttribute('y') || '0'),
      w: parseFloat(qrRect.getAttribute('width') || '0'),
      h: parseFloat(qrRect.getAttribute('height') || '0'),
    };
    qrRect.remove();
  }
  
  // Encontra a área do Texto
  const textRect = doc.querySelector('#text-area') || doc.querySelector('[fill="#0000FF"]') || doc.querySelector('[fill="#0000ff"]') || doc.querySelector('[fill="blue"]');
  let textBox = { x: 0, y: 0, w: 0, h: 0 };
  if (textRect) {
    textBox = {
      x: parseFloat(textRect.getAttribute('x') || '0'),
      y: parseFloat(textRect.getAttribute('y') || '0'),
      w: parseFloat(textRect.getAttribute('width') || '0'),
      h: parseFloat(textRect.getAttribute('height') || '0'),
    };
    textRect.remove();
  }
  
  const finalSvgStr = new XMLSerializer().serializeToString(doc);
  
  FRAMES.push({
    id,
    name,
    svgRaw: finalSvgStr,
    viewBox,
    qrBox,
    textBox,
  });
});

export const FONTS = [
  { id: 'DM Sans', name: 'DM Sans' },
  { id: 'Space Mono', name: 'Space Mono' },
  { id: 'Inter', name: 'Inter' },
  { id: 'Roboto', name: 'Roboto' },
  { id: 'Pacifico', name: 'Pacifico' },
];

// Detect custom fonts added to assets/fonts
const fontFiles = import.meta.glob('../assets/fonts/*.{woff,woff2,ttf,otf}', { eager: true, query: '?url', import: 'default' });

const customFontFamilies = new Set<string>();
const predefined = ['DMSans', 'SpaceMono', 'Inter', 'Roboto', 'Pacifico'];

Object.keys(fontFiles).forEach(path => {
  const filename = path.split('/').pop() || '';
  const familyName = filename.split('-')[0].replace(/\.[^/.]+$/, "");
  
  if (familyName && !predefined.includes(familyName)) {
    customFontFamilies.add(familyName);
    
    const isBold = filename.toLowerCase().includes('bold');
    const isItalic = filename.toLowerCase().includes('italic');
    const ext = filename.split('.').pop() || 'ttf';
    const format = ext === 'woff2' ? 'woff2' : ext === 'woff' ? 'woff' : ext === 'otf' ? 'opentype' : 'truetype';
    
    const style = document.createElement('style');
    style.textContent = `
      @font-face {
        font-family: '${familyName}';
        src: url('${fontFiles[path] as string}') format('${format}');
        font-weight: ${isBold ? '700' : '400'};
        font-style: ${isItalic ? 'italic' : 'normal'};
        font-display: swap;
      }
    `;
    document.head.appendChild(style);
  }
});

customFontFamilies.forEach(family => {
  FONTS.push({ id: family, name: family });
});
