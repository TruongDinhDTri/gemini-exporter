document.addEventListener('DOMContentLoaded', () => {
  const exportMdBtn = document.getElementById('exportMdBtn');
  const exportTxtBtn = document.getElementById('exportTxtBtn');
  const statusEl = document.getElementById('status');

  // Hàm xử lý chung cho cả 2 nút
  async function handleExport(format) {
    const fileExtension = format === 'markdown' ? 'md' : 'txt';
    const mimeType = format === 'markdown' ? 'text/markdown' : 'text/plain';
    
    try {
      statusEl.textContent = "🌸 Analyzing beautiful thoughts...";
      
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab.url.includes("gemini.google.com")) {
        statusEl.textContent = "❌ Oops! Open Gemini first.";
        return;
      }

      // Inject script to get content
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: scrapeGeminiChat
      });

      const content = results[0].result;
      
      if (!content) {
        statusEl.textContent = "🍃 It's empty here...";
        return;
      }

      // Create filename with timestamp
      const date = new Date();
      const timestamp = `${date.getFullYear()}-${(date.getMonth()+1).toString().padStart(2,'0')}-${date.getDate().toString().padStart(2,'0')}_${date.getHours().toString().padStart(2,'0')}-${date.getMinutes().toString().padStart(2,'0')}`;
      const filename = `gemini-chat_${timestamp}.${fileExtension}`;

      // Trigger download
      // Using chrome.downloads API for better file handling
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);

      await chrome.downloads.download({
        url: url,
        filename: filename,
        saveAs: true // Ask user where to save (optional, remove if you want auto-save)
      });

      statusEl.textContent = `✨ Saved as .${fileExtension}! Enjoy.`;
      
      // Clean up URL object after a short delay
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      
    } catch (err) {
      console.error(err);
      statusEl.textContent = "💔 Something went wrong.";
    }
  }

  // Gán sự kiện cho nút
  exportMdBtn.addEventListener('click', () => handleExport('markdown'));
  exportTxtBtn.addEventListener('click', () => handleExport('text'));
});


// Hàm chạy bên trong trang Gemini để lấy nội dung (Giữ nguyên)
function scrapeGeminiChat() {
  const turns = document.querySelectorAll('user-query, model-response');
  if (turns.length === 0) return null;

  let content = "";
  const separator = "\n" + "=".repeat(40) + "\n\n";

  turns.forEach(turn => {
    const isUser = turn.tagName.toLowerCase() === 'user-query';
    
    let contentEl = isUser 
      ? turn.querySelector('.query-content') 
      : turn.querySelector('.message-content, .markdown');

    if (contentEl) {
      let text = contentEl.innerText.trim();
      
      if (isUser) {
        content += `👤 USER:\n${text}\n\n`;
      } else {
        content += `✨ GEMINI:\n${text}\n\n`;
      }
      content += separator;
    }
  });

  content += `\nExported on ${new Date().toLocaleString()}`;
  return content;
}
