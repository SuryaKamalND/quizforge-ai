// CONCEPT: Request body validation
// Validates req.body against a Zod schema. On success, req.body is replaced with the
// parsed value (trimmed strings, defaults filled in). On failure: 400 with field errors.
export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const details = result.error.issues.map((i) => ({ field: i.path.join('.') || 'body', message: i.message }));
      return res.status(400).json({ error: details.map((d) => `${d.field}: ${d.message}`).join('; '), details });
    }
    req.body = result.data;
    next();
  };
}
