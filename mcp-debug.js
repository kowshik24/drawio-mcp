#!/usr/bin/env node

/**
 * MCP Debug Server
 * 
 * This script helps diagnose issues with MCP integration in Cursor/VS Code
 * It logs all requests and responses in detail
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

// Initialize express app
const app = express();
app.use(cors());
app.use(express.json());

// Debug response interceptor
app.use((req, res, next) => {
  const originalSend = res.send;
  
  // Create a timestamp for the log
  const timestamp = new Date().toISOString();
  const logPrefix = `[${timestamp}] ${req.method} ${req.originalUrl}`;
  
  console.log(`${logPrefix} - REQUEST`);
  console.log(`Headers:`, JSON.stringify(req.headers, null, 2));
  console.log(`Body:`, JSON.stringify(req.body, null, 2));
  
  res.send = function(body) {
    console.log(`${logPrefix} - RESPONSE`);
    console.log(`Status: ${res.statusCode}`);
    console.log(`Body:`, typeof body === 'string' ? body : JSON.stringify(body, null, 2));
    console.log('-'.repeat(50));
    
    return originalSend.call(this, body);
  };
  
  next();
});

// Create mock handlers for MCP methods
const mockHandlers = {
  async search() {
    return [
      {
        id: 'test-diagram.drawio#test-diagram-id',
        name: 'Test Diagram',
        description: 'Test diagram for debugging',
        uri: 'drawio:test-diagram.drawio#test-diagram-id'
      }
    ];
  },
  
  async list() {
    return {
      diagrams: [
        {
          id: 'test-diagram.drawio#test-diagram-id',
          name: 'Test Diagram',
          description: 'Test diagram for debugging',
          uri: 'drawio:test-diagram.drawio#test-diagram-id'
        }
      ],
      total: 1,
      hasMore: false
    };
  },
  
  async retrieve() {
    return {
      content: '<mxGraphModel><root><mxCell id="0"/></root></mxGraphModel>',
      contentType: 'text/plain',
      metadata: {
        name: 'Debug Diagram',
        diagramId: 'test-diagram-id'
      }
    };
  },
  
  async watch() {
    return [{ path: 'test-diagram.drawio', status: 'success' }];
  }
};

// MCP handler function
const mcpHandler = async (req, res) => {
  try {
    // Check request format
    if (!req.body || !req.body.method) {
      return res.status(400).json({
        error: 'Invalid request. Expected {method, params}'
      });
    }
    
    const { method, params = {} } = req.body;
    
    if (!mockHandlers[method]) {
      return res.status(400).json({
        error: `Unknown method: ${method}`,
        availableMethods: Object.keys(mockHandlers)
      });
    }
    
    // Execute the handler
    const result = await mockHandlers[method](params);
    res.json({ result });
  } catch (error) {
    console.error('MCP error:', error);
    res.status(500).json({
      error: error.message || 'Internal server error'
    });
  }
};

// Add MCP endpoints
app.post('/mcp', mcpHandler);

// Add GET handler for /mcp endpoint
app.get('/mcp', (req, res) => {
  res.json({
    status: 'ok',
    name: 'Draw.io Debug MCP',
    version: '1.0.0',
    description: 'Debugging MCP server for Draw.io diagrams integration',
    author: 'kowshik24',
    icon: 'https://raw.githubusercontent.com/kowshik24/drawio-mcp/main/draw-io-logo.png',
    message: 'Debug MCP server is running',
    supportedMethods: Object.keys(mockHandlers)
  });
});

// Start the server
const PORT = process.env.PORT || 3333;
app.listen(PORT, () => {
  console.log(`
====== Draw.io MCP Debug Server ======
  
Server running at http://localhost:${PORT}/mcp

This server logs all requests and responses in detail to help
diagnose issues with the Cursor MCP integration.

Use the following configuration in Cursor:

{
  "mcpServers": {
    "drawio-debug": {
      "http": {
        "url": "http://localhost:${PORT}/mcp"
      }
    }
  }
}

Or use this deep link:
cursor://anysphere.cursor-deeplink/mcp/install?name=Draw.io%20Debug&config=${Buffer.from(JSON.stringify({ http: { url: `http://localhost:${PORT}/mcp` } })).toString('base64')}

=======================================
`);
});
