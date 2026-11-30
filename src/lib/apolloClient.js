import {
  ApolloClient,
  HttpLink,
  InMemoryCache,
} from "@apollo/client";

export function createApolloClient() {
  const httpLink = new HttpLink({ uri: "/api/graphql" });

  return new ApolloClient({
    link: httpLink,
    cache: new InMemoryCache(),
  });
}
