const api = require("../../utils/api");
const vision = require("../../utils/vision");
const { formatDateKey, parseDateKey, getWeek } = require("../../utils/date");

const STORAGE_PREFIX = "idea-wall-board-entries:";
const VISUAL_VERSION = 5;
const WALL_WIDTH_RPX = 654;
const MIN_WALL_HEIGHT_RPX = 680;
const WALL_GROW_BUFFER_RPX = 180;
const CANONICAL_BOARD_WIDTH = 300;
const LAYOUT_RPX_RATIO = WALL_WIDTH_RPX / CANONICAL_BOARD_WIDTH;
const WALL_SIDE_GAP_RPX = 18;
const MIN_CARD_WIDTH_RPX = 170;
const MIN_STICKER_WIDTH_RPX = 92;
const MAX_CARD_WIDTH_RPX = WALL_WIDTH_RPX;
const CARD_MEDIA_INSET_RPX = 36;
const MIN_MEDIA_HEIGHT_RPX = MIN_CARD_WIDTH_RPX - CARD_MEDIA_INSET_RPX;
const MAX_MEDIA_HEIGHT_RPX = MAX_CARD_WIDTH_RPX - CARD_MEDIA_INSET_RPX;
const MIN_STICKER_HEIGHT_RPX = 76;
const MAX_STICKER_HEIGHT_RPX = WALL_WIDTH_RPX;
const MIN_AUDIO_WIDTH_RPX = 320;
const MAX_AUDIO_WIDTH_RPX = WALL_WIDTH_RPX - 20;
const MIN_AUDIO_HEIGHT_RPX = 62;
const MAX_AUDIO_HEIGHT_RPX = 104;
const CARD_BOTTOM_RPX = 76;
const COLLISION_GAP_RPX = 18;
const TAG_SAFE_EDGE_RPX = 10;
const TAG_CHIP_SAFE_WIDTH_RPX = 174;
const TAG_STACK_LEFT_RPX = 12;
const WEEKDAY_NAMES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const DAY_MOOD_PRESETS = [
  "开心", "松弛", "平静", "治愈", "灵感满格", "想发呆", "有点累", "焦虑",
  "期待", "低电量", "温柔", "兴奋", "满足", "敏感", "想独处", "被安慰",
  "有点丧", "很清醒", "很想哭", "慢慢来", "被可爱到", "需要抱抱", "适合记录", "想重新开始"
];
const DAY_STATUS_PRESETS = [
  "整理灵感", "适合创作", "想看资料", "需要休息", "状态不错", "碎片记录", "慢慢来", "今日复盘", "轻量计划", "灵感收集",
  "拍照记录", "适合散步", "想听音乐", "需要补觉", "适合剪片", "整理素材", "想写备注", "需要安静", "适合聊天", "暂停内耗",
  "多喝水", "早点睡", "低强度推进", "保持观察", "记录小事", "清理相册", "做一点点", "适合发呆", "今天不赶", "给自己充电"
];
const ANNIVERSARY_PRESET_GROUPS = [
  {
    label: "关系纪念",
    items: [
      "在一起", "相识", "第一次见面", "第一次约会", "第一次牵手", "第一次亲吻",
      "确认关系", "恋爱纪念日", "订婚纪念日", "结婚纪念日", "领证纪念日", "求婚纪念日"
    ]
  },
  {
    label: "生活节点",
    items: [
      "同居纪念日", "搬家纪念日", "新家入住", "养猫纪念日", "养狗纪念日", "养宠纪念日",
      "第一次旅行", "旅行纪念日", "第一次露营", "开店纪念日", "开业纪念日", "换城市纪念"
    ]
  },
  {
    label: "成长记录",
    items: [
      "毕业纪念日", "入职纪念日", "转正纪念日", "升职纪念日", "第一次投稿", "第一次合作",
      "第一单完成", "作品上线", "账号开通", "项目启动", "签约纪念日", "创业开始"
    ]
  },
  {
    label: "重要第一次",
    items: [
      "第一次见家长", "第一次一起过生日", "第一次跨年", "第一次过节", "第一次拍合照", "第一次做饭",
      "第一次看海", "第一次看演出", "第一次住酒店", "第一次自驾", "第一次长途旅行", "第一次养花"
    ]
  },
  {
    label: "家庭与陪伴",
    items: [
      "宝宝出生", "怀孕纪念日", "满月纪念", "百天纪念", "周岁纪念", "家庭旅行",
      "父母结婚纪念日", "一家团聚", "宠物到家", "纪念离家", "回家纪念", "团圆纪念"
    ]
  }
];
const ANNIVERSARY_PRESETS = ANNIVERSARY_PRESET_GROUPS.flatMap((group) => group.items);
const COUPLE_MOOD_PRESETS = [
  "想你", "开心", "很安心", "需要抱抱", "想聊天", "想见面", "有点委屈", "被照顾到",
  "想撒娇", "有点吃醋", "很满足", "需要陪伴", "想听你说话", "今天很甜", "慢慢靠近", "需要一点空间",
  "想一起散步", "想被夸夸", "心里暖暖的", "有点敏感", "期待见面", "很珍惜你", "想分享日常", "今天黏人"
];
const COUPLE_REVIEW_PRESETS = [
  "今天很温柔", "让我很安心", "辛苦了", "很会照顾我", "想多陪陪我", "希望多沟通", "今天有点可爱", "谢谢你记得我",
  "想给你一个抱抱", "需要一点耐心", "说话可以再温柔一点", "我有被你治愈到", "今天很想你", "希望你早点休息",
  "喜欢你认真听我说话", "下次想一起拍照", "我会更主动表达", "希望我们别冷战", "今天的小事我记住了", "你出现就很开心"
];
const MOOD_COLLAPSED_COUNT = 12;
const STATUS_COLLAPSED_COUNT = 12;
  const ANNIVERSARY_COLLAPSED_COUNT = 99;
const COUPLE_MOOD_COLLAPSED_COUNT = 8;
const COUPLE_REVIEW_COLLAPSED_COUNT = 10;
const LOCAL_DEVICE_KEY = "idea-wall-local-device-id";
  const LOCAL_ENTRIES_ONLY = true;
const BACKGROUND_STORAGE_PREFIX = "idea-wall-background-";
const AI_CONFIG_SYNC_PREFIX = "idea-wall-ai-config-sync-";
const DEFAULT_BACKGROUND_SETTINGS = { preset: "default", image: "", blur: 12 };
const PET_STORAGE_PREFIX = "idea-wall-daidai-pig:";
const PET_MEMORY_PREFIX = "idea-wall-daidai-memory:";
const PET_SIZE_RPX = { width: 122, height: 132 };
const DEFAULT_PET_STATE = { visible: true, x: 586, y: 792 };
const PET_LONG_PRESS_MS = 520;
const PET_SLEEP_START_HOUR = 22;
const PET_SLEEP_END_HOUR = 7;
const PET_WAKE_OVERRIDE_MS = 45 * 60 * 1000;
const PET_WALK_SLEEP_MS = 1500;
const PET_WALK_HIDE_EXTRA_MS = 260;
const PET_DAILY_LOOKS = [
  "pet-look-bandage",
  "pet-look-bow",
  "pet-look-scarf",
  "pet-look-star",
  "pet-look-leaf",
  "pet-look-crown"
];
const DEFAULT_PET_MEMORY = {
  affection: 6,
  streak: 0,
  lastVisitDate: "",
  snackToday: "",
  snackCount: 0,
  fortuneToday: "",
  fortuneText: ""
};

const normalizeText = (value, max = 160) => String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
const isRemoteUrl = (value) => /^https?:\/\//i.test(String(value || "").trim());
const resolveEntryMediaUrl = (entry = {}) => {
  const direct = String(entry.mediaUrl || entry.img || "").trim();
  if (direct) return direct;
  const localPath = String(entry.localPath || "").trim();
  return isRemoteUrl(localPath) ? localPath : "";
};

