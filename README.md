# bt_test 项目说明（ESP32 + Vite PWA Web Bluetooth）

本项目包含两个部分：
- `pwabt/`：Vite + React + TypeScript + vite-plugin-pwa 的手机端 Web 应用，使用 Web Bluetooth 扫描/连接 ESP32 并读取特征或接收通知。
- `btclient/`：面向 ESP32-WROOM-32 的 Arduino（NimBLE）固件，提供自定义 GATT Service/Characteristic，周期性通知计数并支持写入。

## 目录结构
- `pwabt/` 前端 PWA 工程（Vite）。
- `btclient/` ESP32 Arduino 示例（NimBLE）。

## BLE 协议约定
- 设备名：`esp32 ble`
- Service UUID：`12345678-1234-5678-1234-56789abcdef0`
- Characteristic UUID：`12345678-1234-5678-1234-56789abcdef1`
- Characteristic 权限：READ + WRITE + NOTIFY
- 默认特征值：`hello`
- 上行通知内容：`cnt:<number>` 每 1 秒递增
- 串口日志：全英文（连接/断开/计数等）

## ESP32 端（btclient）
### 环境
- 开发板：ESP32-WROOM-32（或兼容 ESP32）
- Arduino IDE：使用 ESP32 core 3.2.1（cn 版）或兼容版本
- 库：使用内置 NimBLE（随 ESP32 core 提供），无需额外安装

### 烧录步骤
1) 打开 Arduino IDE，选择开发板 `ESP32 Dev Module`（或你的具体 WROOM-32 型号），波特率 115200。
2) 打开 `btclient/btclient.ino`。
3) 编译/烧录到 ESP32。
4) 串口监视器 115200 查看日志（可见连接/断开、计数、写入内容）。

### 功能
- 广播设备名 `esp32 ble`，包含上面约定的 Service/Characteristic。
- 客户端连接后，每秒推送一次 `cnt:<number>` 通知。
- 支持客户端写入，串口会打印 `RX WRITE: ...`。
- 断开连接后自动重新广播。

## 前端 PWA（pwabt）
### 主要栈
- Vite + React + TypeScript
- vite-plugin-pwa（generateSW，autoUpdate）
- Web Bluetooth API

### 准备
1) Node.js 18+。
2) 安装依赖：在 `pwabt/` 目录下运行 `npm install`。
3) PWA 证书（已生成示例 `localhost+5.pem` / `localhost+5-key.pem`，路径在仓库根）：vite.config.ts 已引用，用于 HTTPS 开发/预览。

### 开发/预览命令（在 `pwabt/`）
- 开发（HTTPS，便于手机同网段访问）：
  - `npm run dev -- --host --https`
- 生产构建：
  - `npm run build`
- 生产预览（Service Worker 会注册）：
  - `npm run preview -- --host --https`

### 在手机上测试
1) 确保手机与电脑同一局域网，记下电脑 IP（示例：`192.168.xx.xx`）。
2) 通过 HTTPS 访问（示例端口：dev 5173，preview 4173）：
   - `https://<PC-IP>:5173/`（dev）或 `https://<PC-IP>:4173/`（preview）
3) 证书信任：
   - mkcert 自签证书默认手机不信任。如需信任：在 PC 执行 `mkcert -CAROOT` 找到根证书路径，将根证书拷到手机并安装；或使用 ngrok/Cloudflare Tunnel 等获取受信证书。
4) Web Bluetooth：
   - 需 HTTPS（或 localhost）和用户手势。
   - 推荐 Android Chrome/Edge 测试。
5) PWA 安装：
   - 在 Chrome 菜单选择“安装应用”或“添加到主屏幕”，再从图标启动，可见“正在应用内运行”。
6) Service Worker：
   - 仅在 `npm run preview` / 生产环境注册；开发模式不注册。

### App 交互流程
1) `扫描 / 选择设备`：按 Service UUID 过滤，只出现 ESP32 设备。
2) `连接`：建立 GATT 连接，自动获取特征。
3) `读取一次`：读当前特征值（默认 `hello` 或最近写入/通知内容）。
4) `开启通知`：开始接收 ESP32 推送的 `cnt:<number>`；日志区域显示 NOTIFY。
5) `断开`：释放连接，状态复位。

### 关键文件
- `pwabt/src/App.tsx`：扫描/连接/读取/通知逻辑，日志输出。
- `pwabt/vite.config.ts`：PWA 配置 + HTTPS 证书引用。
- `pwabt/src/vite-env.d.ts`：包含 `vite-plugin-pwa` 类型及 DOM/Web Bluetooth 类型。

## 常见问题
- 手机提示不安全或无法访问：需要信任证书或使用受信隧道域名。
- Web Bluetooth 按钮无效：必须用户点击触发；确保 HTTPS 和支持的浏览器。
- 连接失败或找不到设备：确认 ESP32 在广播，UUID 保持一致；尝试断电重启 ESP32。
- 通知收不到：确认已点击“开启通知”，ESP32 端已连接并在 loop 中执行 notify。

## 后续可改进
- 增加写入命令按钮（前端向 ESP32 下发控制指令）。
- 增加特征分组与多 UUID 支持。
- 对通知数据做格式解析（如 JSON/二进制协议）。
