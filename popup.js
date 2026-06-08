document.addEventListener('DOMContentLoaded', () => {
  const statusDot = document.getElementById('statusDot');
  const statusText = document.getElementById('statusText');
  const openSettingsBtn = document.getElementById('openSettingsBtn');

  // Check if fully configured
  chrome.storage.local.get(null, (config) => {
    const isConfigured = config.userId && config.password;
    if (isConfigured) {
      statusDot.className = 'dot ready';
      statusText.textContent = 'Ready to Login';
      statusText.style.color = 'var(--success)';
    } else {
      statusDot.className = 'dot error';
      statusText.textContent = 'Setup Required';
      statusText.style.color = 'var(--error)';
    }
  });

  openSettingsBtn.addEventListener('click', () => {
    if (chrome.runtime.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.open(chrome.runtime.getURL('options.html'));
    }
  });
});
