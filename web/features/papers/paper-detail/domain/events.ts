// 章节编辑事件
export interface SectionEditEvent {
  type: 'section-selected' | 'block-selected' | 'section-edit-start' | 'section-edit-end' | 'block-edit-start' | 'block-edit-end';
  payload: {
    sectionId?: string;
    blockId?: string;
    data?: any;
  };
}

