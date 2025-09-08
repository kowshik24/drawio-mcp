#!/usr/bin/env node

/**
 * URI Format Test for Draw.io MCP
 * 
 * This script helps test different URI formats to determine which one
 * works best with Cursor's MCP integration.
 */

const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');

// Configuration
const PORT = process.env.PORT || 3000;
const API_URL = `http://localhost:${PORT}/mcp`;

// Different URI format tests
const uriFormats = [
  {
    name: 'drawio:path',
    format: (path, id) => `drawio:${path}#${id}`,
  },
  {
    name: 'drawio://path',
    format: (path, id) => `drawio://${path}#${id}`,
  },
  {
    name: 'drawio:///path',
    format: (path, id) => `drawio:///${path}#${id}`,
  },
  {
    name: 'drawio:/path',
    format: (path, id) => `drawio:/${path}#${id}`,
  }
];

// Test data
const testPath = '/test/diagram.drawio';
const testId = '1';

// Function to test each URI format
async function testURIFormat(uriFormat) {
  console.log(`\n===== Testing URI format: ${uriFormat.name} =====`);
  
  const uri = uriFormat.format(testPath, testId);
  console.log(`Generated URI: ${uri}`);
  
  // Create a test result with this URI
  const testResult = {
    id: `${testPath}#${testId}`,
    name: 'Test Diagram',
    description: `Test diagram for ${uriFormat.name} format`,
    uri: uri
  };
  
  try {
    // Create a mock server response with this URI format
    const mockResponse = {
      result: [testResult]
    };
    
    // Convert to JSON string and parse back to simulate response processing
    const jsonString = JSON.stringify(mockResponse);
    console.log(`Response JSON: ${jsonString}`);
    
    const parsedResponse = JSON.parse(jsonString);
    
    // Print the parsed URI
    console.log(`Parsed URI: ${parsedResponse.result[0].uri}`);
    
    // Test if URI can be manipulated as expected
    const uriObj = new URL(parsedResponse.result[0].uri);
    console.log(`Parsed as URL object:`);
    console.log(`  Protocol: ${uriObj.protocol}`);
    console.log(`  Hostname: ${uriObj.hostname}`);
    console.log(`  Pathname: ${uriObj.pathname}`);
    console.log(`  Hash: ${uriObj.hash}`);
    
    return {
      format: uriFormat.name,
      uri: uri,
      success: true,
      parsedURL: {
        protocol: uriObj.protocol,
        hostname: uriObj.hostname,
        pathname: uriObj.pathname,
        hash: uriObj.hash
      }
    };
  } catch (error) {
    console.error(`Error parsing URI as URL: ${error.message}`);
    return {
      format: uriFormat.name,
      uri: uri,
      success: false,
      error: error.message
    };
  }
}

// Run all tests
async function runTests() {
  console.log('\n==== URI Format Test for Draw.io MCP ====\n');
  
  const results = [];
  for (const format of uriFormats) {
    try {
      const result = await testURIFormat(format);
      results.push(result);
    } catch (error) {
      console.error(`Error testing format ${format.name}:`, error);
      results.push({
        format: format.name,
        success: false,
        error: error.message
      });
    }
  }
  
  // Print summary
  console.log('\n==== Test Results Summary ====\n');
  console.table(results.map(r => ({
    Format: r.format,
    URI: r.uri,
    Success: r.success,
    Error: r.error || 'None'
  })));
  
  // Recommendation
  const successfulFormats = results.filter(r => r.success);
  if (successfulFormats.length > 0) {
    console.log('\n==== Recommendation ====\n');
    console.log(`Based on tests, the following URI format(s) can be properly parsed:`);
    for (const format of successfulFormats) {
      console.log(`- ${format.format}: ${format.uri}`);
    }
    console.log(`\nRecommended format: ${successfulFormats[0].format}`);
  } else {
    console.log('\nNo URI formats were successfully parsed. You may need to try a different approach.');
  }
}

// Run the tests
runTests().catch(err => {
  console.error('Tests failed with an unhandled error:', err);
  process.exit(1);
});
