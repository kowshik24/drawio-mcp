#!/usr/bin/env node

/**
 * Cursor Debug Script for MCP Integration
 * 
 * This script helps diagnose issues with Cursor MCP integration.
 * It provides a special endpoint that simulates basic MCP behavior
 * with extra verbose logging and error handling.
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const http = require('http');

// Initialize express app
const app = express();
app.use(cors());
app.use(express.json());

// Debug logging middleware
app.use((req, res, next) => {
  const logEntry = {
    timestamp: new Date().toISOString(),
    method: req.method,
    url: req.originalUrl,
    headers: req.headers,
    body: req.body,
    query: req.query
  };
  
  console.log('\n========== INCOMING REQUEST ==========');
  console.log(`${logEntry.timestamp} ${logEntry.method} ${logEntry.url}`);
  console.log('Headers:', JSON.stringify(logEntry.headers, null, 2));
  
  if (req.body && Object.keys(req.body).length > 0) {
    console.log('Body:', JSON.stringify(req.body, null, 2));
  }
  
  if (req.query && Object.keys(req.query).length > 0) {
    console.log('Query:', JSON.stringify(req.query, null, 2));
  }
  
  // Capture the original send
  const originalSend = res.send;
  
  res.send = function(body) {
    console.log('\n========== OUTGOING RESPONSE ==========');
    console.log(`Status: ${res.statusCode}`);
    
    try {
      const parsedBody = typeof body === 'string' ? JSON.parse(body) : body;
      console.log('Response Body:', JSON.stringify(parsedBody, null, 2));
    } catch (e) {
      console.log('Response Body (raw):', body);
    }
    
    console.log('=========================================\n');
    return originalSend.call(this, body);
  };
  
  next();
});

// Define mock handlers for basic MCP methods
const mockMethods = {
  async list() {
    console.log('Executing list method...');
    return {
      diagrams: [
        {
          id: 'cursor-debug-diagram-1',
          name: 'Cursor Debug Diagram 1',
          description: 'Test diagram for Cursor debugging',
          uri: 'drawio:test-diagram-1.drawio'
        },
        {
          id: 'cursor-debug-diagram-2',
          name: 'Cursor Debug Diagram 2',
          description: 'Another test diagram for Cursor debugging',
          uri: 'drawio:test-diagram-2.drawio'
        }
      ],
      total: 2,
      hasMore: false
    };
  },
  
  async search() {
    console.log('Executing search method...');
    return [
      {
        id: 'cursor-debug-diagram-1',
        name: 'Cursor Debug Diagram 1',
        description: 'Test diagram for Cursor debugging',
        uri: 'drawio:test-diagram-1.drawio'
      }
    ];
  },
  
  async retrieve() {
    console.log('Executing retrieve method...');
    return {
      content: '<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="2" value="Cursor Debug Test" style="rounded=1;whiteSpace=wrap;html=1;" vertex="1" parent="1"><mxGeometry x="350" y="230" width="120" height="60" as="geometry"/></mxCell></root></mxGraphModel>',
      contentType: 'text/plain',
      metadata: {
        name: 'Cursor Debug Diagram',
        diagramId: 'cursor-debug-diagram-1'
      }
    };
  },
  
  async watch() {
    console.log('Executing watch method...');
    return [{ path: 'test-diagram.drawio', status: 'success' }];
  }
};

// Define the MCP handler
const mcpHandler = async (req, res) => {
  try {
    // Validate request format
    if (!req.body) {
      console.error('Request body is missing');
      return res.status(400).json({
        error: 'Missing request body'
      });
    }
    
    const { method, params = {} } = req.body;
    
    if (!method) {
      console.error('Method parameter is missing');
      return res.status(400).json({
        error: 'Missing method parameter'
      });
    }
    
    console.log(`Looking for method handler: ${method}`);
    console.log(`Available methods: ${Object.keys(mockMethods).join(', ')}`);
    
    // Check if method exists
    if (!mockMethods[method]) {
      console.error(`Method '${method}' not found in mockMethods`);
      return res.status(400).json({
        error: `Unknown method: ${method}`,
        availableMethods: Object.keys(mockMethods)
      });
    }
    
    // Execute the handler
    console.log(`Executing method: ${method}`);
    const result = await mockMethods[method](params);
    console.log(`Method ${method} execution complete`);
    
    // Send response
    res.json({ result });
  } catch (error) {
    console.error('Error in MCP handler:', error);
    res.status(500).json({
      error: error.message || 'Internal server error'
    });
  }
};

// MCP endpoint
app.post('/mcp', mcpHandler);

// MCP info endpoint
app.get('/mcp', (req, res) => {
  res.json({
    status: 'ok',
    name: 'Cursor Debug MCP',
    version: '1.0.0',
    description: 'Special debug server for troubleshooting Cursor MCP integration',
    author: 'kowshik24',
    supportedMethods: Object.keys(mockMethods),
    message: 'This is a diagnostic server - all responses are mocked'
  });
});

// Health check endpoint
app.get('/mcp/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime()
  });
});

// Start the server
const PORT = process.env.PORT || 3456;
const server = app.listen(PORT, () => {
  console.log(`
======================================================
        CURSOR MCP DEBUG SERVER
======================================================

Server running at http://localhost:${PORT}/mcp

This server provides detailed logging of all requests
and responses to help diagnose Cursor MCP integration issues.

For Cursor configuration:

{
  "mcpServers": {
    "cursor-debug": {
      "http": {
        "url": "http://localhost:${PORT}/mcp"
      }
    }
  }
}

Installation link:
cursor://anysphere.cursor-deeplink/mcp/install?name=Cursor%20Debug%20MCP&config=${Buffer.from(JSON.stringify({ http: { url: `http://localhost:${PORT}/mcp` } })).toString('base64')}

Test with curl:
curl -X POST http://localhost:${PORT}/mcp -H "Content-Type: application/json" -d '{"method":"list","params":{}}'

======================================================
`);
});

// Handle graceful shutdown
const shutdown = () => {
  console.log('Shutting down server...');
  server.close(() => {
    console.log('Server stopped');
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
