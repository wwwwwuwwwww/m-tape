export async function extractAccentColor(imageUrl: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 24;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size).data;

        let bestR = 255;
        let bestG = 94;
        let bestB = 26;
        let bestScore = -1;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a < 200) continue;
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          // Prefer vibrant mid-brightness hues for dark obsidian contrast
          const score = sat * 1.6 - Math.abs(lum - 0.55) * 0.9;
          if (score > bestScore && sat > 0.18) {
            bestScore = score;
            bestR = r;
            bestG = g;
            bestB = b;
          }
        }

        if (bestScore < 0.05) {
          resolve(null);
          return;
        }

        // Lift brightness gently if too dark
        const lum = (0.299 * bestR + 0.587 * bestG + 0.114 * bestB) / 255;
        if (lum < 0.42) {
          const boost = 0.42 / Math.max(0.08, lum);
          bestR = Math.min(255, Math.round(bestR * boost));
          bestG = Math.min(255, Math.round(bestG * boost));
          bestB = Math.min(255, Math.round(bestB * boost));
        }
        resolve(`rgb(${bestR}, ${bestG}, ${bestB})`);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imageUrl;
  });
}
