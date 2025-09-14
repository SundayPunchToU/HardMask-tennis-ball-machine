/**
 * 错误处理和用户反馈工具类
 * 统一处理应用中的各种错误情况和用户反馈
 */

export enum ErrorType {
  BLUETOOTH_NOT_AVAILABLE = 'BLUETOOTH_NOT_AVAILABLE',
  BLUETOOTH_PERMISSION_DENIED = 'BLUETOOTH_PERMISSION_DENIED',
  BLUETOOTH_ADAPTER_INIT_FAILED = 'BLUETOOTH_ADAPTER_INIT_FAILED',
  DEVICE_SCAN_FAILED = 'DEVICE_SCAN_FAILED',
  DEVICE_CONNECTION_FAILED = 'DEVICE_CONNECTION_FAILED',
  DEVICE_DISCONNECTED = 'DEVICE_DISCONNECTED',
  COMMAND_SEND_FAILED = 'COMMAND_SEND_FAILED',
  DATA_PARSE_ERROR = 'DATA_PARSE_ERROR',
  STORAGE_ERROR = 'STORAGE_ERROR',
  NETWORK_ERROR = 'NETWORK_ERROR',
  UNKNOWN_ERROR = 'UNKNOWN_ERROR'
}

export interface ErrorInfo {
  type: ErrorType;
  message: string;
  details?: any;
  timestamp: number;
  userAction?: string;
}

export interface FeedbackOptions {
  title?: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  duration?: number;
  showModal?: boolean;
  vibrate?: boolean;
  sound?: boolean;
}

export class ErrorHandler {
  private static errorLog: ErrorInfo[] = [];
  private static maxLogSize = 100;

  /**
   * 处理蓝牙相关错误
   */
  static handleBluetoothError(error: any, context?: string): void {
    let errorType: ErrorType;
    let message: string;
    let userAction: string;

    // 根据微信小程序蓝牙错误码进行分类
    switch (error.errCode) {
      case 10000:
        errorType = ErrorType.BLUETOOTH_NOT_AVAILABLE;
        message = '设备蓝牙功能未开启';
        userAction = '请在设备设置中开启蓝牙功能';
        break;
      case 10001:
        errorType = ErrorType.BLUETOOTH_ADAPTER_INIT_FAILED;
        message = '蓝牙适配器不可用';
        userAction = '请检查设备蓝牙功能是否正常';
        break;
      case 10002:
        errorType = ErrorType.DEVICE_SCAN_FAILED;
        message = '没有找到指定设备';
        userAction = '请确保设备已开启并处于可发现状态';
        break;
      case 10003:
        errorType = ErrorType.DEVICE_CONNECTION_FAILED;
        message = '连接失败';
        userAction = '请重试连接或检查设备状态';
        break;
      case 10004:
        errorType = ErrorType.DEVICE_DISCONNECTED;
        message = '设备连接已断开';
        userAction = '请重新连接设备';
        break;
      case 10005:
        errorType = ErrorType.COMMAND_SEND_FAILED;
        message = '特征值写入失败';
        userAction = '请检查设备连接状态';
        break;
      case 10006:
        errorType = ErrorType.DEVICE_CONNECTION_FAILED;
        message = '当前连接已断开';
        userAction = '请重新连接设备';
        break;
      case 10007:
        errorType = ErrorType.BLUETOOTH_PERMISSION_DENIED;
        message = '蓝牙权限未授权';
        userAction = '请在小程序设置中授权蓝牙权限';
        break;
      case 10008:
        errorType = ErrorType.DEVICE_SCAN_FAILED;
        message = '系统上报异常';
        userAction = '请重启应用或设备后重试';
        break;
      case 10009:
        errorType = ErrorType.BLUETOOTH_ADAPTER_INIT_FAILED;
        message = '系统版本低于4.3不支持BLE';
        userAction = '请升级设备系统版本';
        break;
      default:
        errorType = ErrorType.UNKNOWN_ERROR;
        message = error.errMsg || '未知蓝牙错误';
        userAction = '请重试或联系技术支持';
    }

    this.logError({
      type: errorType,
      message: `${context ? context + ': ' : ''}${message}`,
      details: error,
      timestamp: Date.now(),
      userAction
    });

    this.showUserFeedback({
      message: `${message}\n${userAction}`,
      type: 'error',
      showModal: true,
      vibrate: true
    });
  }

