# Troubleshooting Guide for Draw.io MCP Integration

If you're experiencing issues with the Draw.io MCP integration in Cursor or VS Code, this guide will help you diagnose and fix common problems.

## Common Issues and Solutions

### "No tools or prompts" in Cursor

If Cursor shows "No tools or prompts" when trying to use the MCP server:

1. **Verify the server is running**
   ```bash
   # Check if the server is running on port 3000
   lsof -i :3000
   # Or if you're using a different port, replace 3000 with your port number
   ```

2. **Test basic API connectivity**
   ```bash
   # Test the GET endpoint
   curl http://localhost:3000/mcp
   
   # Test the POST endpoint with the list method
   curl -X POST http://localhost:3000/mcp \
     -H "Content-Type: application/json" \
     -d '{"method":"list","params":{}}'
   ```

3. **Verify Cursor MCP configuration**
   - Check that the URL in your Cursor configuration matches the server URL
   - Try using the HTTP URL configuration instead of the command-based configuration
   - Use the one-click installation link from the console output

4. **Try the debug server**
   ```bash
   # Start the debug server
   node mcp-debug.js
   
   # In a new terminal, test the debug server
   curl http://localhost:3333/mcp
   ```

5. **Check for URI format issues**
   ```bash
   # Run the URI test script
   node uri-test.js
   ```

6. **Restart Cursor**
   - Sometimes Cursor needs to be restarted to detect changes in the MCP configuration

### Server Crashes or Errors

If the server crashes or shows errors:

1. **Check for port conflicts**
   ```bash
   # Check if something else is using the port
   lsof -i :3000
   ```

2. **Look for syntax errors**
   ```bash
   # Run with Node.js validation
   node --check index.js
   ```

3. **Check logs for errors**
   ```bash
   # Run in debug mode for detailed logs
   node debug-server.js
   ```

### No Diagrams Found

If no diagrams are found:

1. **Scan the workspace**
   ```bash
   # Scan the current directory recursively
   curl "http://localhost:3000/mcp/scan?recursive=true"
   ```

2. **Check the diagram cache**
   ```bash
   # Check statistics about cached diagrams
   curl http://localhost:3000/mcp/stats
   ```

3. **Ensure you have at least one .drawio file**
   ```bash
   # Create a test diagram if needed
   echo '<mxfile><diagram id="1" name="Test">7ZhLb9swDMc/jY8FbCdNcmyarRuGDcOKYT16MmOrtihZ8mT56acHJb/irEOzZVsPg0P+JYqS+ZNiJ+EyK28lyZPPIqY8CcZxmYRXSRDMwhn8a8OuMkSTsDIkkuLKZDWGFX2ixjg21oLGtGg5KiG4onlrjATnNFItG5FSbNtuG8Hbs+YkoT3DKiK8b/1GY5VU1otg3tg/UJok9cyT2aJqyUjtrFeRJyQW+wNTeJ2ES SnEoZRtaJRa0ZwNDZetjvVqJrv8vHlsrOdzFkFIdniKfhi5T6UEwraiWblam4jGnE7ToB dmdMVn3Q6PtY9bV2psNQySbhFLcJiIMtKy7KfQj+Uk0aKET3t6x1I3HhCb5ObIHQ6oxCCR24qYi9r4kIJJ+4aFiqVIaZqpnvxlLgoeUx2kMZj3CVV0lZNIt+6h1MCWqIzD0wSKm1zwjeTkgUqF2qZXnCYcbErPgCuRkcjYwJWLjSjVAOuEwnMjeDVrXbD88kEA1BGBifM44prR8DS30IJGkUnZPc1 V3WS3dPk8f4NsAZCFx5KduZLNe5L9ojXeZBCNin2CabwB1h4Be0nPivvGYLn8QLlUJ0hH7Xmz8vG7QOGF7SfI3Q44M0Rn3sUM+oIdgHL6rmAqoTFAxldmKBfvDpaLt4Jl3hKswy0ym2V5ISUVJNLaMsBQXNBSXyuLrNcLvY1r3Dknj7v3uV6vmOFat/VyxTe9d9SBRKrMqJUHcR4kin0ymPf3Wv+iGM77gmXYJGa4vn7C9QLqujqgFk5Lspbsvae/XM5PaXXmHqnJ0K0un149vPSnec0LKZ79A46Ppme7Wa/vG33XyV DK5z9Fzv6XVqjROdK+B0a/aPT3Sye6Qeu4veuiudx3fxgvppf1YR02k1/+12/h3lvjHCfu byTVnk4CUFGrMxDxKCj0yw6tRcGj4AUygEqSvpCBFsN4qTWEVDSrFn5SgcvFiNPXpVo5G /6sRrf7GZ/n2V4I2J9bo9FfZ+iIPVDW+72qcm++ooXXPwA=</diagram></mxfile>' > test-diagram.drawio
   ```

## Advanced Diagnostic Tools

### Debug Server

For detailed request/response logging, use the debug server:

```bash
node mcp-debug.js
```

The debug server runs on port 3333 by default and logs all requests and responses in detail.

### Cursor Debug Server

For specialized Cursor integration testing:

```bash
node cursor-debug.js
```

The Cursor debug server runs on port 3456 and is specifically designed to test Cursor integration issues.

### URI Format Testing

To test different URI formats:

```bash
node uri-test.js
```

This helps identify which URI format works best for integration.

## Common Configuration Issues

### 1. URI Format

Make sure your URIs follow the format:

```
drawio:/path/to/file.drawio#diagramId
```

Note: No double or triple slashes after `drawio:`. This is a common issue that causes MCP tools to fail.

### 2. File Paths

- Use absolute paths for files
- Avoid spaces and special characters in paths
- Make sure permissions are set correctly

### 3. MCP Configuration

Make sure your Cursor MCP configuration is correct:

```json
{
  "mcpServers": {
    "drawio": {
      "http": {
        "url": "http://localhost:3000/mcp"
      }
    }
  }
}
```

Or for command-based configuration:

```json
{
  "mcpServers": {
    "drawio": {
      "command": "node",
      "args": [
        "/path/to/drawio-mcp/index.js",
        "serve"
      ]
    }
  }
}
```

## Getting Help

If you continue to have issues:

1. Run the diagnostic tools mentioned above
2. Check the server logs for errors
3. Try the debug server to see detailed request/response logs
4. Open an issue on GitHub with the logs and error messages
