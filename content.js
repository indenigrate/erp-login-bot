// --- HELPER FUNCTIONS ---
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// --- STATE MACHINE ---
async function runAutoLoginPipeline(config) {
  console.log("[ERP Bot] Initiating auto-login sequence...");

  // Build the questions dictionary from the loaded config
  const secretAnswers = {};
  if (config.q1 && config.a1) secretAnswers[config.q1] = config.a1;
  if (config.q2 && config.a2) secretAnswers[config.q2] = config.a2;
  if (config.q3 && config.a3) secretAnswers[config.q3] = config.a3;

  // STATE 1: Find inputs & inject credentials
  const idInput = document.getElementById('user_id');
  const passInput = document.getElementById('password');
  const answerInput = document.getElementById('answer');
  const questionLabel = document.getElementById('question');
  const sendOtpBtn = document.getElementById('getotp');
  const otpInput = document.getElementById('email_otp1');
  const signInBtn = document.getElementById('loginFormSubmitButton');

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
  idInput.dispatchEvent(new Event('blur', { bubbles: true })); 

  // STATE 2: Wait for the Security Question to load
  // STATE 2: Wait for the Security Question to load
  console.log("[ERP Bot] Waiting for security question...");
  let detectedQuestion = null;
  
  for (let i = 0; i < 20; i++) { 
    await sleep(500);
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
    console.error(`[ERP Bot] Mismatch. ERP is showing: "${questionLabel ? questionLabel.innerText : 'Nothing'}"`);
    return;
  }

  // STATE 3: Answer & Request OTP
  console.log(`[ERP Bot] Question detected: "${detectedQuestion}".`);
  answerInput.value = secretAnswers[detectedQuestion];
  answerInput.dispatchEvent(new Event('input', { bubbles: true }));

  await sleep(300);

  if (sendOtpBtn && !sendOtpBtn.disabled) {
    console.log("[ERP Bot] Requesting OTP...");
    sendOtpBtn.click();
  } else {
    console.error("[ERP Bot] Send OTP button unavailable.");
    return;
  }

  // STATE 4: Poll Val Town for OTP
  // STATE 4: Poll Val Town for OTP
  if (!config.valTownUrl) {
    console.error("[ERP Bot] Val Town URL not configured in settings.");
    return;
  }

  console.log("[ERP Bot] Polling Val Town endpoint for OTP...");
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
          finalOtp = data.code;
          console.log(`[ERP Bot] Successfully extracted code: ${finalOtp} (Expires in: ${Math.round(data.expiresInMs / 1000)}s)`);
          break;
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
  otpInput.value = finalOtp;
  otpInput.dispatchEvent(new Event('input', { bubbles: true }));

  await sleep(300);

  if (signInBtn) {
    signInBtn.click();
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
