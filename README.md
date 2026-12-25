# ArcticGuardian

A static website that measures download performance to the website itself. Visitors open the page in a browser and select **Run test**. No installation, account, or application download is required.

## Offline workspace

The workspace saves notes and selected files in the browser's local IndexedDB storage. Files up to 25 MiB each can be saved. After the page reports **Offline access ready**, its interface and saved workspace can be opened without a connection on the same browser and device. Speed tests still require internet access.

Browser storage may be cleared or evicted. Keep a separate copy of important files. Saved items are not synced between devices and can be deleted from the workspace.

Select **View** on a saved item to preview notes, PDFs, common raster images, and text files directly from local storage. Previews work offline after the app shell is ready. PDF display depends on the browser's built-in PDF viewer. Text previews show up to 1 MiB. Other file types can be opened using **Download**.

## Local AI assistant

Open **AI assistant** from the left edge and choose the general-purpose Qwen2.5 1.5B model or Qwen2.5-Coder 1.5B. Select **Load local model** while connected. Each model is downloaded separately into browser storage and can require around a gigabyte of data and storage. A WebGPU-capable browser and device are required. Use **Expand** for a wider panel.

Once loaded, the model runs on the device in a Web Worker. Chat messages stay in the tab's memory and are not sent to a hosted AI service. After setup, revisit the site in the same browser and load the saved model to chat offline. Browser storage eviction can require another download. Use **Remove saved model** to reclaim its cached storage.

The assistant can draft and explain code and suggest debugging steps. It cannot execute code or inspect your project automatically. Review and test its output. The bundled WebLLM runtime is provided under the [Apache 2.0 license](public/vendor/WEBLLM-LICENSE.txt).

The chat uses the model tokenizer to budget the 4,096-token context, dropping older turns when needed. Replies can use up to 2,048 tokens, depending on available context. The displayed prompt count includes an estimate for chat-template tokens. Context errors retry with the latest message and a shorter reply limit. GPU errors before any output trigger one local model restart.

## How it works

The browser fetches a 4 MiB sample from the same site and measures elapsed time. The dashboard reports average Mbps, time to response headers, and the sample size. Tests run only when requested.

Results depend on the hosting service, browser, device, and network. They do not isolate Wi-Fi speed or increase available bandwidth. This version does not monitor other devices or detect suspicious activity.

## Publish with GitHub Pages

In the repository settings, open **Pages**, select **Deploy from a branch**, then choose `main` and `/ (root)`. GitHub publishes the site at the URL shown in Pages settings.

## Develop locally

Node.js 20 or newer is needed only for the optional developer tools.

```sh
npm start
npm test
```

Open `http://127.0.0.1:3000` for the local preview. The website itself consists of `index.html` and the files in `public/`. The `src/` directory contains the preview server, and `test/` contains automated checks.

## Lecture Reader

Open **Lecture reader** in the workspace navigation to paste lecture text or
extract selectable text from a local PDF. Read aloud with pause, stop, speed
selection, follow-along highlighting and optional auto-scroll. The text and
speed are saved in this browser. PDF extraction works offline once the app
shell has been cached. Scanned PDFs require text recognition beforehand.
Speech requires an on-device voice supported by the browser.

PDF extraction uses Mozilla PDF.js 6.5.438, distributed under the Apache
License 2.0. The bundled modules retain their original license notices.
