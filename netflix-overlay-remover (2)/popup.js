/**
 * Popup script for Netflix Overlay Remover
 */

document.addEventListener('DOMContentLoaded', () => {
  const refreshBtn = document.getElementById('refreshBtn');
  
  // Refresh button handler
  refreshBtn.addEventListener('click', async () => {
    // Get current active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (tab && tab.url && tab.url.includes('netflix.com')) {
      // Reload the Netflix tab
      chrome.tabs.reload(tab.id);
      
      // Visual feedback
      refreshBtn.textContent = 'Refreshing...';
      refreshBtn.disabled = true;
      
      setTimeout(() => {
        refreshBtn.textContent = 'Refresh Current Tab';
        refreshBtn.disabled = false;
        window.close();
      }, 1000);
    } else {
      // Not on Netflix
      refreshBtn.textContent = 'Not on Netflix';
      setTimeout(() => {
        refreshBtn.textContent = 'Refresh Current Tab';
      }, 2000);
    }
  });
});
