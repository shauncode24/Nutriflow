// Checks params, query and body against zod schemas. Handlers read the cleaned values from req.valid.
export const validate = (schemas) => (req, res, next) => {
  req.valid = {};
  for (const [part, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      const [{ path, message }] = result.error.issues;
      const field = path.join(".");
      // `field` lets the app put the message under the right input.
      return res.status(400).json(field ? { error: `${field}: ${message}`, field } : { error: message });
    }
    req.valid[part] = result.data;
  }
  next();
};
