# GitHub部署脚本 - HardMask Tennis Ball Machine Controller
# 作者: Lihanjie (lihanjie666@icloud.com)
# 日期: 2024-09-14

Write-Host "🎾 开始部署 HardMask Tennis Ball Machine Controller 到 GitHub..." -ForegroundColor Green

# 检查Git是否已安装
try {
    git --version | Out-Null
    Write-Host "✅ Git 已安装" -ForegroundColor Green
} catch {
    Write-Host "❌ 错误: 请先安装 Git" -ForegroundColor Red
    exit 1
}

# 检查GitHub CLI是否已安装（可选）
try {
    gh --version | Out-Null
    $ghInstalled = $true
    Write-Host "✅ GitHub CLI 已安装" -ForegroundColor Green
} catch {
    $ghInstalled = $false
    Write-Host "⚠️  GitHub CLI 未安装，将使用手动方式创建仓库" -ForegroundColor Yellow
}

# 初始化Git仓库
Write-Host "📦 初始化Git仓库..." -ForegroundColor Cyan
if (Test-Path ".git") {
    Write-Host "Git仓库已存在，跳过初始化" -ForegroundColor Yellow
} else {
    git init
    Write-Host "✅ Git仓库初始化完成" -ForegroundColor Green
}

# 配置Git用户信息
Write-Host "👤 配置Git用户信息..." -ForegroundColor Cyan
git config user.name "Lihanjie"
git config user.email "lihanjie666@icloud.com"
Write-Host "✅ Git用户信息配置完成" -ForegroundColor Green

# 添加所有文件到Git
Write-Host "📁 添加文件到Git..." -ForegroundColor Cyan
git add .
Write-Host "✅ 文件添加完成" -ForegroundColor Green

# 创建初始提交
Write-Host "💾 创建初始提交..." -ForegroundColor Cyan
git commit -m "🎾 Initial commit: HardMask Tennis Ball Machine Controller

✨ Features:
- 微信小程序网球发球机控制系统
- ESP32蓝牙通信支持
- 现代化UI/UX设计
- TypeScript类型安全开发
- 完整的文档和示例代码

🏗️ Architecture:
- 前端: 微信小程序 + TypeScript
- 硬件: ESP32 + BLE通信
- 设计: 现代化卡片式界面

👨‍💻 Author: Lihanjie <lihanjie666@icloud.com>"

Write-Host "✅ 初始提交完成" -ForegroundColor Green

# 创建GitHub仓库
$repoName = "HardMask-tennis-ball-machine"
$repoUrl = "https://github.com/Lihanjie/$repoName.git"

if ($ghInstalled) {
    Write-Host "🚀 使用GitHub CLI创建仓库..." -ForegroundColor Cyan
    try {
        gh repo create $repoName --public --description "🎾 基于微信小程序的专业网球发球机控制系统，支持ESP32蓝牙通信和现代化UI设计" --homepage "https://github.com/Lihanjie/$repoName"
        Write-Host "✅ GitHub仓库创建成功" -ForegroundColor Green
        
        # 添加远程仓库
        git remote add origin $repoUrl
        Write-Host "✅ 远程仓库添加成功" -ForegroundColor Green
        
        # 推送到GitHub
        Write-Host "📤 推送代码到GitHub..." -ForegroundColor Cyan
        git branch -M main
        git push -u origin main
        Write-Host "✅ 代码推送成功" -ForegroundColor Green
        
    } catch {
        Write-Host "❌ GitHub CLI创建仓库失败: $($_.Exception.Message)" -ForegroundColor Red
        $ghInstalled = $false
    }
}

if (-not $ghInstalled) {
    Write-Host "📋 手动创建GitHub仓库步骤:" -ForegroundColor Yellow
    Write-Host "1. 访问 https://github.com/new" -ForegroundColor White
    Write-Host "2. 仓库名称: $repoName" -ForegroundColor White
    Write-Host "3. 描述: 🎾 基于微信小程序的专业网球发球机控制系统，支持ESP32蓝牙通信和现代化UI设计" -ForegroundColor White
    Write-Host "4. 选择 Public" -ForegroundColor White
    Write-Host "5. 不要初始化 README, .gitignore 或 LICENSE (我们已经有了)" -ForegroundColor White
    Write-Host "6. 点击 'Create repository'" -ForegroundColor White
    Write-Host ""
    
    # 等待用户确认
    Read-Host "请按照上述步骤创建GitHub仓库，完成后按Enter继续..."
    
    # 添加远程仓库
    Write-Host "🔗 添加远程仓库..." -ForegroundColor Cyan
    try {
        git remote add origin $repoUrl
        Write-Host "✅ 远程仓库添加成功" -ForegroundColor Green
    } catch {
        Write-Host "⚠️  远程仓库可能已存在，继续..." -ForegroundColor Yellow
    }
    
    # 推送到GitHub
    Write-Host "📤 推送代码到GitHub..." -ForegroundColor Cyan
    git branch -M main
    git push -u origin main
    Write-Host "✅ 代码推送成功" -ForegroundColor Green
}

# 创建版本标签
Write-Host "🏷️  创建版本标签..." -ForegroundColor Cyan
git tag -a v1.0.0 -m "🎾 Release v1.0.0: HardMask Tennis Ball Machine Controller

🚀 首个正式版本发布

✨ 主要特性:
- 完整的微信小程序网球发球机控制系统
- ESP32蓝牙通信优化
- 现代化UI/UX重新设计
- TypeScript类型安全开发
- 完善的文档和示例代码

🎯 核心功能:
- 球速控制 (10-100 km/h)
- 角度控制 (水平±45°, 垂直0-45°)
- 频率控制 (1-10秒间隔)
- 实时可视化显示
- 设备管理和连接

🏗️ 技术栈:
- 前端: 微信小程序 + TypeScript + WXSS
- 硬件: ESP32 + BLE通信协议
- 设计: 现代化卡片式界面设计

👨‍💻 作者: Lihanjie <lihanjie666@icloud.com>"

git push origin v1.0.0
Write-Host "✅ 版本标签创建并推送成功" -ForegroundColor Green

# 显示部署结果
Write-Host ""
Write-Host "🎉 部署完成!" -ForegroundColor Green
Write-Host "📍 仓库地址: https://github.com/Lihanjie/$repoName" -ForegroundColor Cyan
Write-Host "🏷️  版本标签: v1.0.0" -ForegroundColor Cyan
Write-Host "📚 文档地址: https://github.com/Lihanjie/$repoName/tree/main/docs" -ForegroundColor Cyan
Write-Host ""
Write-Host "🔗 快速链接:" -ForegroundColor Yellow
Write-Host "- 仓库主页: https://github.com/Lihanjie/$repoName" -ForegroundColor White
Write-Host "- 发布页面: https://github.com/Lihanjie/$repoName/releases" -ForegroundColor White
Write-Host "- 问题反馈: https://github.com/Lihanjie/$repoName/issues" -ForegroundColor White
Write-Host "- 贡献指南: https://github.com/Lihanjie/$repoName#-贡献指南" -ForegroundColor White
Write-Host ""
Write-Host "📧 联系方式: lihanjie666@icloud.com" -ForegroundColor Magenta
Write-Host ""
Write-Host "⭐ 如果这个项目对您有帮助，请给个Star支持一下！" -ForegroundColor Green
