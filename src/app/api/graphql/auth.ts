import { GraphQLError } from "graphql";
import { createRemoteJWKSet, errors, jwtVerify } from "jose";
import { DAW_API_AUDIENCE, DAW_API_SCOPE } from "@/lib/daw/constants";

let remoteJwks: ReturnType<typeof createRemoteJWKSet> | undefined;

function getAuth0Config() {
  const configuredIssuer =
    process.env.AUTH0_ISSUER_BASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_AUTH0_DOMAIN?.trim();
  if (!configuredIssuer) {
    throw new Error(
      "AUTH0_ISSUER_BASE_URL or NEXT_PUBLIC_AUTH0_DOMAIN is required for API authentication"
    );
  }

  const issuerBaseUrl = /^[a-z][a-z\d+.-]*:\/\//i.test(configuredIssuer)
    ? configuredIssuer
    : `https://${configuredIssuer}`;
  const issuer = issuerBaseUrl.endsWith("/")
    ? issuerBaseUrl
    : `${issuerBaseUrl}/`;

  if (!remoteJwks) {
    remoteJwks = createRemoteJWKSet(
      new URL(".well-known/jwks.json", issuer)
    );
  }

  return { issuer, jwks: remoteJwks };
}

export async function auth0SubjectFromRequest(
  request: Request
): Promise<string | null> {
  const authorization = request.headers.get("authorization");
  if (!authorization) {
    return null;
  }

  const [scheme, token, ...extraParts] = authorization.trim().split(/\s+/);
  if (scheme?.toLowerCase() !== "bearer" || !token || extraParts.length > 0) {
    throw new GraphQLError("Invalid authorization header", {
      extensions: { code: "UNAUTHENTICATED" },
    });
  }

  const { issuer, jwks } = getAuth0Config();
  try {
    const { payload } = await jwtVerify(token, jwks, {
      issuer,
      audience: DAW_API_AUDIENCE,
    });
    const scopes =
      typeof payload.scope === "string" ? payload.scope.split(/\s+/) : [];
    if (!scopes.includes(DAW_API_SCOPE)) {
      throw new GraphQLError("Access token is missing the required DAW scope", {
        extensions: { code: "FORBIDDEN" },
      });
    }
    if (!payload.sub) {
      throw new GraphQLError("Access token has no subject", {
        extensions: { code: "UNAUTHENTICATED" },
      });
    }
    return payload.sub;
  } catch (error) {
    if (error instanceof errors.JOSEError) {
      throw new GraphQLError("Invalid or expired access token", {
        extensions: { code: "UNAUTHENTICATED" },
      });
    }
    throw error;
  }
}
