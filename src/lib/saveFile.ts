import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/** Opens the phone's share sheet with a file, to save it or send it somewhere. */
export async function saveFile(name: string, text: string, mimeType: string) {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  f.write(text);
  await Sharing.shareAsync(f.uri, { mimeType, dialogTitle: name });
}
