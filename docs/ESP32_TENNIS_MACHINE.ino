/*
 * ESP32网球发球机控制系统
 * 适配微信小程序蓝牙控制
 * 
 * 硬件要求:
 * - ESP32开发板
 * - 步进电机驱动器 (用于球速和角度控制)
 * - 舵机 (用于发球机构)
 * - 传感器 (可选: 球计数、状态检测)
 */

#include "BluetoothSerial.h"
#include <ArduinoJson.h>
#include <ESP32Servo.h>

// 蓝牙串口对象
BluetoothSerial SerialBT;

// 硬件引脚定义
#define SPEED_MOTOR_STEP_PIN    2
#define SPEED_MOTOR_DIR_PIN     3
#define ANGLE_SERVO_PIN         4
#define ELEVATION_SERVO_PIN     5
#define BALL_FEED_SERVO_PIN     6
#define BALL_SENSOR_PIN         7
#define STATUS_LED_PIN          8

// 舵机对象
Servo angleServo;
Servo elevationServo;
Servo ballFeedServo;

// 系统状态
struct MachineState {
  bool isRunning = false;
  int speed = 0;           // km/h
  int frequency = 2000;    // ms
  int horizontalAngle = 0; // 度
  int verticalAngle = 15;  // 度
  String mode = "manual";
  unsigned long lastBallTime = 0;
  int ballCount = 0;
  bool connected = false;
  unsigned long lastHeartbeat = 0;
};

MachineState machineState;

// 数据包结构
struct DataPacket {
  uint8_t stx;           // 0x02
  uint16_t length;       // 数据长度
  String jsonData;       // JSON数据
  uint8_t etx;           // 0x03
  uint8_t checksum;      // 校验和
};

void setup() {
  Serial.begin(115200);
  
  // 初始化蓝牙
  SerialBT.begin("ESP32_Tennis_Machine"); // 蓝牙设备名称
  Serial.println("ESP32网球发球机已启动，等待蓝牙连接...");
  
  // 初始化硬件
  initializeHardware();
  
  // 初始化状态
  machineState.connected = false;
  machineState.lastHeartbeat = millis();
  
  Serial.println("系统初始化完成");
}

void loop() {
  // 处理蓝牙数据
  handleBluetoothData();
  
  // 检查连接状态
  checkConnectionStatus();
  
  // 执行发球逻辑
  if (machineState.isRunning) {
    executeBallShooting();
  }
  
  // 更新状态LED
  updateStatusLED();
  
  delay(10);
}

void initializeHardware() {
  // 初始化引脚
  pinMode(SPEED_MOTOR_STEP_PIN, OUTPUT);
  pinMode(SPEED_MOTOR_DIR_PIN, OUTPUT);
  pinMode(BALL_SENSOR_PIN, INPUT_PULLUP);
  pinMode(STATUS_LED_PIN, OUTPUT);
  
  // 初始化舵机
  angleServo.attach(ANGLE_SERVO_PIN);
  elevationServo.attach(ELEVATION_SERVO_PIN);
  ballFeedServo.attach(BALL_FEED_SERVO_PIN);
  
  // 设置初始位置
  angleServo.write(90);        // 中心位置
  elevationServo.write(15);    // 15度仰角
  ballFeedServo.write(0);      // 初始位置
  
  Serial.println("硬件初始化完成");
}

void handleBluetoothData() {
  if (SerialBT.available()) {
    String receivedData = "";
    
    // 读取完整的数据包
    while (SerialBT.available()) {
      receivedData += (char)SerialBT.read();
      delay(2);
    }
    
    // 解析数据包
    DataPacket packet = parseDataPacket(receivedData);
    if (packet.stx == 0x02 && packet.etx == 0x03) {
      processCommand(packet.jsonData);
    }
  }
}

DataPacket parseDataPacket(String rawData) {
  DataPacket packet;
  
  if (rawData.length() < 5) {
    return packet; // 数据包太短
  }
  
  packet.stx = rawData[0];
  packet.length = (rawData[2] << 8) | rawData[1];
  
  if (rawData.length() >= packet.length + 5) {
    packet.jsonData = rawData.substring(3, 3 + packet.length);
    packet.etx = rawData[3 + packet.length];
    packet.checksum = rawData[4 + packet.length];
    
    // 验证校验和
    uint8_t calculatedChecksum = 0;
    for (int i = 1; i < 3 + packet.length; i++) {
      calculatedChecksum ^= rawData[i];
    }
    
    if (calculatedChecksum != packet.checksum) {
      Serial.println("校验和错误");
      packet.stx = 0; // 标记为无效
    }
  }
  
  return packet;
}

void processCommand(String jsonData) {
  DynamicJsonDocument doc(1024);
  DeserializationError error = deserializeJson(doc, jsonData);
  
  if (error) {
    Serial.println("JSON解析失败");
    sendResponse("ERROR", "JSON解析失败");
    return;
  }
  
  String cmd = doc["cmd"];
  JsonObject data = doc["data"];
  
  Serial.println("收到命令: " + cmd);
  
  // 更新心跳时间
  machineState.lastHeartbeat = millis();
  machineState.connected = true;
  
  if (cmd == "CONNECT") {
    handleConnectCommand(data);
  } else if (cmd == "HEARTBEAT") {
    handleHeartbeatCommand();
  } else if (cmd == "START") {
    handleStartCommand(data);
  } else if (cmd == "STOP") {
    handleStopCommand(data);
  } else if (cmd == "SPEED") {
    handleSpeedCommand(data);
  } else if (cmd == "FREQUENCY") {
    handleFrequencyCommand(data);
  } else if (cmd == "DIRECTION") {
    handleDirectionCommand(data);
  } else if (cmd == "MODE") {
    handleModeCommand(data);
  } else {
    sendResponse("ERROR", "未知命令: " + cmd);
  }
}