  /**
   * 处理存储错误
   */
  static handleStorageError(error: any, operation: string): void {
    const errorInfo: ErrorInfo = {
      type: ErrorType.STORAGE_ERROR,
      message: `存储操作失败: ${operation}`,
      details: error,
      timestamp: Date.now(),
      userAction: '请检查存储空间或重启应用'
    };

    this.logError(errorInfo);

    this.showUserFeedback({
      message: `${errorInfo.message}\n${errorInfo.userAction}`,
      type: 'error',
      duration: 3000
    });
  }

  /**
   * 处理数据解析错误
   */
  static handleDataParseError(data: any, context?: string): void {
    const errorInfo: ErrorInfo = {
      type: ErrorType.DATA_PARSE_ERROR,
      message: `数据解析失败${context ? ': ' + context : ''}`,
      details: { data, context },
      timestamp: Date.now(),
      userAction: '请检查设备通信协议或联系技术支持'
    };

    this.logError(errorInfo);

    this.showUserFeedback({
      message: '设备数据格式异常，请检查设备状态',
      type: 'warning',
      duration: 2000
    });
  }

  /**
   * 处理网络错误
   */
  static handleNetworkError(error: any, context?: string): void {
    const errorInfo: ErrorInfo = {
      type: ErrorType.NETWORK_ERROR,
      message: `网络请求失败${context ? ': ' + context : ''}`,
      details: error,
      timestamp: Date.now(),
      userAction: '请检查网络连接'
    };

    this.logError(errorInfo);

    this.showUserFeedback({
      message: '网络连接异常，请检查网络设置',
      type: 'error',
      duration: 2000
    });
  }

  /**
   * 处理通用错误
   */
  static handleGenericError(error: any, context?: string): void {
    const errorInfo: ErrorInfo = {
      type: ErrorType.UNKNOWN_ERROR,
      message: `${context || '操作失败'}: ${error.message || error.errMsg || '未知错误'}`,
      details: error,
      timestamp: Date.now(),
      userAction: '请重试或联系技术支持'
    };

    this.logError(errorInfo);

    this.showUserFeedback({
      message: errorInfo.message,
      type: 'error',
      duration: 2000
    });
  }

  /**
   * 记录错误日志
   */
  static logError(errorInfo: ErrorInfo): void {
    console.error('Error logged:', errorInfo);
    
    this.errorLog.unshift(errorInfo);
    
    // 限制日志大小
    if (this.errorLog.length > this.maxLogSize) {
      this.errorLog = this.errorLog.slice(0, this.maxLogSize);
    }

    // 可以在这里添加上报错误到服务器的逻辑
    this.reportErrorToServer(errorInfo);
  }

  /**
   * 显示用户反馈
   */
  static showUserFeedback(options: FeedbackOptions): void {
    const {
      title = '提示',
      message,
      type,
      duration = 2000,
      showModal = false,
      vibrate = false,
      sound = false
    } = options;

    // 震动反馈
    if (vibrate && type === 'error') {
      wx.vibrateShort({
        type: 'heavy'
      });
    } else if (vibrate && type === 'success') {
      wx.vibrateShort({
        type: 'light'
      });
    }

    // 显示反馈
    if (showModal) {
      wx.showModal({
        title,
        content: message,
        showCancel: false,
        confirmText: '确定'
      });
    } else {
      let icon: 'success' | 'error' | 'none' = 'none';
      if (type === 'success') {
        icon = 'success';
      } else if (type === 'error') {
        icon = 'error';
      }

      wx.showToast({
        title: message,
        icon,
        duration,
        mask: false
      });
    }
  }

