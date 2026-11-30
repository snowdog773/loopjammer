const LOCAL_DEVELOPMENT_SUBJECT = "local-development-user";

export async function dawAuthMiddleware(
  _request: Request
): Promise<string | null> {
  if (process.env.NODE_ENV === "production") {
    return null;
  }

  return LOCAL_DEVELOPMENT_SUBJECT;
}