void handleConnectCommand(JsonObject data) {
  String version = data["version"];
  String device = data["device"];
  
  Serial.println("连接握手: " + device + " v" + version);
  
  DynamicJsonDocument response(512);
  response["status"] = "connected";
  response["device"] = "ESP32_Tennis_Machine";
  response["version"] = "1.0";
  response["capabilities"] = JsonArray();
  response["capabilities"].add("speed_control");
  response["capabilities"].add("angle_control");
  response["capabilities"].add("frequency_control");
  
  sendResponse("CONNECT_ACK", response);
}

void handleHeartbeatCommand() {
  DynamicJsonDocument response(256);
  response["status"] = machineState.isRunning ? "running" : "stopped";
  response["ball_count"] = machineState.ballCount;
  response["uptime"] = millis();
  
  sendResponse("HEARTBEAT_ACK", response);
}

void handleStartCommand(JsonObject data) {
  machineState.isRunning = true;
  machineState.lastBallTime = millis();
  
  Serial.println("发球机启动");
  sendResponse("START_ACK", "发球机已启动");
}

void handleStopCommand(JsonObject data) {
  machineState.isRunning = false;
  
  Serial.println("发球机停止");
  sendResponse("STOP_ACK", "发球机已停止");
}

void handleSpeedCommand(JsonObject data) {
  int speed = data["speed_kmh"];
  speed = constrain(speed, 10, 200);
  machineState.speed = speed;
  
  Serial.println("设置球速: " + String(speed) + " km/h");
  sendResponse("SPEED_ACK", "球速已设置为 " + String(speed) + " km/h");
}

void handleFrequencyCommand(JsonObject data) {
  int interval = data["interval_ms"];
  interval = constrain(interval, 500, 10000);
  machineState.frequency = interval;
  
  Serial.println("设置发球间隔: " + String(interval) + " ms");
  sendResponse("FREQUENCY_ACK", "发球间隔已设置为 " + String(interval) + " ms");
}

void handleDirectionCommand(JsonObject data) {
  int angle = data["horizontal_angle"];
  angle = constrain(angle, -45, 45);
  machineState.horizontalAngle = angle;
  
  // 控制角度舵机 (90度为中心，范围45-135度)
  int servoAngle = 90 + angle;
  angleServo.write(servoAngle);
  
  Serial.println("设置水平角度: " + String(angle) + " 度");
  sendResponse("DIRECTION_ACK", "水平角度已设置为 " + String(angle) + " 度");
}

void handleModeCommand(JsonObject data) {
  String mode = data["mode"];
  machineState.mode = mode;
  
  Serial.println("设置模式: " + mode);
  sendResponse("MODE_ACK", "模式已设置为 " + mode);
}

void sendResponse(String command, JsonVariant data) {
  DynamicJsonDocument response(1024);
  response["cmd"] = command;
  response["data"] = data;
  response["timestamp"] = millis();
  
  String jsonString;
  serializeJson(response, jsonString);
  
  // 创建数据包
  String packet = createDataPacket(jsonString);
  SerialBT.print(packet);
  
  Serial.println("发送响应: " + command);
}

String createDataPacket(String jsonData) {
  String packet = "";
  
  // STX
  packet += (char)0x02;
  
  // Length (小端序)
  uint16_t length = jsonData.length();
  packet += (char)(length & 0xFF);
  packet += (char)((length >> 8) & 0xFF);
  
  // Data
  packet += jsonData;
  
  // ETX
  packet += (char)0x03;
  
  // Checksum
  uint8_t checksum = 0;
  for (int i = 1; i < packet.length(); i++) {
    checksum ^= packet[i];
  }
  packet += (char)checksum;
  
  return packet;
}

void executeBallShooting() {
  unsigned long currentTime = millis();
  
  if (currentTime - machineState.lastBallTime >= machineState.frequency) {
    // 发射一个球
    shootBall();
    machineState.lastBallTime = currentTime;
    machineState.ballCount++;
    
    Serial.println("发球 #" + String(machineState.ballCount));
  }
}

void shootBall() {
  // 控制发球机构
  ballFeedServo.write(90);  // 推球
  delay(200);
  ballFeedServo.write(0);   // 复位
  
  // 这里可以添加更复杂的发球逻辑
  // 例如：控制球速电机、检测球的存在等
}

void checkConnectionStatus() {
  unsigned long currentTime = millis();
  
  // 检查心跳超时 (30秒)
  if (machineState.connected && (currentTime - machineState.lastHeartbeat > 30000)) {
    machineState.connected = false;
    machineState.isRunning = false; // 连接丢失时停止发球
    Serial.println("连接超时，自动停止");
  }
}

void updateStatusLED() {
  if (machineState.connected) {
    if (machineState.isRunning) {
      // 快速闪烁 - 运行中
      digitalWrite(STATUS_LED_PIN, (millis() / 200) % 2);
    } else {
      // 常亮 - 已连接但未运行
      digitalWrite(STATUS_LED_PIN, HIGH);
    }
  } else {
    // 慢速闪烁 - 未连接
    digitalWrite(STATUS_LED_PIN, (millis() / 1000) % 2);
  }
}
