export async function recordingBlob(uri: string): Promise<Blob> {
  const response = await fetch(uri);
  if (!response.ok) throw new Error('Recording unavailable');
  return response.blob();
}
