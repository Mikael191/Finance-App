import { NextRequest } from "next/server";
import { AuthService } from "@/server/services/auth-service";
import { parseBody } from "@/server/controllers/helpers";

export class AuthController {
  static register(req: NextRequest) {
    return parseBody(req).then((body) => AuthService.register(body));
  }

  static forgotPassword(req: NextRequest) {
    return parseBody(req).then((body) => AuthService.forgotPassword(body));
  }

  static resetPassword(req: NextRequest) {
    return parseBody(req).then((body) => AuthService.resetPassword(body));
  }

  static verifyEmail(req: NextRequest) {
    const token = req.nextUrl.searchParams.get("token");
    if (token) {
      return AuthService.verifyEmail({ token });
    }

    return parseBody(req).then((body) => AuthService.verifyEmail(body));
  }
}
