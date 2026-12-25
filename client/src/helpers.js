export function formatDate(value, lang) {
  return new Date(value).toLocaleDateString(lang === 'te' ? 'te-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMoney(amount) {
  return '₹' + Number(amount).toLocaleString('en-IN');
}

// Was the AI text used as it is, or did the officer change it?
export function getAiUsed(aiText, finalText) {
  if (!aiText) return 'no';
  return aiText.trim() === finalText.trim() ? 'same' : 'edited';
}

// Makes the photo small, so it uploads quickly on slow village internet
export async function makeSmallPhoto(file) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.7);
}
