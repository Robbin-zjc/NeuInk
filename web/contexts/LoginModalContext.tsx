'use client';

import * as React from 'react';
import { getStrictContext } from '../lib/get-strict-context';

// 登录弹窗状态类型
export interface LoginModalState {
  isOpen: boolean;
  isLoading: boolean;
  error: string | null;
}

// 登录弹窗上下文类型
export interface LoginModalContextType extends LoginModalState {
  openLoginModal: (options?: { onSuccess?: () => void }) => void;
  closeLoginModal: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  executeSuccessCallback: () => void;
}

const [LoginModalContextProvider, useLoginModalContext] = getStrictContext<LoginModalContextType>('LoginModalContext');

// 登录弹窗提供者组件
export const LoginModalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = React.useState<LoginModalState>({
    isOpen: false,
    isLoading: false,
    error: null,
  });

  // 存储登录成功后的回调函数
  const [successCallback, setSuccessCallback] = React.useState<(() => void) | null>(null);

  // 打开登录弹窗
  const openLoginModal = (options?: { onSuccess?: () => void }) => {
    setState(prev => ({
      ...prev,
      isOpen: true,
      error: null,
    }));
    
    if (options?.onSuccess) {
      setSuccessCallback(() => options.onSuccess);
    }
  };

  // 关闭登录弹窗
  const closeLoginModal = () => {
    setState(prev => ({
      ...prev,
      isOpen: false,
      isLoading: false,
      error: null,
    }));
    setSuccessCallback(null);
  };

  // 设置加载状态
  const setLoading = (loading: boolean) => {
    setState(prev => ({
      ...prev,
      isLoading: loading,
    }));
  };

  // 设置错误信息
  const setError = (error: string | null) => {
    setState(prev => ({
      ...prev,
      error,
    }));
  };

  // 执行成功回调
  const executeSuccessCallback = () => {
    if (successCallback) {
      successCallback();
      setSuccessCallback(null);
    }
    closeLoginModal();
  };

  const contextValue: LoginModalContextType = {
    ...state,
    openLoginModal,
    closeLoginModal,
    setLoading,
    setError,
    executeSuccessCallback,
  };

  return (
    <LoginModalContextProvider value={contextValue}>
      {children}
    </LoginModalContextProvider>
  );
};

// 导出上下文Hook
export const useLoginModal = useLoginModalContext;