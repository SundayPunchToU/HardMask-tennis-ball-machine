/**
 * 数据存储管理器
 * 负责用户设置、设备历史、配置参数等数据的本地存储
 */

import { TennisControlParams, DrillPattern } from './tennis-commands';

export interface DeviceInfo {
  deviceId: string;
  name: string;
  lastConnected: number;
  connectionCount: number;
  isFavorite: boolean;
}

export interface UserSettings {
  autoConnect: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  theme: 'light' | 'dark' | 'auto';
  language: 'zh' | 'en';
  defaultParams: TennisControlParams;
}

export interface SessionRecord {
  id: string;
  deviceId: string;
  deviceName: string;
  startTime: number;
  endTime: number;
  duration: number;
  ballCount: number;
  params: TennisControlParams;
  drillPattern?: string;
}

export class StorageManager {
  private static readonly KEYS = {
    DEVICE_HISTORY: 'tennis_device_history',
    USER_SETTINGS: 'tennis_user_settings',
    CUSTOM_DRILLS: 'tennis_custom_drills',
    SESSION_RECORDS: 'tennis_session_records',
    LAST_PARAMS: 'tennis_last_params',
    APP_VERSION: 'tennis_app_version'
  };

  /**
   * 保存设备连接历史
   */
  static async saveDeviceHistory(devices: DeviceInfo[]): Promise<boolean> {
    try {
      wx.setStorageSync(this.KEYS.DEVICE_HISTORY, devices);
      console.log('设备历史保存成功');
      return true;
    } catch (error) {
      console.error('设备历史保存失败:', error);
      return false;
    }
  }

  /**
   * 获取设备连接历史
   */
  static getDeviceHistory(): DeviceInfo[] {
    try {
      const devices = wx.getStorageSync(this.KEYS.DEVICE_HISTORY);
      return Array.isArray(devices) ? devices : [];
    } catch (error) {
      console.error('获取设备历史失败:', error);
      return [];
    }
  }

  /**
   * 添加或更新设备信息
   */
  static async addOrUpdateDevice(deviceInfo: Omit<DeviceInfo, 'lastConnected' | 'connectionCount'>): Promise<boolean> {
    try {
      const devices = this.getDeviceHistory();
      const existingIndex = devices.findIndex(d => d.deviceId === deviceInfo.deviceId);
      
      if (existingIndex >= 0) {
        // 更新现有设备
        devices[existingIndex] = {
          ...devices[existingIndex],
          ...deviceInfo,
          lastConnected: Date.now(),
          connectionCount: devices[existingIndex].connectionCount + 1
        };
      } else {
        // 添加新设备
        devices.unshift({
          ...deviceInfo,
          lastConnected: Date.now(),
          connectionCount: 1
        });
      }

      // 限制历史记录数量
      if (devices.length > 20) {
        devices.splice(20);
      }

      return await this.saveDeviceHistory(devices);
    } catch (error) {
      console.error('添加设备信息失败:', error);
      return false;
    }
  }

  /**
   * 设置设备为收藏
   */
  static async toggleDeviceFavorite(deviceId: string): Promise<boolean> {
    try {
      const devices = this.getDeviceHistory();
      const deviceIndex = devices.findIndex(d => d.deviceId === deviceId);
      
      if (deviceIndex >= 0) {
        devices[deviceIndex].isFavorite = !devices[deviceIndex].isFavorite;
        return await this.saveDeviceHistory(devices);
      }
      
      return false;
    } catch (error) {
      console.error('切换设备收藏状态失败:', error);
      return false;
    }
  }

  /**
   * 删除设备历史记录
   */
  static async removeDevice(deviceId: string): Promise<boolean> {
    try {
      const devices = this.getDeviceHistory();
      const filteredDevices = devices.filter(d => d.deviceId !== deviceId);
      return await this.saveDeviceHistory(filteredDevices);
    } catch (error) {
      console.error('删除设备失败:', error);
      return false;
    }
  }

  /**
   * 保存用户设置
   */
  static async saveUserSettings(settings: UserSettings): Promise<boolean> {
    try {
      wx.setStorageSync(this.KEYS.USER_SETTINGS, settings);
      console.log('用户设置保存成功');
      return true;
    } catch (error) {
      console.error('用户设置保存失败:', error);
      return false;
    }
  }

  /**
   * 获取用户设置
   */
  static getUserSettings(): UserSettings {
    try {
      const settings = wx.getStorageSync(this.KEYS.USER_SETTINGS);
      return settings || this.getDefaultUserSettings();
    } catch (error) {
      console.error('获取用户设置失败:', error);
      return this.getDefaultUserSettings();
    }
  }

  /**
   * 获取默认用户设置
   */
  static getDefaultUserSettings(): UserSettings {
    return {
      autoConnect: true,
      soundEnabled: true,
      vibrationEnabled: true,
      theme: 'auto',
      language: 'zh',
      defaultParams: {
        speed: 5,
        frequency: 3,
        direction: 0,
        elevation: 15,
        spin: 0,
        mode: 0
      }
    };
  }

  /**
   * 更新用户设置的某个字段
   */
  static async updateUserSetting<K extends keyof UserSettings>(
    key: K, 
    value: UserSettings[K]
  ): Promise<boolean> {
    try {
      const settings = this.getUserSettings();
      settings[key] = value;
      return await this.saveUserSettings(settings);
    } catch (error) {
      console.error('更新用户设置失败:', error);
      return false;
    }
  }

