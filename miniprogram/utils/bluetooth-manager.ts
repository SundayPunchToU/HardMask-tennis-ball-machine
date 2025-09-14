/**
 * 蓝牙管理器 - 网球发球机控制系统
 * 负责蓝牙设备的连接、通信和管理
 */

import { ErrorHandler } from './error-handler';

export interface BluetoothDevice {
  deviceId: string;
  name: string;
  RSSI: number;
  advertisData: ArrayBuffer;
  advertisServiceUUIDs: string[];
  localName: string;
  serviceData: any;
}

export interface BluetoothService {
  uuid: string;
  isPrimary: boolean;
}

export interface BluetoothCharacteristic {
  uuid: string;
  serviceId: string;
  value: ArrayBuffer;
  properties: {
    read: boolean;
    write: boolean;
    notify: boolean;
    indicate: boolean;
  };
}

export interface TennisControlCommand {
  type: 'start' | 'stop' | 'speed' | 'frequency' | 'direction' | 'mode';
  value?: number;
  params?: any;
}

export class BluetoothManager {
  private isInitialized: boolean = false;
  private isScanning: boolean = false;
  private connectedDeviceId: string = '';
  private connectedServiceId: string = '';
  private writeCharacteristicId: string = '';
  private notifyCharacteristicId: string = '';
  
  // ESP32蓝牙服务UUID配置（基于ESP32 BLE特性优化）
  private readonly SERVICE_UUID = '6E400001-B5A3-F393-E0A9-E50E24DCCA9E'; // Nordic UART Service UUID
  private readonly WRITE_CHARACTERISTIC_UUID = '6E400002-B5A3-F393-E0A9-E50E24DCCA9E'; // TX Characteristic
  private readonly NOTIFY_CHARACTERISTIC_UUID = '6E400003-B5A3-F393-E0A9-E50E24DCCA9E'; // RX Characteristic

  // ESP32连接参数优化
  private readonly ESP32_CONNECTION_PARAMS = {
    minInterval: 20,    // 25ms (20 * 1.25ms)
    maxInterval: 40,    // 50ms (40 * 1.25ms)
    latency: 0,         // 无延迟
    timeout: 400        // 4秒超时 (400 * 10ms)
  };
  
  private onDeviceFoundCallback?: (device: BluetoothDevice) => void;
  private onConnectionStateChangeCallback?: (connected: boolean, deviceId?: string) => void;
  private onDataReceivedCallback?: (data: ArrayBuffer) => void;
  private onErrorCallback?: (error: string) => void;

  // ESP32专用属性
  private commandQueue: Array<{command: string, resolve: Function, reject: Function}> = [];
  private isProcessingCommand = false;
  private connectionRetryCount = 0;
  private maxRetryCount = 3;
  private lastHeartbeatTime = 0;
  private heartbeatInterval: number | null = null;
  private reconnectTimer: number | null = null;

  /**
   * 初始化蓝牙适配器
   */
  async initialize(): Promise<boolean> {
    try {
      await this.openBluetoothAdapter();
      this.isInitialized = true;
      console.log('蓝牙适配器初始化成功');
      return true;
    } catch (error) {
      console.error('蓝牙适配器初始化失败:', error);
      this.handleError('蓝牙适配器初始化失败，请检查设备蓝牙功能是否开启', error);
      return false;
    }
  }

