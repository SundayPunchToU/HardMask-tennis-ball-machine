# ESP32网球发球机通信协议

## 概述

本文档描述了微信小程序与ESP32网球发球机之间的蓝牙通信协议。该协议基于BLE (Bluetooth Low Energy) 实现，使用JSON格式进行数据交换。

## 蓝牙配置

### 服务和特征值UUID

```
服务UUID:     6E400001-B5A3-F393-E0A9-E50E24DCCA9E (Nordic UART Service)
写入特征值:   6E400002-B5A3-F393-E0A9-E50E24DCCA9E (TX Characteristic)
通知特征值:   6E400003-B5A3-F393-E0A9-E50E24DCCA9E (RX Characteristic)
```

### 连接参数

```
连接间隔:     25-50ms (20-40 * 1.25ms)
从设备延迟:   0
连接超时:     4秒 (400 * 10ms)
MTU大小:      23字节 (有效载荷20字节)
```

## 数据包格式

### 基本结构

```
[STX][LENGTH_L][LENGTH_H][JSON_DATA][ETX][CHECKSUM]

STX:        起始标志 (0x02)
LENGTH_L:   数据长度低字节
LENGTH_H:   数据长度高字节
JSON_DATA:  JSON格式的命令数据
ETX:        结束标志 (0x03)
CHECKSUM:   校验和 (LENGTH_L到ETX的异或值)
```

### JSON数据格式

```json
{
  "cmd": "命令类型",
  "data": {
    "参数名": "参数值"
  },
  "timestamp": 1234567890,
  "seq": 1234
}
```

## 命令类型

### 1. 连接握手 (CONNECT)

**小程序 → ESP32:**
```json
{
  "cmd": "CONNECT",
  "data": {
    "version": "1.0",
    "device": "WeChat_MiniProgram"
  },
  "timestamp": 1234567890,
  "seq": 1
}
```

**ESP32 → 小程序:**
```json
{
  "cmd": "CONNECT_ACK",
  "data": {
    "status": "connected",
    "device": "ESP32_Tennis_Machine",
    "version": "1.0",
    "capabilities": ["speed_control", "angle_control", "frequency_control"]
  },
  "timestamp": 1234567890
}
```

### 2. 心跳检测 (HEARTBEAT)

**小程序 → ESP32:**
```json
{
  "cmd": "HEARTBEAT",
  "data": {},
  "timestamp": 1234567890,
  "seq": 2
}
```

**ESP32 → 小程序:**
```json
{
  "cmd": "HEARTBEAT_ACK",
  "data": {
    "status": "running",
    "ball_count": 25,
    "uptime": 123456
  },
  "timestamp": 1234567890
}
```

### 3. 启动发球 (START)

**小程序 → ESP32:**
```json
{
  "cmd": "START",
  "data": {
    "action": "start",
    "timestamp": 1234567890,
    "device_id": "device_123"
  },
  "timestamp": 1234567890,
  "seq": 3
}
```

**ESP32 → 小程序:**
```json
{
  "cmd": "START_ACK",
  "data": "发球机已启动",
  "timestamp": 1234567890
}
```

### 4. 停止发球 (STOP)

**小程序 → ESP32:**
```json
{
  "cmd": "STOP",
  "data": {
    "action": "stop",
    "timestamp": 1234567890,
    "device_id": "device_123"
  },
  "timestamp": 1234567890,
  "seq": 4
}
```

### 5. 球速控制 (SPEED)

**小程序 → ESP32:**
```json
{
  "cmd": "SPEED",
  "data": {
    "speed_kmh": 80,
    "min_speed": 10,
    "max_speed": 200,
    "timestamp": 1234567890,
    "device_id": "device_123",
    "value": 80
  },
  "timestamp": 1234567890,
  "seq": 5
}
```

### 6. 发球频率 (FREQUENCY)

**小程序 → ESP32:**
```json
{
  "cmd": "FREQUENCY",
  "data": {
    "interval_ms": 2000,
    "min_interval": 500,
    "max_interval": 10000,
    "timestamp": 1234567890,
    "device_id": "device_123",
    "value": 2
  },
  "timestamp": 1234567890,
  "seq": 6
}
```

### 7. 方向控制 (DIRECTION)

**小程序 → ESP32:**
```json
{
  "cmd": "DIRECTION",
  "data": {
    "horizontal_angle": -15,
    "angle_range": [-45, 45],
    "timestamp": 1234567890,
    "device_id": "device_123",
    "value": -15
  },
  "timestamp": 1234567890,
  "seq": 7
}
```

