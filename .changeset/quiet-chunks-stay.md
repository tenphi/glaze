---
'@tenphi/glaze': patch
---

The library no longer imports `node:module`, which 3.5.0 and 3.5.1 did through a build chunk shared with the `glaze` bin. A browser bundle builds again in webpack 5, and Vite no longer warns that it externalized `node:module`.
