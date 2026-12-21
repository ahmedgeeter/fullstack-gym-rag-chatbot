import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { respondError } from "./response";

/** An error whose message is safe to show to the caller. */
export class ApiException extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status = 400
  ) {
    super(message);
  }
}

export const handleApiError = (error: unknown) => {
  if (error instanceof ApiException) {
    return respondError({ message: error.message, code: error.code }, error.status);
  }

  if (error instanceof ZodError) {
    return respondError(
      {
        message: "Validation failed.",
        code: "VALIDATION_ERROR",
        issues: error.flatten(),
      },
      422
    );
  }

  if (error instanceof SyntaxError) {
    return respondError({ message: "The request body is not valid JSON.", code: "BAD_JSON" }, 400);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") {
      return respondError({ message: "Not found.", code: "NOT_FOUND" }, 404);
    }
    if (error.code === "P2002") {
      return respondError({ message: "This value is already used.", code: "CONFLICT" }, 409);
    }
  }

  // Database errors can name hosts and tables, so they only go to the log.
  console.error(error);
  return respondError({ message: "Something went wrong.", code: "SERVER_ERROR" }, 500);
};
