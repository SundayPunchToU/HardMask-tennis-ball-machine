# 🚀 GitHub部署指南

## 📋 部署前准备

### 必需工具
- **Git** - 版本控制工具
- **GitHub账户** - 用于托管代码
- **PowerShell** (Windows) 或 **Terminal** (macOS/Linux)

### 可选工具
- **GitHub CLI** - 简化GitHub操作 (推荐)

## 🎯 自动部署 (推荐)

### 使用PowerShell脚本 (Windows)

1. **打开PowerShell**
   ```powershell
   # 以管理员身份运行PowerShell
   # 导航到项目目录
   cd f:\Tennis_SPP
   ```

2. **执行部署脚本**
   ```powershell
   # 允许脚本执行
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   
   # 运行部署脚本
   .\deploy-to-github.ps1
   ```

3. **按照提示操作**
   - 脚本会自动初始化Git仓库
   - 配置作者信息 (Lihanjie <lihanjie666@icloud.com>)
   - 创建初始提交
   - 如果安装了GitHub CLI，会自动创建仓库
   - 推送代码到GitHub

## 🔧 手动部署

### 步骤1: 初始化Git仓库

```bash
# 初始化Git仓库
git init

# 配置用户信息
git config user.name "Lihanjie"
git config user.email "lihanjie666@icloud.com"
```

### 步骤2: 添加文件并提交

```bash
# 添加所有文件
git add .

# 创建初始提交
git commit -m "🎾 Initial commit: HardMask Tennis Ball Machine Controller

✨ Features:
- 微信小程序网球发球机控制系统
- ESP32蓝牙通信支持
- 现代化UI/UX设计
- TypeScript类型安全开发
- 完整的文档和示例代码

👨‍💻 Author: Lihanjie <lihanjie666@icloud.com>"
```

### 步骤3: 创建GitHub仓库

1. **访问GitHub**
   - 打开 https://github.com/new
   - 登录您的GitHub账户

2. **创建仓库**
   - 仓库名称: `HardMask-tennis-ball-machine`
   - 描述: `🎾 基于微信小程序的专业网球发球机控制系统，支持ESP32蓝牙通信和现代化UI设计`
   - 选择 **Public** (公开仓库)
   - **不要**勾选初始化README、.gitignore或LICENSE (我们已经有了)
   - 点击 **Create repository**

### 步骤4: 推送代码

```bash
# 添加远程仓库
git remote add origin https://github.com/Lihanjie/HardMask-tennis-ball-machine.git

# 设置主分支
git branch -M main

# 推送代码
git push -u origin main
```

### 步骤5: 创建版本标签

```bash
# 创建版本标签
git tag -a v1.0.0 -m "🎾 Release v1.0.0: HardMask Tennis Ball Machine Controller

🚀 首个正式版本发布

✨ 主要特性:
- 完整的微信小程序网球发球机控制系统
- ESP32蓝牙通信优化
- 现代化UI/UX重新设计
- TypeScript类型安全开发

👨‍💻 作者: Lihanjie <lihanjie666@icloud.com>"

# 推送标签
git push origin v1.0.0
```

## 📁 项目文件结构检查

部署前请确认以下文件存在：

```
HardMask-tennis-ball-machine/
├── miniprogram/                 # ✅ 小程序源码
├── docs/                        # ✅ 文档目录
│   ├── ESP32_COMMUNICATION_PROTOCOL.md
│   ├── UI_UX_REDESIGN_REPORT.md
│   ├── ESP32_OPTIMIZATION_SUMMARY.md
│   └── ESP32_TENNIS_MACHINE.ino
├── project.config.json          # ✅ 项目配置
├── tsconfig.json               # ✅ TypeScript配置
├── README.md                   # ✅ 项目说明
├── LICENSE                     # ✅ MIT许可证
├── .gitignore                  # ✅ Git忽略文件
└── deploy-to-github.ps1        # ✅ 部署脚本
```

## 🔍 部署验证

部署完成后，请验证以下内容：

### GitHub仓库检查
- [ ] 仓库名称: `HardMask-tennis-ball-machine`
- [ ] 仓库描述正确显示
- [ ] 所有文件已上传
- [ ] README.md正确显示
- [ ] 版本标签 v1.0.0 已创建

### 文档链接检查
- [ ] [ESP32通信协议](docs/ESP32_COMMUNICATION_PROTOCOL.md) 可访问
- [ ] [UI设计报告](docs/UI_UX_REDESIGN_REPORT.md) 可访问
- [ ] [ESP32优化总结](docs/ESP32_OPTIMIZATION_SUMMARY.md) 可访问

### 功能验证
- [ ] 仓库可以被克隆
- [ ] 微信开发者工具可以正常导入项目
- [ ] 项目可以正常编译

## 🎉 部署完成

部署成功后，您的项目将在以下地址可用：

- **仓库主页**: https://github.com/Lihanjie/HardMask-tennis-ball-machine
- **发布页面**: https://github.com/Lihanjie/HardMask-tennis-ball-machine/releases
- **文档目录**: https://github.com/Lihanjie/HardMask-tennis-ball-machine/tree/main/docs

## 📞 支持

如果在部署过程中遇到问题：

1. 检查Git和GitHub CLI是否正确安装
2. 确认网络连接正常
3. 验证GitHub账户权限
4. 查看错误日志信息
5. 联系作者: lihanjie666@icloud.com

## 🔄 后续维护

### 更新代码
```bash
# 拉取最新代码
git pull origin main

# 添加更改
git add .
git commit -m "描述更改内容"

# 推送更改
git push origin main
```

### 创建新版本
```bash
# 创建新标签
git tag -a v1.1.0 -m "版本更新说明"
git push origin v1.1.0
```

---

**作者**: Lihanjie (lihanjie666@icloud.com)  
**项目**: HardMask Tennis Ball Machine Controller  
**许可证**: MIT License
