import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { networkInterfaces } from 'os';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// 存储连接的客户端
const clients = new Map();

io.on('connection', (socket) => {
  console.log(`✅ 新客户端连接: ${socket.id} (来自: ${socket.handshake.address})`);

  // 客户端注册角色
  socket.on('register', (role) => {
    clients.set(socket.id, { role, socket });
    console.log(`📝 客户端 ${socket.id} 注册为: ${role}`);
    console.log(`当前总连接数: ${clients.size}`);
    
    // 广播给其他客户端
    socket.broadcast.emit('client-registered', { id: socket.id, role });
  });

  // 转发消息给所有其他客户端
  socket.on('message', (message) => {
    const clientInfo = clients.get(socket.id);
    const role = clientInfo ? clientInfo.role : 'unknown';
    console.log(`📨 收到消息 [${role}] ${socket.id}:`, message.type);
    
    // 计算要发送的客户端数量（不包括发送者）
    const otherClientsCount = clients.size - 1;
    console.log(`📤 转发消息给 ${otherClientsCount} 个其他客户端`);
    
    // 广播给所有其他客户端（不包括发送者）
    socket.broadcast.emit('message', message);
    
    // 调试：显示当前连接的客户端
    if (clients.size > 0) {
      console.log(`当前连接数: ${clients.size}`);
      clients.forEach((client, id) => {
        console.log(`  - ${id}: ${client.role}`);
      });
    }
  });

  // 断开连接
  socket.on('disconnect', () => {
    console.log(`客户端断开: ${socket.id}`);
    clients.delete(socket.id);
  });
});

const PORT = process.env.PORT || 3001;

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 WebSocket 服务器运行在 http://0.0.0.0:${PORT}`);
  console.log(`📱 局域网访问地址: http://${getLocalIP()}:${PORT}`);
});

// 获取本机 IP 地址
function getLocalIP() {
  const interfaces = networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

