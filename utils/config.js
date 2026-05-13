const app = getApp();

const STORAGE_KEY = "idea-wall-sync-config";

const normalizeId = (value) => String(value || "")
  .trim()
  .toLowerCase()
  .replace(/[^a-z0-9_-]+/g, "-")
  .replace(/^[-_]+|[-_]+$/g, "")
  .slice(0, 96);

const defaultConfig = () => ({
  endpoint: app.globalData.syncEndpoint,
  token: app.globalData.syncToken,
  userId: "",
  authToken: "",
  boardId: ""
});

const normalizeEndpoint = (value) => {
  const fallback = app.globalData.syncEndpoint;
  const endpoint = String(value || "").trim();
  if (!endpoint) return fallback;
  if (/^(https?:\/\/)?(localhost|127\.0\.0\.1|0\.0\.0\.0)([:/]|$)/i.test(endpoint)) return fallback;
  if (/^https?:\/\/(192\.168\.|10\.|172\.(1[6-9]|2\d|3[0-1])\.)/i.test(endpoint)) return fallback;
  if (/gotoftp1\.com|gotoip1\.com|sync_server|:8040|:3000|:5173/i.test(endpoint)) return fallback;
  return endpoint;
};

const loadConfig = () => {
  const saved = wx.getStorageSync(STORAGE_KEY) || {};
  const next = {
    ...defaultConfig(),
    ...saved,
    endpoint: app.globalData.syncEndpoint,
    userId: normalizeId(saved.userId || ""),
    boardId: normalizeId(saved.boardId || saved.userId || ""),
    authToken: String(saved.authToken || "")
  };
  return next;
};

const saveConfig = (patch) => {
  const next = {
    ...loadConfig(),
    ...patch
  };
  next.endpoint = app.globalData.syncEndpoint;
  next.userId = normalizeId(next.userId);
  next.boardId = normalizeId(next.boardId || next.userId);
  wx.setStorageSync(STORAGE_KEY, next);
  return next;
};

const clearSession = () => {
  const next = {
    ...loadConfig(),
    userId: "",
    authToken: "",
    boardId: ""
  };
  wx.setStorageSync(STORAGE_KEY, next);
  return next;
};

module.exports = {
  STORAGE_KEY,
  normalizeId,
  loadConfig,
  saveConfig,
  clearSession
};
