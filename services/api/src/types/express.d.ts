import type { Role, Plan, SubscriptionStatus } from "@saas/shared";

declare global {
  namespace Express {
    interface Request {
      rawBody?: Buffer;
      auth?: {
        userId: string;
        email: string;
        name: string;
      };
      workspace?: {
        id: string;
        slug: string;
        name: string;
        role: Role;
        plan: Plan;
        subscriptionStatus: SubscriptionStatus;
        isReadOnly: boolean;
      };
    }
  }
}

export {};
