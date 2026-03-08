import React, { useMemo, useCallback, useRef, useEffect, useState } from 'react';
import { Section, ContentBlock, PaperContent } from '@/features/papers/shared/domain';

// 优化配置
interface OptimizationConfig {
  // 虚拟滚动配置
  virtualScrolling: {
    enabled: boolean;
    itemHeight: number;
    overscan: number;
    threshold: number;
  };
  
  // 懒加载配置
  lazyLoading: {
    enabled: boolean;
    rootMargin: string;
    threshold: number;
  };
  
  // 图片优化配置
  imageOptimization: {
    lazy: boolean;
    placeholder: string;
    formats: string[];
  };
  
  // 缓存配置
  caching: {
    enabled: boolean;
    maxSize: number;
    ttl: number;
  };
}

// 默认优化配置
const DEFAULT_CONFIG: OptimizationConfig = {
  virtualScrolling: {
    enabled: true,
    itemHeight: 60,
    overscan: 5,
    threshold: 100,
  },
  lazyLoading: {
    enabled: true,
    rootMargin: '100px',
    threshold: 0.1,
  },
  imageOptimization: {
    lazy: true,
    placeholder: '/api/placeholder/image',
    formats: ['webp', 'avif'],
  },
  caching: {
    enabled: true,
    maxSize: 50,
    ttl: 5 * 60 * 1000, // 5分钟
  },
};

// 可见性检测 Hook
export const useVisibilityDetection = (
  elementRef: React.RefObject<HTMLElement>,
  options?: { threshold?: number; rootMargin?: string }
) => {
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const elementRefCurrent = elementRef;
  
  useEffect(() => {
    const element = elementRefCurrent.current;
    if (!element) return;
    
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      {
        threshold: options?.threshold || 0.1,
        rootMargin: options?.rootMargin || '0px',
      }
    );
    
    observer.observe(element);
    
    return () => {
      observer.disconnect();
    };
  }, [elementRefCurrent]);
  
  return { isVisible };
};

// 虚拟滚动 Hook
export const useVirtualScrolling = (
  items: any[],
  config: OptimizationConfig['virtualScrolling'],
  containerHeight: number
) => {
  const [scrollTop, setScrollTop] = useState<number>(0);
  const [startIndex, setStartIndex] = useState<number>(0);
  
  const visibleCount = Math.ceil(containerHeight / config.itemHeight);
  const endIndex = Math.min(startIndex + visibleCount + config.overscan, items.length);
  
  const visibleItems = useMemo(() => 
    items.slice(startIndex, endIndex),
    [items, startIndex, endIndex, containerHeight, config.itemHeight]
  );
  
  const handleScroll = useCallback((e: React.UIEvent<HTMLElement>) => {
    const newScrollTop = e.currentTarget.scrollTop;
    setScrollTop(newScrollTop);
    
    const newStartIndex = Math.floor(newScrollTop / config.itemHeight);
    if (newStartIndex !== startIndex) {
      setStartIndex(newStartIndex);
    }
  }, [startIndex, config.itemHeight]);
  
  return {
    visibleItems,
    scrollTop,
    startIndex,
    endIndex,
    handleScroll,
  };
};

