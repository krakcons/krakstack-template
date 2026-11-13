---
slug: mcp
path: /docs/mcp
title: MCP
description: Connectez un assistant IA aux outils MCP de lecture du modèle.
icon: lucide:bot
order: 12
locale: fr
section: integration
type: how-to
---

# MCP

Le serveur MCP (Model Context Protocol) expose des outils générés à partir des opérations GET de l'API via Streamable HTTP. Il prend en charge la version `2025-11-25` du protocole. Les outils ne contournent ni l'authentification ni les autorisations de l'API.

## Connecter un client

1. Utilisez un client compatible avec les serveurs Streamable HTTP distants, cette version du protocole et les en-têtes personnalisés pour les opérations protégées.
2. Ajoutez l'URL de base de votre déploiement suivie de `/api/mcp`, par exemple `https://app.example.com/api/mcp`. Remplacez cet hôte par celui de votre déploiement.
3. Pour les opérations protégées, configurez l'en-tête `x-api-key` dans les paramètres sécurisés du client avec une clé disposant des droits requis. Ne collez pas la clé dans une conversation et ne la versionnez pas dans la configuration du client.
4. Demandez à l'assistant de présenter les outils disponibles, puis essayez une lecture sur une ressource non sensible accessible à votre clé.

Ce modèle ne fournit pas actuellement de découverte OAuth ni de connexion MCP interactive. Un client exigeant OAuth sans prise en charge des en-têtes personnalisés ne peut pas s'authentifier aux outils protégés avec cette implémentation.

## Limites et sécurité

- MCP expose uniquement des lectures, même si l'API REST et la CLI permettent des écritures.
- Les résultats des outils sont transmis à votre fournisseur d'IA. Respectez les règles de votre organisation.
- La lecture peut exposer des données sensibles. Limitez les droits et révoquez les clés inutilisées.
- Utilisez HTTPS pour les déploiements distants. Un assistant hébergé ne peut pas joindre localhost sur votre ordinateur.

## Dépannage

- **Échec de connexion :** vérifiez l'URL complète, le transport et la version du protocole.
- **Résultat non autorisé ou interdit :** vérifiez l'en-tête, la validité de la clé, ses droits et les [plafonds d'autorisation](/docs/permissions).
- **Outil d'écriture absent :** utilisez l'[API REST](/api/docs) ou la CLI ; les écritures ne sont pas enregistrées dans MCP.

Consultez la [référence de l'API](/api/docs) pour les opérations non exposées par MCP. Pour les opérations acceptant les clés API, envoyez la clé dans l'en-tête `x-api-key` ; respectez les exigences de sécurité de chaque opération.
