'use client';

import React, { useState, useCallback } from 'react';
import { ContentBlock, DEFAULT_BLOCK_COLORS, DEFAULT_BLOCK_STROKE, getBlockTypeKey } from '@/features/papers/shared/components/PdfRenderer';

interface UseSelectionModeProps {
  contentList: ContentBlock[];
  onSelectionChange?: (selectedSections: number[], selectedReferences: number[]) => void;
  currentStep?: 'section' | 'reference'; // 添加外部控制步骤的参数
}

type SelectionStep = 'section' | 'reference';

export const useSelectionMode = ({
  contentList,
  onSelectionChange,
  currentStep: externalCurrentStep, // 接收外部步骤状态
}: UseSelectionModeProps) => {
  const [internalCurrentStep, setInternalCurrentStep] = useState<SelectionStep>('section');
  const [selectedSections, setSelectedSections] = useState<number[]>([]);
  const [selectedReferences, setSelectedReferences] = useState<number[]>([]);
  
  // 使用外部步骤状态或内部状态
  const currentStep = externalCurrentStep || internalCurrentStep;

  // 处理Block点击
  const handleBlockClick = useCallback((block: ContentBlock, index: number) => {
    if (currentStep === 'section') {
      // 选择任意块作为section
      const newSelectedSections = selectedSections.includes(index)
        ? selectedSections.filter(i => i !== index)
        : [...selectedSections, index].sort((a, b) => a - b);
      
      setSelectedSections(newSelectedSections);
      onSelectionChange?.(newSelectedSections, selectedReferences);
    } else {
      // 选择任意块作为参考文献，支持多选
      const newSelectedReferences = selectedReferences.includes(index)
        ? selectedReferences.filter(i => i !== index)
        : [...selectedReferences, index].sort((a, b) => a - b);
      
      setSelectedReferences(newSelectedReferences);
      onSelectionChange?.(selectedSections, newSelectedReferences);
    }
  }, [currentStep, selectedSections, selectedReferences, onSelectionChange]);

  // 处理Block悬停
  const handleBlockHover = useCallback((block: ContentBlock, index: number) => {
    // 可以在这里添加悬停逻辑
  }, []);

  // 切换到下一步
  const handleNext = useCallback(() => {
    if (selectedSections.length === 0) {
      return false; // 需要至少选择一个section
    }
    // 只有在没有外部控制时才更新内部状态
    if (!externalCurrentStep) {
      setInternalCurrentStep('reference');
    }
    return true;
  }, [selectedSections, externalCurrentStep]);

  // 切换到上一步
  const handleBack = useCallback(() => {
    if (currentStep === 'reference') {
      // 只有在没有外部控制时才更新内部状态
      if (!externalCurrentStep) {
        setInternalCurrentStep('section');
      }
    }
  }, [currentStep, externalCurrentStep]);

  // 渲染Tooltip内容
  const renderTooltipContent = useCallback((block: ContentBlock, index: number) => {
    return (
      <div className="line-clamp-2">
        {block.text || `Block ${index} (${block.type})`}
      </div>
    );
  }, []);

  // 获取Block样式
  const getBlockColor = useCallback((block: ContentBlock, index: number) => {
    if (currentStep === 'section') {
      // 所有块都可以作为section，根据是否选中显示不同颜色
      return selectedSections.includes(index) ? 'rgba(34, 197, 94, 0.5)' : 'rgba(59, 130, 246, 0.3)';
    } else {
      // 所有块都可以作为参考文献，根据是否选中显示不同颜色
      return selectedReferences.includes(index) ? 'rgba(34, 197, 94, 0.5)' : 'rgba(249, 115, 22, 0.3)';
    }
  }, [currentStep, selectedSections, selectedReferences]);

  const getBlockStroke = useCallback((block: ContentBlock, index: number) => {
    if (currentStep === 'section') {
      // 所有块都可以作为section
      return selectedSections.includes(index) ? 'rgb(34, 197, 94)' : 'rgb(59, 130, 246)';
    } else {
      // 所有块都可以作为参考文献
      return selectedReferences.includes(index) ? 'rgb(34, 197, 94)' : 'rgb(249, 115, 22)';
    }
  }, [currentStep, selectedSections, selectedReferences]);

  const getBlockStrokeWidth = useCallback((block: ContentBlock, index: number) => {
    return 2; // 选择模式下统一使用2px边框
  }, []);

  const getCursor = useCallback(() => {
    return 'pointer'; // 选择模式下所有块都可点击
  }, []);

  // 验证选择
  const canProceed = useCallback(() => {
    if (currentStep === 'section') {
      return selectedSections.length > 0;
    } else {
      return selectedReferences.length > 0;
    }
  }, [currentStep, selectedSections, selectedReferences]);

  // 获取步骤信息
  const getStepInfo = useCallback(() => {
    if (currentStep === 'section') {
      return {
        title: '选择内容块',
        description: '第 2/3 步：选择内容块，点击 PDF 上的任意块（蓝色框）来标记',
        progress: '33%',
      };
    } else {
      return {
        title: '选择参考文献块',
        description: '第 3/3 步：选择参考文献块，点击 PDF 上的任意块（橙色框），支持多选',
        progress: '66%',
      };
    }
  }, [currentStep]);

  return {
    // 状态
    currentStep,
    selectedSections,
    selectedReferences,
    
    // 操作方法
    handleNext,
    handleBack,
    setCurrentStep: externalCurrentStep ? () => {} : setInternalCurrentStep, // 如果有外部控制，禁用内部设置
    canProceed,
    getStepInfo,
    
    // BlockInteractionHook接口
    getBlockColor,
    getBlockStroke,
    getBlockStrokeWidth,
    onBlockClick: handleBlockClick,
    onBlockHover: handleBlockHover,
    renderTooltipContent,
    getCursor,
  };
};

export type { UseSelectionModeProps, SelectionStep };