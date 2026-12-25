# Wi-Fi Performance Dashboard

A static website that measures download performance to the website itself. Visitors open the page in a browser and select **Run test**. No installation, account, or application download is required.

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
