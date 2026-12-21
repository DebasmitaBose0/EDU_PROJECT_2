import { Router } from "express";
import { loginSchema, registerSchema } from "@saas/shared";
import * as authController from "../controllers/authController";
import { authGuard } from "../middleware/authGuard";
import { validateBody } from "../middleware/validate";

export const authRouter = Router();

authRouter.post("/register", validateBody(registerSchema), authController.register);
authRouter.post("/login", validateBody(loginSchema), authController.login);
authRouter.post("/refresh", authController.refresh);
authRouter.post("/logout", authController.logout);
authRouter.get("/me", authGuard, authController.me);
