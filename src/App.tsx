import { useState, useEffect, useRef, useMemo } from 'react';
import { Download, UploadCloud, X } from 'lucide-react';
import { getQRMatrix, isFinderPattern } from './lib/qr-utils';
import { generatePixPayload } from './lib/pix';
import { FRAMES, FONTS } from './lib/frames';

// Import shape raw strings
import squareRaw from './assets/shapes/square.svg?raw';
import roundedRaw from './assets/shapes/rounded.svg?raw';
import circleRaw from './assets/shapes/circle.svg?raw';
import diamondRaw from './assets/shapes/diamond.svg?raw';
import starRaw from './assets/shapes/star.svg?raw';
import hexagonRaw from './assets/shapes/hexagon.svg?raw';

const SHAPE_RAWS: Record<string, string> = {
  square: squareRaw,
  rounded: roundedRaw,
  circle: circleRaw,
  diamond: diamondRaw,
  star: starRaw,
  hexagon: hexagonRaw,
};

type Mode = 'url' | 'wifi' | 'pix';
type ErrorLevel = 'L' | 'M' | 'Q' | 'H';

export default function App() {
  const [mode, setMode] = useState<Mode>('url');
  
  // Data State
  const [url, setUrl] = useState('https://exemplo.com');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [wifiType, setWifiType] = useState('WPA');
  const [pixKey, setPixKey] = useState('');
  const [pixName, setPixName] = useState('');
  const [pixCity, setPixCity] = useState('');
  const [pixAmount, setPixAmount] = useState('');

  // Config State
  const [ecLevel, setEcLevel] = useState<ErrorLevel>('M');
  const [dotShape, setDotShape] = useState('square');
  const [fgColor, setFgColor] = useState('#0a1a3f');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [useGradient, setUseGradient] = useState(false);
  const [gradStart, setGradStart] = useState('#0a1a3f');
  const [gradEnd, setGradEnd] = useState('#2563eb');
  const [gradAngle, setGradAngle] = useState(135);
  
  const [useFinderColor, setUseFinderColor] = useState(false);
  const [finderOuterColor, setFinderOuterColor] = useState('#0a1a3f');
  const [finderInnerColor, setFinderInnerColor] = useState('#2563eb');
  const [finderOuterShape, setFinderOuterShape] = useState('square');
  const [finderInnerShape, setFinderInnerShape] = useState('square');

  const [qrSize, setQrSize] = useState(400);
  const [qrMargin, setQrMargin] = useState(2);

  // Logo State
  const [logoData, setLogoData] = useState<string | null>(null);
  const [logoImageObj, setLogoImageObj] = useState<HTMLImageElement | null>(null);
  const [logoSize, setLogoSize] = useState(25);
  const [logoPadding, setLogoPadding] = useState(8);
  const [logoRadius, setLogoRadius] = useState(10);
  const [logoBgTransparent, setLogoBgTransparent] = useState(false);

  // Frame State
  const [frameId, setFrameId] = useState<string>('');
  const [frameColor, setFrameColor] = useState('#000000');
  const [frameText, setFrameText] = useState('SCAN ME');
  const [frameTextColor, setFrameTextColor] = useState('#ffffff');
  const [frameFont, setFrameFont] = useState('Space Mono');
  const [frameBold, setFrameBold] = useState(false);
  const [frameItalic, setFrameItalic] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Computed Payload
  const payload = useMemo(() => {
    if (mode === 'url') return url || ' ';
    if (mode === 'wifi') return `WIFI:T:${wifiType};S:${wifiSsid};P:${wifiPass};;`;
    if (mode === 'pix') {
      if (!pixKey || !pixName || !pixCity) return ' '; // Incomplete Pix
      return generatePixPayload({
        key: pixKey,
        name: pixName,
        city: pixCity,
        amount: pixAmount || undefined
      });
    }
    return ' ';
  }, [mode, url, wifiSsid, wifiPass, wifiType, pixKey, pixName, pixCity, pixAmount]);

  // Load logo
  useEffect(() => {
    if (logoData) {
      const img = new Image();
      img.onload = () => {
        setLogoImageObj(img);
        setEcLevel('H'); // Auto bump error correction
      };
      img.src = logoData;
    } else {
      setLogoImageObj(null);
    }
  }, [logoData]);

  // Render QR Canvas
  useEffect(() => {
    renderCanvas();
  }, [
    payload, ecLevel, dotShape, fgColor, bgColor, useGradient, gradStart, gradEnd, gradAngle,
    useFinderColor, finderOuterColor, finderInnerColor, finderOuterShape, finderInnerShape,
    qrSize, qrMargin, logoImageObj, logoSize, logoPadding, logoRadius, logoBgTransparent,
    frameId, frameColor, frameText, frameTextColor, frameFont, frameBold, frameItalic
  ]);

  const renderCanvas = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { matrix, count } = getQRMatrix(payload, ecLevel);
    if (!count) return;

    const frameDef = FRAMES.find(f => f.id === frameId);
    const scale = frameDef ? qrSize / frameDef.qrBox.w : 1;
    const finalW = frameDef ? frameDef.viewBox.w * scale : qrSize;
    const finalH = frameDef ? frameDef.viewBox.h * scale : qrSize;

    canvas.width = finalW;
    canvas.height = finalH;

    const totalCells = count + qrMargin * 2;
    const cellSize = qrSize / totalCells;
    const offset = qrMargin * cellSize;

    // Draw Background
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, finalW, finalH);

    if (frameDef) {
      const coloredSvg = frameDef.svgRaw.replace(/currentColor/g, frameColor);
      const blob = new Blob([coloredSvg], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const img = await new Promise<HTMLImageElement>((resolve) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.src = url;
      });
      ctx.drawImage(img, 0, 0, finalW, finalH);
      URL.revokeObjectURL(url);
      
      // Draw Text
      if (frameText) {
        const fontStyleStr = `${frameItalic ? 'italic ' : ''}${frameBold ? 'bold ' : ''}`;
        let fontSize = frameDef.textBox.h * 0.7;
        
        // Force browser to load the font before measuring/drawing
        await document.fonts.load(`${fontStyleStr}${fontSize}px "${frameFont}"`);
        
        ctx.font = `${fontStyleStr}${fontSize * scale}px "${frameFont}"`;
        let textWidth = ctx.measureText(frameText).width;
        let maxWidth = frameDef.textBox.w * scale * 0.95;
        
        let lines = [frameText];
        
        if (textWidth > maxWidth) {
          const ratio = maxWidth / textWidth;
          if (ratio >= 0.5) {
             fontSize = fontSize * ratio;
          } else {
             const words = frameText.split(' ');
             if (words.length > 1) {
               const mid = Math.ceil(words.length / 2);
               lines = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
               fontSize = fontSize * 0.55;
               
               ctx.font = `${fontStyleStr}${fontSize * scale}px "${frameFont}"`;
               const maxLineWidth = Math.max(...lines.map(l => ctx.measureText(l).width));
               if (maxLineWidth > maxWidth) {
                  fontSize = fontSize * (maxWidth / maxLineWidth);
               }
             } else {
               fontSize = fontSize * ratio;
             }
          }
        }
        
        ctx.font = `${fontStyleStr}${fontSize * scale}px "${frameFont}"`;
        ctx.fillStyle = frameTextColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        const lineH = fontSize * scale * 1.2;
        const startY = (frameDef.textBox.y + frameDef.textBox.h / 2) * scale - ((lines.length - 1) * lineH) / 2;
        
        lines.forEach((line, idx) => {
          ctx.fillText(line, (frameDef.textBox.x + frameDef.textBox.w / 2) * scale, startY + idx * lineH);
        });
      }
      
      ctx.translate(frameDef.qrBox.x * scale, frameDef.qrBox.y * scale);
    }

    // Pre-load shape images (removed because we draw natively now)

    let moduleFillStr = fgColor;
    if (useGradient) {
      const angle = (gradAngle * Math.PI) / 180;
      const dx = Math.cos(angle) * qrSize / 2;
      const dy = Math.sin(angle) * qrSize / 2;
      const grad = ctx.createLinearGradient(
        qrSize / 2 - dx, qrSize / 2 - dy,
        qrSize / 2 + dx, qrSize / 2 + dy
      );
      grad.addColorStop(0, gradStart);
      grad.addColorStop(1, gradEnd);
      ctx.fillStyle = grad; // For canvas we might still use basic gradient fill if rendering shapes natively, but since we use SVG images, gradient on SVGs is harder. 
      // Simplified: if useGradient, we might just draw rects or we pass a color. 
      // For now, let's use fgColor for SVG images on Canvas, or we draw native paths. 
      // Let's implement native path drawing for standard shapes on Canvas so gradients work.
    } else {
      ctx.fillStyle = moduleFillStr;
    }
    
    // Logo bounding box for exclusion
    let logoBounds: { x1: number, y1: number, x2: number, y2: number, w: number, h: number, lx: number, ly: number } | null = null;
    if (logoImageObj) {
      const aspect = logoImageObj.width / logoImageObj.height;
      const maxDim = qrSize * (logoSize / 100);
      const w = aspect > 1 ? maxDim : maxDim * aspect;
      const h = aspect > 1 ? maxDim / aspect : maxDim;
      const lx = (qrSize - w) / 2;
      const ly = (qrSize - h) / 2;
      const pad = logoBgTransparent ? 0 : logoPadding;
      logoBounds = { x1: lx - pad, y1: ly - pad, x2: lx + w + pad, y2: ly + h + pad, w, h, lx, ly };
    }

    const drawNativeModule = (cx: number, cy: number, size: number, shape: string) => {
      const half = size / 2;
      switch (shape) {
        case 'circle':
          ctx.beginPath();
          ctx.arc(cx, cy, half * 0.9, 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'rounded':
          ctx.beginPath();
          ctx.roundRect(cx - half, cy - half, size, size, size * 0.3);
          ctx.fill();
          break;
        case 'diamond':
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(45 * Math.PI / 180);
          ctx.fillRect(-half * 0.85, -half * 0.85, size * 0.85, size * 0.85);
          ctx.restore();
          break;
        case 'star': {
          const outerR = half * 0.9;
          const innerR = half * 0.4;
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const radius = i % 2 === 0 ? outerR : innerR;
            const angle = (Math.PI * i) / 4 - Math.PI / 2;
            const px = cx + Math.cos(angle) * radius;
            const py = cy + Math.sin(angle) * radius;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          break;
        }
        case 'hexagon': {
          ctx.beginPath();
          for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i - Math.PI / 6;
            const px = cx + Math.cos(angle) * half * 0.9;
            const py = cy + Math.sin(angle) * half * 0.9;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          break;
        }
        default:
          ctx.fillRect(cx - half * 0.9, cy - half * 0.9, size * 0.9, size * 0.9);
      }
    };

    // Draw data modules
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (isFinderPattern(r, c, count)) continue;
        if (!matrix[r][c]) continue;

        const cx = offset + c * cellSize + cellSize / 2;
        const cy = offset + r * cellSize + cellSize / 2;

        if (logoBounds) {
          const mx1 = cx - cellSize / 2;
          const my1 = cy - cellSize / 2;
          const mx2 = cx + cellSize / 2;
          const my2 = cy + cellSize / 2;
          if (mx1 < logoBounds.x2 && mx2 > logoBounds.x1 && my1 < logoBounds.y2 && my2 > logoBounds.y1) {
            continue;
          }
        }

        drawNativeModule(cx, cy, cellSize, dotShape);
      }
    }

    // Draw finder patterns
    const outerC = useFinderColor ? finderOuterColor : (useGradient ? gradStart : fgColor);
    const innerC = useFinderColor ? finderInnerColor : (useGradient ? gradEnd : fgColor);

    const finderPositions = [[0, 0], [0, count - 7], [count - 7, 0]];
    const s7 = cellSize * 7;
    const s5 = cellSize * 5;
    const s3 = cellSize * 3;

    for (const [pr, pc] of finderPositions) {
      const fx = offset + pc * cellSize;
      const fy = offset + pr * cellSize;
      
      // Outer
      ctx.fillStyle = outerC;
      drawNativeModule(fx + s7/2, fy + s7/2, s7, finderOuterShape);
      
      // White gap
      ctx.fillStyle = bgColor;
      drawNativeModule(fx + s7/2, fy + s7/2, s5, finderOuterShape);
      
      // Inner
      ctx.fillStyle = innerC;
      drawNativeModule(fx + s7/2, fy + s7/2, s3, finderInnerShape);
    }

    // Draw logo
    if (logoImageObj && logoBounds) {
      const { w, h, lx, ly } = logoBounds;

      if (!logoBgTransparent) {
        ctx.fillStyle = bgColor;
        ctx.beginPath();
        ctx.roundRect(lx - logoPadding, ly - logoPadding, w + logoPadding * 2, h + logoPadding * 2, logoRadius + logoPadding * 0.5);
        ctx.fill();
      }

      ctx.save();
      if (logoRadius > 0) {
        ctx.beginPath();
        ctx.roundRect(lx, ly, w, h, logoRadius);
        ctx.clip();
      }
      ctx.drawImage(logoImageObj, lx, ly, w, h);
      ctx.restore();
    }
  };

  const handleDownloadPNG = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = 'qrcode.png';
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
  };

  const handleDownloadSVG = () => {
    const { matrix, count } = getQRMatrix(payload, ecLevel);
    if (!count) return;

    const totalCells = count + qrMargin * 2;
    const cellSize = qrSize / totalCells;
    const offset = qrMargin * cellSize;

    const frameDef = FRAMES.find(f => f.id === frameId);
    const scale = frameDef ? qrSize / frameDef.qrBox.w : 1;
    const finalW = frameDef ? frameDef.viewBox.w * scale : qrSize;
    const finalH = frameDef ? frameDef.viewBox.h * scale : qrSize;
    
    let parts: string[] = [];
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${finalW}" height="${finalH}" viewBox="0 0 ${finalW} ${finalH}">`);
    parts.push(`<rect width="${finalW}" height="${finalH}" fill="${bgColor}"/>`);

    if (frameDef) {
      const innerSvg = frameDef.svgRaw
        .replace(/<svg[^>]*>/, '')
        .replace(/<\/svg>/, '')
        .replace(/currentColor/g, frameColor);
      parts.push(`<g transform="scale(${scale})">${innerSvg}</g>`);
      
      if (frameText) {
        const tempCtx = document.createElement('canvas').getContext('2d');
        const fontStyleStr = `${frameItalic ? 'italic ' : ''}${frameBold ? 'bold ' : ''}`;
        let fontSize = frameDef.textBox.h * 0.7;
        let lines = [frameText];

        if (tempCtx) {
          tempCtx.font = `${fontStyleStr}${fontSize * scale}px "${frameFont}"`;
          let textWidth = tempCtx.measureText(frameText).width;
          let maxWidth = frameDef.textBox.w * scale * 0.95;
          
          if (textWidth > maxWidth) {
            const ratio = maxWidth / textWidth;
            if (ratio >= 0.5) {
               fontSize = fontSize * ratio;
            } else {
               const words = frameText.split(' ');
               if (words.length > 1) {
                 const mid = Math.ceil(words.length / 2);
                 lines = [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
                 fontSize = fontSize * 0.55;
                 
                 tempCtx.font = `${fontStyleStr}${fontSize * scale}px "${frameFont}"`;
                 const maxLineWidth = Math.max(...lines.map(l => tempCtx.measureText(l).width));
                 if (maxLineWidth > maxWidth) {
                    fontSize = fontSize * (maxWidth / maxLineWidth);
                 }
               } else {
                 fontSize = fontSize * ratio;
               }
            }
          }
        }
        
        const lineH = fontSize * scale * 1.2;
        const startY = (frameDef.textBox.y + frameDef.textBox.h / 2) * scale - ((lines.length - 1) * lineH) / 2;
        const xPos = (frameDef.textBox.x + frameDef.textBox.w / 2) * scale;
        
        parts.push(`<text x="${xPos}" y="${startY}" fill="${frameTextColor}" font-family="${frameFont}" font-size="${fontSize * scale}" font-weight="${frameBold ? 'bold' : 'normal'}" font-style="${frameItalic ? 'italic' : 'normal'}" text-anchor="middle" dominant-baseline="middle">`);
        lines.forEach((line, idx) => {
           if (idx === 0) {
              parts.push(`<tspan x="${xPos}" dy="0">${line}</tspan>`);
           } else {
              parts.push(`<tspan x="${xPos}" dy="${lineH}">${line}</tspan>`);
           }
        });
        parts.push(`</text>`);
      }
      
      parts.push(`<g transform="translate(${frameDef.qrBox.x * scale}, ${frameDef.qrBox.y * scale})">`);
    }

    if (useGradient) {
      const angle = (gradAngle * Math.PI) / 180;
      const x1 = 50 - 50 * Math.cos(angle);
      const y1 = 50 - 50 * Math.sin(angle);
      const x2 = 50 + 50 * Math.cos(angle);
      const y2 = 50 + 50 * Math.sin(angle);
      parts.push(`<defs><linearGradient id="qrg" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%"><stop offset="0%" stop-color="${gradStart}"/><stop offset="100%" stop-color="${gradEnd}"/></linearGradient></defs>`);
    }

    const fillAttr = useGradient ? 'url(#qrg)' : fgColor;

    let logoBounds: { x1: number, y1: number, x2: number, y2: number, w: number, h: number, lx: number, ly: number } | null = null;
    if (logoData && logoImageObj) {
      const aspect = logoImageObj.width / logoImageObj.height;
      const maxDim = qrSize * (logoSize / 100);
      const w = aspect > 1 ? maxDim : maxDim * aspect;
      const h = aspect > 1 ? maxDim / aspect : maxDim;
      const lx = (qrSize - w) / 2;
      const ly = (qrSize - h) / 2;
      const pad = logoBgTransparent ? 0 : logoPadding;
      logoBounds = { x1: lx - pad, y1: ly - pad, x2: lx + w + pad, y2: ly + h + pad, w, h, lx, ly };
    }

    // Embed shapes as defs to reuse and keep SVG size small, based on the assets folder.
    // Instead of raw SVG, we can inject the paths from the imported SVGs. 
    // For simplicity, we can do manual paths similar to native canvas for SVG export.
    const drawSvgModule = (cx: number, cy: number, size: number, shape: string, color: string) => {
      const half = size / 2;
      const sz = size * 0.9;
      if (shape === 'circle') return `<circle cx="${cx}" cy="${cy}" r="${half * 0.9}" fill="${color}"/>`;
      if (shape === 'rounded') return `<rect x="${cx-sz/2}" y="${cy-sz/2}" width="${sz}" height="${sz}" rx="${sz*0.3}" fill="${color}"/>`;
      if (shape === 'diamond') return `<rect x="${cx-sz/2*0.85}" y="${cy-sz/2*0.85}" width="${sz*0.85}" height="${sz*0.85}" fill="${color}" transform="rotate(45 ${cx} ${cy})"/>`;
      if (shape === 'star') return `<polygon points="${cx},${cy-half*0.9} ${cx+half*0.4},${cy-half*0.4} ${cx+half*0.9},${cy} ${cx+half*0.4},${cy+half*0.4} ${cx},${cy+half*0.9} ${cx-half*0.4},${cy+half*0.4} ${cx-half*0.9},${cy} ${cx-half*0.4},${cy-half*0.4}" fill="${color}"/>`;
      if (shape === 'hexagon') {
        const p = Array.from({length:6}).map((_,i) => {
          const a = (Math.PI/3)*i - Math.PI/6;
          return `${cx+Math.cos(a)*half*0.9},${cy+Math.sin(a)*half*0.9}`;
        }).join(' ');
        return `<polygon points="${p}" fill="${color}"/>`;
      }
      return `<rect x="${cx-sz/2}" y="${cy-sz/2}" width="${sz}" height="${sz}" fill="${color}"/>`;
    };

    // Draw data modules
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (isFinderPattern(r, c, count)) continue;
        if (!matrix[r][c]) continue;

        const cx = offset + c * cellSize + cellSize / 2;
        const cy = offset + r * cellSize + cellSize / 2;

        if (logoBounds) {
          const mx1 = cx - cellSize / 2;
          const my1 = cy - cellSize / 2;
          const mx2 = cx + cellSize / 2;
          const my2 = cy + cellSize / 2;
          if (mx1 < logoBounds.x2 && mx2 > logoBounds.x1 && my1 < logoBounds.y2 && my2 > logoBounds.y1) {
            continue;
          }
        }
        parts.push(drawSvgModule(cx, cy, cellSize, dotShape, fillAttr));
      }
    }

    // Finder patterns
    const outerC = useFinderColor ? finderOuterColor : (useGradient ? gradStart : fgColor);
    const innerC = useFinderColor ? finderInnerColor : (useGradient ? gradEnd : fgColor);
    const finderPositions = [[0,0],[0,count-7],[count-7,0]];

    for (const [pr, pc] of finderPositions) {
      const fx = offset + pc * cellSize;
      const fy = offset + pr * cellSize;
      const s7 = cellSize * 7, s5 = cellSize * 5, s3 = cellSize * 3;
      
      parts.push(drawSvgModule(fx + s7/2, fy + s7/2, s7, finderOuterShape, outerC));
      parts.push(drawSvgModule(fx + s7/2, fy + s7/2, s5, finderOuterShape, bgColor));
      parts.push(drawSvgModule(fx + s7/2, fy + s7/2, s3, finderInnerShape, innerC));
    }

    // Logo
    if (logoData && logoBounds) {
      const { w, h, lx, ly } = logoBounds;

      if (!logoBgTransparent) {
        parts.push(`<rect x="${lx-logoPadding}" y="${ly-logoPadding}" width="${w+logoPadding*2}" height="${h+logoPadding*2}" rx="${logoRadius+logoPadding*0.5}" fill="${bgColor}"/>`);
      }

      // Base64 image
      parts.push(`<image href="${logoData}" x="${lx}" y="${ly}" width="${w}" height="${h}" clip-path="url(#logo-clip)"/>`);
      parts.push(`<defs><clipPath id="logo-clip"><rect x="${lx}" y="${ly}" width="${w}" height="${h}" rx="${logoRadius}"/></clipPath></defs>`);
    }

    if (frameDef) {
      parts.push(`</g>`);
    }

    parts.push('</svg>');
    const svgStr = parts.join('\n');
    const blob = new Blob([svgStr], { type: 'image/svg+xml' });
    const link = document.createElement('a');
    link.download = 'qrcode.svg';
    link.href = URL.createObjectURL(blob);
    link.click();
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) setLogoData(ev.target.result as string);
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  return (
    <>
      <header className="app-header">
        <svg viewBox="0 0 32 32" fill="none">
          <rect x="2" y="2" width="10" height="10" rx="2" stroke="#3b82f6" strokeWidth="2.5"/>
          <rect x="20" y="2" width="10" height="10" rx="2" stroke="#3b82f6" strokeWidth="2.5"/>
          <rect x="2" y="20" width="10" height="10" rx="2" stroke="#3b82f6" strokeWidth="2.5"/>
          <rect x="22" y="22" width="4" height="4" rx="1" fill="#60a5fa"/>
          <rect x="14" y="14" width="4" height="4" rx="1" fill="#3b82f6"/>
        </svg>
        <h1>QR Studio</h1>
        <span>Gerador Avançado</span>
      </header>

      <div className="layout">
        <aside className="sidebar">
          {/* Mode Tabs */}
          <div className="section">
            <div className="tabs">
              <div className={`tab ${mode === 'url' ? 'active' : ''}`} onClick={() => setMode('url')}>URL</div>
              <div className={`tab ${mode === 'wifi' ? 'active' : ''}`} onClick={() => setMode('wifi')}>Wi-Fi</div>
              <div className={`tab ${mode === 'pix' ? 'active' : ''}`} onClick={() => setMode('pix')}>Pix</div>
            </div>

            {mode === 'url' && (
              <div className="input-group">
                <label>Texto ou URL</label>
                <textarea value={url} onChange={e => setUrl(e.target.value)} placeholder="https://exemplo.com" />
              </div>
            )}

            {mode === 'wifi' && (
              <>
                <div className="input-group">
                  <label>Nome da Rede (SSID)</label>
                  <input type="text" value={wifiSsid} onChange={e => setWifiSsid(e.target.value)} />
                </div>
                <div className="input-group">
                  <label>Senha</label>
                  <input type="text" value={wifiPass} onChange={e => setWifiPass(e.target.value)} />
                </div>
                <div className="input-group">
                  <label>Segurança</label>
                  <select value={wifiType} onChange={e => setWifiType(e.target.value)}>
                    <option value="WPA">WPA/WPA2</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">Sem Senha</option>
                  </select>
                </div>
              </>
            )}

            {mode === 'pix' && (
              <>
                <div className="input-group">
                  <label>Chave Pix (obrigatório)</label>
                  <input type="text" value={pixKey} onChange={e => setPixKey(e.target.value)} placeholder="email, cpf, telefone..." />
                </div>
                <div className="input-group">
                  <label>Nome do Recebedor (obrigatório)</label>
                  <input type="text" value={pixName} onChange={e => setPixName(e.target.value)} maxLength={25} />
                </div>
                <div className="input-group">
                  <label>Cidade (obrigatório)</label>
                  <input type="text" value={pixCity} onChange={e => setPixCity(e.target.value)} maxLength={15} />
                </div>
                <div className="input-group">
                  <label>Valor (opcional)</label>
                  <input type="number" step="0.01" value={pixAmount} onChange={e => setPixAmount(e.target.value)} placeholder="Ex: 50.00" />
                </div>
              </>
            )}

            <div className="input-group" style={{marginTop: 14}}>
              <label>Correção de Erro</label>
              <select value={ecLevel} onChange={e => setEcLevel(e.target.value as ErrorLevel)}>
                <option value="L">Baixa (L) — 7%</option>
                <option value="M">Média (M) — 15%</option>
                <option value="Q">Quartil (Q) — 25%</option>
                <option value="H">Alta (H) — 30%</option>
              </select>
            </div>
          </div>

          <div className="section">
            <div className="section-title">Formato dos Módulos</div>
            <div className="shape-options">
              {Object.keys(SHAPE_RAWS).map(shape => (
                <button key={shape} className={`shape-btn ${dotShape === shape ? 'active' : ''}`} onClick={() => setDotShape(shape)}>
                  <div dangerouslySetInnerHTML={{ __html: SHAPE_RAWS[shape] }} style={{width: 28, height: 28}} />
                  <span style={{textTransform: 'capitalize'}}>{shape}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="section">
            <div className="section-title">Cores</div>
            <div className="color-row" style={{marginBottom: 14}}>
              <div className="color-field">
                <label>Módulos (frente)</label>
                <div className="color-input-wrap">
                  <input type="color" value={fgColor} onChange={e => setFgColor(e.target.value)} />
                  <span className="hex">{fgColor}</span>
                </div>
              </div>
              <div className="color-field">
                <label>Fundo</label>
                <div className="color-input-wrap">
                  <input type="color" value={bgColor} onChange={e => setBgColor(e.target.value)} />
                  <span className="hex">{bgColor}</span>
                </div>
              </div>
            </div>

            <label className="checkbox-row" style={{marginBottom: 14}}>
              <input type="checkbox" checked={useGradient} onChange={e => setUseGradient(e.target.checked)} />
              <span className="check-box"></span>
              Usar gradiente nos módulos
            </label>

            {useGradient && (
              <div style={{marginBottom: 14}}>
                <div className="color-row" style={{marginBottom: 14}}>
                  <div className="color-field">
                    <label>Cor Inicial</label>
                    <div className="color-input-wrap">
                      <input type="color" value={gradStart} onChange={e => setGradStart(e.target.value)} />
                    </div>
                  </div>
                  <div className="color-field">
                    <label>Cor Final</label>
                    <div className="color-input-wrap">
                      <input type="color" value={gradEnd} onChange={e => setGradEnd(e.target.value)} />
                    </div>
                  </div>
                </div>
                <div className="input-group">
                  <label>Direção do gradiente</label>
                  <div className="range-wrap">
                    <input type="range" min="0" max="360" value={gradAngle} onChange={e => setGradAngle(+e.target.value)} />
                    <span className="range-val">{gradAngle}°</span>
                  </div>
                </div>
              </div>
            )}

            <div className="toggle-row">
              <label style={{fontSize: 13, color: 'var(--text-muted)'}}>Cor separada para marcadores</label>
              <div className={`toggle-switch ${useFinderColor ? 'active' : ''}`} onClick={() => setUseFinderColor(!useFinderColor)}></div>
            </div>

            {useFinderColor && (
              <div className="color-row">
                <div className="color-field">
                  <label>Borda externa</label>
                  <div className="color-input-wrap">
                    <input type="color" value={finderOuterColor} onChange={e => setFinderOuterColor(e.target.value)} />
                  </div>
                </div>
                <div className="color-field">
                  <label>Centro interno</label>
                  <div className="color-input-wrap">
                    <input type="color" value={finderInnerColor} onChange={e => setFinderInnerColor(e.target.value)} />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="section">
            <div className="section-title">Formato dos Marcadores</div>
            <div className="input-group">
              <label>Borda externa</label>
              <div className="shape-options">
                {['square', 'rounded', 'circle'].map(shape => (
                  <button key={shape} className={`shape-btn ${finderOuterShape === shape ? 'active' : ''}`} onClick={() => setFinderOuterShape(shape)}>
                    {shape}
                  </button>
                ))}
              </div>
            </div>
            <div className="input-group">
              <label>Centro interno</label>
              <div className="shape-options">
                {['square', 'rounded', 'circle'].map(shape => (
                  <button key={shape} className={`shape-btn ${finderInnerShape === shape ? 'active' : ''}`} onClick={() => setFinderInnerShape(shape)}>
                    {shape}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="section">
            <div className="section-title">Moldura (Frame)</div>
            <div className="input-group">
              <label>Tipo de Moldura</label>
              <select value={frameId} onChange={e => setFrameId(e.target.value)}>
                <option value="">Nenhum</option>
                {FRAMES.map(f => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </div>
            
            {frameId && (
              <>
                <div className="color-row" style={{marginBottom: 14}}>
                  <div className="color-field">
                    <label>Cor da Moldura</label>
                    <div className="color-input-wrap">
                      <input type="color" value={frameColor} onChange={e => setFrameColor(e.target.value)} />
                    </div>
                  </div>
                  <div className="color-field">
                    <label>Cor do Texto</label>
                    <div className="color-input-wrap">
                      <input type="color" value={frameTextColor} onChange={e => setFrameTextColor(e.target.value)} />
                    </div>
                  </div>
                </div>
                
                <div className="input-group">
                  <label>Texto da Moldura</label>
                  <input type="text" value={frameText} onChange={e => setFrameText(e.target.value)} maxLength={20} />
                </div>
                
                <div className="input-group">
                  <label>Fonte do Texto</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <select value={frameFont} onChange={e => setFrameFont(e.target.value)} style={{flex: 1}}>
                      {FONTS.map(f => (
                        <option key={f.id} value={f.id}>{f.name}</option>
                      ))}
                    </select>
                    <button className={`shape-btn ${frameBold ? 'active' : ''}`} onClick={() => setFrameBold(!frameBold)} style={{width: 38, padding: 0, fontWeight: 'bold'}}>B</button>
                    <button className={`shape-btn ${frameItalic ? 'active' : ''}`} onClick={() => setFrameItalic(!frameItalic)} style={{width: 38, padding: 0, fontStyle: 'italic'}}>I</button>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="section">
            <div className="section-title">Tamanho</div>
            <div className="input-group">
              <label>Tamanho (px)</label>
              <div className="range-wrap">
                <input type="range" min="200" max="800" step="50" value={qrSize} onChange={e => setQrSize(+e.target.value)} />
                <span className="range-val">{qrSize}</span>
              </div>
            </div>
            <div className="input-group">
              <label>Margem (módulos)</label>
              <div className="range-wrap">
                <input type="range" min="0" max="6" value={qrMargin} onChange={e => setQrMargin(+e.target.value)} />
                <span className="range-val">{qrMargin}</span>
              </div>
            </div>
          </div>

          <div className="section">
            <div className="section-title">Imagem Central</div>
            <div className={`upload-zone ${logoData ? 'has-image' : ''}`} onClick={() => fileInputRef.current?.click()}>
              {logoData ? (
                <>
                  <button className="remove-btn" onClick={(e) => { e.stopPropagation(); setLogoData(null); }}><X size={16} /></button>
                  <img src={logoData} className="preview-thumb" alt="Logo" />
                  <p>Clique para trocar</p>
                </>
              ) : (
                <>
                  <UploadCloud size={32} />
                  <p>Clique ou arraste uma imagem</p>
                </>
              )}
              <input type="file" ref={fileInputRef} onChange={handleLogoUpload} accept="image/*" />
            </div>

            {logoData && (
              <div style={{marginTop: 14}}>
                <div className="input-group">
                  <label>Tamanho da imagem (%)</label>
                  <div className="range-wrap">
                    <input type="range" min="10" max="40" value={logoSize} onChange={e => setLogoSize(+e.target.value)} />
                    <span className="range-val">{logoSize}%</span>
                  </div>
                </div>
                <div className="input-group">
                  <label>Padding da imagem (px)</label>
                  <div className="range-wrap">
                    <input type="range" min="0" max="20" value={logoPadding} onChange={e => setLogoPadding(+e.target.value)} />
                    <span className="range-val">{logoPadding}</span>
                  </div>
                </div>
                <div className="input-group">
                  <label>Borda da imagem (raio px)</label>
                  <div className="range-wrap">
                    <input type="range" min="0" max="50" value={logoRadius} onChange={e => setLogoRadius(+e.target.value)} />
                    <span className="range-val">{logoRadius}</span>
                  </div>
                </div>
                <label className="checkbox-row">
                  <input type="checkbox" checked={logoBgTransparent} onChange={e => setLogoBgTransparent(e.target.checked)} />
                  <span className="check-box"></span>
                  Fundo transparente (sem padding)
                </label>
              </div>
            )}
          </div>
        </aside>

        <main className="preview-panel">
          <div className="qr-canvas-wrap" style={{background: bgColor}}>
            <canvas ref={canvasRef} style={{display: 'block', imageRendering: 'pixelated'}} />
          </div>
          <div className="download-bar">
            <button className="btn-download btn-primary" onClick={handleDownloadPNG}>
              <Download size={18} /> PNG
            </button>
            <button className="btn-download btn-secondary" onClick={handleDownloadSVG}>
              <Download size={18} /> SVG
            </button>
          </div>
        </main>
      </div>
    </>
  );
}
