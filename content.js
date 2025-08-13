// NotebookLM Notes Exporter - Content Script
class NotebookLMExporter {
  constructor() {
    this.isExporting = false;
    this.initMessageListener();
  }

  initMessageListener() {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'exportNotes') {
        this.exportNotes().then(result => {
          sendResponse(result);
        }).catch(error => {
          sendResponse({ success: false, error: error.message });
        });
        return true; // 保持消息通道开启
      } else if (request.action === 'checkReady') {
        try {
          const container = document.querySelector('labs-tailwind-doc-viewer');
          if (container) {
            const allText = container.innerText || container.textContent;
            const sections = allText ? allText.split(/\n-{50,}\n/).filter(s => s.trim().length > 0) : [];
            sendResponse({ ready: true, count: sections.length });
          } else {
            sendResponse({ ready: false, count: 0 });
          }
        } catch (error) {
          sendResponse({ ready: false, error: error.message });
        }
        return true;
      }
    });
  }

  // 检查是否在 NotebookLM 页面
  isNotebookLMPage() {
    return window.location.hostname === 'notebooklm.google.com';
  }

  // 检查页面是否准备好导出
  checkPageReady() {
    const container = document.querySelector('labs-tailwind-doc-viewer');
    if (!container) {
      throw new Error('Please click "Convert all notes to source" and open the notes page first');
    }
    return container;
  }

  // 从 DOM 中提取笔记内容
  extractNotesFromDOM() {
    const container = this.checkPageReady();
    const allText = container.innerText || container.textContent;
    
    if (!allText || allText.trim().length === 0) {
      throw new Error('No notes content found, please ensure the page is fully loaded');
    }

    // 按分隔符分割笔记
    const sections = allText.split(/\n-{50,}\n/);
    const notes = [];

    sections.forEach((section, index) => {
      const content = section.trim();
      if (content.length > 0) {
        notes.push({
          id: index + 1,
          title: this.extractTitle(content),
          content: content,
          markdown: this.convertToMarkdown(content),
          plainText: this.convertToPlainText(content)
        });
      }
    });

    return notes;
  }

  // 提取标题（取第一行或前几个词）
  extractTitle(content) {
    const lines = content.split('\n').filter(line => line.trim().length > 0);
    if (lines.length === 0) return 'Untitled Note';
    
    const firstLine = lines[0].trim();
    // 如果第一行太长，截取前50个字符
    return firstLine.length > 50 ? firstLine.substring(0, 47) + '...' : firstLine;
  }

  // 转换为 Markdown 格式
  convertToMarkdown(text) {
    const lines = text.split('\n');
    let markdown = '';
    
    for (let line of lines) {
      line = line.trim();
      if (!line) {
        markdown += '\n';
        continue;
      }
      
      // 处理列表项
      if (line.startsWith('•') || line.startsWith('·')) {
        markdown += `- ${line.slice(1).trim()}\n`;
      }
      // 处理数字列表
      else if (/^\d+\.\s/.test(line)) {
        markdown += `${line}\n`;
      }
      // 处理可能的标题（全大写或以特殊字符开头）
      else if (line.length < 100 && (line === line.toUpperCase() || /^[#*-]/.test(line))) {
        markdown += `## ${line.replace(/^[#*-]+\s*/, '')}\n\n`;
      }
      // 普通段落
      else {
        markdown += `${line}\n\n`;
      }
    }
    
    return markdown.trim();
  }

  // 转换为纯文本格式
  convertToPlainText(text) {
    const lines = text.split('\n');
    let plainText = '';
    
    for (let line of lines) {
      line = line.trim();
      if (!line) {
        plainText += '\n';
        continue;
      }
      
      // 处理列表项，转换为简单的短横线格式
      if (line.startsWith('•') || line.startsWith('·')) {
        plainText += `- ${line.slice(1).trim()}\n`;
      }
      // 数字列表保持不变
      else if (/^\d+\.\s/.test(line)) {
        plainText += `${line}\n`;
      }
      // 标题加上等号下划线
      else if (line.length < 100 && line === line.toUpperCase()) {
        plainText += `${line}\n${'='.repeat(Math.min(line.length, 50))}\n\n`;
      }
      // 普通段落
      else {
        plainText += `${line}\n\n`;
      }
    }
    
    // 规范化换行，移除多余的空行
    return plainText
      .replace(/\n{3,}/g, '\n\n')  // 最多保留两个换行符
      .trim();
  }

  // 主导出函数
  async exportNotes() {
    if (this.isExporting) {
      throw new Error('Export is in progress, please wait...');
    }

    try {
      this.isExporting = true;

      if (!this.isNotebookLMPage()) {
        throw new Error('Please use this extension on NotebookLM pages');
      }

      const notes = this.extractNotesFromDOM();
      
      if (notes.length === 0) {
        throw new Error('No notes found');
      }

      // 准备下载数据
      const exportData = {
        notes: notes,
        timestamp: new Date().toISOString(),
        source: window.location.href
      };

      return {
        success: true,
        data: exportData,
        message: `Successfully extracted ${notes.length} notes`
      };

    } finally {
      this.isExporting = false;
    }
  }
}

// 初始化导出器
const notebookExporter = new NotebookLMExporter();

// 页面加载完成后的初始化检查
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    console.log('NotebookLM Exporter: Content script loaded');
  });
} else {
  console.log('NotebookLM Exporter: Content script loaded');
}