// 内容块渲染优化 Hook
export const useContentBlockOptimization = (
  blocks: ContentBlock[],
  config: OptimizationConfig
) => {
  const [visibleBlocks, setVisibleBlocks] = useState<Set<string>>(new Set());
  const [renderedBlocks, setRenderedBlocks] = useState<Set<string>>(new Set());
  
  // 块可见性检测
  const blockVisibilityRefs = useRef<Record<string, React.RefObject<HTMLElement | null>>>({});
  const visibilityCallbacks = useRef<Record<string, (element: HTMLElement) => void>>({});
  
  const checkBlockVisibility = useCallback((blockId: string) => {
    // 如果已经为这个 blockId 创建了回调，就重用之前的
    if (!visibilityCallbacks.current[blockId]) {
      visibilityCallbacks.current[blockId] = (element: HTMLElement) => {
        const rect = element.getBoundingClientRect();
        const isVisible = rect.top >= 0 && rect.bottom <= window.innerHeight;
        
        setVisibleBlocks((prev: Set<string>) => {
          // 只有状态真正改变时才更新
          if (prev.has(blockId) === isVisible) {
            return prev;
          }
          const newSet = new Set(prev);
          if (isVisible) {
            newSet.add(blockId);
          } else {
            newSet.delete(blockId);
          }
          return newSet;
        });
        
        setRenderedBlocks((prev: Set<string>) => {
          // 只有 block 未被渲染时才添加
          if (prev.has(blockId)) {
            return prev;
          }
          const newSet = new Set(prev);
          newSet.add(blockId);
          return newSet;
        });
      };
    }
    
    return visibilityCallbacks.current[blockId];
  }, []);
  
  // 清理不再需要的回调函数和引用
  // ✅ 使用 ref 追踪上次的 block IDs，避免 blocks 引用变化导致无限循环
  const prevBlockIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const currentBlockIds = new Set(blocks.map(block => block.id));

    // ✅ 检查 block IDs 是否真的变化了
    const idsChanged =
      currentBlockIds.size !== prevBlockIdsRef.current.size ||
      Array.from(currentBlockIds).some(id => !prevBlockIdsRef.current.has(id));

    if (!idsChanged) {
      return; // 如果 IDs 没变，直接返回，避免不必要的状态更新
    }

    prevBlockIdsRef.current = currentBlockIds;

    // 清理不再存在的 block 的回调
    Object.keys(visibilityCallbacks.current).forEach(blockId => {
      if (!currentBlockIds.has(blockId)) {
        delete visibilityCallbacks.current[blockId];
      }
    });

    // 清理不再存在的 block 的引用
    Object.keys(blockVisibilityRefs.current).forEach(blockId => {
      if (!currentBlockIds.has(blockId)) {
        delete blockVisibilityRefs.current[blockId];
      }
    });

    // 清理不再存在的 block 的可见性状态
    setVisibleBlocks(prev => {
      const newSet = new Set<string>();
      prev.forEach(blockId => {
        if (currentBlockIds.has(blockId)) {
          newSet.add(blockId);
        }
      });
      // ✅ 只有在真的有变化时才返回新 Set
      if (newSet.size === prev.size && Array.from(newSet).every(id => prev.has(id))) {
        return prev;
      }
      return newSet;
    });

    // 清理不再存在的 block 的渲染状态
    setRenderedBlocks(prev => {
      const newSet = new Set<string>();
      prev.forEach(blockId => {
        if (currentBlockIds.has(blockId)) {
          newSet.add(blockId);
        }
      });
      // ✅ 只有在真的有变化时才返回新 Set
      if (newSet.size === prev.size && Array.from(newSet).every(id => prev.has(id))) {
        return prev;
      }
      return newSet;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocks]);
  
  // 优化的渲染列表
  const optimizedBlocks = useMemo(() => {
    return blocks.map(block => {
      // 确保每个 block 都有对应的 ref
      if (!blockVisibilityRefs.current[block.id]) {
        blockVisibilityRefs.current[block.id] = React.createRef<HTMLElement>();
      }
      
      return {
        ...block,
        isVisible: visibleBlocks.has(block.id),
        isRendered: renderedBlocks.has(block.id),
        visibilityRef: blockVisibilityRefs.current[block.id],
      };
    });
  }, [blocks, visibleBlocks, renderedBlocks]);
  
  return {
    optimizedBlocks,
    visibleBlocks,
    renderedBlocks,
    checkBlockVisibility,
    blockVisibilityRefs,
  };
};

// 图片懒加载 Hook
export const useImageLazyLoading = (config: OptimizationConfig['imageOptimization']) => {
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());
  
  const imageRefs = useRef<Record<string, HTMLImageElement>>({});
  
  const loadImage = useCallback((imageId: string, src: string) => {
    const img = new Image();
    img.onload = () => {
      setLoadedImages((prev: Set<string>) => new Set(prev).add(imageId));
      if (imageRefs.current[imageId]) {
        imageRefs.current[imageId].src = src;
        imageRefs.current[imageId].classList.remove('lazy-loading');
      }
    };
    img.src = src;
  }, []);
  
  const shouldLoadImage = useCallback((imageId: string) => {
    return !loadedImages.has(imageId) && config.lazy;
  }, [loadedImages, config.lazy]);
  
  return {
    loadedImages,
    imageRefs,
    loadImage,
    shouldLoadImage,
  };
};

// 内容缓存 Hook
export const useContentCache = (config: OptimizationConfig['caching']) => {
  const cache = useRef<Map<string, any>>(new Map());
  const accessTimes = useRef<Map<string, number>>(new Map());
  
  const get = useCallback((key: string) => {
    const now = Date.now();
    const lastAccess = accessTimes.current.get(key) || 0;
    
    // 检查是否过期
    if (now - lastAccess > config.ttl) {
      cache.current.delete(key);
      accessTimes.current.delete(key);
      return null;
    }
    
    accessTimes.current.set(key, now);
    return cache.current.get(key) || null;
  }, [config]);
  
  const set = useCallback((key: string, value: any) => {
    const now = Date.now();
    
    // 检查缓存大小限制
    if (cache.current.size >= config.maxSize) {
      // 删除最旧的条目
      const oldestKey = cache.current.keys().next().value;
      if (oldestKey) {
        cache.current.delete(oldestKey);
        accessTimes.current.delete(oldestKey);
      }
    }
    
    cache.current.set(key, value);
    accessTimes.current.set(key, now);
  }, [config]);
  
  const clear = useCallback(() => {
    cache.current.clear();
    accessTimes.current.clear();
  }, []);
  
  return { get, set, clear };
};

