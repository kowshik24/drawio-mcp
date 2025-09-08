#!/usr/bin/env node

/**
 * Test server to generate installation links for different URL configurations
 * Use this to test your MCP installation links or generate links for public hosting
 */

const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

// Default server URL
const DEFAULT_URL = 'http://localhost:3000/mcp';

// Handle command line arguments
const args = process.argv.slice(2);
let serverUrl = DEFAULT_URL;

// Parse URL argument
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--url' && i + 1 < args.length) {
    serverUrl = args[i + 1];
    break;
  }
}

// Create a simple endpoint that provides MCP installation information
app.get('/mcp-links', (req, res) => {
  const config = {
    http: {
      url: serverUrl
    }
  };
  
  const encodedConfig = Buffer.from(JSON.stringify(config)).toString('base64');
  
  res.json({
    serverUrl,
    installLinks: {
      cursor: `cursor://anysphere.cursor-deeplink/mcp/install?name=Draw.io%20Diagrams&config=${encodedConfig}`,
      vscode: `vscode://anysphere.vscode-mcp/install?name=Draw.io%20Diagrams&config=${encodedConfig}`
    },
    markdownBadges: {
      cursor: `[![Install in Cursor](https://img.shields.io/badge/Install%20in-Cursor-blue?style=for-the-badge&logo=cursor)](cursor://anysphere.cursor-deeplink/mcp/install?name=Draw.io%20Diagrams&config=${encodedConfig})`,
      vscode: `[![Install in VS Code](https://img.shields.io/badge/Install%20in-VS%20Code-blue?style=for-the-badge&logo=visualstudiocode)](vscode://anysphere.vscode-mcp/install?name=Draw.io%20Diagrams&config=${encodedConfig})`
    },
    cursorConfig: {
      "drawio-diagrams": {
        type: "process",
        description: "Draw.io Diagrams MCP Server",
        process: {
          command: "node",
          args: ["index.js", "serve"]
        }
      }
    }
  });
});

// Start server
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`
=== Draw.io MCP Installation Link Generator ===

Server running at http://localhost:${PORT}
MCP Server URL: ${serverUrl}

To generate installation links, visit:
http://localhost:${PORT}/mcp-links

To use a different MCP server URL:
node link-generator.js --url https://your-public-url.com/mcp

=================================================
`);
});
