// readPicked.web.js - web version: read the picked file as a base64 string
const toBase64 = (bytes) => {
  let s = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  return btoa(s);
};

export async function readPicked(asset) {
  if (asset.file && asset.file.arrayBuffer) return { base64: toBase64(new Uint8Array(await asset.file.arrayBuffer())) };
  if (asset.base64) return { base64: asset.base64.replace(/^data:[^;]*;base64,/, "") };
  if (asset.uri && asset.uri.startsWith("data:")) return { base64: asset.uri.split(",")[1] };
  const res = await fetch(asset.uri);
  return { base64: toBase64(new Uint8Array(await res.arrayBuffer())) };
}
