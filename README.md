# NotebookLM Notes Exporter

A Chrome browser extension for exporting Google NotebookLM notes to multiple formats (Markdown, PDF, TXT) with ZIP packaging.

## Features

- ✅ Automatic NotebookLM page detection
- ✅ Extract and parse note content from DOM
- ✅ Multiple export formats: Markdown (.md), PDF (.pdf), Plain Text (.txt)
- ✅ Batch processing with ZIP download
- ✅ Clean and intuitive user interface
- ✅ No API required, pure frontend processing
- ✅ Smart Chinese character detection for PDF format

## Installation

### Method 1: Developer Mode Installation

1. Open Chrome browser
2. Navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right corner
4. Click "Load unpacked extension"
5. Select the `notebooklm-exporter` folder
6. Extension installed successfully

### Method 2: Packed Installation

1. On the extensions management page, click "Pack extension"
2. Select the `notebooklm-exporter` folder
3. Generate `.crx` file
4. Drag and drop to browser to install

## Usage

1. **Open NotebookLM**
   - Visit https://notebooklm.google.com
   - Open your notebook project

2. **Prepare for Export**
   - Click "Convert all notes to source" button on the page
   - Open the generated notes page
   - Ensure all note content is fully loaded

3. **Start Export**
   - Click the extension icon in browser toolbar
   - Select desired export formats (Markdown, PDF, TXT)
   - Click "Start Export Notes" in the popup
   - Wait for processing to complete, ZIP file will download automatically

4. **View Results**
   - Extract the downloaded ZIP file
   - Each note is saved as individual files in selected formats
   - Includes export information file `export-info.json`

## File Structure

```
notebooklm-exporter/
├── manifest.json          # Extension configuration
├── content.js             # Content script (DOM extraction)
├── popup.html             # Popup interface
├── popup.js               # Popup logic
├── libs/
│   ├── jszip.min.js       # ZIP packaging library
│   └── jspdf.umd.min.js   # PDF generation library
└── README.md              # This documentation
```

## Technical Architecture

- **Manifest V3**: Uses latest Chrome extension API
- **Content Script**: Extracts DOM content from NotebookLM pages
- **Popup Interface**: Provides user-friendly operation interface
- **JSZip**: Implements client-side ZIP file generation
- **jsPDF**: Generates PDF files (English content only)
- **Pure Frontend**: No server dependencies, all processing in browser

## Export Formats

### Markdown Files (.md)
- Automatically recognizes titles, lists, paragraphs
- Supports both English and Chinese content
- Maintains original structural formatting
- Perfect for further editing and version control

### PDF Files (.pdf)
- **Note**: Currently supports English content only
- Chinese characters will be skipped with friendly explanation
- Suitable for printing and sharing
- Maintains document readability

### Plain Text Files (.txt)
- Simple text format with basic formatting
- Best compatibility across all systems
- Supports all languages including Chinese
- Suitable for simple viewing and searching

## Export File Structure

### Single Format Selection
```
NotebookLM-Export-2024-01-15/
├── 1-First-Note-Title.md
├── 2-Second-Note-Title.md
├── ...
└── export-info.json
```

### All Formats Selected
```
NotebookLM-Export-2024-01-15/
├── 1-First-Note-Title.md
├── 1-First-Note-Title.pdf      # English only
├── 1-First-Note-Title.txt
├── 2-Chinese-Note.md
├── 2-Chinese-Note-PDF-Notice.txt  # PDF format notice
├── 2-Chinese-Note.txt
└── export-info.json
```

## Important Notes

1. **Page Preparation**: Must click "Convert all notes to source" and open the notes page first
2. **Content Loading**: Ensure the page is fully loaded before exporting
3. **Browser Support**: Only supports Chrome and Chromium-based browsers
4. **Privacy & Security**: All processing is done locally, no data is uploaded
5. **PDF Limitations**: PDF format does not support Chinese characters due to font limitations

## Troubleshooting

### Common Issues

**Q: Shows "Please click Convert all notes to source"**
A: You need to manually click the conversion button in NotebookLM, then open the generated notes page.

**Q: Wrong number of exported notes**
A: Ensure the page is fully loaded. Try scrolling the page to display all content.

**Q: Cannot download files**
A: Check browser download settings, ensure ZIP file downloads are allowed.

**Q: Extension icon shows abnormally**
A: Try refreshing the page or restarting the browser, ensure you're on the NotebookLM domain.

**Q: PDF files missing for Chinese notes**
A: This is expected behavior. PDF format doesn't support Chinese characters. Use Markdown or TXT format instead.

## Development

### File Organization
- `manifest.json`: Extension configuration and permissions
- `popup.html/js`: User interface and main logic
- `content.js`: Page content extraction and processing
- `libs/`: Third-party libraries (JSZip, jsPDF)

### Key Technologies
- Chrome Extensions Manifest V3
- DOM manipulation and content extraction
- Client-side file generation and compression
- Multi-format text processing

## License

MIT License - See LICENSE file for details

## Contributing

Issues and Pull Requests are welcome!

---

**Note**: This extension is for personal learning and research purposes. Please comply with Google NotebookLM's terms of service.