---
title: "REST API"
description: "Integrate KrakStack with your applications using the REST API."
section: integration
icon: "lucide:braces"
order: 11
---

Use the KrakStack REST API to build integrations with your applications.

## Open the reference

Open the [API reference](/api/docs) for available operations, parameters, schemas, and responses.

## Authentication

Follow the security requirements documented for each operation in the reference. Available authentication methods and credentials depend on the application. Do not assume a browser session or API key is accepted by all operations.

Keep credentials on your server or in a secrets manager, never in public code, a URL, or a conversation with an assistant.

## Send a first request

1. Choose a read operation in the reference.
2. Configure its required authentication using your own account.
3. Use the URL, method, and parameters indicated for that operation.
4. Verify the response before allowing operations that change data.

## Permissions and errors

An integration does not grant additional permissions. Access depends on the account, organization, and operation.

- **401:** check your credentials and their expiry.
- **403:** check the account permissions and selected organization.
- **429:** follow retry guidance and the Retry-After header, if present.

See the reference for errors specific to each operation.
