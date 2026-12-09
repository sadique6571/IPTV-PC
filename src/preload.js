// IPTV Desktop — preload. Minimal, explicit bridge; no Node in renderer.
'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  // Dev-only env passthrough (screenshot/autoplay hooks); nothing else.
  env: () => ({ autoplay: process.env.IPTV_AUTOPLAY || '', openQuality: process.env.IPTV_OPEN_QUALITY || '', qualityLevel: process.env.IPTV_QUALITY_LEVEL || '' }),
  loadState: () => ipcRenderer.invoke('state:load'),
  saveState: (state) => ipcRenderer.invoke('state:save', state),
  paths: () => ipcRenderer.invoke('app:paths'),
  bundledChannels: () => ipcRenderer.invoke('channels:bundled'),
  openM3U: () => ipcRenderer.invoke('dialog:openM3U'),
  openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
  mbSearch: (q, known, localOnly = false) => ipcRenderer.invoke('mb:search', q, known, localOnly),
  setMediaHeaders: (h) => ipcRenderer.invoke('media:setHeaders', h),
  mbDetails: (subjectId, hint) => ipcRenderer.invoke('mb:details', subjectId, hint),
  mbPlay: (args) => ipcRenderer.invoke('mb:play', args),
  movieQualities: args => ipcRenderer.invoke('movie:qualities', args),
  saveMovie: (index, title) => ipcRenderer.invoke('movie:save', index, title),
  cancelMovie: () => ipcRenderer.invoke('movie:cancel'),
  onMovieProgress: cb => ipcRenderer.on('movie:progress', (_event, progress) => cb(progress)),
  listDownloads: () => ipcRenderer.invoke('downloads:list'),
  addDownloadedVideo: () => ipcRenderer.invoke('downloads:add'),
  playDownload: id => ipcRenderer.invoke('downloads:play', id),
  revealDownload: id => ipcRenderer.invoke('downloads:reveal', id),
  removeDownload: id => ipcRenderer.invoke('downloads:remove', id),
  mbCaptions: (args) => ipcRenderer.invoke('mb:captions', args),
  mbFeed: (args) => ipcRenderer.invoke('mb:feed', args),
  // YouTube live: resolve the current live video ID at play time.
  resolveYouTubeLive: (url) => ipcRenderer.invoke('yt:resolveLive', url),
  tamashaResolve: (slug) => ipcRenderer.invoke('tamasha:resolve', slug),
  cricketEvents: () => ipcRenderer.invoke('tamasha:events'),
  tamashaChannels: () => ipcRenderer.invoke('tamasha:channels'),
  tamashaFallbacks: () => ipcRenderer.invoke('tamasha:fallbacks'),
  // MPEG-2 live transcode (Geo Super): ffmpeg in the main process.
  startTranscode: (url, movie, position) => ipcRenderer.invoke('transcode:start', url, movie, position),
  stopTranscode: playlistUrl => ipcRenderer.invoke('transcode:stop', playlistUrl),
  transcodeStatus: () => ipcRenderer.invoke('transcode:status'),
  startLiveBuffer: options => ipcRenderer.invoke('live-buffer:start', options),
  stopLiveBuffer: () => ipcRenderer.invoke('live-buffer:stop'),
  liveBufferStatus: () => ipcRenderer.invoke('live-buffer:status'),
  liveBufferPosition: anchor => ipcRenderer.invoke('live-buffer:position', anchor),
  saveRecording: title => ipcRenderer.invoke('live-buffer:export', title),
  // Custom title bar (frameless window): window controls.
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximizeWindow: () => ipcRenderer.invoke('window:maximize-toggle'),
  closeWindow: () => ipcRenderer.invoke('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
  onMaximizeChange: (cb) => ipcRenderer.on('window:maximize-changed', (_e, maximized) => cb(maximized)),
  // In-app installer updates.
  checkUpdate: () => ipcRenderer.invoke('update:check'),
  downloadUpdate: (tag) => ipcRenderer.invoke('update:download', tag),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onUpdateAvailable: (cb) => ipcRenderer.on('update:available', (_e, update) => cb(update)),
  onUpdateProgress: (cb) => ipcRenderer.on('update:progress', (_e, pct) => cb(pct)),
});
