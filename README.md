# Wi-Fi Performance Dashboard

A static website that measures download performance to the website itself. Visitors open the page in a browser and select **Run test**. No installation, account, or application download is required.

## Offline workspace

The workspace saves notes and selected files in the browser's local IndexedDB storage. Files up to 25 MiB each can be saved. After the page reports **Offline access ready**, its interface and saved workspace can be opened without a connection on the same browser and device. Speed tests still require internet access.

Browser storage may be cleared or evicted. Keep a separate copy of important files. Saved items are not synced between devices and can be deleted from the workspace.

Select **View** on a saved item to preview notes, PDFs, common raster images, and text files directly from local storage. Previews work offline after the app shell is ready. PDF display depends on the browser's built-in PDF viewer. Text previews show up to 1 MiB. Other file types can be opened using **Download**.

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
