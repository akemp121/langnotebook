import { File } from 'expo-file-system';

export async function readRecordingBytes(uri: string): Promise<ArrayBuffer> {
  return new File(uri).arrayBuffer();
}