const getLocalDeviceId = () => {
  try {
    let id = wx.getStorageSync(LOCAL_DEVICE_KEY);
    if (!id) {
      id = `mini-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      wx.setStorageSync(LOCAL_DEVICE_KEY, id);
    }
    return String(id);
  } catch (error) {
    return "mini-device";
  }
};

const wait = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

const todaySyncKey = () => formatDateKey(new Date());
const aiConfigSyncStorageKey = (userId = "guest") => `${AI_CONFIG_SYNC_PREFIX}${String(userId || "guest")}`;
const aiConfigSyncMemory = {};
const shouldSyncAiConfigToday = (userId = "guest") => {
  const key = aiConfigSyncStorageKey(userId);
  if (aiConfigSyncMemory[key] === todaySyncKey()) return false;
  try {
    return wx.getStorageSync(key) !== todaySyncKey();
  } catch (error) {
    return true;
  }
};
const markAiConfigSyncedToday = (userId = "guest") => {
  const key = aiConfigSyncStorageKey(userId);
  aiConfigSyncMemory[key] = todaySyncKey();
  try {
    wx.setStorageSync(key, todaySyncKey());
  } catch (error) {
    // Ignore local bookkeeping failures; this only throttles optional sync.
  }
};

const closedFloatingPanelState = (extra = {}) => ({
  showMenu: false,
  showMoodPanel: false,
  showAnniversaryPanel: false,
  showCouplePanel: false,
  showAiPanel: false,
  showBackgroundPanel: false,
  showLogs: false,
  showOperationHint: false,
  showCalendarPanel: false,
  voicePanelOpen: false,
  showPetMenu: false,
  expandedTagId: "",
  ...extra
});

const backgroundStorageKey = (boardId = "local") => `${BACKGROUND_STORAGE_PREFIX}${String(boardId || "local")}`;
const petStorageKey = (boardId = "local") => `${PET_STORAGE_PREFIX}${String(boardId || "local")}`;
const petMemoryKey = (boardId = "local") => `${PET_MEMORY_PREFIX}${String(boardId || "local")}`;

const petStyleFromState = (state = DEFAULT_PET_STATE) => (
  `left: ${Math.round(numberValue(state.x, DEFAULT_PET_STATE.x))}rpx; top: ${Math.round(numberValue(state.y, DEFAULT_PET_STATE.y))}rpx;`
);

const petEdgeClassFromState = (state = DEFAULT_PET_STATE) => (
  numberValue(state.x, DEFAULT_PET_STATE.x) < 260 ? "is-near-left" : "is-near-right"
);

const randomPetLookClass = (current = "") => {
  const pool = PET_DAILY_LOOKS.filter((item) => item !== current);
  const source = pool.length ? pool : PET_DAILY_LOOKS;
  return source[Math.floor(Math.random() * source.length)] || PET_DAILY_LOOKS[0];
};

const normalizePetState = (value = {}) => ({
  visible: value.visible !== false,
  x: Math.round(numberValue(value.x, DEFAULT_PET_STATE.x)),
  y: Math.round(numberValue(value.y, DEFAULT_PET_STATE.y))
});

const loadPetState = (boardId = "local") => {
  try {
    return normalizePetState(wx.getStorageSync(petStorageKey(boardId)) || DEFAULT_PET_STATE);
  } catch (error) {
    return { ...DEFAULT_PET_STATE };
  }
};

const savePetState = (boardId = "local", state = DEFAULT_PET_STATE) => {
  try {
    wx.setStorageSync(petStorageKey(boardId), normalizePetState(state));
  } catch (error) {
    // Decorative state only; ignore storage quota errors.
  }
};

const normalizePetMemory = (value = {}) => {
  const today = formatDateKey(new Date());
  const rawLastVisit = String(value.lastVisitDate || "");
  const affection = clamp(Math.round(numberValue(value.affection, DEFAULT_PET_MEMORY.affection)), 0, 100);
  let streak = Math.max(0, Math.round(numberValue(value.streak, DEFAULT_PET_MEMORY.streak)));
  if (rawLastVisit && rawLastVisit !== today) {
    const lastDate = new Date(`${rawLastVisit}T00:00:00`);
    const todayDate = new Date(`${today}T00:00:00`);
    const diff = Math.round((todayDate - lastDate) / 86400000);
    streak = diff === 1 ? streak + 1 : diff > 1 ? 1 : streak;
  } else if (!rawLastVisit) {
    streak = Math.max(1, streak || 1);
  }
  return {
    affection,
    streak,
    lastVisitDate: today,
    snackToday: String(value.snackToday || ""),
    snackCount: Math.max(0, Math.round(numberValue(value.snackCount, 0))),
    fortuneToday: String(value.fortuneToday || ""),
    fortuneText: normalizeText(value.fortuneText || "", 80)
  };
};

const petAffinityLabel = (affection = 0) => {
  const value = numberValue(affection, 0);
  if (value >= 80) return "超黏你";
  if (value >= 55) return "很熟啦";
  if (value >= 28) return "慢慢熟";
  return "刚认识";
};

const petMemoryData = (memory = DEFAULT_PET_MEMORY) => ({
  petAffection: memory.affection,
  petAffectionLabel: petAffinityLabel(memory.affection),
  petStreak: memory.streak,
  petSnackCount: memory.snackCount
});

const loadPetMemory = (boardId = "local") => {
  try {
    return normalizePetMemory(wx.getStorageSync(petMemoryKey(boardId)) || DEFAULT_PET_MEMORY);
  } catch (error) {
    return normalizePetMemory(DEFAULT_PET_MEMORY);
  }
};

const savePetMemory = (boardId = "local", memory = DEFAULT_PET_MEMORY) => {
  try {
    wx.setStorageSync(petMemoryKey(boardId), normalizePetMemory(memory));
  } catch (error) {
    // Pet memory is playful local state; ignore storage quota errors.
  }
};

const normalizeBackgroundSettings = (value = {}) => {
  const blur = Math.max(0, Math.min(40, Math.round(numberValue(value.blur, DEFAULT_BACKGROUND_SETTINGS.blur))));
  return {
    preset: "default",
    image: String(value.image || ""),
    blur
  };
};

const loadBackgroundSettings = (boardId) => {
  try {
    return normalizeBackgroundSettings(wx.getStorageSync(backgroundStorageKey(boardId)) || DEFAULT_BACKGROUND_SETTINGS);
  } catch (error) {
    return { ...DEFAULT_BACKGROUND_SETTINGS };
  }
};

const saveBackgroundSettings = (boardId, settings) => {
  try {
    wx.setStorageSync(backgroundStorageKey(boardId), normalizeBackgroundSettings(settings));
  } catch (error) {
    // Local background settings are decorative; ignore storage failures.
  }
};

const backgroundDataFromSettings = (settings = DEFAULT_BACKGROUND_SETTINGS) => {
  const normalized = normalizeBackgroundSettings(settings);
  const hasImage = Boolean(normalized.image);
  return {
    backgroundPreset: normalized.preset,
    backgroundImage: normalized.image,
    backgroundBlur: normalized.blur,
    backgroundClass: hasImage ? "has-custom-background" : ""
  };
};

const getMediaKind = (entry) => {
  const kind = String(entry.mediaKind || "").toLowerCase();
  const mime = String(entry.mimeType || "").toLowerCase();
  if (kind === "audio" || mime.indexOf("audio/") === 0) return "audio";
  if (kind === "image" || kind === "video" || kind === "file") return kind;
  if (mime.indexOf("video/") === 0) return "video";
  if (mime.indexOf("image/") === 0) return "image";
  return "file";
};

const isStickerEntry = (entry = {}) => Boolean(entry && (entry.isSticker || entry.stickerMode));
const isAudioEntry = (entry = {}) => getMediaKind(entry) === "audio";
const isEntrySyncDisabled = () => LOCAL_ENTRIES_ONLY;

const numberValue = (value, fallback = 0) => {
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
};

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const clampCardWidth = (cardWidth, isSticker = false) => clamp(
  Math.round(numberValue(cardWidth, isSticker ? MIN_STICKER_WIDTH_RPX : MIN_CARD_WIDTH_RPX)),
  isSticker ? MIN_STICKER_WIDTH_RPX : MIN_CARD_WIDTH_RPX,
  MAX_CARD_WIDTH_RPX
);
const clampMediaHeight = (mediaHeight, isSticker = false) => clamp(
  Math.round(numberValue(mediaHeight, isSticker ? MIN_STICKER_HEIGHT_RPX : MIN_MEDIA_HEIGHT_RPX)),
  isSticker ? MIN_STICKER_HEIGHT_RPX : MIN_MEDIA_HEIGHT_RPX,
  isSticker ? MAX_STICKER_HEIGHT_RPX : MAX_MEDIA_HEIGHT_RPX
);
const clampAudioWidth = (cardWidth) => clamp(Math.round(numberValue(cardWidth, 420)), MIN_AUDIO_WIDTH_RPX, MAX_AUDIO_WIDTH_RPX);
const clampAudioHeight = (mediaHeight) => clamp(Math.round(numberValue(mediaHeight, 72)), MIN_AUDIO_HEIGHT_RPX, MAX_AUDIO_HEIGHT_RPX);
const mediaHeightForCardWidth = (cardWidth, aspectRatio = 0, isSticker = false) => {
  const width = clampCardWidth(cardWidth, isSticker);
  if (isSticker) {
    const ratio = numberValue(aspectRatio, 0);
    if (ratio > 0) {
      return clampMediaHeight(width * ratio, true);
    }
  }
  return clampMediaHeight(width - CARD_MEDIA_INSET_RPX, false);
};

const hashNumber = (value) => {
  const text = String(value || "");
  let hash = 0;
  for (let index = 0; index < text.length; index += 1) {
    hash = ((hash << 5) - hash + text.charCodeAt(index)) >>> 0;
  }
  return hash;
};

const seededVisual = (seed) => {
  const hash = hashNumber(seed);
  const isLarge = hash % 11 > 7;
  const aligns = ["flex-start", "center", "flex-end"];
  const rotateSign = hash % 2 === 0 ? 1 : -1;
  const rotateAmount = 0.55 + ((hash >> 2) % 18) / 10;
  return {
    mediaHeight: isLarge ? 360 + (hash % 116) : 188 + (hash % 142),
    span: isLarge ? 2 : 1,
    align: aligns[hash % aligns.length],
    rotate: Number((rotateSign * rotateAmount).toFixed(2))
  };
};

const stylePositionBounds = (cardWidth, mediaHeight, isSticker = false) => {
  const width = clampCardWidth(cardWidth, isSticker);
  return {
    xMin: 0,
    xMax: Math.max(0, WALL_WIDTH_RPX - width),
    yMin: 0,
    yMax: Infinity
  };
};

const normalizeStyle = (style = {}, seed = "", options = {}) => {
  const isSticker = Boolean(options.isSticker || style.freeformMediaSize || style.stickerMode);
  const visual = seededVisual(seed);
  const isCurrentVisual = Number(style.visualVersion || 0) >= VISUAL_VERSION;
  const hasRotate = isCurrentVisual && style.rotate !== undefined && style.rotate !== null && style.rotate !== "";
  const visualWidth = isSticker
    ? 128 + (hashNumber(seed) % 78)
    : (visual.span >= 2 ? WALL_WIDTH_RPX : 304 + (hashNumber(seed) % 72));
  const hasCanonicalSize = Number.isFinite(Number(style.size));
  const rawCardWidth = Number(style.cardWidth);
  const hasCardWidth = Number.isFinite(rawCardWidth);
  const hasCanonicalUnits = style.layoutUnits === "canonical-v1" || (!hasCardWidth && hasCanonicalSize);
  const minCardWidth = isSticker ? MIN_STICKER_WIDTH_RPX : MIN_CARD_WIDTH_RPX;
  const size = clamp(
    hasCanonicalUnits && hasCanonicalSize
      ? Number(style.size)
      : hasCardWidth
        ? rawCardWidth / LAYOUT_RPX_RATIO
        : hasCanonicalSize
          ? Number(style.size)
          : visualWidth / LAYOUT_RPX_RATIO,
    minCardWidth / LAYOUT_RPX_RATIO,
    CANONICAL_BOARD_WIDTH
  );
  const cardWidth = clampCardWidth(size * LAYOUT_RPX_RATIO, isSticker);
  const savedAspectRatio = numberValue(style.aspectRatio, 0);
  const inferredAspectRatio = savedAspectRatio > 0
    ? savedAspectRatio
    : (Number.isFinite(Number(style.mediaHeight)) && cardWidth > 0 ? Number(style.mediaHeight) / cardWidth : 0);
  const mediaHeight = isSticker && Number.isFinite(Number(style.mediaHeight))
    ? clampMediaHeight(style.mediaHeight, true)
    : mediaHeightForCardWidth(cardWidth, inferredAspectRatio, isSticker);
  const span = isSticker ? 1 : (cardWidth >= WALL_WIDTH_RPX * 0.82 ? 2 : 1);
  const align = ["flex-start", "center", "flex-end"].includes(style.align) ? style.align : visual.align;
  const rawX = numberValue(style.x, 0);
  const rawY = numberValue(style.y, 0);
  const hasExplicitPosition = style.userPlaced
    || style.manualPosition
    || (Number.isFinite(Number(style.x)) && Number.isFinite(Number(style.y)));
  const displayX = hasCanonicalUnits ? rawX * LAYOUT_RPX_RATIO : rawX;
  const displayY = hasCanonicalUnits ? rawY * LAYOUT_RPX_RATIO : rawY;
  const bounds = stylePositionBounds(cardWidth, mediaHeight, isSticker);
  const nextStyle = {
    ...style,
    order: numberValue(style.order, 0),
    rotate: numberValue(hasRotate ? style.rotate : visual.rotate, 0),
    scale: 1,
    size,
    cardWidth,
    mediaHeight,
    aspectRatio: isSticker ? Number((mediaHeight / Math.max(cardWidth, 1)).toFixed(4)) : savedAspectRatio,
    span,
    align,
    freeformMediaSize: isSticker ? true : Boolean(style.freeformMediaSize),
    layoutUnits: "mini-rpx",
    visualVersion: VISUAL_VERSION
  };
  if (hasExplicitPosition) {
    nextStyle.x = isSticker ? displayX : clamp(displayX, bounds.xMin, bounds.xMax);
    nextStyle.y = isSticker ? displayY : clamp(displayY, bounds.yMin, bounds.yMax);
  } else {
    delete nextStyle.x;
    delete nextStyle.y;
  }
  return nextStyle;
};

const normalizeEntryStyle = (entry = {}) => normalizeStyle(
  entry.style || {},
  entry.id || entry.createdAt || "",
  { isSticker: isStickerEntry(entry) }
);

const normalizeAudioStyle = (style = {}, seed = "") => {
  const base = normalizeStyle(style || {}, seed, { isSticker: false });
  const cardWidth = clampAudioWidth(style.cardWidth || base.cardWidth);
  const mediaHeight = clampAudioHeight(style.mediaHeight || base.mediaHeight);
  return {
    ...base,
    ...style,
    cardWidth,
    mediaHeight,
    span: 1,
    aspectRatio: 0,
    freeformMediaSize: false,
    layoutUnits: base.layoutUnits || "canonical-v1",
    visualVersion: VISUAL_VERSION
  };
};

const normalizeAudioEntryStyle = (entry = {}) => {
  return normalizeAudioStyle(entry.style || {}, entry.id || entry.createdAt || "");
};

const normalizeEntry = (entry) => {
  const createdAt = Number(entry.createdAt || Date.now());
  const dateKey = entry.dateKey || entry.day || formatDateKey(new Date(createdAt));
  const localPathCreatedAt = Number(entry.localPathCreatedAt || 0);
  const localDeviceId = String(entry.localDeviceId || "");
  const deletedAt = Number(entry.deletedAt || 0);
  const hasFreshLocalPath = Boolean(
    entry.localPath
    && localDeviceId
    && localDeviceId === getLocalDeviceId()
    && (entry.localPathPersisted || (localPathCreatedAt && Date.now() - localPathCreatedAt < 10 * 60 * 1000))
  );
  return {
    ...entry,
    mediaKind: getMediaKind(entry),
    mediaUrl: resolveEntryMediaUrl(entry),
    img: resolveEntryMediaUrl(entry),
    mediaDataUrl: String(entry.mediaDataUrl || entry.inlineMediaUrl || ""),
    isSticker: Boolean(entry.isSticker || entry.stickerMode),
    localOnlyMedia: Boolean(entry.localOnlyMedia),
    localPath: hasFreshLocalPath ? entry.localPath : "",
    localPathCreatedAt: hasFreshLocalPath ? localPathCreatedAt : 0,
    localDeviceId: hasFreshLocalPath ? localDeviceId : "",
    localPathPersisted: Boolean(hasFreshLocalPath && entry.localPathPersisted),
    deletedAt,
    isDeleted: deletedAt > 0 || Boolean(entry.isDeleted),
    syncPendingDelete: deletedAt > 0 && Boolean(entry.syncPendingDelete),
    dateKey,
    day: dateKey,
    style: getMediaKind(entry) === "audio"
      ? normalizeAudioStyle(entry.style || {}, entry.id || createdAt)
      : normalizeStyle(entry.style || {}, entry.id || createdAt, { isSticker: isStickerEntry(entry) }),
    analysis: entry.analysis || null,
    customTags: entry.customTags || []
  };
};

const isDeletedEntry = (entry = {}) => Number(entry.deletedAt || 0) > 0 || Boolean(entry.isDeleted);

const entrySyncStamp = (entry = {}) => Math.max(
  Number(entry.deletedAt || 0),
  Number(entry.updatedAt || 0),
  Number(entry.syncUpdatedAt || 0),
  Number(entry.createdAt || 0)
);

const canonicalStyleForSync = (style = {}, seed = "", options = {}) => {
  const isSticker = Boolean(options.isSticker || style.freeformMediaSize || style.stickerMode);
  const fallback = normalizeStyle({ ...(style || {}), size: undefined, layoutUnits: "mini-rpx" }, seed, { isSticker });
  const cardWidth = clampCardWidth(numberValue(style.cardWidth, fallback.cardWidth), isSticker);
  const mediaHeight = isSticker
    ? clampMediaHeight(numberValue(style.mediaHeight, fallback.mediaHeight), true)
    : mediaHeightForCardWidth(cardWidth);
  const bounds = stylePositionBounds(cardWidth, mediaHeight, isSticker);
  const hasSavedPosition = style.userPlaced
    || style.manualPosition
    || (Number.isFinite(Number(style.x)) && Number.isFinite(Number(style.y)));
  const xDisplay = hasSavedPosition
    ? (isSticker
      ? numberValue(style.x, numberValue(fallback.x, 0))
      : clamp(numberValue(style.x, numberValue(fallback.x, 0)), bounds.xMin, bounds.xMax))
    : 0;
  const yDisplay = hasSavedPosition
    ? (isSticker
      ? numberValue(style.y, numberValue(fallback.y, 0))
      : clamp(numberValue(style.y, numberValue(fallback.y, 0)), bounds.yMin, bounds.yMax))
    : 0;
  const minSize = (isSticker ? MIN_STICKER_WIDTH_RPX : MIN_CARD_WIDTH_RPX) / LAYOUT_RPX_RATIO;
  const size = clamp(cardWidth / LAYOUT_RPX_RATIO, minSize, CANONICAL_BOARD_WIDTH);
  const nextStyle = {
    ...(style || {}),
    order: numberValue(style.order, 0),
    rotate: numberValue(style.rotate, fallback.rotate || 0),
    size: Math.round(size),
    cardWidth: Math.round(cardWidth),
    mediaHeight: Math.round(mediaHeight),
    aspectRatio: isSticker ? Number((mediaHeight / Math.max(cardWidth, 1)).toFixed(4)) : numberValue(style.aspectRatio, 0),
    span: isSticker ? 1 : (cardWidth >= WALL_WIDTH_RPX * 0.82 ? 2 : 1),
    scale: 1,
    freeformMediaSize: isSticker ? true : Boolean(style.freeformMediaSize),
    layoutUnits: "canonical-v1",
    visualVersion: VISUAL_VERSION
  };
  if (hasSavedPosition) {
    nextStyle.x = isSticker
      ? Math.round(xDisplay / LAYOUT_RPX_RATIO)
      : Math.round(clamp(xDisplay / LAYOUT_RPX_RATIO, bounds.xMin / LAYOUT_RPX_RATIO, bounds.xMax / LAYOUT_RPX_RATIO));
    nextStyle.y = isSticker
      ? Math.round(yDisplay / LAYOUT_RPX_RATIO)
      : Math.round(clamp(yDisplay / LAYOUT_RPX_RATIO, bounds.yMin / LAYOUT_RPX_RATIO, bounds.yMax / LAYOUT_RPX_RATIO));
  } else {
    delete nextStyle.x;
    delete nextStyle.y;
  }
  return nextStyle;
};

const canonicalEntryForSync = (entry = {}) => {
  const normalized = normalizeEntry(entry);
  const {
        localPath,
        localPathCreatedAt,
        localDeviceId,
        localPathPersisted,
        sourceLocalPath,
        sourceOriginalName,
        sourceFileType,
        sourceFileSize,
        ...publicEntry
      } = normalized;
  const syncEntry = {
    ...publicEntry,
    style: canonicalStyleForSync(entry.style || normalized.style || {}, normalized.id || normalized.createdAt, {
      isSticker: isStickerEntry(normalized)
    })
  };
  if (normalized.localOnlyMedia) {
    syncEntry.mediaUrl = "";
    syncEntry.img = "";
    syncEntry.mediaDataUrl = "";
    syncEntry.videoPoster = "";
    syncEntry.posterUrl = "";
    syncEntry.localOnlyMedia = true;
    syncEntry.hasLocalAsset = Boolean(localPath || sourceLocalPath);
  }
  return {
    ...syncEntry
  };
};

const labelForEntry = (entry) => {
  const tags = mergeVisibleTags((entry.analysis && entry.analysis.tags) || [], entry.customTags || []);
  return entry.note || tags[0] || entry.fileName || "灵感素材";
};

const normalizeTagText = (value) => String(value || "")
  .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
  .replace(/\s+/g, " ")
  .trim()
  .slice(0, 12);

const summarizeUploadError = (error) => {
  const raw = String((error && error.message) || error || "").trim();
  if (!raw) return "上传失败，请稍后重试";
  if (/timeout|超时/i.test(raw)) return "上传超时，请稍后重试";
  if (/account_login_required|account_session_invalid|unauthorized/i.test(raw)) return "登录状态失效，请重新登录";
  if (/upload_empty/i.test(raw)) return "上传内容为空，请重新选择";
  if (/upload_failed|network_upload_failed|request:fail|fail socket|fail connect/i.test(raw)) return "网络不稳定，上传失败";
  if (/HTTP 413|too large/i.test(raw)) return "文件太大，上传失败";
  if (/board_access_denied/i.test(raw)) return "当前账号无权写入这个画布";
  if (/invalid json/i.test(raw)) return "服务器返回异常，请稍后再试";
  if (/HTTP 5\d{2}/i.test(raw)) return "服务器暂时不可用，请稍后再试";
  return `上传失败：${raw}`;
};

const normalizeTagList = (input) => {
  const source = Array.isArray(input) ? input : String(input || "").split(/[，。；、/\n]/g);
  return source.map(normalizeTagText).filter(Boolean);
};

const compactChipText = (value = "", fallback = "", max = 4) => {
  const text = normalizeText(value, 24);
  if (!text) return fallback;
  return text.length > max ? `${text.slice(0, max)}…` : text;
};

const activeAnniversarySelectorId = "anniversary-meta-active";

const uniqueList = (items = []) => Array.from(new Set(items.map((item) => String(item || "").trim()).filter(Boolean)));

function mergeVisibleTags(analysisTags = [], customTags = []) {
  return Array.from(new Set([
    ...normalizeTagList(customTags),
    ...normalizeTagList(analysisTags)
  ])).slice(0, 6);
}

const buildTagSpreadStyles = (total, style = {}) => {
  const cardWidth = clampCardWidth(numberValue(style.cardWidth, MIN_CARD_WIDTH_RPX), Boolean(style.freeformMediaSize));
  const count = Math.max(1, Number(total) || 1);
  const tagMaxWidth = Math.round(clamp(cardWidth * 0.46, 82, Math.min(136, TAG_CHIP_SAFE_WIDTH_RPX)));
  const cardHeight = cardHeightForMedia(style.mediaHeight);
  const maxX = Math.max(0, cardWidth - TAG_STACK_LEFT_RPX - tagMaxWidth - 16);
  const maxY = Math.max(0, cardHeight - 102);
  const xGap = Math.max(74, Math.min(112, Math.round(tagMaxWidth * 0.78)));
  const yGap = 43;
  const columns = maxX >= tagMaxWidth * 0.9 ? 2 : 1;

  return Array.from({ length: count }).map((_, index) => {
    const row = Math.floor(index / columns);
    const col = index % columns;
    const stagger = columns > 1 && row % 2 ? Math.round(xGap * 0.34) : 0;
    const x = Math.round(clamp(col * xGap + stagger, 0, maxX));
    const y = Math.round(clamp(row * yGap, 0, maxY));
    return `--spread-x: ${x}rpx; --spread-y: ${y}rpx; --tag-chip-max: ${tagMaxWidth}rpx;`;
  });
};

const buildTagSpreadStyle = (index, total, style = {}) => {
  const styles = buildTagSpreadStyles(total, style);
  return styles[Math.max(0, index)] || `--spread-x: 0rpx; --spread-y: 0rpx; --tag-chip-max: ${TAG_CHIP_SAFE_WIDTH_RPX}rpx;`;
};

const buildPresetItems = (presets, activeText = "", multiText = "", expanded = true, limit = presets.length) => presets
  .slice(0, expanded ? presets.length : limit)
  .map((text) => ({
  text,
  active: text === activeText,
  used: Boolean(multiText && String(multiText).indexOf(text) >= 0)
}));

const buildAnniversaryPresetGroups = (activeTitle = "", expandedMap = {}) => ANNIVERSARY_PRESET_GROUPS.map((group) => {
  const expanded = Boolean(expandedMap && expandedMap[group.label]);
  const visibleCount = expanded ? group.items.length : Math.min(3, group.items.length);
  return {
    label: group.label,
    expanded,
    moreLabel: expanded ? "收起" : `展开 ${group.items.length - visibleCount} 个`,
    showMore: group.items.length > visibleCount,
    items: buildPresetItems(group.items, activeTitle, "", expanded, visibleCount)
  };
});

const moodThemeForMood = (value = "") => {
  const text = String(value || "");
  if (/开心|兴奋|期待|满足|可爱|满格|重新开始/.test(text)) return "sunny";
  if (/松弛|平静|治愈|温柔|安慰|抱抱|慢慢来/.test(text)) return "soft";
  if (/累|低电量|焦虑|丧|想哭|敏感|独处/.test(text)) return "quiet";
  if (/清醒|记录|观察|整理|计划/.test(text)) return "focus";
  if (/发呆|散步|听音乐|安静|观察/.test(text)) return "mist";
  if (/创作|灵感|资料|剪片|素材|写备注/.test(text)) return "studio";
  if (/复盘|计划|推进|清理|重新/.test(text)) return "paper";
  if (/休息|补觉|充电|不赶/.test(text)) return "dusk";
  return "";
};

const normalizeCoupleStatus = (raw = {}) => {
  const source = raw || {};
  const current = source.current || (source.id ? source : null);
  const pendingIncoming = source.pendingIncoming || null;
  const pendingOutgoing = source.pendingOutgoing || null;
  const active = Boolean(current && current.id);
  return {
    ...source,
    id: active ? current.id : "",
    partner: active ? (current.partner || source.partner || "") : "",
    active,
    current,
    pendingIncoming,
    pendingOutgoing
  };
};

const partnerDraftFromCouple = (couple = {}, fallback = "") => (
  couple.partner
  || (couple.pendingOutgoing && couple.pendingOutgoing.partner)
  || (couple.pendingIncoming && couple.pendingIncoming.partner)
  || fallback
);

const dayLabel = (dateKey) => {
  const date = parseDateKey(dateKey);
  return `${date.getMonth() + 1}/${date.getDate()}`;
};

const monthLabel = (dateKey) => {
  const date = parseDateKey(dateKey);
  return `${date.getFullYear()}年${date.getMonth() + 1}月`;
};

const fullDateLabel = (dateKey) => {
  if (!dateKey) return "";
  const date = parseDateKey(dateKey);
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}.${month}.${day}`;
};

const anniversaryDaysSince = (dateKey) => {
  if (!dateKey) return 0;
  const today = parseDateKey(formatDateKey(new Date()));
  const start = parseDateKey(dateKey);
  const diff = Math.floor((today.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));
  return diff >= 0 ? diff + 1 : 0;
};

const sameMonthDay = (leftKey = "", rightKey = "") => {
  if (!leftKey || !rightKey) return false;
  const left = parseDateKey(leftKey);
  const right = parseDateKey(rightKey);
  return left.getMonth() === right.getMonth() && left.getDate() === right.getDate();
};

const distanceOfTouches = (touches) => {
  if (!touches || touches.length < 2) return 0;
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.sqrt(dx * dx + dy * dy);
};

const pointInRotatedRect = (point, rect) => {
  if (!point || !rect || !rect.w || !rect.h) return false;
  const angle = (-numberValue(rect.rotate, 0) * Math.PI) / 180;
  const dx = point.x - rect.cx;
  const dy = point.y - rect.cy;
  const localX = dx * Math.cos(angle) - dy * Math.sin(angle);
  const localY = dx * Math.sin(angle) + dy * Math.cos(angle);
  return Math.abs(localX) <= rect.w / 2 && Math.abs(localY) <= rect.h / 2;
};

const stickerViewportBounds = (width, height) => ({
  xMin: Math.min(0, 58 - width),
  xMax: Math.max(0, WALL_WIDTH_RPX - 58),
  yMin: Math.min(0, 58 - height),
  yMax: Math.max(0, 980 - 58)
});

const localKey = (boardId) => `${STORAGE_PREFIX}${boardId || "default"}`;
const stripHeavyEntryFields = (entry = {}) => {
  const { mediaDataUrl, inlineMediaUrl, ...rest } = normalizeEntry(entry);
  return rest;
};

const previewEntryForData = (entry = {}) => {
  const { mediaDataUrl, inlineMediaUrl, sourceLocalPath, ...rest } = normalizeEntry(entry);
  return rest;
};

const loadLocalEntries = (boardId) => {
  try {
    const stored = wx.getStorageSync(localKey(boardId));
    return Array.isArray(stored) ? stored.map(normalizeEntry) : [];
  } catch (error) {
    return [];
  }
};

const saveLocalEntries = (boardId, entries) => {
  try {
    const key = localKey(boardId);
    wx.removeStorageSync(key);
    wx.setStorageSync(key, entries.map(stripHeavyEntryFields));
  } catch (error) {
    wx.showToast({ title: "本地缓存空间不足", icon: "none" });
  }
};

const mergeEntries = (...groups) => {
  const map = new Map();
  groups.flat().forEach((item) => {
    if (!item || item.id === undefined || item.id === null) return;
    const entry = normalizeEntry(item);
    const key = String(entry.id);
    const old = map.get(key);
    if (!old) {
      map.set(key, entry);
      return;
    }
    const entryDeleted = isDeletedEntry(entry);
    const oldDeleted = isDeletedEntry(old);
    const entryStamp = entrySyncStamp(entry);
    const oldStamp = entrySyncStamp(old);
    if (entryDeleted || oldDeleted) {
      if (entryStamp >= oldStamp) {
        map.set(key, normalizeEntry({
          ...old,
          ...entry,
          localPath: entryDeleted ? "" : (entry.localPath || old.localPath || ""),
          localPathCreatedAt: entryDeleted ? 0 : Number(entry.localPathCreatedAt || old.localPathCreatedAt || 0),
          localDeviceId: entryDeleted ? "" : String(entry.localDeviceId || old.localDeviceId || ""),
          localPathPersisted: entryDeleted ? false : Boolean(entry.localPathPersisted || old.localPathPersisted)
        }));
      }
      return;
    }
    const mergedMedia = {
      mediaUrl: entry.mediaUrl || old.mediaUrl || "",
      img: entry.img || entry.mediaUrl || old.img || old.mediaUrl || "",
      mediaDataUrl: entry.mediaDataUrl || old.mediaDataUrl || "",
      videoPoster: entry.videoPoster || old.videoPoster || "",
      posterUrl: entry.posterUrl || old.posterUrl || old.videoPoster || ""
    };
    const mergedLocal = {
      localPath: entry.localPath || old.localPath || "",
      localPathCreatedAt: Number(entry.localPathCreatedAt || old.localPathCreatedAt || 0),
      localDeviceId: String(entry.localDeviceId || old.localDeviceId || ""),
      localPathPersisted: Boolean(entry.localPathPersisted || old.localPathPersisted),
      sourceLocalPath: entry.sourceLocalPath || old.sourceLocalPath || "",
      sourceOriginalName: entry.sourceOriginalName || old.sourceOriginalName || "",
      sourceFileType: entry.sourceFileType || old.sourceFileType || "",
      sourceFileSize: Number(entry.sourceFileSize || old.sourceFileSize || 0)
    };
    if (entryStamp >= oldStamp) {
      map.set(key, normalizeEntry({ ...old, ...entry, ...mergedMedia, ...mergedLocal }));
    } else if (!old.mediaUrl && entry.mediaUrl) {
      map.set(key, normalizeEntry({ ...entry, ...old, ...mergedMedia, ...mergedLocal }));
    }
  });
  return Array.from(map.values());
};

const cardHeightForMedia = (mediaHeight, isSticker = false) => Math.round((mediaHeight || 218) + (isSticker ? 0 : CARD_BOTTOM_RPX));

const inlineCardHeight = (mediaHeight, isSticker = false) => `height: ${cardHeightForMedia(mediaHeight, isSticker)}rpx;`;

const inlineAudioCardHeight = (mediaHeight) => `height: ${clampAudioHeight(mediaHeight)}rpx;`;

const inlineMediaHeight = (mediaHeight) => `height: ${Math.round(mediaHeight || 218)}rpx;`;

const inlineCardBoxStyle = (style = {}) => {
  const isSticker = Boolean(style.freeformMediaSize || style.stickerMode);
  const width = clampCardWidth(numberValue(style.cardWidth, MIN_CARD_WIDTH_RPX), isSticker);
  const mediaHeight = numberValue(style.mediaHeight, isSticker ? MIN_STICKER_HEIGHT_RPX : 218);
  const bounds = stylePositionBounds(width, mediaHeight, isSticker);
  const x = clamp(numberValue(style.x, 0), bounds.xMin, bounds.xMax);
  const y = clamp(numberValue(style.y, 0), bounds.yMin, bounds.yMax);
  return `width: ${Math.round(width)}rpx; left: ${Math.round(x)}rpx; top: ${Math.round(y)}rpx;`;
};

const inlineResizeCardStyle = (mediaHeight, cardWidth, x = 0, y = 0, rotate = 0, isSticker = false) => {
  const width = clampCardWidth(cardWidth, isSticker);
  return `${inlineCardHeight(mediaHeight, isSticker)} width: ${Math.round(width)}rpx; left: ${Math.round(x)}rpx; top: ${Math.round(y)}rpx; transform: rotate(${rotate || 0}deg);`;
};

const inlineAudioResizeCardStyle = (mediaHeight, cardWidth, x = 0, y = 0, rotate = 0) => {
  const width = clampAudioWidth(cardWidth);
  return `${inlineAudioCardHeight(mediaHeight)} width: ${Math.round(width)}rpx; left: ${Math.round(x)}rpx; top: ${Math.round(y)}rpx; transform: rotate(${rotate || 0}deg);`;
};

const inlineDragCardStyle = (mediaHeight, cardWidth, x = 0, y = 0, rotate = 0, isSticker = false) => {
  const width = clampCardWidth(cardWidth, isSticker);
  return `${inlineCardHeight(mediaHeight, isSticker)} width: ${Math.round(width)}rpx; left: ${Math.round(x)}rpx; top: ${Math.round(y)}rpx; transform: rotate(${rotate || 0}deg);`;
};

const inlineAudioDragCardStyle = (mediaHeight, cardWidth, x = 0, y = 0, rotate = 0) => {
  const width = clampAudioWidth(cardWidth);
  return `${inlineAudioCardHeight(mediaHeight)} width: ${Math.round(width)}rpx; left: ${Math.round(x)}rpx; top: ${Math.round(y)}rpx; transform: rotate(${rotate || 0}deg);`;
};

const getDecorForEntry = (entry) => {
  const hash = hashNumber(entry.id || entry.createdAt || entry.mediaUrl);
  const mode = hash % 3 === 0 ? "pin" : "tape";
  const pinColors = ["#c94d42", "#d6a93f", "#7b61c9", "#3c78d8", "#4e9d62"];
  return {
    mode,
    pinStyle: `--pin-color: ${pinColors[hash % pinColors.length]}; --pin-left: ${34 + (hash % 30)}%;`
  };
};

const formatCardStyle = (entry) => {
  if (isAudioEntry(entry)) {
    const style = normalizeAudioEntryStyle(entry);
    return `${inlineAudioCardHeight(style.mediaHeight)} ${inlineCardBoxStyle(style)} transform: rotate(${style.rotate || 0}deg);`;
  }
  const style = normalizeEntryStyle(entry);
  return `${inlineCardHeight(style.mediaHeight, entry.isSticker)} ${inlineCardBoxStyle(style)} transform: rotate(${style.rotate || 0}deg);`;
};

const formatMediaStyle = (entry) => {
  const style = isAudioEntry(entry) ? normalizeAudioEntryStyle(entry) : normalizeEntryStyle(entry);
  if (isAudioEntry(entry)) return inlineMediaHeight(style.mediaHeight);
  return inlineMediaHeight(style.mediaHeight);
};

const randomEntryStyle = (order) => {
  const large = Math.random() > 0.68;
  const cardWidth = Math.round(large ? 430 + Math.random() * 180 : MIN_CARD_WIDTH_RPX + Math.random() * 84);
  const aligns = ["flex-start", "center", "flex-end"];
  const rotateSign = Math.random() > 0.5 ? 1 : -1;
  const rotateAmount = 0.55 + Math.random() * 1.85;
  const safeWidth = clamp(cardWidth, MIN_CARD_WIDTH_RPX, MAX_CARD_WIDTH_RPX);
  const size = Math.round(safeWidth / LAYOUT_RPX_RATIO);
  return {
    order,
    rotate: Number((rotateSign * rotateAmount).toFixed(2)),
    scale: 1,
    size,
    cardWidth: safeWidth,
    mediaHeight: mediaHeightForCardWidth(safeWidth),
    span: safeWidth >= WALL_WIDTH_RPX * 0.82 ? 2 : 1,
    align: aligns[Math.floor(Math.random() * aligns.length)],
    layoutUnits: "canonical-v1",
    visualVersion: VISUAL_VERSION
  };
};

const aiDataFromConfig = () => {
  const aiConfig = vision.loadAiConfig();
  return {
    aiProviderIndex: aiConfig.providerIndex,
    aiProviderLabel: aiConfig.providerLabel,
    aiApiKey: aiConfig.apiKey,
    aiEndpoint: aiConfig.endpoint,
    aiModel: aiConfig.model
  };
};

const detailRowsForEntry = (entry = {}) => {
  const detail = entry.detailAnalysis || {};
  return [
    { label: "图像类型", value: detail.kind },
    { label: "主体提示词", value: detail.subject },
    { label: "字体提示词", value: detail.typography },
    { label: "构图提示词", value: detail.layout },
    { label: "色彩提示词", value: detail.color },
    { label: "风格提示词", value: detail.style }
  ].filter((item) => normalizeText(item.value, 120));
};

const previewTagsForEntry = (entry = {}) => mergeVisibleTags((entry.analysis && entry.analysis.tags) || [], entry.customTags || []);
const previewTagItemsForEntry = (entry = {}) => {
  const customTags = normalizeTagList(entry.customTags || []);
  const analysisTags = normalizeTagList((entry.analysis && entry.analysis.tags) || []);
  return uniqueList([
    ...customTags.map((tag) => ({ tag, isCustom: true })),
    ...analysisTags.map((tag) => ({ tag, isCustom: customTags.includes(tag) }))
  ].map((item) => JSON.stringify(item)))
    .map((item) => JSON.parse(item));
};

Page({
  data: {
    config: {},
    userId: "",
    boardId: "",
    isGuestMode: false,
    spaceLabel: "我的私人画布",
    isCoupleSpace: false,
    couple: {},
    hasCoupleInvite: false,
    partnerDraft: "",
    viewDate: "",
    activeDateKey: "",
    activeDateLabel: "",
    week: { number: 1, days: [] },
    weekDays: [],
    entries: [],
    visibleEntries: [],
    wallStyle: "",
    wallHeightRpx: MIN_WALL_HEIGHT_RPX,
    allowPageScroll: false,
    pageStyle: "height: 100%; overflow-y: hidden;",
    activeDayMeta: { hasMood: false, dayMood: "", dayStatus: "", moodTheme: "" },
    anniversaryMeta: { hasAnniversary: false, id: "", title: "", startDate: "", startDateLabel: "", note: "", days: 0, activeIndex: 0, total: 0 },
    anniversaryItems: [],
    anniversaryPresetGroups: ANNIVERSARY_PRESET_GROUPS.map((group) => ({ ...group })),
    moodTheme: "",
    moodThemeClass: "",
    activeCoupleNote: { hasNote: false, selfMood: "", partnerReview: "" },
    expandedDayMoodDate: "",
    showMenu: false,
    showMoodPanel: false,
    showAnniversaryPanel: false,
    moodPanelDateKey: "",
    moodPanelDateLabel: "",
    showCouplePanel: false,
    showAiPanel: false,
    showBackgroundPanel: false,
    showLogs: false,
    showOperationHint: false,
    showCalendarPanel: false,
    showPetMenu: false,
    calendarViewDate: "",
    calendarDraftDate: "",
    calendarMonthLabel: "",
    calendarDays: [],
    expandedTagId: "",
    activeDragId: "",
    activeDragStyle: "",
    activeResizeId: "",
    activeResizeCardStyle: "",
    activeResizeMediaStyle: "",
    dropTargetId: "",
    dragHint: "",
    playingAudioId: "",
    recordingVoice: false,
    voicePanelOpen: false,
    voiceTempPath: "",
    voiceDurationText: "",
    voiceMode: "",
    moodSaving: false,
    moodDraftCleared: false,
    anniversarySaving: false,
    anniversaryDraftCleared: false,
    anniversaryDeleting: false,
    anniversaryComposerOpen: false,
    showAnniversaryWizard: false,
    anniversaryComposerStep: "type",
      editingAnniversaryId: "",
      anniversaryTitle: "",
      anniversaryDate: "",
      anniversaryNote: "",
    logs: [],
    moodPresets: DAY_MOOD_PRESETS,
    statusPresets: DAY_STATUS_PRESETS,
    anniversaryPresets: ANNIVERSARY_PRESETS,
    moodPresetExpanded: false,
    statusPresetExpanded: false,
    anniversaryPresetExpanded: false,
    anniversaryPresetExpandedMap: {},
    moodPresetItems: buildPresetItems(DAY_MOOD_PRESETS, "", "", false, MOOD_COLLAPSED_COUNT),
    statusPresetItems: buildPresetItems(DAY_STATUS_PRESETS, "", "", false, STATUS_COLLAPSED_COUNT),
    anniversaryPresetItems: buildPresetItems(ANNIVERSARY_PRESETS, "", "", false, ANNIVERSARY_COLLAPSED_COUNT),
    moodMoreLabel: `展开全部 ${DAY_MOOD_PRESETS.length} 个`,
    statusMoreLabel: `展开全部 ${DAY_STATUS_PRESETS.length} 个`,
    anniversaryMoreLabel: `展开全部 ${ANNIVERSARY_PRESETS.length} 个`,
    dayMood: "",
    dayStatus: "",
    coupleMood: "",
    coupleReview: "",
    coupleMoodPresetExpanded: false,
    coupleReviewPresetExpanded: false,
    coupleMoodPresetItems: buildPresetItems(COUPLE_MOOD_PRESETS, "", "", false, COUPLE_MOOD_COLLAPSED_COUNT),
    coupleReviewPresetItems: buildPresetItems(COUPLE_REVIEW_PRESETS, "", "", false, COUPLE_REVIEW_COLLAPSED_COUNT),
    coupleMoodMoreLabel: `展开全部 ${COUPLE_MOOD_PRESETS.length} 个`,
    coupleReviewMoreLabel: `展开全部 ${COUPLE_REVIEW_PRESETS.length} 个`,
    aiProviderNames: vision.AI_PROVIDER_PRESETS.map((provider) => provider.label),
    aiProviderIndex: 0,
    aiProviderLabel: vision.AI_PROVIDER_PRESETS[0].label,
    aiApiKey: "",
    aiEndpoint: vision.AI_PROVIDER_PRESETS[0].endpoint,
    aiModel: vision.providerModel(vision.AI_PROVIDER_PRESETS[0], "vision"),
    aiStatus: "",
    backgroundPreset: DEFAULT_BACKGROUND_SETTINGS.preset,
    backgroundImage: "",
    backgroundBlur: DEFAULT_BACKGROUND_SETTINGS.blur,
    backgroundClass: "",
    backgroundFadeClass: "",
    backgroundFadeVisible: false,
    petVisible: true,
    petX: DEFAULT_PET_STATE.x,
    petY: DEFAULT_PET_STATE.y,
    petStyle: petStyleFromState(DEFAULT_PET_STATE),
    petEdgeClass: petEdgeClassFromState(DEFAULT_PET_STATE),
    petOutfitClass: randomPetLookClass(),
    petBubbleText: "",
    petDragging: false,
    petDragLeanClass: "",
    petTouchLock: false,
    petListening: false,
    petSpeaking: false,
    petSleeping: false,
    petSleepHiding: false,
    petActionClass: "",
    petAffection: DEFAULT_PET_MEMORY.affection,
    petAffectionLabel: petAffinityLabel(DEFAULT_PET_MEMORY.affection),
    petStreak: 1,
    petSnackCount: 0,
    preview: null,
    previewPane: "photo",
    previewNote: "",
    previewCustomTag: "",
    previewTags: [],
    previewTagItems: [],
    previewDetailRows: [],
    mobileActiveEntryId: ""
  },

  onLoad() {
    const config = api.loadConfig();
    const hasSession = Boolean(config.userId && config.authToken);
    const todayKey = formatDateKey(new Date());
      const boardId = hasSession ? config.userId : `guest-${getLocalDeviceId()}`;
      const cachedEntries = loadLocalEntries(boardId);
      const backgroundSettings = loadBackgroundSettings(boardId);
      const petState = loadPetState(boardId);
      const petMemory = loadPetMemory(boardId);
      savePetMemory(boardId, petMemory);
      this.data.entries = cachedEntries;
      this.setData({
        config,
        userId: hasSession ? config.userId : "",
        boardId,
        isGuestMode: !hasSession,
        showOperationHint: false,
        ...backgroundDataFromSettings(backgroundSettings),
        petVisible: petState.visible,
        petX: petState.x,
        petY: petState.y,
        petStyle: petStyleFromState(petState),
        petEdgeClass: petEdgeClassFromState(petState),
        petOutfitClass: randomPetLookClass(this.data.petOutfitClass),
        ...petMemoryData(petMemory),
        ...aiDataFromConfig(),
        viewDate: todayKey,
        activeDateKey: todayKey,
        activeDateLabel: dayLabel(todayKey)
      });
    this.refreshWeek();
    this.refreshSpaceState();
    this.resumePendingDeleteRetries(cachedEntries);
    this.resumePendingUploadRetries(cachedEntries);
    if (hasSession) {
      this.pullEntries();
      setTimeout(() => this.syncLocalMetadataBacklog(cachedEntries), 900);
    }
    this.setupRecorder();
    this.scheduleWallRectCapture();
  },

  onShow() {
    this.startRealtimeSync();
    this.startPetAutoBubble();
    this.refreshPetSleepState();
    this.startPetSleepClock();
  },

  onHide() {
    this.stopAudioPlayback();
    this.stopPetSpeech();
    this.stopPetAutoBubble();
    this.stopPetSleepClock();
    this.stopRealtimeSync();
  },

  onUnload() {
    this.stopAudioPlayback();
    this.stopPetSpeech();
    this.stopPetAutoBubble();
    this.stopPetSleepClock();
    this.stopRealtimeSync();
  },

  onPullDownRefresh() {
    const tasks = [];
    if (!isEntrySyncDisabled()) tasks.push(this.pullEntries());
    Promise.all(tasks)
      .finally(() => wx.stopPullDownRefresh());
  },

  startRealtimeSync() {
    this.stopRealtimeSync();
    if (isEntrySyncDisabled()) return;
    this.realtimeSyncTimer = setInterval(() => {
      const config = api.loadConfig();
      if (!config.userId || !config.authToken) return;
      if (this.data.activeDragId || this.data.activeResizeId || this.dragState || this.resizeState) return;
      this.pullEntries({ silent: true });
      }, 18000);
  },

  stopRealtimeSync() {
    if (this.realtimeSyncTimer) {
      clearInterval(this.realtimeSyncTimer);
      this.realtimeSyncTimer = null;
    }
  },

  syncLocalMetadataBacklog(entries = this.data.entries) {
    if (isEntrySyncDisabled() || this.data.isGuestMode) return;
    const candidates = (entries || [])
      .filter((entry) => entry && !isDeletedEntry(entry))
      .filter((entry) => !entry.syncUpdatedAt || entry.localOnlyMedia || entry.hasLocalAsset)
        .slice(0, 18);
    candidates.forEach((entry, index) => {
      setTimeout(() => {
        const latest = this.data.entries.find((item) => String(item.id) === String(entry.id)) || entry;
        this.pushEntry(latest, "meta").catch(() => {});
      }, 180 * index);
    });
  },

  setEntries(entries, persist = true, extraState = {}) {
    const normalized = entries.map(normalizeEntry);
    this.data.entries = normalized;
    if (extraState && Object.keys(extraState).length) {
      this.setData(extraState);
    }
    if (persist) {
      saveLocalEntries(this.data.boardId, normalized);
      if (!isEntrySyncDisabled()) {
        this.resumePendingDeleteRetries(normalized);
        this.resumePendingUploadRetries(normalized);
      }
    }
    this.updateVisibleEntries();
  },

  refreshWeek() {
    const date = parseDateKey(this.data.viewDate);
    const week = getWeek(date);
    this.setData({
      week,
      activeDateLabel: dayLabel(this.data.activeDateKey),
      petOutfitClass: randomPetLookClass(this.data.petOutfitClass),
      calendarDays: this.data.showCalendarPanel ? this.buildCalendarDays(this.data.calendarViewDate || this.data.viewDate) : this.data.calendarDays
    });
    this.updateVisibleEntries();
  },

  markerStateForDate(dateKey) {
    const hasMood = this.data.entries.some((entry) => (
      !isDeletedEntry(entry)
      && String(entry.kind || entry.mediaType || "") === "day-meta"
      && entry.dateKey === dateKey
      && Boolean(entry.dayMood || entry.dayStatus)
    ));
    const hasAnniversary = this.data.entries.some((entry) => (
      !isDeletedEntry(entry)
      && String(entry.kind || entry.mediaType || "") === "anniversary-meta"
      && sameMonthDay(dateKey, String(entry.startDate || entry.dateKey || ""))
    ));
    const hasMedia = this.data.entries.some((entry) => {
      const kind = String(entry.kind || entry.mediaType || "");
      return !isDeletedEntry(entry)
        && kind !== "day-meta"
        && kind !== "anniversary-meta"
        && kind !== "anniversary-active"
        && kind !== "couple-note"
        && entry.dateKey === dateKey;
    });
    return { hasMood, hasAnniversary, hasMedia };
  },

  buildCalendarDays(dateKey, draftDate = this.data.calendarDraftDate || this.data.activeDateKey) {
    const base = parseDateKey(dateKey || this.data.activeDateKey || formatDateKey(new Date()));
    const year = base.getFullYear();
    const month = base.getMonth();
    const first = new Date(year, month, 1);
    const firstOffset = first.getDay();
    const total = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstOffset; i += 1) {
      cells.push({ key: `blank-${i}`, isBlank: true });
    }
    for (let day = 1; day <= total; day += 1) {
      const current = new Date(year, month, day);
      const currentKey = formatDateKey(current);
      cells.push({
        key: currentKey,
        dateKey: currentKey,
        num: day,
        name: WEEKDAY_NAMES[current.getDay()],
        isToday: currentKey === formatDateKey(new Date()),
        isActive: currentKey === draftDate,
        ...this.markerStateForDate(currentKey)
      });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ key: `blank-tail-${cells.length}`, isBlank: true });
    }
    return cells;
  },

  openCalendarPanel() {
    const calendarViewDate = this.data.activeDateKey || this.data.viewDate || formatDateKey(new Date());
    this.setData(closedFloatingPanelState({
      showCalendarPanel: true,
      calendarViewDate,
      calendarDraftDate: this.data.activeDateKey || calendarViewDate,
      calendarMonthLabel: monthLabel(calendarViewDate),
      calendarDays: this.buildCalendarDays(calendarViewDate, this.data.activeDateKey || calendarViewDate)
    }));
  },

  closeCalendarPanel() {
    this.setData({ showCalendarPanel: false });
  },

  changeCalendarMonth(delta = 0) {
    const base = parseDateKey(this.data.calendarViewDate || this.data.activeDateKey || formatDateKey(new Date()));
    base.setMonth(base.getMonth() + delta, 1);
    const calendarViewDate = formatDateKey(base);
    this.setData({
      calendarViewDate,
      calendarMonthLabel: monthLabel(calendarViewDate),
      calendarDays: this.buildCalendarDays(calendarViewDate, this.data.calendarDraftDate)
    });
  },

  prevCalendarMonth() {
    this.changeCalendarMonth(-1);
  },

  nextCalendarMonth() {
    this.changeCalendarMonth(1);
  },

  selectCalendarDay(event) {
    const calendarDraftDate = event.currentTarget.dataset.key;
    if (!calendarDraftDate) return;
    this.setData({
      calendarDraftDate,
      calendarDays: this.buildCalendarDays(this.data.calendarViewDate || calendarDraftDate, calendarDraftDate)
    });
  },

  confirmCalendarDate() {
    const activeDateKey = this.data.calendarDraftDate || this.data.activeDateKey;
    if (!activeDateKey) return;
    this.setData(closedFloatingPanelState({
      activeDateKey,
      viewDate: activeDateKey,
      calendarViewDate: activeDateKey,
      calendarDraftDate: activeDateKey,
      calendarMonthLabel: monthLabel(activeDateKey),
      activeDateLabel: dayLabel(activeDateKey),
      mobileActiveEntryId: ""
    }));
    this.refreshWeek();
  },

  refreshSpaceState() {
    const config = api.loadConfig();
    const hasSession = Boolean(config.userId && config.authToken);
    const boardId = hasSession ? config.userId : (this.data.boardId || `guest-${getLocalDeviceId()}`);
    const isCoupleSpace = false;
    if (hasSession && config.boardId && config.boardId !== config.userId) {
      api.saveConfig({ ...config, boardId: config.userId });
    }
    const backgroundSettings = loadBackgroundSettings(boardId);
    const petState = loadPetState(boardId);
    const petMemory = loadPetMemory(boardId);
    savePetMemory(boardId, petMemory);
    this.setData({
      config,
      userId: hasSession ? config.userId : "",
      boardId,
      isGuestMode: !hasSession,
      isCoupleSpace,
      couple: {},
      hasCoupleInvite: false,
      showCouplePanel: false,
      ...backgroundDataFromSettings(backgroundSettings),
      petVisible: petState.visible,
      petX: petState.x,
      petY: petState.y,
      petStyle: petStyleFromState(petState),
      petEdgeClass: petEdgeClassFromState(petState),
      ...petMemoryData(petMemory),
      ...aiDataFromConfig(),
      spaceLabel: !hasSession ? "游客本地画布" : "个人灵感画布"
    });
  },

  setDataWithMoodBackgroundTransition(nextState = {}) {
    const oldClass = String(this.data.moodThemeClass || "");
    const nextClass = String(nextState.moodThemeClass || "");
    if (Object.prototype.hasOwnProperty.call(nextState, "moodThemeClass") && oldClass !== nextClass) {
      if (this.backgroundFadeTimer) clearTimeout(this.backgroundFadeTimer);
      this.setData({
        backgroundFadeClass: oldClass,
        backgroundFadeVisible: true
      });
      this.backgroundFadeTimer = setTimeout(() => {
        this.setData({ backgroundFadeVisible: false, backgroundFadeClass: "" });
        this.backgroundFadeTimer = null;
      }, 560);
    }
    this.setData(nextState);
  },

    getRpxRatio() {
      const info = wx.getWindowInfo ? wx.getWindowInfo() : (wx.getSystemInfoSync ? wx.getSystemInfoSync() : { windowWidth: 375 });
      return Number(info.windowWidth || 375) / 750;
    },
 
    getViewportHeightRpx() {
      const info = wx.getWindowInfo ? wx.getWindowInfo() : (wx.getSystemInfoSync ? wx.getSystemInfoSync() : { windowWidth: 375, windowHeight: 812 });
      const ratio = Number(info.windowWidth || 375) / 750 || 0.5;
      return Math.round(Number(info.windowHeight || 812) / Math.max(ratio, 0.01));
    },

  getCurrentWallHeightRpx(fallback = MIN_WALL_HEIGHT_RPX) {
    return Math.max(
      MIN_WALL_HEIGHT_RPX,
      numberValue(this.data.wallHeightRpx, 0),
      numberValue(fallback, 0)
    );
  },

  shouldAllowPageScroll(wallHeight) {
    const viewportHeight = this.getViewportHeightRpx();
    const visibleWallRoom = Math.max(520, viewportHeight - 560);
    return numberValue(wallHeight, MIN_WALL_HEIGHT_RPX) > visibleWallRoom + 120;
  },

  getCardPositionBounds(cardWidth, mediaHeight, isSticker = false, total = this.getDayMediaEntries().length) {
    const width = clampCardWidth(cardWidth, isSticker);
    const height = cardHeightForMedia(mediaHeight, isSticker);
    const safeMaxY = Math.max(0, this.getSafeCardMaxY(height, total) - height);
    const currentWallMaxY = Math.max(
      safeMaxY,
      this.getCurrentWallHeightRpx(safeMaxY + height + 120) - height,
      MIN_WALL_HEIGHT_RPX - height
    );
    if (isSticker) {
      return {
        xMin: 0,
        xMax: Math.max(0, WALL_WIDTH_RPX - width),
        yMin: 0,
        yMax: Math.max(0, currentWallMaxY + WALL_GROW_BUFFER_RPX)
      };
    }
    return {
      xMin: 0,
      xMax: Math.max(0, WALL_WIDTH_RPX - width),
      yMin: 0,
      yMax: Math.max(0, currentWallMaxY + WALL_GROW_BUFFER_RPX)
    };
  },

  clampCardPosition(x, y, cardWidth, mediaHeight, isSticker = false, total = this.getDayMediaEntries().length) {
    const bounds = this.getCardPositionBounds(cardWidth, mediaHeight, isSticker, total);
    return {
      x: clamp(numberValue(x, 0), bounds.xMin, bounds.xMax),
      y: clamp(numberValue(y, 0), bounds.yMin, bounds.yMax)
    };
  },

  clearPendingLongPress() {
    if (this.longPressTimer) {
      clearTimeout(this.longPressTimer);
      this.longPressTimer = null;
    }
  },

  scheduleLongPressDelete(id, touch, preferredId) {
    this.clearPendingLongPress();
    if (!touch || !id) return;
    const startX = numberValue(touch.clientX, 0);
    const startY = numberValue(touch.clientY, 0);
    this.longPressState = { id: String(id), startX, startY, preferredId: String(preferredId || id) };
    this.longPressTimer = setTimeout(() => {
      const state = this.longPressState;
      this.clearPendingLongPress();
      if (!state || this.dragState?.moved || this.resizeState?.moved || Date.now() < numberValue(this.suppressDeleteUntil, 0)) return;
      this.onCardLongPress({
        currentTarget: { dataset: { id: state.id } },
        changedTouches: [{ clientX: state.startX, clientY: state.startY }]
      });
    }, 860);
  },

  scheduleWallRectCapture() {
    if (this.wallRectTimer) clearTimeout(this.wallRectTimer);
    this.wallRectTimer = setTimeout(() => {
      this.wallRectTimer = null;
      this.captureWallRect();
    }, 24);
  },

  captureWallRect() {
    return new Promise((resolve) => {
      wx.createSelectorQuery()
        .in(this)
        .select(".wall")
        .boundingClientRect((rect) => {
          if (rect) this.wallRectPx = rect;
          resolve(rect || null);
        })
        .exec();
    });
  },

  getWallPointFromTouch(touch) {
    if (!touch) return null;
    const ratio = this.getRpxRatio();
    const fallbackLeft = 26 * ratio;
    const wallRect = this.wallRectPx || { left: fallbackLeft, top: 0 };
    return {
      x: (numberValue(touch.clientX, 0) - numberValue(wallRect.left, fallbackLeft)) / ratio,
      y: (numberValue(touch.clientY, 0) - numberValue(wallRect.top, 0)) / ratio
    };
  },

  getEntryTouchRect(entry) {
    const style = normalizeEntryStyle(entry);
    const isSticker = isStickerEntry(entry);
    const width = clampCardWidth(style.cardWidth, isSticker);
    const height = cardHeightForMedia(style.mediaHeight, isSticker);
    const inset = isSticker
      ? {
        left: Math.min(28, Math.max(8, Math.round(width * 0.12))),
        right: Math.min(28, Math.max(8, Math.round(width * 0.12))),
        top: Math.min(24, Math.max(6, Math.round(height * 0.1))),
        bottom: Math.min(24, Math.max(6, Math.round(height * 0.1)))
      }
      : { left: 0, right: 0, top: 0, bottom: 0 };
    const safeWidth = Math.max(46, width - inset.left - inset.right);
    const safeHeight = Math.max(46, height - inset.top - inset.bottom);
    const x = numberValue(style.x, 0) + inset.left;
    const y = numberValue(style.y, 0) + inset.top;
    return {
      id: String(entry.id),
      isSticker,
      x,
      y,
      w: safeWidth,
      h: safeHeight,
      cx: x + safeWidth / 2,
      cy: y + safeHeight / 2,
      rotate: numberValue(style.rotate, 0)
    };
  },

  resolveTouchTargetId(touch, preferredId = "") {
    const point = this.getWallPointFromTouch(touch);
    if (!point) return String(preferredId || "");
    const preferredEntry = preferredId
      ? this.data.visibleEntries.find((entry) => String(entry.id) === String(preferredId))
      : null;
    if (preferredEntry) {
      const preferredRect = this.getEntryTouchRect(preferredEntry);
      if (pointInRotatedRect(point, preferredRect)) {
        return String(preferredId);
      }
    }
    const candidates = this.data.visibleEntries
      .filter((entry) => entry && entry.id !== undefined && entry.id !== null)
      .map((entry) => {
        const rect = this.getEntryTouchRect(entry);
        if (!pointInRotatedRect(point, rect)) return null;
        const dx = point.x - rect.cx;
        const dy = point.y - rect.cy;
        const normalizedDistance = Math.sqrt(
          ((dx / Math.max(rect.w / 2, 1)) ** 2) + ((dy / Math.max(rect.h / 2, 1)) ** 2)
        );
        const areaBias = (rect.w * rect.h) / 100000;
        const preferredBias = String(rect.id) === String(preferredId || "") ? -0.12 : 0;
        return {
          id: rect.id,
          isSticker: rect.isSticker,
          score: normalizedDistance + areaBias + preferredBias,
          area: rect.w * rect.h
        };
      })
      .filter(Boolean);
    const scopedCandidates = candidates.some((item) => item.isSticker)
      ? candidates.filter((item) => item.isSticker)
      : candidates;
    scopedCandidates.sort((a, b) => a.score - b.score || a.area - b.area);
    return scopedCandidates.length ? String(scopedCandidates[0].id) : String(preferredId || "");
  },

  getDayMediaEntries(entries = this.data.entries) {
    return entries
      .filter((entry) => {
        const kind = String(entry.kind || entry.mediaType || "");
        return !isDeletedEntry(entry)
          && kind !== "day-meta"
          && kind !== "anniversary-meta"
          && kind !== "anniversary-active"
          && kind !== "couple-note"
          && entry.dateKey === this.data.activeDateKey;
      })
      .sort((a, b) => Number(a.style.order || a.createdAt || 0) - Number(b.style.order || b.createdAt || 0));
  },

  getRenderedEntry(id) {
    const key = String(id || "");
    return this.data.visibleEntries.find((item) => String(item.id) === key)
      || this.data.entries.find((item) => String(item.id) === key && !isDeletedEntry(item))
      || null;
  },

  getDefaultCardPosition(entry, index, style) {
    const width = clampCardWidth(numberValue(style.cardWidth, MIN_CARD_WIDTH_RPX), isStickerEntry(entry));
    const height = cardHeightForMedia(style.mediaHeight, isStickerEntry(entry));
    const isWide = width > WALL_WIDTH_RPX * 0.62;
    if (isWide) {
      return {
        x: Math.round((WALL_WIDTH_RPX - width) / 2),
        y: Math.round(index * (height + COLLISION_GAP_RPX + 18))
      };
    }
    const col = index % 2;
    const row = Math.floor(index / 2);
    const hash = hashNumber(entry.id || entry.createdAt || index);
    const wobbleX = (hash % 15) - 7;
    const wobbleY = ((hash >> 4) % 23) - 8;
    return {
      x: clamp(col === 0 ? wobbleX : WALL_WIDTH_RPX - width + wobbleX, 0, Math.max(0, WALL_WIDTH_RPX - width)),
      y: Math.max(0, row * (height + COLLISION_GAP_RPX + 34) + wobbleY)
    };
  },

  getSafeCardMaxY(cardHeight = 300, total = this.getDayMediaEntries().length) {
    const count = Math.max(1, Number(total) || 1);
    const rows = Math.max(1, Math.ceil(count / 2));
    const rowRoom = clamp(numberValue(cardHeight, 300) + COLLISION_GAP_RPX + 116, 330, 640);
    return Math.round(Math.max(820, rows * rowRoom + 420));
  },

  rectsOverlap(a, b) {
    return !(
      a.x + a.w + COLLISION_GAP_RPX <= b.x
      || b.x + b.w + COLLISION_GAP_RPX <= a.x
      || a.y + a.h + COLLISION_GAP_RPX <= b.y
      || b.y + b.h + COLLISION_GAP_RPX <= a.y
    );
  },

  isRectFree(rect, placed) {
    return placed.every((item) => !this.rectsOverlap(rect, item));
  },

  getOverlappingRects(rect, placed) {
    return placed.filter((item) => this.rectsOverlap(rect, item));
  },

  resolveCollisionFreeRect(rect, placed, safeMaxY = Infinity, preferredSlots = []) {
    const maxX = Math.max(0, WALL_WIDTH_RPX - rect.w);
    const maxSafeY = Number.isFinite(Number(safeMaxY)) ? Math.max(0, Number(safeMaxY)) : Infinity;
    const placedBottom = placed.reduce((max, item) => Math.max(max, numberValue(item.y, 0) + numberValue(item.h, 0)), 0);
    const searchMaxY = Number.isFinite(maxSafeY)
      ? Math.max(maxSafeY, placedBottom + rect.h + COLLISION_GAP_RPX, numberValue(rect.y, 0) + rect.h * 3 + 480)
      : Math.max(placedBottom + rect.h + 960, numberValue(rect.y, 0) + rect.h * 6 + 1400);
    const original = {
      x: clamp(rect.x, 0, maxX),
      y: clamp(rect.y, 0, searchMaxY),
      w: rect.w,
      h: rect.h
    };
    if (this.isRectFree(original, placed)) return original;

    const gap = COLLISION_GAP_RPX;
    const colliders = this.getOverlappingRects(original, placed);
    const blockers = colliders.length ? colliders : placed;
    const candidateMap = new Map();
    const pushCandidate = (x, y, bias = 0) => {
      const item = {
        x: Math.round(clamp(x, 0, maxX)),
        y: Math.round(clamp(y, 0, searchMaxY)),
        w: original.w,
        h: original.h,
        bias
      };
      const key = `${item.x}:${item.y}`;
      const current = candidateMap.get(key);
      if (!current || item.bias < current.bias) candidateMap.set(key, item);
    };

    pushCandidate(original.x, original.y);
    preferredSlots.forEach((slot) => {
      if (!slot) return;
      pushCandidate(slot.x, slot.y, -260);
      pushCandidate(slot.x + slot.w - original.w, slot.y, -180);
    });
    blockers.forEach((blocker) => {
      pushCandidate(original.x, blocker.y - original.h - gap);
      pushCandidate(original.x, blocker.y + blocker.h + gap);
      pushCandidate(blocker.x - original.w - gap, original.y);
      pushCandidate(blocker.x + blocker.w + gap, original.y);
      pushCandidate(blocker.x - original.w - gap, blocker.y);
      pushCandidate(blocker.x + blocker.w + gap, blocker.y);
      pushCandidate(blocker.x, blocker.y - original.h - gap);
      pushCandidate(blocker.x, blocker.y + blocker.h + gap);
      pushCandidate(blocker.x + blocker.w - original.w, blocker.y - original.h - gap);
      pushCandidate(blocker.x + blocker.w - original.w, blocker.y + blocker.h + gap);
    });

    const xAnchors = [
      original.x,
      0,
      maxX,
      (WALL_WIDTH_RPX - original.w) / 2,
      ...placed.flatMap((blocker) => [
        blocker.x - original.w - gap,
        blocker.x + blocker.w + gap,
        blocker.x,
        blocker.x + blocker.w - original.w
      ])
    ];
    const yStep = Math.max(38, Math.round(Math.min(96, original.h * 0.24)));
    const localRadius = Math.max(360, original.h * 1.35);
    for (let offset = 0; offset <= localRadius; offset += yStep) {
      xAnchors.forEach((x) => {
        pushCandidate(x, original.y - offset);
        pushCandidate(x, original.y + offset);
      });
    }
    for (let y = 0; y <= searchMaxY; y += Math.max(56, yStep)) {
      xAnchors.forEach((x) => pushCandidate(x, y));
    }

    const score = (item) => {
      const dx = Math.abs(item.x - original.x);
      const dy = Math.abs(item.y - original.y);
      const downward = Math.max(0, item.y - original.y);
      const outOfLocalPenalty = dy > localRadius ? (dy - localRadius) * 1.8 : 0;
      return dx * 0.82 + dy * 1.16 + downward * 1.15 + outOfLocalPenalty + numberValue(item.bias, 0);
    };
    const valid = Array.from(candidateMap.values())
      .filter((item) => this.isRectFree(item, placed))
      .sort((a, b) => score(a) - score(b));
    if (valid[0]) return valid[0];

    const fallbackXs = Array.from(new Set(xAnchors.map((x) => Math.round(clamp(x, 0, maxX)))));
    const fallbackStep = Math.max(34, Math.round(Math.min(92, original.h * 0.22)));
    const fallbackStart = Math.max(0, original.y - original.h - gap);
    const fallbackMaxY = Math.max(searchMaxY, placedBottom + original.h * 5 + 1200);
    for (let y = fallbackStart; y <= fallbackMaxY; y += fallbackStep) {
      const yValue = Math.round(y);
      const free = fallbackXs
        .map((x) => ({ x, y: yValue, w: original.w, h: original.h }))
        .filter((item) => this.isRectFree(item, placed))
        .sort((a, b) => score(a) - score(b));
      if (free[0]) return free[0];
    }

    return original;
  },

  resolveLocalDisplacement(rect, priorityRect, placed, safeMaxY = Infinity, preferredSlots = []) {
    const maxX = Math.max(0, WALL_WIDTH_RPX - rect.w);
    const maxSafeY = Number.isFinite(Number(safeMaxY)) ? Math.max(0, Number(safeMaxY)) : Infinity;
    const original = {
      x: clamp(rect.x, 0, maxX),
      y: clamp(rect.y, 0, maxSafeY),
      w: rect.w,
      h: rect.h
    };
    const gap = COLLISION_GAP_RPX;
    const localMaxY = Math.min(
      maxSafeY,
      Math.max(original.y, priorityRect.y) + Math.max(original.h, priorityRect.h) + 150
    );
    const localMinY = Math.max(0, Math.min(original.y, priorityRect.y) - Math.max(original.h, priorityRect.h) - 150);
    const rawCandidates = [
      ...preferredSlots.flatMap((slot) => slot ? [
        { x: slot.x, y: slot.y, bias: -260 },
        { x: slot.x + slot.w - original.w, y: slot.y, bias: -180 }
      ] : []),
      { x: original.x, y: priorityRect.y - original.h - gap, bias: -80 },
      { x: priorityRect.x - original.w - gap, y: original.y, bias: -40 },
      { x: priorityRect.x + priorityRect.w + gap, y: original.y, bias: -40 },
      { x: priorityRect.x - original.w - gap, y: priorityRect.y, bias: -25 },
      { x: priorityRect.x + priorityRect.w + gap, y: priorityRect.y, bias: -25 },
      { x: original.x, y: original.y - Math.max(96, original.h * 0.45), bias: -20 },
      { x: original.x, y: priorityRect.y + priorityRect.h + gap, bias: 70 },
      { x: original.x, y: original.y + Math.max(96, original.h * 0.45), bias: 85 }
    ];
    const candidates = rawCandidates
      .map((item) => ({
        x: clamp(item.x, 0, maxX),
        y: clamp(item.y, localMinY, localMaxY),
        w: original.w,
        h: original.h,
        bias: numberValue(item.bias, 0)
      }))
      .filter((item, index, source) => source.findIndex((other) => (
        Math.round(other.x) === Math.round(item.x) && Math.round(other.y) === Math.round(item.y)
      )) === index);
    const valid = candidates
      .filter((item) => this.isRectFree(item, placed))
      .sort((a, b) => {
        const score = (item) => {
          const dx = Math.abs(item.x - original.x);
          const dy = Math.abs(item.y - original.y);
          const downward = Math.max(0, item.y - original.y);
          return dx * 0.9 + dy * 1.15 + downward * 1.1 + numberValue(item.bias, 0);
        };
        return score(a) - score(b);
      });
    return valid[0] || this.resolveCollisionFreeRect(original, placed, maxSafeY, preferredSlots);
  },

  resolveNearbyRect(rect, placed, maxY = Infinity) {
    const maxX = Math.max(0, WALL_WIDTH_RPX - rect.w);
    const maxSafeY = Number.isFinite(Number(maxY)) ? Math.max(0, Number(maxY)) : Infinity;
    const anchor = {
      x: clamp(rect.x, 0, maxX),
      y: clamp(rect.y, 0, maxSafeY),
      w: rect.w,
      h: rect.h
    };
    if (this.isRectFree(anchor, placed)) return anchor;

    const uniqueNumbers = (values) => Array.from(new Set(values
      .map((value) => Math.round(Number(value)))
      .filter((value) => Number.isFinite(value))));

    const xValues = [
      anchor.x,
      0,
      maxX,
      (WALL_WIDTH_RPX - rect.w) / 2
    ];
    const yValues = [
      anchor.y,
      anchor.y - rect.h * 0.55,
      anchor.y + rect.h * 0.55,
      anchor.y - rect.h - COLLISION_GAP_RPX,
      anchor.y + rect.h + COLLISION_GAP_RPX
    ];

    placed.forEach((item) => {
      xValues.push(
        item.x - rect.w - COLLISION_GAP_RPX,
        item.x + item.w + COLLISION_GAP_RPX,
        item.x,
        item.x + item.w - rect.w
      );
      yValues.push(
        item.y,
        item.y + item.h - rect.h,
        item.y - rect.h - COLLISION_GAP_RPX,
        item.y + item.h + COLLISION_GAP_RPX,
        item.y - rect.h * 0.55,
        item.y + rect.h * 0.55
      );
    });

    const xs = uniqueNumbers(xValues).map((value) => clamp(value, 0, maxX));
    const step = Math.max(96, Math.round((rect.h + COLLISION_GAP_RPX) * 0.58));
    for (let offset = step; offset <= step * 4; offset += step) {
      yValues.push(anchor.y - offset, anchor.y + offset);
    }
    const ys = uniqueNumbers(yValues).map((value) => clamp(value, 0, maxSafeY));
    const candidates = [];
    xs.forEach((x) => {
      ys.forEach((y) => {
        candidates.push({ x, y, w: rect.w, h: rect.h });
      });
    });

    const nearLimit = anchor.y + Math.max(240, rect.h * 0.86);
    const valid = candidates
      .filter((item) => item.y <= maxSafeY)
      .filter((item) => this.isRectFree(item, placed))
      .filter((item) => item.y <= nearLimit || item.y <= anchor.y)
      .sort((a, b) => {
        const score = (item) => {
          const dx = Math.abs(item.x - anchor.x);
          const dy = Math.abs(item.y - anchor.y);
          const downward = Math.max(0, item.y - anchor.y);
          const farDownPenalty = downward > rect.h * 1.15 ? downward * 1.1 : 0;
          return dx * 0.78 + dy * 1.2 + downward * 0.75 + farDownPenalty;
        };
        const scoreA = score(a);
        const scoreB = score(b);
        return scoreA - scoreB;
      });

    if (valid.length) return valid[0];

    const relaxed = candidates
      .filter((item) => item.y <= Math.min(nearLimit, maxSafeY))
      .sort((a, b) => {
        const scoreA = Math.abs(a.x - anchor.x) + Math.abs(a.y - anchor.y) * 1.25;
        const scoreB = Math.abs(b.x - anchor.x) + Math.abs(b.y - anchor.y) * 1.25;
        return scoreA - scoreB;
      });

    if (relaxed.length) return relaxed[0];

    return anchor;
  },

  settleDayEntries(dayEntries = [], priorityId = "", priorityOriginRect = null) {
    const originalOrder = dayEntries.map((entry) => String(entry.id));
    const placed = [];
    const floatingRects = [];
    const settledMap = new Map();
    const stickerEntries = dayEntries.filter((entry) => isStickerEntry(entry));
    const regularEntries = dayEntries.filter((entry) => !isStickerEntry(entry));

    const buildBox = (entry) => {
      const rawStyle = entry.style || {};
      let style = normalizeEntryStyle(entry);
      if (isAudioEntry(entry)) {
        style = {
          ...style,
          cardWidth: clamp(numberValue(style.cardWidth, 420), 320, 680),
          mediaHeight: clamp(numberValue(style.mediaHeight, 72), 62, 104),
          rotate: numberValue(style.rotate, 0) * 0.35,
          span: 1
        };
      }
      const hasSavedPosition = rawStyle.userPlaced
        || rawStyle.manualPosition
        || Number.isFinite(Number(rawStyle.x))
        || Number.isFinite(Number(rawStyle.y));
      const defaults = hasSavedPosition
        ? { x: numberValue(style.x, 0), y: numberValue(style.y, 0) }
        : this.getDefaultCardPosition(entry, originalOrder.indexOf(String(entry.id)), style);
      const isSticker = isStickerEntry(entry);
      const width = clampCardWidth(numberValue(style.cardWidth, MIN_CARD_WIDTH_RPX), isSticker);
      const height = cardHeightForMedia(style.mediaHeight, isSticker);
      const bounds = this.getCardPositionBounds(width, style.mediaHeight, isSticker, dayEntries.length);
      const safeMaxY = Math.max(0, this.getSafeCardMaxY(height, dayEntries.length) - height);
      let rect = {
        x: clamp(defaults.x, bounds.xMin, bounds.xMax),
        y: hasSavedPosition
          ? clamp(numberValue(defaults.y, 0), bounds.yMin, bounds.yMax)
          : clamp(defaults.y, bounds.yMin, Math.min(bounds.yMax, safeMaxY)),
        w: width,
        h: height
      };
      return { rect, style, safeMaxY };
    };

    const settleEntry = (entry, rect, style) => normalizeEntry({
      ...entry,
      style: {
        ...style,
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        cardWidth: Math.round(rect.w),
        mediaHeight: style.mediaHeight,
        span: rect.w >= WALL_WIDTH_RPX * 0.82 ? 2 : 1,
        visualVersion: VISUAL_VERSION
      }
    });

    const placeSticker = (entry) => {
      const box = buildBox(entry);
      floatingRects.push(box.rect);
      settledMap.set(String(entry.id), settleEntry(entry, box.rect, box.style));
    };

    if (priorityId) {
      const priorityEntry = regularEntries.find((entry) => String(entry.id) === String(priorityId));
      if (priorityEntry) {
        const priorityBox = buildBox(priorityEntry);
        const priorityRect = priorityBox.rect;
        placed.push(priorityRect);
        settledMap.set(String(priorityEntry.id), settleEntry(priorityEntry, priorityRect, priorityBox.style));

        regularEntries.forEach((entry) => {
          if (String(entry.id) === String(priorityId)) return;
          const box = buildBox(entry);
          let rect = box.rect;
          if (!this.isRectFree(rect, placed)) {
            const nearbyBlockers = placed.filter((item) => Math.abs(item.y - rect.y) < rect.h + priorityRect.h + 160);
            const preferredSlots = priorityOriginRect ? [priorityOriginRect] : [];
            rect = this.resolveLocalDisplacement(rect, priorityRect, nearbyBlockers.length ? nearbyBlockers : placed, box.safeMaxY, preferredSlots);
            if (!this.isRectFree(rect, placed)) {
              rect = this.resolveCollisionFreeRect(rect, placed, box.safeMaxY, preferredSlots);
            }
          }
          placed.push(rect);
          settledMap.set(String(entry.id), settleEntry(entry, rect, box.style));
        });

        stickerEntries.forEach(placeSticker);
        const entries = dayEntries.map((entry) => settledMap.get(String(entry.id)) || entry);
        const wallHeight = Math.max(680, ...[...placed, ...floatingRects].map((rect) => rect.y + rect.h + 120));
        return { entries, wallHeight: Math.round(wallHeight) };
      }
    }

    regularEntries.forEach((entry) => {
      const box = buildBox(entry);
      const rect = this.resolveNearbyRect(box.rect, placed, box.safeMaxY);
      placed.push(rect);
      settledMap.set(String(entry.id), settleEntry(entry, rect, box.style));
    });
    stickerEntries.forEach(placeSticker);

    const entries = dayEntries.map((entry) => settledMap.get(String(entry.id)) || entry);
    const wallHeight = Math.max(680, ...[...placed, ...floatingRects].map((rect) => rect.y + rect.h + 120));
    return { entries, wallHeight: Math.round(wallHeight) };
  },

  getDisplayLayout(dayEntries = []) {
    const originalOrder = dayEntries.map((entry) => String(entry.id));
    const entries = dayEntries.map((entry) => {
      const rawStyle = entry.style || {};
      let style = normalizeEntryStyle(entry);
      if (isAudioEntry(entry)) {
        style = {
          ...style,
          cardWidth: clamp(numberValue(style.cardWidth, 420), 320, 680),
          mediaHeight: clamp(numberValue(style.mediaHeight, 72), 62, 104),
          rotate: numberValue(style.rotate, 0) * 0.35,
          span: 1
        };
      }
      const hasSavedPosition = rawStyle.userPlaced
        || rawStyle.manualPosition
        || Number.isFinite(Number(rawStyle.x))
        || Number.isFinite(Number(rawStyle.y));
      const defaults = hasSavedPosition
        ? { x: numberValue(style.x, 0), y: numberValue(style.y, 0) }
        : this.getDefaultCardPosition(entry, originalOrder.indexOf(String(entry.id)), style);
      const isSticker = isStickerEntry(entry);
      const width = clampCardWidth(numberValue(style.cardWidth, MIN_CARD_WIDTH_RPX), isSticker);
      const height = cardHeightForMedia(style.mediaHeight, isSticker);
      const bounds = this.getCardPositionBounds(width, style.mediaHeight, isSticker, dayEntries.length);
      const safeMaxY = Math.max(0, this.getSafeCardMaxY(height, dayEntries.length) - height);
      return normalizeEntry({
        ...entry,
        style: {
          ...style,
          x: Math.round(clamp(defaults.x, bounds.xMin, bounds.xMax)),
          y: Math.round(
            hasSavedPosition
              ? clamp(numberValue(defaults.y, 0), bounds.yMin, bounds.yMax)
              : clamp(defaults.y, bounds.yMin, Math.min(bounds.yMax, safeMaxY))
          ),
          cardWidth: Math.round(width),
          mediaHeight: style.mediaHeight,
          span: isSticker ? 1 : (width >= WALL_WIDTH_RPX * 0.82 ? 2 : 1),
          visualVersion: VISUAL_VERSION
        }
      });
    });
    const wallHeight = Math.max(
      680,
      ...entries.map((entry) => {
        const style = normalizeEntryStyle(entry);
        return numberValue(style.y, 0) + cardHeightForMedia(style.mediaHeight, isStickerEntry(entry)) + 120;
      })
    );
    return { entries, wallHeight: Math.round(wallHeight) };
  },

  applyLayoutPatchAndSettle(id, patch, extraState = {}) {
    const now = Date.now();
    const targetEntry = this.data.entries.find((entry) => String(entry.id) === String(id));
    if (!targetEntry) {
      this.setData(extraState || {});
      return [];
    }
    const updated = this.updateEntryStyle(id, {
        ...patch,
        userPlaced: true,
        manualPosition: true,
        layoutUpdatedAt: now,
        layoutDevice: "mini",
        visualVersion: VISUAL_VERSION
    }, true);
    this.setData(extraState || {});
    return updated ? [updated] : [];
    let priorityOriginRect = null;
    const dayEntries = this.getDayMediaEntries().map((entry) => {
      if (String(entry.id) !== String(id)) return entry;
      const oldStyle = normalizeEntryStyle(entry);
      priorityOriginRect = {
        x: numberValue(oldStyle.x, 0),
        y: numberValue(oldStyle.y, 0),
        w: clampCardWidth(numberValue(oldStyle.cardWidth, MIN_CARD_WIDTH_RPX), isStickerEntry(entry)),
        h: cardHeightForMedia(oldStyle.mediaHeight, isStickerEntry(entry))
      };
      const style = normalizeStyle({
        ...(entry.style || {}),
        ...patch,
        userPlaced: true,
        manualPosition: true,
        visualVersion: VISUAL_VERSION
      }, entry.id || entry.createdAt, { isSticker: isStickerEntry(entry) });
      return normalizeEntry({
        ...entry,
        updatedAt: now,
        style
      });
    });
    const settled = this.settleDayEntries(dayEntries, id, priorityOriginRect).entries;
    const settledMap = new Map(settled.map((entry) => [String(entry.id), entry]));
    const changed = [];
    const entries = this.data.entries.map((entry) => {
      const next = settledMap.get(String(entry.id));
      if (!next) return entry;
      const oldStyle = normalizeEntryStyle(entry);
      const nextStyle = normalizeEntryStyle(next);
      const hasChanged = ["x", "y", "cardWidth", "mediaHeight", "span"].some((key) => Math.round(numberValue(oldStyle[key], 0)) !== Math.round(numberValue(nextStyle[key], 0)));
      if (!hasChanged && String(entry.id) !== String(id)) return entry;
      const updated = normalizeEntry({
        ...next,
        updatedAt: now,
        style: {
          ...nextStyle,
          userPlaced: true,
          manualPosition: true,
          layoutUpdatedAt: now,
          layoutDevice: "mini"
        }
      });
      changed.push(updated);
      return updated;
    });
    this.setEntries(entries, true, extraState);
    return changed;
  },

  updateVisibleEntries() {
    const dayMetaMap = new Map();
    this.data.entries.forEach((entry) => {
      if (!isDeletedEntry(entry) && String(entry.kind || entry.mediaType || "") === "day-meta") {
        dayMetaMap.set(entry.dateKey, entry);
      }
    });
    const anniversaryEntries = this.data.entries
      .filter((entry) => !isDeletedEntry(entry) && String(entry.kind || entry.mediaType || "") === "anniversary-meta")
      .sort((a, b) => numberValue(a.createdAt, 0) - numberValue(b.createdAt, 0));
    const anniversaryActiveEntry = this.data.entries.find((entry) => (
      !isDeletedEntry(entry) && String(entry.kind || entry.mediaType || "") === "anniversary-active"
    )) || null;
    const savedActiveAnniversaryId = String((anniversaryActiveEntry && anniversaryActiveEntry.selectedId) || "");
    const anniversaryEntry = anniversaryEntries.find((entry) => String(entry.id) === savedActiveAnniversaryId)
      || anniversaryEntries[0]
      || null;

    const layout = this.getDisplayLayout(this.getDayMediaEntries());
      let visibleVideoCount = 0;
      const visibleEntries = layout.entries
          .map((entry) => {
            const visibleTags = mergeVisibleTags((entry.analysis && entry.analysis.tags) || [], entry.customTags || []);
            const tagSpreadStyles = buildTagSpreadStyles(visibleTags.length, entry.style || {});
            const decor = getDecorForEntry(entry);
            const isVideo = getMediaKind(entry) === "video";
            const autoPlayMedia = isVideo && visibleVideoCount < 2;
            if (isVideo) visibleVideoCount += 1;
            return {
            id: String(entry.id),
            dateKey: entry.dateKey,
            mediaKind: entry.mediaKind,
            isSticker: Boolean(entry.isSticker),
            style: entry.style || {},
            note: normalizeText(entry.note, 120),
            fileName: normalizeText(entry.fileName, 80),
            videoPoster: entry.videoPoster || entry.posterUrl || "",
            autoPlayMedia,
            displayLabel: labelForEntry(entry),
            displayUrl: entry.localPath || entry.mediaUrl || "",
            audioLabel: isAudioEntry(entry) ? normalizeText(entry.note || "今日录音", 18).replace(/^今日语录/, "今日录音") : "",
          isAudioPlaying: this.data.playingAudioId && String(this.data.playingAudioId) === String(entry.id),
          decorMode: decor.mode,
          pinStyle: decor.pinStyle,
          visibleTags,
          isTagOpen: this.data.expandedTagId && String(this.data.expandedTagId) === String(entry.id),
          tagMain: visibleTags.length ? `${visibleTags[0]}${visibleTags.length > 1 ? ` +${visibleTags.length - 1}` : ""}` : "",
          tagChips: visibleTags.map((tag, index) => ({
            tag,
            spreadStyle: tagSpreadStyles[index] || buildTagSpreadStyle(index, visibleTags.length, entry.style || {})
          })),
          cardStyle: formatCardStyle(entry),
          mediaStyle: formatMediaStyle(entry),
          isActiveDrag: this.data.activeDragId && String(this.data.activeDragId) === String(entry.id),
          isActiveResize: this.data.activeResizeId && String(this.data.activeResizeId) === String(entry.id),
          cardClass: [
            Number((entry.style || {}).span) === 2 ? "is-wide" : "",
            entry.isSticker ? "is-sticker" : "",
            isAudioEntry(entry) ? "is-audio" : "",
            this.data.playingAudioId && String(this.data.playingAudioId) === String(entry.id) ? "is-audio-playing" : "",
            this.data.mobileActiveEntryId && String(this.data.mobileActiveEntryId) === String(entry.id) ? "is-mobile-active" : "",
            this.data.activeDragId && String(this.data.activeDragId) === String(entry.id) ? "is-dragging" : "",
            this.data.activeResizeId && String(this.data.activeResizeId) === String(entry.id) ? "is-resizing" : "",
            this.data.activeDragId && String(this.data.activeDragId) !== String(entry.id) ? "is-shifting" : "",
            this.data.dropTargetId && String(this.data.dropTargetId) === String(entry.id) ? "is-drop-target" : "",
            this.data.expandedTagId && String(this.data.expandedTagId) === String(entry.id) ? "is-tag-open" : ""
          ].filter(Boolean).join(" ")
        };
      });
    const layeredVisibleEntries = visibleEntries
      .filter((entry) => !isStickerEntry(entry))
      .concat(visibleEntries.filter((entry) => isStickerEntry(entry)));

    const dayMeta = dayMetaMap.get(this.data.activeDateKey);
      const weekDays = (this.data.week.days || []).map((day) => {
        const meta = dayMetaMap.get(day.dateKey) || {};
        const hasMood = Boolean(meta.dayMood || meta.dayStatus);
        const hasAnniversary = anniversaryEntries.some((entry) => (
          sameMonthDay(day.dateKey, String(entry.startDate || entry.dateKey || ""))
        ));
        const hasMedia = this.data.entries.some((entry) => {
          const kind = String(entry.kind || entry.mediaType || "");
          return !isDeletedEntry(entry)
            && kind !== "day-meta"
          && kind !== "anniversary-meta"
          && kind !== "anniversary-active"
          && kind !== "couple-note"
          && entry.dateKey === day.dateKey;
      });
      return {
        ...day,
        dayMood: meta.dayMood || "",
          dayStatus: meta.dayStatus || "",
          hasMood,
          hasAnniversary,
          hasMedia,
          moodLabel: meta.dayMood || "心情"
        };
      });
    const coupleNote = this.data.entries.find((entry) => (
      String(entry.kind || entry.mediaType || "") === "couple-note"
      && entry.dateKey === this.data.activeDateKey
      && (entry.authorId || entry.syncUserId) === this.data.userId
    ));

    const wallHeightRpx = Math.max(MIN_WALL_HEIGHT_RPX, numberValue(layout.wallHeight, MIN_WALL_HEIGHT_RPX));
    const allowPageScroll = this.shouldAllowPageScroll(wallHeightRpx);
    const savedDayMood = dayMeta ? dayMeta.dayMood || "" : "";
    const savedDayStatus = dayMeta ? dayMeta.dayStatus || "" : "";
    const isEditingCurrentMood = Boolean(
      this.data.showMoodPanel
      && (this.data.moodPanelDateKey || this.data.activeDateKey) === this.data.activeDateKey
    );
    const draftDayMood = isEditingCurrentMood ? this.data.dayMood : savedDayMood;
    const draftDayStatus = isEditingCurrentMood ? this.data.dayStatus : savedDayStatus;
    const themeMood = isEditingCurrentMood ? draftDayMood : savedDayMood;
    const moodTheme = moodThemeForMood(themeMood);
    const savedAnniversaryTitle = normalizeText(anniversaryEntry && anniversaryEntry.title, 24) || "纪念日";
    const savedAnniversaryDate = String((anniversaryEntry && (anniversaryEntry.startDate || anniversaryEntry.dateKey)) || "");
    const savedAnniversaryNote = normalizeText(anniversaryEntry && anniversaryEntry.note, 120);
    const savedAnniversaryDays = anniversaryDaysSince(savedAnniversaryDate);
    const isEditingAnniversary = Boolean(this.data.showAnniversaryPanel);
    const anniversaryItems = anniversaryEntries.map((entry, index) => {
      const startDate = String(entry.startDate || entry.dateKey || "");
      const days = anniversaryDaysSince(startDate);
      return {
        id: String(entry.id),
        title: normalizeText(entry.title, 24) || "纪念日",
        startDate,
        startDateLabel: fullDateLabel(startDate),
        note: normalizeText(entry.note, 120),
        days,
        compactTitle: compactChipText(entry.title || "纪念日", "纪念日", 4),
        compactDays: startDate ? `${days}天` : "未记录",
        isActive: anniversaryEntry ? String(entry.id) === String(anniversaryEntry.id) : index === 0
      };
    });
    const activeAnniversaryIndex = anniversaryItems.findIndex((item) => item.isActive);
    this.setDataWithMoodBackgroundTransition({
      visibleEntries: layeredVisibleEntries,
      wallStyle: `height: ${wallHeightRpx}rpx;`,
      wallHeightRpx,
      allowPageScroll,
      pageStyle: allowPageScroll ? "height: 100%; overflow-y: auto;" : "height: 100%; overflow-y: hidden;",
      weekDays,
      calendarDays: this.data.showCalendarPanel ? this.buildCalendarDays(this.data.calendarViewDate || this.data.viewDate) : this.data.calendarDays,
      activeDayMeta: {
        hasMood: Boolean(dayMeta && (dayMeta.dayMood || dayMeta.dayStatus)),
        dayMood: savedDayMood,
        dayStatus: savedDayStatus,
        moodTheme,
        compactText: compactChipText(savedDayMood, "心情", 4)
      },
      anniversaryMeta: {
        hasAnniversary: Boolean(savedAnniversaryDate),
        id: anniversaryEntry ? String(anniversaryEntry.id) : "",
        title: savedAnniversaryTitle,
        startDate: savedAnniversaryDate,
        startDateLabel: fullDateLabel(savedAnniversaryDate),
        note: savedAnniversaryNote,
        days: savedAnniversaryDays,
        compactTitle: compactChipText(savedAnniversaryTitle, "纪念日", 4),
        compactDays: savedAnniversaryDate ? `${savedAnniversaryDays}天` : "未记录",
        activeIndex: Math.max(0, activeAnniversaryIndex),
        total: anniversaryItems.length
      },
      anniversaryItems,
      anniversaryPresetGroups: buildAnniversaryPresetGroups(
        isEditingAnniversary ? this.data.anniversaryTitle : savedAnniversaryTitle,
        this.data.anniversaryPresetExpandedMap
      ),
      moodTheme,
      moodThemeClass: moodTheme ? `mood-theme-${moodTheme}` : "",
      activeCoupleNote: {
        hasNote: Boolean(coupleNote && (coupleNote.selfMood || coupleNote.partnerReview)),
        selfMood: coupleNote ? coupleNote.selfMood || "" : "",
        partnerReview: coupleNote ? coupleNote.partnerReview || "" : ""
      },
      dayMood: draftDayMood,
      dayStatus: draftDayStatus,
      anniversaryTitle: isEditingAnniversary ? this.data.anniversaryTitle : (savedAnniversaryDate ? savedAnniversaryTitle : ""),
      anniversaryDate: isEditingAnniversary ? this.data.anniversaryDate : savedAnniversaryDate,
      anniversaryNote: isEditingAnniversary ? this.data.anniversaryNote : savedAnniversaryNote,
      editingAnniversaryId: isEditingAnniversary ? this.data.editingAnniversaryId : (anniversaryEntry ? String(anniversaryEntry.id) : ""),
      anniversaryPresetItems: buildPresetItems(
        ANNIVERSARY_PRESETS,
        isEditingAnniversary ? this.data.anniversaryTitle : savedAnniversaryTitle,
        "",
        this.data.anniversaryPresetExpanded,
        ANNIVERSARY_COLLAPSED_COUNT
      ),
      anniversaryMoreLabel: `${this.data.anniversaryPresetExpanded ? "收起预设" : `展开全部 ${ANNIVERSARY_PRESETS.length} 个`}`,
      coupleMood: coupleNote ? coupleNote.selfMood || "" : "",
      coupleReview: coupleNote ? coupleNote.partnerReview || "" : "",
      coupleMoodPresetItems: buildPresetItems(
        COUPLE_MOOD_PRESETS,
        coupleNote ? coupleNote.selfMood || "" : "",
        "",
        this.data.coupleMoodPresetExpanded,
        COUPLE_MOOD_COLLAPSED_COUNT
      ),
      coupleReviewPresetItems: buildPresetItems(
        COUPLE_REVIEW_PRESETS,
        "",
        coupleNote ? coupleNote.partnerReview || "" : "",
        this.data.coupleReviewPresetExpanded,
        COUPLE_REVIEW_COLLAPSED_COUNT
      ),
      coupleMoodMoreLabel: `${this.data.coupleMoodPresetExpanded ? "收起" : "展开全部"} ${COUPLE_MOOD_PRESETS.length} 个`,
      coupleReviewMoreLabel: `${this.data.coupleReviewPresetExpanded ? "收起" : "展开全部"} ${COUPLE_REVIEW_PRESETS.length} 个`,
      activeDateLabel: dayLabel(this.data.activeDateKey)
    });
    this.scheduleWallRectCapture();
  },

  async pullEntries(options = {}) {
    if (isEntrySyncDisabled()) {
      this.updateVisibleEntries();
      return this.data.entries;
    }
    if (this.pullEntriesBusy) return this.data.entries;
    this.pullEntriesBusy = true;
    const silent = Boolean(options.silent);
    try {
      if (!silent) wx.showNavigationBarLoading();
      const data = await api.request("entries");
      const remoteEntries = await Promise.all((data.entries || []).map((entry) => this.materializeEntryMedia(normalizeEntry(entry))));
      const merged = mergeEntries(this.data.entries, remoteEntries);
      this.setEntries(merged, true);
      return merged;
    } catch (error) {
      if (!silent) wx.showToast({ title: "已显示本地缓存，同步失败", icon: "none" });
      this.updateVisibleEntries();
      return this.data.entries;
    } finally {
      this.pullEntriesBusy = false;
      if (!silent) wx.hideNavigationBarLoading();
    }
  },

  async pushEntry(entry, operation = "sync") {
    if (isEntrySyncDisabled()) return normalizeEntry(entry);
    const syncEntry = canonicalEntryForSync(entry);
    let lastError = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const data = await api.request("upsert", {
          entry: {
            ...syncEntry,
            syncUpdatedAt: Date.now(),
            syncUserId: this.data.userId,
            syncOwnerId: this.data.boardId,
            spaceId: this.data.boardId
          },
          operation
        });
        return data && data.entry ? normalizeEntry(data.entry) : syncEntry;
      } catch (error) {
        lastError = error;
        if (attempt < 2) await wait(420 * (attempt + 1));
      }
    }
    throw lastError || new Error("entry_sync_failed");
  },

  async pushEntries(entries = [], operation = "sync") {
    const validEntries = (entries || []).filter(Boolean);
    if (!validEntries.length) return [];
    if (isEntrySyncDisabled()) return validEntries.map((entry) => normalizeEntry(entry));
    const syncUpdatedAt = Date.now();
    if (validEntries.length === 1) {
      await this.pushEntry(validEntries[0], operation);
      return validEntries;
    }
    let lastError = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const data = await api.request("batch-upsert", {
          entries: validEntries.map((entry) => ({
            ...canonicalEntryForSync(entry),
            syncUpdatedAt,
            syncUserId: this.data.userId,
            syncOwnerId: this.data.boardId,
            spaceId: this.data.boardId
          })),
          operation
        });
        return data.entries || validEntries;
      } catch (error) {
        lastError = error;
        if (attempt < 2) await wait(480 * (attempt + 1));
      }
    }
    throw lastError || new Error("entries_sync_failed");
  },

  selectDay(event) {
    const activeDateKey = event.currentTarget.dataset.key;
    this.setData({
      ...closedFloatingPanelState(),
      activeDateKey,
      viewDate: activeDateKey,
      moodPanelDateKey: "",
      mobileActiveEntryId: ""
    });
    this.refreshWeek();
  },

  selectDateFromPicker(event) {
    const dateKey = event.detail.value;
    if (!dateKey) return;
    this.setData({
      ...closedFloatingPanelState(),
      viewDate: dateKey,
      activeDateKey: dateKey,
      mobileActiveEntryId: ""
    });
    this.refreshWeek();
  },

  prevWeek() {
    const date = parseDateKey(this.data.viewDate);
    date.setDate(date.getDate() - 7);
    const nextKey = formatDateKey(date);
    this.setData(closedFloatingPanelState({ viewDate: nextKey, activeDateKey: nextKey, mobileActiveEntryId: "" }));
    this.refreshWeek();
  },

  nextWeek() {
    const date = parseDateKey(this.data.viewDate);
    date.setDate(date.getDate() + 7);
    const nextKey = formatDateKey(date);
    this.setData(closedFloatingPanelState({ viewDate: nextKey, activeDateKey: nextKey, mobileActiveEntryId: "" }));
    this.refreshWeek();
  },

  goToday() {
    const todayKey = formatDateKey(new Date());
    this.setData(closedFloatingPanelState({ viewDate: todayKey, activeDateKey: todayKey, mobileActiveEntryId: "" }));
    this.refreshWeek();
  },

  toggleMenu() {
    this.setData(closedFloatingPanelState({ showMenu: !this.data.showMenu }));
  },

  openWebVersion() {
    const app = getApp();
    const url = app.globalData.webVersionUrl || "http://www.beibaba.cn/idea/index.html";
    this.setData(closedFloatingPanelState());
    wx.navigateTo({
      url: `/pages/webview/webview?url=${encodeURIComponent(url)}`
    });
  },

  openOperationHint() {
    this.setData(closedFloatingPanelState({ showOperationHint: true }));
  },

  closeOperationHint() {
    this.setData({ showOperationHint: false });
  },

  closeMenu() {
    this.setData({ showMenu: false });
  },

  petCurrentState(patch = {}) {
    return normalizePetState({
      visible: this.data.petVisible,
      x: this.data.petX,
      y: this.data.petY,
      ...patch
    });
  },

  clampPetPosition(x, y) {
    const viewportHeight = this.getViewportHeightRpx();
    return {
      x: clamp(Math.round(numberValue(x, DEFAULT_PET_STATE.x)), 12, Math.max(12, 750 - PET_SIZE_RPX.width - 12)),
      y: clamp(Math.round(numberValue(y, DEFAULT_PET_STATE.y)), 116, Math.max(116, viewportHeight - PET_SIZE_RPX.height - 38))
    };
  },

  applyPetState(patch = {}, persist = true) {
    const next = this.petCurrentState(patch);
    const pos = this.clampPetPosition(next.x, next.y);
    const state = { ...next, ...pos };
    this.setData({
      petVisible: state.visible,
      petX: state.x,
      petY: state.y,
      petStyle: petStyleFromState(state),
      petEdgeClass: petEdgeClassFromState(state)
    });
    if (persist) savePetState(this.data.boardId, state);
    return state;
  },

  petCurrentMemory(patch = {}) {
    return normalizePetMemory({
      affection: this.data.petAffection,
      streak: this.data.petStreak,
      snackCount: this.data.petSnackCount,
      lastVisitDate: formatDateKey(new Date()),
      ...patch
    });
  },

  applyPetMemory(patch = {}, persist = true) {
    const current = loadPetMemory(this.data.boardId);
    const memory = normalizePetMemory({ ...current, ...patch });
    this.setData(petMemoryData(memory));
    if (persist) savePetMemory(this.data.boardId, memory);
    return memory;
  },

  rewardPetAffinity(amount = 1) {
    const current = loadPetMemory(this.data.boardId);
    return this.applyPetMemory({
      ...current,
      affection: clamp(numberValue(current.affection, 0) + amount, 0, 100)
    });
  },

  petContextTags() {
    const tags = [];
    (this.data.visibleEntries || []).forEach((entry) => {
      if (entry && entry.tagMain) tags.push(entry.tagMain);
      const analysisTags = entry && entry.analysis && Array.isArray(entry.analysis.tags) ? entry.analysis.tags : [];
      analysisTags.slice(0, 2).forEach((tag) => tags.push(tag));
      (entry.customTags || []).slice(0, 2).forEach((tag) => tags.push(tag));
    });
    return uniqueList(tags.filter(Boolean).map((tag) => normalizeText(tag, 10))).slice(0, 4);
  },

  pickPetLine(lines = []) {
    const pool = lines.filter(Boolean);
    if (!pool.length) return "";
    const seed = `${this.data.activeDateKey || ""}-${Date.now()}-${Math.random()}`;
    return pool[hashNumber(seed) % pool.length];
  },

  buildPetMessage(mode = "tap") {
    const mood = normalizeText(this.data.activeDayMeta && this.data.activeDayMeta.dayMood, 16);
    const status = normalizeText(this.data.activeDayMeta && this.data.activeDayMeta.dayStatus, 22);
    const anniversary = this.data.anniversaryMeta || {};
    const tags = this.petContextTags();
    const mediaCount = (this.data.visibleEntries || []).filter((entry) => entry.mediaKind !== "audio").length;
    const hour = new Date().getHours();
    const affection = numberValue(this.data.petAffection, DEFAULT_PET_MEMORY.affection);
    const streak = numberValue(this.data.petStreak, 1);
    const timeHint = hour < 6 ? "这么晚还在呀，呆呆猪把声音放轻一点。"
      : hour < 11 ? "早呀，今天也从一点点小记录开始吧。"
        : hour < 18 ? "我刚刚伸了个懒腰，继续陪你看灵感。"
          : "晚上好，今天剩下的时间也可以慢慢过。";
    const outfitLines = {
      "pet-look-bandage": "今天我贴了小创可贴，不是受伤，是想显得更勇敢一点。",
      "pet-look-bow": "今天我戴了小蝴蝶结，正式担任你的灵感迎宾员。",
      "pet-look-scarf": "今天我围了小围巾，准备把坏心情都裹起来。",
      "pet-look-star": "今天我带着小星星贴，负责给你的画布补一点光。",
      "pet-look-leaf": "今天我顶着小叶子，假装自己是一只植物系小猪。",
      "pet-look-crown": "今天我是小皇冠猪，批准你先休息五分钟。"
    };
    if (mode === "summary") {
      if (mood || status || tags.length || anniversary.hasAnniversary) {
        return `呆呆猪帮你看了看：${mood ? `今天是「${mood}」` : "今天也有小记录"}${anniversary.hasAnniversary ? `，还有「${anniversary.title || "纪念日"}」` : ""}${tags.length ? `，画布里有 ${tags.join("、")} 的感觉。` : "。"}`;
      }
      return "今天的画布还很安静，呆呆猪先陪你趴一会儿。";
    }
    if (mode === "idle") {
      const idleLines = [
        "呆呆猪偷偷换了今天的小装饰，你发现了吗？",
        "我刚刚巡逻了一圈，今天的画布也被我守好啦。",
        "记得偶尔回来看看我，我会在这里等你贴新的小记忆。",
        "如果今天有一点点心情，也可以先丢给这面墙。",
        "我没有吵你哦，只是冒个泡告诉你我还在。"
      ];
      if (mood) idleLines.push(`今天的「${mood}」我帮你轻轻收好啦。`);
      if (tags.length) idleLines.push(`我又看了看这些 ${tags.slice(0, 2).join("、")}，很像小灵感在发光。`);
      if (anniversary.hasAnniversary) idleLines.push(`「${anniversary.title || "纪念日"}」第 ${anniversary.days || 1} 天，我也有认真记住。`);
      return this.pickPetLine(idleLines);
    }
    const welcomeLines = [
      "你回来啦，呆呆猪有好好守着这面墙。",
      "谢谢你今天又回来看我，今天也慢慢贴一点喜欢的东西吧。",
      "记得回来看看我呀，我会一直在这里等你。",
      "今天也辛苦啦，把一点点心情放到画布上就很好。",
      "我在这里，想说话就点点我。",
      timeHint,
      outfitLines[this.data.petOutfitClass] || "",
      "我刚刚数了一下空气里的灵感，今天也不是零。",
      "这面墙不用很完美，有一点点生活痕迹就很好看。",
      "呆呆猪今日任务：看住你的素材，顺便偷偷可爱一下。",
      "如果脑袋有点乱，可以先随便贴一张图，剩下的交给慢慢来。",
      "我发现你每次回来，画布都会变得更像你一点。",
      "今天也允许低电量运行，呆呆猪给你开省电模式。",
      "不要小看一张图，它可能是明天灵感的开关。",
      "我在墙角巡逻，刚刚抓到一只逃跑的小灵感。",
      affection >= 55 ? `亲密值 ${affection} 啦，我已经会认出你的脚步声了。` : "",
      streak >= 3 ? `你已经连续回来 ${streak} 天了，呆呆猪把这个小习惯悄悄记住。` : ""
    ];
    if (anniversary.hasAnniversary) {
      return this.pickPetLine([
        `今天有「${anniversary.title || "纪念日"}」呀，呆呆猪帮你记着第 ${anniversary.days || 1} 天。`,
        `第 ${anniversary.days || 1} 天也被我收好啦，别忘了给这一天一点温柔。`
      ]);
    }
    if (mood) {
      if (/累|困|烦|焦虑|难过|低落|emo|压力/.test(mood + status)) {
        return this.pickPetLine([
          `今天有点「${mood}」也没关系，呆呆猪陪你慢慢来。`,
          `我看到你今天是「${mood}」，先别急着变好，靠在这里歇一下也可以。`,
          `如果今天不太顺，就把重的东西先放我这里一点点。`,
          "你不用马上恢复元气，呆呆猪先替你守一会儿。",
          "今天可以只完成一件很小的事，比如好好呼吸一下。",
          "坏心情来了也不用赶走它，我们给它找个角落坐坐。"
        ]);
      }
      return this.pickPetLine([
        `呆呆猪看到你今天是「${mood}」，这份感觉已经被好好收起来啦。`,
        `今天的「${mood}」很可爱，我帮你记住这一刻。`,
        `「${mood}」被我贴上小标签啦，之后回来也能找到今天。`,
        "你今天的状态像一张刚晒过太阳的纸，软软的。",
        ...welcomeLines
      ]);
    }
    if (tags.length) {
      return this.pickPetLine([
        `这些素材有 ${tags.slice(0, 3).join("、")} 的味道，呆呆猪觉得很像小灵感在发光。`,
        `我闻到一点 ${tags.slice(0, 2).join("、")} 的气息，今天的画布有自己的小宇宙。`,
        `我把 ${tags.slice(0, 2).join("、")} 放进口袋里了，等你需要时再拿出来。`,
        "这些标签像一串小脚印，证明今天也有认真生活过。",
        ...welcomeLines
      ]);
    }
    if (mediaCount) {
      return this.pickPetLine([
        `你今天贴了 ${mediaCount} 个小素材，呆呆猪帮你守着它们。`,
        `今天已经有 ${mediaCount} 个小记忆了，回来翻一翻也会很安心。`,
        `我给这 ${mediaCount} 个小素材排了队，它们都说自己很重要。`,
        ...welcomeLines
      ]);
    }
    return this.pickPetLine([
      "这一天还空空的，呆呆猪在这里等你贴第一张小记忆。",
      ...welcomeLines
    ]);
  },

  speakPet(message = "", options = {}) {
    const petBubbleText = normalizeText(message || this.buildPetMessage(), 80);
    if (this.petBubbleTimer) clearTimeout(this.petBubbleTimer);
    this.setData({ petBubbleText, showPetMenu: false });
    this.playPetBubbleAction(options);
    if (options.sticky) {
      this.petBubbleTimer = null;
      return;
    }
    this.petBubbleTimer = setTimeout(() => {
      this.setData({ petBubbleText: "" });
      this.petBubbleTimer = null;
    }, numberValue(options.duration, 5200));
  },

  pickPetBubbleAction() {
    const actions = [
      "is-nodding",
      "is-ear-wiggle",
      "is-happy-hop",
      "is-curious-tilt",
      "is-shy-blink",
      "is-heart-pop",
      "is-bubble-pop"
    ];
    return actions[Math.floor(Math.random() * actions.length)] || "is-nodding";
  },

  playPetBubbleAction(options = {}) {
    if (options.action === false) return;
    if (!this.data.petVisible
      || this.data.petDragging
      || this.data.petSleeping
      || this.data.petSleepHiding
      || this.data.recordingVoice
      || this.data.showPetMenu) return;
    if (this.data.petActionClass && !options.actionClass) return;
    const actionClass = options.actionClass || this.pickPetBubbleAction();
    this.triggerPetAction(actionClass, numberValue(options.actionDuration, 980));
  },

  triggerPetAction(actionClass = "is-popping", duration = 520) {
    if (this.petActionTimer) clearTimeout(this.petActionTimer);
    this.setData({ petActionClass: actionClass });
    this.petActionTimer = setTimeout(() => {
      this.setData({ petActionClass: "" });
      this.petActionTimer = null;
    }, duration);
  },

  isPetNightSleepTime() {
    const hour = new Date().getHours();
    return hour >= PET_SLEEP_START_HOUR || hour < PET_SLEEP_END_HOUR;
  },

  refreshPetSleepState() {
    const shouldSleep = this.data.petVisible
      && !this.data.petSleepHiding
      && this.isPetNightSleepTime()
      && Date.now() > (this.petAwakeOverrideUntil || 0)
      && !this.data.recordingVoice
      && !this.data.petDragging
      && !this.data.showPetMenu;
    if (this.data.petSleeping !== shouldSleep) {
      this.setData({ petSleeping: shouldSleep, petBubbleText: shouldSleep ? "" : this.data.petBubbleText });
    }
  },

  startPetSleepClock() {
    this.stopPetSleepClock();
    this.petSleepTimer = setInterval(() => this.refreshPetSleepState(), 60000);
  },

  stopPetSleepClock() {
    if (!this.petSleepTimer) return;
    clearInterval(this.petSleepTimer);
    this.petSleepTimer = null;
  },

  wakeSleepingPet(message = "", options = {}) {
    this.petAwakeOverrideUntil = Date.now() + PET_WAKE_OVERRIDE_MS;
    this.setData({ petSleeping: false, petSleepHiding: false });
    this.triggerPetAction(options.actionClass || "is-popping", numberValue(options.duration, 520));
    this.speakPet(message || this.pickPetLine([
      "我醒啦，谁在叫呆呆猪？",
      "叫我干嘛呀，我刚梦到一张会发光的贴纸。",
      "我还在睡觉呢，不过你来了我就醒一会儿。",
      "呆呆猪上线，睡眼惺忪但很认真。",
      "醒啦醒啦，我把小被子叠好再陪你。"
    ]), { duration: 9000 });
    if (wx.vibrateShort) wx.vibrateShort({ type: "light" });
  },

  startPetAutoBubble() {
    this.stopPetAutoBubble();
    const delay = 45000 + Math.floor(Math.random() * 45000);
    this.petAutoBubbleTimer = setTimeout(() => {
      this.petAutoBubbleTimer = null;
      const canSpeak = this.data.petVisible
        && !this.data.petBubbleText
        && !this.data.showPetMenu
        && !this.data.petDragging
        && !this.data.petSleeping
        && !this.data.recordingVoice
        && !this.data.petListening
        && !this.data.petSpeaking;
      if (canSpeak) {
        this.triggerPetAction("is-waving", 620);
        this.speakPet(this.buildPetMessage("idle"), { duration: 7600 });
      }
      this.startPetAutoBubble();
    }, delay);
  },

  stopPetAutoBubble() {
    if (!this.petAutoBubbleTimer) return;
    clearTimeout(this.petAutoBubbleTimer);
    this.petAutoBubbleTimer = null;
  },

  pickPetTapMood() {
    const now = Date.now();
    if (now - numberValue(this.petTapWindowStart, 0) > 10000) {
      this.petTapWindowStart = now;
      this.petTapCount = 0;
      this.petTapMoodStage = "";
    }
    this.petTapCount = numberValue(this.petTapCount, 0) + 1;
    const count = this.petTapCount;
    let stage = "";
    if (count >= 7) stage = "grumpy";
    else if (count >= 5) stage = "wronged";
    else if (count >= 3) stage = "curious";
    if (!stage) return null;
    const shouldForceStage = stage !== this.petTapMoodStage;
    if (!shouldForceStage && now < numberValue(this.petTapMoodCooldown, 0)) return null;
    this.petTapMoodStage = stage;
    this.petTapMoodCooldown = now + (stage === "grumpy" ? 1700 : 1300);
    if (stage === "grumpy") {
      return {
        actionClass: "is-annoyed",
        actionDuration: 1400,
        duration: 8200,
        line: this.pickPetLine([
          "再点我就要皱成一颗粉色小包子了。",
          "哼，呆呆猪也是有小脾气的，只是很小很小。",
          "你是不是在测试我的耐心？我差一点点就要假装不认识你了。",
          "我宣布：现在进入三秒钟傲娇猪模式。",
          "别戳啦别戳啦，我的可爱库存要被你点空了。"
        ])
      };
    }
    if (stage === "wronged") {
      return {
        actionClass: "is-annoyed",
        actionDuration: 1120,
        duration: 7600,
        line: this.pickPetLine([
          "你点得好密，我的小脑袋开始冒泡了。",
          "我知道我很可爱，但也不用连续盖章确认吧。",
          "等一下等一下，呆呆猪还没组织好下一句可爱。",
          "轻点嘛，我刚刚才把耳朵摆正。"
        ])
      };
    }
    return {
      actionClass: "is-curious-tilt",
      actionDuration: 980,
      duration: 6500,
      line: this.pickPetLine([
        "你是不是有话想说？我把耳朵竖起来了。",
        "连续点我三下，是在召唤隐藏小猪吗？",
        "我感觉你在暗示我营业，我已经坐好了。",
        "收到你的三连点，呆呆猪正在加载可爱反应。"
      ])
    };
  },

  tapPet() {
    if (Date.now() < (this.petSuppressTapUntil || 0)) return;
    if (this.data.petSleeping) {
      this.wakeSleepingPet();
      return;
    }
    const tapMood = this.pickPetTapMood();
    if (tapMood) {
      this.rewardPetAffinity(1);
      this.speakPet(tapMood.line, {
        duration: tapMood.duration,
        actionClass: tapMood.actionClass,
        actionDuration: tapMood.actionDuration
      });
      if (wx.vibrateShort) wx.vibrateShort({ type: this.petTapCount >= 8 ? "medium" : "light" });
      return;
    }
    this.rewardPetAffinity(1);
    this.triggerPetAction("is-popping", 520);
    this.speakPet(this.buildPetMessage("tap"), { duration: 9000 });
    if (wx.vibrateShort) wx.vibrateShort({ type: "light" });
  },

  openPetMenu() {
    if (!this.data.petVisible) return;
    if (this.data.petSleeping) {
      this.wakeSleepingPet("我醒啦，长按菜单等我揉揉眼睛再打开。");
      return;
    }
    this.petSuppressTapUntil = Date.now() + 700;
    this.triggerPetAction("is-waving", 820);
    this.setData(closedFloatingPanelState({ showPetMenu: true, petBubbleText: "" }));
    if (wx.vibrateShort) wx.vibrateShort({ type: "medium" });
  },

  closePetMenu() {
    this.setData({ showPetMenu: false });
  },

  petHeadPat() {
    const memory = this.rewardPetAffinity(3);
    this.speakPet(this.pickPetLine([
      "摸摸头收到，我把今天的乖巧值加满一点点。",
      "嘿嘿，呆呆猪被摸头会短暂变成软乎乎模式。",
      `亲密值到 ${memory.affection} 啦，我决定多守这面墙一分钟。`,
      "你这一下摸头很标准，像给小猪盖了一个安心章。"
    ]), {
      duration: 7600,
      actionClass: "is-heart-pop",
      actionDuration: 1120
    });
    if (wx.vibrateShort) wx.vibrateShort({ type: "light" });
  },

  petChangeLook() {
    const nextLook = randomPetLookClass(this.data.petOutfitClass);
    this.rewardPetAffinity(1);
    this.setData({ petOutfitClass: nextLook, showPetMenu: false });
    this.speakPet(this.pickPetLine([
      "换好啦，今天我是有一点点精致的小猪。",
      "这套怎么样？不好看也要夸我三秒。",
      "呆呆猪换装完成，准备重新营业。",
      "我宣布：这套穿搭适合守护灵感。"
    ]), {
      duration: 7600,
      actionClass: "is-happy-hop",
      actionDuration: 980
    });
  },

  petDailyFortune() {
    const today = formatDateKey(new Date());
    const current = loadPetMemory(this.data.boardId);
    let fortuneText = current.fortuneToday === today ? current.fortuneText : "";
    if (!fortuneText) {
      const mood = normalizeText(this.data.activeDayMeta && this.data.activeDayMeta.dayMood, 12);
      const tags = this.petContextTags();
      const pool = [
        "今天适合先做一件小事，别把自己一下子推太远。",
        "今天的灵感关键词是：慢慢来。慢也是一种推进。",
        "如果脑袋有点吵，就把一张图贴上来，让画布先替你开口。",
        "今天适合收藏一点温柔，不急着证明什么。",
        "灵感不会迟到，它可能只是正在换鞋。",
        "今天别忘了给自己留一点没用但开心的时间。",
        mood ? `今天的「${mood}」不用被解决，它先被看见就很好。` : "",
        tags.length ? `今天可以顺着「${tags[0]}」往下找一点新感觉。` : ""
      ];
      fortuneText = this.pickPetLine(pool);
      this.applyPetMemory({
        ...current,
        fortuneToday: today,
        fortuneText,
        affection: clamp(numberValue(current.affection, 0) + 2, 0, 100)
      });
    }
    this.speakPet(`今日小签：${fortuneText}`, {
      duration: 11000,
      actionClass: "is-bubble-pop",
      actionDuration: 900
    });
  },

  petSnack() {
    const today = formatDateKey(new Date());
    const current = loadPetMemory(this.data.boardId);
    const alreadyFed = current.snackToday === today;
    const nextMemory = this.applyPetMemory({
      ...current,
      snackToday: today,
      snackCount: alreadyFed ? current.snackCount : current.snackCount + 1,
      affection: clamp(numberValue(current.affection, 0) + (alreadyFed ? 1 : 5), 0, 100)
    });
    this.speakPet(alreadyFed
      ? "今天已经吃过灵感糖啦，再吃我会变成圆滚滚小猪。"
      : this.pickPetLine([
        "咔嚓，灵感糖很好吃！我现在更有力气陪你守墙了。",
        `第 ${nextMemory.snackCount} 颗灵感糖已收下，呆呆猪快乐值上升。`,
        "谢谢投喂，我把这颗糖存进今天的小记忆里。"
      ]), {
      duration: 8200,
      actionClass: "is-heart-pop",
      actionDuration: 1120
    });
  },

  async petTodaySummary() {
    const aiConfig = vision.loadAiConfig();
    const localSummary = this.buildPetMessage("summary");
    if (!vision.isAiReady(aiConfig)) {
      this.speakPet(localSummary);
      return;
    }
    this.triggerPetAction("is-waving", 820);
    this.speakPet("我正在看今天的心情和画布，等我想一句认真点的话...");
    try {
      const prompt = [
        "请你作为呆呆猪，基于今天的心情、状态、纪念日和画布标签，给用户一段有情绪价值的陪伴式总结。",
        "如果用户心情不好，要温柔安慰；如果状态不错，要鼓励但不要鸡汤。",
        "语气像亲近的小伙伴，简短自然，80字以内。",
        `上下文：${this.petChatContextText() || localSummary}`
      ].join("\n");
      const result = await vision.chatWithPet(prompt, this.petChatContextText());
      await this.speakPetWithVoice(result.reply || localSummary);
    } catch (error) {
      await this.speakPetWithVoice(localSummary);
    }
  },

  stopPetSpeech() {
    if (!this.petAudioPlayer) return;
    try {
      this.petAudioPlayer.stop();
      this.petAudioPlayer.destroy();
    } catch (error) {
      // Audio cleanup is best-effort; UI state is reset below.
    }
    this.petAudioPlayer = null;
    this.setData({ petSpeaking: false });
  },

  playPetSpeech(filePath) {
    if (!filePath || !wx.createInnerAudioContext) return;
    this.stopPetSpeech();
    const player = wx.createInnerAudioContext();
    this.petAudioPlayer = player;
    player.src = filePath;
    player.obeyMuteSwitch = false;
    player.onEnded(() => this.stopPetSpeech());
    player.onStop(() => this.setData({ petSpeaking: false }));
    player.onError(() => this.stopPetSpeech());
    this.setData({ petSpeaking: true });
    setTimeout(() => {
      try {
        if (this.petAudioPlayer === player) player.play();
      } catch (error) {
        this.stopPetSpeech();
      }
    }, 80);
  },

  async speakPetWithVoice(message = "") {
    const text = normalizeText(message, 100);
    this.speakPet(text, { duration: 15000 });
    try {
      const result = await vision.synthesizePetSpeech(text);
      if (!result.skipped && result.filePath) this.playPetSpeech(result.filePath);
    } catch (error) {
      // Keep the text bubble even when the selected provider has no natural TTS support.
    }
  },

  beginPetVoiceConversation(options = {}) {
    const aiConfig = vision.loadAiConfig();
    if (this.data.recordingVoice && this.data.voiceMode === "pet-chat") {
      if (this.recorderManager) this.recorderManager.stop();
      this.speakPet("我听到啦，正在想怎么回复你...");
      return;
    }
    if (!vision.isAiReady(aiConfig)) {
      this.triggerPetAction("is-popping", 520);
      this.speakPet("先在 AI 接口设置里选厂商、填 Key，我就能听你说话啦。");
      return;
    }
    if (!this.recorderManager) this.setupRecorder();
    if (!this.recorderManager) {
      this.speakPet("当前微信版本不支持录音，我先用文字气泡陪你。");
      return;
    }
    const startRecording = () => {
      this.voiceDiscarding = false;
      this.voiceHoldRecording = Boolean(options.fromHold);
      this.stopPetSpeech();
      this.triggerPetAction("is-listening", 900);
      this.setData({
        ...closedFloatingPanelState(),
        recordingVoice: true,
        voiceMode: "pet-chat",
        petListening: true,
        petBubbleText: "我在听，讲完再点我一下。"
      });
      if (this.petBubbleTimer) {
        clearTimeout(this.petBubbleTimer);
        this.petBubbleTimer = null;
      }
      this.recorderManager.start({
        duration: 45000,
        sampleRate: 16000,
        numberOfChannels: 1,
        encodeBitRate: 48000,
        format: "mp3"
      });
    };
    wx.authorize({
      scope: "scope.record",
      success: startRecording,
      fail: () => {
        wx.showModal({
          title: "需要麦克风权限",
          content: "打开麦克风权限后，呆呆猪才能听你说话并回复你。",
          confirmText: "去设置",
          success: (res) => {
            if (res.confirm && wx.openSetting) wx.openSetting();
          }
        });
      }
    });
  },

  async handlePetVoiceFile(tempFilePath) {
    try {
      this.triggerPetAction("is-waving", 820);
      this.speakPet("我录到啦，正在帮你转成文字...", { duration: 9000 });
      const result = await vision.transcribePetAudio(tempFilePath);
      if (result && result.text) {
        this.triggerPetAction("is-happy-hop", 900);
        this.openPetTextFallback("我先听写好了，你可以改一下再发给我。", result.text);
        return;
      }
      const audioStatus = vision.audioCapabilityStatus();
      this.openPetTextFallback(
        audioStatus.reason || "这次没有自动转成文字，你可以先手动打给我。",
        ""
      );
    } catch (error) {
      this.setData({ petListening: false, petSpeaking: false });
      this.openPetTextFallback(`自动转文字失败：${vision.summarizeAiError(error)}。你可以先打字告诉我。`, "");
    }
  },

  openPetTextFallback(message = "", initialText = "") {
    const hint = normalizeText(message, 120);
    const draft = normalizeText(initialText, 180);
    if (hint) this.speakPet(hint, { duration: 12000 });
    wx.showModal({
      title: "发给呆呆",
      placeholderText: "输入文字",
      content: draft,
      editable: true,
      confirmText: "发送",
      cancelText: "取消",
      success: async (res) => {
        const content = normalizeText(res.content, 160);
        if (!res.confirm || !content) return;
        this.triggerPetAction("is-waving", 820);
        this.speakPet("收到，我认真想一下...", { duration: 6000 });
        try {
          await this.replyPetChat(content);
        } catch (error) {
          this.speakPet(`呆呆猪回复失败：${vision.summarizeAiError(error)}`, { duration: 10000 });
        }
      }
    });
  },

  async replyPetChat(userText, options = {}) {
    const content = normalizeText(userText, 160);
    if (!content) return;
    const result = await vision.chatWithPet(content, this.petChatContextText());
    if (result.skipped || !result.reply) {
      this.speakPet("我听懂了，但现在还没连上对话模型。", { duration: 8000 });
      return;
    }
    if (options.voice === false) {
      this.speakPet(result.reply, { duration: 15000 });
      return;
    }
    await this.speakPetWithVoice(result.reply);
  },

  petChatContextText() {
    const mood = normalizeText(this.data.activeDayMeta && this.data.activeDayMeta.dayMood, 16);
    const status = normalizeText(this.data.activeDayMeta && this.data.activeDayMeta.dayStatus, 24);
    const anniversary = this.data.anniversaryMeta || {};
    const tags = this.petContextTags();
    return [
      mood ? `心情：${mood}` : "",
      status ? `状态：${status}` : "",
      anniversary.hasAnniversary ? `纪念日：${anniversary.title || "纪念日"}，第 ${anniversary.days || 1} 天` : "",
      tags.length ? `素材标签：${tags.join("、")}` : ""
    ].filter(Boolean).join("；");
  },

  async openPetChatSoon() {
    const aiConfig = vision.loadAiConfig();
    if (!vision.isAiReady(aiConfig)) {
      this.speakPet("先在 AI 接口设置里选厂商、填 Key，我就能共用这套接口陪你聊天啦。");
      return;
    }
    wx.showModal({
      title: "和呆呆聊",
      placeholderText: "输入文字",
      editable: true,
      confirmText: "发送",
      cancelText: "取消",
      success: async (res) => {
        const content = normalizeText(res.content, 120);
        if (!res.confirm || !content) return;
        this.triggerPetAction("is-waving", 820);
        this.speakPet("呆呆猪正在认真听...");
        try {
          await this.replyPetChat(content, { voice: false });
        } catch (error) {
          this.speakPet(`呆呆猪没听清：${vision.summarizeAiError(error)}`);
        }
      }
    });
  },

  hidePet() {
    this.stopPetAutoBubble();
    if (this.petBubbleTimer) {
      clearTimeout(this.petBubbleTimer);
      this.petBubbleTimer = null;
    }
    this.setData({
      showPetMenu: false,
      petBubbleText: "我回去睡觉啦，想我了就在更多里叫醒我。",
      petSleeping: false,
      petSleepHiding: true
    });
    setTimeout(() => {
      this.applyPetState({ visible: false }, true);
      this.setData({ petBubbleText: "", petSleeping: false, petSleepHiding: false });
      wx.showToast({ title: "可在更多里唤醒呆呆猪", icon: "none" });
    }, PET_WALK_SLEEP_MS + PET_WALK_HIDE_EXTRA_MS);
  },

  showPetAgain() {
    const currentState = this.petCurrentState({ visible: true });
    const pos = this.clampPetPosition(currentState.x, currentState.y);
    const fromLeft = numberValue(pos.x, DEFAULT_PET_STATE.x) < 260;
    this.setData({
      petVisible: true,
      petX: pos.x,
      petY: pos.y,
      petStyle: petStyleFromState({ ...pos, visible: true }),
      petEdgeClass: fromLeft ? "is-near-left" : "is-near-right",
      petOutfitClass: randomPetLookClass(this.data.petOutfitClass),
      petSleeping: false,
      petSleepHiding: false,
      petActionClass: "is-walk-in"
    });
    setTimeout(() => {
      const state = this.applyPetState({ visible: true, x: pos.x, y: pos.y }, true);
      if (!state.visible) return;
      this.wakeSleepingPet(this.pickPetLine([
      "我醒了，刚刚做梦梦到你的画布长出了小花。",
      "叫我干嘛呀，我还在睡觉呢，不过可以陪你一会儿。",
      "呆呆猪被你唤醒啦，今天也继续守墙。",
      "我从小被窝里爬出来了，先给我三秒钟清醒。",
      "醒啦醒啦，谁需要一只小猪陪班？"
      ]), { actionClass: "is-popping", duration: 520 });
    }, PET_WALK_SLEEP_MS);
  },

  onPageScroll(event = {}) {
    const scrollTop = numberValue(event.scrollTop, 0);
    this.currentPageScrollTop = scrollTop;
    if (this.data.petTouchLock || this.data.petDragging) {
      this.lockPageScrollForPet(true);
    }
  },

  lockPageScrollForPet(force = false) {
    if (!wx.pageScrollTo) return;
    const targetTop = numberValue(this.petStartPageScrollTop, 0);
    const currentTop = numberValue(this.currentPageScrollTop, targetTop);
    const now = Date.now();
    if (!force && now - numberValue(this.petLastScrollLockAt, 0) < 120) return;
    if (Math.abs(currentTop - targetTop) < 1 && !force) return;
    this.petLastScrollLockAt = now;
    wx.pageScrollTo({
      scrollTop: targetTop,
      duration: 0
    });
  },

  onPetTouchStart(event) {
    const touch = event.touches && event.touches[0];
    if (!touch) return;
    if (this.petLongPressTimer) clearTimeout(this.petLongPressTimer);
    this.petStartPageScrollTop = numberValue(this.currentPageScrollTop, 0);
    this.petLastScrollLockAt = 0;
    const ratio = this.getRpxRatio();
    this.petTouchState = {
      startX: touch.clientX,
      startY: touch.clientY,
      startPetX: this.data.petX,
      startPetY: this.data.petY,
      startedAt: Date.now(),
      maxDistance: 0,
      edgeTouched: false,
      moved: false,
      longPressed: false,
      ratio
    };
    this.setData({ petTouchLock: true });
    this.petLongPressTimer = setTimeout(() => {
      if (!this.petTouchState || this.petTouchState.moved) return;
      this.petTouchState.longPressed = true;
      this.openPetMenu();
    }, PET_LONG_PRESS_MS);
  },

  onPetTouchMove(event) {
    const touch = event.touches && event.touches[0];
    const state = this.petTouchState;
    if (!touch || !state) return;
    this.lockPageScrollForPet();
    const dx = (touch.clientX - state.startX) / Math.max(state.ratio, 0.01);
    const dy = (touch.clientY - state.startY) / Math.max(state.ratio, 0.01);
    const stepDx = dx - numberValue(state.lastLeanDx, 0);
    const stepDy = dy - numberValue(state.lastLeanDy, 0);
    state.lastLeanDx = dx;
    state.lastLeanDy = dy;
    const petDragLeanClass = this.resolvePetDragLeanClass(state, stepDx, stepDy, dx, dy);
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      state.moved = true;
      if (this.petLongPressTimer) {
        clearTimeout(this.petLongPressTimer);
        this.petLongPressTimer = null;
      }
    }
    const pos = this.clampPetPosition(state.startPetX + dx, state.startPetY + dy);
    const distance = Math.sqrt((dx * dx) + (dy * dy));
    state.maxDistance = Math.max(numberValue(state.maxDistance, 0), distance);
    state.edgeTouched = Boolean(state.edgeTouched)
      || pos.x <= 16
      || pos.x >= Math.max(16, 750 - PET_SIZE_RPX.width - 16)
      || pos.y <= 120
      || pos.y >= Math.max(120, this.getViewportHeightRpx() - PET_SIZE_RPX.height - 44);
    const dragBubbleText = this.pickPetDraggingBubble(state, { dx, dy, distance, pos });
    const bubblePatch = dragBubbleText
      ? { petBubbleText: dragBubbleText }
      : (!state.clearedBubble ? { petBubbleText: "" } : {});
    state.clearedBubble = true;
    this.setData({
      petDragging: true,
      petDragLeanClass,
      petActionClass: "",
      showPetMenu: false,
      ...bubblePatch,
      petX: pos.x,
      petY: pos.y,
      petStyle: petStyleFromState(pos),
      petEdgeClass: petEdgeClassFromState(pos)
    });
  },

  onPetTouchEnd() {
    if (this.petLongPressTimer) {
      clearTimeout(this.petLongPressTimer);
      this.petLongPressTimer = null;
    }
    const state = this.petTouchState;
    const moved = Boolean(state && state.moved);
    const longPressed = Boolean(state && state.longPressed);
    this.petTouchState = null;
    if (moved) {
      this.petSuppressTapUntil = Date.now() + 420;
      this.applyPetState({ x: this.data.petX, y: this.data.petY }, true);
      this.rewardPetAffinity(1);
      this.afterPetDragged(state);
    } else if (!longPressed) {
      this.tapPet();
    }
    this.setData({ petDragging: false, petDragLeanClass: "", petTouchLock: false });
  },

  onPetTouchCancel() {
    this.onPetTouchEnd();
  },

  pickPetDragLeanClass(stepDx = 0, stepDy = 0, totalDx = 0, totalDy = 0) {
    const primaryX = Math.abs(stepDx) >= Math.abs(stepDy);
    if (primaryX && Math.abs(stepDx) > 1.8) return stepDx < 0 ? "is-drag-left" : "is-drag-right";
    if (!primaryX && Math.abs(stepDy) > 2.4) return stepDy < 0 ? "is-drag-up" : "is-drag-down";
    if (Math.abs(totalDx) > Math.abs(totalDy) * 1.25 && Math.abs(totalDx) > 16) return totalDx < 0 ? "is-drag-left" : "is-drag-right";
    if (Math.abs(totalDy) > 24) return totalDy < 0 ? "is-drag-up" : "is-drag-down";
    return "is-drag-floaty";
  },

  resolvePetDragLeanClass(state = {}, stepDx = 0, stepDy = 0, totalDx = 0, totalDy = 0) {
    const nextClass = this.pickPetDragLeanClass(stepDx, stepDy, totalDx, totalDy);
    const currentClass = state.petDragLeanClass || "";
    const now = Date.now();
    const motion = Math.max(Math.abs(stepDx), Math.abs(stepDy));
    if (!currentClass) {
      state.petDragLeanClass = nextClass;
      state.lastLeanSwitchAt = now;
      return nextClass;
    }
    if (nextClass === "is-drag-floaty" && currentClass !== "is-drag-floaty") return currentClass;
    if (nextClass !== currentClass && motion < 4.5 && now - numberValue(state.lastLeanSwitchAt, 0) < 180) {
      return currentClass;
    }
    if (nextClass !== currentClass) state.lastLeanSwitchAt = now;
    state.petDragLeanClass = nextClass;
    return nextClass;
  },

  pickPetDraggingBubble(state = {}, detail = {}) {
    const now = Date.now();
    if (now < numberValue(this.petDragBubbleCooldown, 0)) return "";
    if (this.data.recordingVoice || this.data.showPetMenu || this.data.petSleepHiding) return "";
    const duration = now - numberValue(state.startedAt, now);
    const distance = numberValue(detail.distance, 0);
    const dx = numberValue(detail.dx, 0);
    const dy = numberValue(detail.dy, 0);
    const pos = detail.pos || {};
    let lines = [];
    if (distance > 300 || duration > 2800) {
      lines = [
        "快松手，有点晕。",
        "申请降落。",
        "小短腿累啦。",
        "我在飞。"
      ];
    } else if (Math.abs(dy) > 160 && Math.abs(dy) > Math.abs(dx) * 1.2) {
      lines = [
        "像坐电梯。",
        "耳朵在飘。",
        "慢一点嘛。"
      ];
    } else if (state.edgeTouched || pos.x <= 18 || pos.x >= Math.max(18, 750 - PET_SIZE_RPX.width - 18)) {
      lines = [
        "要掉出去啦。",
        "边边风大。",
        "我扒住了。"
      ];
    } else if (distance > 120) {
      lines = [
        "轻一点拎。",
        "位置不错。",
        "有点紧张。",
        "搬运中。"
      ];
    }
    if (!lines.length) return "";
    this.petDragBubbleCooldown = now + 3200;
    return this.pickPetLine(lines);
  },

  afterPetDragged(state = {}) {
    const now = Date.now();
    const duration = now - numberValue(state.startedAt, now);
    const dragCountWindow = now - numberValue(this.petDragWindowStart, 0) < 12000;
    this.petDragWindowStart = dragCountWindow ? this.petDragWindowStart : now;
    this.petDragCount = dragCountWindow ? numberValue(this.petDragCount, 0) + 1 : 1;
    if (now < numberValue(this.petDragTalkCooldown, 0)) return;
    const lines = [];
    if (this.data.petSleeping || this.isPetNightSleepTime()) {
      lines.push("我还没睡醒呢，怎么被搬家啦。", "夜里搬小猪要轻一点，我会迷路的。");
    }
    if (state.edgeTouched) {
      lines.push("差点贴到墙边啦，我的小耳朵要被挤扁了。", "这里好靠边，我先扒住画布不掉下去。");
    }
    if (duration > 3600 || numberValue(state.maxDistance, 0) > 260) {
      lines.push("你拖了好远，我的小短腿已经在加班了。", "这趟搬家路线有点长，呆呆猪申请一口空气。");
    }
    if (numberValue(this.petDragCount, 0) >= 3) {
      lines.push("你是不是在给我练习飞行路线？", "再拖我就要收取一枚小饼干当搬运费啦。", "我知道你喜欢我，但也不用一直拎着我走。");
    }
    if (!lines.length) {
      lines.push("这个位置不错，我先在这里蹲一会儿。", "收到，新岗位已就位。", "呆呆猪搬家完成，开始巡视这片区域。");
    }
    this.petDragTalkCooldown = now + 9000;
    setTimeout(() => {
      if (!this.data.petDragging && this.data.petVisible && !this.data.showPetMenu && !this.data.recordingVoice) {
        this.speakPet(this.pickPetLine(lines), { duration: 7600 });
      }
    }, 120);
  },

  persistBackgroundSettings(patch = {}) {
    const next = normalizeBackgroundSettings({
      preset: this.data.backgroundPreset,
      image: this.data.backgroundImage,
      blur: this.data.backgroundBlur,
      ...patch
    });
    saveBackgroundSettings(this.data.boardId, next);
    this.setData(backgroundDataFromSettings(next));
  },

  openBackgroundPanel() {
    this.setData(closedFloatingPanelState({ showBackgroundPanel: true }));
  },

  closeBackgroundPanel() {
    this.setData({ showBackgroundPanel: false });
  },

  async chooseBackgroundImage() {
    try {
      const result = await new Promise((resolve, reject) => {
        wx.chooseMedia({
          count: 1,
          mediaType: ["image"],
          sourceType: ["album", "camera"],
          success: resolve,
          fail: reject
        });
      });
      const file = result.tempFiles && result.tempFiles[0];
      const tempPath = file && (file.tempFilePath || file.path);
      if (!tempPath) return;
      const localPath = await this.persistLocalAsset(tempPath, `bg-${Date.now()}`, {
        fileName: "background.jpg",
        mimeType: file.fileType || "image/jpeg"
      });
      this.persistBackgroundSettings({ image: localPath, preset: "default" });
      wx.showToast({ title: "背景已更换", icon: "success" });
    } catch (error) {
      if (!/cancel/i.test(String(error && error.errMsg || error))) {
        wx.showToast({ title: "背景选择失败", icon: "none" });
      }
    }
  },

  clearBackgroundImage() {
    this.persistBackgroundSettings({ image: "", preset: "default", blur: DEFAULT_BACKGROUND_SETTINGS.blur });
    wx.showToast({ title: "已恢复默认", icon: "none" });
  },

  onBackgroundBlurChange(event) {
    const blur = numberValue(event.detail && event.detail.value, DEFAULT_BACKGROUND_SETTINGS.blur);
    this.persistBackgroundSettings({ blur });
  },

  onBackgroundBlurChanging(event) {
    const blur = Math.max(0, Math.min(40, Math.round(numberValue(event.detail && event.detail.value, DEFAULT_BACKGROUND_SETTINGS.blur))));
    this.setData({ backgroundBlur: blur });
  },

  refreshMoodPresetItems(dayMood = this.data.dayMood, dayStatus = this.data.dayStatus) {
    const moodExpanded = Boolean(this.data.moodPresetExpanded);
    const statusExpanded = Boolean(this.data.statusPresetExpanded);
    this.setData({
      moodPresetItems: buildPresetItems(DAY_MOOD_PRESETS, dayMood, "", moodExpanded, MOOD_COLLAPSED_COUNT),
      statusPresetItems: buildPresetItems(DAY_STATUS_PRESETS, "", dayStatus, statusExpanded, STATUS_COLLAPSED_COUNT),
      moodMoreLabel: moodExpanded ? "收起心情预设" : `展开全部 ${DAY_MOOD_PRESETS.length} 个`,
      statusMoreLabel: statusExpanded ? "收起状态预设" : `展开全部 ${DAY_STATUS_PRESETS.length} 个`
    });
  },

  toggleMoodPresets() {
    this.setData({ moodPresetExpanded: !this.data.moodPresetExpanded });
    this.refreshMoodPresetItems();
  },

  toggleStatusPresets() {
    this.setData({ statusPresetExpanded: !this.data.statusPresetExpanded });
    this.refreshMoodPresetItems();
  },

  toggleMoodPanel(event) {
    if (this.data.showMoodPanel) {
      this.closeMoodPanel();
      return;
    }
    this.openDayMoodEditor(event);
  },

  openDayMoodEditor(event) {
    const dateKey = (event && event.currentTarget && event.currentTarget.dataset.key) || this.data.activeDateKey;
    const meta = this.data.entries.find((entry) => (
      String(entry.kind || entry.mediaType || "") === "day-meta" && entry.dateKey === dateKey
    ));
    const dayMood = meta ? meta.dayMood || "" : "";
    const dayStatus = meta ? meta.dayStatus || "" : "";
    this.setData({
      ...closedFloatingPanelState(),
      activeDateKey: dateKey,
      dayMood,
      dayStatus,
      moodDraftCleared: false,
      showMoodPanel: true,
      showAnniversaryPanel: false,
      moodPanelDateKey: dateKey,
      moodPanelDateLabel: dayLabel(dateKey),
      moodPresetExpanded: false,
      statusPresetExpanded: false,
      expandedDayMoodDate: "",
      expandedTagId: ""
    });
    this.refreshMoodPresetItems(dayMood, dayStatus);
    this.updateVisibleEntries();
  },

  closeMoodPanel() {
    this.setData({ showMoodPanel: false, moodPanelDateKey: "", moodDraftCleared: false });
  },

  openAnniversaryPanel() {
    const anniversaryEntry = this.data.anniversaryItems.find((item) => item.isActive)
      || this.data.anniversaryItems[0]
      || null;
    this.setData({
      ...closedFloatingPanelState(),
      anniversaryTitle: anniversaryEntry ? normalizeText(anniversaryEntry.title, 24) : "",
      anniversaryDate: anniversaryEntry ? String(anniversaryEntry.startDate || "") : "",
      anniversaryNote: anniversaryEntry ? normalizeText(anniversaryEntry.note, 120) : "",
      anniversaryDraftCleared: false,
      anniversarySaving: false,
      anniversaryDeleting: false,
      anniversaryComposerOpen: false,
      showAnniversaryWizard: false,
      anniversaryComposerStep: "type",
      editingAnniversaryId: anniversaryEntry ? String(anniversaryEntry.id) : "",
      anniversaryPresetExpanded: false,
      anniversaryPresetExpandedMap: {},
      anniversaryPresetGroups: buildAnniversaryPresetGroups(
        anniversaryEntry ? normalizeText(anniversaryEntry.title, 24) : "",
        {}
      ),
      showAnniversaryPanel: true,
      expandedTagId: ""
    });
  },

  toggleAnniversaryPresets() {
    const hasExpanded = Object.values(this.data.anniversaryPresetExpandedMap || {}).some(Boolean);
    const nextMap = hasExpanded ? {} : Object.fromEntries(ANNIVERSARY_PRESET_GROUPS.map((group) => [group.label, true]));
    this.setData({
      anniversaryPresetExpandedMap: nextMap,
      anniversaryPresetExpanded: !hasExpanded,
      anniversaryPresetGroups: buildAnniversaryPresetGroups(this.data.anniversaryTitle, nextMap),
      anniversaryPresetItems: buildPresetItems(
        ANNIVERSARY_PRESETS,
        this.data.anniversaryTitle,
        "",
        !hasExpanded,
        ANNIVERSARY_COLLAPSED_COUNT
      ),
      anniversaryMoreLabel: hasExpanded ? `展开全部 ${ANNIVERSARY_PRESETS.length} 个` : "全部收起"
    });
  },

  toggleAnniversaryPresetGroup(event) {
    const label = String((event.currentTarget.dataset && event.currentTarget.dataset.label) || "");
    if (!label) return;
    const nextMap = {
      ...(this.data.anniversaryPresetExpandedMap || {}),
      [label]: !Boolean(this.data.anniversaryPresetExpandedMap && this.data.anniversaryPresetExpandedMap[label])
    };
    this.setData({
      anniversaryPresetExpandedMap: nextMap,
      anniversaryPresetGroups: buildAnniversaryPresetGroups(this.data.anniversaryTitle, nextMap)
    });
  },

  useAnniversaryPreset(event) {
    const value = normalizeText(event.currentTarget.dataset.value, 24);
    if (!value) return;
      this.setData({
        anniversaryTitle: value,
        anniversaryDraftCleared: false,
        showAnniversaryPanel: true,
        anniversaryComposerOpen: true,
        showAnniversaryWizard: true,
        anniversaryComposerStep: "type",
        anniversaryPresetGroups: buildAnniversaryPresetGroups(
          value,
          this.data.anniversaryPresetExpandedMap
      ),
      anniversaryPresetItems: buildPresetItems(
        ANNIVERSARY_PRESETS,
        value,
        "",
        this.data.anniversaryPresetExpanded,
        ANNIVERSARY_COLLAPSED_COUNT
      )
    });
    if (wx.vibrateShort) wx.vibrateShort({ type: "light" });
  },

  startNewAnniversary() {
    this.setData({
      anniversaryComposerOpen: true,
      showAnniversaryWizard: true,
      anniversaryComposerStep: "type",
      editingAnniversaryId: "",
      anniversaryTitle: "",
      anniversaryDate: "",
      anniversaryNote: "",
      anniversaryDraftCleared: false,
      anniversaryPresetExpanded: false,
      anniversaryPresetExpandedMap: {},
      anniversaryDeleting: false,
      anniversaryPresetGroups: buildAnniversaryPresetGroups("", {}),
      anniversaryPresetItems: buildPresetItems(ANNIVERSARY_PRESETS, "", "", false, ANNIVERSARY_COLLAPSED_COUNT),
      anniversaryMoreLabel: `展开全部 ${ANNIVERSARY_PRESETS.length} 个`
    });
  },

    selectAnniversaryItem(event) {
      const id = String((event.currentTarget.dataset && event.currentTarget.dataset.id) || "");
      if (!id) return;
      const target = this.data.anniversaryItems.find((item) => String(item.id) === id);
      if (!target) return;
    this.setData({
      anniversaryComposerOpen: true,
      showAnniversaryWizard: true,
      anniversaryComposerStep: "type",
      editingAnniversaryId: id,
      anniversaryTitle: target.title || "",
      anniversaryDate: target.startDate || "",
      anniversaryNote: target.note || "",
      anniversaryDraftCleared: false,
      anniversaryDeleting: false,
      anniversaryPresetGroups: buildAnniversaryPresetGroups(
        target.title || "",
        this.data.anniversaryPresetExpandedMap
      ),
      anniversaryPresetItems: buildPresetItems(
        ANNIVERSARY_PRESETS,
        target.title || "",
        "",
        this.data.anniversaryPresetExpanded,
        ANNIVERSARY_COLLAPSED_COUNT
      )
    });
      this.persistActiveAnniversary(id).catch(() => {});
      if (wx.vibrateShort) wx.vibrateShort({ type: "light" });
    },

    activateAnniversaryItem(event) {
      const id = String((event.currentTarget.dataset && event.currentTarget.dataset.id) || "");
      if (!id) return;
      this.persistActiveAnniversary(id).catch(() => {});
      if (wx.vibrateShort) wx.vibrateShort({ type: "light" });
    },

  async persistActiveAnniversary(selectedId) {
    const id = activeAnniversarySelectorId;
    const now = Date.now();
    const oldEntry = this.data.entries.find((item) => String(item.id) === id);
    const entry = normalizeEntry({
      ...(oldEntry || {}),
      id,
      kind: "anniversary-active",
      mediaType: "anniversary-active",
      selectedId: String(selectedId || ""),
      createdAt: oldEntry ? oldEntry.createdAt || now : now,
      updatedAt: now
    });
    const entries = this.data.entries.filter((item) => String(item.id) !== id).concat(entry);
    this.setEntries(entries, true);
    if (!isEntrySyncDisabled()) {
      try {
        await this.pushEntry(entry, "anniversary-active");
      } catch (error) {
        return null;
      }
    }
    return entry;
  },

  switchAnniversary(event) {
    const direction = String((event.currentTarget.dataset && event.currentTarget.dataset.direction) || "next");
    const items = this.data.anniversaryItems || [];
    if (!items.length) {
      this.openAnniversaryPanel();
      return;
    }
    const currentIndex = Math.max(0, items.findIndex((item) => item.isActive));
    const nextIndex = direction === "prev"
      ? (currentIndex - 1 + items.length) % items.length
      : (currentIndex + 1) % items.length;
    const target = items[nextIndex];
    if (!target) return;
    this.persistActiveAnniversary(target.id).catch(() => {});
    if (wx.vibrateShort) wx.vibrateShort({ type: "light" });
  },

    async deleteAnniversaryItem(event) {
      const id = String((event.currentTarget.dataset && event.currentTarget.dataset.id) || this.data.editingAnniversaryId || "");
      if (!id || this.data.anniversaryDeleting) return;
      const target = this.data.entries.find((item) => String(item.id) === id && String(item.kind || item.mediaType || "") === "anniversary-meta");
      if (!target) {
        wx.showToast({ title: "这条纪念日找不到了", icon: "none" });
        return;
      }
      const confirmed = await new Promise((resolve) => {
        wx.showModal({
          title: "删除纪念日？",
          content: `确定要删除“${normalizeText(target.title, 18) || "这条纪念日"}”吗？删除后会从已保存列表里移除。`,
          confirmText: "删除",
          cancelText: "取消",
          confirmColor: "#ba645a",
          success: (res) => resolve(Boolean(res.confirm)),
          fail: () => resolve(false)
        });
      });
      if (!confirmed) return;
      this.setData({ anniversaryDeleting: true });
    const now = Date.now();
    if (!isEntrySyncDisabled()) {
      const deletedEntry = normalizeEntry({
        ...target,
        updatedAt: now,
        deletedAt: now,
        isDeleted: true,
        syncPendingDelete: true
      });
      this.setEntries(this.data.entries.map((item) => String(item.id) === id ? deletedEntry : item), true);
      try {
        await api.request("delete", { id });
      } catch (error) {
        this.scheduleDeleteRetry(deletedEntry);
      }
    } else {
      this.setEntries(this.data.entries.filter((item) => String(item.id) !== id), true);
    }
    const remaining = this.data.entries
      .filter((item) => !isDeletedEntry(item) && String(item.kind || item.mediaType || "") === "anniversary-meta" && String(item.id) !== id)
      .sort((a, b) => numberValue(a.createdAt, 0) - numberValue(b.createdAt, 0));
    if (remaining[0]) {
      await this.persistActiveAnniversary(remaining[0].id);
    }
    this.setData({
      anniversaryDeleting: false,
      editingAnniversaryId: "",
      anniversaryTitle: "",
      anniversaryDate: "",
      anniversaryNote: "",
      anniversaryDraftCleared: false
    });
    wx.showToast({ title: "纪念日已删除", icon: "none" });
  },

  closeAnniversaryPanel() {
    this.setData({
      showAnniversaryPanel: false,
      anniversarySaving: false,
      anniversaryDeleting: false,
      anniversaryComposerOpen: false,
      showAnniversaryWizard: false,
      anniversaryComposerStep: "type",
      anniversaryDraftCleared: false
    });
  },

  closeAnniversaryWizard() {
    this.setData({
      showAnniversaryWizard: false,
      anniversaryComposerOpen: false,
      anniversaryComposerStep: "type",
      anniversaryDraftCleared: false
    });
  },

  goAnniversaryStep(event) {
    const step = String((event.currentTarget.dataset && event.currentTarget.dataset.step) || "");
    if (!step) return;
    if (step === "note" && !normalizeText(this.data.anniversaryTitle, 24)) {
      wx.showToast({ title: "先选一个纪念日类型", icon: "none" });
      return;
    }
    if (step === "date" && !normalizeText(this.data.anniversaryTitle, 24)) {
      wx.showToast({ title: "先选一个纪念日类型", icon: "none" });
      return;
    }
      this.setData({
        anniversaryComposerStep: step,
        anniversaryDate: step === "date" && !this.data.anniversaryDate
          ? (this.data.activeDateKey || formatDateKey(new Date()))
          : this.data.anniversaryDate
      });
  },

  skipAnniversaryNote() {
    this.setData({
        anniversaryNote: "",
        anniversaryDraftCleared: false,
        anniversaryComposerStep: "date",
        anniversaryDate: this.data.anniversaryDate || this.data.activeDateKey || formatDateKey(new Date())
      });
  },

  onAnniversaryTitle(event) {
    this.setData({
      anniversaryTitle: normalizeText(event.detail.value, 24),
      anniversaryDraftCleared: false,
      anniversaryPresetGroups: buildAnniversaryPresetGroups(
        normalizeText(event.detail.value, 24),
        this.data.anniversaryPresetExpandedMap
      ),
      anniversaryPresetItems: buildPresetItems(
        ANNIVERSARY_PRESETS,
        normalizeText(event.detail.value, 24),
        "",
        this.data.anniversaryPresetExpanded,
        ANNIVERSARY_COLLAPSED_COUNT
      )
    });
  },

  promptAnniversaryTitle() {
    wx.showModal({
      title: "纪念日名称",
      editable: true,
      placeholderText: "比如：在一起、相识、养猫纪念日",
      content: this.data.anniversaryTitle || "",
      success: (res) => {
        if (!res.confirm) return;
        const value = normalizeText(res.content, 24);
        this.setData({
          anniversaryTitle: value,
          anniversaryDraftCleared: false,
          anniversaryPresetGroups: buildAnniversaryPresetGroups(
            value,
            this.data.anniversaryPresetExpandedMap
          ),
          anniversaryPresetItems: buildPresetItems(
            ANNIVERSARY_PRESETS,
            value,
            "",
            this.data.anniversaryPresetExpanded,
            ANNIVERSARY_COLLAPSED_COUNT
          )
        });
      }
    });
  },

  onAnniversaryDateChange(event) {
    this.setData({
      anniversaryDate: event.detail.value || "",
      anniversaryDraftCleared: false
    });
  },

  onAnniversaryNote(event) {
    this.setData({
      anniversaryNote: normalizeText(event.detail.value, 120),
      anniversaryDraftCleared: false,
      anniversaryComposerStep: this.data.anniversaryComposerStep || "note"
    });
  },

  promptAnniversaryNote() {
    wx.showModal({
      title: "纪念日备注",
      editable: true,
      placeholderText: "比如：第一次见面那天",
      content: this.data.anniversaryNote || "",
      success: (res) => {
        if (!res.confirm) return;
        this.setData({
          anniversaryNote: normalizeText(res.content, 120),
          anniversaryDraftCleared: false,
          anniversaryComposerStep: "date"
        });
      }
    });
  },

  clearAnniversaryDraft() {
    this.setData({
      anniversaryTitle: "",
      anniversaryDate: "",
      anniversaryNote: "",
      editingAnniversaryId: "",
      anniversaryDraftCleared: true,
      anniversaryDeleting: false,
      anniversaryComposerStep: "type",
      anniversaryPresetExpandedMap: {},
      anniversaryPresetGroups: buildAnniversaryPresetGroups("", {}),
      anniversaryPresetItems: buildPresetItems(ANNIVERSARY_PRESETS, "", "", this.data.anniversaryPresetExpanded, ANNIVERSARY_COLLAPSED_COUNT)
    });
    if (wx.vibrateShort) wx.vibrateShort({ type: "light" });
  },

  clearDayMoodDraft() {
    this.setData({
      dayMood: "",
      dayStatus: "",
      moodDraftCleared: true,
      moodPresetExpanded: false,
      statusPresetExpanded: false
    });
    this.refreshMoodPresetItems("", "");
    if (wx.vibrateShort) wx.vibrateShort({ type: "light" });
  },

  toggleDayMoodNote(event) {
    const dateKey = (event && event.currentTarget && event.currentTarget.dataset.key) || this.data.activeDateKey;
    this.setData({
      expandedDayMoodDate: this.data.expandedDayMoodDate === dateKey ? "" : dateKey,
      expandedTagId: ""
    });
  },

    onDayMoodButtonTap(event) {
      if (this.data.activeDayMeta && this.data.activeDayMeta.hasMood) {
        this.toggleDayMoodNote(event);
        return;
      }
      this.openDayMoodEditor(event);
    },

  toggleCouplePanel() {
    this.setData(closedFloatingPanelState({ showCouplePanel: !this.data.showCouplePanel }));
  },

  toggleAiPanel() {
    const opening = !this.data.showAiPanel;
    this.setData(closedFloatingPanelState({ showAiPanel: opening }));
    if (opening) {
      this.fetchRemoteAiSettings(false);
    }
  },

  onAiProviderChange(event) {
    const index = Number(event.detail.value || 0);
    const provider = vision.AI_PROVIDER_PRESETS[index] || vision.AI_PROVIDER_PRESETS[0];
    this.setData({
      aiProviderIndex: index,
      aiProviderLabel: provider.label,
      aiEndpoint: provider.endpoint,
      aiModel: vision.providerModel(provider, "vision"),
      aiStatus: ""
    });
  },

  onAiApiKey(event) {
    this.setData({ aiApiKey: event.detail.value });
  },

  onAiEndpoint(event) {
    this.setData({ aiEndpoint: event.detail.value });
  },

  onAiModel(event) {
    this.setData({ aiModel: event.detail.value });
  },

  async fetchRemoteAiSettings(silent = true) {
    const config = api.loadConfig();
    if (!config.userId || !config.authToken) return;
    if (!shouldSyncAiConfigToday(config.userId)) return;
    markAiConfigSyncedToday(config.userId);
    try {
      const data = await api.request("ai-config");
      const remote = data.config || {};
      if (!remote.apiKey && !remote.providerId) return;
      vision.saveAiConfig({
        providerId: remote.providerId,
        providerIndex: remote.providerId ? vision.providerIndexOf(remote.providerId) : this.data.aiProviderIndex,
        apiKey: remote.apiKey || ""
      });
      this.setData({
        ...aiDataFromConfig(),
        aiStatus: silent ? this.data.aiStatus : "已从账号同步 AI 接口配置。"
      });
    } catch (error) {
      if (!silent) {
        this.setData({ aiStatus: `AI 配置同步失败：${error.message || error}` });
      }
    }
  },

  async saveAiSettings() {
    vision.saveAiConfig({
      providerIndex: this.data.aiProviderIndex,
      apiKey: this.data.aiApiKey
    });
    const saved = vision.loadAiConfig();
    this.setData({
      ...aiDataFromConfig(),
      aiStatus: "正在保存到账号...",
      showAiPanel: false
    });
    try {
      await api.request("ai-config", {
        config: {
          providerId: saved.providerId,
          apiKey: saved.apiKey
        }
      });
      this.setData({ aiStatus: "AI接口已保存到当前账号。" });
      wx.showToast({ title: "AI接口已同步", icon: "none" });
      this.retryQuickAiTagsForCurrentDay();
    } catch (error) {
      this.setData({ aiStatus: "AI接口已保存在本机，同步到账号失败。" });
      wx.showToast({ title: "本机已保存，同步失败", icon: "none" });
    }
  },

  onDayMood(event) {
    const dayMood = event.detail.value;
    this.setData({ dayMood, moodDraftCleared: false });
    this.refreshMoodPresetItems(dayMood, this.data.dayStatus);
  },

    onDayStatus(event) {
      const dayStatus = event.detail.value;
      this.setData({ dayStatus, moodDraftCleared: false });
      this.refreshMoodPresetItems(this.data.dayMood, dayStatus);
    },

    promptDayMood() {
      wx.showModal({
        title: "自定义心情",
        editable: true,
        placeholderText: "比如：松弛、开心、有点累",
        content: this.data.dayMood || "",
        success: (res) => {
          if (!res.confirm) return;
          const dayMood = normalizeText(res.content, 24);
          this.setData({ dayMood, showMoodPanel: true, moodDraftCleared: false });
          this.refreshMoodPresetItems(dayMood, this.data.dayStatus);
        }
      });
    },

    promptDayStatus() {
      wx.showModal({
        title: "状态备注",
        editable: true,
        placeholderText: "写下今天的状态或备注",
        content: this.data.dayStatus || "",
        success: (res) => {
          if (!res.confirm) return;
          const dayStatus = normalizeText(res.content, 180);
          this.setData({ dayStatus, showMoodPanel: true, moodDraftCleared: false });
          this.refreshMoodPresetItems(this.data.dayMood, dayStatus);
        }
      });
    },

    useMoodPreset(event) {
    const value = event.currentTarget.dataset.value || "";
    if (!value) return;
    this.setData({ dayMood: value, showMoodPanel: true, moodDraftCleared: false });
    this.refreshMoodPresetItems(value, this.data.dayStatus);
    if (wx.vibrateShort) wx.vibrateShort({ type: "light" });
  },

  useStatusPreset(event) {
    const value = event.currentTarget.dataset.value || "";
    if (!value) return;
    const parts = String(this.data.dayStatus || "")
      .split(/[，、,\s]+/g)
      .map((item) => item.trim())
      .filter(Boolean);
    const normalizedParts = parts.includes(value)
      ? parts.filter((item) => item !== value)
      : parts.concat(value);
    const normalizedNext = normalizedParts.join("，");
    this.setData({ dayStatus: normalizedNext, showMoodPanel: true, moodDraftCleared: false });
    this.refreshMoodPresetItems(this.data.dayMood, normalizedNext);
    if (wx.vibrateShort) wx.vibrateShort({ type: "light" });
  },

  toggleTagStack(event) {
    const id = String(event.currentTarget.dataset.id || "");
    if (!id) return;
    const nextId = this.data.expandedTagId === id ? "" : id;
    this.setData({
      ...closedFloatingPanelState(),
      expandedTagId: nextId,
      mobileActiveEntryId: this.data.mobileActiveEntryId || id,
      visibleEntries: this.data.visibleEntries.map((entry) => ({
        ...entry,
        isTagOpen: String(entry.id) === nextId
      }))
    });
    if (wx.vibrateShort) wx.vibrateShort({ type: "light" });
  },

  onPartner(event) {
    this.setData({ partnerDraft: event.detail.value });
  },

  onCoupleMood(event) {
    const coupleMood = event.detail.value;
    this.setData({
      coupleMood,
      coupleMoodPresetItems: buildPresetItems(COUPLE_MOOD_PRESETS, coupleMood, "", this.data.coupleMoodPresetExpanded, COUPLE_MOOD_COLLAPSED_COUNT)
    });
  },

  onCoupleReview(event) {
    const coupleReview = event.detail.value;
    this.setData({
      coupleReview,
      coupleReviewPresetItems: buildPresetItems(COUPLE_REVIEW_PRESETS, "", coupleReview, this.data.coupleReviewPresetExpanded, COUPLE_REVIEW_COLLAPSED_COUNT)
    });
  },

  useCoupleMoodPreset(event) {
    const coupleMood = normalizeText(event.currentTarget.dataset.value, 40);
    if (!coupleMood) return;
    this.setData({
      coupleMood,
      coupleMoodPresetItems: buildPresetItems(COUPLE_MOOD_PRESETS, coupleMood, "", this.data.coupleMoodPresetExpanded, COUPLE_MOOD_COLLAPSED_COUNT)
    });
    if (wx.vibrateShort) wx.vibrateShort({ type: "light" });
  },

  useCoupleReviewPreset(event) {
    const value = normalizeText(event.currentTarget.dataset.value, 60);
    if (!value) return;
    const current = normalizeText(this.data.coupleReview, 240);
    const parts = current
      ? current.split(/[，、\s]+/g).map((item) => item.trim()).filter(Boolean)
      : [];
    const nextParts = parts.includes(value) ? parts.filter((item) => item !== value) : parts.concat(value);
    const coupleReview = normalizeText(nextParts.join("，"), 240);
    this.setData({
      coupleReview,
      coupleReviewPresetItems: buildPresetItems(COUPLE_REVIEW_PRESETS, "", coupleReview, this.data.coupleReviewPresetExpanded, COUPLE_REVIEW_COLLAPSED_COUNT)
    });
    if (wx.vibrateShort) wx.vibrateShort({ type: "light" });
  },

  toggleCoupleMoodPresets() {
    const expanded = !this.data.coupleMoodPresetExpanded;
    this.setData({
      coupleMoodPresetExpanded: expanded,
      coupleMoodPresetItems: buildPresetItems(COUPLE_MOOD_PRESETS, this.data.coupleMood, "", expanded, COUPLE_MOOD_COLLAPSED_COUNT),
      coupleMoodMoreLabel: `${expanded ? "收起" : "展开全部"} ${COUPLE_MOOD_PRESETS.length} 个`
    });
  },

  toggleCoupleReviewPresets() {
    const expanded = !this.data.coupleReviewPresetExpanded;
    this.setData({
      coupleReviewPresetExpanded: expanded,
      coupleReviewPresetItems: buildPresetItems(COUPLE_REVIEW_PRESETS, "", this.data.coupleReview, expanded, COUPLE_REVIEW_COLLAPSED_COUNT),
      coupleReviewMoreLabel: `${expanded ? "收起" : "展开全部"} ${COUPLE_REVIEW_PRESETS.length} 个`
    });
  },

  async saveDayMood() {
    if (this.data.moodSaving) return;
    const now = Date.now();
    const dateKey = this.data.moodPanelDateKey || this.data.activeDateKey;
    const dayMood = normalizeText(this.data.dayMood, 24);
    const dayStatus = normalizeText(this.data.dayStatus, 180);
    const isClearing = !dayMood && !dayStatus;
    if (isClearing && !this.data.moodDraftCleared) {
      wx.showToast({ title: "先选一个心情或状态", icon: "none" });
      return;
    }
    this.setData({ moodSaving: true });
    const id = `day-meta-${dateKey}`;
    const oldEntry = this.data.entries.find((item) => String(item.id) === id);
    if (isClearing) {
      if (oldEntry && !isEntrySyncDisabled()) {
        const deletedEntry = normalizeEntry({
          ...oldEntry,
          updatedAt: now,
          deletedAt: now,
          isDeleted: true,
          syncPendingDelete: true,
          localPath: "",
          localPathCreatedAt: 0,
          localDeviceId: "",
          localPathPersisted: false
        });
        const entries = this.data.entries.map((item) => String(item.id) === id ? deletedEntry : item);
        this.setEntries(entries, true);
        try {
          await api.request("delete", { id });
        } catch (error) {
          this.scheduleDeleteRetry(deletedEntry);
          this.setData({ aiStatus: "状态已在本机清空，同步稍后重试。" });
        }
      } else {
        const entries = this.data.entries.filter((item) => String(item.id) !== id);
        this.setEntries(entries, true);
      }
      this.setData({
        activeDateKey: dateKey,
        showMoodPanel: false,
        moodPanelDateKey: "",
        expandedDayMoodDate: "",
        moodSaving: false,
        moodDraftCleared: false
      });
      this.updateVisibleEntries();
      wx.showToast({ title: "今日状态已清空", icon: "none" });
      return;
    }
    const entry = normalizeEntry({
      ...(oldEntry || {}),
      id,
      kind: "day-meta",
      mediaType: "day-meta",
      dateKey,
      day: dateKey,
      dayMood,
      dayStatus,
      createdAt: oldEntry ? oldEntry.createdAt || now : now,
      updatedAt: now
    });
    const entries = this.data.entries.filter((item) => item.id !== id).concat(entry);
    this.setEntries(entries, true);
    this.setData({
      activeDateKey: dateKey,
      showMoodPanel: false,
      moodPanelDateKey: "",
      expandedDayMoodDate: dateKey,
      moodSaving: false,
      moodDraftCleared: false
    });
    this.updateVisibleEntries();
    wx.showToast({ title: "心情已保存", icon: "none" });
    try {
      await this.pushEntry(entry, "day-mood");
    } catch (error) {
      this.setData({ aiStatus: "心情已保存在本机，同步稍后重试。" });
    }
  },

  async saveAnniversary() {
    if (this.data.anniversarySaving) return;
    const title = normalizeText(this.data.anniversaryTitle, 24) || "纪念日";
    const startDate = String(this.data.anniversaryDate || "").trim();
    const note = normalizeText(this.data.anniversaryNote, 120);
    const isClearing = !startDate && !note && (!this.data.anniversaryTitle || !String(this.data.anniversaryTitle).trim());
    if (isClearing && !this.data.anniversaryDraftCleared) {
      wx.showToast({ title: "先选一个纪念日日期", icon: "none" });
      return;
    }
    if (!isClearing && !startDate) {
      wx.showToast({ title: "请选择纪念日日期", icon: "none" });
      return;
    }
    if (startDate && parseDateKey(startDate).getTime() > parseDateKey(formatDateKey(new Date())).getTime()) {
      wx.showToast({ title: "纪念日不能晚于今天", icon: "none" });
      return;
    }
    this.setData({ anniversarySaving: true });
    const now = Date.now();
    const id = String(this.data.editingAnniversaryId || `anniversary-meta-${now}`);
    const oldEntry = this.data.entries.find((item) => String(item.id) === id);
    if (isClearing) {
      if (oldEntry && !isEntrySyncDisabled()) {
        const deletedEntry = normalizeEntry({
          ...oldEntry,
          updatedAt: now,
          deletedAt: now,
          isDeleted: true,
          syncPendingDelete: true
        });
        const entries = this.data.entries.map((item) => String(item.id) === id ? deletedEntry : item);
        this.setEntries(entries, true);
        try {
          await api.request("delete", { id });
        } catch (error) {
          this.scheduleDeleteRetry(deletedEntry);
        }
      } else {
        this.setEntries(this.data.entries.filter((item) => String(item.id) !== id), true);
      }
      const remaining = this.data.entries
        .filter((item) => !isDeletedEntry(item) && String(item.kind || item.mediaType || "") === "anniversary-meta" && String(item.id) !== id)
        .sort((a, b) => numberValue(a.createdAt, 0) - numberValue(b.createdAt, 0));
      if (remaining[0]) {
        await this.persistActiveAnniversary(remaining[0].id);
      }
      this.setData({
        showAnniversaryPanel: false,
        anniversarySaving: false,
        anniversaryDraftCleared: false,
        anniversaryComposerOpen: false,
        showAnniversaryWizard: false,
        anniversaryComposerStep: "type",
        editingAnniversaryId: ""
      });
      wx.showToast({ title: "纪念日已清空", icon: "none" });
      return;
    }
    const entry = normalizeEntry({
      ...(oldEntry || {}),
      id,
      kind: "anniversary-meta",
      mediaType: "anniversary-meta",
      dateKey: startDate,
      day: startDate,
      startDate,
      title,
      note,
      createdAt: oldEntry ? oldEntry.createdAt || now : now,
      updatedAt: now
    });
    const entries = this.data.entries.filter((item) => String(item.id) !== id).concat(entry);
    this.setEntries(entries, true);
    await this.persistActiveAnniversary(id);
    this.setData({
      showAnniversaryPanel: false,
      anniversarySaving: false,
      anniversaryDraftCleared: false,
      anniversaryComposerOpen: false,
      showAnniversaryWizard: false,
      anniversaryComposerStep: "type",
      editingAnniversaryId: id
    });
    wx.showToast({ title: "纪念日已保存", icon: "none" });
    try {
      await this.pushEntry(entry, "anniversary");
    } catch (error) {
      wx.showToast({ title: "本地已保存，同步稍后重试", icon: "none" });
    }
  },

  setupRecorder() {
    if (!wx.getRecorderManager || this.recorderReady) return;
    this.recorderReady = true;
    this.recorderManager = wx.getRecorderManager();
    this.recorderManager.onStop((result = {}) => {
      const shouldDiscard = Boolean(this.voiceDiscarding);
      this.voiceDiscarding = false;
      this.voiceHoldRecording = false;
      const mode = this.data.voiceMode;
      this.setData({ recordingVoice: false });
      const tempFilePath = result.tempFilePath || "";
      if (mode === "pet-chat") {
        this.setData({ voiceMode: "", petListening: false });
        if (shouldDiscard || !tempFilePath) {
          this.speakPet(shouldDiscard ? "那这句悄悄话我先不听啦。" : "呆呆猪没有听到声音，再点我试试。");
          return;
        }
        this.handlePetVoiceFile(tempFilePath);
        return;
      }
      if (shouldDiscard) {
        this.setData({ voiceTempPath: "", voiceDurationText: "", voiceMode: "", voicePanelOpen: false });
        wx.showToast({ title: "已取消录音", icon: "none" });
        return;
      }
      if (!tempFilePath) {
        this.setData({ voiceTempPath: "", voiceDurationText: "", voiceMode: "" });
        wx.showToast({ title: "录音没有保存成功", icon: "none" });
        return;
      }
      const durationText = result.duration ? `${Math.round(result.duration / 1000)}秒` : "";
      this.setData({
        voiceTempPath: tempFilePath,
        voiceDurationText: durationText,
        voiceMode: "",
        voicePanelOpen: true
      });
      this.confirmVoiceUpload(tempFilePath, durationText, result.fileSize || 0);
    });
    this.recorderManager.onError(() => {
      this.voiceDiscarding = false;
      this.voiceHoldRecording = false;
      const isPetChat = this.data.voiceMode === "pet-chat";
      this.setData({ recordingVoice: false, voiceMode: "", voiceTempPath: "", voiceDurationText: "", petListening: false });
      if (isPetChat) {
        this.speakPet("麦克风好像没有打开，我没听清。");
        return;
      }
      wx.showToast({ title: "录音失败，请检查麦克风权限", icon: "none" });
    });
  },

  saveVoiceEntry(tempFilePath, durationText = "", fileSize = 0) {
    if (!tempFilePath) return;
    this.setData({ voiceTempPath: "", voiceDurationText: "", voiceMode: "", voicePanelOpen: false });
    this.createEntryFromFile(tempFilePath, "audio", fileSize || 0, `今日语录${durationText ? `-${durationText}` : ""}.mp3`, {
        mimeType: "audio/mp3",
        localOnlyMedia: true,
        skipBackup: true,
        note: "今日录音",
        initialStyle: {
          ...randomEntryStyle(Date.now()),
          cardWidth: 430,
          mediaHeight: 72,
          rotate: 0,
          span: 1
        }
      });
  },

  confirmVoiceUpload(tempFilePath, durationText = "", fileSize = 0) {
    wx.showModal({
      title: "保存这段语录吗？",
      content: durationText ? `录音时长 ${durationText}` : "录音已经完成，可以保存到今天的画布里。",
      confirmText: "保存",
      cancelText: "取消",
      success: (res) => {
        if (res.confirm) {
          this.saveVoiceEntry(tempFilePath, durationText, fileSize);
        } else {
          this.setData({ voiceTempPath: "", voiceDurationText: "", voiceMode: "", voicePanelOpen: false });
          wx.showToast({ title: "已取消", icon: "none" });
        }
      }
    });
  },

  beginVoiceRecording(mode = "panel") {
    if (!this.recorderManager) this.setupRecorder();
    if (!this.recorderManager) {
      wx.showToast({ title: "当前微信版本不支持录音", icon: "none" });
      return;
    }
    const startRecording = () => {
      this.voiceDiscarding = false;
      this.setData({
        ...closedFloatingPanelState(),
        recordingVoice: true,
        voiceMode: mode,
        voicePanelOpen: true,
        voiceTempPath: "",
        voiceDurationText: ""
      });
      this.recorderManager.start({
        duration: 60000,
        sampleRate: 16000,
        numberOfChannels: 1,
        encodeBitRate: 48000,
        format: "mp3"
      });
      wx.showToast({ title: mode === "hold" ? "按住录音中，松手完成" : "录音中，再点一次完成", icon: "none" });
    };
    wx.authorize({
      scope: "scope.record",
      success: startRecording,
      fail: () => {
        wx.showModal({
          title: "需要麦克风权限",
          content: "打开麦克风权限后，就可以把当天语录录到画布里。",
          confirmText: "去开启",
          success: (res) => {
            if (res.confirm && wx.openSetting) wx.openSetting();
          }
        });
      }
    });
  },

  recordDayVoice() {
    if (Date.now() < (this.suppressVoiceTapUntil || 0)) return;
    this.voiceHoldRecording = false;
    this.beginPetVoiceConversation({ fromHold: false });
  },

  startHoldVoiceRecord() {
    this.suppressVoiceTapUntil = Date.now() + 900;
    if (this.data.recordingVoice) return;
    this.voiceHoldRecording = true;
    this.beginPetVoiceConversation({ fromHold: true });
  },

  finishHoldVoiceRecord() {
    if (!this.voiceHoldRecording) return;
    this.voiceHoldRecording = false;
    if (!this.data.recordingVoice) return;
    this.suppressVoiceTapUntil = Date.now() + 900;
    if (this.data.voiceMode === "pet-chat" && this.recorderManager) this.recorderManager.stop();
  },

  cancelVoiceRecord() {
    this.voiceHoldRecording = false;
    if (this.data.recordingVoice && this.recorderManager) {
      this.voiceDiscarding = true;
      this.recorderManager.stop();
      return;
    }
    this.setData({ voicePanelOpen: false, voiceTempPath: "", voiceDurationText: "", voiceMode: "" });
  },

  stopAudioPlayback() {
    if (this.audioPlayer) {
      try {
        this.audioPlayer.stop();
        this.audioPlayer.destroy();
      } catch (error) {
        // Ignore player cleanup failures; the UI state below is the source of truth.
      }
      this.audioPlayer = null;
    }
    if (this.data.playingAudioId) {
      this.setData({ playingAudioId: "" });
      this.updateVisibleEntries();
    }
  },

  toggleAudioPlayback(event) {
    const id = String(event.currentTarget.dataset.id || "");
    if (!id) return;
    if (this.data.playingAudioId && String(this.data.playingAudioId) === id) {
      this.stopAudioPlayback();
      return;
    }
    const entry = this.data.entries.find((item) => String(item.id) === id);
    const source = entry ? uniqueList([
      entry.localPath,
      entry.sourceLocalPath,
      entry.mediaUrl,
      entry.mediaDataUrl,
      entry.img
    ])[0] || "" : "";
    if (!source) {
      wx.showToast({ title: "这段语音暂时无法播放", icon: "none" });
      return;
    }
    this.stopAudioPlayback();
    if (!wx.createInnerAudioContext) {
      wx.showToast({ title: "当前微信版本不支持播放语音", icon: "none" });
      return;
    }
    const player = wx.createInnerAudioContext();
    this.audioPlayer = player;
    player.src = source;
    player.obeyMuteSwitch = false;
    let playStarted = false;
    const startPlayback = () => {
      if (playStarted || this.audioPlayer !== player) return;
      playStarted = true;
      try {
        player.play();
      } catch (error) {
        this.stopAudioPlayback();
        wx.showToast({ title: "播放失败", icon: "none" });
      }
    };
    if (player.onCanplay) player.onCanplay(startPlayback);
    player.onEnded(() => this.stopAudioPlayback());
    player.onStop(() => {
      if (this.data.playingAudioId === id) this.setData({ playingAudioId: "" });
      this.updateVisibleEntries();
    });
    player.onError(() => {
      this.stopAudioPlayback();
      wx.showToast({ title: "播放失败", icon: "none" });
    });
    this.setData({ playingAudioId: id, mobileActiveEntryId: id, expandedTagId: "" });
    this.updateVisibleEntries();
    setTimeout(startPlayback, 80);
  },

  openUploadSheet() {
    wx.showActionSheet({
      itemList: ["上传图片/视频", "上传贴纸"],
      success: (res) => {
        if (res.tapIndex === 0) this.chooseMedia();
        if (res.tapIndex === 1) this.chooseSticker();
      }
    });
  },

  async chooseMedia() {
    try {
      const result = await wx.chooseMedia({
        count: 9,
        mediaType: ["image", "video"],
        sourceType: ["album", "camera"],
        sizeType: ["original", "compressed"]
      });
      for (const file of result.tempFiles || []) {
        await this.createEntryFromFile(file.tempFilePath, result.type || file.fileType || file.type || "image", file.size || 0);
      }
    } catch (error) {
      if (!String(error.errMsg || "").includes("cancel")) {
        wx.showToast({ title: "选择失败", icon: "none" });
      }
    }
  },

  async chooseSticker() {

    try {
      const result = await wx.chooseMedia({
        count: 9,
        mediaType: ["image"],
        sourceType: ["album", "camera"],
        sizeType: ["original", "compressed"]
      });
      for (const file of result.tempFiles || []) {
        try {
          wx.showLoading({ title: "生成贴纸中" });
          const uploaded = await api.uploadStickerCutout(file.tempFilePath);
          wx.hideLoading();
          if (uploaded && uploaded.url) {
            await this.createEntryFromUploaded(uploaded, file.tempFilePath, "image", file.size || 0, "贴纸.png", {
              isSticker: true,
              skipBackup: true
            });
          } else {
            throw new Error("服务器抠图没有返回结果");
          }
        } catch (error) {
          wx.hideLoading();
          wx.showToast({ title: error.message || vision.summarizeCutoutError(error), icon: "none" });
        }
      }
    } catch (error) {
      if (!String(error.errMsg || "").includes("cancel")) {
        wx.showToast({ title: "选择贴纸失败", icon: "none" });
      }
    }
  },
  getCanvasNode(selector) {
    return new Promise((resolve, reject) => {
      wx.createSelectorQuery()
        .in(this)
        .select(selector)
        .fields({ node: true, size: true })
        .exec((res) => {
          const node = res && res[0] && res[0].node;
          node ? resolve(node) : reject(new Error("canvas_missing"));
        });
    });
  },

  getImageInfoSafe(src) {
    return new Promise((resolve, reject) => {
      wx.getImageInfo({ src, success: resolve, fail: reject });
    });
  },

  canvasToTempFilePathSafe(options) {
    return new Promise((resolve, reject) => {
      wx.canvasToTempFilePath({ ...options, success: resolve, fail: reject });
    });
  },

  readFileBase64Safe(filePath) {
    return new Promise((resolve, reject) => {
      wx.getFileSystemManager().readFile({
        filePath,
        encoding: "base64",
        success: (res) => resolve(String(res.data || "")),
        fail: reject
      });
    });
  },

  writeBase64FileSafe(filePath, base64) {
    return new Promise((resolve, reject) => {
      wx.getFileSystemManager().writeFile({
        filePath,
        data: base64,
        encoding: "base64",
        success: resolve,
        fail: reject
      });
    });
  },

  copyFileSafe(srcPath, destPath) {
    return new Promise((resolve, reject) => {
      wx.getFileSystemManager().copyFile({
        srcPath,
        destPath,
        success: resolve,
        fail: reject
      });
    });
  },

  async persistLocalAsset(filePath, seed, options = {}) {
    const src = String(filePath || "");
    if (!src || !wx.env || !wx.env.USER_DATA_PATH) return src;
    if (src.indexOf(wx.env.USER_DATA_PATH) === 0) return src;
    const rawName = String(options.fileName || "").trim().toLowerCase();
    const rawMime = String(options.mimeType || "").trim().toLowerCase();
    const sourceExt = (src.split(".").pop() || "").toLowerCase();
    const ext = rawName.split(".").pop()
      || (rawMime.includes("png") ? "png"
        : rawMime.includes("webp") ? "webp"
        : rawMime.includes("jpeg") || rawMime.includes("jpg") ? "jpg"
        : rawMime.includes("gif") ? "gif"
        : rawMime.includes("mp4") ? "mp4"
        : sourceExt
        || (options.isSticker ? "png" : "dat"));
    const safeExt = String(ext || "dat").replace(/[^a-z0-9]/gi, "").toLowerCase() || "dat";
    const targetPath = `${wx.env.USER_DATA_PATH}/idea-local-${seed}.${safeExt}`;
    try {
      const fs = wx.getFileSystemManager();
      try {
        fs.unlinkSync(targetPath);
      } catch (error) {
        // ignore existing target cleanup failures
      }
      await this.copyFileSafe(src, targetPath);
      return targetPath;
    } catch (error) {
      return src;
    }
  },

  async materializeDataUrl(entry) {
    const dataUrl = String(entry && entry.mediaDataUrl || "");
    if (!dataUrl || entry.localPath) return normalizeEntry(entry);
    const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,(.+)$/i);
    if (!match || !wx.env || !wx.env.USER_DATA_PATH) return normalizeEntry(entry);
    const ext = match[1].toLowerCase().includes("png") ? "png" : match[1].toLowerCase().includes("webp") ? "webp" : "jpg";
    const filePath = `${wx.env.USER_DATA_PATH}/idea-wall-${entry.id || entry.createdAt}.${ext}`;
    try {
      await this.writeBase64FileSafe(filePath, match[2]);
      return normalizeEntry({
        ...entry,
        localPath: filePath,
        localPathCreatedAt: Date.now(),
        localDeviceId: getLocalDeviceId(),
        localPathPersisted: true
      });
    } catch (error) {
      return normalizeEntry(entry);
    }
  },

  downloadFileSafe(url) {
    return new Promise((resolve, reject) => {
      wx.downloadFile({
        url,
        success: (res) => {
          if (res.statusCode >= 200 && res.statusCode < 300 && res.tempFilePath) {
            resolve(res.tempFilePath);
            return;
          }
          reject(new Error(`download_${res.statusCode || "failed"}`));
        },
        fail: reject
      });
    });
  },

  async materializeRemoteMedia(entry) {
    const normalized = normalizeEntry(entry);
    if (normalized.localPath || normalized.mediaKind !== "image") return normalized;
    const mediaUrl = String(normalized.mediaUrl || normalized.img || "");
    if (!isRemoteUrl(mediaUrl) || !wx.env || !wx.env.USER_DATA_PATH) return normalized;
    try {
      const tempPath = await this.downloadFileSafe(mediaUrl);
      const ext = /\.png(?:[?#]|$)/i.test(mediaUrl) ? "png" : /\.webp(?:[?#]|$)/i.test(mediaUrl) ? "webp" : "jpg";
      const targetPath = `${wx.env.USER_DATA_PATH}/idea-wall-remote-${normalized.id || normalized.createdAt}.${ext}`;
      const fs = wx.getFileSystemManager();
      try {
        fs.unlinkSync(targetPath);
      } catch (error) {
        // The target file usually does not exist; ignore cleanup failures.
      }
      fs.saveFileSync(tempPath, targetPath);
      return normalizeEntry({
        ...normalized,
        localPath: targetPath,
        localPathCreatedAt: Date.now(),
        localDeviceId: getLocalDeviceId(),
        localPathPersisted: true
      });
    } catch (error) {
      return normalized;
    }
  },

  async materializeEntryMedia(entry) {
    const fromRemote = await this.materializeRemoteMedia(entry);
    if (fromRemote.localPath) return fromRemote;
    return this.materializeDataUrl(fromRemote);
  },

  async createImageBackupDataUrl(filePath, options = {}) {
    try {
      const [canvas, info] = await Promise.all([
        this.getCanvasNode("#stickerCutoutCanvas"),
        this.getImageInfoSafe(filePath)
      ]);
      if (!canvas || !info.width || !info.height) return "";
      const transparent = Boolean(options.transparent);
      const maxSide = options.maxSide || (transparent ? 280 : 360);
      const scale = Math.min(1, maxSide / Math.max(info.width, info.height));
      const width = Math.max(1, Math.round(info.width * scale));
      const height = Math.max(1, Math.round(info.height * scale));
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      const image = canvas.createImage();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
        image.src = filePath;
      });
      ctx.clearRect(0, 0, width, height);
      if (!transparent) {
        ctx.fillStyle = "#f7f1e8";
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(image, 0, 0, width, height);
      const fileType = transparent ? "png" : "jpg";
      const result = await this.canvasToTempFilePathSafe({
        canvas,
        fileType,
        quality: transparent ? 1 : 0.62,
        width,
        height,
        destWidth: width,
        destHeight: height
      });
      const base64 = await this.readFileBase64Safe(result.tempFilePath);
      if (!base64) return "";
      if (base64.length > 240000 && !options.retriedTiny) {
        return this.createImageBackupDataUrl(filePath, {
          ...options,
          maxSide: transparent ? 190 : 240,
          retriedTiny: true
        });
      }
      if (base64.length > 420000) return "";
      return `data:image/${fileType === "jpg" ? "jpeg" : "png"};base64,${base64}`;
    } catch (error) {
      return "";
    }
  },

  async createStickerUploadSource(filePath) {
    try {
      const [canvas, info] = await Promise.all([
        this.getCanvasNode("#stickerCutoutCanvas"),
        this.getImageInfoSafe(filePath)
      ]);
      if (!canvas || !info.width || !info.height) return filePath;
      const maxSide = 1480;
      const longest = Math.max(info.width, info.height);
      if (longest <= maxSide) return filePath;
      const scale = maxSide / longest;
      const width = Math.max(1, Math.round(info.width * scale));
      const height = Math.max(1, Math.round(info.height * scale));
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      const image = canvas.createImage();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
        image.src = filePath;
      });
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(image, 0, 0, width, height);
      const result = await this.canvasToTempFilePathSafe({
        canvas,
        fileType: "jpg",
        quality: 0.88,
        width,
        height,
        destWidth: width,
        destHeight: height
      });
      return result.tempFilePath || filePath;
    } catch (error) {
      return filePath;
    }
  },

  async tightenStickerBounds(filePath, options = {}) {
    try {
      const [canvas, info] = await Promise.all([
        this.getCanvasNode("#stickerCutoutCanvas"),
        this.getImageInfoSafe(filePath)
      ]);
      if (!canvas || !info.width || !info.height) return filePath;
      canvas.width = info.width;
      canvas.height = info.height;
      const ctx = canvas.getContext("2d");
      const image = canvas.createImage();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
        image.src = filePath;
      });
      ctx.clearRect(0, 0, info.width, info.height);
      ctx.drawImage(image, 0, 0, info.width, info.height);
      const imageData = ctx.getImageData(0, 0, info.width, info.height);
      const pixels = imageData.data;
      let minX = info.width;
      let minY = info.height;
      let maxX = -1;
      let maxY = -1;
      for (let y = 0; y < info.height; y += 1) {
        for (let x = 0; x < info.width; x += 1) {
          const alpha = pixels[(y * info.width + x) * 4 + 3];
          if (alpha <= 10) continue;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
        }
      }
      if (maxX < minX || maxY < minY) return filePath;
      const cropWidth = maxX - minX + 1;
      const cropHeight = maxY - minY + 1;
      const addOutline = Boolean(options.addOutline);
      const trimAlphaThreshold = clamp(numberValue(options.trimAlphaThreshold, addOutline ? 150 : 170), 1, 255);
      const exportPadding = Math.max(2, numberValue(options.exportPadding, addOutline ? 3 : 2));
      const outlineRadius = addOutline
        ? clamp(
          Math.round(Math.min(cropWidth, cropHeight) * numberValue(options.outlineRatio, 0.018)),
          numberValue(options.outlineMin, 4),
          numberValue(options.outlineMax, 10)
        )
        : 0;
      const shadowRadius = addOutline ? outlineRadius + Math.max(2, Math.round(outlineRadius * 0.55)) : 0;
      const padding = Math.max(
        4,
        Math.round(Math.min(cropWidth, cropHeight) * numberValue(options.paddingRatio, 0.03)),
        addOutline ? outlineRadius + 8 : 0
      );
      const outWidth = cropWidth + padding * 2;
      const outHeight = cropHeight + padding * 2;
      canvas.width = outWidth;
      canvas.height = outHeight;
      const outCtx = canvas.getContext("2d");
      outCtx.clearRect(0, 0, outWidth, outHeight);
      outCtx.drawImage(image, minX, minY, cropWidth, cropHeight, padding, padding, cropWidth, cropHeight);
      if (addOutline) {
        const outlinedImageData = outCtx.getImageData(0, 0, outWidth, outHeight);
        const sourcePixels = new Uint8ClampedArray(outlinedImageData.data);
        const outlinedPixels = outCtx.createImageData(outWidth, outHeight);
        const targetPixels = outlinedPixels.data;
        const total = outWidth * outHeight;
        const outlineSq = outlineRadius * outlineRadius;
        const shadowSq = shadowRadius * shadowRadius;
        for (let pos = 0; pos < total; pos += 1) {
          const idx = pos * 4;
          if (sourcePixels[idx + 3] <= 14) continue;
          const x = pos % outWidth;
          const y = Math.floor(pos / outWidth);
          for (let oy = -shadowRadius; oy <= shadowRadius; oy += 1) {
            for (let ox = -shadowRadius; ox <= shadowRadius; ox += 1) {
              const distanceSq = (ox * ox) + (oy * oy);
              if (distanceSq > shadowSq) continue;
              const nx = x + ox;
              const ny = y + oy;
              if (nx < 0 || ny < 0 || nx >= outWidth || ny >= outHeight) continue;
              const target = (ny * outWidth + nx) * 4;
              if (distanceSq <= outlineSq) {
                targetPixels[target] = 255;
                targetPixels[target + 1] = 255;
                targetPixels[target + 2] = 255;
                targetPixels[target + 3] = Math.max(targetPixels[target + 3], 255);
              } else {
                const distance = Math.sqrt(distanceSq);
                const strength = 1 - ((distance - outlineRadius) / Math.max(1, shadowRadius - outlineRadius));
                const shadowAlpha = clamp(Math.round(74 * strength), 0, 82);
                if (shadowAlpha > targetPixels[target + 3]) {
                  targetPixels[target] = 144;
                  targetPixels[target + 1] = 132;
                  targetPixels[target + 2] = 123;
                  targetPixels[target + 3] = shadowAlpha;
                }
              }
            }
          }
        }
        for (let idx = 0; idx < sourcePixels.length; idx += 4) {
          if (sourcePixels[idx + 3] <= 0) continue;
          targetPixels[idx] = sourcePixels[idx];
          targetPixels[idx + 1] = sourcePixels[idx + 1];
          targetPixels[idx + 2] = sourcePixels[idx + 2];
          targetPixels[idx + 3] = sourcePixels[idx + 3];
        }
        outCtx.clearRect(0, 0, outWidth, outHeight);
        outCtx.putImageData(outlinedPixels, 0, 0);
      }
      const exportImageData = outCtx.getImageData(0, 0, outWidth, outHeight);
      const exportPixels = exportImageData.data;
      let trimMinX = outWidth;
      let trimMinY = outHeight;
      let trimMaxX = -1;
      let trimMaxY = -1;
      for (let y = 0; y < outHeight; y += 1) {
        for (let x = 0; x < outWidth; x += 1) {
          const alpha = exportPixels[(y * outWidth + x) * 4 + 3];
          if (alpha < trimAlphaThreshold) continue;
          if (x < trimMinX) trimMinX = x;
          if (y < trimMinY) trimMinY = y;
          if (x > trimMaxX) trimMaxX = x;
          if (y > trimMaxY) trimMaxY = y;
        }
      }
      if (trimMaxX >= trimMinX && trimMaxY >= trimMinY) {
        const trimmedWidth = trimMaxX - trimMinX + 1;
        const trimmedHeight = trimMaxY - trimMinY + 1;
        const finalWidth = trimmedWidth + exportPadding * 2;
        const finalHeight = trimmedHeight + exportPadding * 2;
        canvas.width = finalWidth;
        canvas.height = finalHeight;
        const finalCtx = canvas.getContext("2d");
        finalCtx.clearRect(0, 0, finalWidth, finalHeight);
        finalCtx.putImageData(exportImageData, exportPadding - trimMinX, exportPadding - trimMinY);
        const result = await this.canvasToTempFilePathSafe({
          canvas,
          fileType: "png",
          quality: 1,
          width: finalWidth,
          height: finalHeight,
          destWidth: finalWidth,
          destHeight: finalHeight
        });
        return result.tempFilePath || filePath;
      }
      const result = await this.canvasToTempFilePathSafe({
        canvas,
        fileType: "png",
        quality: 1,
        width: outWidth,
        height: outHeight,
        destWidth: outWidth,
        destHeight: outHeight
      });
      return result.tempFilePath || filePath;
    } catch (error) {
      return filePath;
    }
  },

  async createStickerCutoutLocalFile(filePath) {
    try {
      const [canvas, info] = await Promise.all([
        this.getCanvasNode("#stickerCutoutCanvas"),
        this.getImageInfoSafe(filePath)
      ]);
      if (!canvas || !info.width || !info.height) throw new Error("sticker_canvas_missing");
      const maxSide = 640;
      const scale = Math.min(1, maxSide / Math.max(info.width, info.height));
      const width = Math.max(1, Math.round(info.width * scale));
      const height = Math.max(1, Math.round(info.height * scale));
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      const image = canvas.createImage();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
        image.src = filePath;
      });
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(image, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;
      const total = width * height;
      const lumaOf = (r, g, b) => (0.299 * r) + (0.587 * g) + (0.114 * b);
      const saturationOf = (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b);
      const colorDistance = (r1, g1, b1, r2, g2, b2) => Math.sqrt(
        ((r1 - r2) ** 2) * 0.62
        + ((g1 - g2) ** 2) * 0.9
        + ((b1 - b2) ** 2) * 0.46
      );
      const pixelIndex = (x, y) => (y * width + x) * 4;
      const colorAt = (pos) => {
        const idx = pos * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        return { r, g, b, y: lumaOf(r, g, b), s: saturationOf(r, g, b), a: data[idx + 3] };
      };
      const toneDistance = (sample, tone) => colorDistance(sample.r, sample.g, sample.b, tone.r, tone.g, tone.b)
        + Math.abs(sample.y - tone.y) * 0.3
        + Math.abs(sample.s - tone.s) * 0.13;
      const clusterTones = (samples, maxCount = 14, mergeDistance = 34) => {
        const tones = [];
        samples.forEach((sample) => {
          let picked = -1;
          let pickedDistance = Infinity;
          tones.forEach((tone, index) => {
            const distance = toneDistance(sample, tone);
            if (distance < pickedDistance) {
              pickedDistance = distance;
              picked = index;
            }
          });
          if (picked >= 0 && pickedDistance < mergeDistance) {
            const tone = tones[picked];
            const nextWeight = tone.weight + sample.weight;
            tone.r = ((tone.r * tone.weight) + (sample.r * sample.weight)) / nextWeight;
            tone.g = ((tone.g * tone.weight) + (sample.g * sample.weight)) / nextWeight;
            tone.b = ((tone.b * tone.weight) + (sample.b * sample.weight)) / nextWeight;
            tone.y = ((tone.y * tone.weight) + (sample.y * sample.weight)) / nextWeight;
            tone.s = ((tone.s * tone.weight) + (sample.s * sample.weight)) / nextWeight;
            tone.weight = nextWeight;
          } else if (tones.length < maxCount) {
            tones.push({ ...sample });
          }
        });
        return tones.sort((a, b) => b.weight - a.weight);
      };
      const nearestToneDistance = (sample, tones) => tones.reduce(
        (best, tone) => Math.min(best, toneDistance(sample, tone)),
        Infinity
      );
      const alphaTransparentCount = (() => {
        let count = 0;
        for (let pos = 0; pos < total; pos += 1) {
          if (data[pos * 4 + 3] < 210) count += 1;
        }
        return count;
      })();
      const hasUsefulAlpha = alphaTransparentCount > total * 0.035 && alphaTransparentCount < total * 0.96;
      if (hasUsefulAlpha) {
        const outlined = this.renderStickerFromMask(canvas, ctx, data, width, height, (pos) => data[pos * 4 + 3] > 24, {
          outlineRatio: 0.024,
          paddingRatio: 0.018
        });
        if (outlined) return outlined;
      }
      const edgeBand = Math.max(3, Math.round(Math.min(width, height) / 34));
      const edgeStep = Math.max(1, Math.round(Math.min(width, height) / 130));
      const edgeSamples = [];
      const pushEdgeSample = (x, y, edgeWeight = 1) => {
        if (x < 0 || y < 0 || x >= width || y >= height) return;
        const idx = pixelIndex(x, y);
        if (data[idx + 3] <= 8) return;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        edgeSamples.push({
          r,
          g,
          b,
          y: lumaOf(r, g, b),
          s: saturationOf(r, g, b),
          weight: edgeWeight
        });
      };
      for (let band = 0; band < edgeBand; band += 1) {
        const weight = band === 0 ? 1.45 : 1;
        for (let x = band; x < width - band; x += edgeStep) {
          pushEdgeSample(x, band, weight);
          pushEdgeSample(x, height - 1 - band, weight);
        }
        for (let y = band; y < height - band; y += edgeStep) {
          pushEdgeSample(band, y, weight);
          pushEdgeSample(width - 1 - band, y, weight);
        }
      }
      if (edgeSamples.length < 20) return "";
      const dominantTones = clusterTones(edgeSamples, 16, 34).slice(0, 12);
      const edgeDistanceStats = edgeSamples.reduce((stats, sample) => {
        const nearest = nearestToneDistance(sample, dominantTones);
        stats.sum += nearest;
        stats.sumSq += nearest * nearest;
        return stats;
      }, { sum: 0, sumSq: 0 });
      const edgeDistanceMean = edgeDistanceStats.sum / Math.max(1, edgeSamples.length);
      const edgeDistanceVariance = Math.max(
        0,
        (edgeDistanceStats.sumSq / Math.max(1, edgeSamples.length)) - (edgeDistanceMean ** 2)
      );
      const edgeDistanceStd = Math.sqrt(edgeDistanceVariance);
      const hardThreshold = clamp(34 + edgeDistanceMean * 0.78 + edgeDistanceStd * 0.36, 40, 92);
      const softThreshold = clamp(hardThreshold + 18 + edgeDistanceStd * 0.28, 62, 126);
      const bgDistanceCache = new Float32Array(total);
      const pixelBgScore = (pos) => {
        if (bgDistanceCache[pos]) return bgDistanceCache[pos];
        const nearest = nearestToneDistance(colorAt(pos), dominantTones);
        bgDistanceCache[pos] = nearest || 0.0001;
        return bgDistanceCache[pos];
      };
      const visited = new Uint8Array(total);
      const queue = new Int32Array(total);
      let head = 0;
      let tail = 0;
      const enqueue = (x, y, relaxed = false) => {
        if (x < 0 || y < 0 || x >= width || y >= height) return;
        const pos = y * width + x;
        if (visited[pos]) return;
        const idx = pos * 4;
        const distance = pixelBgScore(pos);
        const edgeBias = Math.max(0, edgeBand * 2 - Math.min(x, y, width - 1 - x, height - 1 - y)) * 2.2;
        const threshold = (relaxed ? softThreshold : hardThreshold) + edgeBias;
        if (data[idx + 3] <= 4 || distance <= threshold) {
          visited[pos] = 1;
          queue[tail] = pos;
          tail += 1;
        }
      };
      for (let x = 0; x < width; x += 1) {
        enqueue(x, 0);
        enqueue(x, height - 1);
      }
      for (let y = 0; y < height; y += 1) {
        enqueue(0, y);
        enqueue(width - 1, y);
      }
      while (head < tail) {
        const pos = queue[head];
        head += 1;
        const x = pos % width;
        const y = Math.floor(pos / width);
        enqueue(x + 1, y, true);
        enqueue(x - 1, y, true);
        enqueue(x, y + 1, true);
        enqueue(x, y - 1, true);
        enqueue(x + 1, y + 1, true);
        enqueue(x + 1, y - 1, true);
        enqueue(x - 1, y + 1, true);
        enqueue(x - 1, y - 1, true);
      }
      const removedRatio = tail / total;
      if (removedRatio > 0.992) {
        return "";
      }
      const renderEdgeCutout = () => this.renderStickerFromSubjectMask(
        canvas,
        ctx,
        data,
        width,
        height,
        (pos) => !visited[pos] && data[pos * 4 + 3] > 8,
        {
          outlineRatio: 0.023,
          paddingRatio: 0.018
        }
      );
      const centerX = width / 2;
      const centerY = height / 2;
      const centerPriorOf = (x, y) => {
        const dx = (x - centerX) / Math.max(1, width * 0.5);
        const dy = (y - centerY) / Math.max(1, height * 0.54);
        return clamp(1 - Math.sqrt(dx * dx + dy * dy), 0, 1);
      };
      const foregroundSamples = [];
      const centerStep = Math.max(1, Math.round(Math.min(width, height) / 115));
      for (let y = Math.round(height * 0.16); y < Math.round(height * 0.86); y += centerStep) {
        for (let x = Math.round(width * 0.12); x < Math.round(width * 0.88); x += centerStep) {
          const pos = y * width + x;
          const idx = pos * 4;
          if (data[idx + 3] <= 8 || visited[pos]) continue;
          const prior = centerPriorOf(x, y);
          const bgScore = pixelBgScore(pos);
          if (prior > 0.16 && bgScore > hardThreshold * (0.62 + (0.22 * (1 - prior)))) {
            foregroundSamples.push({ ...colorAt(pos), weight: 0.7 + prior * 1.8 });
          }
        }
      }
      if (foregroundSamples.length < 16) {
        for (let y = Math.round(height * 0.28); y < Math.round(height * 0.72); y += centerStep) {
          for (let x = Math.round(width * 0.24); x < Math.round(width * 0.76); x += centerStep) {
            const pos = y * width + x;
            if (data[pos * 4 + 3] > 8 && !visited[pos]) foregroundSamples.push({ ...colorAt(pos), weight: 1.1 });
          }
        }
      }
      if (foregroundSamples.length < 12) return await renderEdgeCutout();
      const foregroundTones = clusterTones(foregroundSamples, 14, 38).slice(0, 10);
      if (!foregroundTones.length) return "";
      const fgDistanceCache = new Float32Array(total);
      const pixelFgScore = (pos) => {
        if (fgDistanceCache[pos]) return fgDistanceCache[pos];
        const nearest = nearestToneDistance(colorAt(pos), foregroundTones);
        fgDistanceCache[pos] = nearest || 0.0001;
        return fgDistanceCache[pos];
      };
      const candidateMask = new Uint8Array(total);
      for (let pos = 0; pos < total; pos += 1) {
        const idx = pos * 4;
        if (data[idx + 3] <= 8) continue;
        const x = pos % width;
        const y = Math.floor(pos / width);
        const score = pixelBgScore(pos);
        const fgScore = pixelFgScore(pos);
        const centerPrior = centerPriorOf(x, y);
        const edgePenalty = Math.max(0, 0.18 - Math.min(x, y, width - 1 - x, height - 1 - y) / Math.max(width, height)) * 46;
        const subjectScore = score - fgScore * 0.72 + centerPrior * 30 - edgePenalty;
        if (
          !visited[pos]
          && (
            subjectScore > 10
            || (score > hardThreshold * 1.02 && fgScore < score * 0.9)
            || (centerPrior > 0.52 && fgScore < score * 1.12)
          )
        ) {
          candidateMask[pos] = 1;
        }
      }
      const scratchMask = new Uint8Array(total);
      for (let pass = 0; pass < 3; pass += 1) {
        scratchMask.set(candidateMask);
        for (let pos = 0; pos < total; pos += 1) {
          const x = pos % width;
          const y = Math.floor(pos / width);
          if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
            if (visited[pos]) scratchMask[pos] = 0;
            continue;
          }
          let neighbors = 0;
          for (let oy = -1; oy <= 1; oy += 1) {
            for (let ox = -1; ox <= 1; ox += 1) {
              if (!ox && !oy) continue;
              const next = (y + oy) * width + (x + ox);
              if (candidateMask[next]) neighbors += 1;
            }
          }
          if (candidateMask[pos]) {
            if (neighbors <= 1 && pixelBgScore(pos) < softThreshold * 0.92) scratchMask[pos] = 0;
          } else if (!visited[pos] && neighbors >= 5 && pixelBgScore(pos) >= hardThreshold * 0.82) {
            scratchMask[pos] = 1;
          }
        }
        candidateMask.set(scratchMask);
      }
      const labels = new Int32Array(total);
      labels.fill(-1);
      const componentQueue = new Int32Array(total);
      const components = [];
      for (let start = 0; start < total; start += 1) {
        if (!candidateMask[start] || labels[start] >= 0) continue;
        const componentId = components.length;
        let qHead = 0;
        let qTail = 0;
        let count = 0;
        let sumX = 0;
        let sumY = 0;
        let minX = width;
        let minY = height;
        let maxX = -1;
        let maxY = -1;
        let touchesEdge = false;
        labels[start] = componentId;
        componentQueue[qTail] = start;
        qTail += 1;
        while (qHead < qTail) {
          const pos = componentQueue[qHead];
          qHead += 1;
          count += 1;
          const x = pos % width;
          const y = Math.floor(pos / width);
          sumX += x;
          sumY += y;
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
          if (x <= 1 || y <= 1 || x >= width - 2 || y >= height - 2) touchesEdge = true;
          const neighbors = [
            pos - 1,
            pos + 1,
            pos - width,
            pos + width,
            pos - width - 1,
            pos - width + 1,
            pos + width - 1,
            pos + width + 1
          ];
          for (let nIndex = 0; nIndex < neighbors.length; nIndex += 1) {
            const next = neighbors[nIndex];
            if (next < 0 || next >= total || labels[next] >= 0 || !candidateMask[next]) continue;
            if ((next === pos - 1 && x === 0) || (next === pos + 1 && x === width - 1)) continue;
            if ((next === pos - width - 1 || next === pos + width - 1) && x === 0) continue;
            if ((next === pos - width + 1 || next === pos + width + 1) && x === width - 1) continue;
            labels[next] = componentId;
            componentQueue[qTail] = next;
            qTail += 1;
          }
        }
        const cx = sumX / Math.max(1, count);
        const cy = sumY / Math.max(1, count);
        const centerDistance = Math.sqrt(((cx - centerX) / width) ** 2 + ((cy - centerY) / height) ** 2);
        const boxArea = Math.max(1, (maxX - minX + 1) * (maxY - minY + 1));
        const compactness = count / boxArea;
        const score = count
          * (1.42 - Math.min(1, centerDistance * 1.72))
          * clamp(0.74 + compactness * 0.9, 0.74, 1.18)
          * (touchesEdge ? 0.76 : 1.06);
        components.push({ count, score, centerDistance, compactness, minX, minY, maxX, maxY, touchesEdge });
      }
      const best = components.reduce((picked, item, index) => (
        !picked || item.score > picked.score ? { ...item, index } : picked
      ), null);
      if (!best || best.count < total * 0.008) {
        return await renderEdgeCutout();
      }
      const foregroundRatio = components.reduce((sum, component, index) => (
        index === best.index || (
          component.count > best.count * 0.12
          && component.score > best.score * 0.24
          && component.centerDistance < 0.6
        ) ? sum + component.count : sum
      ), 0) / total;
      if (foregroundRatio < 0.012 || foregroundRatio > 0.9) {
        return await renderEdgeCutout();
      }
      const keepComponents = new Uint8Array(components.length);
      components.forEach((component, index) => {
        const overlapsBestBox = !(
          component.maxX < best.minX - width * 0.08
          || component.minX > best.maxX + width * 0.08
          || component.maxY < best.minY - height * 0.08
          || component.minY > best.maxY + height * 0.08
        );
        if (
          index === best.index
          || (component.count > best.count * 0.1 && component.centerDistance < 0.48 && overlapsBestBox)
          || (component.count > best.count * 0.3 && component.score > best.score * 0.26)
        ) {
          keepComponents[index] = 1;
        }
      });
      for (let pos = 0; pos < total; pos += 1) {
        const idx = pos * 4;
        const label = labels[pos];
        if (label < 0 || !keepComponents[label]) {
          data[idx + 3] = 0;
        }
      }
      return await this.renderStickerFromMask(canvas, ctx, data, width, height, (pos) => data[pos * 4 + 3] > 18, {
        outlineRatio: 0.023,
        paddingRatio: 0.018
      }) || await renderEdgeCutout();
    } catch (error) {
      return "";
    }
  },

  async renderStickerFromSubjectMask(canvas, ctx, sourcePixels, width, height, keepCandidate, options = {}) {
    const total = width * height;
    const labels = new Int32Array(total);
    labels.fill(-1);
    const queue = new Int32Array(total);
    const components = [];
    const centerX = width / 2;
    const centerY = height / 2;
    const isCandidate = (pos) => Boolean(keepCandidate(pos));
    for (let start = 0; start < total; start += 1) {
      if (!isCandidate(start) || labels[start] >= 0) continue;
      const componentId = components.length;
      let head = 0;
      let tail = 0;
      let count = 0;
      let sumX = 0;
      let sumY = 0;
      let minX = width;
      let minY = height;
      let maxX = -1;
      let maxY = -1;
      let edgeHits = 0;
      labels[start] = componentId;
      queue[tail] = start;
      tail += 1;
      while (head < tail) {
        const pos = queue[head];
        head += 1;
        const x = pos % width;
        const y = Math.floor(pos / width);
        count += 1;
        sumX += x;
        sumY += y;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
        if (x <= 2 || y <= 2 || x >= width - 3 || y >= height - 3) edgeHits += 1;
        const neighbors = [pos - 1, pos + 1, pos - width, pos + width, pos - width - 1, pos - width + 1, pos + width - 1, pos + width + 1];
        for (let index = 0; index < neighbors.length; index += 1) {
          const next = neighbors[index];
          if (next < 0 || next >= total || labels[next] >= 0 || !isCandidate(next)) continue;
          if ((next === pos - 1 && x === 0) || (next === pos + 1 && x === width - 1)) continue;
          if ((next === pos - width - 1 || next === pos + width - 1) && x === 0) continue;
          if ((next === pos - width + 1 || next === pos + width + 1) && x === width - 1) continue;
          labels[next] = componentId;
          queue[tail] = next;
          tail += 1;
        }
      }
      const cx = sumX / Math.max(1, count);
      const cy = sumY / Math.max(1, count);
      const centerDistance = Math.sqrt(((cx - centerX) / width) ** 2 + ((cy - centerY) / height) ** 2);
      const boxArea = Math.max(1, (maxX - minX + 1) * (maxY - minY + 1));
      const compactness = count / boxArea;
      const edgeRatio = edgeHits / Math.max(1, count);
      const score = count
        * clamp(1.38 - centerDistance * 1.55, 0.32, 1.38)
        * clamp(0.78 + compactness * 0.86, 0.78, 1.2)
        * (edgeRatio > 0.08 ? 0.58 : 1);
      components.push({ count, score, centerDistance, compactness, minX, minY, maxX, maxY });
    }
    const best = components.reduce((picked, item, index) => (
      !picked || item.score > picked.score ? { ...item, index } : picked
    ), null);
    if (!best || best.count < total * 0.006) return "";
    const keepComponents = new Uint8Array(components.length);
    components.forEach((component, index) => {
      const overlapsBestBox = !(
        component.maxX < best.minX - width * 0.09
        || component.minX > best.maxX + width * 0.09
        || component.maxY < best.minY - height * 0.09
        || component.minY > best.maxY + height * 0.09
      );
      if (
        index === best.index
        || (component.count > best.count * 0.1 && component.centerDistance < 0.52 && overlapsBestBox)
        || (component.count > best.count * 0.24 && component.score > best.score * 0.22)
      ) {
        keepComponents[index] = 1;
      }
    });
    let keptCount = 0;
    const keepFinal = new Uint8Array(total);
    for (let pos = 0; pos < total; pos += 1) {
      const label = labels[pos];
      if (label >= 0 && keepComponents[label]) {
        keepFinal[pos] = 1;
        keptCount += 1;
      }
    }
    const keptRatio = keptCount / total;
    if (keptRatio < 0.008 || keptRatio > 0.88) return "";
    const cleanedMask = this.refineStickerMask(keepFinal, width, height, {
      loose: Boolean(options.allowLoose)
    });
    return await this.renderStickerFromMask(
      canvas,
      ctx,
      sourcePixels,
      width,
      height,
      (pos) => cleanedMask[pos],
      options
    );
  },

  async createStickerLooseCutoutLocalFile(filePath) {
    try {
      const [canvas, info] = await Promise.all([
        this.getCanvasNode("#stickerCutoutCanvas"),
        this.getImageInfoSafe(filePath)
      ]);
      if (!canvas || !info.width || !info.height) return "";
      const maxSide = 620;
      const scale = Math.min(1, maxSide / Math.max(info.width, info.height));
      const width = Math.max(1, Math.round(info.width * scale));
      const height = Math.max(1, Math.round(info.height * scale));
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      const image = canvas.createImage();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
        image.src = filePath;
      });
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(image, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;
      const total = width * height;
      const lumaOf = (r, g, b) => (0.299 * r) + (0.587 * g) + (0.114 * b);
      const saturationOf = (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b);
      const colorDistance = (a, b) => Math.sqrt(
        ((a.r - b.r) ** 2) * 0.62
        + ((a.g - b.g) ** 2) * 0.9
        + ((a.b - b.b) ** 2) * 0.46
      ) + Math.abs(a.y - b.y) * 0.26 + Math.abs(a.s - b.s) * 0.12;
      const sampleAt = (x, y, weight = 1) => {
        const px = clamp(Math.round(x), 0, width - 1);
        const py = clamp(Math.round(y), 0, height - 1);
        const idx = (py * width + px) * 4;
        return {
          r: data[idx],
          g: data[idx + 1],
          b: data[idx + 2],
          y: lumaOf(data[idx], data[idx + 1], data[idx + 2]),
          s: saturationOf(data[idx], data[idx + 1], data[idx + 2]),
          weight
        };
      };
      const clusterTones = (samples, maxCount = 16, mergeDistance = 38) => {
        const tones = [];
        samples.forEach((sample) => {
          let picked = -1;
          let pickedDistance = Infinity;
          tones.forEach((tone, index) => {
            const distance = colorDistance(sample, tone);
            if (distance < pickedDistance) {
              pickedDistance = distance;
              picked = index;
            }
          });
          if (picked >= 0 && pickedDistance < mergeDistance) {
            const tone = tones[picked];
            const nextWeight = tone.weight + sample.weight;
            tone.r = ((tone.r * tone.weight) + (sample.r * sample.weight)) / nextWeight;
            tone.g = ((tone.g * tone.weight) + (sample.g * sample.weight)) / nextWeight;
            tone.b = ((tone.b * tone.weight) + (sample.b * sample.weight)) / nextWeight;
            tone.y = ((tone.y * tone.weight) + (sample.y * sample.weight)) / nextWeight;
            tone.s = ((tone.s * tone.weight) + (sample.s * sample.weight)) / nextWeight;
            tone.weight = nextWeight;
          } else if (tones.length < maxCount) {
            tones.push({ ...sample });
          }
        });
        return tones.sort((a, b) => b.weight - a.weight);
      };
      const nearestDistance = (sample, tones) => tones.reduce((best, tone) => Math.min(best, colorDistance(sample, tone)), Infinity);
      const edgeSamples = [];
      const edgeStep = Math.max(2, Math.round(Math.min(width, height) / 42));
      for (let x = 0; x < width; x += edgeStep) {
        edgeSamples.push(sampleAt(x, 0, 1.4), sampleAt(x, height - 1, 1.4));
        edgeSamples.push(sampleAt(x, height * 0.05), sampleAt(x, height * 0.95));
      }
      for (let y = 0; y < height; y += edgeStep) {
        edgeSamples.push(sampleAt(0, y, 1.4), sampleAt(width - 1, y, 1.4));
        edgeSamples.push(sampleAt(width * 0.05, y), sampleAt(width * 0.95, y));
      }
      const foregroundSamples = [];
      const centerStep = Math.max(3, Math.round(Math.min(width, height) / 36));
      for (let y = height * 0.18; y <= height * 0.84; y += centerStep) {
        for (let x = width * 0.18; x <= width * 0.82; x += centerStep) {
          const dx = (x - width / 2) / Math.max(1, width * 0.48);
          const dy = (y - height / 2) / Math.max(1, height * 0.56);
          const prior = clamp(1 - Math.sqrt(dx * dx + dy * dy), 0, 1);
          if (prior > 0.05) foregroundSamples.push(sampleAt(x, y, 0.65 + prior * 1.9));
        }
      }
      const bgTones = clusterTones(edgeSamples, 16, 36).slice(0, 12);
      const fgTones = clusterTones(foregroundSamples, 16, 42).slice(0, 12);
      if (!bgTones.length || !fgTones.length) return "";
      const lumaCache = new Float32Array(total);
      for (let pos = 0; pos < total; pos += 1) {
        const idx = pos * 4;
        lumaCache[pos] = lumaOf(data[idx], data[idx + 1], data[idx + 2]);
      }
      const centerPriorOf = (x, y) => {
        const dx = (x - width / 2) / Math.max(1, width * 0.47);
        const dy = (y - height / 2) / Math.max(1, height * 0.58);
        return clamp(1 - Math.sqrt(dx * dx + dy * dy), 0, 1);
      };
      const scores = [];
      const scoreMap = new Float32Array(total);
      const scoreAt = (pos) => {
        const idx = pos * 4;
        if (data[idx + 3] <= 8) return -999;
        const x = pos % width;
        const y = Math.floor(pos / width);
        const sample = {
          r: data[idx],
          g: data[idx + 1],
          b: data[idx + 2],
          y: lumaCache[pos],
          s: saturationOf(data[idx], data[idx + 1], data[idx + 2])
        };
        const bgDistance = nearestDistance(sample, bgTones);
        const fgDistance = nearestDistance(sample, fgTones);
        const right = x < width - 1 ? pos + 1 : pos;
        const down = y < height - 1 ? pos + width : pos;
        const gradient = Math.abs(lumaCache[pos] - lumaCache[right]) + Math.abs(lumaCache[pos] - lumaCache[down]);
        const centerPrior = centerPriorOf(x, y);
        const edgeDepth = Math.min(x, y, width - 1 - x, height - 1 - y) / Math.max(1, Math.min(width, height));
        const edgePenalty = edgeDepth < 0.08 ? (0.08 - edgeDepth) * 220 : 0;
        const raw = bgDistance * 0.88 - fgDistance * 0.58 + centerPrior * 44 + Math.min(42, gradient) * 0.22 - edgePenalty;
        return raw;
      };
      for (let pos = 0; pos < total; pos += 1) {
        const score = scoreAt(pos);
        scoreMap[pos] = score;
        if (score > -100) scores.push(score);
      }
      if (scores.length < total * 0.12) return "";
      scores.sort((a, b) => a - b);
      const percentile = (ratio) => scores[Math.max(0, Math.min(scores.length - 1, Math.floor(scores.length * ratio)))];
      const highThreshold = Math.max(10, percentile(0.7));
      const lowThreshold = Math.max(2, percentile(0.56));
      const mask = new Uint8Array(total);
      for (let pos = 0; pos < total; pos += 1) {
        const idx = pos * 4;
        if (data[idx + 3] <= 8) continue;
        const x = pos % width;
        const y = Math.floor(pos / width);
        const centerPrior = centerPriorOf(x, y);
        if (
          scoreMap[pos] >= highThreshold
          || (centerPrior > 0.46 && scoreMap[pos] >= lowThreshold)
          || (centerPrior > 0.7 && scoreMap[pos] >= lowThreshold - 9)
        ) {
          mask[pos] = 1;
        }
      }
      const scratch = new Uint8Array(total);
      for (let pass = 0; pass < 4; pass += 1) {
        scratch.set(mask);
        for (let pos = 0; pos < total; pos += 1) {
          const x = pos % width;
          const y = Math.floor(pos / width);
          if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
            scratch[pos] = 0;
            continue;
          }
          let neighbors = 0;
          for (let oy = -1; oy <= 1; oy += 1) {
            for (let ox = -1; ox <= 1; ox += 1) {
              if (!ox && !oy) continue;
              if (mask[(y + oy) * width + (x + ox)]) neighbors += 1;
            }
          }
          if (mask[pos] && neighbors <= 1) scratch[pos] = 0;
          if (!mask[pos] && neighbors >= 6 && scoreMap[pos] >= lowThreshold - 4) scratch[pos] = 1;
        }
        mask.set(scratch);
      }
      return await this.renderStickerFromSubjectMask(
        canvas,
        ctx,
        data,
        width,
        height,
        (pos) => mask[pos],
        {
          outlineRatio: 0.023,
          paddingRatio: 0.018,
          allowLoose: true
        }
      );
    } catch (error) {
      return "";
    }
  },

  refineStickerMask(mask, width, height, options = {}) {
    const total = width * height;
    const loose = Boolean(options.loose);
    let current = new Uint8Array(mask);
    const neighborCount = (source, pos) => {
      const x = pos % width;
      const y = Math.floor(pos / width);
      let count = 0;
      for (let oy = -1; oy <= 1; oy += 1) {
        for (let ox = -1; ox <= 1; ox += 1) {
          if (!ox && !oy) continue;
          const nx = x + ox;
          const ny = y + oy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          if (source[ny * width + nx]) count += 1;
        }
      }
      return count;
    };
    const smoothPass = (source, mode) => {
      const next = new Uint8Array(source);
      for (let pos = 0; pos < total; pos += 1) {
        const x = pos % width;
        const y = Math.floor(pos / width);
        if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
          next[pos] = 0;
          continue;
        }
        const neighbors = neighborCount(source, pos);
        if (mode === "erode") {
          if (source[pos] && neighbors < (loose ? 3 : 4)) next[pos] = 0;
        } else if (mode === "dilate") {
          if (!source[pos] && neighbors >= (loose ? 5 : 6)) next[pos] = 1;
        } else {
          if (source[pos] && neighbors <= 1) next[pos] = 0;
          if (!source[pos] && neighbors >= 7) next[pos] = 1;
        }
      }
      return next;
    };
    current = smoothPass(current, "trim");
    current = smoothPass(current, "erode");
    current = smoothPass(current, "dilate");
    current = smoothPass(current, "dilate");
    current = smoothPass(current, "erode");
    current = smoothPass(current, "trim");
    return current;
  },

  async renderStickerFromMask(canvas, ctx, sourcePixels, width, height, keepPixel, options = {}) {
    const total = width * height;
    const finalImageData = ctx.createImageData(width, height);
    const finalPixels = finalImageData.data;
    const outlineRadius = Math.max(4, Math.min(15, Math.round(Math.min(width, height) * numberValue(options.outlineRatio, 0.022))));
    const shadowRadius = outlineRadius + Math.max(2, Math.round(outlineRadius * 0.55));
    const radiusSq = outlineRadius * outlineRadius;
    const shadowSq = shadowRadius * shadowRadius;
    const isKept = new Uint8Array(total);
    const isBoundary = new Uint8Array(total);
    let keptCount = 0;
    for (let pos = 0; pos < total; pos += 1) {
      if (keepPixel(pos)) {
        isKept[pos] = 1;
        keptCount += 1;
      }
    }
    if (keptCount < total * 0.006 || keptCount > total * 0.94) return "";
    const alphaScale = new Float32Array(total);
    for (let pos = 0; pos < total; pos += 1) {
      if (!isKept[pos]) continue;
      const x = pos % width;
      const y = Math.floor(pos / width);
      let neighbors = 0;
      for (let oy = -1; oy <= 1; oy += 1) {
        for (let ox = -1; ox <= 1; ox += 1) {
          if (!ox && !oy) continue;
          const nx = x + ox;
          const ny = y + oy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          if (isKept[ny * width + nx]) neighbors += 1;
        }
      }
      if (
        x === 0 || y === 0 || x === width - 1 || y === height - 1
        || !isKept[pos - 1]
        || !isKept[pos + 1]
        || !isKept[pos - width]
        || !isKept[pos + width]
      ) {
        isBoundary[pos] = 1;
      }
      alphaScale[pos] = neighbors >= 8 ? 1 : neighbors >= 6 ? 0.9 : 0.72;
    }
    for (let pos = 0; pos < total; pos += 1) {
      if (!isBoundary[pos]) continue;
      const x = pos % width;
      const y = Math.floor(pos / width);
      for (let oy = -shadowRadius; oy <= shadowRadius; oy += 1) {
        for (let ox = -shadowRadius; ox <= shadowRadius; ox += 1) {
          const distanceSq = (ox * ox) + (oy * oy);
          if (distanceSq > shadowSq) continue;
          const nx = x + ox;
          const ny = y + oy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const target = (ny * width + nx) * 4;
          if (distanceSq <= radiusSq) {
            finalPixels[target] = 255;
            finalPixels[target + 1] = 255;
            finalPixels[target + 2] = 255;
            finalPixels[target + 3] = Math.max(finalPixels[target + 3], 255);
          } else {
            const distance = Math.sqrt(distanceSq);
            const strength = 1 - ((distance - outlineRadius) / Math.max(1, shadowRadius - outlineRadius));
            const shadowAlpha = clamp(Math.round(58 * strength), 0, 64);
            if (shadowAlpha > finalPixels[target + 3]) {
              finalPixels[target] = 146;
              finalPixels[target + 1] = 134;
              finalPixels[target + 2] = 124;
              finalPixels[target + 3] = shadowAlpha;
            }
          }
        }
      }
    }
    for (let pos = 0; pos < total; pos += 1) {
      if (!isKept[pos]) continue;
      const idx = pos * 4;
      finalPixels[idx] = sourcePixels[idx];
      finalPixels[idx + 1] = sourcePixels[idx + 1];
      finalPixels[idx + 2] = sourcePixels[idx + 2];
      finalPixels[idx + 3] = Math.round(sourcePixels[idx + 3] * (alphaScale[pos] || 1));
    }
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;
    for (let pos = 0; pos < total; pos += 1) {
      const idx = pos * 4;
      if (finalPixels[idx + 3] <= 10) continue;
      const x = pos % width;
      const y = Math.floor(pos / width);
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
    if (maxX < minX || maxY < minY) return "";
    const cropWidth = maxX - minX + 1;
    const cropHeight = maxY - minY + 1;
    const padding = Math.max(3, Math.round(Math.min(width, height) * numberValue(options.paddingRatio, 0.016)));
    const outWidth = cropWidth + padding * 2;
    const outHeight = cropHeight + padding * 2;
    canvas.width = outWidth;
    canvas.height = outHeight;
    const finalCtx = canvas.getContext("2d");
    finalCtx.clearRect(0, 0, outWidth, outHeight);
    finalCtx.putImageData(finalImageData, padding - minX, padding - minY);
    const result = await this.canvasToTempFilePathSafe({
      canvas,
      fileType: "png",
      quality: 1,
      width: outWidth,
      height: outHeight,
      destWidth: outWidth,
      destHeight: outHeight
    });
    return result.tempFilePath || "";
  },

  async createStickerFallbackFile(filePath) {
    try {
      const [canvas, info] = await Promise.all([
        this.getCanvasNode("#stickerCutoutCanvas"),
        this.getImageInfoSafe(filePath)
      ]);
      if (!canvas || !info.width || !info.height) return "";
      const maxSide = 560;
      const scale = Math.min(1, maxSide / Math.max(info.width, info.height));
      const width = Math.max(1, Math.round(info.width * scale));
      const height = Math.max(1, Math.round(info.height * scale));
      const padding = Math.max(5, Math.round(Math.min(width, height) * 0.018));
      const radius = Math.max(10, Math.round(Math.min(width, height) * 0.035));
      const outWidth = width + padding * 2;
      const outHeight = height + padding * 2;
      canvas.width = outWidth;
      canvas.height = outHeight;
      const ctx = canvas.getContext("2d");
      const image = canvas.createImage();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = reject;
        image.src = filePath;
      });
      ctx.clearRect(0, 0, outWidth, outHeight);
      ctx.fillStyle = "rgba(255,255,255,0.96)";
      ctx.beginPath();
      ctx.moveTo(padding + radius, padding);
      ctx.lineTo(padding + width - radius, padding);
      ctx.quadraticCurveTo(padding + width, padding, padding + width, padding + radius);
      ctx.lineTo(padding + width, padding + height - radius);
      ctx.quadraticCurveTo(padding + width, padding + height, padding + width - radius, padding + height);
      ctx.lineTo(padding + radius, padding + height);
      ctx.quadraticCurveTo(padding, padding + height, padding, padding + height - radius);
      ctx.lineTo(padding, padding + radius);
      ctx.quadraticCurveTo(padding, padding, padding + radius, padding);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(padding + radius, padding);
      ctx.lineTo(padding + width - radius, padding);
      ctx.quadraticCurveTo(padding + width, padding, padding + width, padding + radius);
      ctx.lineTo(padding + width, padding + height - radius);
      ctx.quadraticCurveTo(padding + width, padding + height, padding + width - radius, padding + height);
      ctx.lineTo(padding + radius, padding + height);
      ctx.quadraticCurveTo(padding, padding + height, padding, padding + height - radius);
      ctx.lineTo(padding, padding + radius);
      ctx.quadraticCurveTo(padding, padding, padding + radius, padding);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(image, padding, padding, width, height);
      ctx.restore();
      const result = await this.canvasToTempFilePathSafe({
        canvas,
        fileType: "png",
        width: outWidth,
        height: outHeight,
        destWidth: outWidth,
        destHeight: outHeight
      });
      return result.tempFilePath || "";
    } catch (error) {
      return "";
    }
  },

  async createStickerCutoutFile(filePath) {
    wx.showLoading({ title: "生成贴纸中" });
    try {
      const localCutoutPath = await this.createStickerCutoutLocalFile(filePath);
      if (localCutoutPath) {
        const tightenedPath = await this.tightenStickerBounds(localCutoutPath, {
          trimAlphaThreshold: 220,
          exportPadding: 0
        });
        return {
          localPath: tightenedPath,
          mode: "local"
        };
      }
    } catch (error) {
      throw new Error("本地抠图失败，请换一张主体更清晰、背景更简单的图片");
    }
    throw new Error("本地抠图失败，请换一张主体更清晰、背景更简单的图片");
  },

  async buildStickerEntryStyle(filePath, seed) {
    const base = randomEntryStyle(seed);
    try {
      const info = await this.getImageInfoSafe(filePath);
      if (!info || !info.width || !info.height) throw new Error("sticker_info_missing");
      const ratio = info.height / Math.max(info.width, 1);
      const hash = hashNumber(`${seed}-${info.width}x${info.height}`);
      const targetLongest = 146 + (hash % 58);
      const scale = targetLongest / Math.max(info.width, info.height);
      const cardWidth = clampCardWidth(Math.round(info.width * scale), true);
      const mediaHeight = clampMediaHeight(Math.round(info.height * scale), true);
      return {
        ...base,
        cardWidth,
        mediaHeight,
        aspectRatio: Number(ratio.toFixed(4)),
        span: 1,
        align: "center",
        freeformMediaSize: true
      };
    } catch (error) {
      return {
        ...base,
        cardWidth: 138,
        mediaHeight: 138,
        aspectRatio: 1,
        span: 1,
        align: "center",
        freeformMediaSize: true
      };
    }
  },

  async chooseFile() {
    try {
      const result = await wx.chooseMessageFile({
        count: 5,
        type: "file"
      });
      for (const file of result.tempFiles || []) {
        await this.createEntryFromFile(file.path || file.tempFilePath, "file", file.size || 0, file.name || "文件");
      }
    } catch (error) {
      if (!String(error.errMsg || "").includes("cancel")) {
        wx.showToast({ title: "选择文件失败", icon: "none" });
      }
    }
  },

  async buildLocalDraftEntry(filePath, fileType, fileSize, originalName = "", options = {}) {
    const now = Date.now() + Math.floor(Math.random() * 1000);
    const typeText = String(options.mimeType || fileType || "").toLowerCase();
    const mediaKind = typeText.indexOf("video") >= 0
      ? "video"
      : typeText.indexOf("audio") >= 0
        ? "audio"
      : typeText.indexOf("file") >= 0 || typeText.indexOf("application/") === 0
        ? "file"
        : "image";
    const rawLocalPath = Object.prototype.hasOwnProperty.call(options, "localPath")
      ? String(options.localPath || "")
      : ((mediaKind === "image" || mediaKind === "video" || mediaKind === "audio") ? filePath : "");
    const localPath = await this.persistLocalAsset(rawLocalPath || filePath, now, {
      fileName: originalName || filePath.split("/").pop() || "",
      mimeType: options.mimeType || fileType,
      isSticker: options.isSticker
    });
    const initialStyle = options.initialStyle
      || (options.isSticker
        ? await this.buildStickerEntryStyle(localPath || filePath, now)
        : randomEntryStyle(now));
    return normalizeEntry({
      id: now,
      day: this.data.activeDateKey,
      dateKey: this.data.activeDateKey,
      createdAt: now,
      updatedAt: now,
      mediaKind,
      mediaType: mediaKind,
      isSticker: Boolean(options.isSticker),
      stickerMode: options.isSticker ? "white-outline-v1" : "",
      analysisState: options.isSticker ? "skipped" : "idle",
      mimeType: options.mimeType || "",
      fileName: originalName || filePath.split("/").pop() || (options.isSticker ? "贴纸.png" : "素材"),
      fileSize: fileSize || 0,
      note: options.note || "",
      mediaUrl: "",
      img: "",
      mediaDataUrl: "",
      localPath,
      localPathCreatedAt: localPath ? Date.now() : 0,
      localDeviceId: localPath ? getLocalDeviceId() : "",
      localPathPersisted: Boolean(localPath),
      sourceLocalPath: localPath || filePath,
      sourceOriginalName: originalName || "",
      sourceFileType: fileType || "",
      sourceFileSize: fileSize || 0,
      localOnlyMedia: Object.prototype.hasOwnProperty.call(options, "localOnlyMedia") ? Boolean(options.localOnlyMedia) : true,
      syncPendingUpload: true,
      uploadState: "pending",
      uploadError: "",
      videoPoster: "",
      syncUserId: this.data.userId,
      syncOwnerId: this.data.boardId,
      spaceId: this.data.boardId,
      style: initialStyle
    });
  },

  async performPendingUpload(entryId, silent = false) {
    const current = this.data.entries.find((item) => String(item.id) === String(entryId));
    if (!current || isDeletedEntry(current) || !current.syncPendingUpload) return current;
    if (isEntrySyncDisabled()) {
      const finalized = normalizeEntry({
        ...current,
        syncPendingUpload: false,
        uploadState: "done",
        uploadError: "",
        updatedAt: Date.now()
      });
      this.setEntries(this.data.entries.map((item) => String(item.id) === String(entryId) ? finalized : item), true);
      if (!finalized.isSticker) this.runQuickAiTags(finalized);
      return finalized;
    }
    if (!current.sourceLocalPath) {
      const failed = normalizeEntry({
        ...current,
        uploadState: "failed",
        uploadError: "缺少本地素材，无法继续同步",
        updatedAt: Date.now()
      });
      this.setEntries(this.data.entries.map((item) => String(item.id) === String(entryId) ? failed : item), true);
      return failed;
    }
    if (!this.pendingUploadTasks) this.pendingUploadTasks = new Map();
    const key = String(entryId);
    if (this.pendingUploadTasks.has(key)) return current;
    const task = (async () => {
      const uploading = normalizeEntry({
        ...current,
        uploadState: "syncing",
        uploadError: "",
        updatedAt: Date.now()
      });
      this.setEntries(this.data.entries.map((item) => String(item.id) === key ? uploading : item), true);
      try {
        const savedEntry = await this.pushEntry(uploading, "create");
        const finalized = normalizeEntry({
          ...uploading,
          ...(savedEntry || {}),
          localPath: uploading.localPath,
          localPathCreatedAt: uploading.localPathCreatedAt,
          localDeviceId: uploading.localDeviceId,
          localPathPersisted: true,
          sourceLocalPath: uploading.sourceLocalPath,
          sourceOriginalName: uploading.sourceOriginalName,
          sourceFileType: uploading.sourceFileType,
          sourceFileSize: uploading.sourceFileSize,
          localOnlyMedia: true,
          syncPendingUpload: false,
          uploadState: "done",
          uploadError: ""
        });
        this.setEntries(this.data.entries.map((item) => String(item.id) === key ? finalized : item), true);
        if (!finalized.isSticker) this.runQuickAiTags(finalized);
        return finalized;
      } catch (error) {
        const failed = normalizeEntry({
          ...current,
          uploadState: "failed",
          uploadError: `框已保存在本地，${summarizeUploadError(error)}`,
          syncPendingUpload: true,
          updatedAt: Date.now()
        });
        this.setEntries(this.data.entries.map((item) => String(item.id) === key ? failed : item), true);
        this.schedulePendingUploadRetry(failed);
        return failed;
      } finally {
        this.pendingUploadTasks.delete(key);
      }
    })();
    this.pendingUploadTasks.set(key, task);
    return task;
  },

  schedulePendingUploadRetry(entry) {
    if (isEntrySyncDisabled()) return;
    if (!entry || entry.id === undefined || entry.id === null || !entry.syncPendingUpload) return;
    if (!this.pendingUploadRetryTimers) this.pendingUploadRetryTimers = new Map();
    const key = String(entry.id);
    if (this.pendingUploadRetryTimers.has(key)) clearTimeout(this.pendingUploadRetryTimers.get(key));
    const timer = setTimeout(async () => {
      this.pendingUploadRetryTimers.delete(key);
      await this.performPendingUpload(entry.id, true);
    }, 2600);
    this.pendingUploadRetryTimers.set(key, timer);
  },

  resumePendingUploadRetries(entries = this.data.entries) {
    if (isEntrySyncDisabled()) return;
    (entries || [])
      .filter((entry) => !isDeletedEntry(entry) && entry.syncPendingUpload && entry.sourceLocalPath)
      .forEach((entry) => this.schedulePendingUploadRetry(entry));
  },

  async createEntryFromFile(filePath, fileType, fileSize, originalName = "", options = {}) {
    wx.showLoading({ title: options.isSticker ? "加入贴纸中" : "加入画布中", mask: true });
    let draft = null;
    try {
      draft = await this.buildLocalDraftEntry(filePath, fileType, fileSize, originalName, options);
      this.setEntries(this.data.entries.concat(draft), true);
    } catch (error) {
      wx.hideLoading();
      wx.showToast({ title: summarizeUploadError(error), icon: "none" });
      return null;
    }
    wx.hideLoading();
    wx.showToast({ title: draft.isSticker ? "贴纸已加入画布" : "已加入画布", icon: "none" });
    if (!draft.isSticker) this.runQuickAiTags(draft);
    this.performPendingUpload(draft.id, true);
    return draft;
  },

  async createEntryFromUploaded(uploaded, filePath, fileType, fileSize, originalName = "", options = {}) {
    const now = Date.now() + Math.floor(Math.random() * 1000);
    const typeText = String(fileType || uploaded.mimeType || "");
    const mediaKind = typeText.indexOf("video") >= 0
      ? "video"
      : typeText.indexOf("file") >= 0
        ? "file"
        : "image";
    const mediaDataUrl = mediaKind === "image" && !options.skipBackup
      ? await this.createImageBackupDataUrl(filePath, { transparent: Boolean(options.isSticker) })
      : "";
    const localPath = Object.prototype.hasOwnProperty.call(options, "localPath")
      ? String(options.localPath || "")
      : ((mediaKind === "image" || mediaKind === "video") ? filePath : "");
    const initialStyle = options.isSticker
      ? await this.buildStickerEntryStyle(filePath, now)
      : randomEntryStyle(now);
    const entry = normalizeEntry({
      id: now,
      day: this.data.activeDateKey,
      dateKey: this.data.activeDateKey,
      createdAt: now,
      updatedAt: now,
      mediaKind,
      mediaType: mediaKind,
      isSticker: Boolean(options.isSticker),
      stickerMode: options.isSticker ? "white-outline-v1" : "",
      analysisState: options.isSticker ? "skipped" : "idle",
      mimeType: uploaded.mimeType || "",
      fileName: uploaded.fileName || originalName || "",
      fileSize: uploaded.fileSize || fileSize || 0,
      mediaUrl: uploaded.url,
      img: uploaded.url,
      mediaDataUrl,
      localPath,
      localPathCreatedAt: localPath ? Date.now() : 0,
      localDeviceId: localPath ? getLocalDeviceId() : "",
      videoPoster: "",
      syncUserId: this.data.userId,
      syncOwnerId: this.data.boardId,
      spaceId: this.data.boardId,
      style: initialStyle
    });
    const entries = this.data.entries.concat(entry);
    this.setEntries(entries, true);
    try {
      const savedEntry = await this.pushEntry(entry, "create");
      if (savedEntry && savedEntry.mediaUrl) {
        this.setEntries(this.data.entries.map((item) => String(item.id) === String(entry.id) ? normalizeEntry({
          ...savedEntry,
          localPath: entry.localPath,
          localPathCreatedAt: entry.localPathCreatedAt,
          localDeviceId: entry.localDeviceId,
          localPathPersisted: entry.localPathPersisted
        }) : item), true);
      }
      wx.showToast({ title: "已上传" });
      if (!entry.isSticker) this.runQuickAiTags(entry);
    } catch (error) {
      this.scheduleEntryRetry(entry, "create");
      wx.showToast({ title: entry.isSticker ? "贴纸已保存，正在重试同步" : "已本地保存，正在重试同步", icon: "none" });
      if (!entry.isSticker) this.runQuickAiTags(entry);
    }
  },

  scheduleEntryRetry(entry, operation = "sync") {
    if (isEntrySyncDisabled()) return;
    if (!entry || entry.id === undefined || entry.id === null) return;
    if (!this.pendingEntryRetries) this.pendingEntryRetries = new Map();
    const key = `${operation}:${entry.id}`;
    if (this.pendingEntryRetries.has(key)) clearTimeout(this.pendingEntryRetries.get(key));
    const timer = setTimeout(async () => {
      this.pendingEntryRetries.delete(key);
      try {
        const savedEntry = await this.pushEntry(entry, operation);
        if (savedEntry) {
          this.setEntries(this.data.entries.map((item) => String(item.id) === String(entry.id)
            ? normalizeEntry({
              ...savedEntry,
              localPath: entry.localPath,
              localPathCreatedAt: entry.localPathCreatedAt,
              localDeviceId: entry.localDeviceId,
              localPathPersisted: entry.localPathPersisted
            })
            : item), true);
        }
      } catch (error) {
        // Keep local copy and let later pull/sync continue retrying.
      }
    }, 1800);
    this.pendingEntryRetries.set(key, timer);
  },

  resumePendingDeleteRetries(entries = this.data.entries) {
    if (isEntrySyncDisabled()) return;
    (entries || [])
      .filter((entry) => isDeletedEntry(entry) && entry.syncPendingDelete)
      .forEach((entry) => this.scheduleDeleteRetry(entry));
  },

  scheduleDeleteRetry(entry) {
    if (isEntrySyncDisabled()) return;
    if (!entry || entry.id === undefined || entry.id === null) return;
    if (!this.pendingDeleteRetries) this.pendingDeleteRetries = new Map();
    const id = String(entry.id);
    if (this.pendingDeleteRetries.has(id)) return;
    const timer = setTimeout(async () => {
      this.pendingDeleteRetries.delete(id);
      try {
        await api.request("delete", { id });
        const previewClosed = this.data.preview && String(this.data.preview.id) === id;
        this.setEntries(this.data.entries.filter((item) => String(item.id) !== id), true, {
          preview: previewClosed ? null : this.data.preview,
          previewNote: previewClosed ? "" : this.data.previewNote,
          previewCustomTag: previewClosed ? "" : this.data.previewCustomTag,
          previewTags: previewClosed ? [] : this.data.previewTags,
          previewTagItems: previewClosed ? [] : this.data.previewTagItems,
          previewDetailRows: previewClosed ? [] : this.data.previewDetailRows,
          mobileActiveEntryId: this.data.mobileActiveEntryId === id ? "" : this.data.mobileActiveEntryId,
          activeDragId: this.data.activeDragId === id ? "" : this.data.activeDragId,
          activeDragStyle: this.data.activeDragId === id ? "" : this.data.activeDragStyle,
          activeResizeId: this.data.activeResizeId === id ? "" : this.data.activeResizeId,
          activeResizeCardStyle: this.data.activeResizeId === id ? "" : this.data.activeResizeCardStyle,
          activeResizeMediaStyle: this.data.activeResizeId === id ? "" : this.data.activeResizeMediaStyle,
          dropTargetId: this.data.dropTargetId === id ? "" : this.data.dropTargetId,
          dragHint: (this.data.activeDragId === id || this.data.activeResizeId === id) ? "" : this.data.dragHint
        });
      } catch (error) {
        const pending = this.data.entries.find((item) => String(item.id) === id);
        if (pending && pending.syncPendingDelete) this.scheduleDeleteRetry(pending);
      }
    }, 2200);
    this.pendingDeleteRetries.set(id, timer);
  },

  async runQuickAiTags(entry) {
    const imageSources = uniqueList(entry ? [entry.localPath, entry.mediaUrl] : []);
    if (!entry || entry.isSticker || entry.mediaKind !== "image" || !imageSources.length) return;
    if (entry.analysisState === "pending" || entry.analysisState === "done") return;
    if (normalizeTagList(entry.analysis && entry.analysis.tags).length) return;
    if (!vision.isAiReady()) {
      this.setData({ aiStatus: "请先在 AI接口设置 里填写 API Key。" });
      return;
    }

    try {
      const pending = normalizeEntry({
        ...entry,
        analysisState: "pending",
        updatedAt: Date.now()
      });
      this.setEntries(this.data.entries.map((item) => String(item.id) === String(pending.id) ? pending : item), true);
      this.setData({ aiStatus: "正在识别图片标签..." });
      let result = null;
      let lastError = null;
      for (const source of imageSources) {
        try {
          result = await vision.analyzeQuickTags(source);
          break;
        } catch (error) {
          lastError = error;
        }
      }
      if (!result && lastError) throw lastError;
      const { skipped, tags } = result || { skipped: true, tags: [] };
      if (skipped || !tags.length) {
        const idle = normalizeEntry({
          ...pending,
          analysisState: "idle",
          analysisError: "",
          updatedAt: Date.now()
        });
        this.setEntries(this.data.entries.map((item) => String(item.id) === String(idle.id) ? idle : item), true);
        this.setData({ aiStatus: "没有识别到可用标签。" });
        return;
      }
      const updated = normalizeEntry({
        ...pending,
        analysis: { ...(entry.analysis || {}), tags },
        analysisState: "done",
        analysisError: "",
        updatedAt: Date.now()
      });
      const entries = this.data.entries.map((item) => String(item.id) === String(updated.id) ? updated : item);
      this.setEntries(entries, true);
      this.setData({ aiStatus: "图片标签已生成。" });
      if (!isEntrySyncDisabled()) {
        this.pushEntry(updated, "analysis").catch(() => {});
      }
      await this.pushEntry(updated, "meta");
    } catch (error) {
      const message = vision.summarizeAiError(error);
      const latest = this.data.entries.find((item) => String(item.id) === String(entry.id)) || entry;
      if (normalizeTagList(latest.analysis && latest.analysis.tags).length) {
        this.setData({ aiStatus: "图片标签已生成。" });
        return;
      }
      const failed = normalizeEntry({
        ...latest,
        analysisState: "failed",
        analysisError: message,
        updatedAt: Date.now()
      });
      this.setEntries(this.data.entries.map((item) => String(item.id) === String(failed.id) ? failed : item), true);
      this.setData({ aiStatus: `识别失败：${message}` });
    }
  },

  retryQuickAiTagsForCurrentDay() {
    if (!vision.isAiReady()) return;
    const candidates = this.data.entries
      .filter((entry) => entry.mediaKind === "image"
        && !entry.isSticker
        && entry.dateKey === this.data.activeDateKey
        && !normalizeTagList(entry.analysis && entry.analysis.tags).length)
      .slice(0, 8);
    if (!candidates.length) return;
    this.setData({ aiStatus: `开始补充识别 ${candidates.length} 张图片...` });
    candidates.forEach((entry, index) => {
      setTimeout(() => this.runQuickAiTags(entry), index * 520);
    });
  },

  updateEntryStyle(id, patch, persist = false) {
    const entries = this.data.entries.map((entry) => {
      if (String(entry.id) !== String(id)) return entry;
      return normalizeEntry({
        ...entry,
        updatedAt: Date.now(),
        style: isAudioEntry(entry)
          ? normalizeAudioStyle({
            ...(entry.style || {}),
            ...patch
          }, entry.id || entry.createdAt)
          : normalizeStyle({
            ...(entry.style || {}),
            ...patch
          }, entry.id || entry.createdAt, { isSticker: isStickerEntry(entry) })
      });
    });
    this.setEntries(entries, persist);
    return entries.find((entry) => String(entry.id) === String(id));
  },

  async deleteEntry(event) {
    const id = String(event.currentTarget.dataset.id || "");
    if (!id) return;
    if (this.deleteEntryBusyId === id) return;
    this.deleteEntryBusyId = id;
    try {
      const confirm = await new Promise((resolve) => {
        wx.showModal({
          title: "删除这张素材？",
          content: isEntrySyncDisabled() ? "删除后会只从这台设备的本地画布移除。" : "删除后会同步到当前账号，其他设备也会一起移除。",
          confirmText: "删除",
          confirmColor: "#a45142",
          cancelText: "取消",
          success: (res) => resolve(Boolean(res.confirm)),
          fail: () => resolve(false)
        });
      });
      if (!confirm) return;
      const previewClosed = this.data.preview && String(this.data.preview.id) === id;
      if (isEntrySyncDisabled()) {
        this.setEntries(this.data.entries.filter((entry) => String(entry.id) !== id), true, {
          preview: previewClosed ? null : this.data.preview,
          previewNote: previewClosed ? "" : this.data.previewNote,
          previewCustomTag: previewClosed ? "" : this.data.previewCustomTag,
          previewTags: previewClosed ? [] : this.data.previewTags,
          previewTagItems: previewClosed ? [] : this.data.previewTagItems,
          previewDetailRows: previewClosed ? [] : this.data.previewDetailRows,
          activeDragId: this.data.activeDragId === id ? "" : this.data.activeDragId,
          activeDragStyle: this.data.activeDragId === id ? "" : this.data.activeDragStyle,
          activeResizeId: this.data.activeResizeId === id ? "" : this.data.activeResizeId,
          activeResizeCardStyle: this.data.activeResizeId === id ? "" : this.data.activeResizeCardStyle,
          activeResizeMediaStyle: this.data.activeResizeId === id ? "" : this.data.activeResizeMediaStyle,
          dropTargetId: this.data.dropTargetId === id ? "" : this.data.dropTargetId,
          dragHint: (this.data.activeDragId === id || this.data.activeResizeId === id) ? "" : this.data.dragHint
        });
        this.setData({
          expandedTagId: "",
          mobileActiveEntryId: this.data.mobileActiveEntryId === id ? "" : this.data.mobileActiveEntryId
        });
        wx.showToast({ title: "已删除", icon: "none" });
        return;
      }
      const oldEntries = this.data.entries;
      const deletedAt = Date.now();
      const entries = oldEntries.map((entry) => {
        if (String(entry.id) !== id) return entry;
        return normalizeEntry({
          ...entry,
          updatedAt: deletedAt,
          syncUpdatedAt: deletedAt,
          deletedAt,
          isDeleted: true,
          syncPendingDelete: true,
          localPath: "",
          localPathCreatedAt: 0,
          localDeviceId: "",
          localPathPersisted: false
        });
      });
      this.setEntries(entries, true, {
        preview: previewClosed ? null : this.data.preview,
        previewNote: previewClosed ? "" : this.data.previewNote,
        previewCustomTag: previewClosed ? "" : this.data.previewCustomTag,
        previewTags: previewClosed ? [] : this.data.previewTags,
        previewTagItems: previewClosed ? [] : this.data.previewTagItems,
        previewDetailRows: previewClosed ? [] : this.data.previewDetailRows,
        activeDragId: this.data.activeDragId === id ? "" : this.data.activeDragId,
        activeDragStyle: this.data.activeDragId === id ? "" : this.data.activeDragStyle,
        activeResizeId: this.data.activeResizeId === id ? "" : this.data.activeResizeId,
        activeResizeCardStyle: this.data.activeResizeId === id ? "" : this.data.activeResizeCardStyle,
        activeResizeMediaStyle: this.data.activeResizeId === id ? "" : this.data.activeResizeMediaStyle,
        dropTargetId: this.data.dropTargetId === id ? "" : this.data.dropTargetId,
        dragHint: (this.data.activeDragId === id || this.data.activeResizeId === id) ? "" : this.data.dragHint
      });
      this.setData({
        expandedTagId: "",
        mobileActiveEntryId: this.data.mobileActiveEntryId === id ? "" : this.data.mobileActiveEntryId
      });
      try {
        await api.request("delete", { id });
        this.setEntries(this.data.entries.filter((entry) => String(entry.id) !== id), true);
        wx.showToast({ title: "已删除", icon: "none" });
      } catch (error) {
        const pending = this.data.entries.find((entry) => String(entry.id) === id);
        if (pending) this.scheduleDeleteRetry(pending);
        wx.showToast({ title: "本地已删除，正在重试同步", icon: "none" });
      }
    } finally {
      if (this.deleteEntryBusyId === id) this.deleteEntryBusyId = "";
    }
  },

  reorderDayEntries(id, toIndex, persist = false) {
    const dayEntries = this.data.entries
      .filter((entry) => {
        const kind = String(entry.kind || entry.mediaType || "");
        return !isDeletedEntry(entry)
          && kind !== "day-meta"
          && kind !== "couple-note"
          && entry.dateKey === this.data.activeDateKey;
      })
      .sort((a, b) => Number(a.style.order || a.createdAt || 0) - Number(b.style.order || b.createdAt || 0));
    const fromIndex = dayEntries.findIndex((entry) => String(entry.id) === String(id));
    if (fromIndex < 0) return null;
    const safeToIndex = clamp(toIndex, 0, Math.max(dayEntries.length - 1, 0));
    if (fromIndex === safeToIndex) return dayEntries[fromIndex];

    const moved = dayEntries.splice(fromIndex, 1)[0];
    const prev = dayEntries[safeToIndex - 1] || null;
    const next = dayEntries[safeToIndex] || null;
    const prevOrder = prev ? Number((prev.style || {}).order || prev.createdAt || 0) : null;
    const nextOrder = next ? Number((next.style || {}).order || next.createdAt || 0) : null;
    const nextOrderSafe = Number.isFinite(nextOrder) ? nextOrder : Date.now();
    const prevOrderSafe = Number.isFinite(prevOrder) ? prevOrder : nextOrderSafe - 2000;
    const order = prev && next
      ? (prevOrderSafe + nextOrderSafe) / 2
      : prev
        ? prevOrderSafe + 1000
        : nextOrderSafe - 1000;

    const entries = this.data.entries.map((entry) => {
      if (String(entry.id) !== String(id)) return entry;
      const style = normalizeEntryStyle(entry);
      return normalizeEntry({
        ...entry,
        updatedAt: Date.now(),
        style: {
          ...style,
          order,
          x: 0,
          y: 0,
          visualVersion: VISUAL_VERSION
        }
      });
    });
    this.setEntries(entries, persist);
    return entries.find((entry) => String(entry.id) === String(id));
  },

  reorderDraggedEntry(id, dx, dy) {
    return this.reorderDayEntries(id, this.getDragTargetIndex(id, dx, dy), true);
  },

  getDragTargetIndex(id, dx, dy) {
    const dayEntries = this.data.entries
      .filter((entry) => {
        const kind = String(entry.kind || entry.mediaType || "");
        return !isDeletedEntry(entry)
          && kind !== "day-meta"
          && kind !== "couple-note"
          && entry.dateKey === this.data.activeDateKey;
      })
      .sort((a, b) => Number(a.style.order || a.createdAt || 0) - Number(b.style.order || b.createdAt || 0));
    const fromIndex = dayEntries.findIndex((entry) => String(entry.id) === String(id));
    if (fromIndex < 0) return 0;
    const rowShift = Math.round(dy / 152);
    return clamp(fromIndex + rowShift, 0, Math.max(dayEntries.length - 1, 0));
  },

  getDragTargetIndexFromStart(state, dx, dy) {
    const dayEntries = this.data.entries
      .filter((entry) => {
        const kind = String(entry.kind || entry.mediaType || "");
        return !isDeletedEntry(entry)
          && kind !== "day-meta"
          && kind !== "couple-note"
          && entry.dateKey === this.data.activeDateKey;
      });
    const maxIndex = Math.max(dayEntries.length - 1, 0);
    const metrics = this.getGridMetrics();
    const rowThreshold = metrics.rowStep * 0.42;
    const rowShift = Math.abs(dy) < rowThreshold ? 0 : Math.round(dy / metrics.rowStep);
    return clamp((state.startIndex || 0) + rowShift, 0, maxIndex);
  },

  getCurrentDayIndex(id) {
    const dayEntries = this.data.entries
      .filter((entry) => {
        const kind = String(entry.kind || entry.mediaType || "");
        return !isDeletedEntry(entry)
          && kind !== "day-meta"
          && kind !== "couple-note"
          && entry.dateKey === this.data.activeDateKey;
      })
      .sort((a, b) => Number(a.style.order || a.createdAt || 0) - Number(b.style.order || b.createdAt || 0));
    return Math.max(0, dayEntries.findIndex((entry) => String(entry.id) === String(id)));
  },

    getGridMetrics() {
      const info = wx.getWindowInfo ? wx.getWindowInfo() : (wx.getSystemInfoSync ? wx.getSystemInfoSync() : { windowWidth: 375 });
      const rpx = Number(info.windowWidth || 375) / 750;
      return {
      colStep: 0,
      rowStep: 330 * rpx
    };
  },

  getGridIndexOffset(fromIndex, toIndex) {
    const metrics = this.getGridMetrics();
    return {
      x: 0,
      y: (fromIndex - toIndex) * metrics.rowStep
    };
  },

  getEntryIdAtVisibleIndex(index) {
    const dayEntries = this.data.entries
      .filter((entry) => {
        const kind = String(entry.kind || entry.mediaType || "");
        return !isDeletedEntry(entry)
          && kind !== "day-meta"
          && kind !== "couple-note"
          && entry.dateKey === this.data.activeDateKey;
      })
      .sort((a, b) => Number(a.style.order || a.createdAt || 0) - Number(b.style.order || b.createdAt || 0));
    return dayEntries[index] ? String(dayEntries[index].id) : "";
  },

  scheduleDragStyle(style) {
    this.pendingDragStyle = style;
    if (this.dragFrameTimer) return;
    this.dragFrameTimer = setTimeout(() => {
      const nextStyle = this.pendingDragStyle;
      this.pendingDragStyle = "";
      this.dragFrameTimer = null;
      if (nextStyle && this.dragState) {
        this.setData({ activeDragStyle: nextStyle });
      }
    }, 16);
  },

  scheduleResizeStyle(mediaHeight, cardWidth, x = 0, y = 0, rotate = 0, isSticker = false, isAudio = false) {
    if (!mediaHeight || (!this.resizeState && !this.dragState)) return;
    this.pendingResizePatch = {
      activeResizeCardStyle: isAudio
        ? inlineAudioResizeCardStyle(mediaHeight, cardWidth, x, y, rotate)
        : inlineResizeCardStyle(mediaHeight, cardWidth, x, y, rotate, isSticker),
      activeResizeMediaStyle: inlineMediaHeight(mediaHeight)
    };
    if (this.resizeFrameTimer) return;
    this.resizeFrameTimer = setTimeout(() => {
      const patch = this.pendingResizePatch;
      this.pendingResizePatch = null;
      this.resizeFrameTimer = null;
      if (patch && (this.resizeState || this.dragState)) {
        this.setData(patch);
      }
    }, 16);
  },

  clearInteractionTimers() {
    if (this.dragFrameTimer) {
      clearTimeout(this.dragFrameTimer);
      this.dragFrameTimer = null;
    }
    if (this.resizeFrameTimer) {
      clearTimeout(this.resizeFrameTimer);
      this.resizeFrameTimer = null;
    }
    this.pendingDragStyle = "";
    this.pendingResizePatch = null;
  },

  showLayoutSyncWarning(message = "本地已保存，稍后同步") {
    const now = Date.now();
    if (now - (this.lastLayoutSyncWarningAt || 0) < 8000) return;
    this.lastLayoutSyncWarningAt = now;
    wx.showToast({ title: message, icon: "none" });
  },

  beginCardPinch(id, entry, style, touches) {
    const baseDistance = distanceOfTouches(touches);
    if (!baseDistance) return false;
    const isAudio = isAudioEntry(entry);
    const safeBaseWidth = isAudio
      ? clampAudioWidth(style.cardWidth)
      : (style.cardWidth || (entry.isSticker ? MIN_STICKER_WIDTH_RPX : MIN_CARD_WIDTH_RPX));
    const safeBaseHeight = isAudio ? clampAudioHeight(style.mediaHeight) : (style.mediaHeight || 218);
    this.setData({
      activeDragId: "",
      activeDragStyle: "",
      activeResizeId: id,
      activeResizeCardStyle: isAudio
        ? inlineAudioResizeCardStyle(safeBaseHeight, safeBaseWidth, style.x || 0, style.y || 0, style.rotate || 0)
        : inlineResizeCardStyle(safeBaseHeight, safeBaseWidth, style.x || 0, style.y || 0, style.rotate || 0, entry.isSticker),
      activeResizeMediaStyle: inlineMediaHeight(safeBaseHeight),
      dropTargetId: "",
      dragHint: "双指捏合缩放",
      expandedTagId: "",
      visibleEntries: this.data.visibleEntries.map((item) => ({
        ...item,
        isTagOpen: false
      }))
    });
    this.dragState = {
      id,
      moved: false,
      mode: "pinch",
      isSticker: Boolean(entry.isSticker),
      isAudio,
      baseX: style.x || 0,
      baseY: style.y || 0,
      baseRotate: style.rotate || 0,
      baseCardWidth: safeBaseWidth,
      baseMediaHeight: safeBaseHeight,
      baseAspectRatio: numberValue(style.aspectRatio, safeBaseHeight / Math.max(safeBaseWidth, 1)),
      baseSpan: style.span || 1,
      baseAlign: style.align || "center",
      baseCenterX: (style.x || 0) + safeBaseWidth / 2,
      baseCenterY: (style.y || 0) + (isAudio ? safeBaseHeight : cardHeightForMedia(safeBaseHeight, entry.isSticker)) / 2,
      baseDistance,
      lastX: style.x || 0,
      lastY: style.y || 0,
      lastCardWidth: safeBaseWidth,
      lastMediaHeight: safeBaseHeight,
      lastSpan: style.span || 1,
      lastAlign: style.align || "center"
    };
    return true;
  },

  onCardTouchStart(event) {
    const targetData = (event.target && event.target.dataset) || {};
    const currentData = (event.currentTarget && event.currentTarget.dataset) || {};
    if (targetData.resize || currentData.resize) return;
    if (targetData.noDrag || currentData.noDrag) return;
    const touches = event.touches || [];
    const preferredId = String(event.currentTarget.dataset.id || "");
    if (this.resizeState) return;
    if (this.dragState && String(this.dragState.id) !== preferredId) return;
    const resolvedId = preferredId || this.resolveTouchTargetId(touches[0], preferredId);
    this.touchResolvedId = resolvedId;
    const entry = this.getRenderedEntry(resolvedId);
    if (!entry) return;
    const id = resolvedId;
    const isAudio = isAudioEntry(entry);
    const style = isAudio ? normalizeAudioEntryStyle(entry) : normalizeEntryStyle(entry);
    if (touches.length >= 2) {
      this.suppressDeleteUntil = Date.now() + 1200;
      this.clearPendingLongPress();
      this.resizeState = null;
      this.beginCardPinch(id, entry, style, touches);
      this.updateVisibleEntries();
      return;
    }
    const first = touches[0];
    const firstWallPoint = this.getWallPointFromTouch(first);
    const grabOffsetX = firstWallPoint ? firstWallPoint.x - numberValue(style.x, 0) : 0;
    const grabOffsetY = firstWallPoint ? firstWallPoint.y - numberValue(style.y, 0) : 0;
    this.scheduleLongPressDelete(id, first, preferredId);
    this.resizeState = null;
    this.setData({
      activeDragId: id,
      activeDragStyle: isAudio
        ? inlineAudioDragCardStyle(style.mediaHeight || 72, style.cardWidth || MIN_AUDIO_WIDTH_RPX, style.x || 0, style.y || 0, style.rotate || 0)
        : inlineDragCardStyle(style.mediaHeight || 218, style.cardWidth || (entry.isSticker ? MIN_STICKER_WIDTH_RPX : MIN_CARD_WIDTH_RPX), style.x || 0, style.y || 0, style.rotate || 0, entry.isSticker),
      activeResizeId: "",
      activeResizeCardStyle: "",
      activeResizeMediaStyle: "",
      dropTargetId: "",
      dragHint: "",
      expandedTagId: "",
      visibleEntries: this.data.visibleEntries.map((item) => ({
        ...item,
        isTagOpen: false
      }))
    });
    this.dragState = {
      id,
      moved: false,
      mode: "move",
      startX: first ? first.clientX : 0,
      startY: first ? first.clientY : 0,
      startWallX: firstWallPoint ? firstWallPoint.x : numberValue(style.x, 0),
      startWallY: firstWallPoint ? firstWallPoint.y : numberValue(style.y, 0),
      baseX: style.x || 0,
      baseY: style.y || 0,
      grabOffsetX,
      grabOffsetY,
      baseScale: style.scale || 1,
      baseRotate: style.rotate || 0,
      baseCardWidth: style.cardWidth || (entry.isSticker ? MIN_STICKER_WIDTH_RPX : MIN_CARD_WIDTH_RPX),
      baseMediaHeight: style.mediaHeight || 218,
      baseAspectRatio: numberValue(style.aspectRatio, (style.mediaHeight || 218) / Math.max(style.cardWidth || (entry.isSticker ? MIN_STICKER_WIDTH_RPX : MIN_CARD_WIDTH_RPX), 1)),
      baseSpan: style.span || 1,
      baseAlign: style.align || "center",
      isSticker: Boolean(entry.isSticker),
      isAudio,
      baseDistance: distanceOfTouches(touches),
      lastX: style.x || 0,
      lastY: style.y || 0,
      lastCardWidth: style.cardWidth || (entry.isSticker ? MIN_STICKER_WIDTH_RPX : MIN_CARD_WIDTH_RPX),
      lastMediaHeight: style.mediaHeight || 218,
      lastSpan: style.span || 1,
      lastAlign: style.align || "center",
      lastDx: 0,
      lastDy: 0,
      startIndex: this.getCurrentDayIndex(id),
      currentIndex: this.getCurrentDayIndex(id),
      compensateX: 0,
      compensateY: 0
    };
    this.updateVisibleEntries();
  },

  onCardTouchMove(event) {
    if (!this.dragState) return;
    const touches = event.touches || [];
    const state = this.dragState;
    const currentId = String((event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.id) || "");
    if (currentId && currentId !== String(state.id) && touches.length < 2) return;
    if (touches.length >= 2) {
      this.suppressDeleteUntil = Date.now() + 1200;
      this.clearPendingLongPress();
      const entry = this.getRenderedEntry(state.id);
      if (!entry) return;
      if (state.mode !== "pinch") {
        const styleEntry = {
          ...entry,
          style: {
            ...(entry.style || {}),
            x: state.lastX,
            y: state.lastY,
            cardWidth: state.lastCardWidth || state.baseCardWidth,
            mediaHeight: state.lastMediaHeight || state.baseMediaHeight
          }
        };
        const style = isAudioEntry(entry) ? normalizeAudioEntryStyle(styleEntry) : normalizeEntryStyle(styleEntry);
        this.beginCardPinch(state.id, entry, style, touches);
      }
      const pinchState = this.dragState;
      if (!pinchState || pinchState.mode !== "pinch") return;
      const distance = distanceOfTouches(touches);
      if (!distance || !pinchState.baseDistance) return;
      const scaleFactor = clamp(distance / pinchState.baseDistance, 0.45, 3.2);
      const cardWidth = pinchState.isAudio
        ? clampAudioWidth(pinchState.baseCardWidth * scaleFactor)
        : clampCardWidth(pinchState.baseCardWidth * scaleFactor, pinchState.isSticker);
      const mediaHeight = pinchState.isAudio
        ? clampAudioHeight(pinchState.baseMediaHeight * clamp(Math.sqrt(scaleFactor), 0.92, 1.18))
        : mediaHeightForCardWidth(cardWidth, pinchState.baseAspectRatio, pinchState.isSticker);
      const centerX = pinchState.baseCenterX;
      const centerY = pinchState.baseCenterY;
      const nextPosition = this.clampCardPosition(
        centerX - cardWidth / 2,
        centerY - (pinchState.isAudio ? mediaHeight : cardHeightForMedia(mediaHeight, pinchState.isSticker)) / 2,
        cardWidth,
        mediaHeight,
        pinchState.isSticker
      );
      const x = nextPosition.x;
      const y = nextPosition.y;
      pinchState.moved = true;
      pinchState.lastX = x;
      pinchState.lastY = y;
      pinchState.lastCardWidth = cardWidth;
      pinchState.lastMediaHeight = mediaHeight;
      pinchState.lastSpan = (pinchState.isSticker || pinchState.isAudio) ? 1 : (cardWidth >= WALL_WIDTH_RPX * 0.82 ? 2 : 1);
      pinchState.lastAlign = pinchState.baseAlign;
      this.scheduleResizeStyle(mediaHeight, cardWidth, x, y, pinchState.baseRotate, pinchState.isSticker, pinchState.isAudio);
      return;
    }
    if (state.mode === "pinch") return;

    const touch = touches[0];
    if (!touch) return;
    const dx = touch.clientX - state.startX;
    const dy = touch.clientY - state.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) state.moved = true;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) this.clearPendingLongPress();
    if (state.moved && !this.data.dragHint) {
      this.setData({ dragHint: "拖到目标位置后松手" });
    }
    state.lastDx = dx;
    state.lastDy = dy;
    const ratio = this.getRpxRatio();
    const desiredX = state.baseX + (dx / ratio);
    const desiredY = state.baseY + (dy / ratio);
    const nextPosition = this.clampCardPosition(
      desiredX,
      desiredY,
      state.baseCardWidth,
      state.baseMediaHeight,
      state.isSticker
    );
    const x = nextPosition.x;
    const y = nextPosition.y;
    state.lastX = x;
    state.lastY = y;
    this.scheduleDragStyle(state.isAudio
      ? inlineAudioDragCardStyle(state.baseMediaHeight, state.baseCardWidth, x, y, state.baseRotate)
      : inlineDragCardStyle(state.baseMediaHeight, state.baseCardWidth, x, y, state.baseRotate, state.isSticker));
  },

  async onCardTouchEnd(event) {
    const state = this.dragState;
    const currentId = String((event && event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.id) || "");
    if (
      state
      && currentId
      && currentId !== String(state.id)
      && event
      && event.touches
      && event.touches.length
    ) {
      return;
    }
    if (state && state.mode === "pinch" && event && event.touches && event.touches.length) {
      return;
    }
    this.dragState = null;
    this.clearPendingLongPress();
    this.clearInteractionTimers();
    if (!state || !state.moved) {
      this.setData({
        activeDragId: "",
        activeDragStyle: "",
        activeResizeId: "",
        activeResizeCardStyle: "",
        activeResizeMediaStyle: "",
        dropTargetId: "",
        dragHint: ""
      });
      this.updateVisibleEntries();
      return;
    }
    this.touchResolvedId = "";
    this.suppressPreviewUntil = Date.now() + 320;
    let changedEntries = [];
    const finishState = {
      activeDragId: "",
      activeDragStyle: "",
      activeResizeId: "",
      activeResizeCardStyle: "",
      activeResizeMediaStyle: "",
      dropTargetId: "",
      dragHint: ""
    };
    if (state.mode === "move") {
      changedEntries = this.applyLayoutPatchAndSettle(state.id, {
        x: state.lastX,
        y: state.lastY,
        cardWidth: state.lastCardWidth || state.baseCardWidth,
        mediaHeight: state.lastMediaHeight || state.baseMediaHeight
      }, finishState);
    } else {
      changedEntries = this.applyLayoutPatchAndSettle(state.id, {
        x: state.lastX,
        y: state.lastY,
        cardWidth: state.lastCardWidth || state.baseCardWidth,
        mediaHeight: state.lastMediaHeight || state.baseMediaHeight,
        span: (state.isSticker || state.isAudio) ? 1 : (state.lastSpan || ((state.lastMediaHeight || state.baseMediaHeight) >= 390 ? 2 : 1)),
        align: state.lastAlign || state.baseAlign || "center",
        userSized: true,
        visualVersion: VISUAL_VERSION
      }, finishState);
    }
    if (!changedEntries.length) return;
    try {
      await this.pushEntries(changedEntries, "layout");
    } catch (error) {
      this.showLayoutSyncWarning(`布局已本地保存，同步失败：${error.message || error}`);
    }
  },

  onCardTouchCancel() {
    this.dragState = null;
    this.touchResolvedId = "";
    this.clearPendingLongPress();
    this.clearInteractionTimers();
    this.setData({
      activeDragId: "",
      activeDragStyle: "",
      activeResizeId: "",
      activeResizeCardStyle: "",
      activeResizeMediaStyle: "",
      dropTargetId: "",
      dragHint: ""
    });
    this.updateVisibleEntries();
  },

  onCardLongPress(event) {
    const touch = (event.touches && event.touches[0]) || (event.changedTouches && event.changedTouches[0]) || null;
    const preferredId = String((event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.id) || "");
    const id = this.resolveTouchTargetId(touch, this.touchResolvedId || preferredId) || this.touchResolvedId || preferredId;
    if (!id) return;
    this.dragState = null;
    this.resizeState = null;
    this.touchResolvedId = "";
    this.clearPendingLongPress();
    this.clearInteractionTimers();
    this.suppressPreviewUntil = Date.now() + 800;
    this.setData({
      activeDragId: "",
      activeDragStyle: "",
      activeResizeId: "",
      activeResizeCardStyle: "",
      activeResizeMediaStyle: "",
      dropTargetId: "",
      dragHint: ""
    });
    this.updateVisibleEntries();
    this.deleteEntry({ currentTarget: { dataset: { id } } });
  },

  onResizeStart(event) {
    const id = event.currentTarget.dataset.id;
    const entry = this.getRenderedEntry(id);
    if (!entry) return;
    const touch = (event.touches || [])[0];
    const isAudio = isAudioEntry(entry);
    const style = isAudio ? normalizeAudioEntryStyle(entry) : normalizeEntryStyle(entry);
    this.dragState = null;
    this.setData({
      activeDragId: "",
      activeDragStyle: "",
      activeResizeId: id,
      activeResizeCardStyle: isAudio
        ? inlineAudioResizeCardStyle(style.mediaHeight || 72, style.cardWidth || MIN_AUDIO_WIDTH_RPX, style.x || 0, style.y || 0, style.rotate || 0)
        : inlineResizeCardStyle(style.mediaHeight || 218, style.cardWidth || (entry.isSticker ? MIN_STICKER_WIDTH_RPX : MIN_CARD_WIDTH_RPX), style.x || 0, style.y || 0, style.rotate || 0, entry.isSticker),
      activeResizeMediaStyle: inlineMediaHeight(style.mediaHeight || (isAudio ? 72 : 218)),
      dropTargetId: "",
      dragHint: "拖动右下角调整素材大小",
      expandedTagId: "",
      visibleEntries: this.data.visibleEntries.map((item) => ({
        ...item,
        isTagOpen: false
      }))
    });
    this.resizeState = {
      id,
      startX: touch ? touch.clientX : 0,
      startY: touch ? touch.clientY : 0,
      baseX: style.x || 0,
      baseY: style.y || 0,
      baseRotate: style.rotate || 0,
      baseCardWidth: style.cardWidth || (entry.isSticker ? MIN_STICKER_WIDTH_RPX : MIN_CARD_WIDTH_RPX),
      baseMediaHeight: style.mediaHeight || 218,
      baseSpan: style.span || 1,
      baseAlign: style.align || "center",
      isSticker: Boolean(entry.isSticker),
      isAudio,
      lastX: style.x || 0,
      lastY: style.y || 0,
      lastCardWidth: style.cardWidth || (entry.isSticker ? MIN_STICKER_WIDTH_RPX : MIN_CARD_WIDTH_RPX),
      lastMediaHeight: style.mediaHeight || 218,
      lastSpan: style.span || 1,
      lastAlign: style.align || "center",
      moved: false
    };
    this.updateVisibleEntries();
  },

  onResizeMove(event) {
    if (!this.resizeState) return;
    const touch = (event.touches || [])[0];
    if (!touch) return;
    const state = this.resizeState;
    const deltaX = touch.clientX - state.startX;
    const deltaY = touch.clientY - state.startY;
    const ratio = this.getRpxRatio();
    const dx = deltaX / ratio;
    const dy = deltaY / ratio;
    const projectedDelta = (dx + dy) * 0.62;
    const dominantDelta = (Math.abs(dx) > Math.abs(dy) ? dx : dy) * 0.72;
    const targetDelta = Math.abs(projectedDelta) >= 2 ? projectedDelta : dominantDelta;
    const previousDelta = Number.isFinite(state.lastResizeDelta) ? state.lastResizeDelta : targetDelta;
    const delta = previousDelta + (targetDelta - previousDelta) * 0.72;
    const cardWidth = state.isAudio
      ? clampAudioWidth(state.baseCardWidth + dx * 1.04)
      : clampCardWidth(state.baseCardWidth + delta, state.isSticker);
    const aspectRatio = state.baseAspectRatio || (state.baseMediaHeight / Math.max(state.baseCardWidth, 1));
    const mediaHeight = state.isAudio
      ? clampAudioHeight(state.baseMediaHeight + dy * 0.18)
      : mediaHeightForCardWidth(cardWidth, aspectRatio, state.isSticker);
    const nextPosition = this.clampCardPosition(
      state.baseX,
      state.baseY,
      cardWidth,
      mediaHeight,
      state.isSticker
    );
    const x = nextPosition.x;
    const y = nextPosition.y;
    const align = state.baseAlign;
    const span = (state.isSticker || state.isAudio) ? 1 : (cardWidth >= WALL_WIDTH_RPX * 0.82 ? 2 : 1);
    state.moved = true;
    state.lastX = x;
    state.lastY = y;
    state.lastCardWidth = cardWidth;
    state.lastMediaHeight = mediaHeight;
    state.lastSpan = span;
    state.lastAlign = align;
    state.lastResizeDelta = delta;
    this.scheduleResizeStyle(mediaHeight, cardWidth, x, y, state.baseRotate, state.isSticker, state.isAudio);
  },

  async onResizeEnd() {
    const state = this.resizeState;
    this.resizeState = null;
    this.clearInteractionTimers();
    if (!state || !state.moved) {
      this.setData({
        activeResizeId: "",
        activeResizeCardStyle: "",
        activeResizeMediaStyle: "",
        dropTargetId: "",
        dragHint: ""
      });
      this.updateVisibleEntries();
      return;
    }
    this.suppressPreviewUntil = Date.now() + 320;
    const finishState = {
      activeResizeId: "",
      activeResizeCardStyle: "",
      activeResizeMediaStyle: "",
      dropTargetId: "",
      dragHint: ""
    };
    const changedEntries = this.applyLayoutPatchAndSettle(state.id, {
      x: state.lastX,
      y: state.lastY,
      cardWidth: state.lastCardWidth || state.baseCardWidth,
      mediaHeight: state.lastMediaHeight || state.baseMediaHeight,
      span: (state.isSticker || state.isAudio) ? 1 : (state.lastSpan || ((state.lastMediaHeight || state.baseMediaHeight) >= 390 ? 2 : 1)),
      align: state.lastAlign || state.baseAlign || "center",
      userSized: true,
      visualVersion: VISUAL_VERSION
    }, finishState);
    if (!changedEntries.length) return;
    try {
      await this.pushEntries(changedEntries, "layout");
    } catch (error) {
      this.showLayoutSyncWarning(`尺寸已本地保存，同步失败：${error.message || error}`);
    }
  },

  onResizeCancel() {
    this.resizeState = null;
    this.clearInteractionTimers();
    this.setData({
      activeResizeId: "",
      activeResizeCardStyle: "",
      activeResizeMediaStyle: "",
      dropTargetId: "",
      dragHint: ""
    });
    this.updateVisibleEntries();
  },

  openPreview(event) {
    if (Date.now() < (this.suppressPreviewUntil || 0)) return;
    if (
      (event.target && event.target.dataset && event.target.dataset.noDrag)
      || (event.currentTarget && event.currentTarget.dataset && event.currentTarget.dataset.noDrag)
    ) {
      return;
    }
    const touch = (event.touches && event.touches[0]) || (event.changedTouches && event.changedTouches[0]) || null;
    const preferredId = String(event.currentTarget.dataset.id || "");
    const id = this.resolveTouchTargetId(touch, this.touchResolvedId || preferredId) || this.touchResolvedId || preferredId;
    this.touchResolvedId = "";
    const preview = this.data.entries.find((entry) => String(entry.id) === id);
    if (!preview || isDeletedEntry(preview)) return;
    if (preview.isSticker) {
      const isActive = String(this.data.mobileActiveEntryId || "") === id;
      this.setData({
        ...closedFloatingPanelState(),
        mobileActiveEntryId: isActive ? "" : id,
        expandedTagId: "",
        preview: null,
        previewNote: "",
        previewCustomTag: "",
        previewTags: [],
        previewTagItems: [],
        previewDetailRows: [],
        previewPane: "photo"
      });
      return;
    }
    if (String(this.data.mobileActiveEntryId || "") !== id) {
      this.setData({
        ...closedFloatingPanelState(),
        mobileActiveEntryId: id,
        expandedTagId: ""
      });
      this.updateVisibleEntries();
      if (wx.vibrateShort) wx.vibrateShort({ type: "light" });
      return;
      }
      this.setData({
        ...closedFloatingPanelState(),
        preview: previewEntryForData(preview),
        previewNote: preview.note || "",
      previewCustomTag: "",
      previewTags: previewTagsForEntry(preview),
      previewTagItems: previewTagItemsForEntry(preview),
      previewDetailRows: detailRowsForEntry(preview),
      previewPane: "photo"
    });
  },

  closePreview() {
    this.setData({ preview: null, previewNote: "", previewCustomTag: "", previewTags: [], previewTagItems: [], previewDetailRows: [], previewPane: "photo" });
  },

  togglePreviewPane() {
    const preview = this.data.preview || {};
    const canShowPromptPane = preview.mediaKind === "image" && !preview.isSticker;
    const next = this.data.previewPane === "photo"
      ? "info"
      : this.data.previewPane === "info"
        ? (canShowPromptPane ? "prompt" : "photo")
        : "photo";
    this.setData({ previewPane: next });
  },

  noop() {},

  onPreviewNote(event) {
    this.setData({ previewNote: event.detail.value });
  },

  onPreviewCustomTag(event) {
    this.setData({ previewCustomTag: event.detail.value });
  },

  async addPreviewCustomTag() {
    if (!this.data.preview) return;
    const tag = normalizeTagText(this.data.previewCustomTag);
    if (!tag) {
      wx.showToast({ title: "先输入标签", icon: "none" });
      return;
    }
    const customTags = uniqueList([...(this.data.preview.customTags || []), tag]).slice(0, 8);
    const preview = normalizeEntry({
      ...this.data.preview,
      customTags,
      updatedAt: Date.now()
    });
    const entries = this.data.entries.map((entry) => String(entry.id) === String(preview.id) ? preview : entry);
      this.setEntries(entries, true);
      this.setData({
        preview: previewEntryForData(preview),
        previewCustomTag: "",
      previewTags: previewTagsForEntry(preview),
      previewTagItems: previewTagItemsForEntry(preview),
      previewDetailRows: detailRowsForEntry(preview)
    });
    try {
      await this.pushEntry(preview, "meta");
      wx.showToast({ title: "标签已添加", icon: "none" });
    } catch (error) {
      wx.showToast({ title: "标签已本地保存，同步失败", icon: "none" });
    }
  },

  async removePreviewCustomTag(event) {
    if (!this.data.preview) return;
    const tag = normalizeTagText(event.currentTarget.dataset.tag);
    if (!tag) return;
    const customTags = normalizeTagList(this.data.preview.customTags || []).filter((item) => item !== tag);
    const preview = normalizeEntry({
      ...this.data.preview,
      customTags,
      updatedAt: Date.now()
    });
    const entries = this.data.entries.map((entry) => String(entry.id) === String(preview.id) ? preview : entry);
    this.setEntries(entries, true);
    this.setData({
      preview: previewEntryForData(preview),
      previewTags: previewTagsForEntry(preview),
      previewTagItems: previewTagItemsForEntry(preview),
      previewDetailRows: detailRowsForEntry(preview)
    });
    try {
      await this.pushEntry(preview, "meta");
      wx.showToast({ title: "标签已删除", icon: "none" });
    } catch (error) {
      wx.showToast({ title: "标签已本地删除，同步失败", icon: "none" });
    }
  },

  async savePreviewNote() {
    if (!this.data.preview) return;
    const preview = normalizeEntry({
      ...this.data.preview,
      note: normalizeText(this.data.previewNote, 180),
      updatedAt: Date.now()
    });
      const entries = this.data.entries.map((entry) => String(entry.id) === String(preview.id) ? preview : entry);
      this.setEntries(entries, true);
      this.setData({ preview: previewEntryForData(preview), previewTags: previewTagsForEntry(preview), previewTagItems: previewTagItemsForEntry(preview), previewDetailRows: detailRowsForEntry(preview) });
    try {
      await this.pushEntry(preview, "meta");
      wx.showToast({ title: "备注已保存" });
    } catch (error) {
      wx.showToast({ title: "备注已本地保存，同步失败", icon: "none" });
    }
  },

  async runPreviewDetailAnalysis() {
    const entry = this.data.preview;
    const imageSources = uniqueList(entry ? [entry.localPath, entry.mediaUrl] : []);
    if (!entry || entry.isSticker || entry.mediaKind !== "image" || !imageSources.length) {
      wx.showToast({ title: "当前素材不能反推提示词", icon: "none" });
      return;
    }
    if (!vision.isAiReady()) {
      this.setData({ aiStatus: "请先在 AI接口设置 里填写 API Key。" });
      wx.showToast({ title: "请先填写 API Key", icon: "none" });
      return;
    }
    const pending = normalizeEntry({
      ...entry,
      detailState: "pending",
      detailError: "",
      updatedAt: Date.now()
    });
    this.setEntries(this.data.entries.map((item) => String(item.id) === String(pending.id) ? pending : item), true);
    this.setData({ preview: previewEntryForData(pending), previewDetailRows: detailRowsForEntry(pending), aiStatus: "正在反推提示词..." });
    try {
      let result = null;
      let lastError = null;
      for (const source of imageSources) {
        try {
          result = await vision.analyzeDetailPrompt(source);
          break;
        } catch (error) {
          lastError = error;
        }
      }
      if (!result && lastError) throw lastError;
      const { skipped, analysis } = result || { skipped: true, analysis: { ...vision.EMPTY_ANALYSIS } };
      if (skipped) return;
      const updated = normalizeEntry({
        ...pending,
        detailAnalysis: analysis,
        detailState: "done",
        detailError: "",
        analysis: {
          ...(pending.analysis || {}),
          tags: vision.normalizeTagList([...(pending.analysis && pending.analysis.tags || []), ...(analysis.tags || [])]).slice(0, 6)
        },
        updatedAt: Date.now()
      });
      this.setEntries(this.data.entries.map((item) => String(item.id) === String(updated.id) ? updated : item), true);
      if (!isEntrySyncDisabled()) {
        this.pushEntry(updated, "detail").catch(() => {});
      }
        this.setData({
          preview: previewEntryForData(updated),
        previewTags: previewTagsForEntry(updated),
        previewTagItems: previewTagItemsForEntry(updated),
        previewDetailRows: detailRowsForEntry(updated),
        aiStatus: "提示词反推已保存。"
      });
      await this.pushEntry(updated, "meta");
      wx.showToast({ title: "提示词已生成", icon: "none" });
    } catch (error) {
      const message = vision.summarizeAiError(error);
      const failed = normalizeEntry({
        ...entry,
        detailState: "failed",
        detailError: message,
        updatedAt: Date.now()
      });
      this.setEntries(this.data.entries.map((item) => String(item.id) === String(failed.id) ? failed : item), true);
        this.setData({
          preview: previewEntryForData(failed),
          previewDetailRows: detailRowsForEntry(failed),
        aiStatus: `提示词反推失败：${message}`
      });
      wx.showToast({ title: "提示词反推失败", icon: "none" });
    }
  },

  async fetchCoupleStatus() {
    if (this.data.isGuestMode) {
      this.setData({ couple: {}, hasCoupleInvite: false, partnerDraft: "" });
      return {};
    }
    try {
      const data = await api.request("couple-status");
      const couple = normalizeCoupleStatus(data.couple || {});
      this.setData({
        couple,
        hasCoupleInvite: Boolean(couple.pendingIncoming),
        partnerDraft: partnerDraftFromCouple(couple, this.data.partnerDraft)
      });
      return couple;
    } catch (error) {
      return {};
    }
  },

  async bindCouple() {
    const partner = api.normalizeId(this.data.partnerDraft);
    if (!partner) {
      wx.showToast({ title: "请输入对方 ID", icon: "none" });
      return;
    }
    try {
      const data = await api.request("couple-bind", { partner });
      const couple = normalizeCoupleStatus(data.couple || {});
      this.setData({
        couple,
        hasCoupleInvite: Boolean(couple.pendingIncoming),
        partnerDraft: partnerDraftFromCouple(couple, partner),
        showCouplePanel: true
      });
      const toastTitle = couple.pendingIncoming
        ? "对方已邀请你，请先同意"
        : couple.id
          ? "已绑定，可以进入情侣画布"
          : "邀请已发送，等待对方同意";
      wx.showToast({
        title: toastTitle,
        icon: "none"
      });
    } catch (error) {
      wx.showToast({ title: `邀请失败：${error.message || error}`, icon: "none" });
    }
  },

  async respondCoupleInvite(event) {
    const decision = event.currentTarget.dataset.decision;
    const coupleId = event.currentTarget.dataset.id || "";
    try {
      const data = await api.request("couple-respond", { decision, coupleId });
      const couple = normalizeCoupleStatus(data.couple || {});
      this.setData({
        couple,
        hasCoupleInvite: Boolean(couple.pendingIncoming),
        partnerDraft: partnerDraftFromCouple(couple, this.data.partnerDraft),
        showCouplePanel: true
      });
      if (decision === "accept" && couple.id) {
        api.saveConfig({ boardId: couple.id });
        const cachedEntries = loadLocalEntries(couple.id);
        this.data.entries = cachedEntries;
        this.setData({ visibleEntries: [] });
        this.refreshSpaceState();
        this.updateVisibleEntries();
        await this.pullEntries();
        wx.showToast({ title: "已进入情侣画布" });
        return;
      }
      wx.showToast({ title: decision === "accept" ? "已同意邀请" : "已拒绝邀请", icon: "none" });
    } catch (error) {
      wx.showToast({ title: `处理失败：${error.message || error}`, icon: "none" });
    }
  },

  async unbindCouple() {
    const hasActive = Boolean(this.data.couple && this.data.couple.id);
    const content = hasActive
      ? "解除后双方都不能再进入这个情侣共用画布，历史数据仍保留在服务器。"
      : "要取消这条情侣绑定邀请吗？";
    wx.showModal({
      title: hasActive ? "解除情侣绑定" : "取消绑定邀请",
      content,
      confirmText: hasActive ? "解除" : "取消邀请",
      confirmColor: "#a45142",
      success: async (res) => {
        if (!res.confirm) return;
        try {
          const data = await api.request("couple-unbind", {});
          const couple = normalizeCoupleStatus(data.couple || {});
          api.saveConfig({ boardId: this.data.userId });
          const cachedEntries = loadLocalEntries(this.data.userId);
          this.data.entries = cachedEntries;
          this.setData({
            couple,
            hasCoupleInvite: Boolean(couple.pendingIncoming),
            visibleEntries: [],
            showCouplePanel: true
          });
          this.refreshSpaceState();
          this.updateVisibleEntries();
          await this.pullEntries();
          wx.showToast({ title: hasActive ? "已解除绑定" : "已取消邀请", icon: "none" });
        } catch (error) {
          wx.showToast({ title: `操作失败：${error.message || error}`, icon: "none" });
        }
      }
    });
  },

  async switchSpace() {
    if (!this.data.isCoupleSpace && !(this.data.couple && this.data.couple.id)) {
      wx.showToast({ title: "对方同意后才能进入情侣画布", icon: "none" });
      return;
    }
      const targetBoard = this.data.isCoupleSpace ? this.data.userId : this.data.couple.id;
      api.saveConfig({ boardId: targetBoard });
      const cachedEntries = loadLocalEntries(targetBoard);
      this.data.entries = cachedEntries;
      this.setData({ visibleEntries: [], showMenu: false });
    this.refreshSpaceState();
    this.updateVisibleEntries();
    await this.pullEntries();
  },

  async saveCoupleNote() {
    if (!this.data.isCoupleSpace || !this.data.couple.id) {
      wx.showToast({ title: "请先进入情侣画布", icon: "none" });
      return;
    }
    const now = Date.now();
    const id = `couple-note-${this.data.activeDateKey}-${this.data.userId}`;
    const entry = normalizeEntry({
      id,
      kind: "couple-note",
      mediaType: "couple-note",
      dateKey: this.data.activeDateKey,
      day: this.data.activeDateKey,
      authorId: this.data.userId,
      targetId: this.data.couple.partner || "",
      selfMood: normalizeText(this.data.coupleMood, 80),
      partnerReview: normalizeText(this.data.coupleReview, 240),
      createdAt: now,
      updatedAt: now
    });
    const entries = this.data.entries.filter((item) => item.id !== id).concat(entry);
    this.setEntries(entries, true);
    this.setData({ showCouplePanel: false });
    try {
      await this.pushEntry(entry, "couple-note");
      wx.showToast({ title: "情侣心情已保存" });
    } catch (error) {
      wx.showToast({ title: "本地已保存，同步失败", icon: "none" });
    }
  },

  async openLogs() {
    if (this.data.isGuestMode) {
      wx.showToast({ title: "登录后可查看操作日志", icon: "none" });
      return;
    }
    const nextState = !this.data.showLogs;
    this.setData(closedFloatingPanelState({ showLogs: nextState }));
    if (!nextState) return;
    try {
      const data = await api.request("logs");
      const logs = (data.logs || []).map((log) => ({
        ...log,
        summary: `${new Date(Number(log.createdAt || 0)).toLocaleString()} · ${(log.detail && (log.detail.dateKey || log.detail.fileName || log.detail.authorId)) || ""}`
      }));
      this.setData({ logs });
    } catch (error) {
      wx.showToast({ title: "日志拉取失败", icon: "none" });
    }
  },

  goLogin() {
    this.setData(closedFloatingPanelState());
    wx.navigateTo({ url: "/pages/login/login" });
  },

  logout() {
    if (this.data.isGuestMode) {
      this.goLogin();
      return;
    }
    api.request("logout", {}).catch(() => {});
    api.clearSession();
    wx.reLaunch({ url: "/pages/login/login" });
  }
});





