export function errorHandler(
  error,
  req,
  res,
  next
) {
  console.error("Unhandled error:", error.message);

  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ error: "Invalid JSON body" });
  }

  const statusCode = Number.isInteger(error.statusCode)
    ? error.statusCode
    : 500;

  res.status(statusCode).json({
    error: statusCode === 503 ? "Service temporarily unavailable" : "Internal server error"
  });
}