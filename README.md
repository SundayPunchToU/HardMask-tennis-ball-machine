# 🎾 HardMask Tennis Ball Machine Controller

一个基于微信小程序的专业网球发球机控制系统，支持ESP32蓝牙通信和现代化UI设计。

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![WeChat Mini Program](https://img.shields.io/badge/WeChat-Mini%20Program-green.svg)](https://developers.weixin.qq.com/miniprogram/dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-4.0+-blue.svg)](https://www.typescriptlang.org/)
[![ESP32](https://img.shields.io/badge/ESP32-BLE-red.svg)](https://www.espressif.com/en/products/socs/esp32)

## 📱 项目简介

本项目是一个完整的网球发球机控制解决方案，通过微信小程序与ESP32芯片进行蓝牙通信，实现对网球发球机的精确控制。项目采用现代化的UI/UX设计，提供直观易用的操作界面。

### ✨ 核心特性

- **🔗 ESP32蓝牙通信** - 稳定的BLE连接，支持自动重连和心跳检测
- **🎯 精确控制** - 球速、角度、频率等参数的精确调节
- **📊 实时可视化** - 网球场地可视化和实时参数显示
- **🎨 现代化UI** - 符合2024年移动应用设计趋势的界面
- **⚡ 高性能** - 优化的数据传输和响应速度
- **🛡️ 稳定可靠** - 完善的错误处理和异常恢复机制

## 🏗️ 技术架构

### 前端技术栈
- **微信小程序框架** - 原生小程序开发
- **TypeScript** - 类型安全的JavaScript超集
- **WXSS** - 微信小程序样式语言
- **现代化UI组件** - 自定义组件系统

### 硬件通信
- **ESP32芯片** - 主控制器
- **BLE通信协议** - 低功耗蓝牙通信
- **JSON数据格式** - 结构化命令传输
- **自定义数据包** - 带校验和的可靠传输

### 控制功能
- **球速控制** - 10-100 km/h精确调节
- **角度控制** - 水平±45°，垂直0-45°
- **频率控制** - 1-10秒发球间隔
- **模式选择** - 手动、自动、训练模式

## 📦 项目结构

```
HardMask-tennis-ball-machine/
├── miniprogram/                 # 小程序源码目录
│   ├── app.json                # 小程序配置文件
│   ├── app.ts                  # 小程序入口文件
│   ├── app.wxss                # 全局样式文件
│   ├── components/             # 自定义组件
│   │   ├── loading/           # 加载组件
│   │   └── status-indicator/  # 状态指示器组件
│   ├── pages/                 # 页面文件
│   │   ├── index/            # 首页
│   │   ├── control/          # 控制页面
│   │   ├── device/           # 设备管理页面
│   │   ├── settings/         # 设置页面
│   │   └── test/             # 测试页面
│   └── utils/                # 工具类
│       ├── bluetooth-manager.ts    # 蓝牙管理器
│       ├── tennis-command-utils.ts # 网球机命令工具
│       ├── storage-manager.ts      # 存储管理器
│       ├── error-handler.ts        # 错误处理器
│       └── debug-helper.ts         # 调试辅助工具
├── ESP32_TENNIS_MACHINE.ino    # ESP32端示例代码
├── docs/                       # 文档目录
│   ├── ESP32_COMMUNICATION_PROTOCOL.md  # 通信协议文档
│   ├── UI_UX_REDESIGN_REPORT.md         # UI设计报告
│   └── ESP32_OPTIMIZATION_SUMMARY.md    # ESP32优化总结
├── project.config.json         # 项目配置文件
├── tsconfig.json              # TypeScript配置
├── .gitignore                 # Git忽略文件
├── LICENSE                    # MIT许可证
└── README.md                  # 项目说明文档
```

## 🚀 快速开始

### 环境要求

- **微信开发者工具** 1.06.2504030 或更高版本
- **Node.js** 16.0 或更高版本
- **ESP32开发板** (可选，用于硬件测试)
- **Arduino IDE** (可选，用于ESP32编程)

### 安装步骤

1. **克隆项目**

   ```bash
   git clone https://github.com/Lihanjie/HardMask-tennis-ball-machine.git
   cd HardMask-tennis-ball-machine
   ```

2. **导入微信开发者工具**

   - 打开微信开发者工具
   - 选择"导入项目"
   - 选择项目根目录
   - 填入AppID（测试可使用测试号）

3. **编译运行**

   - 点击"编译"按钮
   - 在模拟器中预览效果
   - 或扫码在真机上测试

### ESP32硬件配置

1. **硬件连接**

   ```cpp
   // 引脚定义
   #define SPEED_MOTOR_STEP_PIN    2   // 球速电机
   #define ANGLE_SERVO_PIN         4   // 水平角度舵机
   #define ELEVATION_SERVO_PIN     5   // 垂直角度舵机
   #define BALL_FEED_SERVO_PIN     6   // 送球机构
   #define STATUS_LED_PIN          8   // 状态指示LED
   ```

2. **烧录代码**

   - 使用Arduino IDE打开 `ESP32_TENNIS_MACHINE.ino`
   - 安装ESP32开发板支持
   - 选择正确的开发板和端口
   - 编译并上传代码

3. **蓝牙配置**

   - 设备名称：`ESP32_Tennis_Machine`
   - 服务UUID：`6E400001-B5A3-F393-E0A9-E50E24DCCA9E`
   - 特征值UUID：详见通信协议文档

## 📖 使用指南

### 基本操作流程

1. **设备连接**

   - 打开小程序，进入"设备管理"
   - 搜索并连接ESP32设备
   - 确认连接状态显示为"已连接"

2. **参数设置**

   - 进入"发球控制"页面
   - 调节球速、角度、频率参数
   - 实时预览参数效果

3. **开始发球**

   - 点击"开始发球"按钮
   - 监控发球状态和计数
   - 需要时可紧急停止

### 高级功能

- **训练模式** - 预设训练方案
- **参数保存** - 常用设置快速调用
- **数据统计** - 训练记录和分析
- **设备管理** - 多设备连接和管理

## 🎨 UI/UX设计

### 设计理念

- **简洁直观** - 减少认知负担，突出核心功能
- **触控友好** - 符合44px最小触控区域标准
- **视觉统一** - 建立一致的设计语言和组件系统
- **响应迅速** - 提供即时的视觉和触觉反馈

### 核心改进

- **现代化卡片设计** - 清晰的功能分组
- **大号控制按钮** - 120rpx高度，易于操作
- **实时参数显示** - 网格化参数展示
- **流畅动画效果** - 微交互和状态反馈

详细设计说明请参考：[UI/UX设计报告](docs/UI_UX_REDESIGN_REPORT.md)

## 🔧 开发指南

### 项目配置

```json
// project.config.json
{
  "appid": "your-app-id",
  "projectname": "HardMask-tennis-ball-machine",
  "compileType": "miniProgram",
  "setting": {
    "es6": true,
    "enhance": true,
    "showShadowRootInWxmlPanel": true
  }
}
```

### TypeScript配置

```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2017",
    "module": "CommonJS",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  }
}
```

### 代码规范

- 使用TypeScript进行类型安全开发
- 遵循ESLint代码规范
- 组件化开发，提高代码复用性
- 完善的错误处理和日志记录

## 📚 文档资源

- [ESP32通信协议](docs/ESP32_COMMUNICATION_PROTOCOL.md) - 详细的蓝牙通信协议
- [UI设计报告](docs/UI_UX_REDESIGN_REPORT.md) - 界面设计说明和改进点
- [ESP32优化总结](docs/ESP32_OPTIMIZATION_SUMMARY.md) - 硬件优化和性能调优

## 🤝 贡献指南

欢迎提交Issue和Pull Request来改进项目！

### 开发流程

1. Fork本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建Pull Request

### 代码贡献

- 遵循现有代码风格
- 添加适当的测试
- 更新相关文档
- 确保所有测试通过

## 📄 许可证

本项目采用MIT许可证 - 详见 [LICENSE](LICENSE) 文件

## 👨‍💻 作者

**Lihanjie**

- 邮箱: lihanjie666@icloud.com
- GitHub: [@Lihanjie](https://github.com/Lihanjie)

## 🙏 致谢

感谢所有为这个项目做出贡献的开发者和用户！

## 📞 支持

如果您在使用过程中遇到问题，请：

1. 查看[文档资源](#-文档资源)
2. 搜索现有的[Issues](https://github.com/Lihanjie/HardMask-tennis-ball-machine/issues)
3. 创建新的Issue描述问题
4. 发送邮件至：lihanjie666@icloud.com

---

⭐ 如果这个项目对您有帮助，请给个Star支持一下！
