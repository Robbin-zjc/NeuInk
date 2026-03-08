/**
 * AI对话API
 */
import { getAuthToken } from '@/config/api'

export interface AIChatRequest {
  question: string
  enable_markdown: boolean
}

export class AIChatApi {
  /**
   * 发送AI对话请求（流式）
   */
  static async chatStream(
    paperId: string,
    paperType: 'user' | 'public',
    request: AIChatRequest,
    onChunk: (content: string) => void,
    onComplete: () => void,
    onError: (error: string) => void
  ): Promise<void> {
    const token = getAuthToken()
    const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL || '/api/v1'
    const endpoint = `${baseURL}/${paperType}-papers/${paperId}/ai-chat`

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify(request)
      })

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()

      if (!reader) {
        throw new Error('无法读取响应流')
      }

      let buffer = ''
      
      while (true) {
        const { done, value } = await reader.read()

        if (done) {
          // 处理缓冲区中剩余的数据
          if (buffer.trim()) {
            processBuffer(buffer)
          }
          onComplete()
          break
        }

        const chunk = decoder.decode(value, { stream: true })
        buffer += chunk
        
        // 按行分割处理
        const lines = buffer.split('\n')
        buffer = lines.pop() || '' // 保留最后一行（可能不完整）
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6).trim()
            
            if (data === '[DONE]') {
              onComplete()
              return
            }
            
            if (data) {
              try {
                const parsed = JSON.parse(data)
                if (parsed.content) {
                  onChunk(parsed.content)
                } else if (parsed.error) {
                  onError(parsed.error)
                  return
                }
              } catch (e) {
                console.warn('解析JSON失败:', data, e)
              }
            }
          }
        }
      }
      
      function processBuffer(buf: string) {
        const lines = buf.split('\n')
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6).trim()
            
            if (data === '[DONE]') {
              onComplete()
              return
            }
            
            if (data) {
              try {
                const parsed = JSON.parse(data)
                if (parsed.content) {
                  onChunk(parsed.content)
                } else if (parsed.error) {
                  onError(parsed.error)
                  return
                }
              } catch (e) {
                console.warn('解析JSON失败:', data, e)
              }
            }
          }
        }
      }
    } catch (error: any) {
      onError(error.message || 'AI对话失败')
    }
  }
}

