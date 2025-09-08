# Cursor MCP Integration Guide

This guide will help you properly set up the Draw.io MCP server with Cursor.

## Common Issues & Solutions

### Error: "Server drawio-diagrams must have either a command (for stdio) or url (for SSE)"

This error can occur for several reasons:

1. **Incorrect server name** - The server name in Cursor's configuration must match exactly what the server expects
2. **Server not running** - The MCP server must be running before Cursor can connect to it
3. **Port mismatch** - The port specified in the configuration must match the server's port

## Setup Guide

### Step 1: Start the MCP Server

First, make sure the server is running:

```bash
cd /path/to/drawio-mcp
npm run serve
```

Verify it's running by visiting http://localhost:3000/mcp in your browser or using curl:

```bash
curl http://localhost:3000/mcp
```

### Step 2: Configure Cursor

There are two methods to configure Cursor:

#### Method A: Command-based Configuration (Recommended)

1. Open Cursor's settings (Gear icon > Settings)
2. Go to the MCP section
3. Click "Open JSON" or "Edit in settings.json"
4. Add this configuration:

```json
{
  "mcpServers": {
    "drawio-diagrams": {
      "command": "/path/to/node",
      "args": [
        "/path/to/drawio-mcp/index.js",
        "serve"
      ]
    }
  }
}
```

Replace `/path/to/node` with your Node.js path (e.g., `/home/kowshik/.nvm/versions/node/v22.12.0/bin/node`) and `/path/to/drawio-mcp` with the actual path to the project.

#### Method B: URL-based Configuration

```json
{
  "mcpServers": {
    "drawio-diagrams": {
      "http": {
        "url": "http://localhost:3000/mcp"
      }
    }
  }
}
```

### Step 3: Restart Cursor

After saving your configuration, completely restart Cursor:

1. Close all Cursor windows
2. Make sure there are no Cursor processes running
3. Start Cursor again

### Step 4: Verify Connection

To verify the MCP is working correctly:

1. Open a project in Cursor
2. Open the command palette (Ctrl+Shift+P or Cmd+Shift+P)
3. Type "MCP" and select "MCP: Show Tools"
4. You should see "Draw.io Diagrams" in the list

## Troubleshooting

If you're still having issues:

### Check Server Logs

Look for errors in the server console output. Common issues include:

- Port already in use
- Missing dependencies
- Incorrect file paths

### Debug with curl

Test the API endpoints directly:

```bash
curl -X POST http://localhost:3000/mcp -H "Content-Type: application/json" -d '{"method":"list","params":{}}'
```

You should get a successful response with a list of diagrams.

### Try the Debug Servers

Use one of the included debug servers for more detailed logs:

```bash
# For general debugging
node debug-server.js

# For Cursor-specific debugging
node cursor-debug.js
```

### Check URI Format

If diagrams aren't showing up correctly, verify the URI format with:

```bash
node uri-test.js
```

### Final Checklist

- Server is running on the expected port
- Configuration in Cursor exactly matches what's expected
- Server name in configuration is exactly "drawio-diagrams" (case-sensitive)
- No conflicting MCP configurations in Cursor
- Cursor has been fully restarted after configuration changes
