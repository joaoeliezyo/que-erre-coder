import QRCode from 'qrcode';

export interface QRMatrix {
  matrix: boolean[][];
  count: number;
}

export function getQRMatrix(text: string, errorCorrectionLevel: 'L' | 'M' | 'Q' | 'H' = 'M'): QRMatrix {
  try {
    // We use the underlying API of qrcode to get the bit matrix
    const qrData = QRCode.create(text || ' ', { errorCorrectionLevel });
    const count = qrData.modules.size;
    const matrix: boolean[][] = [];

    const data = qrData.modules.data;
    for (let r = 0; r < count; r++) {
      const row: boolean[] = [];
      for (let c = 0; c < count; c++) {
        row.push(data[r * count + c] === 1);
      }
      matrix.push(row);
    }

    return { matrix, count };
  } catch (error) {
    console.error('Error generating QR matrix', error);
    return { matrix: [], count: 0 };
  }
}

export function isFinderPattern(r: number, c: number, count: number): boolean {
  const positions = [
    [0, 0],
    [0, count - 7],
    [count - 7, 0],
  ];
  for (const [pr, pc] of positions) {
    if (r >= pr && r < pr + 7 && c >= pc && c < pc + 7) {
      return true;
    }
  }
  return false;
}
