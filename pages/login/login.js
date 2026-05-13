const api = require("../../utils/api");

const MODE_TEXT = {
  login: "登录",
  register: "注册",
  recover: "找回",
  wechat: "微信登录"
};

const errorText = (message, mode = "login") => {
  const raw = String(message || "");
  const map = {
    invalid_username: "账号只能使用字母、数字、下划线或短横线。",
    password_too_short: "密码至少需要 4 位。",
    user_exists: "这个账号已经被注册了。",
    invalid_credentials: "账号或密码不正确。",
    invalid_login: "账号或密码不正确。",
    recovery_answer_required: "请填写找回答案。",
    recovery_answer_too_long: "找回答案太长了。",
    recovery_failed: "账号或找回答案不正确。",
    captcha_required: "请填写验证码答案。",
    captcha_invalid: "验证码不正确，请重新填写。",
    captcha_expired: "验证码过期了，请刷新后再试。",
    wechat_config_missing: "微信快捷登录缺少 AppSecret 配置。AppID 已有，还需要在服务器配置 AppSecret。",
    wechat_code_required: "没有拿到微信登录凭证，请重试。",
    wechat_code_exchange_failed: "微信身份校验失败，请稍后重试。"
  };
  const action = MODE_TEXT[mode] || "登录";
  if (/request:fail|ERR_CONNECTION_REFUSED|network_request_failed|timeout/i.test(raw)) {
    const detail = raw ? ` 错误详情：${raw.slice(0, 96)}` : "";
    return `${action}失败：真机暂时连不上接口。请确认当前 AppID 的 request 合法域名是 https://idea.beibaba.cn。${detail}`;
  }
  return `${action}失败：${map[raw] || raw || "请稍后再试"}`;
};

const wxLoginCode = () => new Promise((resolve, reject) => {
  wx.login({
    success: (res) => {
      if (res.code) {
        resolve(res.code);
        return;
      }
      reject(new Error("wechat_code_required"));
    },
    fail: reject
  });
});

const wxUserProfile = () => new Promise((resolve) => {
  if (!wx.getUserProfile) {
    resolve({});
    return;
  }
  wx.getUserProfile({
    desc: "用于生成你的灵感墙账号头像和昵称",
    success: (res) => resolve(res.userInfo || {}),
    fail: () => resolve({})
  });
});

Page({
  data: {
    mode: "login",
    username: "",
    password: "",
    recoveryAnswer: "",
    captchaAnswer: "",
    captcha: {},
    notice: "",
    loading: false,
    wechatLoading: false
  },

  onLoad() {
    const config = api.loadConfig();
    if (config.userId && config.authToken) {
      wx.reLaunch({ url: "/pages/board/board" });
      return;
    }
    this.setData({ username: config.userId || "" });
  },

  setLogin() {
    this.setData({ mode: "login", notice: "" });
  },

  setRegister() {
    this.setData({ mode: "register", notice: "" });
    this.loadCaptcha();
  },

  setRecover() {
    this.setData({ mode: "recover", notice: "" });
    this.loadCaptcha();
  },

  onUsername(event) {
    this.setData({ username: event.detail.value });
  },

  onPassword(event) {
    this.setData({ password: event.detail.value });
  },

  onRecovery(event) {
    this.setData({ recoveryAnswer: event.detail.value });
  },

  onCaptcha(event) {
    this.setData({ captchaAnswer: event.detail.value });
  },

  async loadCaptcha() {
    this.setData({ notice: "正在加载验证码..." });
    try {
      const data = await api.request("captcha");
      this.setData({ captcha: data.captcha || {}, captchaAnswer: "", notice: "" });
    } catch (error) {
      this.setData({ notice: errorText(error.message || error, this.data.mode) });
    }
  },

  goBrowse() {
    wx.reLaunch({ url: "/pages/board/board?guest=1" });
  },

  validateForm(username, password) {
    if (!username) return "请输入账号 ID。";
    if (password.length < 4) return "密码至少需要 4 位。";
    if (this.data.mode === "login") return "";
    if (!String(this.data.recoveryAnswer || "").trim()) return "请填写找回答案。";
    if (!this.data.captcha.id) return "请先刷新验证码。";
    if (!String(this.data.captchaAnswer || "").trim()) return "请填写验证码答案。";
    return "";
  },

  async submit() {
    const username = api.normalizeId(this.data.username);
    const password = this.data.password;
    const formError = this.validateForm(username, password);
    if (formError) {
      this.setData({ notice: formError });
      return;
    }

    const mode = this.data.mode;
    this.setData({
      loading: true,
      notice: mode === "register" ? "正在注册..." : mode === "recover" ? "正在找回..." : "正在登录..."
    });

    try {
      if (mode === "register") {
        await api.register({
          username,
          password,
          recoveryAnswer: String(this.data.recoveryAnswer || "").trim(),
          recovery: String(this.data.recoveryAnswer || "").trim(),
          captchaId: this.data.captcha.id || "",
          captchaAnswer: String(this.data.captchaAnswer || "").trim()
        });
      } else if (mode === "recover") {
        await api.recover({
          username,
          newPassword: password,
          password,
          recoveryAnswer: String(this.data.recoveryAnswer || "").trim(),
          recovery: String(this.data.recoveryAnswer || "").trim(),
          captchaId: this.data.captcha.id || "",
          captchaAnswer: String(this.data.captchaAnswer || "").trim()
        });
      } else {
        await api.login(username, password);
      }
      wx.reLaunch({ url: "/pages/board/board" });
    } catch (error) {
      this.setData({ notice: errorText(error.message, mode) });
      if (mode !== "login") this.loadCaptcha();
    } finally {
      this.setData({ loading: false });
    }
  },

  async loginWithWechat() {
    this.setData({ wechatLoading: true, notice: "正在唤起微信登录..." });
    try {
      const [code, profile] = await Promise.all([wxLoginCode(), wxUserProfile()]);
      await api.wechatLogin({
        code,
        nickName: profile.nickName || "",
        avatarUrl: profile.avatarUrl || ""
      });
      wx.reLaunch({ url: "/pages/board/board" });
    } catch (error) {
      this.setData({ notice: errorText(error.message || error, "wechat") });
    } finally {
      this.setData({ wechatLoading: false });
    }
  }
});
