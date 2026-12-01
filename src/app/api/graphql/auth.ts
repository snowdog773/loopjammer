const PUBLIC_DAW_SUBJECT = "public-daw-user";

export async function dawAuthMiddleware(
  _request: Request
): Promise<string> {
  return PUBLIC_DAW_SUBJECT;
}
