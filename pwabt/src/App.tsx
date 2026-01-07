import { useMemo, useState } from "react"
import "./App.css"

type LogItem = { ts: string; msg: string }

const SERVICE_UUID = "12345678-1234-5678-1234-56789abcdef0"
const CHAR_UUID = "12345678-1234-5678-1234-56789abcdef1"

function App() {
  const [device, setDevice] = useState<BluetoothDevice | null>(null)
  const [connected, setConnected] = useState(false)
  const [busy, setBusy] = useState(false)
  const [characteristic, setCharacteristic] =
    useState<BluetoothRemoteGATTCharacteristic | null>(null)
  const [notifying, setNotifying] = useState(false)
  const [logs, setLogs] = useState<LogItem[]>([])

  const addLog = (msg: string) => {
    const ts = new Date().toLocaleTimeString()
    setLogs((prev) => [...prev, { ts, msg }])
  }

  const handleScan = async () => {
    if (!navigator.bluetooth) {
      addLog("当前浏览器不支持 Web Bluetooth")
      return
    }
    setBusy(true)
    try {
      const dev = await navigator.bluetooth.requestDevice({
        filters: [{ services: [SERVICE_UUID] }],
        optionalServices: [SERVICE_UUID],
      })
      dev.addEventListener("gattserverdisconnected", () => {
        setConnected(false)
        setCharacteristic(null)
        setNotifying(false)
        addLog("设备已断开")
      })
      setDevice(dev)
      addLog(`已选择设备：${dev.name || "未命名"} (${dev.id})`)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      addLog(`扫描失败：${message}`)
    } finally {
      setBusy(false)
    }
  }

  const handleConnect = async () => {
    if (!device) {
      addLog("请先扫描选择设备")
      return
    }
    setBusy(true)
    try {
      const server = await device.gatt?.connect()
      const isConnected = Boolean(server?.connected)
      setConnected(isConnected)
      addLog(isConnected ? "已连接 GATT 服务器" : "连接失败")

      if (isConnected && server) {
        const service = await server.getPrimaryService(SERVICE_UUID)
        const char = await service.getCharacteristic(CHAR_UUID)
        setCharacteristic(char)
        addLog("已获取特征，可读/通知")
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      addLog(`连接失败：${message}`)
    } finally {
      setBusy(false)
    }
  }

  const handleDisconnect = () => {
    if (device?.gatt?.connected) {
      device.gatt.disconnect()
      setConnected(false)
      setCharacteristic(null)
      setNotifying(false)
      addLog("主动断开连接")
    } else {
      addLog("当前未连接")
    }
  }

  const handleRead = async () => {
    if (!characteristic) return addLog("未获取到特征，先连接设备")
    try {
      const value = await characteristic.readValue()
      const text = new TextDecoder().decode(value.buffer)
      addLog(`READ: ${text}`)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      addLog(`读取失败：${message}`)
    }
  }

  const handleNotify = async () => {
    if (!characteristic) return addLog("未获取到特征，先连接设备")
    if (notifying) return addLog("已开启通知")
    try {
      await characteristic.startNotifications()
      characteristic.addEventListener(
        "characteristicvaluechanged",
        (ev: Event) => {
          const target = ev.target as BluetoothRemoteGATTCharacteristic
          const dv = target.value
          if (!dv) return
          const text = new TextDecoder().decode(dv.buffer)
          addLog(`NOTIFY: ${text}`)
        },
      )
      setNotifying(true)
      addLog("通知已开启，等待设备推送")
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      addLog(`开启通知失败：${message}`)
    }
  }

  const logText = useMemo(
    () => logs.map((l) => `[${l.ts}] ${l.msg}`).join("\n"),
    [logs],
  )

  return (
    <main className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">Vite + PWA + Web Bluetooth</p>
          <h1>蓝牙设备测试</h1>
          <p className="subtitle">
            扫描周围设备，连接 GATT，再按需断开。需在 HTTPS 或 localhost 下测试。
          </p>
          <div className="actions">
            <button onClick={handleScan} disabled={busy}>
              {busy ? "执行中..." : "扫描 / 选择设备"}
            </button>
            <button
              onClick={handleConnect}
              disabled={!device || connected || busy}
            >
              连接
            </button>
            <button onClick={handleDisconnect} disabled={!device || busy}>
              断开
            </button>
            <button onClick={handleRead} disabled={!characteristic || busy}>
              读取一次
            </button>
            <button onClick={handleNotify} disabled={!characteristic || busy}>
              开启通知
            </button>
          </div>
          <div className="status">
            <span className={connected ? "dot online" : "dot offline"} />
            {connected ? "已连接" : "未连接"}
            {device ? ` · ${device.name || "未命名设备"}` : " · 未选择设备"}
          </div>
          <p className="hint">
            Service UUID: {SERVICE_UUID}
            <br />
            Char UUID: {CHAR_UUID}
          </p>
        </div>
        <div className="panel">
          <h3>使用提示</h3>
          <ul>
            <li>需在 Chrome/Edge Android 或桌面 Chrome (HTTPS)</li>
            <li>点击按钮属于用户手势，才能调起设备选择</li>
            <li>开发模式下 SW 不生效，预览/生产才注册</li>
          </ul>
        </div>
      </header>
      <section className="log-section">
        <div className="log-header">
          <h2>日志</h2>
          <button
            className="ghost"
            onClick={() => setLogs([])}
            disabled={!logs.length}
          >
            清空
          </button>
        </div>
        <pre className="log">{logText || "等待操作..."}</pre>
      </section>
    </main>
  )
}

export default App
