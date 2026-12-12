
import { ErrorRequestHandler } from "express";

type HttpError = Error & {
  statusCode?: number;
};

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  _next
) => {
  console.error(error);

const appError: HttpError =
  error instanceof Error
    ? (error as HttpError)
    : new Error("Unknown error");

  const statusCode = appError.statusCode ?? 500;

  res.status(statusCode).json({
    status: "error",
    message:
      statusCode >= 500
        ? "Internal server error."
        : appError.message,
  });
};
