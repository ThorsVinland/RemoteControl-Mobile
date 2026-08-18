export const getContrastColor = (hex: string) => {
  if (!hex) return '#FFFFFF';
  // Remove hash if present
  hex = hex.replace('#', '');
  
  // Handle 3-digit hex
  if (hex.length === 3) {
    hex = hex.split('').map(char => char + char).join('');
  }
  
  if (hex.length !== 6) return '#FFFFFF';
  
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  
  // Calculate relative luminance
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  
  // If the background is light, return dark text, else white text
  return luma > 160 ? '#101113' : '#FFFFFF';
};
