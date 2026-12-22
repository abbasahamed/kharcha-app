const SIDE = 384;

/** Crops the middle square and shrinks it, so the photo can be stored with the rest of the data. */
async function squareJpeg(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIDE;
    canvas
      .getContext('2d')!
      .drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, SIDE, SIDE);
    return canvas.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function pickProfilePhoto(): Promise<string | undefined> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.style.display = 'none';
    document.body.appendChild(input);
    const finish = (v?: string) => {
      input.remove();
      resolve(v);
    };
    input.oncancel = () => finish();
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return finish();
      squareJpeg(file).then(finish, () => {
        window.alert('That photo couldn\u2019t be opened. Try another one.');
        finish();
      });
    };
    input.click();
  });
}

export const readPhoto = (uri: string): Promise<ArrayBuffer> => fetch(uri).then((r) => r.arrayBuffer());

export const storePhoto = (bytes: ArrayBuffer): Promise<string> =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(new Blob([bytes], { type: 'image/jpeg' }));
  });
