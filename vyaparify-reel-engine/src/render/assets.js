'use strict';

const fsp = require('node:fs/promises');
const path = require('node:path');
const net = require('node:net');
const {PermanentError, TransientError} = require('../errors');

const LIMITS = {
  imageBytes: 25 * 1024 * 1024,
  videoBytes: 200 * 1024 * 1024,
  audioBytes: 30 * 1024 * 1024,
  fetchTimeoutMs: 60000,
};

const EXTENSIONS = {
  logo: ['.png', '.jpg', '.jpeg', '.webp', '.svg'],
  // Kept as delivered: converting to JPEG would lose transparency.
  cutout: ['.png', '.webp'],
  audio: ['.mp3', '.m4a', '.aac', '.wav', '.ogg'],
};

// Returns true for hosts a merchant should not be able to make the render
// server call: loopback, link-local, private ranges and metadata endpoints.
function isPrivateHost(hostname) {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (net.isIP(h)) {
    if (h === '::1' || h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80')) return true;
    const parts = h.split('.').map(Number);
    if (parts.length !== 4) return false;
    const [a, b] = parts;
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
  }
  return false;
}

// Resolves a source string to {type: 'remote', url} or {type: 'local', path}.
function resolveSource(src, security) {
  if (/^https?:\/\//i.test(src)) {
    const url = new URL(src);
    if (!security.allowPrivateAssetUrls && isPrivateHost(url.hostname)) {
      throw new PermanentError(`Asset host is not allowed: ${url.hostname}`, 'ASSET_HOST_BLOCKED');
    }
    return {type: 'remote', url};
  }
  if (!security.allowLocalAssetPaths) {
    throw new PermanentError('Local asset paths are disabled; use an https:// URL', 'ASSET_LOCAL_DISABLED');
  }
  return {type: 'local', path: path.resolve(src)};
}

function extensionOf(src) {
  const pathname = /^https?:\/\//i.test(src) ? new URL(src).pathname : src;
  return path.extname(pathname).toLowerCase();
}

class AssetPipeline {
  constructor({ffmpeg, security, fetchImpl = fetch, limits = LIMITS, logger = null}) {
    this.ffmpeg = ffmpeg;
    this.security = security;
    this.fetchImpl = fetchImpl;
    this.limits = limits;
    this.logger = logger;
  }

  // Materialises every asset of a job into workDir/assets and returns render
  // props whose URLs point at the internal /_render route.
  async prepare({inputProps, workDir, jobId, renderToken, renderAssetBaseUrl}) {
    const dir = path.join(workDir, 'assets');
    await fsp.mkdir(dir, {recursive: true});
    const props = structuredClone(inputProps);
    const urlFor = (file) => `${renderAssetBaseUrl}/_render/${jobId}/${renderToken}/${file}`;

    if (props.brand.logoUrl) {
      const file = await this.materialise(props.brand.logoUrl, dir, 'logo', 'logo');
      props.brand.logoUrl = urlFor(file);
    }

    for (let i = 0; i < props.media.images.length; i += 1) {
      const file = await this.materialise(props.media.images[i].url, dir, `img-${i}`, 'image');
      props.media.images[i].url = urlFor(file);
    }

    if (props.media.cutout) {
      const file = await this.materialise(props.media.cutout.url, dir, 'cutout', 'cutout');
      props.media.cutout.url = urlFor(file);
    }

    for (let i = 0; i < props.media.videos.length; i += 1) {
      const file = await this.materialise(props.media.videos[i].url, dir, `vid-${i}`, 'video');
      props.media.videos[i].url = urlFor(file);
    }

    for (let i = 0; i < (props.collection || []).length; i += 1) {
      const file = await this.materialise(props.collection[i].imageUrl, dir, 'collection-' + i, 'image');
      props.collection[i].imageUrl = urlFor(file);
    }
    if (props.music) {
      const file = await this.materialise(props.music.url, dir, 'music', 'audio');
      props.music.url = urlFor(file);
    }
    if (props.voiceOver) {
      const file = await this.materialise(props.voiceOver.url, dir, 'voice', 'audio');
      props.voiceOver.url = urlFor(file);
    }

    return {inputProps: props, assetsDir: dir};
  }

  // Fetches or copies one source and normalises it. Images are downscaled,
  // clips are transcoded to 1080x1920 H.264, and logos and audio keep their
  // format after an extension check. Returns the file name inside dir.
  async materialise(src, dir, stem, kind) {
    const source = resolveSource(src, this.security);
    const raw = path.join(dir, `${stem}.raw`);
    await this._acquire(source, raw, kind);

    try {
      if (kind === 'image') {
        const out = `${stem}.jpg`;
        await this.ffmpeg.image(raw, path.join(dir, out));
        return out;
      }
      if (kind === 'video') {
        const out = `${stem}.mp4`;
        await this.ffmpeg.video(raw, path.join(dir, out));
        return out;
      }
      const ext = extensionOf(src);
      const allowed = EXTENSIONS[kind] || EXTENSIONS.audio;
      if (!allowed.includes(ext)) {
        throw new PermanentError(`Unsupported ${kind} format "${ext || 'none'}"; allowed: ${allowed.join(', ')}`, 'ASSET_FORMAT_UNSUPPORTED');
      }
      const out = `${stem}${ext}`;
      await fsp.rename(raw, path.join(dir, out));
      return out;
    } finally {
      await fsp.rm(raw, {force: true});
    }
  }

  async _acquire(source, dest, kind) {
    const maxBytes = kind === 'video' ? this.limits.videoBytes : ['image', 'logo', 'cutout'].includes(kind) ? this.limits.imageBytes : this.limits.audioBytes;

    if (source.type === 'local') {
      const stat = await fsp.stat(source.path).catch(() => null);
      if (!stat || !stat.isFile()) throw new PermanentError(`Local asset not found: ${source.path}`, 'ASSET_NOT_FOUND');
      if (stat.size > maxBytes) throw new PermanentError('Local asset exceeds size limit', 'ASSET_TOO_LARGE');
      await fsp.copyFile(source.path, dest);
      return;
    }

    let res;
    try {
      res = await this.fetchImpl(source.url, {redirect: 'follow', signal: AbortSignal.timeout(this.limits.fetchTimeoutMs)});
    } catch (err) {
      throw new TransientError(`Asset download failed: ${err.message}`, 'ASSET_DOWNLOAD_FAILED');
    }
    if (res.status >= 500 || res.status === 429) {
      throw new TransientError(`Asset host returned ${res.status}`, 'ASSET_DOWNLOAD_FAILED');
    }
    if (!res.ok) {
      throw new PermanentError(`Asset host returned ${res.status}`, 'ASSET_FETCH_FAILED');
    }
    const declared = Number(res.headers.get('content-length') || 0);
    if (declared > maxBytes) throw new PermanentError('Remote asset exceeds size limit', 'ASSET_TOO_LARGE');
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > maxBytes) throw new PermanentError('Remote asset exceeds size limit', 'ASSET_TOO_LARGE');
    if (buf.length === 0) throw new PermanentError('Remote asset is empty', 'ASSET_EMPTY');
    await fsp.writeFile(dest, buf);
  }
}

module.exports = {AssetPipeline, isPrivateHost, resolveSource, LIMITS};
