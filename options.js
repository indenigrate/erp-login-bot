// Saves options to chrome.storage
function saveOptions() {
  const config = {
    userId: document.getElementById('userId').value.trim(),
    password: document.getElementById('password').value,
    valTownUrl: document.getElementById('valTownUrl').value.trim(),
    valTownToken: document.getElementById('valTownToken').value.trim(),
    q1: document.getElementById('q1').value.trim(),
    a1: document.getElementById('a1').value.trim(),
    q2: document.getElementById('q2').value.trim(),
    a2: document.getElementById('a2').value.trim(),
    q3: document.getElementById('q3').value.trim(),
    a3: document.getElementById('a3').value.trim()
  };

  chrome.storage.local.set(config, () => {
    showToast('Configuration saved successfully!');
  });
}

// Restores form state using the preferences stored in chrome.storage
function restoreOptions() {
  chrome.storage.local.get(null, (items) => {
    if (items.userId) document.getElementById('userId').value = items.userId;
    if (items.password) document.getElementById('password').value = items.password;
    if (items.valTownUrl) document.getElementById('valTownUrl').value = items.valTownUrl;
    if (items.valTownToken) document.getElementById('valTownToken').value = items.valTownToken;
    if (items.q1) document.getElementById('q1').value = items.q1;
    if (items.a1) document.getElementById('a1').value = items.a1;
    if (items.q2) document.getElementById('q2').value = items.q2;
    if (items.a2) document.getElementById('a2').value = items.a2;
    if (items.q3) document.getElementById('q3').value = items.q3;
    if (items.a3) document.getElementById('a3').value = items.a3;
  });
}

// Toast notification logic
let toastTimeout;
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
}

// Password visibility toggle logic
function setupPasswordToggles() {
  const toggles = document.querySelectorAll('.toggle-password');
  
  toggles.forEach(toggle => {
    toggle.addEventListener('click', function() {
      const targetId = this.getAttribute('data-target');
      const input = document.getElementById(targetId);
      const icon = this.querySelector('svg');
      
      if (input.type === 'password') {
        input.type = 'text';
        // Change icon to eye-off (crossed out eye)
        icon.innerHTML = '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line>';
      } else {
        input.type = 'password';
        // Change icon back to normal eye
        icon.innerHTML = '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>';
      }
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  restoreOptions();
  setupPasswordToggles();
});

document.getElementById('saveBtn').addEventListener('click', saveOptions);