  /**
   * 显示成功反馈
   */
  static showSuccess(message: string, options?: Partial<FeedbackOptions>): void {
    this.showUserFeedback({
      message,
      type: 'success',
      vibrate: true,
      ...options
    });
  }

  /**
   * 显示错误反馈
   */
  static showError(message: string, options?: Partial<FeedbackOptions>): void {
    this.showUserFeedback({
      message,
      type: 'error',
      vibrate: true,
      duration: 3000,
      ...options
    });
  }

  /**
   * 显示警告反馈
   */
  static showWarning(message: string, options?: Partial<FeedbackOptions>): void {
    this.showUserFeedback({
      message,
      type: 'warning',
      duration: 2500,
      ...options
    });
  }

  /**
   * 显示信息反馈
   */
  static showInfo(message: string, options?: Partial<FeedbackOptions>): void {
    this.showUserFeedback({
      message,
      type: 'info',
      duration: 2000,
      ...options
    });
  }

  /**
   * 获取错误日志
   */
  static getErrorLog(): ErrorInfo[] {
    return [...this.errorLog];
  }

  /**
   * 清空错误日志
   */
  static clearErrorLog(): void {
    this.errorLog = [];
  }

  /**
   * 获取错误统计
   */
  static getErrorStats(): { [key in ErrorType]?: number } {
    const stats: { [key in ErrorType]?: number } = {};
    
    this.errorLog.forEach(error => {
      stats[error.type] = (stats[error.type] || 0) + 1;
    });

    return stats;
  }

  /**
   * 上报错误到服务器（可选实现）
   */
  private static reportErrorToServer(errorInfo: ErrorInfo): void {
    // 这里可以实现错误上报逻辑
    // 例如发送到服务器进行统计分析
    console.log('Error reported:', errorInfo);
  }

  /**
   * 检查权限并处理权限错误
   */
  static async checkAndRequestPermission(scope: string, permissionName: string): Promise<boolean> {
    try {
      const settings = await this.getSetting();
      const permission = settings.authSetting[scope];

      if (permission === false) {
        // 权限被拒绝，引导用户去设置
        this.showPermissionGuide(permissionName);
        return false;
      } else if (permission === undefined) {
        // 未授权，请求权限
        try {
          await this.authorize(scope);
          return true;
        } catch (error) {
          this.showPermissionGuide(permissionName);
          return false;
        }
      } else {
        // 已授权
        return true;
      }
    } catch (error) {
      this.handleGenericError(error, '权限检查失败');
      return false;
    }
  }

  /**
   * 显示权限引导
   */
  private static showPermissionGuide(permissionName: string): void {
    wx.showModal({
      title: '需要权限',
      content: `应用需要${permissionName}权限才能正常工作，请在设置中开启相关权限`,
      confirmText: '去设置',
      cancelText: '取消',
      success: (result) => {
        if (result.confirm) {
          wx.openSetting();
        }
      }
    });
  }

  /**
   * 获取设置信息
   */
  private static getSetting(): Promise<any> {
    return new Promise((resolve, reject) => {
      wx.getSetting({
        success: resolve,
        fail: reject
      });
    });
  }

  /**
   * 请求授权
   */
  private static authorize(scope: string): Promise<void> {
    return new Promise((resolve, reject) => {
      wx.authorize({
        scope,
        success: resolve,
        fail: reject
      });
    });
  }

  /**
   * 格式化错误信息用于显示
   */
  static formatErrorForDisplay(errorInfo: ErrorInfo): string {
    const date = new Date(errorInfo.timestamp);
    const timeStr = `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
    
    return `[${timeStr}] ${errorInfo.message}${errorInfo.userAction ? '\n建议: ' + errorInfo.userAction : ''}`;
  }

  /**
   * 导出错误日志
   */
  static exportErrorLog(): string {
    const logs = this.errorLog.map(error => ({
      时间: new Date(error.timestamp).toLocaleString(),
      类型: error.type,
      消息: error.message,
      用户操作建议: error.userAction,
      详细信息: error.details
    }));

    return JSON.stringify(logs, null, 2);
  }
}
