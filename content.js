// --- HELPER FUNCTIONS ---
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Suppress native alerts so they don't block the automated flow
const script = document.createElement('script');
script.textContent = `
  window.alert = function(msg) {
    console.log('[ERP Bot] Suppressed page alert: ' + msg);
  };
`;
(document.head || document.documentElement).appendChild(script);
script.remove();

// UI Toast Notification
function showStatus(message, isError = false) {
  let toast = document.getElementById('erp-bot-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'erp-bot-toast';
    toast.style.cssText = `
      position: fixed;
      bottom: 24px;
      right: 24px;
      background: #18181b;
      color: #f4f4f5;
      padding: 12px 20px;
      border-radius: 8px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      font-size: 14px;
      font-weight: 500;
      z-index: 999999;
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.3), 0 4px 6px -2px rgba(0, 0, 0, 0.15);
      border: 1px solid #3f3f46;
      border-left: 4px solid #6366f1;
      transition: all 0.3s ease;
      display: flex;
      align-items: center;
      gap: 8px;
    `;
    document.body.appendChild(toast);
  }
  
  toast.style.borderLeftColor = isError ? '#ef4444' : '#6366f1';
  toast.innerHTML = `
    <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:${isError ? '#ef4444' : '#6366f1'}"></span>
    ${message}
  `;
}

async function decryptOtp(encryptedHex, ivHex, token) {
  try {
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
    const key = await crypto.subtle.importKey("raw", hash, "AES-GCM", false, ["decrypt"]);
    
    // Convert hex to Uint8Array
    const iv = new Uint8Array(ivHex.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
    const encrypted = new Uint8Array(encryptedHex.match(/.{1,2}/g).map(byte => parseInt(byte, 16)));
    
    const decryptedBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, encrypted);
    return new TextDecoder().decode(decryptedBuf);
  } catch (err) {
    console.error("[ERP Bot] Decryption failed:", err);
    return null;
  }
}

