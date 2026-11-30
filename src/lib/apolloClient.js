import {
  ApolloClient,
  ApolloLink,
  HttpLink,
  InMemoryCache,
} from "@apollo/client";
import { setContext } from "@apollo/client/link/context";
import { DAW_API_AUDIENCE } from "@/lib/daw/constants";

export function createApolloClient(getAccessTokenSilently) {
  const authLink = setContext(async (_request, context) => {
    if (!context.requiresDawAuth) {
      return { headers: context.headers };
    }

    const token = await getAccessTokenSilently({
      authorizationParams: { audience: DAW_API_AUDIENCE },
    });

    return {
      headers: {
        ...context.headers,
        authorization: `Bearer ${token}`,
      },
    };
  });

  const httpLink = new HttpLink({ uri: "/api/graphql" });

  return new ApolloClient({
    link: ApolloLink.from([authLink, httpLink]),
    cache: new InMemoryCache(),
  });
}
