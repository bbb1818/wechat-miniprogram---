const { loadConfig, saveConfig } = require("./config");
const api = require("./api");

const ANALYSIS_TIMEOUT_MS = 30000;
const CUTOUT_TIMEOUT_MS = 60000;
const SPEECH_TIMEOUT_MS = 45000;

const QUICK_TAG_PROMPT = [
  "Analyze this image and return JSON only.",
  'Return exactly this JSON shape: {"tags":["..."]}.',
  "All tags must be written in Simplified Chinese only.",
  "Give 2 to 5 short tags.",
  "If it is a design image, tags should describe design style, layout feeling, typography feeling, color mood, or texture.",
  "If it is not a design image, tags should describe the subject, visual characteristics, atmosphere, material, or mood.",
  "Each tag should be concise and visual."
].join(" ");

const DETAIL_ANALYSIS_PROMPT = [
  "Analyze this image and return JSON only.",
  "Do not use markdown. Do not add any explanation outside JSON.",
  "Reverse engineer this image into prompt fragments that can be reused for image generation or design direction.",
  'Return exactly this JSON shape: {"kind":"...","subject":"...","typography":"...","layout":"...","color":"...","style":"...","tags":["..."]}.',
  'Rules: "kind" must be either "设计图" or "非设计图".',
  "All fields must be written in Simplified Chinese.",
  "Write each field as concise prompt fragments, separated by Chinese commas, not full sentences.",
  'The "subject" field should describe the main subject prompt.',
  'The "typography" field should describe font prompt, text feeling, or write "无明显文字".',
  'The "layout" field should describe composition, framing, layout, angle, or write "无明显排版".',
  'The "color" field should describe palette, lighting, contrast, atmosphere, and color prompt.',
  'The "style" field should describe style, material, texture, rendering, era, and aesthetic prompt.',
  "Tags must be pure Chinese short labels, 2 to 6 items, concise and visual."
].join(" ");

const PET_CHAT_SYSTEM_PROMPT = [
  "You are 呆呆猪, a warm tiny desktop pet living in a Chinese inspiration wall mini program.",
  "Reply in Simplified Chinese only.",
  "Keep replies short, soft, playful, and emotionally supportive.",
  "Use the user's mood, status, anniversaries, and visible image tags as context when helpful.",
  "Do not mention that you are an AI model."
].join(" ");

const AI_PROVIDER_PRESETS = [
  {
    id: "siliconflow",
    label: "硅基流动",
    endpoint: "https://api.siliconflow.cn/v1/chat/completions",
    model: "Qwen/Qwen2.5-VL-7B-Instruct",
    models: {
      vision: "Qwen/Qwen2.5-VL-7B-Instruct",
      chat: "Qwen/Qwen2.5-7B-Instruct",
      transcribe: "",
      speech: ""
    }
  },
  {
    id: "dashscope-qwen-vl",
    label: "阿里百炼",
    endpoint: "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
    model: "qwen-vl-plus",
    models: {
      vision: "qwen-vl-plus",
      chat: "qwen-plus",
      transcribe: "paraformer-v2",
      speech: "qwen3-tts-vd-2026-01-26"
    }
  },
  {
    id: "qianfan-qwen25-vl",
    label: "百度千帆",
    endpoint: "https://qianfan.baidubce.com/v2/chat/completions",
    model: "qwen2.5-vl-7b-instruct",
    models: {
      vision: "qwen2.5-vl-7b-instruct",
      chat: "ernie-4.0-turbo-8k",
      transcribe: "",
      speech: ""
    }
  },
  {
    id: "hunyuan-vision",
    label: "腾讯混元",
    endpoint: "https://api.hunyuan.cloud.tencent.com/v1/chat/completions",
    model: "hunyuan-vision",
    models: {
      vision: "hunyuan-vision",
      chat: "hunyuan-turbo",
      transcribe: "",
      speech: ""
    }
  },
  {
    id: "kimi-vision",
    label: "Kimi",
    endpoint: "https://api.moonshot.cn/v1/chat/completions",
    model: "moonshot-v1-8k-vision-preview",
    models: {
      vision: "moonshot-v1-8k-vision-preview",
      chat: "moonshot-v1-8k",
      transcribe: "",
      speech: ""
    }
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    model: "openai/gpt-4o",
    models: {
      vision: "openai/gpt-4o",
      chat: "openai/gpt-4o-mini",
      transcribe: "",
      speech: ""
    }
  },
  {
    id: "openai",
    label: "OpenAI",
    endpoint: "https://api.openai.com/v1/chat/completions",
    model: "gpt-4o",
    models: {
      vision: "gpt-4o",
      chat: "gpt-4o-mini",
      transcribe: "gpt-4o-mini-transcribe",
      speech: "gpt-4o-mini-tts"
    }
  }
];
const CUTOUT_PROVIDER_PRESETS = [
  {
    id: "removebg",
    label: "remove.bg 抠图",
    endpoint: "https://api.remove.bg/v1.0/removebg",
    keyHeader: "X-Api-Key",
    fileField: "image_file",
    formData: { size: "auto", format: "png" }
  },
  {
    id: "clipdrop",
    label: "Clipdrop 抠图",
    endpoint: "https://clipdrop-api.co/remove-background/v1",
    keyHeader: "x-api-key",
    fileField: "image_file",
    formData: {}
  },
  {
    id: "photoroom",
    label: "PhotoRoom 抠图",
    endpoint: "https://sdk.photoroom.com/v1/segment",
    keyHeader: "x-api-key",
    fileField: "image_file",
    formData: { format: "png" }
  }
];

