export async function readRecordingBytes(uri: string): Promise<ArrayBuffer> {
  // Only the local Blob URL created by capture; no server upload.
  if (!uri.startsWith('blob:')) throw new Error('Expected a local recording Blob');
  return (await fetch(uri)).arrayBuffer();
}
