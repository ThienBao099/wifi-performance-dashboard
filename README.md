# Wi-Fi Performance Dashboard

A small local dashboard for measuring real download performance. Built with Node.js and plain HTML, CSS, and JavaScript. No package installation is needed.

## Run locally

1. Install Node.js 20 or newer.
2. Open a terminal in this folder.
3. Run `npm start` or `node src/server.js`.
4. Open `http://127.0.0.1:3000` in your browser.
5. Enter a direct HTTPS file URL you have permission to download and select **Run test**.

Set the `PORT` environment variable to use a different port. For a local file server, HTTP URLs on `localhost` and `127.0.0.1` also work. Redirects are rejected, so use the final file URL.

## What the results mean

- **Download speed** is the number of bytes read divided by total elapsed time, expressed in decimal megabits per second. It includes time waiting for the response.
- **Response time** measures the time until HTTP response headers arrive. It includes connection setup and server processing.
- **Downloaded** is the amount read, capped at 10 MiB. Tests time out after 15 seconds.

Results depend on the file server, network congestion, and other traffic. This measures the computer's path to that server, including Wi-Fi when connected over Wi-Fi. It does not measure the Wi-Fi link in isolation. Compare several runs under similar conditions. Try moving closer to the router or pausing your own large downloads and repeat the test.

## Project structure

- `src/server.js` serves the dashboard locally and handles test requests.
- `src/speed-test.js` downloads a bounded sample and calculates results.
- `public/` contains the interface and its styles.
- `test/` contains automated tests using Node's built-in test runner.

Run `npm test` to check the project.

## Scope

The app runs tests only when requested. It does not change router settings, reserve bandwidth, or increase the internet capacity available to a user. It does not monitor other devices or detect suspicious activity. See [Product notes](PRODUCT.md) for the concept and development scope.
