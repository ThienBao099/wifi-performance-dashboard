# Product notes

## Concept

The dashboard helps visitors compare their connection performance in different locations using a simple browser-based test.

## Architecture

GitHub Pages serves static HTML, CSS, JavaScript, and a sample file. The browser measures the time required to fetch the sample and displays the result. There is no application server or account system.

## MVP and differentiation

The first version provides a responsive interface, manual download tests, and clear timing information. Its simple workflow works on desktop and mobile browsers. Results describe the path to the hosting service and may vary with its delivery network.

The original concept also mentioned suspicious network activity. That feature is outside this implementation.
