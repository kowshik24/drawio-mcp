#!/usr/bin/env node

/**
 * Cursor-specific MCP Server for Draw.io Integration
 * 
 * This script is designed specifically for Cursor integration testing
 * It implements a simplified version of the MCP server with a focus on
 * compatibility with Cursor's MCP implementation
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

// Initialize express app
const app = express();
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Origin', 'Accept']
}));
app.use(express.json());

// Define simplified MCP methods
const mcpMethods = {
  // Basic list method
  async list(params) {
    console.log('Executing list method...');
    return {
      diagrams: [
        {
          id: 'test-diagram.drawio#test',
          name: 'Test Diagram',
          description: 'Test diagram for Cursor',
          uri: 'drawio:test-diagram.drawio#test'
        },
        {
          id: 'sample-diagram.drawio#sample',
          name: 'Sample Diagram',
          description: 'Sample diagram for Cursor',
          uri: 'drawio:sample-diagram.drawio#sample'
        }
      ],
      total: 2,
      hasMore: false
    };
  },
  
  // Basic search method
  async search(params) {
    console.log('Executing search method...');
    const { query = '' } = params || {};
    
    // For demo purposes, always return at least one result
    return [
      {
        id: 'test-diagram.drawio#test',
        name: 'Test Diagram',
        description: query ? `Results for: ${query}` : 'Test diagram',
        uri: 'drawio:test-diagram.drawio#test'
      }
    ];
  },
  
  // Basic retrieve method
  async retrieve(params) {
    console.log('Executing retrieve method...');
    return {
      content: '<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="2" value="Test Diagram for Cursor" style="rounded=1;whiteSpace=wrap;html=1;" vertex="1" parent="1"><mxGeometry x="350" y="230" width="120" height="60" as="geometry"/></mxCell></root></mxGraphModel>',
      contentType: 'text/plain',
      metadata: {
        name: 'Test Diagram',
        diagramId: 'test'
      }
    };
  },
  
  // Basic watch method
  async watch(params) {
    console.log('Executing watch method...');
    return [{ path: 'test-diagram.drawio', status: 'success' }];
  }
};

// MCP handler
const mcpHandler = async (req, res) => {
  try {
    console.log('MCP request received:', req.body);
    
    // Validate request
    if (!req.body || !req.body.method) {
      console.error('Invalid request format');
      return res.status(400).json({
        error: 'Invalid request. Expected {method, params}'
      });
    }
    
    const { method, params = {} } = req.body;
    console.log(`Processing method: ${method}`);
    
    // Check if the method exists
    if (!mcpMethods[method]) {
      console.error(`Method not found: ${method}`);
      return res.status(400).json({
        error: `Unknown method: ${method}`,
        availableMethods: Object.keys(mcpMethods)
      });
    }
    
    // Execute the method
    const result = await mcpMethods[method](params);
    console.log('Sending response:', { result });
    res.json({ result });
  } catch (error) {
    console.error('Error processing MCP request:', error);
    res.status(500).json({
      error: error.message || 'Internal server error'
    });
  }
};

// MCP POST endpoint
app.post('/mcp', mcpHandler);

// Support for SSE (Server-Sent Events) for Cursor MCP integration
app.get('/mcp/events', (req, res) => {
  console.log('SSE connection established');
  
  // Set headers for SSE
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  
  // Send a keep-alive ping every 30 seconds
  const keepAliveInterval = setInterval(() => {
    console.log('Sending SSE ping');
    res.write('event: ping\ndata: {}\n\n');
  }, 30000);
  
  // Handle client disconnect
  req.on('close', () => {
    console.log('SSE connection closed');
    clearInterval(keepAliveInterval);
  });
  
  // Send initial ready event
  console.log('Sending SSE ready event');
  res.write('event: ready\ndata: {}\n\n');
});

// MCP GET endpoint
app.get('/mcp', (req, res) => {
  console.log('GET /mcp request received');
  res.json({
    status: 'ok',
    name: 'Draw.io Diagrams for Cursor',
    version: '1.0.0',
    description: 'Draw.io diagrams integration for Cursor',
    author: 'kowshik24',
    icon: 'https://raw.githubusercontent.com/kowshik24/drawio-mcp/main/draw-io-logo.png',
    supportedMethods: Object.keys(mcpMethods)
  });
});

// Start the server
const PORT = process.env.PORT || 3030;
app.listen(PORT, () => {
  console.log(`
========================================
    CURSOR MCP TEST SERVER
========================================

Server running at http://localhost:${PORT}/mcp

This server is specifically designed to test
Cursor MCP integration issues.

Use this configuration in Cursor:

{
  "mcpServers": {
    "drawio-diagrams": {
      "http": {
        "url": "http://localhost:${PORT}/mcp"
      }
    }
  }
}

Test with curl:
curl -X POST http://localhost:${PORT}/mcp -H "Content-Type: application/json" -d '{"method":"list","params":{}}'

========================================
  `);
});
