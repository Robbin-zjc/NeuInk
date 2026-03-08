'use client';

import * as React from 'react';
import { getStrictContext } from '../lib/get-strict-context';
import { User, LoginRequest, LoginResponse } from '@/features/users/domain/models';
import { useLoginMutation } from '@/features/users/application/commands/useLoginMutation';
import { getUserApi } from '@/features/users/infrastructure/api/userApi';
import { setAuthToken, clearAuthToken } from '@/config/api';
import { toast } from 'sonner';

// 认证状态类型
export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

// 认证上下文类型
export interface AuthContextType extends AuthState {
  login: (credentials: LoginRequest) => Promise<void>;
  logout: () => void;
  clearError: () => void;
  refreshToken: () => Promise<void>;
}

const [AuthContextProvider, useAuthContext] = getStrictContext<AuthContextType>('AuthContext');

// 认证提供者组件
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = React.useState<AuthState>({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: true,
    error: null,
  });

  // 初始化时检查本地存储的token
  React.useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem('auth_token');
      
      if (token) {
        try {
          // 检查token格式
          const parts = token.split('.');
          
          if (parts.length !== 3) {
            clearAuthToken();
            // 不显示toast，因为这是初始化过程，用户还没有主动操作
            setState(prev => ({
              ...prev,
              isLoading: false,
            }));
            return;
          }

          // 尝试解析payload
          let payload;
          try {
            payload = JSON.parse(atob(parts[1]));
          } catch (parseError) {
            clearAuthToken();
            setState(prev => ({
              ...prev,
              isLoading: false,
            }));
            return;
          }
          
          const userId = payload.sub;
          
          // 检查token是否包含必要的字段
          if (!userId) {
            clearAuthToken();
            setState(prev => ({
              ...prev,
              isLoading: false,
            }));
            return;
          }
          
          if (userId) {
            // 检查token是否过期（如果有过期时间字段）
            const now = Math.floor(Date.now() / 1000);
            if (payload.exp && payload.exp < now) {
              clearAuthToken();
              setState(prev => ({
                ...prev,
                isLoading: false,
              }));
              return;
            }
            
            // 获取用户详细信息
            const userApi = getUserApi();
            const userResponse = await userApi.getUserDetail(userId);
            const user = userResponse.data;
            
            setState({
              user,
              token,
              isAuthenticated: true,
              isLoading: false,
              error: null,
            });
          } else {
            // token无效，清除它
            clearAuthToken();
            // 不显示toast，因为这是初始化过程
            setState(prev => ({
              ...prev,
              isLoading: false,
            }));
          }
        } catch (error: any) {
          // token无效或获取用户信息失败，清除它
          clearAuthToken();
          
          // 不显示toast，因为这是初始化过程，避免重复提示
          // 只有在用户主动操作时才显示错误提示
          
          setState(prev => ({
            ...prev,
            isLoading: false,
          }));
        }
      } else {
        setState(prev => ({
          ...prev,
          isLoading: false,
        }));
      }
    };

    initializeAuth();
  }, []);

  // 使用登录mutation
  const loginMutation = useLoginMutation({
    onSuccess: (loginResponse) => {
      const { access_token, user_id, expires_in, role } = loginResponse.data;
      
      // 保存认证令牌
      if (access_token) {
        setAuthToken(access_token);
      } else {
        throw new Error('登录响应中缺少访问令牌');
      }
      
      // 确保user_id存在
      if (!user_id) {
        throw new Error('登录响应中缺少用户ID');
      }
      
      // 获取用户详细信息
      const getUserDetail = async () => {
        const userApi = getUserApi();
        const userResponse = await userApi.getUserDetail(user_id);
        const user = userResponse.data;
        
        setState({
          user,
          token: access_token,
          isAuthenticated: true,
          isLoading: false,
          error: null,
        });
      };
      
      getUserDetail().catch((error: any) => {
        
        // 清除无效的token
        clearAuthToken();
        
        // 根据错误类型显示不同的提示
        if (error.status === 401) {
          toast.error('登录已过期，请重新登录');
        } else {
          toast.error(error.message || '获取用户信息失败');
        }
        
        setState({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
          error: error.message || '获取用户信息失败',
        });
      });
    },
    onError: (error: any) => {
      // 根据错误类型显示不同的提示
      if (error.status === 401) {
        toast.error('用户名或密码错误');
      } else {
        toast.error(error.message || '登录失败');
      }
      
      setState({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        error: error.message || '登录失败',
      });
    },
  });

  // 登录方法
  const login = async (credentials: LoginRequest): Promise<void> => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));
    
    try {
      await loginMutation.mutateAsync(credentials);
    } catch (error) {
      // 错误已经在mutation中处理，这里只需要重新抛出
      throw error;
    }
  };

  // 登出方法
  const logout = (): void => {
    clearAuthToken();
    setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
    });
  };

  // 清除错误
  const clearError = (): void => {
    setState(prev => ({ ...prev, error: null }));
  };

  // 刷新token（预留）
  const refreshToken = async (): Promise<void> => {
    // 这里可以实现token刷新逻辑
  };

  // 计算是否已认证（基于用户信息而非仅仅token）
  const isAuthenticated = Boolean(state.user);
  
  const contextValue: AuthContextType = {
    ...state,
    isAuthenticated,
    login,
    logout,
    clearError,
    refreshToken,
  };

  return (
    <AuthContextProvider value={contextValue}>
      {children}
    </AuthContextProvider>
  );
};

// 导出上下文Hook
export const useAuth = useAuthContext;
