// readPicked.native.js - phone version (Android / iOS): read the picked file as a base64 string
import { File } from "expo-file-system";

export async function readPicked(asset) {
  return { base64: await new File(asset.uri).base64() };
}
