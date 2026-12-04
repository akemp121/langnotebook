import { File } from 'expo-file-system';
export async function recordingBlob(uri: string): Promise<Blob> {
  return new Blob([await new File(uri).arrayBuffer()], { type: 'audio/wav' });
}