// --- STATE MACHINE ---
async function runAutoLoginPipeline(config) {
  console.log("[ERP Bot] Initiating auto-login sequence...");
  showStatus("Initiating Auto-Login...");

  // Build the questions dictionary from the loaded config
  const secretAnswers = {};
  if (config.q1 && config.a1) secretAnswers[config.q1] = config.a1;
  if (config.q2 && config.a2) secretAnswers[config.q2] = config.a2;
  if (config.q3 && config.a3) secretAnswers[config.q3] = config.a3;

  // STATE 1: Find inputs & inject credentials
  const idInput = document.getElementById('user_id');
  const passInput = document.getElementById('password');

  if (!idInput || !passInput) {
    console.log("[ERP Bot] Form not fully loaded. Waiting...");
    setTimeout(() => runAutoLoginPipeline(config), 1000);
    return;
  }

  // Inject ID and Password
  idInput.value = config.userId;
  passInput.value = config.password;
  
  // Trigger ERP's XHR fetch
  idInput.dispatchEvent(new Event('input', { bubbles: true }));
  idInput.dispatchEvent(new Event('change', { bubbles: true }));
  idInput.dispatchEvent(new Event('blur', { bubbles: true })); 

  console.log("[ERP Bot] Waiting 1.5s for ERP AJAX to settle...");
  await sleep(1500);

  // STATE 2: Wait for the Security Question to load
  console.log("[ERP Bot] Waiting for security question...");
  showStatus("Waiting for security question...");
  let detectedQuestion = null;
  
  for (let i = 0; i < 20; i++) { 
    await sleep(500);
    const questionLabel = document.getElementById('question');
    const rawQuestionText = questionLabel ? questionLabel.innerText : "";
    
    // Normalize the live ERP text: lowercase and remove ALL extra spaces
    const normalizedLiveText = rawQuestionText.toLowerCase().replace(/\s+/g, ' ').trim();
    
    if (normalizedLiveText) {
      // Loop through your saved questions to see if any match the normalized text
      for (const [savedQuestion, savedAnswer] of Object.entries(secretAnswers)) {
        const normalizedSavedText = savedQuestion.toLowerCase().replace(/\s+/g, ' ').trim();
        
        // If the live text contains your saved text (or vice versa), it's a match
        if (normalizedLiveText.includes(normalizedSavedText) || normalizedSavedText.includes(normalizedLiveText)) {
          detectedQuestion = savedQuestion; // Keep the original key to grab the answer
          break;
        }
      }
    }
    
    if (detectedQuestion) break;
  }

  if (!detectedQuestion) {
    // This console log will now print EXACTLY what the ERP is showing so you can debug
    const finalQuestionLabel = document.getElementById('question');
    const msg = `Mismatch. ERP is showing: "${finalQuestionLabel ? finalQuestionLabel.innerText : 'Nothing'}"`;
    console.error(`[ERP Bot] ${msg}`);
    showStatus(msg, true);
    return;
  }

  // STATE 3: Answer & Request OTP
  console.log(`[ERP Bot] Question detected: "${detectedQuestion}".`);
  showStatus("Answering security question...");
  const answerInput = document.getElementById('answer');
  if (answerInput) {
    answerInput.value = secretAnswers[detectedQuestion];
    answerInput.dispatchEvent(new Event('input', { bubbles: true }));
    answerInput.dispatchEvent(new Event('change', { bubbles: true }));
    answerInput.dispatchEvent(new Event('blur', { bubbles: true }));
  }

  await sleep(300);

  // Fetch baseline OTP timestamp BEFORE clicking send OTP
  let baselineOtpTime = 0;
  if (config.valTownUrl) {
    console.log("[ERP Bot] Fetching baseline OTP timestamp...");
    try {
      const fetchOptions = config.valTownToken 
        ? { headers: { "Authorization": `Bearer ${config.valTownToken}` } } 
        : {};
      const res = await fetch(config.valTownUrl, fetchOptions);
      if (res.ok) {
        const data = await res.json();
        if (data.code && data.createdAt) {
          baselineOtpTime = data.createdAt;
          console.log(`[ERP Bot] Baseline OTP time set: ${baselineOtpTime}`);
        }
      } else {
        console.log(`[ERP Bot] Baseline OTP fetch returned status: ${res.status}`);
      }
    } catch (err) {
      console.log("[ERP Bot] Baseline OTP fetch error, ignoring...");
    }
  }

  const sendOtpBtn = document.getElementById('getotp');
  if (sendOtpBtn && !sendOtpBtn.disabled) {
    console.log("[ERP Bot] Requesting OTP...");
    showStatus("Requesting OTP...");
    sendOtpBtn.click();
  } else {
    console.error("[ERP Bot] Send OTP button unavailable.");
    showStatus("Error: Send OTP button unavailable", true);
    return;
  }

  // STATE 4: Poll Val Town for OTP
  if (!config.valTownUrl) {
    console.error("[ERP Bot] Val Town URL not configured in settings.");
    showStatus("Error: Val Town URL not configured", true);
    return;
  }

  console.log("[ERP Bot] Polling Val Town endpoint for OTP...");
  showStatus("Waiting for OTP from Val Town...");
  let finalOtp = null;

  for (let i = 0; i < 15; i++) { // Poll every 2s for 30s
    await sleep(2000);
    try {
      // Updated to match your Authorization: Bearer format
      const fetchOptions = config.valTownToken 
        ? { headers: { "Authorization": `Bearer ${config.valTownToken}` } } 
        : {};

      const res = await fetch(config.valTownUrl, fetchOptions);
      if (res.ok) {
        const data = await res.json();
        if (data.code) {
          if (data.createdAt > baselineOtpTime) {
            let finalOtpCandidate = data.code;
            
            // Check if it's an encrypted JSON payload
            if (finalOtpCandidate.startsWith("{") && finalOtpCandidate.includes("encryptedHex")) {
              console.log("[ERP Bot] Detected encrypted OTP payload, decrypting...");
              try {
                const encData = JSON.parse(finalOtpCandidate);
                const decrypted = await decryptOtp(encData.encryptedHex, encData.ivHex, config.valTownToken);
                if (decrypted) {
                  finalOtpCandidate = decrypted;
                } else {
                  console.error("[ERP Bot] Decryption resulted in null.");
                  break; // Stop if decryption fails to avoid looping with bad data
                }
              } catch (e) {
                console.error("[ERP Bot] Failed to parse/decrypt payload", e);
                break;
              }
            }

            finalOtp = finalOtpCandidate;
            console.log(`[ERP Bot] Successfully extracted NEW code: ${finalOtp} (Expires in: ${Math.round(data.expiresInMs / 1000)}s)`);
            showStatus(`OTP Received! Signing in...`);
            break;
          } else {
            console.log("[ERP Bot] Found old OTP, waiting for a new one...");
            showStatus("Waiting for a fresh OTP...");
          }
        }
      } else if (res.status === 404) {
         console.log("[ERP Bot] Waiting for new OTP to arrive in inbox...");
      } else if (res.status === 401) {
         console.error("[ERP Bot] Unauthorized. Check your Val Town API Token in settings.");
         break;
      }
    } catch (err) {
      console.log("[ERP Bot] Fetch error, retrying...");
    }
  }

  // STATE 5: Inject OTP & Sign In
  console.log(`[ERP Bot] OTP received: ${finalOtp}. Signing in!`);
  const otpInput = document.getElementById('email_otp1');
  if (otpInput) {
    otpInput.value = finalOtp;
    otpInput.dispatchEvent(new Event('input', { bubbles: true }));
  }

  await sleep(300);

  const signInBtn = document.getElementById('loginFormSubmitButton');
  if (signInBtn) {
    showStatus("Login complete!");
    signInBtn.click();
    
    // Hide toast after 3s
    setTimeout(() => {
      const toast = document.getElementById('erp-bot-toast');
      if (toast) toast.remove();
    }, 3000);
  }
}

// Bootstrap the extension: Load settings, then run
function initialize() {
  // Use standard Promise/Callback logic for cross-browser storage extraction
  chrome.storage.local.get(null, (config) => {
    if (!config.userId || !config.password) {
      console.log("[ERP Bot] Extension not configured. Please open extension options.");
      return;
    }
    runAutoLoginPipeline(config);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initialize);
} else {
  initialize();
}
