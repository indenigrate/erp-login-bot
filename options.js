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
    const status = document.getElementById('status');
    status.textContent = 'Configuration saved successfully!';
    setTimeout(() => { status.textContent = ''; }, 3000);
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

document.addEventListener('DOMContentLoaded', restoreOptions);
document.getElementById('saveBtn').addEventListener('click', saveOptions);
