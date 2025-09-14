/**
 * 网球发球机控制命令工具类
 * 定义标准的网球发球机控制命令和参数
 */

export interface TennisControlParams {
  speed: number;        // 球速 (1-10级)
  frequency: number;    // 发球频率 (秒/球)
  direction: number;    // 方向角度 (-90 到 90度)
  elevation: number;    // 仰角 (0-45度)
  spin: SpinType;       // 旋转类型
  mode: MachineMode;    // 发球模式
}

export enum SpinType {
  NONE = 0,      // 无旋转
  TOPSPIN = 1,   // 上旋
  BACKSPIN = 2,  // 下旋
  SIDESPIN = 3   // 侧旋
}

export enum MachineMode {
  MANUAL = 0,     // 手动模式
  AUTO = 1,       // 自动模式
  RANDOM = 2,     // 随机模式
  DRILL = 3       // 训练模式
}

export interface DrillPattern {
  id: string;
  name: string;
  description: string;
  sequence: TennisControlParams[];
  repeatCount: number;
}

export class TennisCommandUtils {
  
  /**
   * 创建启动命令
   */
  static createStartCommand(): any {
    return {
      type: 'start',
      timestamp: Date.now()
    };
  }

  /**
   * 创建停止命令
   */
  static createStopCommand(): any {
    return {
      type: 'stop',
      timestamp: Date.now()
    };
  }

  /**
   * 创建速度调节命令
   */
  static createSpeedCommand(speed: number): any {
    const clampedSpeed = Math.max(1, Math.min(10, speed));
    return {
      type: 'speed',
      value: clampedSpeed,
      timestamp: Date.now()
    };
  }

  /**
   * 创建频率调节命令
   */
  static createFrequencyCommand(frequency: number): any {
    const clampedFreq = Math.max(0.5, Math.min(10, frequency));
    return {
      type: 'frequency',
      value: clampedFreq,
      timestamp: Date.now()
    };
  }

  /**
   * 创建方向调节命令
   */
  static createDirectionCommand(direction: number): any {
    const clampedDir = Math.max(-90, Math.min(90, direction));
    return {
      type: 'direction',
      value: clampedDir,
      timestamp: Date.now()
    };
  }

  /**
   * 创建仰角调节命令
   */
  static createElevationCommand(elevation: number): any {
    const clampedElev = Math.max(0, Math.min(45, elevation));
    return {
      type: 'elevation',
      value: clampedElev,
      timestamp: Date.now()
    };
  }

  /**
   * 创建旋转类型命令
   */
  static createSpinCommand(spin: SpinType): any {
    return {
      type: 'spin',
      value: spin,
      timestamp: Date.now()
    };
  }

  /**
   * 创建模式切换命令
   */
  static createModeCommand(mode: MachineMode): any {
    return {
      type: 'mode',
      value: mode,
      timestamp: Date.now()
    };
  }

  /**
   * 创建综合参数设置命令
   */
  static createSetParamsCommand(params: Partial<TennisControlParams>): any {
    return {
      type: 'setParams',
      params: {
        speed: params.speed ? Math.max(1, Math.min(10, params.speed)) : undefined,
        frequency: params.frequency ? Math.max(0.5, Math.min(10, params.frequency)) : undefined,
        direction: params.direction ? Math.max(-90, Math.min(90, params.direction)) : undefined,
        elevation: params.elevation ? Math.max(0, Math.min(45, params.elevation)) : undefined,
        spin: params.spin,
        mode: params.mode
      },
      timestamp: Date.now()
    };
  }

  /**
   * 验证参数范围
   */
  static validateParams(params: Partial<TennisControlParams>): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (params.speed !== undefined) {
      if (params.speed < 1 || params.speed > 10) {
        errors.push('球速必须在1-10级之间');
      }
    }

    if (params.frequency !== undefined) {
      if (params.frequency < 0.5 || params.frequency > 10) {
        errors.push('发球频率必须在0.5-10秒之间');
      }
    }

    if (params.direction !== undefined) {
      if (params.direction < -90 || params.direction > 90) {
        errors.push('方向角度必须在-90到90度之间');
      }
    }

    if (params.elevation !== undefined) {
      if (params.elevation < 0 || params.elevation > 45) {
        errors.push('仰角必须在0-45度之间');
      }
    }

    if (params.spin !== undefined) {
      if (!Object.values(SpinType).includes(params.spin)) {
        errors.push('无效的旋转类型');
      }
    }

