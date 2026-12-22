/** iPhones get the share sheet (Save to Files, Numbers, Mail); computers download the file. */
export async function saveFile(name: string, text: string, mimeType: string) {
  const file = new File([text], name, { type: mimeType });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
