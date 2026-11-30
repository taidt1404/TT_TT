export interface MediaStorageAdapter {
  uploadImage(file: File, pathPrefix: string): Promise<{ storagePath: string }>;
  getSignedUrls(paths: string[], expiresInSeconds?: number): Promise<Record<string, string>>;
  deleteMedia(paths: string[]): Promise<void>;
}
