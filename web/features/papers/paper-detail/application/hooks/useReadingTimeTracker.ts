import { useEffect, useRef, useCallback } from 'react';
import { useMutation } from '@tanstack/react-query';
import { getHttpClient } from '@/api/httpClient';

interface UseReadingTimeTrackerOptions {
  paperId: string;
  paperType: 'public' | 'user';
  enabled?: boolean;
}

/**
 * 阅读时长追踪 Hook
 * 
 * 功能：
 * - 每隔59秒发送一次阅读时长更新请求
 * - 只在个人论文详情页且tab活跃时追踪
 * - 使用 Page Visibility API 检测tab是否活跃
 * - 组件卸载时自动清理定时器
 */
export const useReadingTimeTracker = ({
  paperId,
  paperType,
  enabled = true,
}: UseReadingTimeTrackerOptions) => {
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const isTrackingRef = useRef(false);
  const accumulatedSecondsRef = useRef(0);

  // 更新阅读时长的 mutation
  const updateReadingTimeMutation = useMutation({
    mutationFn: async (incrementSeconds: number) => {
      const httpClient = getHttpClient();
      const response = await httpClient.post(
        `/user-papers/${paperId}/reading-time`,
        { increment_seconds: incrementSeconds }
      );
      return response.data;
    },
    onSuccess: (data) => {
      accumulatedSecondsRef.current = 0; // 重置累计时间
    },
    onError: (error) => {
      // 失败时不重置累计时间，下次会一起发送
    },
  });

  // 发送阅读时长更新
  const sendReadingTimeUpdate = useCallback(() => {
    if (accumulatedSecondsRef.current > 0) {
      updateReadingTimeMutation.mutate(accumulatedSecondsRef.current);
    }
  }, [updateReadingTimeMutation]);

  // 启动追踪
  const startTracking = useCallback(() => {
    if (isTrackingRef.current || !enabled || paperType !== 'user') {
      return;
    }

    isTrackingRef.current = true;
    accumulatedSecondsRef.current = 0;

    // 每秒累加，每59秒发送一次
    let secondsCounter = 0;
    intervalRef.current = setInterval(() => {
      secondsCounter++;
      accumulatedSecondsRef.current++;

      if (secondsCounter >= 59) {
        sendReadingTimeUpdate();
        secondsCounter = 0;
      }
    }, 1000);

  }, [enabled, paperType, sendReadingTimeUpdate]);

  // 停止追踪
  const stopTracking = useCallback(() => {
    if (!isTrackingRef.current) {
      return;
    }

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    // 停止时发送剩余的累计时间
    if (accumulatedSecondsRef.current > 0) {
      sendReadingTimeUpdate();
    }

    isTrackingRef.current = false;
  }, [sendReadingTimeUpdate]);

  // 监听页面可见性变化
  useEffect(() => {
    if (!enabled || paperType !== 'user') {
      return;
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        // 页面隐藏时停止追踪
        stopTracking();
      } else {
        // 页面显示时开始追踪
        startTracking();
      }
    };

    // 添加可见性监听
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // 初始状态：如果页面可见则开始追踪
    if (!document.hidden) {
      startTracking();
    }

    // 清理函数
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      stopTracking();
    };
  }, [enabled, paperType, startTracking, stopTracking]);

  return {
    isTracking: isTrackingRef.current,
    accumulatedSeconds: accumulatedSecondsRef.current,
  };
};

