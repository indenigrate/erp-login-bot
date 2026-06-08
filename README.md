# ERP Auto-Login Extension

This browser extension automates the login process for the IIT Kharagpur ERP system. It handles credential injection, security questions, and automatic OTP extraction using a secure Val Town backend. 

The system uses AES-GCM End-to-End Encryption to ensure your OTPs remain secure, even if your Val Town workspace is public.

## Setup Guide

Follow the steps below to configure the backend pipeline, set up email forwarding, and install the browser extension.

<details>
<summary><b>Step 1: Setting up Val Town (Backend)</b></summary>
<br>
Val Town allows you to run lightweight backend code. You can clone the existing project to set up your database, email receiver, and API endpoint instantly.

1. Create a free account at val.town.
2. Navigate to the original project URL: https://www.val.town/x/indenigrate/email-val and click "Fork" to copy the project into your own workspace.
3. Open your new project settings and navigate to Environment Variables.
4. Create a new variable named `OTP_API_TOKEN`. Set its value to a strong, random password. This is required to encrypt your data.
5. Note down your unique Val Town Email Address (found in the `inbox.ts` configuration) and your HTTP API URL (found in the `api.ts` configuration). You will need these later.
</details>

<details>
<summary><b>Step 2: Configuring Email Forwarding</b></summary>
<br>
You must configure your email provider to automatically forward ERP emails to your Val Town workspace. The steps below are for Gmail.

1. Open your Gmail settings and navigate to the "Forwarding and POP/IMAP" tab.
2. Click "Add a forwarding address" and enter your Val Town Email Address.
3. Google will send a confirmation email. The Val Town `inbox.ts` script is designed to intercept this specific confirmation email and forward it back to your primary inbox.
4. Check your primary inbox for the confirmation link and click it to verify the address.
5. In Gmail, navigate to "Filters and Blocked Addresses" and create a new filter.
6. Set the filter criteria to match emails from the ERP system (e.g., matching the sender address and subject line).
7. Set the filter action to "Forward it to" and select your Val Town Email Address.
</details>

<details>
<summary><b>Step 3: Installing the Extension</b></summary>
<br>
1. Open your Chromium-based browser and navigate to `chrome://extensions/`.
2. Enable "Developer mode" using the toggle in the top right corner.
3. Click the "Load unpacked" button.
4. Select the folder containing the extension files on your local machine.
5. The ERP Auto-Login extension icon will now appear in your browser toolbar.
</details>

<details>
<summary><b>Step 4: Extension Configuration</b></summary>
<br>
1. Click the extension icon in your browser toolbar to open the popup menu.
2. Click "Open Settings".
3. In the Credentials section, enter your ERP User ID and Password.
4. In the Security Questions section, enter the exact text of the questions and your corresponding answers.
5. In the Val Town OTP Pipeline section:
   * Paste your HTTP API URL into the Webhook URL field.
   * Paste your `OTP_API_TOKEN` into the Auth Token field.
6. Click Save Configuration.
</details>

## Security Overview

<details>
<summary><b>End-to-End Encryption Architecture</b></summary>
<br>
This system is designed to operate securely on a free, public Val Town account. 

When your Val Town email receiver extracts an OTP, it uses your private `OTP_API_TOKEN` environment variable to encrypt the code using AES-GCM encryption. The plaintext OTP is never saved. The database only stores an encrypted JSON payload.

When the browser extension polls the API endpoint, it receives the encrypted payload and decrypts it locally within your browser using the token provided in the settings. This ensures that unauthorized users monitoring the public database cannot access your OTPs.
</details>
