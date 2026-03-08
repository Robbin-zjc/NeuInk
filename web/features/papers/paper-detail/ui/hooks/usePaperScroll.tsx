import { useRef, useCallback, useEffect } from 'react';

/**
 * 滚动导航Hook
 * 提供章节间的平滑滚动导航功能
 */
export const useScrollNavigation = ({
  contentRef,
  sections
}: {
  contentRef: React.RefObject<HTMLElement>;
  sections: Array<{ id: string; title: string }>;
}) => {
  const activeSectionIdRef = useRef<string | null>(null);
  const isScrollingRef = useRef(false);

  // ✅ 使用 ref 存储最新的 sections，避免 handleScroll 依赖 sections 导致频繁重建
  const sectionsRef = useRef(sections);
  sectionsRef.current = sections;

  /**
   * 滚动到指定章节
   */
  const scrollToSection = useCallback((sectionId: string) => {
    if (!contentRef.current) return;

    const element = document.getElementById(sectionId);
    if (!element) return;

    const contentElement = contentRef.current;
    const contentRect = contentElement.getBoundingClientRect();
    const elementRect = element.getBoundingClientRect();

    // 计算相对于内容容器的滚动位置
    const scrollTop = elementRect.top - contentRect.top + contentElement.scrollTop;

    // 标记正在滚动
    isScrollingRef.current = true;

    // 平滑滚动
    contentElement.scrollTo({
      top: scrollTop - 20, // 添加一些偏移量
      behavior: 'smooth'
    });

    // 重置滚动标记
    setTimeout(() => {
      isScrollingRef.current = false;
    }, 1000);
  }, [contentRef]);

  /**
   * 处理滚动事件，更新当前激活的章节
   */
  const handleScroll = useCallback(() => {
    if (!contentRef.current || isScrollingRef.current) return;

    const contentElement = contentRef.current;
    const scrollTop = contentElement.scrollTop;

    // 找到当前在视口中的章节
    let currentSectionId: string | null = null;

    // ✅ 使用 ref 中的 sections，避免依赖 sections prop
    for (const section of sectionsRef.current) {
      const element = document.getElementById(section.id);
      if (!element) continue;

      const rect = element.getBoundingClientRect();
      const contentRect = contentElement.getBoundingClientRect();
      const elementTop = rect.top - contentRect.top + contentElement.scrollTop;

      // 如果章节顶部在视口上方200px内，则认为是当前章节
      if (elementTop <= scrollTop + 200) {
        currentSectionId = section.id;
      } else {
        break;
      }
    }

    if (currentSectionId !== activeSectionIdRef.current) {
      activeSectionIdRef.current = currentSectionId;
    }
  }, [contentRef]); // ✅ 移除 sections 依赖

  /**
   * 设置滚动监听
   */
  useEffect(() => {
    const contentElement = contentRef.current;
    if (!contentElement) return;

    contentElement.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      contentElement.removeEventListener('scroll', handleScroll);
    };
  }, [contentRef, handleScroll]); // ✅ handleScroll 现在是稳定的

  /**
   * 获取当前激活的章节
   */
  const getActiveSection = useCallback(() => {
    return activeSectionIdRef.current;
  }, []);

  return {
    scrollToSection,
    getActiveSection
  };
};

export { useScrollNavigation as usePaperScroll };
export default useScrollNavigation;