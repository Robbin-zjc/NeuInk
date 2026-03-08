'use client'

import React, { useState, useCallback, useEffect, useRef } from 'react'
import { Bot, Minimize2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import {
  AssistantRuntimeProvider,
  useExternalStoreRuntime,
  ThreadPrimitive,
  ComposerPrimitive,
} from '@assistant-ui/react'
import { AIChatApi } from '../../../infrastructure/aiChatApi'

// 优化的 Markdown 渲染组件，使用缓存避免重复处理
const MarkdownRenderer = ({ content }: { content: string }) => {
  if (!content) return null
  
  // 使用 useMemo 缓存渲染结果，避免每次重新渲染
  const renderedHTML = React.useMemo(() => {
    // 简单的 Markdown 解析和渲染
    const renderMarkdown = (text: string) => {
      // 处理代码块
      text = text.replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
        return `<pre class="bg-gray-100 dark:bg-gray-800 p-3 rounded-md overflow-x-auto my-2"><code class="text-sm">${code.trim()}</code></pre>`
      })
      
      // 处理行内代码
      text = text.replace(/`([^`]+)`/g, '<code class="bg-gray-100 dark:bg-gray-800 px-1 py-0.5 rounded text-sm">$1</code>')
      
      // 处理粗体
      text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      
      // 处理斜体
      text = text.replace(/\*([^*]+)\*/g, '<em>$1</em>')
      
      // 处理标题
      text = text.replace(/^### (.*$)/gm, '<h3 class="text-lg font-semibold mt-4 mb-2">$1</h3>')
      text = text.replace(/^## (.*$)/gm, '<h2 class="text-xl font-semibold mt-4 mb-2">$1</h2>')
      text = text.replace(/^# (.*$)/gm, '<h1 class="text-2xl font-bold mt-4 mb-2">$1</h1>')
      
      // 处理列表
      text = text.replace(/^\* (.+)$/gm, '<li class="ml-4">$1</li>')
      // 简化列表处理，避免使用 s 标志
      const listItems = text.match(/<li class="ml-4">.*?<\/li>/g)
      if (listItems) {
        listItems.forEach(item => {
          text = text.replace(item, `<ul class="list-disc ml-4 my-2">${item}</ul>`)
        })
      }
      
      // 处理链接
      text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="text-blue-500 underline" target="_blank" rel="noopener noreferrer">$1</a>')
      
      // 处理换行
      text = text.replace(/\n\n/g, '</p><p class="my-2">')
      text = `<p class="my-2">${text}</p>`
      
      return text
    }
    
    return renderMarkdown(content)
  }, [content])
  
  return (
    <div
      className="prose prose-sm max-w-none dark:prose-invert"
      dangerouslySetInnerHTML={{ __html: renderedHTML }}
    />
  )
}

interface PaperAIChatModalProps {
  paperId: string
  paperType: 'user' | 'public'
}

export function PaperAIChatModal({ paperId, paperType }: PaperAIChatModalProps) {
  // 只在用户论文中显示
  if (paperType !== 'user') {
    return null
  }

  const [isOpen, setIsOpen] = useState(false)
  // 默认启用全文模式
  const [enableMarkdown, setEnableMarkdown] = useState(true)
  const [messages, setMessages] = useState<any[]>([])
  const [isRunning, setIsRunning] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // 初始化欢迎消息
  useEffect(() => {
    const welcomeMessage = {
      id: 'welcome',
      role: 'assistant',
      content: [{ type: 'text', text: '你好！我是论文AI助手，可以帮你理解和分析这篇论文。' }],
    }
    setMessages([welcomeMessage])
  }, [])

  // 自动滚动到底部
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // 当消息变化时自动滚动到底部
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // 处理新消息
  const onNew = useCallback(async (message: any) => {
    if (message.role === 'user') {
      let userContent = ''
      if (Array.isArray(message.content)) {
        userContent = message.content.map((c: any) => c.type === 'text' ? c.text : '').join('') || ''
      } else if (typeof message.content === 'string') {
        userContent = message.content
      }
      
      // 创建助手消息用于流式更新
      const assistantMessageId = (Date.now() + 1).toString()
      const assistantMessage = {
        id: assistantMessageId,
        role: 'assistant',
        content: [{ type: 'text', text: '' }],
      }
      
      setMessages(prev => [...prev, message, assistantMessage])
      setIsRunning(true)
      
      try {
        await AIChatApi.chatStream(
          paperId,
          paperType,
          {
            question: userContent,
            enable_markdown: enableMarkdown
          },
          // onChunk: 接收到新内容
          (content: string) => {
            setMessages(prev =>
              prev.map(msg => {
                if (msg.id === assistantMessageId) {
                  const currentText = msg.content[0]?.text || ''
                  return {
                    ...msg,
                    content: [{
                      type: 'text',
                      text: currentText + content
                    }]
                  }
                }
                return msg
              })
            )
          },
          // onComplete: 完成
          () => {
            setIsRunning(false)
          },
          // onError: 错误
          (error: string) => {
            toast.error(error)
            setIsRunning(false)
            // 移除失败的消息
            setMessages(prev => prev.filter(msg => msg.id !== assistantMessageId))
          }
        )
      } catch (error: any) {
        toast.error(error.message || 'AI对话失败')
        setIsRunning(false)
        setMessages(prev => prev.filter(msg => msg.id !== assistantMessageId))
      }
    }
  }, [paperId, paperType, enableMarkdown])

  // 消息转换函数
  const convertMessage = useCallback((message: any) => {
    return {
      id: message.id,
      role: message.role,
      content: Array.isArray(message.content) 
        ? message.content 
        : [{ type: 'text', text: message.content || '' }],
      createdAt: message.createdAt ? new Date(message.createdAt) : new Date(),
    }
  }, [])

  // 创建运行时
  const runtime = useExternalStoreRuntime({
    messages,
    isRunning,
    onNew,
    convertMessage,
    setMessages,
  })

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* 对话框 */}
      {isOpen && (
        <div className="absolute bottom-20 right-0 w-[400px] h-[600px] bg-background border rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-300">
          {/* 头部 */}
          <div className="px-4 py-3 border-b bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-white" />
              <div>
                <h3 className="text-sm font-semibold text-white">论文AI助手</h3>
                <p className="text-xs text-white/80">智能问答</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-white hover:bg-white/20"
                onClick={() => setIsOpen(false)}
              >
                <Minimize2 className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* 设置区域 */}
          <div className="px-3 py-2 border-b bg-muted/30 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Switch
                id="enable-markdown"
                checked={enableMarkdown}
                onCheckedChange={setEnableMarkdown}
                className="scale-75"
              />
              <Label htmlFor="enable-markdown" className="cursor-pointer text-xs">
                全文模式
              </Label>
            </div>
            <div className="text-xs text-amber-600 flex items-center gap-1">
              <span>较慢</span>
            </div>
          </div>

          {/* 提示信息 */}
          <div className="px-3 py-2 bg-blue-50 dark:bg-blue-950/20">
            <p className="text-xs text-muted-foreground">
              💡 对话不保存，全文模式更准确但更慢
            </p>
          </div>

          {/* 使用 Assistant UI 的聊天组件 */}
          <AssistantRuntimeProvider runtime={runtime}>
            <div className="flex-1 flex flex-col min-h-0">
              <ThreadPrimitive.Root className="flex-1 flex flex-col min-h-0">
                <ThreadPrimitive.Viewport className="flex-1 px-3 py-3 overflow-y-auto">
                  {messages.map((message: any, index: number) => {
                    const messageText = Array.isArray(message.content)
                      ? message.content.map((c: any) => c.type === 'text' ? c.text : '').join('') || ''
                      : (typeof message.content === 'string' ? message.content : '')
                    
                    return (
                      <div key={message.id || `message-${index}`} className={cn(
                        'max-w-[75%] rounded-lg px-3 py-2 text-sm mb-2',
                        message.role === 'user'
                          ? 'bg-blue-500 text-white ml-auto'
                          : 'bg-muted'
                      )}>
                        {message.role === 'assistant' ? (
                          <MarkdownRenderer content={messageText} />
                        ) : (
                          <div className="whitespace-pre-wrap">{messageText}</div>
                        )}
                      </div>
                    )
                  })}
                  {/* 用于自动滚动到底部的参考元素 */}
                  <div ref={messagesEndRef} />
                </ThreadPrimitive.Viewport>
                <ComposerPrimitive.Root className="px-3 py-3 border-t bg-background shrink-0 flex gap-2">
                  <ComposerPrimitive.Input
                    placeholder="输入问题..."
                    className="flex-1 px-3 py-2 border rounded-md text-sm"
                  />
                  <ComposerPrimitive.Send
                    className={cn(
                      "px-4 py-2 text-sm font-medium rounded-md",
                      "bg-primary text-primary-foreground",
                      "hover:bg-primary/90",
                      "disabled:opacity-50 disabled:pointer-events-none"
                    )}
                    disabled={isRunning}
                  >
                    {isRunning ? '发送中...' : '发送'}
                  </ComposerPrimitive.Send>
                </ComposerPrimitive.Root>
              </ThreadPrimitive.Root>
            </div>
          </AssistantRuntimeProvider>
        </div>
      )}

      {/* 浮动按钮 */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'w-14 h-14 rounded-full',
          'bg-gradient-to-br from-blue-500 to-purple-600',
          'shadow-lg hover:shadow-xl',
          'transition-all duration-300',
          'hover:scale-110 active:scale-95',
          'flex items-center justify-center',
          'group'
        )}
        aria-label="AI助手"
      >
        <Bot className="w-7 h-7 text-white group-hover:animate-bounce" />
      </button>
    </div>
  )
}
