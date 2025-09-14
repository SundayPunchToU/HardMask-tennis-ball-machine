/**
 * 调试辅助工具
 * 提供开发和测试阶段的调试功能
 */

export interface DebugLog {
  timestamp: number;
  level: 'info' | 'warn' | 'error' | 'debug';
  category: string;
  message: string;
  data?: any;
}

export class DebugHelper {
  private static logs: DebugLog[] = [];
  private static maxLogs = 500;
  private static isDebugMode = false;

  /**
   * 启用调试模式
   */
  static enableDebugMode(): void {
    this.isDebugMode = true;
    console.log('🐛 调试模式已启用');
  }

  /**
   * 禁用调试模式
   */
  static disableDebugMode(): void {
    this.isDebugMode = false;
    console.log('🐛 调试模式已禁用');
  }

  /**
   * 检查是否为调试模式
   */
  static isDebug(): boolean {
    return this.isDebugMode;
  }

  /**
   * 记录调试信息
   */
  static log(level: 'info' | 'warn' | 'error' | 'debug', category: string, message: string, data?: any): void {
    const logEntry: DebugLog = {
      timestamp: Date.now(),
      level,
      category,
      message,
      data
    };

    this.logs.unshift(logEntry);

    // 限制日志数量
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(0, this.maxLogs);
    }

