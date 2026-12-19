import { Request, Response, NextFunction } from "express";
import { auth as firebaseAuth } from "../lib/firebaseAdmin";

export interface AuthenticatedUser {
  uid: string;
  email?: string;
  phone?: string;
  admin?: boolean;
  name?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

/**
 * Verifies Firebase Auth ID token passed in the Authorization header.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required. Please provide a valid Bearer token.",
      },
    });
    return;
  }

  const token = authHeader.split("Bearer ")[1];
  if (!token) {
    res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Malformed authorization header.",
      },
    });
    return;
  }

  try {
    if (!firebaseAuth) {
      // In dev fallback without firebase credentials
      if (process.env.NODE_ENV === "development" && token === "mock-admin-token") {
        req.user = { uid: "mock-admin-uid", email: "admin@vybhavi.art", admin: true, name: "Vybhavi Admin" };
        next();
        return;
      }
      if (process.env.NODE_ENV === "development" && token === "mock-customer-token") {
        req.user = { uid: "mock-customer-uid", email: "customer@example.com", admin: false, name: "Art Buyer" };
        next();
        return;
      }
      res.status(500).json({
        error: {
          code: "AUTH_CONFIG_ERROR",
          message: "Firebase Auth is not configured on the server.",
        },
      });
      return;
    }

    const decodedToken = await firebaseAuth.verifyIdToken(token);
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      phone: decodedToken.phone_number,
      admin: Boolean(decodedToken.admin),
      name: decodedToken.name,
    };
    next();
  } catch (err: unknown) {
    res.status(401).json({
      error: {
        code: "INVALID_TOKEN",
        message: "The provided authentication token is invalid or expired.",
      },
    });
  }
}

/**
 * Requires admin privileges (checks token's admin custom claim).
 */
export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  if (!req.user) {
    res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required before checking admin permissions.",
      },
    });
    return;
  }

  if (!req.user.admin) {
    res.status(403).json({
      error: {
        code: "FORBIDDEN",
        message: "Access denied. Admin privileges required.",
      },
    });
    return;
  }

  next();
}
