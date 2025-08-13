// NotebookLM Exporter - Popup Script
class PopupController {
  constructor() {
    this.exportBtn = document.getElementById('exportBtn');
    this.refreshBtn = document.getElementById('refreshBtn');
    this.statusEl = document.getElementById('status');
    this.progressEl = document.getElementById('progress');
    this.progressText = document.getElementById('progressText');
    
    // 格式选择相关元素
    this.formatMd = document.getElementById('formatMd');
    this.formatPdf = document.getElementById('formatPdf');
    this.formatTxt = document.getElementById('formatTxt');
    this.selectAllBtn = document.getElementById('selectAllBtn');
    this.selectNoneBtn = document.getElementById('selectNoneBtn');
    
    this.init();
  }

  init() {
    // 主要按钮事件
    this.exportBtn.addEventListener('click', () => this.handleExport());
    this.refreshBtn.addEventListener('click', () => this.checkPageStatus());
    
    // 格式选择事件
    this.selectAllBtn.addEventListener('click', () => this.selectAllFormats());
    this.selectNoneBtn.addEventListener('click', () => this.selectNoneFormats());
    
    // 页面加载时检查状态
    this.checkPageStatus();
  }

  async getCurrentTab() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    return tab;
  }

  async checkPageStatus() {
    try {
      const tab = await this.getCurrentTab();
      
      if (!tab.url.includes('notebooklm.google.com')) {
        this.updateStatus('warning', 'Please use this extension on NotebookLM pages');
        this.exportBtn.disabled = true;
        return;
      }

      this.updateStatus('info', 'Checking page status...');
      
      // 检查页面是否准备就绪
      const result = await chrome.tabs.sendMessage(tab.id, { action: 'checkReady' });
      
      if (result && result.ready) {
        this.updateStatus('success', `Page ready - Found ${result.count || 0} notes`);
        this.exportBtn.disabled = false;
      } else {
        this.updateStatus('warning', 'Please click "Convert all notes to source" and open the notes page');
        this.exportBtn.disabled = true;
      }
      
    } catch (error) {
      this.updateStatus('error', `Page check failed: ${error.message}`);
      this.exportBtn.disabled = true;
    }
  }

  updateStatus(type, message) {
    this.statusEl.className = `status ${type}`;
    this.statusEl.textContent = message;
  }

  showProgress(show = true, text = null) {
    if (show) {
      this.progressEl.classList.remove('hidden');
      this.progressText.textContent = text || 'Processing...';
      this.exportBtn.disabled = true;
    } else {
      this.progressEl.classList.add('hidden');
      this.exportBtn.disabled = false;
    }
  }

  async handleExport() {
    try {
      const tab = await this.getCurrentTab();
      
      if (!tab.url.includes('notebooklm.google.com')) {
        this.updateStatus('error', 'Please use this extension on NotebookLM pages');
        return;
      }

      this.showProgress(true, 'Extracting notes...');
      this.updateStatus('info', 'Starting export...');

      // 从 content script 获取笔记数据
      const result = await chrome.tabs.sendMessage(tab.id, { action: 'exportNotes' });
      
      if (!result.success) {
        throw new Error(result.error || 'Export failed: Unknown error');
      }

      this.showProgress(true, 'Generating files...');
      
      // 创建 ZIP 包
      await this.createAndDownloadZip(result.data);
      
      this.updateStatus('success', `Successfully exported ${result.data.notes.length} notes!`);
      this.showProgress(false);
      
      // 3秒后关闭弹窗
      setTimeout(() => {
        window.close();
      }, 3000);
      
    } catch (error) {
      console.error('Export error:', error);
      this.updateStatus('error', `Export failed: ${error.message}`);
      this.showProgress(false);
    }
  }

  async createAndDownloadZip(data) {
    const selectedFormats = this.getSelectedFormats();
    
    // 验证至少选择一种格式
    if (!selectedFormats.markdown && !selectedFormats.pdf && !selectedFormats.txt) {
      throw new Error('Please select at least one export format');
    }
    
    const zip = new JSZip();
    
    // 创建一个根文件夹
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];
    const folderName = `NotebookLM-Export-${timestamp}`;
    const folder = zip.folder(folderName);
    
    // 生成各种格式的文件
    const formatNames = [];
    if (selectedFormats.markdown) formatNames.push('Markdown');
    if (selectedFormats.pdf) formatNames.push('PDF');
    if (selectedFormats.txt) formatNames.push('TXT');
    
    this.showProgress(true, `Generating ${formatNames.join(', ')} files...`);
    
    // 为每个笔记生成选中的格式
    for (let i = 0; i < data.notes.length; i++) {
      const note = data.notes[i];
      const filename = this.sanitizeFilename(`${i + 1}-${note.title}`);
      
      // 生成 Markdown 文件
      if (selectedFormats.markdown) {
        folder.file(`${filename}.md`, note.markdown);
      }
      
      // 生成 TXT 文件
      if (selectedFormats.txt) {
        folder.file(`${filename}.txt`, note.plainText || note.content);
      }
      
      // 生成 PDF 文件
      if (selectedFormats.pdf) {
        this.showProgress(true, 'Generating PDF files...');
        try {
          const pdfBlob = await this.generatePDF(note.content, note.title);
          folder.file(`${filename}.pdf`, pdfBlob);
        } catch (error) {
          console.warn('PDF generation skipped for note:', note.title, error.message);
          // 如果是中文内容，保存友好的提示文件
          if (error.message.includes('Chinese') || error.message.includes('中文')) {
            const message = 'PDF format does not support Chinese characters.\n\nThis note contains Chinese text which cannot be properly displayed in PDF format due to font limitations.\n\nRecommendation: Use Markdown (.md) or Plain Text (.txt) format for Chinese content, which will display correctly.\n\nNote: English content can still be exported as PDF without issues.';
            folder.file(`${filename}-PDF-Notice.txt`, message);
          } else {
            folder.file(`${filename}-pdf-error.txt`, `PDF generation failed: ${error.message}`);
          }
        }
      }
    }
    
    // 添加导出信息文件
    const exportInfo = {
      exportTime: data.timestamp,
      sourceUrl: data.source,
      notesCount: data.notes.length,
      formats: {
        markdown: selectedFormats.markdown,
        pdf: selectedFormats.pdf,
        txt: selectedFormats.txt
      },
      exportedBy: 'NotebookLM Notes Exporter v1.0'
    };
    
    folder.file('export-info.json', JSON.stringify(exportInfo, null, 2));
    
    // 生成 ZIP 文件并下载
    this.showProgress(true, 'Packaging download...');
    
    const content = await zip.generateAsync({
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    });
    
    // 创建下载链接
    const url = URL.createObjectURL(content);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${folderName}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // 获取选中的导出格式
  getSelectedFormats() {
    return {
      markdown: this.formatMd.checked,
      pdf: this.formatPdf.checked,
      txt: this.formatTxt.checked
    };
  }
  
  // 全选格式
  selectAllFormats() {
    this.formatMd.checked = true;
    this.formatPdf.checked = true;
    this.formatTxt.checked = true;
  }
  
  // 取消全选格式
  selectNoneFormats() {
    this.formatMd.checked = false;
    this.formatPdf.checked = false;
    this.formatTxt.checked = false;
  }
  
  // 检测文本是否包含中文字符
  containsChinese(text) {
    return /[\u4e00-\u9fff\u3400-\u4dbf\u{20000}-\u{2a6df}\u{2a700}-\u{2b73f}\u{2b740}-\u{2b81f}\u{2b820}-\u{2ceaf}\uf900-\ufaff\u3300-\u33ff]/u.test(text);
  }
  
  // 生成PDF文件
  async generatePDF(noteContent, title) {
    // 检查是否包含中文字符
    if (this.containsChinese(title + noteContent)) {
      throw new Error('PDF format does not support Chinese characters. Please use Markdown or TXT format for Chinese content.');
    }
    
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF();
    
    // 设置字体
    pdf.setFont('helvetica');
    pdf.setFontSize(16);
    
    // 添加标题
    pdf.text(title, 10, 20);
    
    // 添加内容
    pdf.setFontSize(12);
    const lines = pdf.splitTextToSize(noteContent, 190);
    pdf.text(lines, 10, 35);
    
    return pdf.output('blob');
  }
  
  sanitizeFilename(filename) {
    // 清理文件名中的非法字符
    return filename
      .replace(/[<>:"/\\|?*]/g, '')  // 移除非法字符
      .replace(/\s+/g, '-')          // 空格替换为短横线
      .slice(0, 100);                // 限制长度
  }
}

// 初始化弹窗控制器
document.addEventListener('DOMContentLoaded', () => {
  new PopupController();
});