    if (params.mode !== undefined) {
      if (!Object.values(MachineMode).includes(params.mode)) {
        errors.push('无效的发球模式');
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * 获取默认参数
   */
  static getDefaultParams(): TennisControlParams {
    return {
      speed: 5,
      frequency: 3,
      direction: 0,
      elevation: 15,
      spin: SpinType.NONE,
      mode: MachineMode.MANUAL
    };
  }

  /**
   * 获取预设训练模式
   */
  static getPresetDrills(): DrillPattern[] {
    return [
      {
        id: 'basic-forehand',
        name: '正手基础训练',
        description: '固定位置正手击球练习',
        sequence: [
          {
            speed: 4,
            frequency: 4,
            direction: -30,
            elevation: 10,
            spin: SpinType.TOPSPIN,
            mode: MachineMode.AUTO
          }
        ],
        repeatCount: 20
      },
      {
        id: 'basic-backhand',
        name: '反手基础训练',
        description: '固定位置反手击球练习',
        sequence: [
          {
            speed: 4,
            frequency: 4,
            direction: 30,
            elevation: 10,
            spin: SpinType.TOPSPIN,
            mode: MachineMode.AUTO
          }
        ],
        repeatCount: 20
      },
      {
        id: 'cross-court',
        name: '对角线训练',
        description: '左右对角线交替发球',
        sequence: [
          {
            speed: 5,
            frequency: 3,
            direction: -45,
            elevation: 12,
            spin: SpinType.TOPSPIN,
            mode: MachineMode.AUTO
          },
          {
            speed: 5,
            frequency: 3,
            direction: 45,
            elevation: 12,
            spin: SpinType.TOPSPIN,
            mode: MachineMode.AUTO
          }
        ],
        repeatCount: 15
      },
      {
        id: 'random-practice',
        name: '随机练习',
        description: '随机位置和速度的综合训练',
        sequence: [
          {
            speed: 6,
            frequency: 2.5,
            direction: 0,
            elevation: 15,
            spin: SpinType.NONE,
            mode: MachineMode.RANDOM
          }
        ],
        repeatCount: 30
      },
      {
        id: 'serve-practice',
        name: '发球练习',
        description: '高速发球训练',
        sequence: [
          {
            speed: 8,
            frequency: 5,
            direction: 0,
            elevation: 25,
            spin: SpinType.NONE,
            mode: MachineMode.AUTO
          }
        ],
        repeatCount: 10
      }
    ];
  }

  /**
   * 格式化参数显示
   */
  static formatParamsForDisplay(params: TennisControlParams): any {
    return {
      '球速': `${params.speed}级`,
      '频率': `${params.frequency}秒/球`,
      '方向': `${params.direction}°`,
      '仰角': `${params.elevation}°`,
      '旋转': this.getSpinTypeName(params.spin),
      '模式': this.getModeName(params.mode)
    };
  }

  /**
   * 获取旋转类型名称
   */
  static getSpinTypeName(spin: SpinType): string {
    switch (spin) {
      case SpinType.NONE: return '无旋转';
      case SpinType.TOPSPIN: return '上旋';
      case SpinType.BACKSPIN: return '下旋';
      case SpinType.SIDESPIN: return '侧旋';
      default: return '未知';
    }
  }

  /**
   * 获取模式名称
   */
  static getModeName(mode: MachineMode): string {
    switch (mode) {
      case MachineMode.MANUAL: return '手动模式';
      case MachineMode.AUTO: return '自动模式';
      case MachineMode.RANDOM: return '随机模式';
      case MachineMode.DRILL: return '训练模式';
      default: return '未知';
    }
  }

  /**
   * 解析接收到的数据
   */
  static parseReceivedData(data: ArrayBuffer): any {
    try {
      const decoder = new TextDecoder();
      const text = decoder.decode(data);
      
      // 尝试解析JSON格式的响应
      if (text.startsWith('{')) {
        return JSON.parse(text);
      }
      
      // 解析简单的键值对格式
      const lines = text.trim().split('\n');
      const result: any = {};
      
      lines.forEach(line => {
        const [key, value] = line.split(':');
        if (key && value) {
          result[key.trim()] = value.trim();
        }
      });
      
      return result;
    } catch (error) {
      console.error('解析接收数据失败:', error);
      return { raw: data };
    }
  }

  /**
   * 创建心跳命令
   */
  static createHeartbeatCommand(): any {
    return {
      type: 'heartbeat',
      timestamp: Date.now()
    };
  }

  /**
   * 创建状态查询命令
   */
  static createStatusCommand(): any {
    return {
      type: 'status',
      timestamp: Date.now()
    };
  }

  /**
   * 创建复位命令
   */
  static createResetCommand(): any {
    return {
      type: 'reset',
      timestamp: Date.now()
    };
  }
}