### 8. 模式设置 (MODE)

**小程序 → ESP32:**
```json
{
  "cmd": "MODE",
  "data": {
    "mode": "auto",
    "available_modes": ["manual", "auto", "drill"],
    "timestamp": 1234567890,
    "device_id": "device_123",
    "value": "auto"
  },
  "timestamp": 1234567890,
  "seq": 8
}
```

## 错误处理

### 错误响应格式

```json
{
  "cmd": "ERROR",
  "data": {
    "error_code": "INVALID_COMMAND",
    "error_message": "未知命令类型",
    "original_command": "UNKNOWN_CMD"
  },
  "timestamp": 1234567890
}
```

### 常见错误代码

| 错误代码 | 描述 |
|---------|------|
| INVALID_COMMAND | 无效的命令类型 |
| INVALID_PARAMETER | 无效的参数值 |
| CHECKSUM_ERROR | 校验和错误 |
| JSON_PARSE_ERROR | JSON解析失败 |
| HARDWARE_ERROR | 硬件错误 |
| CONNECTION_TIMEOUT | 连接超时 |

## 性能优化

### 1. 数据分包

由于BLE每次最多传输20字节，长数据需要分包传输：

```typescript
// 微信小程序端分包逻辑
const maxChunkSize = 20;
for (let i = 0; i < data.length; i += maxChunkSize) {
  const chunk = data.slice(i, i + maxChunkSize);
  await wx.writeBLECharacteristicValue({
    deviceId,
    serviceId,
    characteristicId,
    value: chunk.buffer
  });
  
  // 分包间隔，避免ESP32处理不过来
  await new Promise(resolve => setTimeout(resolve, 50));
}
```

### 2. 命令队列

实现命令队列避免并发冲突：

```typescript
// 命令队列处理
private commandQueue: Array<{command: string, resolve: Function, reject: Function}> = [];
private isProcessingCommand = false;

async sendCommand(command: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    this.commandQueue.push({command, resolve, reject});
    this.processCommandQueue();
  });
}
```

### 3. 连接管理

- **心跳检测**: 每10秒发送一次心跳
- **自动重连**: 连接丢失时自动重试3次
- **连接超时**: 30秒无心跳自动断开

## 硬件接口

### ESP32引脚定义

```cpp
#define SPEED_MOTOR_STEP_PIN    2   // 球速电机步进信号
#define SPEED_MOTOR_DIR_PIN     3   // 球速电机方向信号
#define ANGLE_SERVO_PIN         4   // 水平角度舵机
#define ELEVATION_SERVO_PIN     5   // 垂直角度舵机
#define BALL_FEED_SERVO_PIN     6   // 送球机构舵机
#define BALL_SENSOR_PIN         7   // 球检测传感器
#define STATUS_LED_PIN          8   // 状态指示LED
```

### 控制范围

| 参数 | 最小值 | 最大值 | 单位 |
|------|--------|--------|------|
| 球速 | 10 | 200 | km/h |
| 发球间隔 | 0.5 | 10 | 秒 |
| 水平角度 | -45 | 45 | 度 |
| 垂直角度 | 0 | 60 | 度 |

## 使用示例

### 完整的发球控制流程

1. **建立连接**
2. **发送握手命令**
3. **设置参数** (球速、角度、频率)
4. **启动发球**
5. **监控状态** (心跳检测)
6. **停止发球**
7. **断开连接**

### 微信小程序调用示例

```typescript
// 连接设备
await bluetoothManager.connectDevice(deviceId);

// 设置球速
await bluetoothManager.sendCommand({
  type: 'speed',
  value: 80
});

// 设置角度
await bluetoothManager.sendCommand({
  type: 'direction', 
  value: -15
});

// 启动发球
await bluetoothManager.sendCommand({
  type: 'start'
});
```

## 故障排除

### 常见问题

1. **连接失败**: 检查蓝牙权限和设备名称
2. **数据传输失败**: 检查MTU大小和分包逻辑
3. **命令无响应**: 检查JSON格式和校验和
4. **连接不稳定**: 调整连接参数和心跳间隔

### 调试工具

- 使用串口监视器查看ESP32日志
- 微信开发者工具蓝牙调试面板
- 蓝牙抓包工具分析数据流