const DEFAULT_PROVIDER_ID = "siliconflow";
const DEFAULT_CUTOUT_PROVIDER_ID = "removebg";
const EMPTY_ANALYSIS = {
  kind: "",
  subject: "",
  typography: "",
  layout: "",
  color: "",
  style: "",
  tags: []
};

const LEGACY_PROVIDER_MAP = {
  qwen: "dashscope-qwen-vl",
  zhipu: "dashscope-qwen-vl",
  doubao: "siliconflow",
  moonshot: "kimi-vision"
};

const decodeEscapedText = (value) => String(value || "")
  .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
  .replace(/\s+/g, " ")
  .trim();

const cleanText = (value, max = 80) => decodeEscapedText(value).slice(0, max);

const normalizeTagText = (value) => cleanText(value, 12);

const isWechatLocalPath = (value) => {
  const text = String(value || "").trim();
  return /^wxfile:\/\//i.test(text)
    || /^http:\/\/tmp\//i.test(text)
    || /^https:\/\/tmp\//i.test(text)
    || /^http:\/\/usr\//i.test(text)
    || /^https:\/\/usr\//i.test(text)
    || (!/^https?:\/\//i.test(text) && !/^data:/i.test(text));
};

const inferMimeFromPath = (filePath) => {
  const lower = String(filePath || "").toLowerCase();
  if (/\.(png)(\?|#|$)/i.test(lower)) return "image/png";
  if (/\.(webp)(\?|#|$)/i.test(lower)) return "image/webp";
  if (/\.(gif)(\?|#|$)/i.test(lower)) return "image/gif";
  if (/\.(heic|heif)(\?|#|$)/i.test(lower)) return "image/heic";
  return "image/jpeg";
};

const readLocalImageAsDataUrl = (filePath) => new Promise((resolve, reject) => {
  wx.getFileSystemManager().readFile({
    filePath,
    encoding: "base64",
    success: (res) => resolve(`data:${inferMimeFromPath(filePath)};base64,${res.data}`),
    fail: reject
  });
});

const resolveVisionImageUrl = async (imageSource) => {
  const source = String(imageSource || "").trim();
  if (!source) return "";
  if (/^data:/i.test(source)) return source;
  if (isWechatLocalPath(source)) return readLocalImageAsDataUrl(source);
  return source;
};

const normalizeTagList = (input) => {
  const source = Array.isArray(input)
    ? input
    : String(input || "").split(/[，,、。；;\s/\n]+/g);
  return Array.from(new Set(source.map(normalizeTagText).filter(Boolean))).slice(0, 8);
};

const normalizeAnalysisText = (value) => cleanText(value, 120);

const providerIndexOf = (id) => {
  const normalizedId = LEGACY_PROVIDER_MAP[id] || id || DEFAULT_PROVIDER_ID;
  const index = AI_PROVIDER_PRESETS.findIndex((provider) => provider.id === normalizedId);
  return index >= 0 ? index : 0;
};

const providerById = (id) => AI_PROVIDER_PRESETS[providerIndexOf(id)] || AI_PROVIDER_PRESETS[0];

const providerModel = (providerOrId, task = "vision") => {
  const provider = typeof providerOrId === "string" ? providerById(providerOrId) : (providerOrId || AI_PROVIDER_PRESETS[0]);
  return String((provider.models && provider.models[task]) || provider.model || "").trim();
};

const cutoutProviderIndexOf = (id) => {
  const normalizedId = id || DEFAULT_CUTOUT_PROVIDER_ID;
  const index = CUTOUT_PROVIDER_PRESETS.findIndex((provider) => provider.id === normalizedId);
  return index >= 0 ? index : 0;
};

const cutoutProviderById = (id) => CUTOUT_PROVIDER_PRESETS[cutoutProviderIndexOf(id)] || CUTOUT_PROVIDER_PRESETS[0];

const matchProviderByEndpoint = (endpoint) => {
  const cleanEndpoint = String(endpoint || "").trim();
  return AI_PROVIDER_PRESETS.find((provider) => provider.endpoint === cleanEndpoint) || null;
};

const loadAiConfig = () => {
  const config = loadConfig();
  const matched = matchProviderByEndpoint(config.aiEndpoint);
  const provider = providerById(config.aiProvider || (matched && matched.id) || DEFAULT_PROVIDER_ID);
  const visionModel = providerModel(provider, "vision");
  const chatModel = providerModel(provider, "chat");
  const transcribeModel = providerModel(provider, "transcribe");
  const speechModel = providerModel(provider, "speech");
  return {
    providerId: provider.id,
    providerIndex: providerIndexOf(provider.id),
    providerLabel: provider.label,
    endpoint: String(config.aiEndpoint || provider.endpoint).trim(),
    model: visionModel,
    visionModel,
    chatModel,
    transcribeModel,
    speechModel,
    apiKey: String(config.aiApiKey || "").trim()
  };
};

const loadStickerCutoutConfig = () => {
  const config = loadConfig();
  const provider = cutoutProviderById(config.stickerCutoutProvider || DEFAULT_CUTOUT_PROVIDER_ID);
  return {
    providerId: provider.id,
    providerIndex: cutoutProviderIndexOf(provider.id),
    providerLabel: provider.label,
    endpoint: String(config.stickerCutoutEndpoint || provider.endpoint).trim(),
    apiKey: String(config.stickerCutoutApiKey || "").trim(),
    keyHeader: provider.keyHeader,
    fileField: provider.fileField || "image_file",
    formData: provider.formData || {}
  };
};

const saveAiConfig = (patch = {}) => {
  const provider = providerById(patch.providerId || AI_PROVIDER_PRESETS[Number(patch.providerIndex || 0)]?.id);
  const saved = {
    aiProvider: provider.id,
    aiEndpoint: provider.endpoint,
    aiModel: providerModel(provider, "vision"),
    aiApiKey: String(patch.apiKey || "").trim()
  };
  return saveConfig(saved);
};

const isAiReady = (config = loadAiConfig()) => Boolean(config.apiKey && config.endpoint && (config.visionModel || config.model));

const isStickerCutoutReady = (config = loadStickerCutoutConfig()) => Boolean(config.apiKey && config.endpoint);

const buildVisionPayload = (model, promptText, imageUrl, maxTokens) => ({
  model,
  temperature: 0.2,
  max_tokens: maxTokens,
  stream: false,
  messages: [{
    role: "user",
    content: [
      { type: "text", text: promptText },
      { type: "image_url", image_url: { url: imageUrl } }
    ]
  }]
});

const buildPetChatPayload = (model, userText, contextText = "") => ({
  model,
  temperature: 0.7,
  max_tokens: 180,
  stream: false,
  messages: [
    { role: "system", content: PET_CHAT_SYSTEM_PROMPT },
    {
      role: "user",
      content: [
        contextText ? `今天的画布上下文：${contextText}` : "今天的画布上下文：暂无特别记录。",
        `用户想对你说：${String(userText || "").trim()}`
      ].join("\n")
    }
  ]
});

const extractAiText = (content) => {
  if (Array.isArray(content)) {
    return content.map((item) => {
      if (typeof item === "string") return item;
      if (typeof item?.text === "string") return item.text;
      if (typeof item?.content === "string") return item.content;
      if (typeof item?.output_text === "string") return item.output_text;
      return "";
    }).join("\n").trim();
  }
  if (typeof content === "object" && content) {
    return extractAiText(content.text || content.content || content.output_text || "");
  }
  return String(content || "").trim();
};

const extractAiResponseContent = (data) => extractAiText(
  data?.choices?.[0]?.message?.content
    || data?.choices?.[0]?.message?.text
    || data?.choices?.[0]?.text
    || data?.output_text
    || data?.output?.text
    || data?.output
    || data?.result
    || ""
);

const parseJsonFromText = (content) => {
  const clean = extractAiText(content).replace(/```json|```/gi, "").trim();
  if (!clean) return null;
  const jsonStart = clean.indexOf("{");
  const jsonEnd = clean.lastIndexOf("}");
  const jsonText = jsonStart >= 0 && jsonEnd > jsonStart ? clean.slice(jsonStart, jsonEnd + 1) : clean;
  return JSON.parse(jsonText);
};

const parseQuickTags = (content) => {
  const clean = extractAiText(content).replace(/```json|```/gi, "").trim();
  if (!clean) return [];
  try {
    const parsed = parseJsonFromText(clean);
    return normalizeTagList(parsed.tags || parsed.tag || parsed.labels || parsed.keywords || []);
  } catch (error) {
    return normalizeTagList(clean);
  }
};

const parseDetailAnalysis = (content) => {
  try {
    const parsed = parseJsonFromText(content) || {};
    return {
      kind: normalizeAnalysisText(parsed.kind),
      subject: normalizeAnalysisText(parsed.subject),
      typography: normalizeAnalysisText(parsed.typography),
      layout: normalizeAnalysisText(parsed.layout),
      color: normalizeAnalysisText(parsed.color),
      style: normalizeAnalysisText(parsed.style),
      tags: normalizeTagList(parsed.tags || parsed.labels || parsed.keywords || [])
    };
  } catch (error) {
    return {
      ...EMPTY_ANALYSIS,
      subject: normalizeAnalysisText(extractAiText(content).split("\n")[0])
    };
  }
};

const summarizeAiError = (error) => {
  const text = String(error?.message || error || "").trim();
  if (!text) return "未知错误";
  if (/readFile|no such file|permission|file not found/i.test(text)) return "本地图片读取失败，请重新上传后再试";
  if (/request:fail|fail|network|timeout|abort/i.test(text)) {
    return "接口请求失败，可能是网络、合法域名或接口地址问题";
  }
  if (/401|unauthorized|invalid api key/i.test(text)) return "API Key 无效或没有权限";
  if (/403|forbidden/i.test(text)) return "当前账号没有访问这个接口的权限";
  if (/404|not found/i.test(text)) return "接口地址不对，或当前厂商不支持这个路径";
  if (/429|rate limit/i.test(text)) return "调用太频繁，稍后再试";
  return text.slice(0, 120);
};

const writeCutoutFile = (data, encoding = "binary") => new Promise((resolve, reject) => {
  if (!wx.env || !wx.env.USER_DATA_PATH) {
    reject(new Error("user_data_path_missing"));
    return;
  }
  const filePath = `${wx.env.USER_DATA_PATH}/idea-wall-sticker-${Date.now()}-${Math.floor(Math.random() * 10000)}.png`;
  const options = {
    filePath,
    data,
    success: () => resolve(filePath),
    fail: reject
  };
  if (encoding) options.encoding = encoding;
  wx.getFileSystemManager().writeFile(options);
});

const writeSpeechFile = (data) => new Promise((resolve, reject) => {
  if (!wx.env || !wx.env.USER_DATA_PATH) {
    reject(new Error("user_data_path_missing"));
    return;
  }
  const filePath = `${wx.env.USER_DATA_PATH}/idea-wall-pet-speech-${Date.now()}-${Math.floor(Math.random() * 10000)}.mp3`;
  wx.getFileSystemManager().writeFile({
    filePath,
    data,
    success: () => resolve(filePath),
    fail: reject
  });
});

const providerSupportsOpenAiAudio = (config = loadAiConfig()) => (
  config.providerId === "openai" && /api\.openai\.com\/v1\/chat\/completions/i.test(config.endpoint)
);

const aiToolsBaseUrl = () => {
  try {
    const app = getApp();
    return String((app.globalData && app.globalData.aiToolsEndpoint) || "https://idea.beibaba.cn").replace(/\/+$/, "");
  } catch (error) {
    return "https://idea.beibaba.cn";
  }
};

const providerUsesDashscopeAudioFileUrl = (config = loadAiConfig()) => (
  config.providerId === "dashscope-qwen-vl"
);

const audioCapabilityStatus = (config = loadAiConfig()) => {
  const hasKey = Boolean(config.apiKey);
  const supportsOpenAiAudio = providerSupportsOpenAiAudio(config);
  const canTranscribe = Boolean(hasKey && supportsOpenAiAudio && config.transcribeModel);
  const canSpeak = Boolean(hasKey && supportsOpenAiAudio && config.speechModel);
  let reason = "";
  if (!hasKey) {
    reason = "还没有填写 API Key。";
  } else if (providerUsesDashscopeAudioFileUrl(config)) {
    reason = "我现在还不能自动把这段录音转成文字，先用文字聊天入口发给我吧。";
  } else if (!supportsOpenAiAudio) {
    reason = "当前厂商还没有接入小程序录音识别，先用文字聊天入口发给我吧。";
  } else if (!config.transcribeModel) {
    reason = "当前厂商没有配置语音转文字模型。";
  } else if (!canTranscribe) {
    reason = "语音识别通道还没有准备好。";
  }
  return {
    canTranscribe,
    canSpeak,
    providerLabel: config.providerLabel || "",
    transcribeModel: config.transcribeModel || "",
    speechModel: config.speechModel || "",
    reason
  };
};

const openAiAudioEndpoint = (config, path) => String(config.endpoint || "")
  .replace(/\/chat\/completions(?:\?.*)?$/i, path);

const downloadCutoutUrl = (url) => new Promise((resolve, reject) => {
  wx.downloadFile({
    url,
    timeout: CUTOUT_TIMEOUT_MS,
    success: (res) => {
      if (res.statusCode >= 200 && res.statusCode < 300 && res.tempFilePath) {
        resolve(res.tempFilePath);
        return;
      }
      reject(new Error(`cutout_download_${res.statusCode || "failed"}`));
    },
    fail: reject
  });
});

const extractCutoutOutput = (data) => {
  if (!data || typeof data !== "object") return "";
  return data.imageBase64
    || data.base64
    || data.image
    || data.output
    || data.output_image
    || data.outputImage
    || data.result
    || data.url
    || data.imageUrl
    || data.image_url
    || data.output_url
    || data.data?.imageBase64
    || data.data?.base64
    || data.data?.image
    || data.data?.url
    || data.data?.imageUrl
    || data.data?.image_url
    || data.result?.imageBase64
    || data.result?.base64
    || data.result?.image
    || data.result?.url
    || data.result?.imageUrl
    || data.result?.image_url
    || "";
};

const materializeCutoutOutput = async (output) => {
  const text = typeof output === "string" ? output.trim() : "";
  if (!text) throw new Error("cutout_empty_result");
  if (/^https?:\/\//i.test(text)) return downloadCutoutUrl(text);
  const dataUrlMatch = text.match(/^data:image\/(?:png|webp|jpeg|jpg);base64,(.+)$/i);
  if (dataUrlMatch) return writeCutoutFile(dataUrlMatch[1], "base64");
  if (/^[A-Za-z0-9+/=\s]+$/.test(text) && text.replace(/\s+/g, "").length > 800) {
    return writeCutoutFile(text.replace(/\s+/g, ""), "base64");
  }
  throw new Error("cutout_result_format_unsupported");
};

const createStickerCutoutFile = (filePath) => new Promise((resolve, reject) => {
  const config = loadStickerCutoutConfig();
  if (!isStickerCutoutReady(config)) {
    reject(new Error("cutout_api_not_configured"));
    return;
  }
  const header = {};
  if (config.keyHeader && config.apiKey) {
    header[config.keyHeader] = config.apiKey;
  } else if (config.apiKey) {
    header.Authorization = `Bearer ${config.apiKey}`;
  }
  wx.uploadFile({
    url: config.endpoint,
    filePath,
    name: config.fileField || "image_file",
    formData: config.formData || {},
    header,
    timeout: CUTOUT_TIMEOUT_MS,
    success: async (res) => {
      try {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          let errorMessage = `HTTP ${res.statusCode}`;
          try {
            const body = JSON.parse(res.data || "{}");
            errorMessage = body?.errors?.[0]?.title || body?.error?.message || body?.message || errorMessage;
          } catch (ignored) {
            errorMessage = String(res.data || errorMessage).slice(0, 120);
          }
          throw new Error(errorMessage);
        }
        try {
          const parsed = JSON.parse(res.data || "{}");
          const output = extractCutoutOutput(parsed);
          resolve(await materializeCutoutOutput(output));
          return;
        } catch (jsonError) {
          if (!res.data) throw jsonError;
        }
        resolve(await writeCutoutFile(res.data, "binary"));
      } catch (error) {
        reject(error);
      }
    },
    fail: reject
  });
});

const summarizeCutoutError = (error) => {
  const text = String(error?.message || error || "").trim();
  if (!text) return "抠图接口没有返回结果";
  if (/cutout_api_not_configured/i.test(text)) return "贴纸已改为本地抠图，不需要填写抠图 API Key";
  if (/platform_cutout_api_key_missing/i.test(text)) return "站点统一抠图还没配置好，需要站长在服务器填一次共享 API Key";
  if (/server_curl_missing/i.test(text)) return "服务器还没开启 cURL，暂时不能走统一抠图";
  if (/network_cutout_failed|uploadFile:fail|download.*fail|timeout|timed out/i.test(text)) return "贴纸抠图网络超时，请确认 uploadFile/downloadFile 合法域名已加入 idea.beibaba.cn";
  if (/domain|url not in domain list|合法域名/i.test(text)) return "小程序后台需要把抠图接口加入 uploadFile 合法域名";
  if (/401|unauthorized|invalid api key|auth/i.test(text)) return "贴纸抠图 API Key 无效或没有权限";
  if (/403|forbidden/i.test(text)) return "当前抠图账号没有权限";
  if (/404|not found/i.test(text)) return "贴纸抠图接口地址不对";
  if (/429|rate/i.test(text)) return "抠图接口调用太频繁，稍后再试";
  if (/subject|foreground|object|main object|unable to find|cannot find/i.test(text)) return "没有找到清晰主体，换一张主体更明确、背景更干净的图试试";
  if (/format_unsupported|empty_result/i.test(text)) return "抠图接口没有返回可用的 PNG、Base64 或图片 URL";
  return text.slice(0, 120);
};

const requestDirectVision = (config, payload) => new Promise((resolve, reject) => {
  const headers = {
    Authorization: `Bearer ${config.apiKey}`,
    "Content-Type": "application/json"
  };
  if (/openrouter\.ai/i.test(config.endpoint)) {
    headers["HTTP-Referer"] = "https://idea.beibaba.cn/";
    headers["X-Title"] = "My Idea Wall";
  }
  wx.request({
    url: config.endpoint,
    method: "POST",
    timeout: ANALYSIS_TIMEOUT_MS,
    header: headers,
    data: payload,
    success: (res) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        resolve(res.data);
        return;
      }
      const body = res.data || {};
      const message = body?.error?.message || body?.message || JSON.stringify(body) || `HTTP ${res.statusCode}`;
      reject(new Error(message));
    },
    fail: reject
  });
});

const analyzeQuickTags = async (imageSource) => {
  const config = loadAiConfig();
  if (!isAiReady(config) || !imageSource) return { skipped: true, tags: [] };
  const imageUrl = await resolveVisionImageUrl(imageSource);
  const payload = buildVisionPayload(config.visionModel || config.model, QUICK_TAG_PROMPT, imageUrl, 220);
  let data = null;
  try {
    const proxied = await api.request("vision-proxy", { payload, task: "quick-tags" }, { timeout: ANALYSIS_TIMEOUT_MS + 8000 });
    data = proxied.response || proxied.data || proxied;
  } catch (proxyError) {
    data = await requestDirectVision(config, payload);
  }
  const tags = parseQuickTags(extractAiResponseContent(data)).slice(0, 5);
  if (!tags.length) throw new Error("Empty quick tag result");
  return { skipped: false, tags };
};

const analyzeDetailPrompt = async (imageSource) => {
  const config = loadAiConfig();
  if (!isAiReady(config) || !imageSource) return { skipped: true, analysis: { ...EMPTY_ANALYSIS } };
  const imageUrl = await resolveVisionImageUrl(imageSource);
  const payload = buildVisionPayload(config.visionModel || config.model, DETAIL_ANALYSIS_PROMPT, imageUrl, 420);
  let data = null;
  try {
    const proxied = await api.request("vision-proxy", { payload, task: "detail-prompt" }, { timeout: ANALYSIS_TIMEOUT_MS + 8000 });
    data = proxied.response || proxied.data || proxied;
  } catch (proxyError) {
    data = await requestDirectVision(config, payload);
  }
  const analysis = parseDetailAnalysis(extractAiResponseContent(data));
  if (!analysis.kind && !analysis.subject && !analysis.typography && !analysis.layout && !analysis.color && !analysis.style) {
    throw new Error("Empty analysis result");
  }
  return { skipped: false, analysis };
};

const chatWithPet = async (message, contextText = "") => {
  const config = loadAiConfig();
  const chatModel = config.chatModel || config.model;
  const cleanMessage = cleanText(message, 160);
  if (!isAiReady(config) || !chatModel || !cleanMessage) {
    return { skipped: true, reply: "" };
  }
  const payload = buildPetChatPayload(chatModel, cleanMessage, cleanText(contextText, 240));
  let data = null;
  try {
    const proxied = await api.request("vision-proxy", { payload, task: "pet-chat" }, { timeout: ANALYSIS_TIMEOUT_MS + 8000 });
    data = proxied.response || proxied.data || proxied;
  } catch (proxyError) {
    data = await requestDirectVision(config, payload);
  }
  const reply = cleanText(extractAiResponseContent(data), 120);
  if (!reply) throw new Error("Empty pet chat result");
  return { skipped: false, reply };
};

const transcribePetAudio = async (filePath) => {
  const config = loadAiConfig();
  if (!filePath || !providerSupportsOpenAiAudio(config) || !config.transcribeModel) {
    return { skipped: true, text: "" };
  }
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: openAiAudioEndpoint(config, "/audio/transcriptions"),
      filePath,
      name: "file",
      timeout: SPEECH_TIMEOUT_MS,
      header: {
        Authorization: `Bearer ${config.apiKey}`
      },
      formData: {
        model: config.transcribeModel,
        language: "zh"
      },
      success: (res) => {
        if (res.statusCode < 200 || res.statusCode >= 300) {
          reject(new Error(res.data || `HTTP ${res.statusCode}`));
          return;
        }
        try {
          const parsed = JSON.parse(res.data || "{}");
          const text = cleanText(parsed.text || parsed.transcript || "", 180);
          if (!text) {
            reject(new Error("Empty transcription result"));
            return;
          }
          resolve({ skipped: false, text });
        } catch (error) {
          reject(error);
        }
      },
      fail: reject
    });
  });
};

const synthesizePetSpeech = async (text) => {
  const input = cleanText(text, 240);
  if (!input) {
    return { skipped: true, filePath: "" };
  }
  return new Promise((resolve, reject) => {
    wx.downloadFile({
      url: `${aiToolsBaseUrl()}/api/tts?text=${encodeURIComponent(input)}`,
      timeout: SPEECH_TIMEOUT_MS,
      success: async (res) => {
        try {
          if (res.statusCode < 200 || res.statusCode >= 300 || !res.tempFilePath) {
            reject(new Error(`HTTP ${res.statusCode}`));
            return;
          }
          resolve({ skipped: false, filePath: res.tempFilePath });
        } catch (error) {
          reject(error);
        }
      },
      fail: reject
    });
  });
};

module.exports = {
  AI_PROVIDER_PRESETS,
  CUTOUT_PROVIDER_PRESETS,
  EMPTY_ANALYSIS,
  providerIndexOf,
  providerById,
  providerModel,
  audioCapabilityStatus,
  cutoutProviderIndexOf,
  cutoutProviderById,
  loadAiConfig,
  loadStickerCutoutConfig,
  saveAiConfig,
  isAiReady,
  isStickerCutoutReady,
  normalizeTagList,
  createStickerCutoutFile,
  analyzeQuickTags,
  analyzeDetailPrompt,
  chatWithPet,
  transcribePetAudio,
  synthesizePetSpeech,
  summarizeAiError,
  summarizeCutoutError
};


