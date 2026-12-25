# Product notes

## Concept

The dashboard helps public Wi-Fi users and homeowners understand their own download performance. A user runs a test, sees a concise result, and can compare measurements after making ordinary changes such as moving closer to the router or pausing their own downloads.

## Architecture

The browser displays a local interface. A Node.js process on the same computer fetches a user-selected file and measures elapsed time and bytes received. The process returns the result to the interface. The app does not store test history or require an account.

## MVP

The first version supports desktop computers with Node.js, manual download tests, response timing, and a responsive interface. It limits each sample to 10 MiB and 15 seconds. A phone can view the interface only if the application is separately hosted, which this version does not support.

## Differentiation

The main advantage is a simple, account-free workflow with understandable measurements and practical comparison tips. The app makes no promises about extra bandwidth. Future performance work could include a controlled test file service, opt-in local history, and clearer comparisons across repeated runs.

The original concept also mentioned identifying suspicious network activity. That feature is outside this implementation.
