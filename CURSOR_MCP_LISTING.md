# Draw.io Diagrams MCP - Cursor MCP Board Listing

Here's all the information you need to list your Draw.io MCP server on the Cursor MCP board.

## MCP Listing Information

| Field | Value |
| ----- | ----- |
| Name | Draw.io Diagrams MCP |
| Description | This MCP server integrates with Draw.io diagrams, allowing you to search, view, and interact with your diagrams directly from Cursor and VS Code. Seamlessly access your architecture diagrams, flowcharts, and visual documentation without leaving your code editor. |
| Cursor Deep Link | `cursor://anysphere.cursor-deeplink/mcp/install?name=Draw.io%20Diagrams&config=eyJodHRwIjp7InVybCI6Imh0dHA6Ly9sb2NhbGhvc3Q6MzAwMC9tY3AifX0=` (Note: This link is for local installation, when hosting publicly you should update it) |
| Link to installation instructions | https://github.com/kowshik24/drawio-mcp#installation |
| Author | kowshik24 |
| Repository | https://github.com/kowshik24/drawio-mcp |
| Icon URL | https://raw.githubusercontent.com/kowshik24/drawio-mcp/main/draw-io-logo.png |

## For Public Hosting

If you want to host this MCP server publicly instead of running it locally, you'll need to:

1. Deploy the server to a publicly accessible URL
2. Update the installation links to use that URL
3. Update the README badges

### Generating Installation Links for Public URL

Replace `https://your-public-url.com/mcp` with your actual public URL:

```javascript
const config = {
  http: {
    url: "https://your-public-url.com/mcp"
  }
};

const encodedConfig = Buffer.from(JSON.stringify(config)).toString('base64');
console.log(`Cursor: cursor://anysphere.cursor-deeplink/mcp/install?name=Draw.io%20Diagrams&config=${encodedConfig}`);
```

## Notes for Cursor MCP Board Submission

When submitting to the Cursor MCP Board, remember to:

1. Make sure your server is publicly accessible or provide clear instructions for local setup
2. Test all functionality to ensure it works as expected
3. Update all URLs to point to your repository and public hosting if available
4. Include screenshots or a demo video if possible
