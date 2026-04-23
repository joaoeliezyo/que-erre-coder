const https = require('https');
const fs = require('fs');
const path = require('path');

const fontsToDownload = [
  { name: 'DM Sans', url: 'https://fonts.googleapis.com/css2?family=DM+Sans:ital,wght@0,400;0,700;1,400;1,700&display=swap' },
  { name: 'Space Mono', url: 'https://fonts.googleapis.com/css2?family=Space+Mono:ital,wght@0,400;0,700;1,400;1,700&display=swap' },
  { name: 'Inter', url: 'https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,400;0,700;1,400;1,700&display=swap' },
  { name: 'Roboto', url: 'https://fonts.googleapis.com/css2?family=Roboto:ital,wght@0,400;0,700;1,400;1,700&display=swap' },
  { name: 'Pacifico', url: 'https://fonts.googleapis.com/css2?family=Pacifico&display=swap' }
];

const destFolder = path.join(__dirname, '../src/assets/fonts');
if (!fs.existsSync(destFolder)) {
  fs.mkdirSync(destFolder, { recursive: true });
}

function fetch(url, options = {}) {
  return new Promise((resolve, reject) => {
    https.get(url, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

function downloadBinary(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (res) => {
      res.pipe(file);
      file.on('finish', () => {
        file.close(resolve);
      });
    }).on('error', err => {
      fs.unlink(dest, () => {});
      reject(err);
    });
  });
}

async function main() {
  let cssOutput = '';
  for (const font of fontsToDownload) {
    console.log(`Buscando ${font.name}...`);
    // Chrome user agent forces woff2
    const cssContent = await fetch(font.url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36' }
    });

    const blocks = cssContent.split('}');
    
    for (let block of blocks) {
      if (!block.trim()) continue;
      
      const isItalic = block.includes('font-style: italic');
      const isBold = block.includes('font-weight: 700');
      
      let styleSuffix = 'Regular';
      if (isItalic && isBold) styleSuffix = 'BoldItalic';
      else if (isBold) styleSuffix = 'Bold';
      else if (isItalic) styleSuffix = 'Italic';
      
      const fontUrlMatch = block.match(/url\((https:\/\/[^)]+)\)/);
      if (fontUrlMatch) {
        const fontUrl = fontUrlMatch[1];
        const safeName = font.name.replace(/\s+/g, '');
        const filename = `${safeName}-${styleSuffix}.woff2`;
        const filepath = path.join(destFolder, filename);
        
        if (!fs.existsSync(filepath)) {
          console.log(`Baixando ${filename}...`);
          await downloadBinary(fontUrl, filepath);
        }
        
        block = block.replace(fontUrl, `./assets/fonts/${filename}`);
        cssOutput += block + '}\n';
      }
    }
  }

  const cssPath = path.join(__dirname, '../src/fonts.css');
  fs.writeFileSync(cssPath, cssOutput);
  console.log('Fontes baixadas e fonts.css gerado!');
}

main().catch(console.error);
