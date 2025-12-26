import { BroadcastMessage } from '../types';
import { io, Socket } from 'socket.io-client';
import { BROADCAST_CHANNEL_NAME } from '../constants';

export type CommunicationMode = 'broadcast' | 'websocket';

class CommunicationService {
  private mode: CommunicationMode = 'broadcast';
  private broadcastChannel: BroadcastChannel | null = null;
  private socket: Socket | null = null;
  private messageHandlers: Set<(message: BroadcastMessage) => void> = new Set();
  private role: 'CUSTOMER' | 'RESTAURANT' | null = null;

  constructor() {
    // 检测是否应该使用 WebSocket
    this.detectMode();
  }

  private detectMode() {
    // 优先读取用户显式指定
    const urlParams = new URLSearchParams(window.location.search);
    const hostname = window.location.hostname;
    const forceWs = urlParams.get('ws') === 'true' || localStorage.getItem('useWebSocket') === 'true';
    const forceBc = urlParams.get('ws') === 'false' || localStorage.getItem('useWebSocket') === 'false';

    if (forceWs) {
      this.mode = 'websocket';
      console.log(`通信模式: websocket (用户强制)`);
      return;
    }
    if (forceBc) {
      this.mode = 'broadcast';
      console.log(`通信模式: broadcast (用户强制)`);
      return;
    }

    // 当WebSocket服务器可用时，优先使用WebSocket，确保所有用户都在同一通信渠道
    // 这解决了本地用户无法与局域网用户互动的问题
    this.mode = 'websocket';
    console.log(`通信模式: websocket (优先使用，确保本地与局域网用户可互动) (hostname: ${hostname})`);
  }

  async connect(role: 'CUSTOMER' | 'RESTAURANT'): Promise<void> {
    this.role = role;

    if (this.mode === 'websocket') {
      await this.connectWebSocket(role);
    } else {
      this.connectBroadcast();
    }
  }

  private connectBroadcast() {
    this.broadcastChannel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    
    this.broadcastChannel.addEventListener('message', (event) => {
      this.handleMessage(event.data);
    });
  }

  private async connectWebSocket(role: 'CUSTOMER' | 'RESTAURANT') {
    // 获取服务器地址
    const wsUrl = this.getWebSocketUrl();
    
    console.log(`尝试连接 WebSocket 服务器: ${wsUrl}, 角色: ${role}`);
    
    this.socket = io(wsUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 10,
      timeout: 20000,
    });

    return new Promise((resolve, reject) => {
      let resolved = false;
      const timeout = setTimeout(() => {
        if (!this.socket?.connected && !resolved) {
          resolved = true;
          console.error('❌ WebSocket 连接超时');
          // 无论是否是 localhost，都回退到 BroadcastChannel，确保系统可用性
          console.log('回退到 BroadcastChannel 模式');
          this.mode = 'broadcast';
          this.connectBroadcast();
          resolve();
        }
      }, 10000); // 增加到 10 秒超时

      this.socket!.on('connect', () => {
        if (resolved) return;
        resolved = true;
        clearTimeout(timeout);
        console.log('✅ WebSocket 连接成功, Socket ID:', this.socket!.id);
        this.socket!.emit('register', role);
        console.log(`已注册角色: ${role}`);
        resolve();
      });

      this.socket!.on('connect_error', (error) => {
        if (resolved) return;
        console.error('❌ WebSocket 连接失败:', error.message);
        
        // 无论是否是 localhost，都回退到 BroadcastChannel，确保系统可用性
        resolved = true;
        clearTimeout(timeout);
        console.log('回退到 BroadcastChannel 模式');
        this.mode = 'broadcast';
        this.connectBroadcast();
        resolve();
      });

      this.socket!.on('message', (message: BroadcastMessage) => {
        console.log('📨 收到消息:', message.type);
        this.handleMessage(message);
      });

      this.socket!.on('disconnect', (reason) => {
        console.log('⚠️ WebSocket 断开连接:', reason);
      });

      this.socket!.on('reconnect', (attemptNumber) => {
        console.log(`🔄 WebSocket 重连成功 (尝试 ${attemptNumber} 次)`);
        this.socket!.emit('register', role);
        if (!resolved) {
          resolved = true;
          clearTimeout(timeout);
          resolve();
        }
      });

      this.socket!.on('reconnect_attempt', (attemptNumber) => {
        console.log(`🔄 尝试重连 WebSocket (第 ${attemptNumber} 次)`);
      });

      this.socket!.on('reconnect_error', (error) => {
        console.error('❌ WebSocket 重连失败:', error.message);
      });

      this.socket!.on('reconnect_failed', () => {
        if (!resolved) {
          resolved = true;
          clearTimeout(timeout);
          console.error('❌ WebSocket 重连失败，已达到最大重试次数');
          // 无论是否是 localhost，都回退到 BroadcastChannel，确保系统可用性
          this.mode = 'broadcast';
          this.connectBroadcast();
          resolve();
        }
      });
    });
  }

  private getWebSocketUrl(): string {
    // 尝试从环境变量或 URL 参数获取服务器地址
    const urlParams = new URLSearchParams(window.location.search);
    const hostname = window.location.hostname;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    
    // 优先使用 URL 参数或 localStorage 中的服务器地址
    let customServer = urlParams.get('server') || localStorage.getItem('wsServer');
    if (customServer) {
      // 如果自定义服务器使用 http://，替换为 ws://
      if (customServer.startsWith('http://')) {
        customServer = customServer.replace('http://', 'ws://');
      } else if (customServer.startsWith('https://')) {
        customServer = customServer.replace('https://', 'wss://');
      }
      console.log(`使用自定义 WebSocket 服务器地址: ${customServer}`);
      return customServer;
    }
    
    // 如果 hostname 是 localhost 或 127.0.0.1，使用 localhost
    // 否则使用当前的 hostname（应该是局域网 IP）
    let serverHost = hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '') {
      serverHost = 'localhost';
    }
    
    const serverUrl = `${protocol}//${serverHost}:3001`;
    console.log(`WebSocket 服务器地址: ${serverUrl} (hostname: ${hostname})`);
    return serverUrl;
  }

  private handleMessage(message: BroadcastMessage) {
    this.messageHandlers.forEach(handler => {
      try {
        handler(message);
      } catch (error) {
        console.error('处理消息时出错:', error);
      }
    });
  }

  onMessage(handler: (message: BroadcastMessage) => void): () => void {
    this.messageHandlers.add(handler);
    
    // 返回取消订阅函数
    return () => {
      this.messageHandlers.delete(handler);
    };
  }

  postMessage(message: BroadcastMessage): void {
    if (this.mode === 'websocket' && this.socket) {
      if (this.socket.connected) {
        console.log('📤 发送消息 (WebSocket):', message.type);
        this.socket.emit('message', message);
      } else {
        console.warn('⚠️ WebSocket 未连接，无法发送消息:', message.type);
        // 尝试重新连接
        if (this.role) {
          this.connectWebSocket(this.role);
        }
      }
    } else if (this.broadcastChannel) {
      console.log('📤 发送消息 (BroadcastChannel):', message.type);
      this.broadcastChannel.postMessage(message);
    } else {
      console.warn('⚠️ 通信服务未初始化，无法发送消息:', message.type);
    }
  }

  disconnect(): void {
    if (this.broadcastChannel) {
      this.broadcastChannel.close();
      this.broadcastChannel = null;
    }
    
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    
    this.messageHandlers.clear();
  }

  getMode(): CommunicationMode {
    return this.mode;
  }
}

// 导出单例
export const communicationService = new CommunicationService();

