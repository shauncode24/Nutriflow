// Checks params, query and body against zod schemas. Handlers read the cleaned values from req.valid.
export const validate = (schemas) => (req, res, next) => {
  req.valid = {};
  for (const [part, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      const [{ path, message }] = result.error.issues;
      const field = path.join(".");
      return res.status(400).json({ error: field ? `${field}: ${message}` : message });
    }
    req.valid[part] = result.data;
  }
  next();
};
