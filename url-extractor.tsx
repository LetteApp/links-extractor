"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Copy, ExternalLink, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export default function URLExtractor() {
  const [inputText, setInputText] = useState("")
  const [extractedUrls, setExtractedUrls] = useState<string[]>([])
  const [outputFormat, setOutputFormat] = useState<"plain" | "list">("plain")
  const { toast } = useToast()

  // 检查是否是有效URL的辅助方法
  const isValidUrl = (str: string): boolean => {
    // 检查是否以协议开头或www开头
    const protocolRegex = /^(https?|ftp|ftps|sftp|file|mailto|tel|sms|ws|wss):\/\//i
    const wwwRegex = /^www\./i

    return (protocolRegex.test(str) || wwwRegex.test(str)) && str.includes(".")
  }

  // 从行中提取URL的辅助方法
  const extractUrlsFromLine = (line: string, urls: string[]): void => {
    // 提取带协议的URL
    const protocolRegex = /(https?|ftp|ftps|sftp|file|mailto|tel|sms|ws|wss):\/\/[^\s<>"{}|\\^`[\]]+/gi
    const protocolMatches = line.match(protocolRegex) || []

    // 提取www开头的URL
    const wwwRegex = /www\.[^\s<>"{}|\\^`[\]]+/gi
    const wwwMatches = line.match(wwwRegex) || []

    const allMatches = [...protocolMatches, ...wwwMatches]

    for (const match of allMatches) {
      let cleanUrl = match.trim()
      cleanUrl = cleanUrl.replace(/[.,;:!?'")\]}]+$/, "")

      if (cleanUrl.length > 10 && cleanUrl.includes(".") && !urls.includes(cleanUrl)) {
        urls.push(cleanUrl)
      }
    }
  }

  const extractUrls = () => {
    if (!inputText.trim()) {
      setExtractedUrls([])
      return
    }

    const urls: string[] = []
    let text = inputText

    // 更精确的URL分离方法
    // 在协议前插入特殊标记来分离
    const protocolPatterns = [
      "https://",
      "http://",
      "ftp://",
      "ftps://",
      "sftp://",
      "file://",
      "mailto:",
      "tel:",
      "sms:",
      "ws://",
      "wss://",
    ]

    // 为每个协议模式插入分隔符
    for (const protocol of protocolPatterns) {
      const regex = new RegExp(`(?<!^|\\s)${protocol.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "gi")
      text = text.replace(regex, `\n${protocol}`)
    }

    // 处理www模式
    text = text.replace(/([a-zA-Z0-9])www\./gi, "$1\nwww.")

    // 按行分割并提取URL
    const lines = text.split("\n")

    for (const line of lines) {
      const trimmedLine = line.trim()
      if (!trimmedLine) continue

      // 检查是否是完整的URL
      if (isValidUrl(trimmedLine)) {
        let cleanUrl = trimmedLine
        // 移除尾部标点
        cleanUrl = cleanUrl.replace(/[.,;:!?'")\]}]+$/, "")

        if (cleanUrl.length > 10 && !urls.includes(cleanUrl)) {
          urls.push(cleanUrl)
        }
      } else {
        // 在行内查找URL
        extractUrlsFromLine(trimmedLine, urls)
      }
    }

    // 去重但保持原始顺序
    const uniqueUrls = [...new Set(urls)]

    setExtractedUrls(uniqueUrls)

    if (uniqueUrls.length > 0) {
      toast({
        title: "提取成功",
        description: `找到 ${uniqueUrls.length} 个链接`,
      })
    } else {
      toast({
        title: "未找到链接",
        description: "请检查输入的文本是否包含有效的URL",
        variant: "destructive",
      })
    }
  }

  const copyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      toast({
        title: "复制成功",
        description: "链接已复制到剪贴板",
      })
    } catch (err) {
      toast({
        title: "复制失败",
        description: "无法复制到剪贴板",
        variant: "destructive",
      })
    }
  }

  const copyAllUrls = async () => {
    if (extractedUrls.length === 0) return

    try {
      let urlsText = ""

      if (outputFormat === "list") {
        // 列表格式：每行前加 "- "
        urlsText = extractedUrls.map((url) => `- ${url}`).join("\n")
      } else {
        // 普通格式：每行后加两个空格（适用于Notion）
        urlsText = extractedUrls.map((url) => `${url}  `).join("\n")
      }

      await navigator.clipboard.writeText(urlsText)
      toast({
        title: "复制成功",
        description: `已复制 ${extractedUrls.length} 个链接 (${outputFormat === "list" ? "列表格式" : "Notion格式"})`,
      })
    } catch (err) {
      toast({
        title: "复制失败",
        description: "无法复制到剪贴板",
        variant: "destructive",
      })
    }
  }

  const removeUrl = (indexToRemove: number) => {
    setExtractedUrls((prev) => prev.filter((_, index) => index !== indexToRemove))
  }

  const clearAll = () => {
    setInputText("")
    setExtractedUrls([])
  }

  const openUrl = (url: string) => {
    let fullUrl = url
    if (!url.match(/^https?:\/\//i) && !url.match(/^[a-zA-Z][a-zA-Z0-9+.-]*:/)) {
      fullUrl = `https://${url}`
    }
    window.open(fullUrl, "_blank", "noopener,noreferrer")
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ExternalLink className="h-5 w-5" />
            URL 链接提取器
          </CardTitle>
          <CardDescription>将连在一起的链接分离成单独的项目。支持 HTTP、HTTPS、FTP 等多种协议。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label htmlFor="input-text" className="block text-sm font-medium mb-2">
              输入包含链接的文本
            </label>
            <Textarea
              id="input-text"
              placeholder="粘贴包含链接的文本，例如：
https://example.comhttps://google.comftp://files.example.com
或者
访问 https://github.com 和 www.stackoverflow.com 获取更多信息"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="min-h-[120px]"
            />
          </div>

          <div className="flex gap-2">
            <Button onClick={extractUrls} className="flex-1">
              提取链接
            </Button>
            <Button variant="outline" onClick={clearAll}>
              <Trash2 className="h-4 w-4 mr-2" />
              清空
            </Button>
          </div>
        </CardContent>
      </Card>

      {extractedUrls.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>提取的链接</CardTitle>
                <CardDescription>找到 {extractedUrls.length} 个链接</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Select value={outputFormat} onValueChange={(value: "plain" | "list") => setOutputFormat(value)}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="plain">Notion格式</SelectItem>
                    <SelectItem value="list">列表格式</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" size="sm" onClick={copyAllUrls}>
                  <Copy className="h-4 w-4 mr-2" />
                  复制全部
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {extractedUrls.map((url, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <Badge variant="secondary" className="shrink-0">
                    {index + 1}
                  </Badge>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-mono break-all">
                      {outputFormat === "list" && <span className="text-muted-foreground">- </span>}
                      {url}
                      {outputFormat === "plain" && <span className="text-muted-foreground">{"  "}</span>}
                    </p>
                  </div>

                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="sm" onClick={() => openUrl(url)} title="打开链接">
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => copyUrl(url)} title="复制链接">
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => removeUrl(index)} title="删除链接">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">输出格式说明</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <Badge variant="outline">Notion格式</Badge>
            <span className="text-muted-foreground">每个链接后添加两个空格，防止在Notion中连接</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Badge variant="outline">列表格式</Badge>
            <span className="text-muted-foreground">每个链接前添加"- "，生成Markdown列表</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">支持的 URL 格式</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            <Badge variant="outline">HTTP/HTTPS</Badge>
            <Badge variant="outline">FTP/FTPS</Badge>
            <Badge variant="outline">FILE</Badge>
            <Badge variant="outline">MAILTO</Badge>
            <Badge variant="outline">TEL/SMS</Badge>
            <Badge variant="outline">WS/WSS</Badge>
            <Badge variant="outline">LDAP</Badge>
            <Badge variant="outline">WWW.*</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
