"use client"

import React, { useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Upload, File, X, CheckCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PdfUploadProps {
  onUpload: (file: File) => Promise<void>
  isUploading?: boolean
  uploadProgress?: number
  className?: string
}

export const PdfUpload: React.FC<PdfUploadProps> = ({
  onUpload,
  isUploading = false,
  uploadProgress = 0,
  className
}) => {
  const [file, setFile] = useState<File | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [isUploaded, setIsUploaded] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  const handleFileSelect = useCallback((selectedFile: File) => {
    if (selectedFile.type !== 'application/pdf') {
      return
    }
    if (selectedFile.size > 200 * 1024 * 1024) { // 200MB
      return
    }
    setFile(selectedFile)
    setIsUploaded(false)
  }, [])

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    const droppedFile = e.dataTransfer.files?.[0]
    if (droppedFile) {
      handleFileSelect(droppedFile)
    }
  }, [handleFileSelect])

  const handleUpload = async () => {
    if (!file) return
    
    try {
      setIsProcessing(true)
      await onUpload(file)
      // 不设置isUploaded为true，保持processing状态直到对话框关闭
    } catch (error) {
      setIsProcessing(false)
    }
  }

  const handleRemoveFile = () => {
    setFile(null)
    setIsUploaded(false)
    setIsProcessing(false)
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className={cn("w-full space-y-4", className)}>
      <div className="text-center space-y-2">
        <h3 className="flex items-center justify-center gap-2 text-lg font-medium">
          <Upload className="h-5 w-5" />
          上传PDF文件
        </h3>
        <p className="text-sm text-muted-foreground">
          支持PDF格式，最大200MB
        </p>
      </div>
      
      {!file ? (
        <div
          className={cn(
            "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
            dragActive ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50"
          )}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => document.getElementById('pdf-file-input')?.click()}
        >
          <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
          <p className="text-sm font-medium mb-2">拖拽PDF文件到此处</p>
          <p className="text-xs text-muted-foreground mb-4">或点击选择文件</p>
          <Input
            id="pdf-file-input"
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.[0]) {
                handleFileSelect(e.target.files[0])
              }
            }}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
            <File className="h-8 w-8 text-primary" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{file.name}</p>
              <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
            </div>
            {!isUploading && !isProcessing && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleRemoveFile}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>

          {isProcessing && (
            <div className="space-y-2">
              <div className="flex justify-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
              </div>
              <p className="text-center text-sm text-muted-foreground">
                正在处理PDF文件，请稍候...
              </p>
            </div>
          )}

          {!isUploading && !isProcessing && (
            <Button
              onClick={handleUpload}
              className="w-full"
              disabled={!file}
            >
              开始上传
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

export default PdfUpload