import { File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

/** A square profile photo from the gallery, or undefined if nothing was picked. */
export async function pickProfilePhoto(): Promise<string | undefined> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
  return r.canceled ? undefined : r.assets[0]?.uri;
}

export const readPhoto = (uri: string): Promise<ArrayBuffer> => new File(uri).arrayBuffer();

/** Saves a photo that came from the account and returns where it is. */
export async function storePhoto(bytes: ArrayBuffer): Promise<string> {
  const f = new File(Paths.document, `profile-${Date.now()}.jpg`);
  f.write(new Uint8Array(bytes));
  return f.uri;
}
