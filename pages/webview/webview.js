const DEFAULT_WEB_URL = "https://idea.beibaba.cn/index.html";

Page({
  data: {
    url: DEFAULT_WEB_URL,
    failed: false
  },

  onLoad(options = {}) {
    const app = getApp();
    const fallback = app.globalData.webVersionUrl || DEFAULT_WEB_URL;
    let url = fallback;
    if (options.url) {
      try {
        url = decodeURIComponent(options.url);
      } catch (error) {
        url = fallback;
      }
    }
    this.setData({ url });
  },

  onWebLoad() {
    this.setData({ failed: false });
  },

  onWebError() {
    this.setData({ failed: true });
    wx.showToast({
      title: "网页版加载失败，请检查业务域名",
      icon: "none"
    });
  },

  copyWebUrl() {
    wx.setClipboardData({
      data: this.data.url,
      success: () => wx.showToast({ title: "链接已复制", icon: "none" })
    });
  }
});
