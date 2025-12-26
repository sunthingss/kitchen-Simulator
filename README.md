# 局域网使用说明

## 功能说明

现在应用支持两种模式：
1. **本地模式**：同一台设备上打开多个窗口（使用 BroadcastChannel）
2. **局域网模式**：局域网内不同设备可以访问（使用 WebSocket）

## 启动方式

### 方式一：同时启动前端和服务器（推荐）

```bash
npm install
npm run dev:all
```

这会同时启动：
- 前端开发服务器：http://localhost:3000（局域网可访问）
- WebSocket 服务器：http://localhost:3001（局域网可访问）

### 方式二：分别启动

**终端1 - 启动前端：**
```bash
npm run dev
```

**终端2 - 启动服务器：**
```bash
npm run server
```

## 局域网访问

### 1. 获取本机 IP 地址

**Mac/Linux:**
```bash
ifconfig | grep "inet " | grep -v 127.0.0.1
```

**Windows:**
```bash
ipconfig
```

找到类似 `192.168.x.x` 的 IP 地址。

### 2. 访问应用

在同一局域网的其他设备上，打开浏览器访问：

- **前端地址**：`http://你的IP地址:3000`
  - 例如：`http://192.168.1.100:3000`
  
- **WebSocket 服务器**会自动连接到：`http://你的IP地址:3001`

### 3. 使用方式

1. 在服务器设备上启动应用（运行 `npm run dev:all`）
2. 在任意设备上打开浏览器访问前端地址
3. 选择角色（顾客或餐厅）
4. 不同设备可以选择不同角色，实现跨设备互动

## 注意事项

- 确保所有设备连接到同一个 Wi-Fi 网络
- 如果防火墙阻止连接，需要允许端口 3000 和 3001
- 如果 WebSocket 连接失败，应用会自动回退到本地 BroadcastChannel 模式

## 手动切换模式

在 URL 中添加参数可以强制使用 WebSocket 模式：
```
http://你的IP地址:3000?ws=true
```

或者设置 localStorage：
```javascript
localStorage.setItem('useWebSocket', 'true');
```