  /**
   * 保存自定义训练模式
   */
  static async saveCustomDrills(drills: DrillPattern[]): Promise<boolean> {
    try {
      wx.setStorageSync(this.KEYS.CUSTOM_DRILLS, drills);
      console.log('自定义训练模式保存成功');
      return true;
    } catch (error) {
      console.error('自定义训练模式保存失败:', error);
      return false;
    }
  }

  /**
   * 获取自定义训练模式
   */
  static getCustomDrills(): DrillPattern[] {
    try {
      const drills = wx.getStorageSync(this.KEYS.CUSTOM_DRILLS);
      return Array.isArray(drills) ? drills : [];
    } catch (error) {
      console.error('获取自定义训练模式失败:', error);
      return [];
    }
  }

  /**
   * 添加自定义训练模式
   */
  static async addCustomDrill(drill: DrillPattern): Promise<boolean> {
    try {
      const drills = this.getCustomDrills();
      drills.push(drill);
      return await this.saveCustomDrills(drills);
    } catch (error) {
      console.error('添加自定义训练模式失败:', error);
      return false;
    }
  }

  /**
   * 删除自定义训练模式
   */
  static async removeCustomDrill(drillId: string): Promise<boolean> {
    try {
      const drills = this.getCustomDrills();
      const filteredDrills = drills.filter(d => d.id !== drillId);
      return await this.saveCustomDrills(filteredDrills);
    } catch (error) {
      console.error('删除自定义训练模式失败:', error);
      return false;
    }
  }

  /**
   * 保存训练记录
   */
  static async saveSessionRecord(record: SessionRecord): Promise<boolean> {
    try {
      const records = this.getSessionRecords();
      records.unshift(record);
      
      // 限制记录数量
      if (records.length > 100) {
        records.splice(100);
      }
      
      wx.setStorageSync(this.KEYS.SESSION_RECORDS, records);
      console.log('训练记录保存成功');
      return true;
    } catch (error) {
      console.error('训练记录保存失败:', error);
      return false;
    }
  }

  /**
   * 获取训练记录
   */
  static getSessionRecords(): SessionRecord[] {
    try {
      const records = wx.getStorageSync(this.KEYS.SESSION_RECORDS);
      return Array.isArray(records) ? records : [];
    } catch (error) {
      console.error('获取训练记录失败:', error);
      return [];
    }
  }

  /**
   * 获取最近的训练记录
   */
  static getRecentSessionRecords(limit: number = 10): SessionRecord[] {
    const records = this.getSessionRecords();
    return records.slice(0, limit);
  }

  /**
   * 删除训练记录
   */
  static async removeSessionRecord(recordId: string): Promise<boolean> {
    try {
      const records = this.getSessionRecords();
      const filteredRecords = records.filter(r => r.id !== recordId);
      wx.setStorageSync(this.KEYS.SESSION_RECORDS, filteredRecords);
      return true;
    } catch (error) {
      console.error('删除训练记录失败:', error);
      return false;
    }
  }

  /**
   * 保存最后使用的参数
   */
  static async saveLastParams(params: TennisControlParams): Promise<boolean> {
    try {
      wx.setStorageSync(this.KEYS.LAST_PARAMS, params);
      return true;
    } catch (error) {
      console.error('保存最后参数失败:', error);
      return false;
    }
  }

  /**
   * 获取最后使用的参数
   */
  static getLastParams(): TennisControlParams | null {
    try {
      const params = wx.getStorageSync(this.KEYS.LAST_PARAMS);
      return params || null;
    } catch (error) {
      console.error('获取最后参数失败:', error);
      return null;
    }
  }

  /**
   * 清除所有数据
   */
  static async clearAllData(): Promise<boolean> {
    try {
      Object.values(this.KEYS).forEach(key => {
        wx.removeStorageSync(key);
      });
      console.log('所有数据清除成功');
      return true;
    } catch (error) {
      console.error('清除数据失败:', error);
      return false;
    }
  }

  /**
   * 获取存储使用情况
   */
  static getStorageInfo(): any {
    try {
      const info = wx.getStorageInfoSync();
      return {
        keys: info.keys,
        currentSize: info.currentSize,
        limitSize: info.limitSize,
        usage: ((info.currentSize / info.limitSize) * 100).toFixed(2) + '%'
      };
    } catch (error) {
      console.error('获取存储信息失败:', error);
      return null;
    }
  }

  /**
   * 导出数据
   */
  static exportData(): any {
    try {
      const data: any = {};
      Object.entries(this.KEYS).forEach(([name, key]) => {
        try {
          data[name] = wx.getStorageSync(key);
        } catch (error) {
          console.warn(`导出${name}失败:`, error);
        }
      });
      return data;
    } catch (error) {
      console.error('导出数据失败:', error);
      return null;
    }
  }

  /**
   * 导入数据
   */
  static async importData(data: any): Promise<boolean> {
    try {
      Object.entries(this.KEYS).forEach(([name, key]) => {
        if (data[name] !== undefined) {
          wx.setStorageSync(key, data[name]);
        }
      });
      console.log('数据导入成功');
      return true;
    } catch (error) {
      console.error('数据导入失败:', error);
      return false;
    }
  }

  /**
   * 生成唯一ID
   */
  static generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
}
