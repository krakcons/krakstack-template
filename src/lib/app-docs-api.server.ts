import type { DocsLocale } from "./app-docs";

// The registry's integration builder still imports React in 0.11.4.
export const apiGuide = (locale: DocsLocale, reference: string) => locale === "fr" ? {
  title: "API REST",
  description: "Intégrez KrakStack à vos applications avec l’API REST.",
  body: `Utilisez l’API REST de KrakStack pour créer des intégrations avec vos applications.

## Consulter la référence

Ouvrez la [référence de l’API](${reference}) pour consulter les opérations disponibles, les paramètres, les schémas et les réponses.

## Authentification

Suivez les exigences de sécurité indiquées pour chaque opération dans la référence. Les méthodes d’authentification et les identifiants disponibles dépendent de l’application. Ne supposez pas qu’une session de navigateur ou une clé d’API est acceptée par toutes les opérations.

Conservez les identifiants côté serveur ou dans un gestionnaire de secrets, jamais dans du code public, une URL ou une conversation avec un assistant.

## Envoyer une première requête

1. Choisissez une opération de lecture dans la référence.
2. Configurez l’authentification requise avec votre propre compte.
3. Utilisez l’URL, la méthode et les paramètres indiqués pour cette opération.
4. Vérifiez la réponse avant d’autoriser des opérations qui modifient des données.

## Autorisations et erreurs

Une intégration n’accorde pas de droits supplémentaires. L’accès dépend du compte, de l’organisation et de l’opération.

- **401 :** vérifiez les identifiants et leur expiration.
- **403 :** vérifiez les autorisations du compte et l’organisation sélectionnée.
- **429 :** respectez les instructions de nouvelle tentative et l’en-tête Retry-After, s’il est présent.

Consultez la référence pour les erreurs propres à chaque opération.`,
} : {
  title: "REST API",
  description: "Integrate KrakStack with your applications using the REST API.",
  body: `Use the KrakStack REST API to build integrations with your applications.

## Open the reference

Open the [API reference](${reference}) for available operations, parameters, schemas, and responses.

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

See the reference for errors specific to each operation.`,
};
