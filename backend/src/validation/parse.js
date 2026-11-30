const AppError = require("../errors/app-error");

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message
    }));
    throw new AppError(400, "VALIDATION_ERROR", "Check the submitted fields.", details);
  }
  return result.data;
}

module.exports = parse;
