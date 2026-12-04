import {
  defineProjectAccess,
  defineProjectAccessLabels,
} from "@krak-stack/auth/access";

import { m } from "@/paraglide/messages";
import { getLocale } from "@/paraglide/runtime";

export const Access = defineProjectAccess({
  project: "krakstack-template",
  permissions: [
    "tasks:read",
    "tasks:create",
    "tasks:update",
    "tasks:delete",
  ],
  roles: {
    owner: [
      "tasks:read",
      "tasks:create",
      "tasks:update",
      "tasks:delete",
    ],
    admin: [
      "tasks:read",
      "tasks:create",
      "tasks:update",
      "tasks:delete",
    ],
    support: ["tasks:read"],
    member: ["tasks:read", "tasks:create", "tasks:update", "tasks:delete"],
  },
  apiKeys: {
    user: [
      "tasks:read",
      "tasks:create",
      "tasks:update",
      "tasks:delete",
    ],
    organization: [
      "tasks:read",
      "tasks:create",
      "tasks:update",
      "tasks:delete",
    ],
  },
});

export const getAccessLabels = (locale = getLocale()) => defineProjectAccessLabels(Access, {
  project: m.docs_permissions_project({}, { locale }),
  roles: {
    owner: m.docs_permissions_role_owner({}, { locale }),
    admin: m.docs_permissions_role_admin({}, { locale }),
    support: m.docs_permissions_role_support({}, { locale }),
    member: m.docs_permissions_role_member({}, { locale }),
  },
  permissions: {
    tasks: {
      label: m.docs_permissions_resource_tasks({}, { locale }),
      actions: {
        read: m.docs_permissions_action_read({}, { locale }),
        create: m.docs_permissions_action_create({}, { locale }),
        update: m.docs_permissions_action_update({}, { locale }),
        delete: m.docs_permissions_action_delete({}, { locale }),
      },
    },
  },
});
