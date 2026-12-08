---
title: "API REST"
description: "Intégrez KrakStack à vos applications avec l’API REST."
section: integration
icon: "lucide:braces"
order: 11
---

Utilisez l’API REST de KrakStack pour créer des intégrations avec vos applications.

## Consulter la référence

Ouvrez la [référence de l’API](/api/docs) pour consulter les opérations disponibles, les paramètres, les schémas et les réponses.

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

Consultez la référence pour les erreurs propres à chaque opération.
