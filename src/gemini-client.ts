import "dotenv/config";

import { GoogleGenAI } from "@google/genai";

import { Client } from
  "@modelcontextprotocol/sdk/client/index.js";

import { StdioClientTransport } from
  "@modelcontextprotocol/sdk/client/stdio.js";

import readline from "node:readline/promises";

import {
  stdin as input,
  stdout as output
} from "node:process";


// -------------------------------------
// GEMINI CONFIGURATION
// -------------------------------------

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("Gemini API key missing");
}

const ai = new GoogleGenAI({
  apiKey
});

const model =
  process.env.GEMINI_MODEL || "gemini-2.5-flash";


// -------------------------------------
// MCP CLIENT
// -------------------------------------

const mcpClient = new Client({

  name: "task-gemini-client",

  version: "1.0.0"

});


// Start MCP server as child process

const transport = new StdioClientTransport({

  command: process.execPath,

  args: [
    "--import",
    "tsx",
    "src/mcp-server.ts"
  ],

  stderr: "inherit"

});


// -------------------------------------
// CONVERT MCP SCHEMA TO GEMINI SCHEMA
// -------------------------------------

function convertSchema(schema: any): any {

  const allowedFields = [
    "type",
    "properties",
    "required",
    "description",
    "enum",
    "items",
    "format"
  ];

  const result: Record<string, any> = {};

  for (const key of allowedFields) {

    if (schema?.[key] === undefined) {
      continue;
    }

    if (key === "properties") {

      result.properties = {};

      for (const [name, value] of Object.entries(
        schema.properties
      )) {

        result.properties[name] =
          convertSchema(value);

      }

    } else if (key === "items") {

      result.items = convertSchema(schema.items);

    } else {

      result[key] = schema[key];

    }

  }

  return result;

}


// -------------------------------------
// MAIN FUNCTION
// -------------------------------------

async function main() {

  await mcpClient.connect(transport);

  console.log("Connected to MCP Server");


  // Discover MCP tools

  const tools = await mcpClient.listTools();

  console.log("\nAvailable MCP Tools:");

  tools.tools.forEach((tool) => {

    console.log("-", tool.name);

  });


  // Convert MCP tools into Gemini functions

  const functionDeclarations = tools.tools.map((tool) => ({

    name: tool.name,

    description: tool.description || tool.name,

    parameters: convertSchema(tool.inputSchema)

  }));


  // Terminal input

  const rl = readline.createInterface({

    input,

    output

  });


  console.log("\nTask Management AI Assistant Ready");

  console.log("Type exit to stop");


  while (true) {

    const prompt = await rl.question("\nYou: ");

    if (prompt.trim().toLowerCase() === "exit") {
      break;
    }

    if (!prompt.trim()) {
      continue;
    }

    try {

      let contents: any[] = [
        {
          role: "user",
          parts: [
            {
              text: prompt
            }
          ]
        }
      ];


      // Ask Gemini

      let response = await ai.models.generateContent({

        model,

        contents,

        config: {

          systemInstruction: `
            You are an AI assistant for a Task Management application.

            Use MCP tools for all database operations.

            Never invent task IDs or user IDs.

            Retrieve users or tasks before using unknown IDs.

            Before deleting a task, ask for explicit user confirmation.

            Only report successful operations when the MCP tool confirms success.
          `,

          tools: [
            {
              functionDeclarations
            }
          ]

        }

      });


      // Handle tool calls

      for (let turn = 0; turn < 6; turn++) {

        const parts =
          response.candidates?.[0]?.content?.parts || [];

        const calls = parts.filter(
          (part: any) => part.functionCall?.name
        );

        if (calls.length === 0) {

          const answer = parts
            .map((part: any) => part.text || "")
            .filter(Boolean)
            .join("\n");

          console.log("\nAssistant:", answer);

          break;

        }


        contents.push({

          role: "model",

          parts

        });


        const functionResponses: any[] = [];


        for (const part of calls as any[]) {

          const functionCall = part.functionCall;

          console.log(
            "\nExecuting MCP Tool:",
            functionCall.name
          );


          // Execute MCP tool

          const toolResult = await mcpClient.callTool({

            name: functionCall.name,

            arguments: functionCall.args || {}

          });


          functionResponses.push({

            functionResponse: {

              name: functionCall.name,

              response: {

                result: toolResult

              }

            }

          });

        }


        // Send tool results back to Gemini

        contents.push({

          role: "user",

          parts: functionResponses

        });


        response = await ai.models.generateContent({

          model,

          contents,

          config: {

            tools: [
              {
                functionDeclarations
              }
            ]

          }

        });


        if (turn === 5) {

          console.log("Maximum tool calls reached");

        }

      }

    } catch (error) {

      console.error("\nError:", error);

    }

  }


  rl.close();

  await mcpClient.close();

}


main().catch((error) => {

  console.error("Application Error:", error);

  process.exit(1);

});