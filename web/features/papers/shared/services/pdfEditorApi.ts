import { getHttpClient } from '@/api/httpClient';
import { toast } from 'sonner';

export interface ContentBlock {
  type: string;
  page_idx: number;
  bbox: number[];
  text?: string;
  text_level?: number;
  img_path?: string;
  image_caption?: string[];
  image_footnote?: string[];
  [key: string]: any;
}

export interface ImageToUpload {
  file: File;
  path: string;
}

export interface SaveLayoutOptions {
  paperId: string;
  paperType: 'user' | 'public';
  contentList: ContentBlock[];
  imagesToUpload?: ImageToUpload[];
  skipIfUnchanged?: boolean; // 新增：如果内容未变化则跳过上传
}

export interface ParseCompleteOptions {
  paperId: string;
  paperType: 'user' | 'public';
  contentList: ContentBlock[];
  sectionIndices: number[];
  referenceIndices: number[];
}

export interface ConfirmParseOptions {
  paperId: string;
  paperType: 'user' | 'public';
}

class PdfEditorApiService {
  /**
   * 检查内容是否有变化
   */
  private hasContentChanged(originalContentList: ContentBlock[], newContentList: ContentBlock[]): boolean {
    if (originalContentList.length !== newContentList.length) {
      return true;
    }

    // 深度比较内容块
    for (let i = 0; i < originalContentList.length; i++) {
      const original = originalContentList[i];
      const updated = newContentList[i];
      
      // 比较关键字段
      if (original.type !== updated.type ||
          original.page_idx !== updated.page_idx ||
          JSON.stringify(original.bbox) !== JSON.stringify(updated.bbox) ||
          original.text !== updated.text ||
          original.img_path !== updated.img_path) {
        return true;
      }
    }

    return false;
  }

  /**
   * 保存布局（优化版本）
   */
  async saveLayout(options: SaveLayoutOptions): Promise<{ hasChanges: boolean; message: string }> {
    const { paperId, paperType, contentList, imagesToUpload = [], skipIfUnchanged = true } = options;

    try {
      // 如果启用了跳过未变化内容的选项，先检查内容是否有变化
      if (skipIfUnchanged) {
        // 获取原始内容进行比较
        const originalContentList = await this.fetchOriginalContentList(paperId, paperType);
        
        if (!this.hasContentChanged(originalContentList, contentList) && imagesToUpload.length === 0) {
          // 内容没有变化，只更新状态
          await this.updateParseStatusOnly(paperId, paperType);
          return {
            hasChanges: false,
            message: '无修改，已更新解析状态'
          };
        }
      }

      // 有变化，执行完整的保存流程
      const httpClient = getHttpClient();
      
      // 构建FormData
      const formData = new FormData();
      const contentListJson = JSON.stringify(contentList);
      formData.append('content_list', contentListJson);

      // 添加图片文件
      if (imagesToUpload.length > 0) {
        for (const image of imagesToUpload) {
          const fileWithPath = new File([image.file], `${image.path}|${image.file.name}`, { 
            type: image.file.type 
          });
          formData.append('images', fileWithPath);
        }
      }

      // 调用API
      const response = await httpClient.post(
        `/${paperType}-papers/${paperId}/update-layout`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' }
        }
      );

      return {
        hasChanges: true,
        message: '布局已更新'
      };

    } catch (error: any) {
      const errorMsg = error.response?.data?.message || error.message || '未知错误';
      throw new Error(`保存失败: ${errorMsg}`);
    }
  }

  /**
   * 完成解析
   */
  async completeParse(options: ParseCompleteOptions): Promise<void> {
    const { paperId, paperType, contentList, sectionIndices, referenceIndices } = options;

    try {
      const httpClient = getHttpClient();
      
      const payload = {
        content_list: contentList,
        section_indices: sectionIndices.map(idx => ({
          index: idx,
          type: contentList[idx].type,
          text_level: contentList[idx].text_level,
          bbox: contentList[idx].bbox,
          page_idx: contentList[idx].page_idx,
        })),
        reference_indices: referenceIndices.map(idx => ({
          index: idx,
          type: contentList[idx].type,
          bbox: contentList[idx].bbox,
          page_idx: contentList[idx].page_idx,
        })),
      };

      await httpClient.post(`/${paperType}-papers/${paperId}/parse-complete`, payload);
      
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || error.message || '未知错误';
      throw new Error(`完成解析失败: ${errorMsg}`);
    }
  }

  /**
   * 确认解析结果
   */
  async confirmParseResult(options: ConfirmParseOptions): Promise<void> {
    const { paperId, paperType } = options;

    try {
      const httpClient = getHttpClient();
      
      await httpClient.post(`/${paperType}-papers/${paperId}/confirm-parse-result`);
      
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || error.message || '未知错误';
      throw new Error(`确认解析结果失败: ${errorMsg}`);
    }
  }

  /**
   * 获取原始内容列表（用于比较）
   */
  private async fetchOriginalContentList(paperId: string, paperType: 'user' | 'public'): Promise<ContentBlock[]> {
    try {
      const httpClient = getHttpClient();
      const response = await httpClient.get(`/${paperType}-papers/${paperId}`);
      
      // 从响应中提取content_list
      const paper = response.data;
      const contentListUrl = paperType === 'user' 
        ? paper.content?.attachments?.content_list?.url
        : paper.attachments?.content_list?.url;
      
      if (!contentListUrl) {
        return [];
      }

      const contentResponse = await fetch(contentListUrl);
      return await contentResponse.json();
      
    } catch (error) {
      return []; // 如果获取失败，返回空数组，这样会强制保存
    }
  }

  /**
   * 仅更新解析状态（当内容未变化时使用）
   */
  private async updateParseStatusOnly(paperId: string, paperType: 'user' | 'public'): Promise<void> {
    try {
      const httpClient = getHttpClient();
      
      // 调用确认解析结果API，这会将状态从parse-review更新为awaiting-user
      await httpClient.post(`/${paperType}-papers/${paperId}/confirm-parse-result`);
      
    } catch (error) {
      throw error;
    }
  }

  /**
   * 智能保存：根据内容变化情况决定是否需要上传
   */
  async smartSave(options: SaveLayoutOptions): Promise<{ hasChanges: boolean; message: string }> {
    const result = await this.saveLayout(options);
    
    if (result.hasChanges) {
      toast.success('保存成功，进入下一步');
    } else {
      toast.info('无修改，已进入下一步');
    }
    
    return result;
  }
}

// 导出单例实例
export const pdfEditorApi = new PdfEditorApiService();
export default pdfEditorApi;