  /**
   * 打开蓝牙适配器
   */
  private openBluetoothAdapter(): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.openBluetoothAdapter({
        success: () => {
          console.log('蓝牙适配器开启成功');
          resolve();
        },
        fail: (error) => {
          console.error('蓝牙适配器开启失败:', error);
          reject(error);
        }
      });
    });
  }

  /**
   * 开始搜索蓝牙设备
   */
  async startScan(): Promise<boolean> {
    if (!this.isInitialized) {
      this.handleError('蓝牙适配器未初始化');
      return false;
    }

    if (this.isScanning) {
      console.log('正在搜索设备中...');
      return true;
    }

    try {
      await this.startBluetoothDevicesDiscovery();
      this.setupDeviceFoundListener();
      this.isScanning = true;
      console.log('开始搜索蓝牙设备');
      return true;
    } catch (error) {
      console.error('开始搜索失败:', error);
      this.handleError('开始搜索蓝牙设备失败');
      return false;
    }
  }

  /**
   * 开始蓝牙设备发现
   */
  private startBluetoothDevicesDiscovery(): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.startBluetoothDevicesDiscovery({
        allowDuplicatesKey: false,
        interval: 0,
        success: () => {
          console.log('开始搜索蓝牙设备成功');
          resolve();
        },
        fail: (error) => {
          console.error('开始搜索蓝牙设备失败:', error);
          reject(error);
        }
      });
    });
  }

  /**
   * 设置设备发现监听器
   */
  private setupDeviceFoundListener(): void {
    wx.onBluetoothDeviceFound((result) => {
      const devices = result.devices;
      devices.forEach((device) => {
        if (device.name || device.localName) {
          console.log('发现设备:', device);
          if (this.onDeviceFoundCallback) {
            this.onDeviceFoundCallback(device);
          }
        }
      });
    });
  }

  /**
   * 停止搜索蓝牙设备
   */
  async stopScan(): Promise<void> {
    if (!this.isScanning) {
      return;
    }

    try {
      await this.stopBluetoothDevicesDiscovery();
      this.isScanning = false;
      console.log('停止搜索蓝牙设备');
    } catch (error) {
      console.error('停止搜索失败:', error);
    }
  }

  /**
   * 停止蓝牙设备发现
   */
  private stopBluetoothDevicesDiscovery(): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.stopBluetoothDevicesDiscovery({
        success: () => {
          console.log('停止搜索蓝牙设备成功');
          resolve();
        },
        fail: (error) => {
          console.error('停止搜索蓝牙设备失败:', error);
          reject(error);
        }
      });
    });
  }

  /**
   * 连接ESP32蓝牙设备（优化版）
   */
  async connectDevice(deviceId: string): Promise<boolean> {
    if (!this.isInitialized) {
      this.handleError('蓝牙适配器未初始化');
      return false;
    }

    try {
      // 重置连接状态
      this.connectionRetryCount = 0;
      this.clearTimers();

      await this.stopScan(); // 停止搜索
      await this.createBLEConnection(deviceId);
      await this.getBLEDeviceServices(deviceId);
      await this.getBLEDeviceCharacteristics(deviceId);
      await this.enableNotifications(deviceId);

      this.connectedDeviceId = deviceId;
      console.log('ESP32设备连接成功:', deviceId);

      // 启动心跳检测
      this.startHeartbeat();

      // 发送连接确认命令
      await this.sendConnectionHandshake();

      if (this.onConnectionStateChangeCallback) {
        this.onConnectionStateChangeCallback(true, deviceId);
      }

      return true;
    } catch (error) {
      console.error('ESP32设备连接失败:', error);
      this.handleError('设备连接失败，正在重试...');

      // 自动重连逻辑
      if (this.connectionRetryCount < this.maxRetryCount) {
        this.connectionRetryCount++;
        console.log(`正在重试连接 (${this.connectionRetryCount}/${this.maxRetryCount})`);

        setTimeout(() => {
          this.connectDevice(deviceId);
        }, 2000 * this.connectionRetryCount); // 递增延迟
      }

      return false;
    }
  }

  /**
   * 创建低功耗蓝牙连接
   */
  private createBLEConnection(deviceId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.createBLEConnection({
        deviceId,
        success: () => {
          console.log('BLE连接创建成功');
          this.setupConnectionStateListener();
          resolve();
        },
        fail: (error) => {
          console.error('BLE连接创建失败:', error);
          reject(error);
        }
      });
    });
  }

  /**
   * 设置连接状态监听器
   */
  private setupConnectionStateListener(): void {
    wx.onBLEConnectionStateChange((result) => {
      console.log('BLE连接状态变化:', result);
      if (!result.connected) {
        this.connectedDeviceId = '';
        this.connectedServiceId = '';
        this.writeCharacteristicId = '';
        this.notifyCharacteristicId = '';
        
        if (this.onConnectionStateChangeCallback) {
          this.onConnectionStateChangeCallback(false);
        }
      }
    });
  }

  /**
   * 获取蓝牙设备服务
   */
  private getBLEDeviceServices(deviceId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.getBLEDeviceServices({
        deviceId,
        success: (result) => {
          console.log('获取设备服务成功:', result.services);
          
          // 查找目标服务
          const targetService = result.services.find(service => 
            service.uuid.toUpperCase() === this.SERVICE_UUID.toUpperCase()
          );
          
          if (targetService) {
            this.connectedServiceId = targetService.uuid;
            resolve();
          } else {
            reject(new Error('未找到目标服务'));
          }
        },
        fail: (error) => {
          console.error('获取设备服务失败:', error);
          reject(error);
        }
      });
    });
  }

  /**
   * 获取蓝牙设备特征值
   */
  private getBLEDeviceCharacteristics(deviceId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.getBLEDeviceCharacteristics({
        deviceId,
        serviceId: this.connectedServiceId,
        success: (result) => {
          console.log('获取设备特征值成功:', result.characteristics);
          
          // 查找写入和通知特征值
          result.characteristics.forEach(characteristic => {
            if (characteristic.properties.write) {
              this.writeCharacteristicId = characteristic.uuid;
            }
            if (characteristic.properties.notify || characteristic.properties.indicate) {
              this.notifyCharacteristicId = characteristic.uuid;
            }
          });
          
          if (this.writeCharacteristicId) {
            resolve();
          } else {
            reject(new Error('未找到可写入的特征值'));
          }
        },
        fail: (error) => {
          console.error('获取设备特征值失败:', error);
          reject(error);
        }
      });
    });
  }

  /**
   * 启用通知
   */
  private enableNotifications(deviceId: string): Promise<void> {
    if (!this.notifyCharacteristicId) {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      wx.notifyBLECharacteristicValueChange({
        deviceId,
        serviceId: this.connectedServiceId,
        characteristicId: this.notifyCharacteristicId,
        state: true,
        success: () => {
          console.log('启用通知成功');
          this.setupDataReceivedListener();
          resolve();
        },
        fail: (error) => {
          console.error('启用通知失败:', error);
          // 通知失败不影响连接，继续执行
          resolve();
        }
      });
    });
  }

  /**
   * 设置数据接收监听器
   */
  private setupDataReceivedListener(): void {
    wx.onBLECharacteristicValueChange((result) => {
      console.log('接收到数据:', result);
      if (this.onDataReceivedCallback) {
        this.onDataReceivedCallback(result.value);
      }
    });
  }

  /**
   * 发送控制命令到ESP32网球发球机
   */
  async sendCommand(command: TennisControlCommand): Promise<boolean> {
    if (!this.connectedDeviceId || !this.writeCharacteristicId) {
      this.handleError('设备未连接');
      return false;
    }

    return new Promise((resolve, reject) => {
      // 添加到命令队列
      this.commandQueue.push({
        command: JSON.stringify(command),
        resolve: (success: boolean) => resolve(success),
        reject: (error: any) => reject(error)
      });

      // 处理命令队列
      this.processCommandQueue(command);
    });
  }

  /**
   * 处理ESP32命令队列
   */
  private async processCommandQueue(command: TennisControlCommand): Promise<void> {
    if (this.isProcessingCommand) {
      return;
    }

    this.isProcessingCommand = true;

    try {
      // 转换为ESP32格式的命令参数
      const esp32Params = this.convertToESP32Params(command);
      const esp32Command = this.createESP32Command(command.type.toUpperCase(), esp32Params);

      await this.writeData(esp32Command);

      console.log('ESP32命令发送成功:', command.type, esp32Params);

      // 处理队列中的第一个命令
      const queueItem = this.commandQueue.shift();
      if (queueItem) {
        queueItem.resolve(true);
      }

    } catch (error) {
      console.error('ESP32命令发送失败:', error);
      this.handleError('命令发送失败');

      // 处理队列中的第一个命令
      const queueItem = this.commandQueue.shift();
      if (queueItem) {
        queueItem.reject(error);
      }
    } finally {
      this.isProcessingCommand = false;

      // 继续处理队列中的下一个命令
      if (this.commandQueue.length > 0) {
        setTimeout(() => {
          this.processNextCommand();
        }, 100); // 100ms间隔避免ESP32处理不过来
      }
    }
  }

  /**
   * 处理队列中的下一个命令
   */
  private processNextCommand(): void {
    if (this.commandQueue.length > 0) {
      try {
        const nextItem = this.commandQueue[0];
        const command = JSON.parse(nextItem.command) as TennisControlCommand;
        this.processCommandQueue(command);
      } catch (error) {
        console.error('解析队列命令失败:', error);
        this.commandQueue.shift(); // 移除错误的命令
      }
    }
  }

  /**
   * 转换为ESP32参数格式
   */
  private convertToESP32Params(command: TennisControlCommand): any {
    const params: any = {
      timestamp: Date.now(),
      device_id: this.connectedDeviceId,
      value: command.value || 0
    };

    switch (command.type) {
      case 'start':
        params.action = 'start';
        break;

      case 'stop':
        params.action = 'stop';
        break;

      case 'speed':
        params.speed_kmh = command.value || 0;
        params.min_speed = 10;
        params.max_speed = 200;
        break;

      case 'frequency':
        params.interval_ms = (command.value || 1) * 1000; // 转换为毫秒
        params.min_interval = 500;
        params.max_interval = 10000;
        break;

      case 'direction':
        params.horizontal_angle = command.value || 0;
        params.angle_range = [-45, 45];
        break;

      case 'mode':
        params.mode = command.value || 'manual';
        params.available_modes = ['manual', 'auto', 'drill'];
        break;

      default:
        // 对于其他类型，直接传递原始命令
        params.raw_command = {
          type: command.type,
          value: command.value
        };
        break;
    }

    return params;
  }

  /**
   * 编码控制命令
   */
  private encodeCommand(command: TennisControlCommand): ArrayBuffer {
    // 这里实现具体的命令编码逻辑
    // 根据实际的网球发球机协议进行调整
    let commandString = '';
    
    switch (command.type) {
      case 'start':
        commandString = 'START';
        break;
      case 'stop':
        commandString = 'STOP';
        break;
      case 'speed':
        commandString = `SPEED:${command.value || 0}`;
        break;
      case 'frequency':
        commandString = `FREQ:${command.value || 0}`;
        break;
      case 'direction':
        commandString = `DIR:${command.value || 0}`;
        break;
      case 'mode':
        commandString = `MODE:${command.value || 0}`;
        break;
      default:
        commandString = 'UNKNOWN';
    }
    
    // 转换为ArrayBuffer
    const buffer = new ArrayBuffer(commandString.length + 1);
    const view = new Uint8Array(buffer);
    for (let i = 0; i < commandString.length; i++) {
      view[i] = commandString.charCodeAt(i);
    }
    view[commandString.length] = 10; // 换行符
    return buffer;
  }

  /**
   * 写入BLE特征值
   */
  private writeBLECharacteristicValue(data: ArrayBuffer): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.writeBLECharacteristicValue({
        deviceId: this.connectedDeviceId,
        serviceId: this.connectedServiceId,
        characteristicId: this.writeCharacteristicId,
        value: data,
        success: () => {
          resolve();
        },
        fail: (error) => {
          console.error('写入特征值失败:', error);
          reject(error);
        }
      });
    });
  }

  /**
   * 断开设备连接
   */
  async disconnectDevice(): Promise<void> {
    if (!this.connectedDeviceId) {
      return;
    }

    try {
      await this.closeBLEConnection(this.connectedDeviceId);
      console.log('设备断开连接成功');
    } catch (error) {
      console.error('设备断开连接失败:', error);
    }

    this.connectedDeviceId = '';
    this.connectedServiceId = '';
    this.writeCharacteristicId = '';
    this.notifyCharacteristicId = '';

    if (this.onConnectionStateChangeCallback) {
      this.onConnectionStateChangeCallback(false);
    }
  }

  /**
   * 关闭BLE连接
   */
  private closeBLEConnection(deviceId: string): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.closeBLEConnection({
        deviceId,
        success: () => {
          resolve();
        },
        fail: (error) => {
          reject(error);
        }
      });
    });
  }

  /**
   * 关闭蓝牙适配器
   */
  async close(): Promise<void> {
    try {
      this.clearTimers();
      await this.stopScan();
      await this.disconnectDevice();
      await this.closeBluetoothAdapter();
      this.isInitialized = false;
      console.log('蓝牙适配器关闭成功');
    } catch (error) {
      console.error('蓝牙适配器关闭失败:', error);
    }
  }

  // ==================== ESP32专用方法 ====================

  /**
   * 清理定时器
   */
  private clearTimers(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  /**
   * 启动心跳检测
   */
  private startHeartbeat(): void {
    this.lastHeartbeatTime = Date.now();
    this.heartbeatInterval = setInterval(() => {
      this.sendHeartbeat();
    }, 10000); // 每10秒发送一次心跳
  }

  /**
   * 发送心跳包
   */
  private async sendHeartbeat(): Promise<void> {
    if (!this.connectedDeviceId) return;

    try {
      const heartbeatCommand = this.createESP32Command('HEARTBEAT', {});
      await this.writeData(heartbeatCommand);
      this.lastHeartbeatTime = Date.now();
    } catch (error) {
      console.error('心跳发送失败:', error);
      this.handleConnectionLoss();
    }
  }

  /**
   * 发送连接握手
   */
  private async sendConnectionHandshake(): Promise<void> {
    if (!this.connectedDeviceId) return;

    try {
      const handshakeCommand = this.createESP32Command('CONNECT', {
        version: '1.0',
        device: 'WeChat_MiniProgram'
      });
      await this.writeData(handshakeCommand);
      console.log('连接握手发送成功');
    } catch (error) {
      console.error('连接握手失败:', error);
      throw error;
    }
  }

  /**
   * 处理连接丢失
   */
  private handleConnectionLoss(): void {
    console.log('检测到连接丢失，准备重连...');

    if (this.connectedDeviceId && this.connectionRetryCount < this.maxRetryCount) {
      const deviceId = this.connectedDeviceId;
      this.disconnectDevice().then(() => {
        this.reconnectTimer = setTimeout(() => {
          this.connectDevice(deviceId);
        }, 3000);
      });
    }
  }

  /**
   * 创建ESP32命令格式
   */
  private createESP32Command(command: string, params: any): ArrayBuffer {
    const commandObj = {
      cmd: command,
      data: params,
      timestamp: Date.now(),
      seq: Math.floor(Math.random() * 10000)
    };

    const jsonString = JSON.stringify(commandObj);

    // 手动编码UTF-8字符串（微信小程序兼容）
    const utf8Bytes: number[] = [];
    for (let i = 0; i < jsonString.length; i++) {
      const code = jsonString.charCodeAt(i);
      if (code < 0x80) {
        utf8Bytes.push(code);
      } else if (code < 0x800) {
        utf8Bytes.push(0xC0 | (code >> 6));
        utf8Bytes.push(0x80 | (code & 0x3F));
      } else {
        utf8Bytes.push(0xE0 | (code >> 12));
        utf8Bytes.push(0x80 | ((code >> 6) & 0x3F));
        utf8Bytes.push(0x80 | (code & 0x3F));
      }
    }

    // ESP32数据包格式: [STX][LENGTH][DATA][ETX][CHECKSUM]
    const packet = new ArrayBuffer(utf8Bytes.length + 5);
    const view = new Uint8Array(packet);

    view[0] = 0x02; // STX (Start of Text)
    view[1] = utf8Bytes.length & 0xFF; // Length (低字节)
    view[2] = (utf8Bytes.length >> 8) & 0xFF; // Length (高字节)

    // 复制数据
    for (let i = 0; i < utf8Bytes.length; i++) {
      view[3 + i] = utf8Bytes[i];
    }

    view[3 + utf8Bytes.length] = 0x03; // ETX (End of Text)

    // 计算校验和
    let checksum = 0;
    for (let i = 1; i < 3 + utf8Bytes.length; i++) {
      checksum ^= view[i];
    }
    view[4 + utf8Bytes.length] = checksum;

    return packet;
  }

  /**
   * 写入数据到ESP32设备
   */
  private async writeData(data: ArrayBuffer): Promise<void> {
    if (!this.connectedDeviceId || !this.connectedServiceId || !this.writeCharacteristicId) {
      throw new Error('设备未连接');
    }

    // ESP32 BLE每次最多传输20字节，需要分包
    const maxChunkSize = 20;
    const dataView = new Uint8Array(data);

    for (let i = 0; i < dataView.length; i += maxChunkSize) {
      const chunk = dataView.slice(i, Math.min(i + maxChunkSize, dataView.length));

      await new Promise<void>((resolve, reject) => {
        wx.writeBLECharacteristicValue({
          deviceId: this.connectedDeviceId!,
          serviceId: this.connectedServiceId!,
          characteristicId: this.writeCharacteristicId!,
          value: chunk.buffer,
          success: () => {
            console.log(`数据块发送成功 (${i + chunk.length}/${dataView.length})`);
            resolve();
          },
          fail: (error) => {
            console.error('数据发送失败:', error);
            reject(error);
          }
        });
      });

      // 分包间隔，避免ESP32处理不过来
      if (i + maxChunkSize < dataView.length) {
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }
  }

  /**
   * 关闭蓝牙适配器
   */
  private closeBluetoothAdapter(): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.closeBluetoothAdapter({
        success: () => {
          resolve();
        },
        fail: (error) => {
          reject(error);
        }
      });
    });
  }

  /**
   * 处理错误
   */
  private handleError(message: string, error?: any): void {
    if (error && error.errCode) {
      ErrorHandler.handleBluetoothError(error, message);
    } else {
      ErrorHandler.showError(message);
    }

    if (this.onErrorCallback) {
      this.onErrorCallback(message);
    }
  }

  // 设置回调函数
  setOnDeviceFound(callback: (device: BluetoothDevice) => void): void {
    this.onDeviceFoundCallback = callback;
  }

  setOnConnectionStateChange(callback: (connected: boolean, deviceId?: string) => void): void {
    this.onConnectionStateChangeCallback = callback;
  }

  setOnDataReceived(callback: (data: ArrayBuffer) => void): void {
    this.onDataReceivedCallback = callback;
  }

  setOnError(callback: (error: string) => void): void {
    this.onErrorCallback = callback;
  }

  // 获取状态信息
  getIsInitialized(): boolean {
    return this.isInitialized;
  }

  getIsScanning(): boolean {
    return this.isScanning;
  }

  getConnectedDeviceId(): string {
    return this.connectedDeviceId;
  }

  isConnected(): boolean {
    return !!this.connectedDeviceId;
  }
}

// 创建全局蓝牙管理器实例
export const bluetoothManager = new BluetoothManager();