// 性能监控 Hook
export const usePerformanceMonitor = () => {
  const renderTimes = useRef<Record<string, number>>({});
  const frameCount = useRef(0);
  
  const startRender = useCallback((componentName: string) => {
    renderTimes.current[componentName] = performance.now();
  }, []);
  
  const endRender = useCallback((componentName: string) => {
    const startTime = renderTimes.current[componentName];
    if (startTime) {
      const renderTime = performance.now() - startTime;
      
      // 清理记录
      delete renderTimes.current[componentName];
    }
  }, []);
  
  const incrementFrame = useCallback(() => {
    frameCount.current++;
  }, []);
  
  useEffect(() => {
    let animationId: number;
    
    const measureFPS = () => {
      animationId = requestAnimationFrame(measureFPS);
      incrementFrame();
    };
    
    measureFPS();
    
    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, []);
  
  return { startRender, endRender };
};

// 主要优化 Hook
export const usePaperDetail = (
  content: PaperContent | null,
  config: Partial<OptimizationConfig> = {}
) => {
  // ✅ 使用 JSON.stringify 深度比较 config，避免对象引用变化导致重新计算
  const configStr = JSON.stringify(config);
  const finalConfig = useMemo(() => ({
    ...DEFAULT_CONFIG,
    ...JSON.parse(configStr),
  }), [configStr]);
  
  // 章节优化
  // ✅ 只依赖 content?.sections，而不是整个 content 对象
  const sectionOptimization = useMemo(() => {
    if (!content?.sections) return { sections: [], optimizedSections: [] };

    const sections = content.sections.map(section => ({
      ...section,
      blocks: section.blocks || [],
    }));

    // 按章节大小排序，大的章节优先处理
    const sortedSections = [...sections].sort((a, b) =>
      (b.blocks?.length || 0) - (a.blocks?.length || 0)
    );

    return {
      sections: sortedSections,
      optimizedSections: sortedSections,
    };
  }, [content?.sections]); // ✅ 只依赖 sections
  
  // 内容块优化
  // ✅ 使用 useMemo 和深度比较缓存 blocks 数组，避免每次都创建新数组
  const allBlocks = useMemo(() => {
    if (!content?.sections) return [];
    return content.sections.flatMap(section => section.blocks || []);
  }, [content?.sections]);

  // ✅ 使用 ref 追踪上次的 blocks，只有在 block IDs 真正变化时才更新
  const prevBlocksRef = useRef<ContentBlock[]>([]);
  const stableBlocks = useMemo(() => {
    if (allBlocks.length === 0) return [];

    // 比较 block IDs 是否变化
    const currentIds = allBlocks.map(b => b.id).join(',');
    const prevIds = prevBlocksRef.current.map(b => b.id).join(',');

    if (currentIds === prevIds) {
      return prevBlocksRef.current; // 返回旧引用，避免触发 useEffect
    }

    prevBlocksRef.current = allBlocks;
    return allBlocks;
  }, [allBlocks]);

  const { optimizedBlocks } = useContentBlockOptimization(
    stableBlocks,
    finalConfig
  );
  
  // 图片优化
  const { loadedImages, imageRefs, loadImage, shouldLoadImage } = 
    useImageLazyLoading(finalConfig.imageOptimization);
  
  // 缓存优化
  const { get: getCachedContent, set: setCachedContent, clear: clearCache } = 
    useContentCache(finalConfig.caching);
  
  // 性能监控
  const { startRender, endRender } = usePerformanceMonitor();
  
  // 预加载策略
  // ✅ 使用 ref 存储最新的 content，避免依赖 content 导致回调频繁重建
  const contentRef = useRef(content);
  contentRef.current = content;

  const preloadContent = useCallback((sectionId: string) => {
    if (!finalConfig.caching.enabled) return;

    const cacheKey = `section-${sectionId}`;
    const cached = getCachedContent(cacheKey);
    if (cached) return;

    // 预加载相邻章节
    const section = contentRef.current?.sections?.find(s => s.id === sectionId);
    if (section) {
      const sectionIndex = contentRef.current?.sections?.indexOf(section) || 0;
      const nextSection = contentRef.current?.sections?.[sectionIndex + 1];
      if (nextSection) {
        const nextCacheKey = `section-${nextSection.id}`;
        if (!getCachedContent(nextCacheKey)) {
          // 这里可以触发后台预加载
        }
      }
    }
  }, [finalConfig.caching, getCachedContent]); // ✅ 移除 content 依赖
  
  return {
    config: finalConfig,
    sectionOptimization,
    optimizedBlocks,
    imageOptimization: {
      loadedImages,
      imageRefs,
      loadImage,
      shouldLoadImage,
    },
    caching: {
      getCachedContent,
      setCachedContent,
      clearCache,
    },
    performance: {
      startRender,
      endRender,
    },
    preloadContent,
  };
};
