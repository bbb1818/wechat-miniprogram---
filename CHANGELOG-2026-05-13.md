# 2026-05-13 变更记录

## 字体远程化修正

- 使用用户提供的完整字体源文件：`A:\桌面\写意体（先保存，再下载）\写意体_100font\WrittenSC-Regular.ttf`。
- 已生成并上传完整字体到服务器：`https://idea.beibaba.cn/assets/fonts/IdeaUnified-Full.woff2`。
- 已保留完整 TTF 作为兜底字体：`https://idea.beibaba.cn/assets/fonts/IdeaUnified-Full.ttf`。
- 小程序 `app-font.wxss` 已改为优先加载服务器上的 `IdeaUnified-Full.woff2`，避免把完整字体直接打进小程序包。
- 全局字体名仍保持 `IdeaUnified`，后续页面样式继续继承这个字体名即可。

## 验证结果

- `IdeaUnified-Full.woff2` 访问返回 `200 OK`，大小约 728KB。
- `IdeaUnified-Full.ttf` 访问返回 `200 OK`，大小约 2.2MB。
- `app.js` 通过 `node --check` 基础语法检查。

## 注意事项

- 微信小程序后台的 `downloadFile 合法域名` 需要包含 `https://idea.beibaba.cn`。
- 如果真机仍看不到字体变化，优先清理开发者工具缓存和微信缓存，再重新编译预览。

## 贴纸抠图接口接入

- 小程序新增 `aiToolsEndpoint: https://idea.beibaba.cn`，用于调用统一 AI 工具服务。
- `api.uploadStickerCutout` 已从旧的 `sync.php?action=cutout-sticker` 改为直连 `https://idea.beibaba.cn/api/remove-bg`。
- 上传贴纸现在优先走服务器 `rembg` 抠图，返回透明 PNG 后再由小程序端裁剪透明边缘并添加白色贴纸描边。
- 如果服务器抠图失败，会回退到小程序本地抠图，并同样补白边，避免直接把原图当贴纸加入画布。
- 微信小程序后台需要把 `https://idea.beibaba.cn` 同时加入 `request`、`uploadFile`、`downloadFile` 合法域名。

## 贴纸速度与呆呆猪菜单优化

- 贴纸上传前的压缩最长边从 `1480px` 调整为 `1024px`，导出质量从 `0.88` 调整为 `0.78`，减少真机上传时间和服务器推理压力。
- 服务器抠图服务同步把 `AI_TOOLS_MAX_IMAGE_SIDE` 调整为 `1024`，并关闭 Pillow 额外 optimize 保存，减少 CPU 消耗。
- 呆呆猪长按菜单从单列长按钮改为两列紧凑动作：摸头、喂糖、小签、总结、换装、聊天；底部只保留睡觉和关闭。
- API 网关增加 Nginx 限流与方法限制：TTS 只允许 GET/HEAD，抠图只允许 POST，并对 health、tts、remove-bg、静态结果分别设置访问频率和并发限制。
- 回归测试：TTS 返回 `200 OK`，`GET /api/remove-bg` 返回 `405`，测试图 POST 抠图成功，耗时约 `1.7s`。

## 贴纸后台生成体验

- 上传贴纸不再使用全屏 `wx.showLoading` 阻塞等待，改为顶部轻量加载框显示进度。
- 贴纸会在后台逐张生成，用户可以继续移动画布或整理素材；生成成功后会自动加入当天画布。
- 清理贴纸链路残留的系统黑色 loading：后台生成贴纸时不再弹出“生成贴纸中 / 加入贴纸中”的黑色等待框。
- 抠图接口上传超时从 `120s` 缩短到 `45s`，服务器不可达或合法域名未配置时不会长时间卡住。
- 抠图失败提示改得更明确：如果是真机上传/下载失败，会提示检查 `uploadFile/downloadFile` 合法域名是否加入 `idea.beibaba.cn`。
- 贴纸速度继续优化：小程序选图改为 `compressed`，上传前最长边从 `1024px` 降到 `768px`，JPEG 质量从 `0.78` 降到 `0.72`。
- 服务器抠图推理最大边同步从 `1024px` 降到 `768px`，并在服务启动时后台预热 `rembg` 模型，减少第一次请求等待。
- 公网测试图抠图耗时从约 `1.7s` 降到约 `1.26s`；真机速度还会受微信上传网络和图片复杂度影响。

## 真机贴纸卡顿与呆呆猪 TTS

- 真机上传贴纸如果 `uploadFile/downloadFile` 合法域名未配置，会直接失败提示，不再进入小程序本地重型抠图兜底，避免卡住页面导致呆呆猪、拖动和添加照片都没有反应。
- 贴纸生成现在只依赖服务器 `/api/remove-bg` 成功结果；失败时明确提示检查合法域名或换图，不再在真机上跑阻塞主线程的 canvas 抠图算法。
- 呆呆猪语音回复改为调用自建接口 `https://idea.beibaba.cn/api/tts?text=...` 下载 MP3 播放，不再依赖第三方 AI 语音模型配置。
- 呆呆猪仍使用原有 AI 生成文字回复；只有“把回复读出来”这一步改用服务器 TTS。
- 呆呆猪语音按钮不再弹出阿里百炼 `paraformer/file_url` 这类技术说明；当前厂商不支持小程序录音识别时，只显示一条简短气泡提示。
- 录音识别成功后会直接把识别内容发给呆呆猪并触发语音回复，不再自动弹出文字确认输入框。
