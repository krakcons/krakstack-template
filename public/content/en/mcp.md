---
slug: mcp
path: /docs/mcp
title: MCP
description: Connect an AI assistant to the template's read-only MCP tools.
icon: lucide:bot
order: 12
locale: en
section: integration
type: how-to
---

# MCP

The Model Context Protocol (MCP) server exposes tools generated from the API's GET operations over Streamable HTTP. It supports protocol version `2025-11-25`. Tools do not bypass the underlying API's authentication or permissions.

## Connect a client

1. Use a client that supports remote Streamable HTTP servers, this protocol version, and custom request headers for protected operations.
2. Add your deployment's base URL followed by `/api/mcp`, for example `https://app.example.com/api/mcp`. Replace the example host with your actual deployment.
3. For protected operations, configure the `x-api-key` header through the client's secure credential settings using a key with the required grants. Do not paste the key into a conversation or commit it to client configuration.
4. Ask the assistant to list available tools, then try a read operation on a non-sensitive resource your key can access.

This template does not currently provide OAuth discovery or an interactive MCP sign-in flow. A client requiring OAuth without custom-header support cannot authenticate to protected tools with this implementation.

## Limitations and safety

- MCP exposes reads only, even when the REST API and CLI support writes.
- Tool results are shared with your AI provider. Follow your organization's data policies.
- Read access can still expose sensitive data. Use minimal grants and revoke unused keys.
- Use HTTPS for remote deployments. A cloud-hosted assistant cannot reach localhost on your computer.

## Troubleshooting

- **Connection fails:** check the full URL, client transport, and protocol compatibility.
- **Unauthorized or forbidden tool result:** check the configured header, key validity, grants, and [permission ceilings](/docs/permissions).
- **Missing write tool:** use the [REST API](/api/docs) or CLI; writes are not registered with MCP.

Use the [API reference](/api/docs) for operations not exposed through MCP. For operations accepting API keys, send the key in the `x-api-key` header; follow each operation's security requirements.
