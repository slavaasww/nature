import { PlantData, Language } from "../types";
import { getTranslation } from "./translations";

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};

export const resizeImage = (base64Str: string, maxWidth = 800): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = (maxWidth / width) * height;
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8)); // Compress to JPEG 80%
      } else {
        resolve(base64Str);
      }
    };
  });
};

// Helper to wrap text on canvas
const wrapText = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) => {
  const words = text.split(' ');
  let line = '';
  let currentY = y;

  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + ' ';
    const metrics = ctx.measureText(testLine);
    const testWidth = metrics.width;
    if (testWidth > maxWidth && n > 0) {
      ctx.fillText(line, x, currentY);
      line = words[n] + ' ';
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line, x, currentY);
  return currentY + lineHeight;
};

export const generateShareCard = (base64Image: string, data: PlantData, language: Language = 'ru'): Promise<string> => {
  const t = getTranslation(language);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = base64Image;
    
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const width = img.width;
      const height = img.height;
      
      canvas.width = width;
      canvas.height = height;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(base64Image);
        return;
      }

      // 1. Draw original image
      ctx.drawImage(img, 0, 0, width, height);

      // 2. Draw Gradient Overlay (bottom up)
      const gradientHeight = height * 0.5;
      const gradient = ctx.createLinearGradient(0, height - gradientHeight, 0, height);
      gradient.addColorStop(0, "rgba(0,0,0,0)");
      gradient.addColorStop(0.3, "rgba(0,0,0,0.4)");
      gradient.addColorStop(1, "rgba(0,0,0,0.8)");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, height - gradientHeight, width, gradientHeight);

      // 3. Draw White Card Background (Simulating the UI)
      const cardHeight = height * 0.35; // Takes up bottom 35%
      const cardY = height - cardHeight;
      const cornerRadius = 40;

      ctx.beginPath();
      ctx.moveTo(0, cardY + cornerRadius);
      ctx.quadraticCurveTo(0, cardY, cornerRadius, cardY);
      ctx.lineTo(width - cornerRadius, cardY);
      ctx.quadraticCurveTo(width, cardY, width, cardY + cornerRadius);
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();

      // 4. Draw Text
      const padding = width * 0.08;
      let textCursorY = cardY + (width * 0.12); // Initial top padding inside card

      // Common Name
      const titleSize = width * 0.08; // Responsive font size
      ctx.font = `bold ${titleSize}px Inter, sans-serif`;
      ctx.fillStyle = "#0f172a"; // Slate-900
      ctx.fillText(data.commonName, padding, textCursorY);
      
      textCursorY += titleSize * 1.2;

      // Scientific Name
      const subtitleSize = width * 0.045;
      ctx.font = `italic ${subtitleSize}px Inter, sans-serif`;
      ctx.fillStyle = "#64748b"; // Slate-500
      ctx.fillText(data.scientificName, padding, textCursorY);

      textCursorY += subtitleSize * 2;

      // Description (Wrapped)
      const descSize = width * 0.04;
      ctx.font = `${descSize}px Inter, sans-serif`;
      ctx.fillStyle = "#334155"; // Slate-700
      
      // Limit description length for the card to avoid overflow
      const cleanDesc = data.description.length > 150 
        ? data.description.substring(0, 150) + "..." 
        : data.description;

      wrapText(ctx, cleanDesc, padding, textCursorY, width - (padding * 2), descSize * 1.5);

      // 5. Add "Botaniscan" branding watermark
      ctx.font = `500 ${width * 0.03}px Inter, sans-serif`;
      ctx.fillStyle = "#94a3b8"; // Slate-400
      ctx.textAlign = "center";
      ctx.fillText(t.watermark, width / 2, height - (width * 0.05));

      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };

    img.onerror = () => resolve(base64Image); // Fallback
  });
};