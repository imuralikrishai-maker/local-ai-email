# Daymail

Local dashboard with a unified inbox, tasks, newsletters, cleanup suggestions and optional local AI. The starter opens with nine fictional messages. No OAuth credentials or model downloads are required for the demo.

## Set up with an AI assistant

Download the ZIP, extract it to a new folder and open that folder in a coding assistant with local file access. Paste this prompt.

> Read README.md and AGENTS.md. Set up Daymail on this computer using only the included demo. Explain any installations first. Verify that Sample mode appears and the unified inbox has nine messages across three demo accounts. Stop before connecting accounts, sending data to a model or importing my files.

If your assistant can only chat, ask it to walk you through the commands below. Keep passwords, CVs, email, health records and credentials out of chat.

## Run the demo yourself

Use Python 3.11–3.14 with pip. In the extracted folder on macOS or Linux run

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python app.py
```

On Windows use `py -m venv .venv` and replace `.venv/bin/python` with `.venv\Scripts\python.exe`. Open http://127.0.0.1:8875 in a browser. Stop with Ctrl+C and repeat the last command to restart.

**Check your setup.** Confirm that Sample mode appears and the unified inbox has nine messages across three demo accounts.

## Optional features

For local summaries, install Ollama separately, run `ollama pull qwen3.5:4b` and make sure Ollama is running at 127.0.0.1 port 11434. Reload the dashboard. The inbox still works if the model is offline.

The Accounts page provides Gmail and Outlook setup. Use your own Google Desktop OAuth client with Gmail read-only access or Microsoft public client with delegated Mail.Read and User.Read. Enter credentials directly in the provider workflow. The app keeps its settings, tokens and cache in plaintext in `~/.daymail-starter/`. This is separate from the source folder. Do not share that directory. Disconnect within Accounts and revoke access with the provider when finished. Review cleanup suggestions manually.

## Keep your work private

Use a trusted personal computer. This starter is for local use. Do not expose it through a public tunnel or publish a folder after adding personal data. Keep the clean ZIP separate. If a setup step fails, share only redacted error messages.