    // 在调试模式下输出到控制台
    if (this.isDebugMode) {
      const emoji = this.getLevelEmoji(level);
      const timeStr = new Date(logEntry.timestamp).toLocaleTimeString();
      console.log(`${emoji} [${timeStr}] [${category}] ${message}`, data || '');
    }
  }

  /**
   * 记录信息日志
   */
  static info(category: string, message: string, data?: any): void {
    this.log('info', category, message, data);
  }

  /**
   * 记录警告日志
   */
  static warn(category: string, message: string, data?: any): void {
    this.log('warn', category, message, data);
  }

  /**
   * 记录错误日志
   */
  static error(category: string, message: string, data?: any): void {
    this.log('error', category, message, data);
  }

  /**
   * 记录调试日志
   */
  static debug(category: string, message: string, data?: any): void {
    this.log('debug', category, message, data);
  }

  /**
   * 获取日志级别对应的emoji
   */
  private static getLevelEmoji(level: string): string {
    switch (level) {
      case 'info': return 'ℹ️';
      case 'warn': return '⚠️';
      case 'error': return '❌';
      case 'debug': return '🐛';
      default: return '📝';
    }
  }

  /**
   * 获取所有日志
   */
  static getLogs(): DebugLog[] {
    return [...this.logs];
  }

  /**
   * 获取指定类别的日志
   */
  static getLogsByCategory(category: string): DebugLog[] {
    return this.logs.filter(log => log.category === category);
  }

  /**
   * 获取指定级别的日志
   */
  static getLogsByLevel(level: string): DebugLog[] {
    return this.logs.filter(log => log.level === level);
  }

  /**
   * 清空日志
   */
  static clearLogs(): void {
    this.logs = [];
    console.log('🗑️ 调试日志已清空');
  }

  /**
   * 导出日志
   */
  static exportLogs(): string {
    const formattedLogs = this.logs.map(log => ({
      时间: new Date(log.timestamp).toLocaleString(),
      级别: log.level,
      类别: log.category,
      消息: log.message,
      数据: log.data
    }));

    return JSON.stringify(formattedLogs, null, 2);
  }

  /**
   * 测试蓝牙功能
   */
  static async testBluetoothFeatures(): Promise<void> {
    this.info('测试', '开始蓝牙功能测试');

    try {
      // 测试蓝牙适配器状态
      const adapterState = await this.getBluetoothAdapterState();
      this.info('测试', '蓝牙适配器状态', adapterState);

      // 测试系统信息
      const systemInfo = await this.getSystemInfo();
      this.info('测试', '系统信息', {
        platform: systemInfo.platform,
        version: systemInfo.version,
        SDKVersion: systemInfo.SDKVersion
      });

    } catch (error) {
      this.error('测试', '蓝牙功能测试失败', error);
    }
  }

  /**
   * 获取蓝牙适配器状态
   */
  private static getBluetoothAdapterState(): Promise<any> {
    return new Promise((resolve, reject) => {
      wx.getBluetoothAdapterState({
        success: resolve,
        fail: reject
      });
    });
  }

  /**
   * 获取系统信息
   */
  private static getSystemInfo(): Promise<any> {
    return new Promise((resolve, reject) => {
      wx.getSystemInfo({
        success: resolve,
        fail: reject
      });
    });
  }

  /**
   * 模拟设备数据
   */
  static generateMockDeviceData(): any {
    return {
      deviceId: 'MOCK_DEVICE_' + Date.now(),
      name: '模拟网球发球机',
      RSSI: -50 - Math.floor(Math.random() * 30),
      advertisData: new ArrayBuffer(0),
      advertisServiceUUIDs: ['0000FFE0-0000-1000-8000-00805F9B34FB'],
      localName: '模拟设备',
      serviceData: {}
    };
  }

  /**
   * 模拟命令响应
   */
  static generateMockCommandResponse(command: string): ArrayBuffer {
    let response = '';
    
    switch (command) {
      case 'START':
        response = 'STATUS:RUNNING\nSPEED:5\nFREQ:3\n';
        break;
      case 'STOP':
        response = 'STATUS:STOPPED\nBALLS:25\n';
        break;
      case 'STATUS':
        response = 'STATUS:RUNNING\nSPEED:5\nFREQ:3\nDIR:0\nELEV:15\nBALLS:12\n';
        break;
      default:
        response = 'OK\n';
    }

    // 转换为ArrayBuffer
    const buffer = new ArrayBuffer(response.length);
    const view = new Uint8Array(buffer);
    for (let i = 0; i < response.length; i++) {
      view[i] = response.charCodeAt(i);
    }
    
    return buffer;
  }

  /**
   * 性能监控
   */
  static startPerformanceMonitor(): void {
    if (!this.isDebugMode) return;

    const startTime = Date.now();
    
    setInterval(() => {
      const memoryInfo = (wx.getPerformance && wx.getPerformance()) || {};
      this.debug('性能', '内存使用情况', memoryInfo);
    }, 30000); // 每30秒记录一次

    this.info('性能', '性能监控已启动', { startTime });
  }

  /**
   * 网络状态监控
   */
  static startNetworkMonitor(): void {
    if (!this.isDebugMode) return;

    wx.onNetworkStatusChange((result) => {
      this.info('网络', '网络状态变化', {
        isConnected: result.isConnected,
        networkType: result.networkType
      });
    });

    wx.getNetworkType({
      success: (result) => {
        this.info('网络', '当前网络类型', result);
      }
    });
  }

  /**
   * 显示调试面板
   */
  static showDebugPanel(): void {
    const recentLogs = this.logs.slice(0, 10);
    const logText = recentLogs.map(log => {
      const time = new Date(log.timestamp).toLocaleTimeString();
      return `[${time}] ${log.category}: ${log.message}`;
    }).join('\n');

    wx.showModal({
      title: '调试信息',
      content: logText || '暂无日志',
      showCancel: true,
      cancelText: '清空日志',
      confirmText: '关闭',
      success: (result) => {
        if (result.cancel) {
          this.clearLogs();
        }
      }
    });
  }

  /**
   * 检查小程序版本兼容性
   */
  static checkCompatibility(): void {
    const systemInfo = wx.getSystemInfoSync();
    
    this.info('兼容性', '系统信息', {
      platform: systemInfo.platform,
      system: systemInfo.system,
      version: systemInfo.version,
      SDKVersion: systemInfo.SDKVersion
    });

    // 检查蓝牙API支持
    const bluetoothAPIs = [
      'openBluetoothAdapter',
      'closeBluetoothAdapter',
      'getBluetoothAdapterState',
      'startBluetoothDevicesDiscovery',
      'stopBluetoothDevicesDiscovery',
      'createBLEConnection',
      'closeBLEConnection'
    ];

    const supportedAPIs = bluetoothAPIs.filter(api => wx.canIUse(api));
    const unsupportedAPIs = bluetoothAPIs.filter(api => !wx.canIUse(api));

    this.info('兼容性', '蓝牙API支持情况', {
      supported: supportedAPIs,
      unsupported: unsupportedAPIs
    });

    if (unsupportedAPIs.length > 0) {
      this.warn('兼容性', '部分蓝牙API不支持', unsupportedAPIs);
    }
  }
}

// 在开发环境下自动启用调试模式
if (typeof __wxConfig !== 'undefined' && __wxConfig.debug) {
  DebugHelper.enableDebugMode();
  DebugHelper.startPerformanceMonitor();
  DebugHelper.startNetworkMonitor();
  DebugHelper.checkCompatibility();
}
