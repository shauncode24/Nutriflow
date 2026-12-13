export const notFound = (req, res) => res.status(404).json({ error: "Not found" });

// Logs the message and stack only: whole error objects can carry request headers and API keys.
export const errorHandler = (error, req, res, next) => {
  const status = error.status >= 400 && error.status < 500 ? error.status : 500;
  // An upstream failure (such as ExerciseDB answering 429) is ours to report as a 500.
  const clientError = error.expose || (status !== 500 && !error.isAxiosError);
  if (!clientError) {
    console.error(`${new Date().toISOString()} ${req.method} ${req.path} failed:`, error.stack || error.message);
  }
  if (res.headersSent) return next(error);
  if (error.expose) return res.status(error.status).json({ error: error.message });
  if (!clientError) return res.status(500).json({ error: "Something went wrong." });
  res.status(status).json({ error: status === 413 ? "Request is too large." : "Invalid request." });
};
