const { loadConfig, saveConfig, clearSession, normalizeId } = require("./config");

const configuredEndpoints = () => {
  const app = getApp();
  const config = loadConfig();
  const endpoints = [
    config.endpoint,
    ...((app.globalData && app.globalData.syncFallbackEndpoints) || [])
  ].map((item) => String(item || "").trim())
    .filter((item) => /^https:\/\//i.test(item));
  return Array.from(new Set(endpoints));
};

const buildUrl = (action, endpointValue = "") => {
  const config = loadConfig();
  const endpoint = String(endpointValue || config.endpoint || "").replace(/\?+$/, "");
  const joiner = endpoint.indexOf("?") >= 0 ? "&" : "?";
  return `${endpoint}${joiner}action=${encodeURIComponent(action)}`;
};

const aiToolsBaseUrl = () => {
  const app = getApp();
  return String((app.globalData && app.globalData.aiToolsEndpoint) || "https://idea.beibaba.cn").replace(/\/+$/, "");
};

const request = (action, data = null, options = {}) => new Promise((resolve, reject) => {
  const config = loadConfig();
  const endpoints = configuredEndpoints();
  const run = (index = 0, lastError = null) => {
    const endpoint = endpoints[index];
    if (!endpoint) {
      reject(lastError || new Error("network_request_failed"));
      return;
    }
    wx.request({
      url: buildUrl(action, endpoint),
      method: data ? "POST" : "GET",
      timeout: options.timeout || 15000,
      data: data || undefined,
      header: {
        "Content-Type": "application/json",
        "X-Sync-Token": config.token,
        "X-Auth-Token": config.authToken,
        "X-Board-User": options.boardId || config.boardId || config.userId
      },
      success: (res) => {
        const body = res.data || {};
        if (res.statusCode >= 200 && res.statusCode < 300 && body.ok !== false) {
          resolve(body);
          return;
        }
        reject(new Error(body.error || `HTTP ${res.statusCode}`));
      },
      fail: (error) => {
        run(index + 1, new Error(error && error.errMsg ? error.errMsg : "network_request_failed"));
      }
    });
  };
  run();
});

const uploadWithRetry = (factory, attempts = 3) => new Promise((resolve, reject) => {
  const run = (attempt) => {
    factory({
      resolve,
      retry: (error) => {
        if (attempt >= attempts) {
          reject(error);
          return;
        }
        setTimeout(() => run(attempt + 1), 420 * attempt);
      },
      reject
    });
  };
  run(1);
});

const uploadFile = (filePath, fileName = "media", options = {}) => new Promise((resolve, reject) => {
  uploadWithRetry(({ resolve, retry, reject }) => {
    const config = loadConfig();
    wx.uploadFile({
      url: buildUrl("upload-media"),
      filePath,
      name: "file",
      formData: {},
      timeout: 120000,
      header: {
        "X-Sync-Token": config.token,
        "X-Auth-Token": config.authToken,
        "X-Board-User": options.boardId || config.boardId || config.userId
      },
      success: (res) => {
        let body = {};
        try {
          body = JSON.parse(res.data || "{}");
        } catch (error) {
          retry(error);
          return;
        }
        if (res.statusCode >= 200 && res.statusCode < 300 && body.ok !== false) {
          resolve({
            ...body,
            fileName: body.fileName || fileName
          });
          return;
        }
        retry(new Error(body.error || `HTTP ${res.statusCode}`));
      },
      fail: (error) => {
        retry(new Error(error && error.errMsg ? error.errMsg : "network_upload_failed"));
      }
    });
  }).then(resolve).catch(reject);
});

const uploadStickerCutout = (filePath, fileName = "sticker") => new Promise((resolve, reject) => {
  uploadWithRetry(({ resolve, retry, reject }) => {
    wx.uploadFile({
      url: `${aiToolsBaseUrl()}/api/remove-bg`,
      filePath,
      name: "file",
      formData: {},
      timeout: 60000,
      success: (res) => {
        let body = {};
        try {
          body = JSON.parse(res.data || "{}");
        } catch (error) {
          retry(error);
          return;
        }
        if (res.statusCode >= 200 && res.statusCode < 300 && body.success !== false && body.ok !== false) {
          resolve({
            ...body,
            fileName: body.fileName || fileName,
            imageUrl: body.absolute_url || body.image_url || body.url || ""
          });
          return;
        }
        retry(new Error(body.message || body.error || `HTTP ${res.statusCode}`));
      },
      fail: (error) => {
        const msg = error && error.errMsg ? error.errMsg : "network_cutout_failed";
        if (/timeout|timed out/i.test(msg)) {
          retry(new Error("network_cutout_failed"));
          return;
        }
        retry(new Error(msg));
      }
    });
  }, 3).then(resolve).catch(reject);
});

const login = async (username, password) => {
  const data = await request("login", { username: normalizeId(username), password });
  const userId = normalizeId(data.user && data.user.username || username);
  saveConfig({
    userId,
    boardId: userId,
    authToken: data.authToken || ""
  });
  return data;
};

const register = async (payload) => {
  const data = await request("register", payload);
  const userId = normalizeId(data.user && data.user.username || payload.username);
  saveConfig({
    userId,
    boardId: userId,
    authToken: data.authToken || ""
  });
  return data;
};

const recover = async (payload) => {
  const data = await request("recover", payload);
  const userId = normalizeId(data.user && data.user.username || payload.username);
  saveConfig({
    userId,
    boardId: userId,
    authToken: data.authToken || ""
  });
  return data;
};

const wechatLogin = async (payload) => {
  const data = await request("wechat-login", payload);
  const userId = normalizeId(data.user && data.user.username || "");
  saveConfig({
    userId,
    boardId: userId,
    authToken: data.authToken || ""
  });
  return data;
};

module.exports = {
  request,
  uploadFile,
  uploadStickerCutout,
  login,
  register,
  recover,
  wechatLogin,
  loadConfig,
  saveConfig,
  clearSession,
  normalizeId
};
